// Kelo-bot-1 — js/rigplan.js
// Loaded after js/manoeuvre.js. Manoeuvres where js/manoeuvre.js cannot plan them, and for a truck with a machine on
// its tow (js/maintenance.js).
// - The route grid (js/scene.js PATH_*) ends at x 88: the garage hall's yard, the plants, the farm and the quarry lie
//   past it, and every pose there counted as blocked, so nothing could be lined up or turned round there but by
//   forward and back legs (BUG-121: the wrecker stood in front of the broken pickup facing it). Here the same kind of
//   search runs on the ground itself: steep ground, water, the town, solid things and other machines, looked at as
//   they are asked for. On the grid js/manoeuvre.js plans as before, unchanged.
// - A truck with a load on its wheel-lift or chain only ever goes forward: first a curve from where it was hooked up
//   onto the route, then the route, then a curve and a straight that end with the load on its mark. The load's own
//   place behind the truck is worked out along the way and kept clear as well.
const RIG_PAD = 0.3;          // margin round truck and load on a planned curve (units)
const RIG_STEP = 1.1;         // one move of the search
// Headings told apart, 5 degrees. A move must turn by more than that: with 10, a truck that turns 6 degrees a move came
// to each place first with a heading of the same 10, was dropped there as nothing new, and never got round at all
const RIG_HEADINGS = 72;
const RIG_NEAR = 60;          // from this near the end of a tow its last curve is looked for
const RIG_ROOM = 35;          // the search stays this far round both its ends

// Is (x, z) solid for this machine? Looked up once per cell. Solid things with RIG_WALL round them (the walking grid's
// 0.73 left no place for the tow truck on the road along the Workshop's wall, 0.6 clear of it)
const RIG_WALL = 0.45;
// The same looked at closely, for a long truck in a narrow lane: cells of 0.25 u with 0.2 round things
const RIG_FINE = { cell: 0.25, wall: 0.2 };
function rigGround(me, from, goal, more = [], fine = null) { return rigSteps(rigGroundSteps(me, from, goal, more, fine, { until: Infinity })); }
// (a generator run to its end in one go)
function rigSteps(g) { let r; do r = g.next(); while (!r.done); return r.value; }
// The same a slice at a time: it yields when performance.now() is past slice.until, which whoever runs it sets anew each time. All
// at once it was 33 to 54 ms of one frame for a long truck's corner
function* rigGroundSteps(me, from, goal, more, fine, slice) {
      const S = fine ? fine.cell : PATH_CELL, wall = fine ? fine.wall : RIG_WALL;
      const T = drvTerrain(), town = drvTownKeepOut(me, from), small = me.kind === 'scooter' || me.kind === 'bike';
      const xs = [from.x, goal.x, ...more.map(g => g.x)], zs = [from.z, goal.z, ...more.map(g => g.z)];
      const x0 = Math.min(...xs) - RIG_ROOM, x1 = Math.max(...xs) + RIG_ROOM, z0 = Math.min(...zs) - RIG_ROOM, z1 = Math.max(...zs) + RIG_ROOM;
      // (parked machines are looked at as they stand: drvOtherVehicles)
      const near = (typeof worldObstacles !== 'undefined' ? worldObstacles : []).filter(o => {
        if (o.parkedMachine) return false;
        const r = o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0;
        return o.x + r > x0 && o.x - r < x1 && o.z + r > z0 && o.z - r < z1;
      });
      // (looked up once a cell: 0 not yet, 1 open, 2 solid)
      const bx = Math.floor(x0 / S), bz = Math.floor(z0 / S), nc = Math.floor(x1 / S) - bx + 1, nr = Math.floor(z1 / S) - bz + 1;
      const seen = new Uint8Array(nc * nr);
      // (what is drawn there: the whole body against it at each pose, rigFit and rigClear; by cells only for one that has no drawn body)
      const drawn = typeof vsPoseHits === 'function' && vsReady(), coarse = drawn && !me.v;
      if (drawn) for (const _ of vsLookAtSteps([from, goal, ...more], 12)) if (performance.now() > slice.until) yield;
      // (closely: every solid thing drawn into the cells at once, cheaper than asking each of them for each cell)
      if (fine) for (const o of near) {
        const reach = (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : o.r || 0) + wall;
        const c0 = Math.max(0, Math.floor((o.x - reach) / S) - bx), c1 = Math.min(nc - 1, Math.floor((o.x + reach) / S) - bx), r0 = Math.max(0, Math.floor((o.z - reach) / S) - bz), r1 = Math.min(nr - 1, Math.floor((o.z + reach) / S) - bz);
        for (let q = r0; q <= r1; q++) {
          for (let c = c0; c <= c1; c++) if (!seen[q * nc + c] && obstacleProbe(o, (c + bx + 0.5) * S, (q + bz + 0.5) * S).d < wall) seen[q * nc + c] = 2;
          if (performance.now() > slice.until) yield;
        }
      }
      const solid = (x, z) => {
        const cx = Math.floor(x / S), cz = Math.floor(z / S), key = (cz - bz) * nc + cx - bx;
        if (cx < bx || cz < bz || cx - bx >= nc || cz - bz >= nr) return true;
        let r = seen[key] === 0 ? undefined : seen[key] === 2;
        if (r === undefined) {
          const X = (cx + 0.5) * S, Z = (cz + 0.5) * S, i = drvCell(X, Z);
          r = X < x0 || X > x1 || Z < z0 || Z > z1 || (i >= 0 ? T[i] !== 0 || (fine ? Boolean(town) && (typeof inTownNoVehicles === 'function' ? inTownNoVehicles(X, Z, small ? 0 : S / 2, small) : drvInTown(X, Z, small)) : Boolean(town && town[i]))
            : drvOffGridGrade(X, Z) || drvInTown(X, Z, small)) || (!fine && near.some(o => obstacleProbe(o, X, Z).d < wall)) || (coarse && vsDrawnNear(X, Z, S * 0.5));   // (and what is drawn there, js/vehiclesolid.js)
          seen[key] = r ? 2 : 1;
        }
        return r;
      };
      solid.box = { x0, x1, z0, z1 };
      solid.drawn = drawn && Boolean(me.v);
      return solid;
    }
// How many points of the machine (and of its load) are on something at this pose. q: { x, z, h, l } with l the load's
// heading (the way from its free end to the truck). load: { hinge, len, half, trail, swing } (units: where the truck holds it behind
// the truck's middle, how long and half how wide it is, and how far behind the hinge its wheels follow, if not at its end)
function rigFit(me, load, solid, others, pad = 0) {
      const body = manFootprint({ len: me.len + 2 * pad, half: me.half + pad, cx: me.cx });
      const behind = load ? manFootprint({ len: load.len, half: load.half + pad, cx: -load.len / 2 }) : null;
      // (only the machines within reach of this pose: every point of it asked all of them, 20 ms of one frame)
      for (const fp of [body, behind]) if (fp) fp.r = fp.reduce((m, [a, b]) => Math.max(m, Math.hypot(a, b)), 0);
      const list = others.map(o => ({ o, r: Math.hypot(o.hl, o.hw) + 0.36 }));   // (0.36: the 0.25 round it, at its corner)
      const count = (fp, x, z, h) => {
        const fx = Math.sin(h), fz = Math.cos(h), near = list.filter(({ o, r }) => Math.hypot(o.x - x, o.z - z) < r + fp.r);
        let n = 0;
        for (const [a, b] of fp) {
          const X = x + fx * a + fz * b, Z = z + fz * a - fx * b;
          if (solid(X, Z)) n++; else if (near.length && near.some(({ o }) => drvInBox(o, X, Z, 0.25))) n += MAN_VEH_HIT;
        }
        return n;
      };
      return q => {
        let n = count(body, q.x, q.z, q.h);
        if (solid.drawn) n += vsPoseHits(me.artic ? null : me.v, q.x, q.z, q.h, me, pad);
        if (load) {
          const x = q.x - Math.sin(q.h) * load.hinge, z = q.z - Math.cos(q.h) * load.hinge;
          n += count(behind, x, z, q.l);
          if (solid.drawn) n += vsPoseHits(null, x, z, q.l, { len: load.len, half: load.half, cx: -load.len / 2 }, pad);
        }
        return n;
      };
    }
// (a hand's breadth of air more than it needs: planned to a hair it was held on its way by the corner of the hen run, 1 cm deep, and stood there for good)
const RIG_AIR = 0.08;
// Is a pose clear, yes or no: as rigFit with no load, but done at the first point that is not
function rigClear(me, solid, others, pad = 0) {
      const body = manFootprint({ len: me.len + 2 * pad, half: me.half + pad, cx: me.cx }), reach = body.reduce((m, [a, b]) => Math.max(m, Math.hypot(a, b)), 0);
      // (its ends and corners first: they are what hits)
      body.sort((p, q) => Math.hypot(q[0], q[1]) - Math.hypot(p[0], p[1]));
      const list = others.map(o => ({ o, r: Math.hypot(o.hl, o.hw) + 0.25 + reach }));
      return q => {
        const fx = Math.sin(q.h), fz = Math.cos(q.h), near = list.filter(({ o, r }) => Math.hypot(o.x - q.x, o.z - q.z) < r);
        for (const [a, b] of body) {
          const X = q.x + fx * a + fz * b, Z = q.z + fz * a - fx * b;
          if (solid(X, Z) || (near.length && near.some(({ o }) => drvInBox(o, X, Z, 0.25)))) return false;
        }
        return !solid.drawn || vsPoseHits(me.artic ? null : me.v, q.x, q.z, q.h, me, pad + RIG_AIR) === 0;
      };
    }
// The load's heading after the truck went from a to b (it is pulled along by its held end: js/maintenance.js maintLiftFrame)
function rigLoadTurn(a, b, load) {
      const t = load.trail || load.len, cx = b.x - Math.sin(b.h) * load.hinge, cz = b.z - Math.cos(b.h) * load.hinge;
      const ox = a.x - Math.sin(a.h) * load.hinge - Math.sin(a.l) * t, oz = a.z - Math.cos(a.h) * load.hinge - Math.cos(a.l) * t;
      const l = Math.atan2(cx - ox, cz - oz), off = manWrap(l - b.h);
      // (load.swing: held to that much off the truck's line, as js/maintenance.js maintLiftFrame holds it)
      return load.swing && Math.abs(off) > load.swing ? b.h + Math.sign(off) * load.swing : l;
    }
// The curves from s to goal at turning circle R, forward or (rev) all of it backing, shortest first, each as poses with
// the load's heading
function rigCurves(s, goal, R, load, rev = false) {
      if (rev) {   // (the same curve driven with the heading turned round)
        const flip = q => ({ x: q.x, z: q.z, h: q.h + Math.PI });
        return rigCurves(flip(s), flip(goal), R, null).map(c => ({ len: c.len, path: () => c.path().map(q => ({ x: q.x, z: q.z, h: q.h - Math.PI, l: q.h - Math.PI, rev: true })) }));
      }
      const D = Math.hypot(goal.x - s.x, goal.z - s.z);
      return dubinsWords(s, goal, R).concat(manDubinsCCC(s, goal, R)).filter(w => w.len <= 3 * D + (2 * Math.PI + 4) * R)
        .sort((a, b) => a.len - b.len).map(w => ({ len: w.len, bend: p => p.reduce((t, q, i) => t + (i ? Math.abs(manWrap(q.h - p[i - 1].h)) : 0), 0), path: () => {
          const out = [{ x: s.x, z: s.z, h: s.h, l: s.l === undefined ? s.h : s.l, rev: false }];
          for (const p of dubinsSample(s, w, R, 0.55)) { const q = { x: p.x, z: p.z, h: p.h, rev: false }; q.l = load ? rigLoadTurn(out[out.length - 1], q, load) : q.h; out.push(q); }
          return out;
        } }));
    }
// A straight run of `d` units on from pose e (backwards when d < 0), its load coming into line
function rigStraight(e, d, load) {
      const n = Math.max(1, Math.ceil(Math.abs(d) / 0.4)), out = [];
      let a = e;
      for (let i = 1; i <= n; i++) {
        const q = { x: e.x + Math.sin(e.h) * d * i / n, z: e.z + Math.cos(e.h) * d * i / n, h: e.h, rev: d < 0 };
        q.l = load ? rigLoadTurn(a, q, load) : q.h;
        out.push(q); a = q;
      }
      return out;
    }
// (the most places looked at: the longest turn ever found on the farm took 13,600, the mixer's in the yard 12,500; past that he only stood there)
const RIG_MAX_EXP = 16000;
const RIG_BACK = { near: 8, steps: [[300, 250], [4000, 3000]] };   // (after so many places looked at from him, so many from the goal)
function rigFromGoal(ends, s, { clear, moves, len, R, near, tolP, tolH }) {
      const list = [], seen = new Set(), todo = [];
      for (const g of ends) for (const r of [0, 0.5, 0.95]) for (let k = 0; k < (r ? 8 : 1); k++) for (const t of [0, 0.6, -0.6]) todo.push({ x: g.x + Math.sin(k * Math.PI / 4) * r * tolP, z: g.z + Math.cos(k * Math.PI / 4) * r * tolP, h: g.h + t * tolH });
      const add = q => { const key = Math.floor(q.x / near) * 4194304 + Math.floor(q.z / near) * 128 + ((Math.round(manWrap(q.h) / (Math.PI * 2) * RIG_HEADINGS) + RIG_HEADINGS) % RIG_HEADINGS); if (seen.has(key)) return; seen.add(key); list.push(q); };
      let i = 0, j = 0;
      return (over, places) => {
        for (; i < todo.length; i++) { if (over()) return undefined; if (clear(todo[i])) add(todo[i]); }
        for (; j < list.length; j++) {
          if (j >= places || Math.hypot(list[j].x - s.x, list[j].z - s.z) < 4) return true;
          if (over()) return undefined;
          for (const [rev, st] of moves) {
            const d = rev ? -1 : 1; let q = list[j], good = true;
            for (let sub = 1; sub <= 3 && good; sub++) { const l = len / 3, h = q.h + d * st * l / R; q = { x: q.x + Math.sin(h) * l * d, z: q.z + Math.cos(h) * l * d, h }; good = clear(q); }
            if (good) add(q);
          }
        }
        return false;
      };
    }
// The search, a slice at a time like js/manoeuvre.js manPlanJob (same moves, same costs). opts: tol, tolH, maxExp,
// maxMs, load, forward (never backs), shot(pose) -> the rest of the way from there, or null
function rigPlanJob(s, goal, me, opts = {}) {
      const load = opts.load || null, solid = opts.solid || rigGround(me, s, goal), others = opts.others || drvOtherVehicles(me);
      const fit = rigFit(me, load, solid, others), R = me.tracked ? Math.max(1.6, me.len * 0.32) : me.turnR;
      const start = { x: s.x, z: s.z, h: s.h, l: s.l === undefined ? s.h : s.l, g: 0, p: -1, rev: false, st: 0 }, h0 = fit(start);
      const clear = load ? null : rigClear(me, solid, others);
      const deeper = manDeeper(s, me, manFootprint(me)), half = manHalfway(s, me);
      const ok = q => { if (clear && clear(q)) return true; if (clear && Math.hypot(q.x - s.x, q.z - s.z) >= 3) return false; const n = fit(q); return n === 0 || (n <= h0 && Math.hypot(q.x - s.x, q.z - s.z) < 3 && !(deeper && deeper(q.x, q.z, q.h))); };
      const nodes = [start], heap = [], best = new Map(), B = solid.box;
      // how far it is to the goal from every cell, round what is in the way
      // (in a narrow lane at half that, and the map kept for the next try at the same goal: with cells of 1.5 u laid from the
      // box's own corner it was luck whether a cell's middle fitted through at the yard's corner; where none did, the
      // search had nothing to go by, all seven tries failed and the mixer gave up there, BUG-128)
      const C = opts.rig ? 0.75 : 1.5, cols = Math.ceil((B.x1 - B.x0) / C), rows = Math.ceil((B.z1 - B.z0) / C), known = opts.rig && solid.far && solid.far.x === goal.x && solid.far.z === goal.z ? solid.far.map : null;
      const far = known || new Float32Array(cols * rows).fill(Infinity);
      const cell = (x, z) => { const c = Math.floor((x - B.x0) / C), r = Math.floor((z - B.z0) / C); return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c; };
      const put = (H, f, i) => { let q = H.length; H.push([f, i]); while (q > 0) { const p = (q - 1) >> 1; if (H[p][0] <= f) break; H[q] = H[p]; q = p; } H[q] = [f, i]; };
      const take = H => { const top = H[0], last = H.pop(), n = H.length; if (n) { let q = 0; for (;;) { const a = 2 * q + 1, b = a + 1; let m = q, mf = last[0]; if (a < n && H[a][0] < mf) { m = a; mf = H[a][0]; } if (b < n && H[b][0] < mf) { m = b; mf = H[b][0]; } if (m === q) break; H[q] = H[m]; q = m; } H[q] = last; } return top; };
      const gi = cell(goal.x, goal.z), flood = [];
      if (gi >= 0 && !known) { far[gi] = 0; put(flood, 0, gi); }
      // (in a narrow lane: with half its width to either side, as its middle can really go)
      const w = opts.rig ? me.half * 0.75 : 0, shut = (x, z) => solid(x, z) || (w > 0 && (solid(x - w, z) || solid(x + w, z) || solid(x, z - w) || solid(x, z + w)));
      const floodStep = () => {
        const [d, i] = take(flood);
        if (d > far[i] + 1e-6) return;
        const c = i % cols, r = (i / cols) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          if ((!dr && !dc) || c + dc < 0 || r + dr < 0 || c + dc >= cols || r + dr >= rows) continue;
          const j = (r + dr) * cols + c + dc, e = d + C * Math.hypot(dr, dc);
          if (e >= far[j] - 1e-6 || shut(B.x0 + (c + dc + 0.5) * C, B.z0 + (r + dr + 0.5) * C)) continue;
          far[j] = e; put(flood, e, j);
        }
      };
      const guess = q => {
        const i = cell(q.x, q.z), e = Math.hypot(goal.x - q.x, goal.z - q.z), d = i >= 0 ? far[i] : Infinity;
        return (Number.isFinite(d) ? Math.max(d, e) : e * 2.5) + (goal.h !== null && goal.h !== undefined && e < R * 2 ? Math.abs(manWrap(goal.h - q.h)) * R * 0.5 : 0);
      };
      const moves = [];
      for (const rev of opts.forward ? [false] : [false, true]) for (const st of [-1, 0, 1]) moves.push([rev, st]);
      const tolP = opts.tol || 1, tolH = opts.tolH || 0.3, maxExp = opts.maxExp || (opts.maxMs ? MAN_MAX_EXP : RIG_MAX_EXP), t0 = performance.now();
      const len = Math.max(RIG_STEP, R * 0.095) * (opts.pace || 1), near = PATH_CELL * (opts.near || 1);
      let spent = 0, exp = 0, begun = false, result = null, rested = false;   // (rested: a slice ended here. Counted as a place looked at, what it found hung on where the slices ended)
      const done = (i, rest) => {
        manStats.plans++; manStats.lastExp = exp; manStats.ms += spent;
        const out = [];
        for (let k = i; k >= 0; k = nodes[k].p) out.push({ x: nodes[k].x, z: nodes[k].z, h: nodes[k].h, l: nodes[k].l, rev: nodes[k].rev });
        out.reverse();
        if (rest) out.push(...rest);
        if (i < 0 || out.length < 2) { if (i < 0 && !opts.quiet) drvNote('rig-plan-none', { exp, ms: Math.round(spent), to: [+goal.x.toFixed(1), +goal.z.toFixed(1)] }); return { done: true, traj: null, failed: i < 0, quick: spent <= MAN_SLICE_MS }; }
        out[0].rev = out[1].rev;
        manStats.ok++;
        drvNote('rig-plan', { poses: out.length, exp, ms: Math.round(spent), wall: Math.round(performance.now() - t0) });
        return { done: true, traj: out, failed: false };
      };
      // Not found among the first few hundred places: a short look from the goal's end: is there a pose to stand in at it at all, and a way out from there? A place shut in, or one something stands
      // on, was found out only when every place round him had been looked at: he stood 12 to 31 s for it (BUG-377). Few places round the goal are looked at
      // before it is plain that there is a way on. -> true: search, false: there is no way, undefined: not done yet
      let turn = 0, back = !clear || opts.forward || !Number.isFinite(goal.h) || Math.hypot(goal.x - s.x, goal.z - s.z) < RIG_BACK.near ? null : rigFromGoal(opts.more || [goal], s, { clear, moves, len, R, near, tolP, tolH });
      const step = sliceMs => {
        if (result) return result;
        const at = performance.now(), over = () => performance.now() - at > sliceMs;
        while (flood.length) { for (let k = 0; k < 64 && flood.length; k++) floodStep(); if (over()) { spent += performance.now() - at; return { done: false }; } }
        if (!begun) { begun = true; if (opts.rig) solid.far = { x: goal.x, z: goal.z, map: far }; put(heap, guess(start), 0); }
        for (;;) {
          if (!heap.length || exp >= maxExp) return (result = done(-1));
          if (back && exp >= RIG_BACK.steps[turn][0]) { const q = back(over, RIG_BACK.steps[turn][1]); if (q === undefined) { spent += performance.now() - at; return { done: false }; } if (++turn >= RIG_BACK.steps.length) back = null; if (!q) return (result = done(-1)); }
          if ((exp & 15) === 15 && !rested) {
            if (manOverTime(spent + performance.now() - at, exp, opts.maxMs)) return (result = done(-1));
            if (over()) { spent += performance.now() - at; rested = true; return { done: false }; }
          }
          rested = false;
          const ni = take(heap)[1], n = nodes[ni];
          exp++;
          if (opts.shot) {
            if (exp === 1 || (exp % 24 === 0) || Math.hypot(n.x - goal.x, n.z - goal.z) < 3) { const rest = opts.shot(n); if (rest) return (result = done(ni, rest)); }
          } else if (Math.hypot(n.x - goal.x, n.z - goal.z) < tolP && (goal.h === null || goal.h === undefined || Math.abs(manWrap(n.h - goal.h)) < tolH)) return (result = done(ni));
          for (const [rev, st] of moves) {
            const d = rev ? -1 : 1;
            // (first where it comes to, then whether that is new, then whether it is clear: most moves of a long search end where it has been, and looking
            // at the ground for each of those was most of its time)
            const via = []; let q = n;
            for (let sub = 1; sub <= 3; sub++) {
              const l = len / 3, h = q.h + d * st * l / R, w = { x: q.x + Math.sin(h) * l * d, z: q.z + Math.cos(h) * l * d, h };
              w.l = load ? rigLoadTurn(q, w, load) : h;
              via.push(w); q = w;
            }
            const key = Math.floor(q.x / near) * 4194304 + Math.floor(q.z / near) * 128 + ((Math.round(manWrap(q.h) / (Math.PI * 2) * RIG_HEADINGS) + RIG_HEADINGS) % RIG_HEADINGS);
            const g = n.g + len * (rev ? 2 : 1) + (rev !== n.rev && n.p >= 0 ? 3.5 : 0) + (st !== n.st ? 0.25 : 0) + (st ? 0.08 : 0);
            if (g >= (best.has(key) ? best.get(key) : Infinity)) continue;
            if (!via.every((w, k) => { const a = k ? via[k - 1] : n; return (!half || half((a.x + w.x) / 2, (a.z + w.z) / 2, a.h + (w.h - a.h) / 2)) && ok(w); })) continue;   // (each third: js/manoeuvre.js manPlanJob)
            best.set(key, g);
            nodes.push({ x: q.x, z: q.z, h: q.h, l: q.l, g, p: ni, rev, st });
            put(heap, g + guess(q) * 1.15, nodes.length - 1);
          }
        }
      };
      return { step };
    }
// A corner (js/manoeuvre.js manCorner) can be left at many places along the way on: short searches that may end at any of
// `aims`, each with another length of move and size of cell. Which places moves of one fixed length can reach decides
// whether a way is found soon or not at all, and that is partly chance. Measured on 30 hard starts at the yard's corner:
// moves of 1.3 to 1.6 in cells of 0.7 found a way from 9 and 4 of them, finer moves in cells of 0.25 to 0.45 from 23 to 27
// each; in 99 drives into that corner 2 of 101 planned turns were not found, before that 5 of 32 (BUG-128: it gave up there)
const RIG_AIM_EXP = 3000, RIG_AIMS = 6;
const RIG_AIM_TRIES = [[1.15, 0.35], [0.7, 0.25], [1, 0.35], [0.85, 0.3], [1.15, 0.45], [0.6, 0.3], [1.3, 0.7]].map(([pace, near]) => ({ pace, near }));
function rigCornerJob(s, aims, me, opts) {
      const every = Math.max(1, Math.ceil(aims.length / RIG_AIMS)), more = aims.filter((g, i) => i % every === 0);
      let i = 0, job = null;
      return { step: sliceMs => {
        const until = performance.now() + sliceMs;
        for (;;) {
          const last = i === RIG_AIM_TRIES.length - 1;
          if (!job) job = manPlanJob(s, more[0], me, Object.assign({}, opts, RIG_AIM_TRIES[i], { more, maxExp: RIG_AIM_EXP, quiet: !last }));
          const r = job.step(until - performance.now());
          if (r.done && (r.traj || last)) return Object.assign(r, { quick: false });
          if (r.done) { job = null; i++; }
          if (performance.now() >= until) return { done: false };
        }
      } };
    }
// What a manoeuvre out there begins with, a slice at a time (slice.until, as rigGroundSteps): the curve that fits, as a job that is
// done, or the search. In one piece it was 113 to 201 ms of one frame, the dump truck's way out of the north yard with LA
function* rigBeginSteps(s, goal, me, opts, others, stop, slice) {
      // (a point on its route, not a stop: or further on along the route's way, if something is parked there or in the
      // turn to it. Live: home from the hall, the machine it had just set down stood there, and it turned round in eight
      // legs in an open yard)
      // (but not through the farm's wire: straight on past the yard's corner lay the ditch outside it, and he searched 12 s for a way there, BUG-377)
      const aims = [], given = opts.solid || (opts.fine ? yield* rigGroundSteps(me, s, goal, [], RIG_FINE, slice) : null), wired = typeof farmInSite === 'function' && typeof farmSite === 'function' && farmSite() && farmInSite(goal.x, goal.z);
      for (const d of opts.tol >= 1.5 && Number.isFinite(goal.h) ? [0, 8, 16, 26, 36] : [0]) {
        // (never on past where it is going: sent 8 u back, the pickup came out of its loop 8 u beyond the place, facing away, turned
        // round again, and so on for good, BUG-279, 288)
        if (d > stop) break;
        const g = d ? { x: goal.x + Math.sin(goal.h) * d, z: goal.z + Math.cos(goal.h) * d, h: goal.h } : goal, solid = d && wired && !farmInSite(g.x, g.z) ? null : given || (yield* rigGroundSteps(me, s, g, [], null, slice));
        if (!solid) break;
        if (!d || !rigFit(me, null, solid, others)(g)) aims.push({ g, d, solid });
        if (performance.now() > slice.until) yield;
      }
      if (!me.tracked && goal.h !== null && goal.h !== undefined) {
        const tries = [], deeper = manDeeper(s, me, manFootprint(me));   // (it was not made here: "deeper is not defined" on some drives)
        for (const A of aims) {
          const fit = rigFit(me, null, A.solid, others, RIG_PAD), h0 = fit(s);
          const ok = q => { const n = fit(q); return n === 0 || (n <= h0 && Math.hypot(q.x - s.x, q.z - s.z) < 3 && !(deeper && deeper(q.x, q.z, q.h))); };
          if (ok(A.g) && !opts.rig) for (const c of rigCurves(s, A.g, me.turnR, null)) tries.push({ c, ok, len: c.len - A.d * 0.8 });
        }
        for (const { c, ok } of tries.sort((a, b) => a.len - b.len)) {
          const path = c.path();
          let good = true;
          for (const q of path) { if (!ok(q)) { good = false; break; } if (performance.now() > slice.until) yield; }
          if (!good) continue;
          path.loop = true;
          drvNote('rig-loop', { len: +c.len.toFixed(1) });
          return { step: () => ({ done: true, traj: path, failed: false }) };
        }
      }
      const aim = aims.find(A => A.d >= 8 && rigFit(me, null, aims[0].solid, others)(goal)) || aims[0], solid = aim.solid;
      goal = aim.g;
      // (and from each place the search gets to, a forward curve on to the goal: round what was in the way of the first one)
      const bare = rigClear(me, solid, others), whole = p => { for (const k of [7, 1]) for (let i = p.length - 1; i >= 0; i -= k) if (!bare(p[i])) return false; return true; };
      const shot = me.tracked || !Number.isFinite(goal.h) ? null : n => {
        // (opts.more: other places as good as the goal, js/manoeuvre.js manCorner. Any of them ends it)
        const ends = opts.more || [goal];
        for (const g of ends) if (Math.hypot(n.x - g.x, n.z - g.z) < (opts.tol || 1) && Math.abs(manWrap(n.h - g.h)) < (opts.tolH || 0.3)) return [];
        for (const g of ends) for (const c of rigCurves(n, g, me.turnR, null)) { const p = c.path(); if (opts.rig && c.bend(p) > Math.abs(manWrap(g.h - n.h)) + 1.4) continue; if (whole(p)) return p.slice(1); }
        return null;
      };
      return rigPlanJob(s, goal, me, Object.assign({}, opts, { solid, others, shot }));
    }
// Off the grid every manoeuvre is planned here (js/manoeuvre.js manStart asks): one forward curve if it fits, else the search
if (typeof manPlanJob === 'function') {
  const rigBasePlanJob = manPlanJob;
  manPlanJob = function (s, goal, me, opts = {}, share = null) {
      // (a crawler turns on its tracks where it stands: nothing to plan for it out there)
      if (me.tracked || typeof pathOffGrid !== 'function' || !(opts.rig || pathOffGrid(s) || pathOffGrid(goal)) || typeof dubinsWords !== 'function') {
        const base = rigBasePlanJob(s, goal, me, opts, share);
        // (a long machine that finds no way: once more on the ground looked at closely. Live, the mixer stood beside the
        // town after a pour, every way out of its place taken by the 0.73 u round things: given up after 52 steps)
        if (me.tracked || me.artic || me.len < MAN_CORNER_LEN || opts.rig || pathOffGrid(s) || pathOffGrid(goal) || typeof dubinsWords !== 'function') return base;
        let close = null;
        return { step: ms => {
          if (close) return close.step(ms);
          const r = base.step(ms);
          if (!r.done || r.traj || !r.failed) return r;
          close = manPlanJob(s, goal, me, Object.assign({}, opts, { rig: true, fine: true }));
          return ms === Infinity ? close.step(ms) : { done: false };
        } };
      }
      // (who stands there and where he is going: as it is now, when it is asked for)
      const slice = { until: Infinity }, stop = state.targetPos ? Math.hypot(state.targetPos.x - goal.x, state.targetPos.z - goal.z) : Infinity, steps = rigBeginSteps(s, goal, me, opts, drvOtherVehicles(me), stop, slice);
      let job = null;
      return { step: ms => {
        if (job) return job.step(ms);
        const t0 = performance.now(); slice.until = t0 + ms;
        const r = steps.next();
        if (!r.done) return { done: false };
        job = r.value;
        const left = ms - (performance.now() - t0);
        return left > 0 ? job.step(left) : { done: false };
      } };
    };
}

// --- Driving a planned tow ---------------------------------------------------------------------------------
// From pose s to the goals [{ x, z, h, run, back }]: a goal is reached by a straight run of `run` units forward into
// it, or `back` units backing into it (a tow truck to the machine it will lift). The shortest curve that fits, else
// (deep) the search. A job, a slice at a time: step(ms) -> { done, path }. opts: load, pad, deep, maxMs, others, solid
function rigToJob(me, s, goals, opts = {}) {
      const load = opts.load || null, others = opts.others || drvOtherVehicles(me), R = me.turnR, tries = [], todo = goals.slice();
      const solid = opts.solid || rigGround(me, s, s, goals), pad = opts.pad === undefined ? RIG_PAD : opts.pad;
      const fit = rigFit(me, load, solid, others, pad), bare = rigFit(me, load, solid, others), h0 = fit(s);
      const deeper = manDeeper(s, me, manFootprint(me));
      const ok = q => { const n = fit(q); return n === 0 || (n <= h0 && Math.hypot(q.x - s.x, q.z - s.z) < 4 && !(deeper && deeper(q.x, q.z, q.h))); };
      // (a few poses along it first: most that don't fit are found out by those)
      const all = (p, f) => { for (const n of [16, 4, 1]) for (let i = n - 1; i < p.length; i += n) if (!f(p[i])) return false; return true; };
      const look = g => {
        const d = g.back ? g.back : -(g.run || 0), a = { x: g.x + Math.sin(g.h) * d, z: g.z + Math.cos(g.h) * d, h: g.h };
        // (the last stretch, close to the machine it backs up to or the wall it stops at: its bare body)
        const end = e => { const r = Math.abs(d) > 1e-6 ? rigStraight(e, -d, load) : []; return all(r, q => bare(q) === 0) ? r : null; };
        const at = Object.assign({ l: a.h }, a);
        const line = !bare(at) && end(at);   // (room to line up in front of it)
        if (!line && (!g.back || bare(g))) return;
        // (backing all the way in on a curve, where there is no room in front of it to line up first)
        const back = q => (Math.hypot(q.x - g.x, q.z - g.z) < 4 ? bare(q) === 0 : ok(q));
        const backIn = n => { if (g.back) for (const c of rigCurves(n, g, R, null, true).slice(0, 4)) { const p = c.path(); if (all(p, back)) return p.slice(1); } return null; };
        const shot = n => { const b = backIn(n); if (b) return b; if (line) for (const c of rigCurves(n, a, R, load)) { const p = c.path(); if (!all(p, ok)) continue; const r = end(p[p.length - 1]); if (r) return p.slice(1).concat(r); } return null; };
        if (line) for (const c of rigCurves(s, a, R, load)) tries.push({ c, len: c.len + (g.cost || 0), ok, end });
        if (g.back) for (const c of rigCurves(s, g, R, null, true).slice(0, 4)) tries.push({ c, len: c.len * 1.5 + (g.cost || 0), ok: back, end: () => [] });
        if (opts.deep) tries.push({ deep: () => rigPlanJob(s, line ? a : g, me, { load, solid, others, forward: Boolean(load), shot, maxMs: opts.maxMs }), len: 1e6 + Math.hypot(a.x - s.x, a.z - s.z) + (g.cost || 0) });
      };
      let sorted = false, job = null, deep = 0;
      const step = ms => {
        const t0 = performance.now(), left = () => ms - (performance.now() - t0);
        for (;;) {
          if (left() <= 0) return { done: false };
          if (todo.length) { look(todo.shift()); continue; }
          if (!sorted) { sorted = true; tries.sort((p, q) => p.len - q.len); }
          if (job) { const r = job.step(left()); if (!r.done) return { done: false }; job = null; if (r.traj) return { done: true, path: r.traj }; continue; }
          const t = tries.shift();
          if (!t) return { done: true, path: null };
          if (t.deep) { if (deep++ >= 4) return { done: true, path: null }; job = t.deep(); continue; }
          const p = t.c.path();
          if (!all(p, t.ok)) continue;
          const r = t.end(p[p.length - 1]);
          if (r) { const out = p.concat(r); out.loop = !out.some(q => q.rev); return { done: true, path: out }; }
        }
      };
      return { step };
    }
// The same, a slice a frame till it is done
async function rigPlanTo(me, s, goals, opts = {}) {
      const job = rigToJob(me, s, goals, opts);
      for (;;) {
        const r = job.step(MAN_SLICE_MS);
        if (r.done) return r.path;
        await keloNextFrame();
      }
    }
// Follow planned poses exactly (js/manoeuvre.js manPose), to the end of them. False if the ride ended first
async function rigFollow(v, path, road = 0) {
      const e = path[path.length - 1]; if (road) path.pace = rigPace(path, road);
      path.exact = true;
      Object.assign(manState, { traj: path, i: 0, s: 0, v: 0, pause: 0, goal: { x: e.x, z: e.z }, rider: v.id });
      state.targetPos = { x: e.x, z: e.z };
      while (state.riding === v.id && manState.traj === path) await new Promise(r => setTimeout(r, 50));
      return state.riding === v.id && Math.hypot(state.botPos.x - e.x, state.botPos.z - e.z) < 1;
    }
// How fast at each point of a planned curve on the open road: up to `road` on the straight, slower the tighter the bend (0.75 m/s2 to the side),
// braking in time for it, for a change of direction and for the end. (All of it at the walking pace of a turn in a yard, the airplane's
// trailer took 109 s home over the pass.)
const RIG_SIDE = 1.2, RIG_BRAKE = 1.2;
function rigPace(T, road) {
      const n = T.length, d = i => Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z), V = new Array(n).fill(road);
      for (let i = 1; i < n; i++) {
        let a = i, b = i, L = 0; while (L < 2.5 && (a > 1 || b < n - 1)) { if (a > 1) { a--; L += d(a); } if (b < n - 1) { b++; L += d(b); } }
        const bend = Math.abs(manWrap(T[b].h - T[a].h)) / Math.max(0.5, L); V[i] = Math.min(road, T[i].rev ? 1.4 : Math.sqrt(RIG_SIDE / Math.max(1e-6, bend)));
        if (i < n - 1 && T[i + 1].rev !== T[i].rev) V[i] = 0;
      }
      V[n - 1] = 0;
      for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * RIG_BRAKE * d(i + 1)));
      return V.map(q => Math.max(0.25, q));
    }
// The poses on a route (points) to join it at: every 12 units from 15 to 150 along it, facing along it
function rigJoins(from, route) {
      const pts = [{ x: from.x, z: from.z }, ...route], out = [];
      let acc = 0, want = 15;
      for (let i = 1; i < pts.length && want <= 150; i++) {
        const a = pts[i - 1], b = pts[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        while (L > 0.5 && acc + L >= want && want <= 150) { const k = (want - acc) / L; out.push({ x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, h: Math.atan2(b.x - a.x, b.z - a.z), cost: want * -0.9 }); want += 12; }
        acc += L;
      }
      return out;
    }
// opts.rig of js/vehicles.js driveVehicle, once he is in the seat: { goals, load, join, others }. others(): the machines in
// the way, when not simply all of them. join: onto the route by a
// forward curve first (a load on the hook: it never turns round on the spot). True when it stands on one of its goals
async function rigDrive(v, target, rig) {
      if (rig.seated) rig.seated();
      const me = () => drvRiding(), pose = () => ({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY, l: rig.heading ? rig.heading() : undefined });
      const stop = async () => { state.targetPos = { ...state.botPos }; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; await new Promise(r => setTimeout(r, 400)); };
      const began = Date.now(), far = () => Math.min(...rig.goals.map(g => Math.hypot(g.x - state.botPos.x, g.z - state.botPos.z)));
      const plan = opts => rigPlanTo(me(), pose(), rig.goals, Object.assign({ load: rig.load, others: rig.others && rig.others() }, opts));
      // (on the move the curve must start where it is now: what fits in one slice is taken, a longer one is planned standing)
      const quick = () => { const r = rigToJob(me(), pose(), rig.goals, { load: rig.load, others: rig.others && rig.others() }).step(MAN_SLICE_MS); return r.done ? r.path : undefined; };
      let path = far() < RIG_NEAR ? (await plan({})) || (rig.join && far() < RIG_NEAR / 2 ? await plan({ deep: true, maxMs: 2500 }) : null) : null;
      // (the roads there would not take truck and load: all of the way planned with both, js/maintenance.js maintTowWhole)
      if (!path && rig.whole) path = await rig.whole(pose());
      if (!path && rig.join) {
        const route = rigRouteFrom(target), first = route && route.find(p => Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) >= 4);
        const off = first ? Math.abs(manWrap(Math.atan2(first.x - state.botPos.x, first.z - state.botPos.z) - state.botRotY)) : 0;
        if (off > 0.35) {
          const joins = rigJoins(state.botPos, route), on = (await rigPlanTo(me(), pose(), joins, { load: rig.load })) || (await rigPlanTo(me(), pose(), joins.slice(1, 6), { load: rig.load, deep: true }));
          drvNote('rig-join', { off: +off.toFixed(2), ok: Boolean(on) });
          if (!on || !(await rigFollow(v, on, rig.road))) return false;
        }
      }
      // the way there by the roads; from RIG_NEAR on, the last curve is looked for every 5 units
      const early = [48, 30];
      let tried = Infinity, low = Infinity, lowAt = driveGameMs();
      state.targetPos = { x: target.x, z: target.z };
      while (!path) {
        if (state.riding !== v.id) return false;
        const d = far(), t = Math.hypot(target.x - state.botPos.x, target.z - state.botPos.z), now = driveGameMs();
        const gaveUp = state.walkBlocked && state.walkBlocked.at >= began;
        if (d < RIG_NEAR && tried - d >= 5 && !manState.traj) { tried = d; path = quick(); if (path === undefined) { await stop(); path = await plan({}); if (!path) { state.targetPos = { x: target.x, z: target.z }; low = Infinity; tried = d - 5; } } if (path) break; }
        // (backing up to something in a narrow place: worked out from out here, where there is still room to turn. By the
        // lake it drove down the road along the Workshop to the broken pickup and could not turn round there any more)
        if (early.length && d < early[0] && !manState.traj && rig.goals.some(g => g.back)) { while (early.length && d < early[0]) early.shift(); await stop(); path = await plan({ deep: true, maxMs: 2500 }); if (path) break; state.targetPos = { x: target.x, z: target.z }; low = Infinity; }
        if (t < low - 0.4 || manState.traj) { low = Math.min(low, t); lowAt = now; }
        // (as near as the roads take it, or stopped: it stands still while a longer search looks for the way in)
        if (t < 14 || gaveUp || now - lowAt > 20000) { if (d > RIG_NEAR * 1.5) return false; await stop(); path = await plan({ deep: true, maxMs: 6000 }); if (!path) { drvNote('rig-no-way-in', { d: +d.toFixed(1) }); return false; } break; }
        await new Promise(r => setTimeout(r, 100));
      }
      const there = await rigFollow(v, path, rig.road);
      if (there && rig.after) await rig.after(pose(), me());   // (a little further, out of the way: js/maintenance.js maintTowClear. There it is either way)
      return there;
    }
// The route from where he sits to a point, without starting a manoeuvre for it (js/manoeuvre.js manConsider)
function rigRouteFrom(to) {
      const partial = currentPathPartial, no = drvState.noLeadIn;
      let r = null;
      const tried = manState.traj;
      drvState.noLeadIn = true;
      manState.traj = tried || [];   // (js/manoeuvre.js manConsider starts none while one is under way)
      try { r = findPath({ x: state.botPos.x, z: state.botPos.z }, { x: to.x, z: to.z }); if (currentPathPartial) r = null; } finally { manState.traj = tried; drvState.noLeadIn = no; currentPathPartial = partial; currentPathKey = ''; }
      return r && r.length ? r : null;
    }
// The same for a machine nobody sits in yet, from a pose it would stand at (js/maintenance.js maintTowEnds). Nothing
// of the drive under way, or of what he says, is changed by asking
function rigRouteAs(v, from, to, before, after) {
      const S = { riding: state.riding, ridingMode: state.ridingMode, botPos: state.botPos, botRotY: state.botRotY, speechBubble: state.speechBubble }, D = Object.assign({}, drvState);
      try {
        if (before) before();
        Object.assign(state, { riding: v.id, ridingMode: 'land', botPos: { x: from.x, z: from.z }, botRotY: from.h });
        drvState.blockedFor = null;
        return rigRouteFrom(to);
      } catch (e) { console.warn('rig route', e); return null; }
      finally { Object.assign(state, S); for (const k of Object.keys(drvState)) if (!(k in D)) delete drvState[k]; Object.assign(drvState, D); if (after) after(); }
    }

// --- A trailer on the hitch (js/trips.js) ---------------------------------------------------------------------
// Driven like the tow truck with its load: forward only, on a circle wide enough that the trailer does not fold against
// the truck (at the pickup's own 4.6 it stood at 80 degrees to it; at RIG_TRAILER_R 52)
const RIG_TRAILER_R = 8;
function rigTrailerOn(v) {
      const h = v && state.tripState && state.tripState.hitch;
      if (!h || h.tow !== v.id || state.riding !== v.id) return null;
      const t = (state.vehicles || []).find(o => o.id === h.trailer), m = t && vehicleMeshes[t.id];
      return m ? { t, m, u: m.userData } : null;
    }
function rigTrailerLoad(v) {
      const T = rigTrailerOn(v), tongue = (T && T.u.tongue) || 4, deck = (T && T.u.deckLen) || 5;
      return { hinge: -tripHitchX(v), trail: tongue, len: tongue + deck / 2 + 0.3, half: ((T && T.u.width) || 2.4) / 2 };
    }
if (typeof drvSize === 'function') {
  const rigBaseSize = drvSize;
  let last = null;
  drvSize = function (v, m) {
      const d = rigBaseSize(v, m), T = d.artic ? null : rigTrailerOn(v);
      if (!T) return d;
      if (last && last.d === d && last.t === T.t.id) return last.out;
      const load = rigTrailerLoad(v);
      last = { d, t: T.t.id, out: Object.assign({}, d, { turnR: Math.max(d.turnR, RIG_TRAILER_R), artic: { turnR: Math.max(d.turnR, RIG_TRAILER_R), planWidth: Math.max(d.wid, load.half * 2) + 0.8,
        corners: (o, p, h) => {
          const s = Math.sin(h), c = Math.cos(h), out = [-1, 1].map(k => [p.x + s * (d.cx + d.len / 2) + c * k * d.half, p.z + c * (d.cx + d.len / 2) - s * k * d.half]);
          const a = T.t.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a), back = load.len - load.trail;
          for (const x of [back, 0, -back]) for (const k of [-1, 1]) out.push([T.t.x + fx * x - fz * k * load.half, T.t.z + fz * x + fx * k * load.half]);
          return out;
        } } }) };
      return last.out;
    };
}
if (typeof drvOtherVehicles === 'function') {
  const rigBaseOthers = drvOtherVehicles;
  drvOtherVehicles = function (me) {
      const list = rigBaseOthers(me), T = me && me.v ? rigTrailerOn(me.v) : null;
      return T ? list.filter(b => !(b.v && b.v.id === T.t.id) && b.id !== T.t.id) : list;
    };
}
// He tows it to one of the goals ({ x, z, h, run }); false if he could not
async function rigTow(v, goals, label, road = 0) {   // (road: the pace on open road, units a second; without it a yard's)
      if (!(await tripBoard(v, label))) return false;
      const T = rigTrailerOn(v), from = { ...state.botPos };
      const began = Date.now(), pull = () => rigDrive(v, goals[0], { goals, road, load: T ? rigTrailerLoad(v) : null, join: Boolean(T), heading: () => (T ? (T.t.rotY || 0) + Math.PI / 2 : undefined) });
      let ok = await pull();
      // (held up on the way: js/drivekeep.js)
      if (!ok && state.riding === v.id && typeof driveKeepOn === 'function') await driveKeepOn(v, goals[0], { there: () => ok, began, move: false, had: Math.hypot(state.botPos.x - from.x, state.botPos.z - from.z) > 10, go: async () => { ok = await pull(); },
        long: T ? rigTrailerLoad(v).len + 3 : 14, half: T ? Math.max(rigTrailerLoad(v).half, 1.5) : 1.7, aside: async places => { await rigDrive(v, places[0], { goals: places.map((q, i) => ({ x: q.x, z: q.z, h: q.h, run: 3, cost: i * 2 })), road, load: T ? rigTrailerLoad(v) : null, join: Boolean(T), heading: () => (T ? (T.t.rotY || 0) + Math.PI / 2 : undefined) }); driveStandStill(); } });
      if (state.riding !== v.id) return false;   // (he is not in it any more: it stands where it stood)
      v.x = state.botPos.x; v.z = state.botPos.z; v.rotY = state.botRotY - Math.PI / 2;
      if (typeof burnFuel === 'function') burnFuel(v, Math.hypot(v.x - from.x, v.z - from.z) * 1.4);
      return ok;
    }
