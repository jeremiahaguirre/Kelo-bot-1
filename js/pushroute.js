// Kelo-bot-1 — js/pushroute.js
// Loaded after pushtools.js. The way he takes while he pushes a barrow, compactor or roller (BUG-112). It sticks out
// up to 3.9 units ahead of him, so the walk he would take on his own (js/scene.js findPath) swings it into walls:
// this plans for him and the tool together. He turns where there is room, and backs out first where there is none.
//
// A route is a list of pieces, each checked all along: turns on the spot, straights (ahead or backing) and curves
// round the corners where they fit. It is searched a few milliseconds at a time (he stands holding the tool until
// it is ready) and followed exactly. No way found: he walks as he used to.

const PUSH_ROUTE = { slice: 3, step: 0.6, dirs: 24, cell: 0.4, off: 7, nodes: 14000, quick: 1500, first: 200, stopsFrom: 20, sweep: 0.08, room: 0.04, body: 0.16, tool: 0.42, turnCost: 0.6, backCost: 2.2, backPace: 0.55, accel: 2.4, yawAccel: 4 };
const PUSH_NONE = { tries: 4, ms: 1200, over: 20000 }, pushRouteNo = { x: NaN, z: NaN, n: 0, at: 0 };   // (looked for again so often, after so long; a new time from `over` on)
let pushRoute = null;                       // { x, z, plan (searching), pieces, i, s, v, w, none }
let pushRouteFace = null;                   // { x, z, ry }: which way he has to face when he gets there (js/chores.js choreStand)

// What he pushes: { tool }, one of js/pushtools.js or the shop trolley (js/loadingbays.js), or null
function pushRouteHeld() { return pushHeld || (typeof trolleyHeld === 'function' ? trolleyHeld() : null); }
function pushRouteAim(x, z, ry) { pushRouteFace = pushRouteHeld() ? { x, z, ry } : null; }
function pushRouteOn() {
      const R = pushRoute, t = state.targetPos;
      return Boolean(R && pushRouteHeld() && R.x === t.x && R.z === t.z && (R.none ? pushRouteNo.n <= PUSH_NONE.tries : R.plan || R.i < R.pieces.length));   // (waiting for a way to open is being under way)
    }

// Is there room for him and what he holds, standing at (x, z) facing h? The tool is a row of circles ahead of him.
// What it already touches at the start may stay as near as it is, never nearer.
// (`without`: boxes that will not be there by then, the load's own)
// (`body`: so much further his own body keeps from the squares of what is drawn, js/solid.js: their middles may lie half a square behind the face, and
// a route is followed exactly, nothing slides him along it. The tool too: the roller went 3 cm into the railway's edge, BUG-742. On his way past the parked snowmobile the last check took every step back, for good, BUG-513)
// (`tool`: the same for what he pushes. The squares count 0.25 smaller than they are, for his slim body; the roller planned by that went over the railway platform's edge, 45 cm
// deep, BUG-805. Its true room first; only where there is no such way the closer one of before)
function pushRouteRoom(T, from, target, without = [], body = 0, tool = body) {
      const half = T.wide / 2 * PUSH_U, far = T.hold + T.long * PUSH_U, r = half * 1.06 + PUSH_ROUTE.room;
      const circles = [[0, KELO_RADIUS]];
      const first = T.hold + half * 0.6, last = far - half * 0.35, n = Math.max(1, Math.ceil((last - first) / (half * 0.9)));
      for (let k = 0; k <= n; k++) circles.push([first + (last - first) * k / n, r]);
      const S = 4, buckets = new Map(), lims = new Map(), sin0 = Math.sin(from.h), cos0 = Math.cos(from.h);
      for (const o of worldObstacles) {
        if (without.includes(o) || (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, target))) continue;
        const reach = (o.hw === undefined ? Math.max(0, o.r || 0) : Math.hypot(o.hw, o.hd || 0)) + 0.8, need = (k, q) => (o.drawn ? q + (k ? tool : body) : q);
        let deep = null;
        if (Math.hypot(o.x - from.x, o.z - from.z) < reach + far) circles.forEach(([d, q], k) => {
          const e = obstacleProbe(o, from.x + sin0 * d, from.z + cos0 * d).d;
          if (e < need(k, q)) { deep = deep || circles.map((c, i) => need(i, c[1])); deep[k] = Math.min(deep[k], e - 0.01); }
        });
        // (his body and the tool each their own: a tool close to a thing at the start let his body come as much closer to it)
        if (deep) { const L = deep.map((e, k) => e - need(k, circles[k][1])); lims.set(o, [L[0], Math.min(...L.slice(1))]); }
        for (let i = Math.floor((o.x - reach) / S); i <= Math.floor((o.x + reach) / S); i++) for (let j = Math.floor((o.z - reach) / S); j <= Math.floor((o.z + reach) / S); j++) {
          const key = i * 100003 + j, b = buckets.get(key);
          if (b) b.push(o); else buckets.set(key, [o]);
        }
      }
      return (x, z, h) => {
        const s = Math.sin(h), c = Math.cos(h);
        for (let k = 0; k < circles.length; k++) {
          const [d, q] = circles[k], more = k ? tool : body;
          const px = x + s * d, pz = z + c * d, b = buckets.get(Math.floor(px / S) * 100003 + Math.floor(pz / S));
          if (b) for (const o of b) if (obstacleProbe(o, px, pz).d < q + (o.drawn ? more : 0) + (lims.has(o) ? lims.get(o)[k ? 1 : 0] : 0)) return false;
        }
        return true;
      };
    }
// Turned on the spot by `a` radians, or `d` units straight (minus: backing): clear all the way?
function pushRouteTurnOk(room, x, z, h, a) {
      const n = Math.ceil(Math.abs(a) / PUSH_ROUTE.sweep);
      for (let k = 1; k <= n; k++) if (!room(x, z, h + a * k / n)) return false;
      return true;
    }
function pushRouteGoOk(room, x, z, h, d) {
      const n = Math.ceil(Math.abs(d) / 0.25), s = Math.sin(h), c = Math.cos(h);
      for (let k = 1; k <= n; k++) if (!room(x + s * d * k / n, z + c * d * k / n, h)) return false;
      return true;
    }
// The turn from h to `to` that fits: the short way round, else the long way; null if neither
function pushRouteTurn(room, x, z, h, to) {
      const a = keloMotionWrap(to - h);
      if (Math.abs(a) < 1e-4) return 0;
      if (pushRouteTurnOk(room, x, z, h, a)) return a;
      const b = a - Math.sign(a) * Math.PI * 2;
      return pushRouteTurnOk(room, x, z, h, b) ? b : null;
    }

// The search, over where he stands, which way he faces and how far along the plain path he is. Yields now and
// then; gives the pieces [{ a: radians } | { d: units }], or null.
function* pushRouteSearch(room, from, way, face, nodes = PUSH_ROUTE.nodes) {
      const C = PUSH_ROUTE, last = way.length - 1, rest = [];
      for (let i = last, s = 0; i >= 0; i--) { rest[i] = s; if (i) s += Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z); }
      const heap = [], best = new Map(), goal = way[last];
      const push = n => { let k = heap.length; heap.push(n); while (k > 0) { const p = (k - 1) >> 1; if (heap[p].f <= n.f) break; heap[k] = heap[p]; k = p; } heap[k] = n; };
      const pop = () => {
        const top = heap[0], n = heap.pop();
        if (heap.length) {
          let k = 0;
          for (;;) { let m = 2 * k + 1; if (m >= heap.length) break; if (m + 1 < heap.length && heap[m + 1].f < heap[m].f) m++; if (heap[m].f >= n.f) break; heap[k] = heap[m]; k = m; }
          heap[k] = n;
        }
        return top;
      };
      const cost = by => by.reduce((s, b) => s + (b.a !== undefined ? Math.abs(b.a) * C.turnCost + (b.a ? 0.1 : 0) : b.d < 0 ? 0.3 - b.d * C.backCost : b.d), 0);
      const add = (from, x, z, h, i, by, done) => {
        const g = (from ? from.g : 0) + cost(by), key = done ? 'done' : `${Math.round(x / C.cell)},${Math.round(z / C.cell)},${Math.round(((h / (Math.PI * 2)) % 1 + 1) % 1 * C.dirs) % C.dirs},${i}`;
        if (best.has(key) && best.get(key) <= g + 1e-6) return;
        best.set(key, g);
        push({ x, z, h, i, g, f: g + (done ? 0 : 1.2 * (Math.hypot(x - way[i].x, z - way[i].z) + rest[i])), key, from, by, done });
      };
      // from n, turn to (x, z) and go there; or turn away from it and back straight to it (out of a lane he cannot turn round in)
      const shot = (n, x, z, back) => {
        const d = Math.hypot(x - n.x, z - n.z);
        if (d < 0.02) return back ? null : { h: n.h, by: [] };
        const h = Math.atan2(x - n.x, z - n.z) + (back ? Math.PI : 0), a = pushRouteTurn(room, n.x, n.z, n.h, h), s = back ? -d : d;
        return a === null || !pushRouteGoOk(room, n.x, n.z, h, s) ? null : { h, by: [{ a }, { d: s }] };
      };
      const whole = n => { const out = []; for (let q = n; q; q = q.from) out.unshift(...q.by); return out; };
      add(null, from.x, from.z, from.h, 0, []);
      for (let count = 0; heap.length && count < nodes; count++) {
        if (count % 8 === 7) yield;
        const n = pop();
        if (best.get(n.key) < n.g - 1e-6) continue;
        if (n.done) return whole(n);
        for (let i = n.i; i <= Math.min(last, n.i + 1); i++) {
          if (i > n.i && Math.hypot(n.x - way[n.i].x, n.z - way[n.i].z) > C.off) break;
          if (i < last) { for (const back of [false, true]) { const s = shot(n, way[i].x, way[i].z, back); if (s) add(n, way[i].x, way[i].z, s.h, i + 1, s.by); } continue; }
          if (!face) { for (const back of [false, true]) { const s = shot(n, goal.x, goal.z, back); if (s) add(n, goal.x, goal.z, s.h, i, s.by, true); } continue; }
          // there, facing as he has to: turned there, or lined up before it and straight in (ahead, or backing)
          for (const b of [0, 1.2, 2.4, 3.6, -1.2, -2.4, -3.6]) {
            const x = goal.x - Math.sin(face.ry) * b, z = goal.z - Math.cos(face.ry) * b;
            if (!room(x, z, face.ry) || !pushRouteGoOk(room, x, z, face.ry, b)) continue;
            const s = shot(n, x, z), a = s && pushRouteTurn(room, x, z, s.h, face.ry);
            if (s && a !== null) add(n, goal.x, goal.z, face.ry, i, [...s.by, { a }, { d: b }], true);
          }
        }
        for (const d of [C.step, -C.step]) {
          const x = n.x + Math.sin(n.h) * d, z = n.z + Math.cos(n.h) * d;
          if (Math.min(Math.hypot(x - way[n.i].x, z - way[n.i].z), Math.hypot(x - from.x, z - from.z), n.i ? Math.hypot(x - way[n.i - 1].x, z - way[n.i - 1].z) : 99) < C.off && pushRouteGoOk(room, n.x, n.z, n.h, d)) add(n, x, z, n.h, n.i, [{ d }]);
        }
        const q = Math.PI * 2 / C.dirs;
        for (const a of [q, -q]) if (pushRouteTurnOk(room, n.x, n.z, n.h, a)) add(n, n.x, n.z, n.h + a, n.i, [{ a }]);
      }
      // (out of patience: the best whole way it has come upon, though there may be a shorter one)
      const have = heap.filter(n => n.done).sort((a, b) => a.g - b.g)[0];
      return have ? whole(have) : null;
    }

// Neighbouring pieces of the same kind made one, empty ones dropped
function pushRouteJoin(by) {
      const out = [];
      for (const b of by) {
        if (b.a !== undefined ? Math.abs(b.a) < 1e-4 : Math.abs(b.d) < 1e-4) continue;
        const p = out[out.length - 1];
        if (p && b.a !== undefined && p.a !== undefined) { p.a += b.a; if (Math.abs(p.a) < 1e-4) out.pop(); }
        else if (p && b.d !== undefined && p.d !== undefined && Math.sign(b.d) === Math.sign(p.d)) p.d += b.d;
        else out.push({ ...b });
      }
      return out;
    }
// Where each piece starts: [{ x, z, h, ...piece }] and the end
function pushRoutePoses(from, by) {
      let { x, z, h } = from;
      const out = by.map(b => {
        const p = { x, z, h, ...b };
        if (b.a !== undefined && b.r) { const s = Math.sign(b.a); x += b.r * s * (Math.cos(h) - Math.cos(h + b.a)); z += b.r * s * (Math.sin(h + b.a) - Math.sin(h)); h += b.a; }
        else if (b.a !== undefined) h += b.a;
        else { x += Math.sin(h) * b.d; z += Math.cos(h) * b.d; }
        return p;
      });
      out.push({ x, z, h });
      return out;
    }
// The search goes in short steps of 15 degrees: straight past what can be passed straight, then the corners rounded
function* pushRouteSmooth(room, from, by, round) {
      by = pushRouteJoin(by);
      let P = pushRoutePoses(from, by);
      for (let i = 0; i < P.length - 3 && P.length < 200; i++) for (let j = P.length - 1; j > i + 3; j--) {
        yield;
        const A = P[i], B = P[j], d = Math.hypot(B.x - A.x, B.z - A.z), h = d > 0.02 ? Math.atan2(B.x - A.x, B.z - A.z) : A.h;
        const a = pushRouteTurn(room, A.x, A.z, A.h, h);
        if (a === null || !pushRouteGoOk(room, A.x, A.z, h, d)) continue;
        const b = pushRouteTurn(room, B.x, B.z, h, B.h);
        if (b === null) continue;
        by = pushRouteJoin([...by.slice(0, i), { a }, { d }, { a: b }, ...by.slice(j)]);
        P = pushRoutePoses(from, by);
        break;
      }
      for (let i = 1; i < by.length - 1; i++) {
        const A = by[i - 1], T = by[i], B = by[i + 1];
        if (T.a === undefined || T.r || !(A.d > 0.1) || !(B.d > 0.1) || Math.abs(T.a) > 2.2) continue;
        for (const r of [round, round * 0.6]) {
          yield;
          const cut = r * Math.tan(Math.abs(T.a) / 2);
          // (half of each straight is left for the corner at its other end)
          if (cut > A.d * (i > 1 ? 0.5 : 0.9) || cut > B.d * 0.5) continue;
          const S = pushRoutePoses(from, by)[i], x = S.x - Math.sin(S.h) * cut, z = S.z - Math.cos(S.h) * cut, n = Math.ceil(Math.abs(T.a) / PUSH_ROUTE.sweep), s = Math.sign(T.a);
          let ok = true;
          for (let k = 1; k <= n && ok; k++) { const h = S.h + T.a * k / n; ok = room(x + r * s * (Math.cos(S.h) - Math.cos(h)), z + r * s * (Math.sin(h) - Math.sin(S.h)), h); }
          if (!ok) continue;
          A.d -= cut; B.d -= cut; T.r = r;
          break;
        }
      }
      return by;
    }
// Open ground a long load can be steered over on the way to somewhere far off (BUG-151): the lane north of the houses, the
// strip between the Storehouse and the yard, the big hangar's south door, the road past the welding side,
// the aisle through the welding wing
const PUSH_STOPS = [{ x: -2, z: -30 }, { x: 18.2, z: -30 }, { x: 42, z: -28.5 }, { x: 42, z: -10 }, { x: 53.5, z: -18 }];
// Straight there; else by one or two of those stops, the shortest way first; else the same from the other end; else once more with all the patience it takes
// (`tryOut`: only looking, js/heavygoods.js tries several places: not that last one, and without these boxes)
function* pushRoutePlan(T, from, target, face, tryOut = null) {
      let room;
      const leg = function* (a, b, face, nodes) {
        if (typeof pathLegAhead === 'function') yield* pathLegAhead(a, b);
        const partial0 = currentPathPartial, way = findPath(a, b), partial = currentPathPartial;
        currentPathPartial = partial0;
        yield;
        return partial || !way.length ? null : yield* pushRouteSearch(room, a, way, face, nodes);
      };
      const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
      const find = function* (from, target, face, nodes) {
        const straight = yield* leg(from, target, face, nodes);
        if (straight || far(from, target) < PUSH_ROUTE.stopsFrom) return straight;
        const seqs = PUSH_STOPS.flatMap(u => [[u], ...PUSH_STOPS.filter(v => v !== u).map(v => [u, v])]).map(q => ({ q, d: [...q, target].reduce((s, v, i, l) => s + far(i ? l[i - 1] : from, v), 0) })).sort((a, b) => a.d - b.d), known = new Map();
        for (const { q } of seqs) {
          let at = { p: from, by: [] };
          for (let i = 0; at && i < q.length; i++) {
            const key = q.slice(0, i + 1).map(v => PUSH_STOPS.indexOf(v)).join();
            if (!known.has(key)) {
              const m = yield* leg(at.p, q[i], null, nodes), end = m && pushRoutePoses(at.p, m).pop();
              known.set(key, m && { p: { x: end.x, z: end.z, h: end.h }, by: [...at.by, ...m] });
            }
            at = known.get(key);
          }
          const last = at && (yield* leg(at.p, target, face, nodes));
          if (last) return [...at.by, ...last];
        }
        return null;
      };
      // (a way there is, is mostly found at once: a little patience for all of them first, then more)
      let by = null;
      // (with room for his body beside what is drawn; no way like that: as near as he can stand)
      const B = PUSH_ROUTE.body, W = PUSH_ROUTE.tool;
      for (const [nodes, body, tool] of [[PUSH_ROUTE.first, B, W], [PUSH_ROUTE.quick, B, W], [PUSH_ROUTE.first, B, B], [PUSH_ROUTE.first, 0, 0], [PUSH_ROUTE.quick, 0, 0]]) {
        if (!by) room = pushRouteRoom(T, from, target, tryOut || [], body, tool);
        if (!by) by = yield* find(from, target, face, nodes);
        // (out of a corner it was steered into: the way in, looked for from the other end and gone backwards)
        if (!by && face && T.long > 2) {
          const back = yield* find({ x: target.x, z: target.z, h: face.ry }, { x: from.x, z: from.z }, { x: from.x, z: from.z, ry: from.h }, nodes);
          if (back) by = back.reverse().map(b => (b.a !== undefined ? { a: -b.a } : { d: -b.d }));
        }
      }
      if (!by && !tryOut) by = yield* leg(from, target, face, PUSH_ROUTE.nodes);
      return by && pushRoutePoses(from, yield* pushRouteSmooth(room, from, by, T.round));
    }

// The way to P ({ x, z, ry }), looked for while he still stands busy with what he holds (the pallet being pumped up, js/heavygoods.js),
// a few milliseconds a frame: he sets off sooner. Kept only while he stands as he does now and nothing round him changes.
let pushRouteKept = null;
async function pushRouteAhead(P) {
      const held = pushRouteHeld(), p = state.botPos, h = keloMotion.heading, from = { x: p.x, z: p.z, h }, t = { x: P.x, z: P.z }, goal = typeof walkGoalFor === 'function' ? walkGoalFor(t, from) : t;
      if (!held) return;
      const plan = pushRoutePlan(held.tool, from, { x: goal.x, z: goal.z }, P);
      let last = null;
      const K = pushRouteKept = { x: P.x, z: P.z, held, from, signature: obstacleSignature(), plan: { next: () => (last && last.done ? last : (last = plan.next())) } };
      while (pushRouteKept === K && !(last && last.done)) {
        const t0 = performance.now();
        while (!K.plan.next().done && performance.now() - t0 < PUSH_ROUTE.slice);
        await keloNextFrame();
      }
    }
function pushRouteTakeKept(t, held, from, signature) {
      const K = pushRouteKept;
      pushRouteKept = null;
      return K && K.x === t.x && K.z === t.z && K.held === held && K.signature === signature && Math.hypot(K.from.x - from.x, K.from.z - from.z) < 1e-3 && Math.abs(keloMotionWrap(K.from.h - from.h)) < 1e-3 ? K.plan : null;
    }

// True while he waits for a way to open
function pushRouteNone(R, t, dt) {
      const N = pushRouteNo, now = performance.now();
      if (!(Math.hypot(N.x - t.x, N.z - t.z) < 0.01) || now - N.at > PUSH_NONE.over) Object.assign(N, { x: t.x, z: t.z, n: 0 });
      if (R.waited === undefined) { R.waited = 0; N.at = now; N.n++; }
      if (N.n > PUSH_NONE.tries) return false;
      if ((R.waited += dt * 1000) > PUSH_NONE.ms) R.again = true;   // (looked for anew with the next step)
      return true;
    }
// js/motion.js keloLocomote: one step of pushing. Null: nothing of his to push, or no route; he walks as usual.
function pushRouteStep(m, p, dt) {
      const held = pushRouteHeld();
      if (!held || state.riding) { pushRoute = null; return null; }
      const T = held.tool, t = state.targetPos, still = () => { m.speed = 0; m.acc = 0; m.yawRate = 0; m.pivot = false; m.back = false; m.lastX = p.x; m.lastZ = p.z; m.lastStep = [0, 0]; state.botRotY = m.heading; return [Math.sin(m.heading), Math.cos(m.heading), 0]; };
      let R = pushRoute;
      // (put somewhere else, or something new in the way: planned again from where he is)
      if (R && !R.plan && !R.none && R.px !== undefined && Math.hypot(R.px - p.x, R.pz - p.z) > 1e-6) {
        if (Math.hypot(R.px - p.x, R.pz - p.z) > 0.3) R = null;
        // (his last step was taken back: he stumbled. Only moved a hair off a face beside him, js/solid.js solidEase, he is not: taken for a stumble
        // his pace began at nothing with every step, 2 cm a second, and he gave the paving up at the road's end, BUG-659)
        else if (!(R.from && Math.hypot(p.x - R.from[0], p.z - R.from[1]) > 0.5 * Math.hypot(R.px - R.from[0], R.pz - R.from[1]))) { Object.assign(R, R.before); R.v = R.w = 0; }
      }
      if (R && R.again) R = null;
      const signature = obstacleSignature();
      // (one that is driven to its end stays so: planned again it had no way to face any more, and he spun with the cart)
      // (nor the last straight up to a thing or back from it, js/pushtools.js pushStraight: thrown away because something changed far
      // off, there was no new way so close to the thing, and he stood 8 s a hand's breadth short of it)
      if (R && R.signature !== signature && !R.plan && !R.none && (R.fixed || !R.pieces[R.i])) R.signature = signature;
      if (R && R.signature !== signature) R = null;
      if (!R || R.x !== t.x || R.z !== t.z || R.held !== held) {
        const goal = typeof walkGoalFor === 'function' ? walkGoalFor(t, { x: p.x, z: p.z }) : t, F = pushRouteFace;
        const face = F && F.x === t.x && F.z === t.z ? F : null, from = { x: p.x, z: p.z, h: m.heading };
        R = pushRoute = { x: t.x, z: t.z, held, signature, i: 0, s: 0, v: m.speed, w: 0, pieces: [], plan: (face && pushRouteTakeKept(t, held, from, signature)) || pushRoutePlan(T, from, { x: goal.x, z: goal.z }, face) };
      }
      // (no way for what he pushes: something that lies or passes there for a moment, mostly. He stands and looks again, a few times, before he goes on as on foot, which knows nothing
      // of its width: on his own road he took the roller along the railway platform's edge that way, BUG-805)
      if (R.none) return pushRouteNone(R, t, dt) ? still() : null;
      if (R.plan) {
        const t0 = Date.now();
        let q;
        do q = R.plan.next(); while (!q.done && Date.now() - t0 < PUSH_ROUTE.slice);
        if (!q.done) return still();
        R.plan = null;
        if (!q.value) { R.none = true; return pushRouteNone(R, t, dt) ? still() : null; }
        R.end = q.value.pop();
        R.pieces = q.value;
      }
      const B = R.pieces[R.i], x0 = p.x, z0 = p.z;
      if (!B) return still();
      R.before = { i: R.i, s: R.s };
      const cap = T.turn, factor = (state.ridingSpeed || 1) * (typeof snowWalkFactor === 'function' ? snowWalkFactor(p) : 1);
      let h, back = false;
      if (B.a !== undefined && !B.r) {
        // round on the spot: the turn builds up and dies away
        const left = Math.abs(B.a) - R.s;
        R.v = 0;
        R.w = Math.min(cap, R.w + PUSH_ROUTE.yawAccel * dt, Math.sqrt(2 * PUSH_ROUTE.yawAccel * left) + 0.02);
        const s = Math.min(left, R.w * dt);
        R.s += s;
        h = B.h + Math.sign(B.a) * R.s;
        m.yawRate = Math.sign(B.a) * R.w;
        p.x = B.x; p.z = B.z;
        if (R.s >= Math.abs(B.a) - 1e-6) { R.i++; R.s = 0; R.w = 0; }
      } else {
        const len = B.r ? Math.abs(B.a) * B.r : Math.abs(B.d);
        back = B.d < 0;
        // how far to where he has to stand still: the end, a turn on the spot, or the other way
        let run = len - R.s, slow = 99;                            // (slow: braking for the curves on the way there)
        for (let k = R.i + 1; k < R.pieces.length; k++) { const N = R.pieces[k]; if ((N.a !== undefined && !N.r) || (N.d < 0) !== back) break; if (N.r) slow = Math.min(slow, Math.sqrt((cap * N.r * 0.8) ** 2 + 2 * PUSH_ROUTE.accel * run)); run += N.r ? Math.abs(N.a) * N.r : Math.abs(N.d); }
        const cruise = 4.92 * factor * (back ? PUSH_ROUTE.backPace : 1);
        const want = Math.min(cruise, slow, B.r ? cap * B.r * 0.8 : 99, Math.sqrt(2 * PUSH_ROUTE.accel * run) + 0.03);
        R.v = R.v < want ? Math.min(want, R.v + PUSH_ROUTE.accel * dt) : Math.max(want, R.v - PUSH_ROUTE.accel * 2 * dt);
        R.s = Math.min(len, R.s + R.v * dt);
        if (B.r) {
          const s = Math.sign(B.a);
          h = B.h + s * R.s / B.r;
          p.x = B.x + B.r * s * (Math.cos(B.h) - Math.cos(h)); p.z = B.z + B.r * s * (Math.sin(h) - Math.sin(B.h));
          m.yawRate = s * R.v / B.r;
        } else {
          h = B.h; m.yawRate = 0;
          p.x = B.x + Math.sin(h) * (back ? -R.s : R.s); p.z = B.z + Math.cos(h) * (back ? -R.s : R.s);
        }
        if (R.s >= len - 1e-6) { R.i++; R.s = 0; }
      }
      R.px = p.x; R.pz = p.z; R.from = [x0, z0];
      const mx = p.x - x0, mz = p.z - z0, moved = Math.hypot(mx, mz);
      m.heading = keloMotionWrap(h); m.desiredYaw = m.heading; m.yawError = 0;
      m.speed = moved / Math.max(dt, 1e-4); m.acc = 0; m.back = back; m.pivot = B.a !== undefined && !B.r;
      m.lastX = p.x; m.lastZ = p.z; m.lastStep = [mx, mz];
      state.botRotY = m.heading;
      if (typeof pathTripTrack === 'function') pathTripTrack(p.x, p.z, t);
      return [moved > 1e-9 ? mx / moved : Math.sin(h), moved > 1e-9 ? mz / moved : Math.cos(h), moved];
    }
