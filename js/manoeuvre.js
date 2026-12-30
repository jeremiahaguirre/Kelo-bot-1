// Kelo-bot-1 — js/manoeuvre.js
// Loaded after driving.js and machinepark.js. Precise manoeuvres for the big machines: leaving a bay, turning
// round, and backing into a bay. A small hybrid A* (the planner used for car-like robots and vehicles): it
// searches poses (x, z, heading) by driving short arcs forward and in reverse at full lock left, straight or
// full lock right, within the machine's turning circle; every pose's whole footprint (its length x width,
// sampled) is checked against steep ground, the lake, buildings and other solid things, and other machines.
// The cost prefers roads, forward driving and few direction changes; the heuristic is the plain route
// distance to the goal round obstacles (a Dijkstra map on the route planner's grid), so it heads the
// right way at once. The machine then follows the planned poses exactly (js/motion.js asks drvStep for a
// pose), stopping between forward and reverse. The ordinary route takes over after the manoeuvre.
// Used when: it has just climbed in and stands in a bay, or the route starts more than ~35° off its heading
// (planned to a point on the route a little way on, lined up with it); and the last stretch into a parking
// bay (planned to the bay with the bay's heading).

const MAN_HEADINGS = 36;           // heading bins (10°)
const MAN_ENDS = 1.05;             // a manoeuvre that ends this near the goal is there (tolP of the search)
const MAN_STEP = 1.1;              // arc length of one move (units)
const MAN_MAX_EXP = 45000;         // search budget
const MAN_MAX_MS = 2000;
const MAN_SLICE_MS = 12;           // a long plan is searched this much per frame, the machine held still meanwhile           // and its time (ms): cuts only the runaway plans (live, a 250 ms cap cut plans the haul
                                   // needed: 10-12k expansions, it gave up; the 37 s combine frame had 18.2 s of planning)
// A slow computer gets as far in its search as a fast one: MAN_MAX_MS counts only once it has looked at MAN_SURE_EXP places
// (or taken 4 times as long). The mixer's turn in the yard takes 12,500; cut off at 11,000 it stood there for good (a pour
// live at 3 frames a second), where a faster computer turned it round
const MAN_SURE_EXP = 20000;
function manOverTime(ms, exp, maxMs) { return ms > (maxMs || MAN_MAX_MS) && (Boolean(maxMs) || exp >= MAN_SURE_EXP || ms > 4 * MAN_MAX_MS); }
const manStats = { plans: 0, ok: 0, ms: 0, lastExp: 0 };
// A stop with a heading that is not a parking bay (js/vehicles.js driveVehicle opts.rotY: the tow truck backing
// up to a broken machine): planned into like a bay while it is set
let manPoseGoal = null;   // { x, z, rotY }
// (a new pose goal, or the same one asked for again, may be planned afresh)
function manSetPoseGoal(g) { manPoseGoal = g ? { x: g.x, z: g.z, rotY: g.rotY } : null; manState.tried = ''; }
let manBuf = null;
function manWrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
// Lining a vehicle up: one curve, straight and curve at its turning circle R from where it stands (p, heading h0) to
// `goal`, heading h1, forwards or all of it backing; the shortest for which clear(path) holds, or null. Poses for
// manState.traj, at most 0.35 apart.
function drvLineUpPath(p, h0, goal, h1, R, clear) {
      const T2 = Math.PI * 2;
      const mod = a => ((a % T2) + T2) % T2, runs = [];
      for (const rev of [false, true]) {
        // (backing is the same curve driven with the heading turned round)
        const a0 = h0 + (rev ? Math.PI : 0), a1 = h1 + (rev ? Math.PI : 0);
        const middle = (q, a, s) => ({ x: q.x + s * R * Math.cos(a), z: q.z - s * R * Math.sin(a) });
        for (const s0 of [1, -1]) for (const s1 of [1, -1]) {
          const A = middle(p, a0, s0), B = middle(goal, a1, s1), d = Math.hypot(B.x - A.x, B.z - A.z);
          if (s0 !== s1 && d < 2 * R) continue;
          const along = (d < 1e-6 ? a0 : Math.atan2(B.x - A.x, B.z - A.z)) + (s0 === s1 ? 0 : s0 * Math.asin(2 * R / d));
          const t0 = mod(s0 * (along - a0)), t1 = mod(s1 * (a1 - along)), L = s0 === s1 ? d : Math.sqrt(d * d - 4 * R * R);
          const near0 = t => (T2 - t < 1e-6 ? 0 : t);   // (a whole circle that is only rounding)
          runs.push({ rev, a0, along, s0, s1, t0: near0(t0), t1: near0(t1), L, len: (near0(t0) + near0(t1)) * R + L });
        }
      }
      runs.sort((a, b) => a.len - b.len);
      for (const r of runs) {
        const flip = r.rev ? Math.PI : 0, path = [{ x: p.x, z: p.z, h: h0, rev: r.rev }];
        let a = r.a0;
        const arc = (s, t) => {
          const q = path[path.length - 1], n = Math.ceil(t * R / 0.35), from = a;
          for (let i = 1; i <= n; i++) {
            a = from + s * t * i / n;
            path.push({ x: q.x + s * R * (Math.cos(from) - Math.cos(a)), z: q.z + s * R * (Math.sin(a) - Math.sin(from)), h: a - flip, rev: r.rev });
          }
        };
        arc(r.s0, r.t0);
        const q = path[path.length - 1], n = Math.ceil(r.L / 0.35);
        for (let i = 1; i <= n; i++) path.push({ x: q.x + Math.sin(a) * r.L * i / n, z: q.z + Math.cos(a) * r.L * i / n, h: a - flip, rev: r.rev });
        arc(r.s1, r.t1);
        const end = path[path.length - 1];
        path.loop = !r.rev;   // (js/manoeuvre.js manPose: at a steady walking pace)
        if (Math.hypot(end.x - goal.x, end.z - goal.z) < 0.05 && clear(path)) return path;
      }
      return null;
    }
// Hard cells: the ground itself (steep, lake), solid obstacles (the walking grid, not widened) and, for machine
// `me` (from where it stands), the home town (js/driving.js drvTownKeepOut)
function manHardGrid(to, from, me) {
      const T = drvTerrain(), B = pathBlockedGrid(to, from), N = T.length, g = new Uint8Array(N);
      const town = me && typeof drvTownKeepOut === 'function' ? drvTownKeepOut(me, from) : null;
      // (what is drawn is looked at as it is drawn, manPoseHits; the list of round and square things, 0.73 u wider than they are for
      // a man on foot, counts only where nothing is drawn near: a lake, a hole, the inside of a building)
      const seen = me && me.v && typeof vsNearGrid === 'function' ? vsNearGrid(vsHigh(me.v)) : null;
      const face = seen && typeof vsFaceCells === 'function' ? vsFaceCells() : null;   // (under the rail bridge: not among what is seen drawn)
      for (let i = 0; i < N; i++) g[i] = T[i] | (B[i] && !(seen && seen[i] < DRV_LISTED && !(face && face[i])) ? 1 : 0) | (town ? town[i] : 0);
      if (seen) { g.near = seen; g.need = me.half; }
      // (a long machine: every cell the town reaches into, not only those with their middle in it; its side lay up to 0.2 u
      // over the edge on a planned turn, BUG-128)
      if (town && me.len >= MAN_CORNER_LEN && typeof inTownNoVehicles === 'function') { const R = manTownRim || (manTownRim = manTownRimCells()); for (const i of R) g[i] = 1; }
      return g;
    }
let manTownRim = null;
function manTownRimCells() {
      const out = [];
      for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) {
        const x = PATH_MIN_X + (c + 0.5) * PATH_CELL, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        if (inTownNoVehicles(x, z, PATH_CELL / 2) && !inTownNoVehicles(x, z, 0)) out.push(r * PATH_COLS + c);
      }
      return out;
    }
// Footprint points of a pose (len along the heading, wid across), in a reusable array
function manFootprint(me) {
      const pts = [], L = me.len, W = me.half * 2, cx = me.cx || 0;
      const nl = Math.max(3, Math.ceil(L / 1.2)), nw = Math.max(2, Math.ceil(W / 1.2));
      for (let a = 0; a <= nl; a++) for (let b = 0; b <= nw; b++) pts.push([cx - L / 2 + L * a / nl, -W / 2 + W * b / nw]);
      pts.size = { len: L, half: me.half, cx };
      return pts;
    }
// A footprint point in another machine counts MAN_VEH_HIT, so "touches no more than at the start" never trades
// ground it already stands on (a bay whose end pokes into the town's box) for a parked trailer's side
// (as deep as the last check looks, js/vehiclesolid.js VS_PAD, by 2 cm: in steps of 25 cm a plan began with a turn that
// swung the bike's nose a centimetre into the tractor it stood against, and it was held there for good)
const MAN_VEH_HIT = 1000, MAN_VEH_PAD = 0.2, MAN_VEH_FINE = 0.15;
// (known: vsKnown(v), asked once by who looks at many poses in one go)
function manPoseHits(x, z, h, me, hard, others, fp, known = null) {
      const fx = Math.sin(h), fz = Math.cos(h), px = fz, pz = -fx;
      // (only the machines within reach of this pose: the planner asks this ~10^5 times a plan and every footprint
      // point tried every machine in the world, drvInBox was the top of the profile, a 37 s frame on the combine)
      let near = others;
      if (others.length) {
        if (fp.r === undefined) fp.r = fp.reduce((m, [a, b]) => Math.max(m, Math.hypot(a, b)), 0);
        near = [];
        for (const o of others) {
          if (o.rr === undefined) o.rr = Math.hypot(o.hl, o.hw) + 0.25;
          if (Math.hypot(o.x - x, o.z - z) < fp.r + o.rr) near.push(o);
        }
      }
      let n = 0;
      for (const [a, b] of fp) {
        const X = x + fx * a + px * b, Z = z + fz * a + pz * b, i = drvCell(X, Z);
        if (i < 0 || hard[i]) n++;
      }
      // (the other machines as whole boxes: between two points of the footprint a handlebar or a boom's end was never seen)
      if (near.length && fp.size && typeof vsInto === 'function') {
        const S = fp.size, M = { x: x + fx * S.cx, z: z + fz * S.cx, ux: fx, uz: fz, hl: S.len / 2, hw: S.half };
        for (const o of near) { const d = vsInto(M, { x: o.x, z: o.z, ux: Math.cos(o.a), uz: -Math.sin(o.a), hl: o.hl, hw: o.hw }, MAN_VEH_PAD); if (d > 0) n += MAN_VEH_HIT * (Math.ceil(d * 4) + Math.max(0, Math.ceil((d - MAN_VEH_FINE) * 50))); }
      } else for (const [a, b] of fp) { const X = x + fx * a + px * b, Z = z + fz * a + pz * b; for (const o of near) if (drvInBox(o, X, Z, 0.25)) { n += MAN_VEH_HIT; break; } }
      // (and what is drawn there: js/vehiclesolid.js, the same squares as the last check)
      if (hard.near && fp.size) n += vsPoseHits(me.artic ? null : me.v, x, z, h, fp.size, me.half ? Math.max(0, fp.size.half - me.half) : 0, known);
      return n;
    }
// A pose near p where the whole machine stands clear (no footprint point on ground it can't use, in anything
// solid or in another vehicle: manPoseHits 0), between rMin and rMax from p, the nearest to `near` (or to p).
// headingOf(x, z) gives the one heading to try there, else 12 are tried. A job that parks a long machine at a
// work point (a 12.8 u dump truck at the pile or the pit rim) uses this: a spot chosen for the centre alone left
// the truck's body over the pit wall, boxed in, every manoeuvre failing. Null if there is none.
// (ok(x, z, h): one more thing asked of a pose, e.g. that it leaves the ground he is to work on free)
function manOpenPoseNear(v, p, rMin, rMax, headingOf = null, near = null, ok = null) {
      const m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || typeof drvSize !== 'function') return null;
      const me = drvSize(v, m), hard = manHardGrid(p, null, me), others = drvOtherVehicles(me), fp = manFootprint(me);
      const ref = near || p, found = [];
      for (let r = rMin; r <= rMax + 1e-6; r += PATH_CELL) {
        for (let a = 0; a < 24; a++) {
          const x = p.x + Math.cos(a / 24 * Math.PI * 2) * r, z = p.z + Math.sin(a / 24 * Math.PI * 2) * r;
          const hs = headingOf ? [headingOf(x, z)] : Array.from({ length: 12 }, (_, k) => k / 12 * Math.PI * 2);
          for (const h of hs) if ((!ok || ok(x, z, h)) && manPoseHits(x, z, h, me, hard, others, fp) === 0) { found.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, h: manWrap(h) }); break; }
        }
        if (found.length) break;   // the nearest ring that has room
      }
      found.sort((a, b) => Math.hypot(a.x - ref.x, a.z - ref.z) - Math.hypot(b.x - ref.x, b.z - ref.z));
      return found[0] || null;
    }
// The plain route distance to the goal from every cell (round the widened obstacles), for the heuristic
function manDistMap(goal, blocked, cost) {
      const job = manDistJob(goal, blocked, cost);
      job.step(Infinity);
      return job.d;
    }
// The same, a slice at a time: step(until) works until that moment (performance.now()) and is true once it is all there
function manDistJob(goal, blocked, cost) {
      const d = new Float32Array(PATH_COLS * PATH_ROWS).fill(Infinity), g = drvCell(goal.x, goal.z);
      if (g < 0) return { d, step: () => true };
      d[g] = 0;
      const S = { d, blocked, cost, hf: new Float64Array(4096), hi: new Int32Array(4096), len: 1, left: MAN_DIST_CELLS };
      S.hi[0] = g;
      const step = until => {
        while (manDistCells(S, 128)) if (performance.now() >= until) return false;
        return true;
      };
      return { d, step };
    }
// The next `n` cells of it; false when there are none left.
// (The distances are kept and compared in 32 bits. Compared with the 64-bit value, one rounded up let the same cell in
// again and again, 16 ms of it, and the map ended by that some 3000 cells from the goal: BUG-124. It ends there still, on
// purpose: over 528 turns the whole 90 u lost 5 that worked and took 34 % more search, because round corners it drew the
// search into places the machine cannot turn in; ended here none was lost in 616)
const MAN_DIST_CELLS = 3000;
function manDistCells(S, n) {
      let F = S.hf, I = S.hi, len = S.len;
      const D = S.d, B = S.blocked, K = S.cost, C = PATH_COLS, R = PATH_ROWS, straight = PATH_CELL, across = 1.414 * PATH_CELL;
      for (; n > 0; n--) {
        if (!len) return false;
        const cur = I[0], f = F[0], lf = F[--len], li = I[len];
        if (len) {
          let q = 0;
          for (;;) {
            const a = 2 * q + 1, b = a + 1;
            let m = q, mf = lf;
            if (a < len && F[a] < mf) { m = a; mf = F[a]; }
            if (b < len && F[b] < mf) { m = b; mf = F[b]; }
            if (m === q) break;
            F[q] = mf; I[q] = I[m]; q = m;
          }
          F[q] = lf; I[q] = li;
        }
        if (f > D[cur] + 1e-6) continue;
        if (f > 90 || S.left-- <= 0) return false;
        const c0 = cur % C, r0 = (cur / C) | 0;
        for (let dr = -1; dr <= 1; dr++) {
          const nr = r0 + dr;
          if (nr < 0 || nr >= R) continue;
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nc = c0 + dc;
            if (nc < 0 || nc >= C) continue;
            const m = nr * C + nc;
            if (B[m]) continue;
            const nd = Math.fround(f + (dr && dc ? across : straight) * (K ? Math.min(K[m], 3) : 1));
            if (!(nd < D[m])) continue;
            D[m] = nd;
            if (len === F.length) { const f2 = new Float64Array(len * 2), i2 = new Int32Array(len * 2); f2.set(F); i2.set(I); S.hf = F = f2; S.hi = I = i2; }
            let q = len++;
            while (q > 0) { const p = (q - 1) >> 1; if (F[p] <= nd) break; F[q] = F[p]; I[q] = I[p]; q = p; }
            F[q] = nd; I[q] = m;
          }
        }
      }
      S.len = len;
      return true;
    }
// Plan from pose `s` ({x, z, h}) to `goal` ({x, z, h or null}); returns [{x, z, h, rev}] or null
// The search as a job that can run a slice at a time (job.step(ms) -> { done, traj }): a plan that takes long
// is spread over frames while the machine holds still (manConsider, manPose), instead of freezing one frame.
// Its whole budget is the same as one plan's was (MAN_MAX_EXP expansions, MAN_MAX_MS of search), so a plan
// that took 10-12k expansions is still found (a 250 ms abort cut those and broke the haul).
// What it needs first (the ground widened, the distances to the goal) is made inside the slices too: it was 30 to 60 ms
// on top of the route search in the frame that asked. `share` is what manLoop has just worked out for the same turn.
const MAN_BIKE_LEGS = 3;
// The ground a turn may take, looked at before it is planned: a square of the map never looked at counted as clear, and how many there were hung on how
// fast the computer was. The grain truck at the meadow planned seven legs among trees it did not know, stood in their boughs and turned back.
// (js/rigplan.js does the same for its own search.) Null: all of it is known; else a generator, one square a step
const MAN_LOOK = 16;
function manLook(s, goal) {
      if (typeof vsLookAtSteps !== 'function' || !vsUnseen([s, goal], MAN_LOOK)) return null;
      return vsLookAtSteps([s, goal], MAN_LOOK);
    }
// (true once it has all been looked at)
function manLooked(look, until) {
      while (!look.next().done) if (performance.now() >= until) return false;
      return true;
    }
function manPlanJob(s, goal, me, opts = {}, share = null) {
      const look = manLook(s, goal);
      if (!look) return manPlanSeen(s, goal, me, opts, share);
      let job = null;
      return { step: ms => {
        const t0 = performance.now();
        if (!job) { if (!manLooked(look, t0 + ms)) return { done: false }; job = manPlanSeen(s, goal, me, opts); }   // (without `share`: that was worked out before)
        return job.step(Math.max(0, ms - (performance.now() - t0)));
      } };
    }
function manPlanSeen(s, goal, me, opts = {}, share = null) {
      const t0 = performance.now();
      let spent = 0;
      manStats.plans++;
      const hard = (share && share.hard) || manHardGrid(goal, s, me), others = (share && share.others) || drvOtherVehicles(me), fp = manFootprint(me);
      const k = Math.max(0, Math.round((me.half - 0.25) / PATH_CELL));
      const roads = drvRoads();
      let dist = null, distJob = null;
      const R = me.tracked ? Math.max(1.6, me.len * 0.32) : me.turnR;
      const N = PATH_COLS * PATH_ROWS;
      if (!manBuf || manBuf.length !== N * MAN_HEADINGS) manBuf = new Float32Array(N * MAN_HEADINGS);
      const best = manBuf;
      const hbin = h => ((Math.round(manWrap(h) / (Math.PI * 2) * MAN_HEADINGS) % MAN_HEADINGS) + MAN_HEADINGS) % MAN_HEADINGS;
      const nodes = [], hf = [], hi = [];
      const push = (f, i) => { let q = hf.length; hf.push(f); hi.push(i); while (q > 0) { const p = (q - 1) >> 1; if (hf[p] <= f) break; hf[q] = hf[p]; hi[q] = hi[p]; q = p; } hf[q] = f; hi[q] = i; };
      const pop = () => { const top = hi[0], lf = hf.pop(), li = hi.pop(), n = hf.length; if (n) { let q = 0; for (;;) { const a = 2 * q + 1, b = a + 1; let m = q, mf = lf; if (a < n && hf[a] < mf) { m = a; mf = hf[a]; } if (b < n && hf[b] < mf) { m = b; mf = hf[b]; } if (m === q) break; hf[q] = hf[m]; hi[q] = hi[m]; q = m; } hf[q] = lf; hi[q] = li; } return top; };
      const heur = (x, z, h) => {
        const i = drvCell(x, z), dm = i >= 0 ? dist[i] : Infinity, e = Math.hypot(goal.x - x, goal.z - z);
        let hh = Number.isFinite(dm) ? Math.max(dm, e) : e * 2.5;
        if (goal.h !== null && goal.h !== undefined && e < R * 2) hh += Math.abs(manWrap(goal.h - h)) * R * 0.5;
        return hh;
      };
      // (a machine parked a little over an edge may move off it: near the start a pose may touch no more than it did)
      const h0 = manPoseHits(s.x, s.z, s.h, me, hard, others, fp);
      let known = null;   // (what is drawn, looked up once a slice: it was a third of the search)
      const half = manHalfway(s, me, () => known);
      const deeper = manDeeper(s, me, fp), okPose = (x, z, h) => { const n = manPoseHits(x, z, h, me, hard, others, fp, known); return n === 0 || (n <= h0 && Math.hypot(x - s.x, z - s.z) < 3 && !(deeper && deeper(x, z, h))); };
      // (true once the search can begin)
      const prepare = until => {
        if (!distJob) {
          const G = drvDilate(hard, Math.max(0, k - 1));
          if (hard.near) for (let i = 0; i < G.length; i++) if (hard.near[i] < me.half * 0.8) G[i] = 1;
          distJob = manDistJob(goal, G, null);
          if (performance.now() >= until) return false;
        }
        if (!distJob.step(until)) return false;
        dist = distJob.d;
        best.fill(Infinity);
        nodes.push({ x: s.x, z: s.z, h: s.h, g: 0, p: -1, rev: false, st: 0 });
        push(heur(s.x, s.z, s.h), 0);
        return true;
      };
      const tolP = opts.tol || 1.0, tolH = opts.tolH || 0.3;
      let found = -1, exp = 0;
      const moves = [];
      for (const rev of [false, true]) for (const st of [-1, 0, 1]) moves.push([rev, st]);
      let timedOut = false, result = null;
      const finish = () => {
        manStats.lastExp = exp; manStats.ms += spent;
        if (found < 0) { drvNote(timedOut ? 'manoeuvre-timeout' : 'manoeuvre-failed', { exp, ms: Math.round(spent), wall: Math.round(performance.now() - t0) }); return null; }
        if (found === 0) return null;   // already there
        manStats.ok++;
        const out = [];
        for (let i = found; i >= 0; i = nodes[i].p) out.push({ x: nodes[i].x, z: nodes[i].z, h: nodes[i].h, rev: nodes[i].rev });
        out.reverse();
        if (out.length > 1) out[0].rev = out[1].rev;
        const legs = out.reduce((a, p, i) => a + (i && p.rev !== out[i - 1].rev ? 1 : 0), 0);
        // (a bike is not rocked to and fro to turn it: from three times on he gets off and lifts it round, js/bikehand.js. Eleven times, 35 s, between two houses)
        if (me.kind === 'bike' && legs >= MAN_BIKE_LEGS) { drvNote('manoeuvre-failed', { legs, exp }); return null; }
        drvNote('manoeuvre', { poses: out.length, legs, exp, ms: Math.round(spent), wall: Math.round(performance.now() - t0) });
        return out;
      };
      const step = sliceMs => {
        if (result) return result;
        if (!dist) {
          const p0 = performance.now();
          if (!prepare(p0 + sliceMs)) return { done: false };
          sliceMs -= performance.now() - p0;
          if (sliceMs <= 0) return { done: false };
        }
        const s0 = performance.now();
        known = typeof vsKnown === 'function' && hard.near ? vsKnown(me.artic ? null : me.v) : null;
        let more = false;
        while (hi.length && exp < (opts.maxExp || MAN_MAX_EXP)) {
          // (a cap on the search's own time as well; past it the search is given up and the driving falls back to
          // its turn legs. Each call does at most sliceMs of it; looked at every 256 places it ran up to 0.7 s over with a truck)
          if ((exp & 3) === 3) {
            const now = performance.now();
            if (manOverTime(spent + (now - s0), exp, opts.maxMs)) { timedOut = true; break; }
            if (now - s0 > sliceMs) { more = true; break; }
          }
          const ni = pop(), n = nodes[ni];
          exp++;
          if (Math.hypot(n.x - goal.x, n.z - goal.z) < tolP && (goal.h === null || goal.h === undefined || Math.abs(manWrap(n.h - goal.h)) < tolH)) { found = ni; break; }
          for (const [rev, st] of moves) {
            const d = rev ? -1 : 1;
            let x = n.x, z = n.z, h = n.h, ok = true;
            for (let sub = 1; sub <= 3 && ok; sub++) {
              const l = MAN_STEP / 3;
              if (half && !half(x + Math.sin(h + d * st * l / R / 2) * l / 2 * d, z + Math.cos(h + d * st * l / R / 2) * l / 2 * d, h + d * st * l / R / 2)) { ok = false; break; }
              h += d * st * l / R;
              x += Math.sin(h) * l * d; z += Math.cos(h) * l * d;
              ok = okPose(x, z, h);   // (each third of it: with the first left out the mixer's flank met the Workshop's corner between two clear poses)
            }
            if (!ok) continue;
            const ci = drvCell(x, z);
            if (ci < 0) continue;
            const key = ci * MAN_HEADINGS + hbin(h);
            const road = roads[ci] ? 1 : 1.6;
            const g = n.g + MAN_STEP * (rev ? 2.0 : 1) * road + (rev !== n.rev && n.p >= 0 ? 3.5 : 0) + (st !== n.st ? 0.25 : 0) + (st ? 0.08 : 0);
            if (g >= best[key]) continue;
            best[key] = g;
            nodes.push({ x, z, h, g, p: ni, rev, st });
            push(g + heur(x, z, h) * 1.15, nodes.length - 1);
          }
        }
        spent += performance.now() - s0;
        if (more) return { done: false };
        result = { done: true, traj: finish(), failed: found < 0, quick: spent <= MAN_SLICE_MS };
        return result;
      };
      return { step };
    }
// The whole search at once (up to MAN_MAX_MS)
function manPlan(s, goal, me, opts = {}) {
      return manPlanJob(s, goal, me, opts).step(Infinity).traj;
    }

// --- A forward loop when there is room -------------------------------------------------------------
// A wheeled machine with room to swing round turns the way a driver does: one forward loop at its turning
// circle (the shortest forward path, a turn, a straight and a turn: js/lowloader.js dubinsWords, the same
// curves the low-loader drives), its whole footprint plus MAN_LOOP_PAD clear of the ground it can't use,
// anything solid and other machines at every point. If the pose can only be reached by running a little past
// it, it runs past and backs the last metre (MAN_LOOP_BACK). manPlan's back-and-forth search is kept for tight
// spots, and the forward/back legs (js/driving.js drvStep) are the last resort.
const MAN_LOOP_PAD = 0.4;    // margin round the body on a loop (0.25 m)
const MAN_LOOP_BACK = 1.6;   // the most it backs at the end (1 m)
const manLoopLast = { key: '', at: 0, out: null };
// The two turn-turn-turn Dubins words (RLR, LRL), shorter than the turn-straight-turn ones for turning round in a
// small space (the teardrop loop a driver makes in a yard); same conventions as js/lowloader.js dubinsWords
function manDubinsCCC(a, b, R) {
      const t0 = Math.PI / 2 - a.h, t1 = Math.PI / 2 - b.h, dx = b.x - a.x, dy = b.z - a.z;
      const d = Math.hypot(dx, dy) / R, phi = Math.atan2(dy, dx), M = DUBINS_MOD;
      const al = M(t0 - phi), be = M(t1 - phi), sa = Math.sin(al), sb = Math.sin(be), ca = Math.cos(al), cb = Math.cos(be), cab = Math.cos(al - be);
      const out = [];
      let c = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
      if (Math.abs(c) <= 1) { const p = M(2 * Math.PI - Math.acos(c)), t = M(al - Math.atan2(ca - cb, d - sa + sb) + p / 2); out.push({ w: 'RLR', s: [t, p, M(al - be - t + p)] }); }
      c = (6 - d * d + 2 * cab + 2 * d * (sb - sa)) / 8;
      if (Math.abs(c) <= 1) { const p = M(2 * Math.PI - Math.acos(c)), t = M(-al - Math.atan2(ca - cb, d + sa - sb) + p / 2); out.push({ w: 'LRL', s: [t, p, M(M(be) - al - t + p)] }); }
      out.forEach(o => { o.len = (o.s[0] + o.s[1] + o.s[2]) * R; });
      return out;
    }
function manLoop(s, goal, me, share = null) {
      if (!me || me.tracked || me.artic || typeof dubinsWords !== 'function' || goal.h === null || goal.h === undefined) return null;
      const key = [s.x, s.z, goal.x, goal.z].map(n => n.toFixed(1)).join(',') + ',' + s.h.toFixed(2) + ',' + goal.h.toFixed(2) + ',' + me.v.id;
      const now = performance.now();
      if (manLoopLast.key === key && now - manLoopLast.at < 1500) return manLoopLast.out;
      const hard = manHardGrid(goal, s, me), others = drvOtherVehicles(me);
      if (share) Object.assign(share, { hard, others });
      const fp = manFootprint({ len: me.len + 2 * MAN_LOOP_PAD, half: me.half + MAN_LOOP_PAD, cx: me.cx });
      // (parked close to something, it may move away from it: near the start a pose may touch no more than it did)
      const h0 = manPoseHits(s.x, s.z, s.h, me, hard, others, fp);
      const deeper = manDeeper(s, me, fp), ok = q => { const n = manPoseHits(q.x, q.z, q.h, me, hard, others, fp); return n === 0 || (n <= h0 && Math.hypot(q.x - s.x, q.z - s.z) < 3 && !(deeper && deeper(q.x, q.z, q.h))); };
      const R = me.turnR, D = Math.hypot(goal.x - s.x, goal.z - s.z);
      let out = null, word = '';
      for (const back of [0, MAN_LOOP_BACK]) {
        const end = { x: goal.x + Math.sin(goal.h) * back, z: goal.z + Math.cos(goal.h) * back, h: goal.h };
        if (back && !ok(end)) continue;
        for (const w of dubinsWords(s, end, R).concat(manDubinsCCC(s, end, R)).sort((p, q) => p.len - q.len)) {
          // (not a long way round: a loop and a bit, at most, as for the low-loader)
          if (w.len > 3 * D + (2 * Math.PI + 4) * R) continue;
          const pts = dubinsSample(s, w, R, MAN_STEP);
          if (!pts.every(ok)) continue;
          out = [{ x: s.x, z: s.z, h: s.h, rev: false }].concat(pts.map(q => ({ x: q.x, z: q.z, h: q.h, rev: false })));
          if (back) { const n = Math.ceil(back / 0.4); for (let j = 1; j <= n; j++) { const d = back * (1 - j / n); out.push({ x: goal.x + Math.sin(goal.h) * d, z: goal.z + Math.cos(goal.h) * d, h: goal.h, rev: true }); } }
          out.loop = true;
          word = w.w + (back ? '+back' : '');
          break;
        }
        if (out) break;
      }
      Object.assign(manLoopLast, { key, at: now, out });
      drvNote(out ? 'loop' : 'loop-none', out ? { word, poses: out.length } : { to: [+goal.x.toFixed(1), +goal.z.toFixed(1)] });
      return out;
    }
// A long machine's corner on its way: one curve at its turning circle, begun before the corner, its whole body clear.
// Steering at the next point only once the last one was reached, the mixer's nose (7.3 u ahead of him) swung past the
// corner by the Disposal Pit into the end of Main Street and it stopped there for good (BUG-127). Its ground is
// js/rigplan.js rigGround: with the walking grid's 0.73 u round every wall no curve at all fits that corner.
const MAN_CORNER_LEN = 7.8;      // machines at least this long (4.9 m: the farm tractor, 7.87 u, drove into the town's edge as if it were a car, and found no way to turn out of it)
const MAN_CURVE_LEN = 7;         // the curve before a corner from this length on (4.4 m): the pickup swung out to the far side of a crossing first (BUG-277)
const MAN_CORNER_TURN = 0.35;    // corners sharper than this (20 degrees)
const MAN_CORNER_SPEED = 4;      // units a second (9 km/h)
const MAN_CORNER_ON = 7;         // the curve ends where the way goes on straight for this far
const MAN_CORNER_MS = 4;
const MAN_CORNER_SOON = 6;       // so far before the curve is looked for the ground is made ready
const manCornerLast = { x: Infinity, z: Infinity, planX: Infinity, planZ: Infinity, tries: 0, job: null, to: null, frame: null, solid: null, ground: null, at: null };
// The point `ahead` units along the route from p: { x, z, h: the way the route goes there, i: its leg }
function manAlong(p, route, ahead) {
      let ax = p.x, az = p.z, left = ahead;
      for (let i = 0; i < route.length; i++) {
        const q = route[i], L = Math.hypot(q.x - ax, q.z - az);
        if (L >= left && L > 1e-6) { const f = left / L; return { x: ax + (q.x - ax) * f, z: az + (q.z - az) * f, h: Math.atan2(q.x - ax, q.z - az), i }; }
        left -= L; ax = q.x; az = q.z;
      }
      return null;
    }
function manCorner(p, heading, speed, me) {
      if (manState.traj || !me || me.tracked || me.artic || me.len < MAN_CURVE_LEN || typeof currentPath === 'undefined' || currentPath.length < 2 || typeof rigGround !== 'function') return false;
      if ((typeof pathOffGrid === 'function' && pathOffGrid(p)) || (typeof maintTow !== 'undefined' && maintTow && maintTow.following && maintTow.tow && maintTow.tow.id === state.riding)) return false;
      const K = manCornerLast, R = me.turnR, dc = Math.hypot(currentPath[0].x - p.x, currentPath[0].z - p.z), gone = Math.hypot(p.x - K.x, p.z - K.z);
      if (dc > 2 * R + 8) return false;
      // (all looked at from here and none fits: again half a unit on; a slice a frame, however many steps it owes)
      const frame = typeof keloSim !== 'undefined' ? keloSim.lastT : null;
      if ((!K.job && gone < 0.5) || (frame !== null && K.frame === frame)) return false;
      const next = manAlong(p, currentPath, dc + 0.5);
      if (!next) K.job = null;
      if (!next || Math.abs(manWrap(next.h - heading)) < MAN_CORNER_TURN * 0.6) return false;
      // The places to aim for, leg by leg: where the way has settled into a new direction (a corner of the route is often
      // cut into two or three bends). Two legs at most: the one after the corner, and the next if it follows close behind
      const legs = [];
      for (let d = dc + 3; d < dc + 34; d += 2.5) {
        const q = manAlong(p, currentPath, d), on = q && manAlong(p, currentPath, d + MAN_CORNER_ON);
        if (!q) break;
        if (!q.i || pathOffGrid(q) || (on && Math.abs(manWrap(on.h - q.h)) > 0.3)) continue;
        const last = legs[legs.length - 1], same = last && Math.abs(manWrap(last[0].h - q.h)) < 0.3;
        if (!same && legs.length === 2) break;
        const leg = same ? last : [];
        if (!same) legs.push(leg);
        for (const side of [0, 0.7, -0.7, 1.4, -1.4]) leg.push({ x: q.x + Math.cos(q.h) * side, z: q.z - Math.sin(q.h) * side, h: q.h, i: q.i, rest: on ? MAN_CORNER_ON : Math.hypot(currentPath[q.i].x - q.x, currentPath[q.i].z - q.z) });
      }
      if (!legs.length) return false;
      const turn = Math.abs(manWrap(legs[0][0].h - heading)), left = dc - R * Math.tan(Math.min(turn, 2.2) / 2);   // (left: until its curve must begin)
      if (turn < MAN_CORNER_TURN || left > 8 + MAN_CORNER_SOON) return false;
      // (the ground there first, a slice a frame while the corner is still ahead: begun where the curve is looked for, the truck had
      // rolled on by the time it was there, and no curve fitted from where it was then)
      if (!K.job) {
        const s = { x: p.x, z: p.z, h: heading }, end = legs[legs.length - 1];
        if (!(K.solid || K.ground) || K.ride !== state.riding || Math.hypot(p.x - K.at.x, p.z - K.at.z) > 12 || Math.hypot(end[end.length - 1].x - K.to.x, end[end.length - 1].z - K.to.z) > 12) {
          const slice = { until: Infinity };
          Object.assign(K, { solid: null, ground: { slice, steps: rigGroundSteps(me, s, end[end.length - 1], [], RIG_FINE, slice) }, at: { x: p.x, z: p.z }, to: end[end.length - 1], ride: state.riding });
        }
        if (!K.solid) {
          K.frame = frame; K.ground.slice.until = performance.now() + (left > 8 ? MAN_CORNER_MS : MAN_SLICE_MS);
          const r = K.ground.steps.next();
          if (!r.done) return false;
          Object.assign(K, { solid: r.value, ground: null });
        }
      }
      if (left > 8) return false;
      if (!K.job) {
        K.job = manCornerJob({ x: p.x, z: p.z, h: heading }, legs, me, K.solid, drvOtherVehicles(me));
        K.job.next();
      }
      K.frame = frame;
      const r = K.job.next(performance.now() + MAN_CORNER_MS);
      if (!r.done) return false;
      K.job = null;
      const s = { x: p.x, z: p.z, h: heading }, C = r.value;
      Object.assign(K, { x: p.x, z: p.z });
      const begin = (g, pts) => {
        // (it has rolled on a little while they were looked at: the curve starts from where it is now)
        const w = dubinsWords(s, g, R).sort((q, w) => q.len - w.len).map(w => dubinsSample(s, w, R, 0.8)).find(q => Math.abs(q.length - pts.length) < 6 && q.every(C.ok));
        if (!w) return false;
        const arc = [{ x: s.x, z: s.z, h: s.h, rev: false }].concat(w.map(q => ({ x: q.x, z: q.z, h: q.h, rev: false })));
        arc.rolling = true;
        currentPath.splice(0, g.i);
        Object.assign(manState, { traj: arc, i: 0, s: 0, v: speed, pause: 0, goal: { ...state.targetPos }, rider: state.riding });
        drvNote('corner', { turn: +Math.abs(manWrap(g.h - heading)).toFixed(2), n: arc.length });
        return true;
      };
      if (C.arc && !C.short && begin(C.arc.g, C.arc.pts)) return true;
      // No curve fits, or only one that leaves no way round the next bend: the back-and-forth turn a driver makes there,
      // planned from here, while there is still room for it (from the corner itself there was none: the mixer stood
      // between the pit's wall and the town). Again 4 units on
      const since = Math.hypot(p.x - K.planX, p.z - K.planZ);
      const whole = Math.max(...legs.map(l => Math.abs(manWrap(l[0].h - heading))));   // (the turn over both bends)
      if (C.aims.length && (C.short || whole > 0.6) && since > 4) {
        const n = since < 12 ? K.tries + 1 : 0, aims = C.aims[n % C.aims.length], aim = aims[0];
        Object.assign(K, { planX: p.x, planZ: p.z, tries: n });
        if (manStart(s, { x: aim.x, z: aim.z, h: aim.h }, me, { tol: 1.2, tolH: 0.25, rig: true, solid: K.solid, aims }, { ...state.targetPos })) { drvNote('corner-plan', { turn: +turn.toFixed(2), short: Boolean(C.short) }); return true; }
      }
      return Boolean(C.arc) && begin(C.arc.g, C.arc.pts);
    }
// What there is at a corner, looked at a slice at a time (a generator: next(until) by performance.now):
// { arc: { g, pts } a curve from s, short: it ends where no curve goes on to the next leg, aims: where to plan a turn to, ok }
function* manCornerJob(s, legs, me, solid, others) {
      let until = yield;
      const R = me.turnR, bare = rigClear(me, solid, others), wide = rigClear(me, solid, others, RIG_PAD);
      const onward = (g, clear) => [0, 2, 4, 6].every(d => d > g.rest || clear({ x: g.x + Math.sin(g.h) * d, z: g.z + Math.cos(g.h) * d, h: g.h }));
      const okFrom = (a, clear) => { const stuck = !clear(a); return q => clear(q) || (stuck && Math.hypot(q.x - a.x, q.z - a.z) < 1.5); };
      // (a few poses along it first: most curves that do not fit are found out by those)
      const fits = (pts, ok) => { for (const k of [6, 1]) for (let i = pts.length - 1; i >= 0; i -= k) if (!ok(pts[i])) return false; return true; };
      function* curve(a, leg, most) {
        for (const clear of [wide, bare]) {
          const ok = okFrom(a, clear);
          for (const g of leg) {
            if (!onward(g, clear)) continue;
            for (const w of dubinsWords(a, g, R).sort((q, r) => q.len - r.len)) {
              if (w.len > most) break;
              if (performance.now() > until) until = yield;
              const pts = dubinsSample(a, w, R, 0.8);
              let bend = 0, h = a.h;
              for (const q of pts) { bend += Math.abs(manWrap(q.h - h)); h = q.h; }
              // (a corner, not a loop round to face the same way)
              if (bend <= Math.abs(manWrap(g.h - a.h)) + 1.4 && fits(pts, ok)) return { g, pts };
            }
          }
        }
        return null;
      }
      const out = { arc: yield* curve(s, legs[0], 60), short: false, aims: [], ok: okFrom(s, bare) };
      if (legs[1]) {
        const on = out.arc && (yield* curve(out.arc.pts[out.arc.pts.length - 1], legs[1], 45));
        if (!on) {
          const both = yield* curve(s, legs[1], 70);
          if (both) out.arc = both; else out.short = Boolean(out.arc);
        }
      }
      // (aimed past the next bend only when the first leg alone leaves no way round it; the other leg is the second try)
      // (a leg of a few units between two bends is no place to line up on at all)
      out.aims = (legs[1] && (out.short || (!out.arc && legs[0].length <= 10)) ? [legs[1], legs[0]] : legs).map(l => l.filter(g => onward(g, bare)).slice(0, 24)).filter(l => l.length);
      return out;
    }
// --- No part of a long machine over the town's edge (BUG-128) -----------------------------------------------
// When no curve and no turn fits a corner, the plain steering drove on through it, up to 1.3 u of the mixer's side over
// the footpaths of the town. Where its steering would take it is looked at ahead of it: seen in time, a turn onto the
// way on is planned from there; at the edge it stops, backs straight up to where there is room, and plans again.
const MAN_TOWN_LOOK = 12;        // units ahead: a turn is planned
const MAN_TOWN_STOP = 1.2;       // and this far from it, over what it takes to stop, it stops
const MAN_TOWN_BACK = 5;         // units backed up before the next plan
const MAN_TOWN_TRIES = 4;
const MAN_TOWN_MS = 2.5;   // (of a frame, for the ground of a turn at the town's edge)
const manTown = { ride: null, tries: 0, at: null, plan: null, back: null, frame: null, near: Infinity };
// How far the body reaches into the town at a pose (0: not at all)
function manTownDepth(x, z, h, me, fp) {
      const T = TOWN_NO_VEHICLES, r = me.len, fx = Math.sin(h), fz = Math.cos(h);
      if (x < T.minX - r || x > T.maxX + r || z < T.minZ - r || z > T.maxZ + r) return 0;
      let deep = 0;
      for (const [a, b] of fp) {
        const X = x + fx * a + fz * b, Z = z + fz * a - fx * b;
        deep = Math.max(deep, Math.min(X - T.minX, T.maxX - X, Z - T.minZ, T.maxZ - Z));
      }
      return deep;
    }
// A planned move may go on for its first units over the margins it stands in at the start s, but a long machine never further
// into the town than it stands (BUG-128: up to 0.55 u), and nobody deeper into what is drawn there, by the last check's own measure
// (js/vehiclesolid.js vsDeeper: a plan that began a hair nearer to the Workshop's corner was held 27 times, and made again each time).
// The test for that, or null for the others
function manDeeper(s, me, fp) {
      const drawn = typeof vsDeeper === 'function' && me.v && !me.artic ? vsDeeper(me.v, s) : null;
      if (typeof TOWN_NO_VEHICLES === 'undefined' || me.len < MAN_CORNER_LEN) return drawn;
      const d0 = manTownDepth(s.x, s.z, s.h, me, fp);
      return (x, z, h) => manTownDepth(x, z, h, me, fp) > d0 + 0.02 || Boolean(drawn && drawn(x, z, h));
    }
// Between two poses that are looked at, the tail of a long truck swings a foot sideways, 8 u behind its middle: the wrecker's back corner
// went into the Workshop's corner between two clear ones. So what is drawn is looked at half way as well (a few lookups where all is
// clear). Null without the drawn squares
function manHalfway(s, me, known = () => null) {
      if (typeof vsPoseHits !== 'function' || !vsReady()) return null;   // (short ones too: they turn tighter, BUG-272, a loaded forklift among trees)
      const size = { len: me.len, half: me.half, cx: me.cx || 0 }, v = me.artic ? null : me.v;
      return (x, z, h) => Math.hypot(x - s.x, z - s.z) < 3 || vsPoseHits(v, x, z, h, size, 0, known()) === 0;
    }
// How far it gets, steered along `route` as the plain driving steers it, before its body is further into the town than
// it is now: units, Infinity if it stays out for `far`
function manTownAhead(p, heading, me, route, far) {
      const fp = manFootprint(me), now = manTownDepth(p.x, p.z, heading, me, fp), ds = 0.4;
      let x = p.x, z = p.z, h = heading, i = 0;
      for (let d = ds; d <= far; d += ds) {
        while (i < route.length - 1) {
          const a = route[i], b = route[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), off = Math.hypot(a.x - x, a.z - z);
          if (L > 1e-6 && off > 0.45 && !(off < Math.max(2.2, me.half + 1.5) && (x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z) >= 0)) break;
          i++;
        }
        const e = manWrap(Math.atan2(route[i].x - x, route[i].z - z) - h);
        h += Math.max(-ds / me.turnR, Math.min(ds / me.turnR, e));
        x += Math.sin(h) * ds; z += Math.cos(h) * ds;
        if (manTownDepth(x, z, h, me, fp) > now + 0.02) return d;
      }
      return Infinity;
    }
// How far straight back (up to `d`) its body touches nothing and goes no further into the town. (From where it stands it may
// already be within the margins round things, js/rigplan.js RIG_FINE: out of those over the first units, never deeper in.
// Asked to be clear of them at once, it had no way back at the yard's corner and drove on into the town, BUG-128)
const MAN_BACK_OUT = 2.5;
function manBackRoom(p, heading, me, d, solid) {
      const others = drvOtherVehicles(me), clear = rigClear(me, solid, others), fp = manFootprint(me), in0 = manTownDepth(p.x, p.z, heading, me, fp);
      const fit = rigFit(me, null, solid, others), n0 = fit({ x: p.x, z: p.z, h: heading });
      let room = 0;
      for (let k = 0.25; k <= d + 1e-6; k += 0.25) {
        const q = { x: p.x - Math.sin(heading) * k, z: p.z - Math.cos(heading) * k, h: heading };
        if (clear(q)) room = k;
        else if (!n0 || k > MAN_BACK_OUT || fit(q) > n0 || manTownDepth(q.x, q.z, heading, me, fp) > in0 + 0.01) break;
      }
      return room;
    }
// The movement of this step when the plain steering must not have it (as js/driving.js drvStep gives it), or null
function manTownGuard(p, heading, speed, me) {
      if (typeof TOWN_NO_VEHICLES === 'undefined') return null;
      const K = manTown, T = TOWN_NO_VEHICLES, r = me.len + MAN_TOWN_LOOK;
      if (me.tracked || me.artic || me.len < MAN_CORNER_LEN || manState.traj || !currentPath.length || typeof rigGround !== 'function') return null;
      if (p.x < T.minX - r || p.x > T.maxX + r || p.z < T.minZ - r || p.z > T.maxZ + r) { K.back = null; K.tries = 0; K.job = null; K.stand = false; return null; }
      if (typeof maintTow !== 'undefined' && maintTow && maintTow.following && maintTow.tow && maintTow.tow.id === state.riding) return null;
      if (K.ride !== state.riding || (K.at && Math.hypot(p.x - K.at.x, p.z - K.at.z) > 25)) Object.assign(K, { ride: state.riding, tries: 0, at: null, plan: null, back: null, frame: null, near: Infinity, job: null, stand: false });
      const pose = { x: p.x, z: p.z, h: heading }, still = { rev: false, rateCap: 0, creep: 0, hold: true };
      // (the ground for it is laid out MAN_TOWN_MS a frame: 40 ms of one frame in one go. Null: not all of it yet. Meanwhile it drives on, or stands where it has to)
      const now = performance.now(), step = typeof keloSim !== 'undefined' ? keloSim.lastT : null, far = () => manAlong(p, currentPath, 34) || Object.assign({ h: heading }, currentPath[currentPath.length - 1]);
      const ground = (why, goal) => {
        let J = K.job; if (!J || J.why !== why || now - J.last > 1000 || Math.hypot(p.x - J.x, p.z - J.z) > 4) { const slice = { until: 0 }; J = K.job = { why, x: p.x, z: p.z, slice, step: null, last: now, steps: rigGroundSteps(me, pose, goal(), [], RIG_FINE, slice) }; }
        if (step !== null && J.step === step) return null;
        J.step = step; J.last = now; J.slice.until = step === null ? Infinity : now + MAN_TOWN_MS;
        const r = J.steps.next(); if (!r.done) return null; K.job = null; return r.value;
      };
      const plan = solid => {
        K.at = K.at || { x: p.x, z: p.z }; K.plan = { x: p.x, z: p.z };
        const aims = [], others = drvOtherVehicles(me), wide = rigClear(me, solid, others, RIG_PAD), bare = rigClear(me, solid, others);
        for (const clear of [wide, bare]) for (const side of [0, 0.8, -0.8]) for (let d = 10; d <= 34; d += 4) {
          const q = manAlong(p, currentPath, d);
          if (!q || aims.length >= 6) continue;
          const g = { x: q.x + Math.cos(q.h) * side, z: q.z - Math.sin(q.h) * side, h: q.h }, on = { x: g.x + Math.sin(g.h) * 3, z: g.z + Math.cos(g.h) * 3, h: g.h };
          if (clear(g) && clear(on) && !aims.some(a => Math.hypot(a.x - g.x, a.z - g.z) < 1)) aims.push(g);
        }
        drvNote('town-plan', { aims: aims.length, tries: K.tries });
        return aims.length > 0 && manStart(pose, aims[0], me, { tol: 1.2, tolH: 0.25, rig: true, solid, aims }, { ...state.targetPos });
      };
      // (no curve on from here: backing and filling, as to turn round, onto the route further on)
      const shunt = () => {
        const P = manRouteOpen(manRouteTarget(p, currentPath, me), p, me);
        drvNote('town-shunt', { tries: K.tries });
        return manStart(pose, { x: P.x, z: P.z, h: P.h }, me, { tol: 1.5, tolH: 0.45 }, { ...state.targetPos });
      };
      if (K.back) {
        const gone = Math.hypot(p.x - K.back.x, p.z - K.back.z);
        if (gone < K.back.room && rigClear(me, () => false, drvOtherVehicles(me))({ x: p.x - Math.sin(heading), z: p.z - Math.cos(heading), h: heading })) return { rev: true, rateCap: 0.01, creep: 0.8, hold: false };
        if (speed > 0.05) return Object.assign(still, { rev: true });
        K.back = null; K.near = Infinity; K.stand = true;
      }
      if (K.stand) {
        const solid = ground('stand', far); if (!solid) return still;
        K.stand = false; if (!plan(solid)) shunt();
        return still;
      }
      // (looked at once a frame, however many steps the frame owes)
      const frame = typeof keloSim !== 'undefined' ? keloSim.lastT : null;
      if (frame === null || frame !== K.frame) { K.frame = frame; K.near = manTownAhead(p, heading, me, currentPath, MAN_TOWN_LOOK); }
      if (K.near === Infinity) return null;
      let laying = false;
      if (!K.plan || Math.hypot(p.x - K.plan.x, p.z - K.plan.z) > 3) { const solid = ground('on', far); if (!solid) laying = true; else if (plan(solid)) return still; }
      if (K.near > MAN_TOWN_STOP + speed * speed / 10 + speed / 5) return null;   // (js/motion.js: 5 u/s2, easing out)
      if (speed > 0.05 || laying) return still;
      // (stopped at the edge: never on into the town. With every plan tried it stands there, and the walk's own watch gives up)
      if (K.tries >= MAN_TOWN_TRIES) return Object.assign(still, { over: true });
      const solid = ground('back', () => pose); if (!solid) return still;
      K.tries++;
      const room = manBackRoom(p, heading, me, MAN_TOWN_BACK, solid);
      if (room < 1) { drvNote('town-no-way-back', { tries: K.tries }); shunt(); return still; }
      K.back = { x: p.x, z: p.z, room };
      drvNote('town-back', { near: +K.near.toFixed(1), tries: K.tries });
      return still;
    }
// Where a manoeuvre onto a route ends: a point on the route about one and a half lengths on, lined up with it
function manRouteTarget(from, route, me, more = 0) {
      const ahead = Math.max(8, me.len * 1.5) + more;
      let ax = from.x, az = from.z, left = ahead;
      for (const q of route) { const L = Math.hypot(q.x - ax, q.z - az); if (L >= left) { const f = left / L; return { x: ax + (q.x - ax) * f, z: az + (q.z - az) * f, h: Math.atan2(q.x - ax, q.z - az) }; } left -= L; ax = q.x; az = q.z; }
      const q = route[route.length - 1];
      return { x: q.x, z: q.z, h: Math.atan2(q.x - from.x, q.z - from.z) };
    }

// The same point moved sideways, by up to 2 units, to where the whole machine has room, if it has none there. A corner of
// the route ticked off early left the line to the next one along the Workshop's wall: the pickup coming down the haul road
// was to end its turn with its side in the wall, no such turn was found, and it gave up at the corner, 40 u from its bay
function manRouteOpen(P, from, me) {
      if (typeof pathOffGrid === 'function' && pathOffGrid(P)) return P;
      const hard = manHardGrid(P, from, me), others = drvOtherVehicles(me), fp = manFootprint(me), sx = Math.cos(P.h), sz = -Math.sin(P.h);
      for (const d of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6, 2, -2]) {
        const q = { x: P.x + sx * d, z: P.z + sz * d, h: P.h };
        if (manPoseHits(q.x, q.z, q.h, me, hard, others, fp) === 0) return q;
      }
      return P;
    }

// The point a turn onto the route ends at: the first a length and a half on that has room for a long machine, else a little further along the route. (One
// on the slant across a corner, where the recovery truck has no room to stand, was moved straight on along the slant, to a place it could not
// reach: 8 s of looking, then eleven legs forward and back)
const MAN_AIM_MORE = [0, 5, 10, 15, 20];
function manRouteAim(from, route, me) {
      let first = null;
      for (const more of me.len >= MAN_CORNER_LEN && !me.tracked ? MAN_AIM_MORE : [0]) {
        const P = manRouteOpen(manRouteTarget(from, route, me, more), from, me); first = first || P;
        if (more === 0 && me.len < MAN_CORNER_LEN || typeof pathOffGrid === 'function' && pathOffGrid(P) || manPoseHits(P.x, P.z, P.h, me, manHardGrid(P, from, me), drvOtherVehicles(me), manFootprint(me)) === 0) return P;
      }
      return first;
    }

// --- When to manoeuvre, and following one -------------------------------------------------------------
const manState = { traj: null, i: 0, s: 0, v: 0, pause: 0, goal: null, tried: '', failed: [] };
function manParkingBays(me) {
      const bays = [];
      if (manPoseGoal) bays.push([manPoseGoal.x, manPoseGoal.z, manPoseGoal.rotY]);
      if (typeof YARD_HEAVY_BAYS !== 'undefined') bays.push(...YARD_HEAVY_BAYS);
      if (typeof MACHINE_PARK_BAYS !== 'undefined') bays.push(...MACHINE_PARK_BAYS);
      if (typeof MACHINE_PARK_OVERFLOW !== 'undefined') bays.push(...MACHINE_PARK_OVERFLOW);
      if (typeof YARD_SLOTS !== 'undefined') YARD_SLOTS.forEach(([x, z]) => bays.push([x, z, 0]));
      if (typeof FORKLIFT_CHARGER !== 'undefined' && FORKLIFT_CHARGER.park) bays.push([FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z, 0]);
      if (typeof farmParkingSlots === 'function') {
        const fs = farmParkingSlots();
        if (fs) fs.forEach(([x, z]) => bays.push([x, z, 0]));
      }
      if (typeof plantSpot === 'function') {
        const b = plantSpot('batch', 'bay');
        if (b) {
          bays.push([b.x, b.z, b.rotY || 0]);
        }
      }
      if (me && me.v && typeof vehicleTypeFor === 'function' && typeof parkingSlotsFor === 'function') {
        const type = vehicleTypeFor(me.v.name);
        const own = type ? parkingSlotsFor(type, me.v.name) : null;
        if (own) own.forEach(s => bays.push([s[0], s[1], s[2] !== undefined ? s[2] : 0]));
      }
      return bays;
    }

// A manoeuvre from s to goal: a forward loop if there is room, else the back-and-forth search. A search that is
// not done in one slice goes on over the next frames (manPose) with the machine held where it stands.
// A plan that found nothing (failed or ran out of time) is remembered with where it started and where it was going:
// it is not searched again from the same spot (manFailedHere) and the driving goes on with its turn legs. Asked
// again every 2.5 s (manTurnNow), the same search held the pickup still for 2 s at a time, for good (the soak's
// vehicle-stuck at (20.2,-27): 147 timeouts, 0.5 u gained in 72 game seconds).
function manFailedHere(s, goal) {
      return (manState.failed || []).some(f => Math.hypot(f.x - s.x, f.z - s.z) < 1.5 && Math.abs(manWrap(f.h - s.h)) < 0.35 && Math.hypot(f.gx - goal.x, f.gz - goal.z) < 1);
    }
function manRememberFailed(s, goal) {
      const F = manState.failed || (manState.failed = []);
      F.push({ x: s.x, z: s.z, h: s.h, gx: goal.x, gz: goal.z });
      if (F.length > 6) F.shift();
    }
// `next`: what to try if there is no such plan (a bay it can't turn into: a turn onto the route instead)
// Rolling when a turn is to be planned: it brakes straight on and the plan starts from where it will stand. (Held where it
// was at once, the mixer stopped dead from 16 u/s at the yard's corner, BUG-212.) Null when it stands already or has no
// room to roll out: held at once, as before
const MAN_ROLL_STOP = 5;   // u/s2, about 3 m/s2
function manRollOut(s, me, opts) {
      const v = typeof keloMotion !== 'undefined' && !(typeof drvState !== 'undefined' && drvState.rev) ? keloMotion.speed || 0 : 0;
      if (v < 0.5 || me.tracked || me.artic || me.len < MAN_CORNER_LEN || typeof rigGround !== 'function') return null;
      const d = v * v / (2 * MAN_ROLL_STOP), at = k => ({ x: s.x + Math.sin(s.h) * k, z: s.z + Math.cos(s.h) * k, h: s.h }), to = at(d);
      const clear = rigClear(me, opts.solid || rigGround(me, s, to), drvOtherVehicles(me));
      for (let k = Math.min(0.5, d); k < d; k += 0.5) if (!clear(at(k))) return null;
      return clear(to) ? { from: s, to, d, gone: 0, v } : null;
    }
// Its next pose rolling out, or null once it stands
function manRollPose(r, dt) {
      if (!r || r.gone >= r.d) return null;
      r.v = Math.max(0.2, r.v - MAN_ROLL_STOP * dt);
      r.gone = Math.min(r.d, r.gone + r.v * dt);
      return { x: r.from.x + Math.sin(r.from.h) * r.gone, z: r.from.z + Math.cos(r.from.h) * r.gone, h: r.from.h, v: r.gone >= r.d ? 0 : r.v, rev: false };
    }
// On the way to a sharp corner a long truck slows down in time: how fast it may go here (units a second)
const MAN_APPROACH_STOP = 2.5, MAN_APPROACH_LOOK = 60;
const manApproachLast = { frame: null, v: Infinity };
function manApproach(p) {
      const me = drvRiding();
      if (!me || me.tracked || me.artic || me.len < MAN_CORNER_LEN || manState.traj || typeof currentPath === 'undefined' || currentPath.length < 2) return Infinity;
      const K = manApproachLast, frame = typeof keloSim !== 'undefined' ? keloSim.lastT : null;
      if (frame !== null && K.frame === frame) return K.v;
      K.frame = frame; K.v = Infinity;
      let x = p.x, z = p.z, gone = 0;
      for (let i = 0; i < currentPath.length - 1 && gone < MAN_APPROACH_LOOK; i++) {
        const q = currentPath[i];
        gone += Math.hypot(q.x - x, q.z - z);
        // (the way 6 units before and after: a corner is often cut into two or three bends)
        const h0 = Math.atan2(q.x - x, q.z - z), n = manAlong(q, currentPath.slice(i + 1), 6) || { h: h0 }, turn = Math.abs(manWrap(n.h - h0));
        x = q.x; z = q.z;
        if (gone < 0.5 || turn < 0.6) continue;
        const left = gone - me.turnR * Math.tan(Math.min(turn, 2.2) / 2) - 8;   // (8: from there a turn is planned, manCorner)
        K.v = Math.min(K.v, Math.sqrt(MAN_CORNER_SPEED * MAN_CORNER_SPEED + 2 * MAN_APPROACH_STOP * Math.max(0, left)));
      }
      return K.v;
    }
function manStart(s, goal, me, opts, to, next = null) {
      if (manFailedHere(s, goal)) { drvNote('manoeuvre-skip'); return false; }
      const roll = manRollOut(s, me, opts);   // (still rolling: planned from where it comes to a stand)
      if (roll) s = roll.to;
      if (roll && manFailedHere(s, goal)) { drvNote('manoeuvre-skip'); return false; }
      const begin = traj => { Object.assign(manState, { traj, i: 0, s: 0, v: 0, pause: 0, goal: to, rider: state.riding }); return true; };
      const close = opts.tolH < 0.1;   // (into a bay)
      const share = {}, search = () => (opts.aims ? rigCornerJob(s, opts.aims, me, opts) : manPlanJob(s, goal, me, opts, share));
      // (still rolling: the loop in the next frame, what the search needs in the one after, then the search. All of it in the frame that
      // had looked for the way as well was one frame of 97 to 111 ms in the middle of the mixer's drive. The same where the ground has to be looked at first)
      const look = manLook(s, goal);
      if (roll || look) {
        let seen = !look, looked = false, job = null;
        const hold = [{ x: s.x, z: s.z, h: s.h, rev: false }];
        hold.pending = { step: ms => {
          if (!seen) { seen = manLooked(look, performance.now() + ms); return { done: false }; }
          // (found at once, from where it will stand: it rolls out to there first. Begun at once it jumped there, 2.3 u, BUG-212)
          if (!looked) { looked = true; const loop = manLoop(s, goal, me, share); return loop ? { done: true, traj: loop } : { done: false }; }
          if (!job) { job = search(); return { done: false }; }
          return job.step(ms);
        } };
        if (typeof keloSim !== 'undefined') hold.pending.frame = keloSim.lastT;
        Object.assign(hold, { from: s, goal, next: roll ? null : next, roll, close });   // (next plans from where it was when it began to roll: set back there it jumped 2.4 u)
        drvNote('manoeuvre-planning');
        return begin(hold);
      }
      const loop = manLoop(s, goal, me, share);
      if (loop) return begin(Object.assign(loop, { from: s, goal }));   // (as manPose does with one that was searched for)
      // (the search itself begins with the next frame: this one has had the route search and the loop)
      const job = search();
      const hold = [{ x: s.x, z: s.z, h: s.h, rev: false }];
      if (typeof keloSim !== 'undefined') job.frame = keloSim.lastT;   // (not in the second step of this same frame either: manPose)
      hold.pending = job; hold.from = s; hold.goal = goal; hold.next = next; hold.close = close;
      drvNote('manoeuvre-planning');
      return begin(hold);
    }
// Called from the route planner (driving.js findPath wrapper) with the route it found
const MAN_AHEAD = 1;
function manConsider(from, route, to, force = false, noBay = false) {
      const me = drvRiding();
      if (!me || !route || !route.length || manState.traj) return false;
      // (with a machine on the tow behind: no backing-and-filling, which would push it or jackknife it; the
      // tow truck picks the end it lifts so it sets off the right way, js/maintenance.js)
      if (typeof maintTow !== 'undefined' && maintTow && maintTow.following && maintTow.tow && maintTow.tow.id === state.riding) return false;
      // (an articulated rig, the low-loader, is never backed and filled: its trailer would fold; it drives in
      // straight instead, js/lowloader.js)
      if (me.kind === 'lowloader' || me.artic) return false;
      const h = state.botRotY || 0;
      // a parking bay: the last stretch is planned into the bay with the bay's heading
      const bay = noBay ? null : manParkingBays(me).find(([x, z]) => Math.hypot(x - to.x, z - to.z) < 1);
      if (bay && Math.hypot(from.x - bay[0], from.z - bay[1]) < (manPoseGoal && bay[0] === manPoseGoal.x && bay[1] === manPoseGoal.z ? 40 : 26)) {
        const key = 'bay:' + bay[0] + ',' + bay[1];
        if (manState.tried === key && !force) return false;
        manState.tried = key;
        const rot = bay[2] !== undefined ? bay[2] : 0;
        const bs = { x: from.x, z: from.z, h }, bg = { x: bay[0], z: bay[1], h: rot + Math.PI / 2 };
        if (manStart(bs, bg, me, { tol: 0.5, tolH: 0.08, maxExp: 70000 }, to, () => manConsider(from, route, to, force, true))) return true;
      }
      // the route starts well off its heading, or it stands in a bay: a manoeuvre onto the route
      // (by the first point of it a little way off: along the roads past the grid's edge the way begins right where it stands, the direction to that
      // point was any direction, and the bike planned a turn every 8 u all along the open road, a minute longer home from the mountain, BUG-595)
      const w = route.find(q => Math.hypot(q.x - from.x, q.z - from.z) >= MAN_AHEAD) || route[route.length - 1], off = Math.abs(manWrap(Math.atan2(w.x - from.x, w.z - from.z) - h));
      const inBay = typeof inParkingArea === 'function' && inParkingArea(from.x, from.z, 0);
      if (off < 0.6 && !inBay && !force) return false;
      // (nearly there: the plain driving finishes it; re-planning a manoeuvre each time the route is asked for
      // near the goal only shuffled the machine back and forth)
      let rest = 0, rx = from.x, rz = from.z;
      for (const q of route) { rest += Math.hypot(q.x - rx, q.z - rz); rx = q.x; rz = q.z; }
      if (rest < Math.max(4, me.len * 0.6) && !force) return false;
      // a point on the route about one and a half lengths on, and the route's direction there
      const P = manRouteAim(from, route, me), dirH = P.h;
      if (off < 0.6 && inBay && !force) return false;
      const key = `${Math.round(from.x)},${Math.round(from.z)}>${Math.round(P.x)},${Math.round(P.z)}`;
      if (manState.tried === key && !force) return false;
      manState.tried = key;
      return manStart({ x: from.x, z: from.z, h }, { x: P.x, z: P.z, h: dirH }, me, { tol: 1.5, tolH: 0.45 }, to);
    }
// A crawler that stands on its spot turns there to face `h`, one track forward and one back, at a crawler's pace, where its
// body has room to swing. (Past the edge of the route grid no turn is planned for it, and the excavator stood 90 degrees
// off at the garage hall.) True if it has begun
const MAN_SPIN = 0.5;   // rad/s
function manSpinTo(p, from, h, me) {
      if (!me || !me.tracked || manState.traj || typeof rigGround !== 'function') return false;
      const s = { x: p.x, z: p.z, h: from }, clear = rigClear(me, rigGround(me, s, s, [], RIG_FINE), drvOtherVehicles(me));   // (closely: a gate post 0.4 u off its tail is no reason not to)
      if (!manSpinClear(p.x, p.z, from, h, clear)) return false;
      const T = [{ x: p.x, z: p.z, h: from, rev: false }];
      T.spin = h; T.turned = 0;
      Object.assign(manState, { traj: T, i: 0, s: 0, v: 0, pause: 0, goal: { ...state.targetPos }, rider: state.riding });
      return true;
    }
// Is there room for a crawler to turn at (x, z) from one heading to the other, the short way round?
function manSpinClear(x, z, from, to, clear) {
      const off = manWrap(to - from);
      for (let k = 0; k < Math.abs(off) + 0.1; k += 0.1) if (!clear({ x, z, h: from + Math.sign(off) * Math.min(k, Math.abs(off)) })) return false;
      return true;
    }
// Where a crawler turns to face h before a spot it has no room to turn on: straight ahead of the spot, from where it backs in,
// or behind it. Null when it has the room on the spot itself, or nowhere near. (The garage hall's: the excavator's boom,
// 9 u ahead of its middle, would swing into the hall's posts, BUG-213)
const MAN_SPIN_OUT = [3, 4, 5, 6, 8, 10, 12, -4, -6, -8, -10];
function manSpinPlace(from, to, h, me) {
      if (!me || !me.tracked || typeof rigGround !== 'function' || Math.hypot(to.x - from.x, to.z - from.z) < 6) return null;
      const solid = rigGround(me, { x: to.x, z: to.z, h }, { x: to.x, z: to.z, h }), clear = rigClear(me, solid, drvOtherVehicles(me));
      const way = (x, z) => Math.atan2(x - from.x, z - from.z);
      if (manSpinClear(to.x, to.z, way(to.x, to.z), h, clear)) return null;
      for (const d of MAN_SPIN_OUT) {
        const x = to.x + Math.sin(h) * d, z = to.z + Math.cos(h) * d;
        // (close by, the way there as well: with 15 u as the least, the excavator beside the garage hall drove straight at its
        // place 12 u off, its boom into the hall's corner)
        const L = Math.hypot(x - from.x, z - from.z), a = way(x, z);
        let ok = manSpinClear(x, z, a, h, clear);
        if (L < 15) for (let k = 0.5; ok && k < L; k += 0.5) ok = clear({ x: x - Math.sin(a) * k, z: z - Math.cos(a) * k, h: a });
        for (let k = 0; ok && k <= Math.abs(d); k += 0.5) ok = clear({ x: to.x + Math.sin(h) * Math.sign(d) * k, z: to.z + Math.cos(h) * Math.sign(d) * k, h });
        if (ok) return { x, z, d };
      }
      return null;
    }
// A crawler's way to a place close by, past the edge of the route grid: straight on or back till it has room to turn, a turn on the spot,
// straight over, a turn, straight in, its whole body clear all along. [{ spin: heading } or { x, z, rev }], or null. (Beside the garage
// hall the excavator could not turn where it stood, its tail at a door post; by legs forward and back it came at its place askew, its
// boom in the hall's corner, and the low-loader never got it)
const MAN_CRAWL_FAR = 30, MAN_CRAWL_OUT = [0, 1, 2, 3, 4, 6, 8, -1, -2, -3, -4, -6];
function manCrawl(from, to, h, me) {
      const D = Math.hypot(to.x - from.x, to.z - from.z);
      if (!me || !me.tracked || typeof rigGround !== 'function' || D < 1 || D > MAN_CRAWL_FAR) return null;
      const clear = rigClear(me, rigGround(me, from, { x: to.x, z: to.z, h }, [], RIG_FINE), drvOtherVehicles(me));
      const on = (p, a, d) => ({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }), run = (p, a, d) => { for (let k = 0.4; k < Math.abs(d) + 0.4; k += 0.4) { const q = on(p, a, Math.sign(d) * Math.min(k, Math.abs(d))); if (!clear({ x: q.x, z: q.z, h: a })) return false; } return true; };
      const A = MAN_CRAWL_OUT.filter(d => run(from, from.h, d)), B = [0, ...MAN_SPIN_OUT].filter(d => clear({ x: to.x, z: to.z, h }) && run(to, h, d)), ways = [];
      for (const d of A) for (const e of B) for (const rev of [false, true]) {
        const a = on(from, from.h, d), b = on(to, h, e), L = Math.hypot(b.x - a.x, b.z - a.z), w = L < 0.3 ? h : Math.atan2(b.x - a.x, b.z - a.z) + (rev ? Math.PI : 0);
        ways.push({ a, b, d, e, w, L, rev, cost: Math.abs(d) + Math.abs(e) + L * (rev ? 1.4 : 1) + 2 * Math.abs(manWrap(w - from.h)) + 2 * Math.abs(manWrap(h - w)) });
      }
      const W = ways.sort((p, q) => p.cost - q.cost).find(q => manSpinClear(q.a.x, q.a.z, from.h, q.w, clear) && run(q.a, q.w, q.rev ? -q.L : q.L) && manSpinClear(q.b.x, q.b.z, q.w, h, clear));
      if (!W) return null;
      const out = [];
      if (W.d) out.push({ ...W.a, rev: W.d < 0 });
      out.push({ spin: W.w });
      if (W.L >= 0.3) out.push({ ...W.b, rev: W.rev });
      out.push({ spin: h });
      if (W.e) out.push({ x: to.x, z: to.z, rev: W.e > 0 });
      return out;
    }
// From there onto the spot, straight, once it faces along the line to it
function manSpinRun(p, to, d) {
      const L = Math.hypot(to.x - p.x, to.z - p.z), a = Math.atan2(to.x - p.x, to.z - p.z), rev = d > 0, h = rev ? a + Math.PI : a, n = Math.max(1, Math.ceil(L / 0.4));
      const T = Array.from({ length: n + 1 }, (_, i) => ({ x: p.x + (to.x - p.x) * i / n, z: p.z + (to.z - p.z) * i / n, h, rev }));
      Object.assign(manState, { traj: T, i: 0, s: 0, v: 0, pause: 0, goal: { ...state.targetPos }, rider: state.riding });
    }
// How long the leg is that ends or goes on at pose i, all of it one way (units)
const MAN_LEG_LONG = 10;
function manLegLen(T, i) {
      if (!T.legLen) {
        T.legLen = [0];
        for (let a = 1; a < T.length;) {
          let b = a, L = 0;
          for (; b < T.length && T[b].rev === T[a].rev; b++) L += Math.hypot(T[b].x - T[b - 1].x, T[b].z - T[b - 1].z);
          for (; a < b; a++) T.legLen[a] = L;
        }
      }
      return T.legLen[i] || 0;
    }
// Each movement step while a manoeuvre runs: the next pose along it (null when none)
function manPose(dt) {
      const M = manState, T = M.traj;
      if (!T) return null;
      // (a manoeuvre belongs to the ride it was planned for: one left over when he got out is dropped)
      if (!state.riding || !drvRiding() || M.rider !== state.riding) { M.traj = null; return null; }
      // (still being planned: a slice of the search each frame, standing still; none found: on with the driving,
      // which re-plans its route and falls back to its turn legs)
      if (T.pending) {
        // (one slice a frame: a slow frame owes several steps, and a slice in each made the next frame slow as well, so
        // a plan of a second held the screen at 7 frames a second)
        const frame = typeof keloSim !== 'undefined' ? keloSim.lastT : null;
        const still = manRollPose(T.roll, dt) || { x: T[0].x, z: T[0].z, h: T[0].h, v: 0, rev: false };
        if (frame !== null && T.pending.frame === frame) return still;
        // (a frame that is slow anyway takes a longer slice, a tenth of it, so he does not wait minutes for his plan)
        const slice = frame !== null && T.pending.frame !== undefined ? Math.max(MAN_SLICE_MS, Math.min(40, (frame - T.pending.frame) * 100)) : MAN_SLICE_MS;
        T.pending.frame = frame;
        const r = T.ready || T.pending.step(slice);
        // (found while it still rolls: driven once it stands)
        if (r.done && r.traj && still.v > 0) { T.ready = r; return still; }
        if (r.done && r.traj && T.close) r.traj.close = true;
        // (where it began and what it was for: held on it, js/vehiclesolid.js remembers those, so the same is not planned again. With its last
        // pose for the goal, up to 1.5 u beside it, the mixer drove the same 16 poses into the same railing five times, BUG-527)
        if (r.done && r.traj && T.from && T.goal) Object.assign(r.traj, { from: T.from, goal: T.goal });
        if (r.done && r.traj) Object.assign(M, { traj: r.traj, i: 0, s: 0, v: 0, pause: 0 });
        else if (r.done) {
          if (r.failed) manRememberFailed(T.from, T.goal);
          M.traj = null;
          // (none: what else there was to try, a turn onto the route where the bay itself cannot be turned into; else the route he has stands.
          // However long the search took: tried only when it failed within one slice, that hung on how fast the machine is, and the
          // bulldozer gave up at (68, -143) wherever the search took longer than 12 ms)
          if (T.roll) { M.tried = ''; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; return null; }
          if (r.quick) { if (!T.next || !T.next()) return null; }
          else if (!T.next || !T.next()) { if (typeof currentPathKey !== 'undefined') currentPathKey = ''; return null; }
        }
        return still;
      }
      // (a crawler turning on the spot, manSpinTo)
      if (T.spin !== undefined) {
        const off = manWrap(T.spin - T[0].h), w = Math.min(MAN_SPIN, 0.1 + T.turned * 1.5, 0.1 + Math.abs(off) * 1.5) * dt, end = Math.abs(off) <= w;
        T[0].h += end ? off : Math.sign(off) * w; T.turned += w;
        if (end) { M.traj = null; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; }
        return { x: T[0].x, z: T[0].z, h: T[0].h, v: 0, rev: false, done: end };
      }
      if (M.pause > 0) { M.pause -= dt; return { x: T[M.i].x, z: T[M.i].z, h: T[M.i].h, v: 0, rev: T[M.i].rev }; }
      // speed: easing up, slowing to a stop before a change of direction and at the end
      let toStop = 0;
      for (let j = M.i + 1; j < T.length; j++) { toStop += Math.hypot(T[j].x - T[j - 1].x, T[j].z - T[j - 1].z); if (T[j].rev !== T[M.i + 1 < T.length ? M.i + 1 : M.i].rev || toStop > 4) break; }
      // (a forward loop at its turning circle is driven at a steady walking pace, about 1.5 m/s; a manoeuvre slower)
      // (a long leg of one as well, in the open: the dump truck crept 17 u back and 40 u on through the north yard, 36 s. Into a bay it stays slow)
      const long = !T.close && manLegLen(T, Math.min(T.length - 1, M.i + 1)) > MAN_LEG_LONG;
      const vmax = (T[Math.min(T.length - 1, M.i + 1)].rev ? (long ? 1.4 : 0.9) : T.rolling ? MAN_CORNER_SPEED : T.loop || long ? 2.4 : 1.4) * Math.min(1.6, state.ridingSpeed || 1);
      let want = T.pace ? T.pace[Math.min(T.length - 1, M.i + 1)] : T.rolling ? vmax : Math.min(vmax, Math.sqrt(2 * 1.5 * Math.max(0.05, toStop)));
      if (typeof vsAheadCap === 'function') want = Math.min(want, vsAheadCap(M.v));   // (something came to stand on it: js/vehiclesolid.js)
      M.v += Math.max(-3 * dt, Math.min(1.5 * dt, want - M.v));
      let step = Math.max(0.05, M.v) * dt;
      while (step > 0 && M.i < T.length - 1) {
        const a = T[M.i], b = T[M.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
        if (M.s + step < L) { M.s += step; step = 0; break; }
        step -= L - M.s; M.s = 0; M.i++;
        if (M.i < T.length - 1 && T[M.i + 1].rev !== T[M.i].rev) { M.pause = 0.6; M.v = 0; drvNote(T[M.i + 1].rev ? 'reverse' : 'forward'); break; }
      }
      if (M.i >= T.length - 1) {
        const e = T[T.length - 1];
        M.traj = null;
        // (a corner: straight on along the same route, still rolling)
        if (T.rolling) { if (typeof pathLastPos !== 'undefined') pathLastPos = { x: e.x, z: e.z }; return { x: e.x, z: e.z, h: e.h, v: M.v, rev: false, done: true }; }
        if (typeof currentPathKey !== 'undefined') currentPathKey = '';
        drvNote('manoeuvre-done');
        // (it ends where it was going, to within what the search allows, tolP: it stands there. Asked for the last hand's width of its way
        // again before anyone looked, the pickup lined up at the fuel trailer drove off to turn round)
        if (state.targetPos && Math.hypot(state.targetPos.x - e.x, state.targetPos.z - e.z) < MAN_ENDS && (!manPoseGoal || Math.abs(manWrap(manPoseGoal.rotY + Math.PI / 2 - e.h)) < 0.3)) state.targetPos = { x: e.x, z: e.z };
        return { x: e.x, z: e.z, h: e.h, v: 0, rev: e.rev, done: true };
      }
      const a = T[M.i], b = T[M.i + 1], L = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6, f = M.s / L;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, h: a.h + manWrap(b.h - a.h) * f, v: M.v, rev: b.rev };
    }
// Hook into the route planner: after a route is found, see whether it needs a manoeuvre first
if (typeof findPath === 'function') {
  const manBaseFindPath = findPath;
  findPath = function (from, to) {
      const r = manBaseFindPath(from, to);
      try { if (drvRiding() && (typeof drvForKelo !== 'function' || drvForKelo(from)) && !currentPathPartial) manConsider(from, r, to); } catch (e) { console.warn('manoeuvre:', e); manState.traj = null; }
      return r;
    };
}
// A sharp turn on the way (js/driving.js drvStep asks before falling back to forward/back legs)
const manTurnTried = { at: 0 };
function manTurnNow(p) {
      const now = performance.now();
      if (manState.traj || now - manTurnTried.at < 2500 || typeof currentPath === 'undefined' || !currentPath.length) return false;
      manTurnTried.at = now;
      return manConsider({ x: p.x, z: p.z }, currentPath, state.targetPos, true);
    }

// A new ride (or getting out) starts clean: no manoeuvre, turn, back-off or hold left over from the last one
let manLastRide;
function manRideReset() {
      if (state.riding === manLastRide) return;
      manLastRide = state.riding;
      Object.assign(manState, { traj: null, i: 0, s: 0, v: 0, pause: 0, goal: null, tried: '', rider: null, failed: [] });
      if (typeof drvState !== 'undefined') Object.assign(drvState, { rev: false, revFrom: null, holdSince: 0, holdFor: null, turning: false, legs: 0, legFrom: null, turnSpot: null, pullOn: null, backoff: null, frontStuck: false, blockedFor: null, saidBlocked: false });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(manRideReset);
