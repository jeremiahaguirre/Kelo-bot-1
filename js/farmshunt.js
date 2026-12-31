// Kelo-bot-1 — js/farmshunt.js
// Loaded after farm.js and farmland.js. Turning a farm machine where one curve does not fit: the row of tools leaves a tractor 2.7 m to line up in before
// the hay shed, the orchard's corner about as much, and he gave the job up there (BUG-405). A small search as js/manoeuvre.js has it for the valley (its grid
// ends before the farm): short arcs ahead and back at full lock left, straight or full lock right, each looked at with farmPathClear (js/farm.js, the raised
// tool too; `clear`: another look, outside the farm), and from every few places the one curve (drvLineUpPath) that may finish it. A slice a frame; the machine stands still meanwhile.
const FARM_SHUNT = { step: 1.4, cell: 0.7, bins: 24, turn: 4, back: 1.15, most: 14000, mostTrail: 50000, reach: 30, ms: 8, tryEvery: 5, ends: [2.6, 1.4, 0], off: 6 };
// He stands before a way is looked for: found from where he was as the search began, the first step set him back there, 1.1 u, as he had rolled on
// (he brakes to that stand, straight on where there is room: stopped where he was at once, the tractor with the baler stood dead from 4.5 u/s in one frame)
function farmBrake() {
      const me = typeof drvRiding === 'function' && drvRiding(), m = typeof keloMotion !== 'undefined' ? keloMotion : null, L = m && m.lastStep;
      if (!me || !me.v || !L || manState.traj || drvState.rev || !(m.speed > 0.5) || L[0] * Math.sin(state.botRotY || 0) + L[1] * Math.cos(state.botRotY || 0) < 0.005 || typeof manRollPose !== 'function') return null;   // (his speed keeps its last number once he stands: his last step tells)
      const s = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY || 0 }, d = m.speed * m.speed / (2 * MAN_ROLL_STOP), n = Math.max(1, Math.ceil(d / 0.35));
      const at = k => ({ x: s.x + Math.sin(s.h) * k, z: s.z + Math.cos(s.h) * k, h: s.h, rev: false }); if (!farmPathClear(me, Array.from({ length: n + 1 }, (_, i) => at(d * i / n)))) return null;
      const hold = [{ ...s, rev: false }], roll = { from: s, to: at(d), d, gone: 0, v: m.speed };
      hold.roll = roll; hold.pending = { step: () => ({ done: roll.gone >= roll.d, traj: null }) };
      Object.assign(manState, { traj: hold, i: 0, s: 0, v: 0, pause: 0, goal: roll.to, rider: state.riding }); state.targetPos = { x: roll.to.x, z: roll.to.z };
      return hold;
    }
async function farmStandStill() {
      const hold = farmBrake();
      for (let i = 0; hold && i < 120 && manState.traj === hold; i++) await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16)));
      if (hold && manState.traj === hold) manState.traj = null;
      const id = state.riding, on = () => typeof keloMotion !== 'undefined' && keloMotion && keloMotion.speed > 0.05;
      let still = 0, was = { ...state.botPos };   // (his speed keeps its last number once he stands)
      for (let i = 0; i < 300 && on() && still < 3 && state.riding === id && !manState.traj; i++) { still = Math.hypot(state.botPos.x - was.x, state.botPos.z - was.z) < 0.003 ? still + 1 : 0; was = { ...state.botPos }; state.targetPos = { x: state.botPos.x, z: state.botPos.z }; await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16))); }
      return state.riding === id;
    }
// The poses of one move from p: way 1 ahead or -1 back, lock -1, 0 or 1
function farmShuntMove(p, way, lock, R, L) {
      const n = Math.max(1, Math.ceil(L / 0.35)), flip = way < 0 ? Math.PI : 0, a0 = p.h + flip, out = [];
      for (let i = 1; i <= n; i++) {
        const l = L * i / n, a = a0 + lock * l / R;
        out.push(lock ? { x: p.x + lock * R * (Math.cos(a0) - Math.cos(a)), z: p.z + lock * R * (Math.sin(a) - Math.sin(a0)), h: a - flip, rev: way < 0 }
          : { x: p.x + Math.sin(a0) * l, z: p.z + Math.cos(a0) * l, h: p.h, rev: way < 0 });
      }
      return out;
    }
// Out of one alley of the orchard and into another with the sprayer behind: straight on out of the mouth, round in one curve, and straight in. (Turned at once
// both swung into the first trees, and he shunted to and fro 20 to 30 s at nine of fourteen ends, BUG-582.) The shortest that is clear, for farmFollow, or false
const FARM_ROLL = { out: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.3, 1.6, 2, 2.4, 3.4], in: [0, 0.2, 0.4, 0.6, 0.8, 1.2, 1.6, 2.1, 2.6, 3.8, 5], most: 110 };
async function farmRollTurn(me, goal, h1, clear = farmPathClear) {
      if (!(await farmStandStill())) return false;
      const p = { x: state.botPos.x, z: state.botPos.z, h: manWrap(state.botRotY) }, id = state.riding, tries = [];
      const on = (q, h, L, n = Math.ceil(L / 0.35)) => Array.from({ length: n }, (_, i) => ({ x: q.x + Math.sin(h) * L * (i + 1) / n, z: q.z + Math.cos(h) * L * (i + 1) / n, h, rev: false }));
      for (const a of FARM_ROLL.out) for (const b of FARM_ROLL.in) {
        const q = { x: p.x + Math.sin(p.h) * a, z: p.z + Math.cos(p.h) * a }, g = { x: goal.x - Math.sin(h1) * b, z: goal.z - Math.cos(h1) * b };
        drvLineUpPath(q, p.h, g, h1, me.turnR, c => { if (!c[0].rev && c.length + (a + b) / 0.35 < FARM_ROLL.most) tries.push([{ ...p, rev: false }, ...on(p, p.h, a), ...c.slice(1), ...on(g, h1, b)]); return false; });
      }
      tries.sort((a, b) => a.length - b.length); let t0 = performance.now();
      // (with a hand's breadth beside him first, then with as much as anywhere on the farm: a shunt costs him 20 s, and he and the sprayer keep to their line)
      for (const air of [undefined, FARM_AIR]) for (const way of tries) {
        if (clear(me, way, air)) return Object.assign(way, { loop: true });
        if (performance.now() - t0 > FARM_SHUNT.ms) { await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16))); if (state.riding !== id) return false; t0 = performance.now(); }
      }
      return false;
    }
// From where he stands to `goal` with heading h1: `how` 'back' (and backs the last bit), or 'nose' (the last bit ahead). The poses for farmFollow, or false
async function farmShuntPath(me, goal, h1, how = 'back', clear = farmPathClear) {
      if (!(await farmStandStill())) return false;
      const K = FARM_SHUNT, R = me.turnR, p = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, side = how === 'nose' ? -1 : 1, id = state.riding, trail = typeof farmImplState !== 'undefined' && farmImplState.trail;   // (with the sprayer on its drawbar: .l its heading, js/farm.js farmPathClear)
      if (typeof vsLookAt === 'function') vsLookAt([p, goal], 14);
      // (where he stands already nearer to something than a way is planned: off from there he goes by what is drawn, no deeper into it than he is)
      const drawn = typeof vsPoseHits === 'function' && me.v, known = drawn && typeof vsKnown === 'function' ? vsKnown(me.v) : null, now = drawn ? vsPoseHits(me.v, p.x, p.z, p.h, me, 0, known) : 0;
      const tight = !clear(me, [{ ...p }, { ...p }]), off = path => tight && drawn && path.every(a => Math.hypot(a.x - p.x, a.z - p.z) < K.off && farmInSite(a.x, a.z) && vsPoseHits(me.v, a.x, a.z, a.h, me, 0, known) <= now);
      let q = null, last = [];
      for (const on of trail ? [0] : K.ends) {
        const at = { x: goal.x + Math.sin(h1) * on * side, z: goal.z + Math.cos(h1) * on * side, h: h1, rev: side > 0 }, leg = on ? farmShuntMove(at, -side, 0, R, on) : [];
        if (trail || clear(me, [at, ...(leg.length ? leg : [{ ...at }])])) { q = at; last = leg; break; }
      }
      if (!q) { farmShuntPath.why = 'no end'; return false; }
      const key = a => Math.round(a.x / K.cell) + ',' + Math.round(a.z / K.cell) + ',' + ((Math.round(manWrap(a.h) / (2 * Math.PI) * K.bins) + K.bins) % K.bins) + (trail && a.l !== undefined ? ',' + Math.round(manWrap(a.l - a.h) / 0.4) : '');
      const left = a => Math.max(Math.hypot(a.x - q.x, a.z - q.z), Math.abs(manWrap(a.h - h1)) * R * 0.9), far = Math.hypot(p.x - q.x, p.z - q.z) + K.reach;
      const heap = [], best = new Map(), push = n => { let i = heap.push(n) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u].f <= n.f) break; heap[i] = heap[u]; i = u; } heap[i] = n; };
      const pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
      const start = { ...p, g: 0, f: left(p), way: 0, from: null, poses: [] }; push(start); best.set(key(start), 0);
      let t0 = performance.now(), seen = 0; const most = trail ? K.mostTrail : K.most;   // (what is behind on its drawbar has a heading of its own, so many more places to look at: at the orchard's ends he gave up looking with a way there, BUG-582)
      while (heap.length && seen < most) {
        const n = pop(); if (n.g > best.get(key(n)) + 1e-6) continue;
        if (seen++ % K.tryEvery === 0 || left(n) < 6) {
          const end = Math.hypot(n.x - q.x, n.z - q.z) < 0.05 && Math.abs(manWrap(n.h - h1)) < 0.03 ? [] : drvLineUpPath(n, n.h, q, h1, R, c => c.length < (trail ? 260 : 100) && ((c[0].l = n.l), clear(me, c) || off(c)));
          if (end) {
            const parts = []; for (let k = n; k; k = k.from) parts.unshift(k.poses);
            const body = [...parts.flat(), ...end.slice(1), ...last]; if (!body.length) return false;
            return Object.assign([{ ...p, rev: body[0].rev }, ...body], { loop: true, looked: seen });
          }
        }
        for (const way of [1, -1]) for (const lock of [0, 1, -1]) {
          const poses = farmShuntMove(n, way, lock, R, K.step), e = poses[poses.length - 1];
          if (Math.hypot(e.x - q.x, e.z - q.z) > far) continue;
          const g = n.g + K.step * (way < 0 ? K.back : 1) + (n.way && n.way !== way ? K.turn : 0), k0 = trail ? '' : key(e);
          if (!trail && g >= (best.has(k0) ? best.get(k0) : Infinity) - 1e-6 || !(clear(me, [{ x: n.x, z: n.z, h: n.h, l: n.l, rev: way < 0 }, ...poses]) || off(poses))) continue;
          const k = trail ? key(e) : k0; if (trail && g >= (best.has(k) ? best.get(k) : Infinity) - 1e-6) continue;
          best.set(k, g); push({ ...e, g, f: g + left(e), way, from: n, poses });
        }
        if (performance.now() - t0 > K.ms) { await (typeof keloNextFrame === 'function' ? keloNextFrame() : new Promise(r => setTimeout(r, 16))); if (state.riding !== id) return false; t0 = performance.now(); }
      }
      farmShuntPath.why = { seen, tight }; return false;
    }

// --- With a tool on, among the buildings and the rows of tools ---------------------------------------------------------
// The way there was looked for as wide as the tractor alone, and what hung behind it went through the fuel tank, the farmhouse, the fences and the other
// tools, up to 3 m deep (2026-12-24). Here the way is looked for with tractor and tool as they are (farmPathClear), led by the distance to the place over
// the farm's squares, round what stands there (farmGuide), and driven as planned, on open stretches at the pace of any drive
const FARM_YARD = { x0: -1, x1: 78, d0: -1, d1: 112 };   // (m: the yard, the rows and the animals' ground; the fields beyond are open)
// (tight: what a square costs where there is no room beside him, taken only when nothing else leads there. At 5 the guide led the small tractor from its bay to the plough through the
// gap between the dryer and the bins, as wide as itself, and he stood 41 s looking for a way through)
// (most: so many places are looked at before he gives up. At 16000 he gave up with the round baler on by the milk house's corner, where the way about is found at 18889, and the
// valley's driver, asked then, cut that corner and stood there for good, BUG-608)
const FARM_ROUTE = { tight: 20, step: 1.4, cell: 0.9, bins: 24, turn: 5, back: 1.8, lock: 0.25, lead: 1.3, most: 32000, stall: 12000, others: 3, shut: 5, ms: 8, tryEvery: 4, reach: 22, reachTo: 70, straight: 5.5, pull: 2.2, curve: 2.2, rev: 1.6, brake: 1.2 };
function farmInYard(p) { const q = farmLocalOf(p.x, p.z), Y = FARM_YARD; return q.xm > Y.x0 && q.xm < Y.x1 && q.dm > Y.d0 && q.dm < Y.d1; }
// (and on up the field road beside the pasture: his planned way ended at the pasture's corner post, and with the drill or the disc on he was held there on the
// way into the north field, 25 s and more, 2026-12-24)
// From one field's west end to another's: that leads up or down the field road, past the combine's bay and the pasture's fence, the drill with 1.2 m to spare. It was
// driven straight, as over open fields: from the south field on to the north one the drill's end came 0.1 u into the combine, he backed 2 u and tried the same line
// again, for fifty minutes, and began that field anew all evening
function farmAlongYard(a, b) { const p = farmLocalOf(a.x, a.z), q = farmLocalOf(b.x, b.z), Y = FARM_YARD, by = m => m.xm > 64 && m.xm < Y.x1 + 8 && m.dm > Y.d0 && m.dm < 214; return by(p) && by(q) && Math.abs(p.dm - q.dm) > 15; }
function farmOnFieldRoad(p) { const q = farmLocalOf(p.x, p.z), Y = FARM_YARD; return q.xm > 64 && q.xm < Y.x1 && q.dm >= Y.d1 && q.dm < 214; }
// How far it is from each square of the farm to `to`, round what stands there: { W, far: a square's distance }. A slice a frame
// (shut: places he found no way on from, { x, z }: not over them, but close by where he is and where he goes)
async function farmGuide(from, to, shut = []) {
      const W = farmDriveWay(from, to, 0, true); if (!W) return null;
      const { G, D, goal, cost } = W, C = G.cols, N = C * G.rows, far = new Float64Array(N).fill(Infinity), hF = [], hI = [], id = state.riding; let t0 = performance.now(), n = 0;
      const push = (f, i) => { let k = hF.length; hF.push(f); hI.push(i); while (k > 0) { const p = (k - 1) >> 1; if (hF[p] <= f) break; hF[k] = hF[p]; hI[k] = hI[p]; k = p; } hF[k] = f; hI[k] = i; };
      const pop = () => { const top = [hF[0], hI[0]], lf = hF.pop(), li = hI.pop(); if (hF.length) { let k = 0; for (;;) { const a = 2 * k + 1, b = a + 1; let m = k, mf = lf; if (a < hF.length && hF[a] < mf) { m = a; mf = hF[a]; } if (b < hF.length && hF[b] < mf) m = b; if (m === k) break; hF[k] = hF[m]; hI[k] = hI[m]; k = m; } hF[k] = lf; hI[k] = li; } return top; };
      far[goal] = 0; push(0, goal);
      const no = j => { if (!shut.length) return false; const m = W.mid(j); return shut.some(q => Math.hypot(m.x - q.x, m.z - q.z) < FARM_ROUTE.shut) && Math.hypot(m.x - from.x, m.z - from.z) > 6 && Math.hypot(m.x - to.x, m.z - to.z) > 6; };
      while (hF.length) {
        const [f, i] = pop(); if (f > far[i]) continue;
        const c = i % C, r = (i / C) | 0;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const a = c + dc, b = r + dr; if ((!dr && !dc) || a < 0 || b < 0 || a >= C || b >= G.rows) continue;
          const j = b * C + a, k = cost(j) || (D.wide[j] === 2 && G.blocked[j] !== 1 && !W.crop(j) ? FARM_ROUTE.tight : 0); if (!k || no(j)) continue;
          const g = f + (dr && dc ? 1.414 : 1) * G.cell * k; if (g < far[j]) { far[j] = g; push(g, j); }
        }
        if (!(++n & 255) && performance.now() - t0 > FARM_ROUTE.ms) { await keloNextFrame(); if (state.riding !== id) return null; t0 = performance.now(); }
      }
      return Object.assign(W, { far });
    }
// Round at full lock till it faces `to`, then straight there: its poses, or null where it is too near for that
function farmTurnTo(p, to, R) {
      const side = Math.sign((to.x - p.x) * Math.cos(p.h) - (to.z - p.z) * Math.sin(p.h)) || 1, cx = p.x + side * R * Math.cos(p.h), cz = p.z - side * R * Math.sin(p.h), D = Math.hypot(to.x - cx, to.z - cz);
      if (D < R * 1.02) return null;
      const out = []; let q = p;
      for (let i = 0; i < 160; i++) { const a = manWrap(Math.atan2(to.x - q.x, to.z - q.z) - q.h); if (a * side <= 0.35 / R) break; q = farmShuntMove(q, 1, side, R, 0.35).pop(); out.push(q); }
      const L = Math.hypot(to.x - q.x, to.z - q.z), h = Math.atan2(to.x - q.x, to.z - q.z), n = Math.max(1, Math.ceil(L / 0.35)); if (Math.abs(manWrap(h - q.h)) > 0.1) return null;
      for (let i = 1; i <= n; i++) out.push({ x: q.x + (to.x - q.x) * i / n, z: q.z + (to.z - q.z) * i / n, h, rev: false });
      return out;
    }
// How fast at each pose: slower in a bend and backing, braked in time for what comes, to a stop where it turns about and at the end
function farmRoutePace(T, last) {
      const K = FARM_ROUTE, k = Math.min(1.6, state.ridingSpeed || 1), out = new Array(T.length); let v = last;
      for (let i = T.length - 1; i >= 0; i--) {
        const b = T[i], c = T[Math.min(T.length - 1, i + 1)], L = c.rev !== b.rev ? 0 : Math.hypot(c.x - b.x, c.z - b.z);
        // (as fast as the bend lets him, 1.4 m/s2 to the side: any bend at all, 2 degrees of one, was taken at a walk)
        const p = T[Math.max(0, i - 3)], q = T[Math.min(T.length - 1, i + 3)], bend = Math.abs(manWrap(q.h - p.h)) / Math.max(0.35, Math.hypot(q.x - p.x, q.z - p.z));
        const want = b.rev ? K.rev : Math.max(K.curve, Math.min(K.straight * k, Math.sqrt(K.pull / Math.max(1e-3, bend))));
        if (c.rev !== b.rev) v = 0.4; v = out[i] = Math.min(want, Math.sqrt(v * v + 2 * K.brake * L));
      }
      return out;
    }
// The way found is short arcs left and right, 0.25 rad to either side of a straight road, and he drove it so, at a walk. As much of it at a time as one curve
// with a straight does, that is clear and no longer, is driven as that; a slice a frame. The headings where two pieces meet are the way's own, over 3 m of it
async function farmRouteStraight(T, R, clear) {
      const id = state.riding, K = FARM_ROUTE, along = i => { const a = T[Math.max(0, i - 7)], b = T[Math.min(T.length - 1, i + 7)]; return a.rev || b.rev ? T[i].h : Math.atan2(b.x - a.x, b.z - a.z); };
      const run = [0]; for (let i = 1; i < T.length; i++) run.push(run[i - 1] + Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z));
      const out = [T[0]]; let t0 = performance.now(), i = 0;
      while (i < T.length - 1) {
        if (T[i + 1].rev) { out.push(T[++i]); continue; }
        let b = i + 1; while (b < T.length - 1 && !T[b + 1].rev) b++;
        const p = out[out.length - 1]; let got = null, j = b;
        for (let n = b - i; n >= 12 && !got; n = Math.floor(n * 0.7)) {
          j = i + n; const q = j === b ? T[j] : { ...T[j], h: along(j) };
          got = drvLineUpPath(p, p.h, q, q.h, R, c => !c[0].rev && c.length < (run[j] - run[i]) / 0.35 * 1.12 + 6 && clear(c));
          if (performance.now() - t0 > K.ms) { await keloNextFrame(); if (state.riding !== id) return T; t0 = performance.now(); }
        }
        if (got) { out.push(...got.slice(1)); i = j; continue; }
        // (none from here: on by the way itself, which it has to be on)
        const on = Math.abs(manWrap(p.h - T[i].h)) < 0.02; if (!on) return T;
        for (let n = 0; n < 4 && i < b; n++) out.push(T[++i]);
      }
      return out;
    }
// (a curve worked out elsewhere, driven as fast as its bends let him: the last metres before each tool and each bay were done at a crawl)
function farmPaced(T) { if (T && T.length > 1 && !T.pace && !T[0].l) T.pace = farmRoutePace(T, 0.4); return T; }
// The way from where he is to `to` (within `near`), or out of the yard towards it: poses for farmFollow, .out when it ends in the open. False: none
// (the guide led the small tractor home between the two tractors parked by the machine shed and round the corner behind them, where it fits but cannot turn,
// and every place looked at was spent there. Where a search gets no further, that place is shut and another way looked for, round by the east lane, BUG-611.
// Kept as long as everything there stands as it does)
const farmRouteShut = { key: '', at: [] };
async function farmToolRoute(me, to, near, face = null) {   // (face: the heading he is to have there)
      const K = FARM_ROUTE, id = state.riding, key = [id, state.farm.hitch && state.farm.hitch.vid === id ? state.farm.hitch.impl : '', ...state.vehicles.filter(q => q.id !== id && farmInSite(q.x, q.z, 4)).map(q => q.id + q.x.toFixed(1) + q.z.toFixed(1))].join('|');
      if (farmRouteShut.key !== key) Object.assign(farmRouteShut, { key, at: [] });
      const had = farmRouteShut.at.slice();
      for (let n = 0; n <= K.others; n++) {
        const T = await farmToolRouteBy(me, to, near, face, farmRouteShut.at, K.stall), y = farmToolRoute.why;
        if (T || state.riding !== id) return T;
        if (y && y.goal) { farmRouteShut.at = had; return false; }   // (he cannot stand there at all: no other way about helps)
        // (no further than a few steps before the place itself: no other way about helps there, farmGuide shuts nothing so near it, and the whole search over again found nothing either:
        // the combine stood for minutes before the south field, 111,000 places. On by an ordinary drive)
        if (y && y.at && Math.hypot(y.at.x - to.x, y.at.z - to.z) < 6) { farmRouteShut.at = had; return false; }
        if (!y || !y.at || farmRouteShut.at.some(q => Math.hypot(q.x - y.at.x, q.z - y.at.z) < 1)) break;
        farmRouteShut.at.push(y.at);
      }
      farmRouteShut.at = had;   // (none of them helped)
      return farmToolRouteBy(me, to, near, face, [], K.most);
    }
// Can he stand at all where the way is to end, as he is, with what he has on: anywhere within `near` of it, in any heading (or the one he is to have)? To the first strip of the south field
// there was none: 57,000 places were looked at for a way there, three searches one after the other, while he stood in the yard for over a minute, and then he drove there as ever
async function farmGoalOpen(me, to, near, face) {
      const id = state.riding, step = Math.max(0.25, near / 5), n = Math.ceil(near / step), H = face === null ? Array.from({ length: 48 }, (_, i) => i * Math.PI / 24) : [0, -1, 1, -2, 2, -3, 3, -4, 4].map(i => face + i * 0.0875); let t0 = performance.now();
      const P = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d = Math.hypot(i, j) * step; if (d <= near) P.push([d, to.x + i * step, to.z + j * step]); } P.sort((a, b) => a[0] - b[0]);
      for (const [, x, z] of P) { for (const h of H) if (farmPathClear(me, [{ x, z, h, rev: false }, { x, z, h, rev: false }])) return true; if (performance.now() - t0 > FARM_ROUTE.ms) { await keloNextFrame(); if (state.riding !== id) return true; t0 = performance.now(); } }
      return false;
    }
async function farmToolRouteBy(me, to, near, face, shut, stall) {   // (stall: so many places looked at and none nearer: enough)
      farmToolRoute.why = null;
      if (!(await farmStandStill())) return false;
      const K = FARM_ROUTE, R = me.turnR, id = state.riding, p = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY || 0 }, leave = !farmInYard(to);
      if (typeof vsLookAt === 'function') vsLookAt([p, to], 14);
      const W = await farmGuide(p, to, shut); if (!W || state.riding !== id) return false;
      const { G, far, at } = W, C = G.cols, raw = a => { const i = at(a); let d = far[i]; if (d === Infinity) for (const k of [1, -1, C, -C, C + 1, C - 1, -C + 1, -C - 1]) if (far[i + k] + 4 < d) d = far[i + k] + 4; return d; };
      // (on the field road the drill, 9 m wide, has 1.2 m to spare between the fences and what is sown: along there it may go over the first 4 m of the fields.
      // It found no way home from the north field with the others sown, and stood there for good, 2026-12-24)
      const T0 = typeof farmTurnTool === 'function' && farmTurnTool(me), wide = Boolean(T0) && !T0.trail && T0.half > 5.5, brim = a => { if (!wide) return null; const q = farmLocalOf(a.x, a.z); return q.xm >= 77 && q.xm < 82 && q.dm > 4 && q.dm < 214 ? q : null; };
      const dist = a => { const d = raw(a), q = d === Infinity ? brim(a) : null; return q ? raw(farmWorld(76.4, q.dm)) + (q.xm - 76.4) * FARM_U : d; };
      // (what is drawn along the whole way there, not at its two ends only: from the north field the sprayer's tail went through the corner of the cows' pen, 28 cm)
      if (typeof vsLookAt === 'function') {
        let i = at(p), t1 = performance.now(), last = p;
        for (let n = 0; n < 900 && far[i] > 0; n++) {
          let b = i; for (const k of [1, -1, C, -C, C + 1, C - 1, 1 - C, -1 - C]) if (far[i + k] < far[b]) b = i + k;
          if (b === i) break; i = b; const m = W.mid(i); if (Math.hypot(m.x - last.x, m.z - last.z) < 10) continue;
          vsLookAt([m], 12); last = m; if (performance.now() - t1 > K.ms) { await keloNextFrame(); if (state.riding !== id) return false; t1 = performance.now(); }
        }
      }
      const known = me.v && typeof vsKnown === 'function' && vsReady() ? vsKnown(me.v) : null, now = known ? vsPoseHits(me.v, p.x, p.z, p.h, me, 0, known) : 0, tight = !farmPathClear(me, [{ ...p }, { ...p }]);
      const off = path => tight && known && path.every(a => Math.hypot(a.x - p.x, a.z - p.z) < FARM_SHUNT.off && farmInSite(a.x, a.z) && vsPoseHits(me.v, a.x, a.z, a.h, me, 0, known) <= now);
      const clear = path => (farmPathClear(me, path) || off(path)) && !path.some((a, i) => i % 4 === 0 && W.crop(at(a)) && !brim(a));
      if (!leave && !tight && !(await farmGoalOpen(me, to, near, face))) { if (state.riding === id) farmToolRoute.why = { seen: 0, tight, at: null, goal: true }; return false; }
      if (state.riding !== id) return false;
      const key = a => (Math.round(a.x / K.cell) * 4001 + Math.round(a.z / K.cell)) * 64 + (Math.round(manWrap(a.h) / (2 * Math.PI) * K.bins) + K.bins) % K.bins;
      const heap = [], best = new Map(), push = n => { let i = heap.push(n) - 1; while (i) { const u = (i - 1) >> 1; if (heap[u].f <= n.f) break; heap[i] = heap[u]; i = u; } heap[i] = n; };
      const pop = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
      const start = { ...p, g: 0, f: dist(p) * K.lead, way: 0, lock: 0, from: null, poses: [] }; push(start); best.set(key(start), 0);
      const done = async (n, end, out) => { const parts = []; for (let k = n; k; k = k.from) parts.unshift(k.poses); const body = [...parts.flat(), ...end]; if (!body.length) return false; const T = await farmRouteStraight([{ ...p, rev: body[0].rev }, ...body], R, clear); return Object.assign(T, { loop: true, out, looked: seen, pace: farmRoutePace(T, out ? 2 : 0.4) }); };
      // (out of the yard for good: where the way on from there leads through it again he is not out. Beside the pasture, a blind alley for a tractor, he was let go of
      // and drove to its end and back, BUG-672)
      const backs = new Map(), backIn = a => {
        const i0 = at(a); if (backs.has(i0)) return backs.get(i0); let i = i0, r = false;
        for (let n = 0; n < 1200 && far[i] > 0 && far[i] < Infinity; n++) { let b = i; for (const k of [1, -1, C, -C, C + 1, C - 1, 1 - C, -1 - C]) if (far[i + k] < far[b]) b = i + k; if (b === i) break; i = b; if (farmInYard(W.mid(i))) { r = true; break; } }
        backs.set(i0, r); return r; };
      let t0 = performance.now(), seen = 0, least = Infinity, leastAt = 0, front = null;
      while (heap.length && seen < K.most && seen - leastAt < stall) {
        const n = pop(); if (n.g > best.get(key(n)) + 1e-6) continue;
        { const d = dist(n); if (d < least - 0.5) { least = d; leastAt = seen; front = { x: n.x, z: n.z }; } }
        if (leave && n.from && !farmInYard(n) && !farmOnFieldRoad(n) && !backIn(n)) return done(n, [], true);
        if (!leave && n.from && Math.hypot(n.x - to.x, n.z - to.z) < near && (face === null || Math.abs(manWrap(n.h - face)) < 0.35)) return done(n, [], false);
        if (seen++ % K.tryEvery === 0 && !leave && Math.hypot(n.x - to.x, n.z - to.z) < (face === null ? K.reach : K.reachTo)) { const one = face === null ? farmTurnTo(n, to, R) : drvLineUpPath(n, n.h, to, face, R, c => !c[0].rev && c.length < 240 && clear(c)), end = one && face !== null ? one.slice(1) : one; if (end && clear([{ x: n.x, z: n.z, h: n.h, rev: false }, ...end])) return done(n, end, false); }
        for (const way of [1, -1]) for (const lock of [0, 1, -1]) {
          const poses = farmShuntMove(n, way, lock, R, K.step), e = poses[poses.length - 1], d = dist(e); if (d === Infinity) continue;
          const g = n.g + K.step * (way < 0 ? K.back : 1) + (n.way && n.way !== way ? K.turn : 0) + (n.lock !== lock ? K.lock : 0), k = key(e);
          if (g >= (best.has(k) ? best.get(k) : Infinity) - 1e-6 || !clear([{ x: n.x, z: n.z, h: n.h, rev: way < 0 }, ...poses])) continue;
          best.set(k, g); push({ ...e, g, f: g + d * K.lead, way, lock, from: n, poses });
        }
        if (performance.now() - t0 > K.ms) { await keloNextFrame(); if (state.riding !== id) return false; t0 = performance.now(); }
      }
      farmToolRoute.why = { seen, tight, at: front }; return false;
    }
// Is there a planned way for the tool he has on to a spot before its own place, from where he stands? (near enough to it already: yes)
async function farmToolHomeWay(v) {
      const key = state.farm.hitch && state.farm.hitch.impl, me = typeof drvRiding === 'function' && drvRiding(); if (!key || !me) return false;
      const p = farmCouplingPoint(key, v), leads = farmAhead(me, p, farmImplFacing(key));
      if (Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) < 14) return true;
      for (const q of leads.slice(0, 1)) if (await farmToolRoute(me, q, 2)) return true;
      return false;
    }
// Is the orchard sprayer's tractor (or a place) in the orchard?
function farmAmongTrees(id, p = state.botPos) { const h = state.farm.hitch, q = farmLocalOf(p.x, p.z), O = FARM2_LAYOUT.orchard; return Boolean(h && h.vid === id && h.impl === FARM_TRAIL.impl && q.dm > O.d0 - 2 && q.dm < O.d1 + 2 && q.xm > 4 && q.xm < O.x1 + 4); }
// A tractor with nothing on it goes through the yard by such a way too: the valley's driver found the lane beside the machine shed too narrow, turned round
// in it and round again, 60 s each time, and parked as it came (2026-12-24)
const FARM_BARE = /^farm(tractor|bigtractor|compact)$/;
// Before a drive: with a tool on or a tractor alone, that begins or ends in the yard. 'there' when it is there, else the drive goes on from where he is then
async function farmToolDrive(v, target, near = 0, face = null) {
      // (the orchard sprayer among the trees follows on its drawbar: out to the end of the rows with it so, and on from there)
      if (state.farm.hitch && state.farm.hitch.vid === v.id && farmAmongTrees(v.id) && !manState.traj && !farmImplState.strip && !farmImplState.trail && !farmAmongTrees(v.id, target)) {
        const at = farmLocalOf(state.botPos.x, state.botPos.z), O = FARM_ORCHARD, end = at.xm < (O.west + O.east) / 2 ? 0 : 1; farmImplState.trail = true;
        try { for (const dm of O.from.slice(0, 2)) if (await farmDrive(v, farmWorld(O.head[end], dm), 1, 90000, 2)) break; } finally { farmImplState.trail = false; }
        if (state.riding !== v.id) return false;
      }
      const me = typeof drvRiding === 'function' && drvRiding(), to = { x: target.x, z: target.z }, d = () => Math.hypot(state.botPos.x - to.x, state.botPos.z - to.z);
      if (!me || !me.v || manState.traj || farmImplState.strip || farmImplState.trail || !(farmToolOn(v.id) || FARM_BARE.test(v.kind)) || !farmInSite(state.botPos.x, state.botPos.z) || !farmInSite(to.x, to.z) || d() < Math.max(3, near)) return false;
      if (!farmInYard(state.botPos) && !farmInYard(to) && !farmAlongYard(state.botPos, to)) return false;
      if (!farmInYard(state.botPos) && !farmOnFieldRoad(state.botPos)) {
        // (from the fields: over them as always to where the yard begins, and through it as planned)
        const W = await farmGuide(state.botPos, to); if (!W || state.riding !== v.id) return false;
        let i = W.at(state.botPos), q = null, met = false; for (let n = 0; n < 900 && W.far[i] < Infinity; n++) { const m = W.mid(i); if (farmInYard(m) || farmOnFieldRoad(m)) { met = true; break; } q = m; let b = i; for (const k of [1, -1, W.G.cols, -W.G.cols, W.G.cols + 1, W.G.cols - 1, 1 - W.G.cols, -1 - W.G.cols]) if (W.far[i + k] < W.far[b]) b = i + k; if (b === i) break; i = b; }
        // (a way that never comes to the yard or its road ended at the place itself: driven to "where the yard begins", that place again, and from there again, without end. The combine
        // stood on the south field's headland for good, 2026-12-31. It is an ordinary drive over the fields)
        if (!met && q && Math.hypot(q.x - to.x, q.z - to.z) < 3) return false;
        if (q && Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) > 6 && !(await farmDrive(v, q, 1, 180000, 3)) && state.riding !== v.id) return false;
        if (state.riding !== v.id) return false;
      }
      // (looked for a moment ago from here to there, and there was none: not again, it takes him 20 s, standing)
      const no = farmToolDrive.no, p0 = { ...state.botPos }; if (no && no.id === v.id && Date.now() - no.at < 60000 && Math.hypot(no.x - p0.x, no.z - p0.z) < 1 && Math.hypot(no.to.x - to.x, no.to.z - to.z) < 8) return false;
      let T = await farmToolRoute(me, to, Math.max(1, near), face);
      // (from the end of a strip by the pasture there is no such way about: turned round on to the field road first, 9 m nearer the yard, and planned from there)
      if (!T && state.riding === v.id && !farmInYard(state.botPos) && farmInYard(to)) {
        const l = farmLocalOf(state.botPos.x, state.botPos.z);
        if (l.dm > FARM_YARD.d1 + 12 && l.xm > 64 && l.xm < 110 && (await farmDrive(v, farmWorld(77.2, l.dm - 9), 1, 90000, 3)) && state.riding === v.id) T = await farmToolRoute(drvRiding(), to, Math.max(1, near), face);
      }
      if (!T && state.riding === v.id && ((farmToolRoute.why || {}).seen > 4000 || (farmToolRoute.why || {}).goal)) farmToolDrive.no = { id: v.id, at: Date.now(), x: p0.x, z: p0.z, to };
      if (!T || state.riding !== v.id) return false;
      const along = !farmInYard(to) && farmAlongYard(state.botPos, to), e = T[T.length - 1], ok = await farmFollow(v, { x: e.x, z: e.z }, T);
      // (and on by the road's edge on the fields' side till he turns in: straight from where the yard ends the drill came against the pasture's corner post, 35 s)
      if (along && ok && T.out && state.riding === v.id) {
        const p = farmLocalOf(state.botPos.x, state.botPos.z), q = farmLocalOf(to.x, to.z), dm = q.dm - Math.sign(q.dm - p.dm) * 8;
        if (Math.abs(q.dm - p.dm) > 12) await farmDrive(v, farmWorld(77.6, dm), 1, 90000, 2);
      }
      return ok && !T.out && state.riding === v.id && d() < Math.max(1.05, near) ? 'there' : false;
    }
// Into its bay as it is to stand there, nose first (js/farm.js farmPark): to before it, and in by one curve or a turn to and fro. False: no way
async function farmBayIn(v, bay) {
      if (!(FARM_BARE.test(v.kind) || v.kind === 'graintruck') || state.riding !== v.id) return false;   // (the grain truck too, BUG-553)
      const h = (bay[2] || 0) + Math.PI / 2, at = { x: bay[0], z: bay[1] }, l = farmLocalOf(at.x, at.z);
      // (the compact tractor comes out of the gap by the hay shed, on the bay's one side; the others from the yard before theirs)
      const pre = v.kind === 'farmcompact' ? { x: at.x + Math.sin(h) * 8, z: at.z + Math.cos(h) * 8 } : farmWorld(l.xm, l.dm - 3.5);
      if (Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) > 14 && !(await farmDrive(v, pre, 1, 180000, 3))) return false;
      const me = state.riding === v.id && typeof drvRiding === 'function' && drvRiding(); if (!me || !me.v) return false;
      // (the compact tractor, by itself in its bay, whichever way round it comes)
      const here = { x: state.botPos.x, z: state.botPos.z }, one = v.kind === 'farmcompact' ? [h, h + Math.PI].map(a => drvLineUpPath(here, state.botRotY || 0, at, a, me.turnR, c => !c[0].rev && farmPathClear(me, c))).filter(Boolean).sort((a, b) => a.length - b.length)[0] : null;
      const way = one || (await farmShuntPath(me, at, h, 'nose')); if (!way || !(await farmFollow(v, at, farmPaced(way))) || state.riding !== v.id) return false;
      Object.assign(v, { x: state.botPos.x, z: state.botPos.z, rotY: state.botRotY - Math.PI / 2 });
      return true;
    }
