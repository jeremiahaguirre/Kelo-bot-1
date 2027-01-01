// Kelo-1's feet and hands find the real world: two-bone IK on top of the animated pose.
// Loaded after js/humanize.js; finishKeloPose() (js/animations.js) calls keloApplyIK() once his
// pose, root and smoothing are done for the frame, and before a carried thing is put in his hands.
//
// Feet: each foot is planted on the ground under it (terrain, dug holes, dirt piles, ice, snow sink,
// building floors, steps and stairs, the elevator car). A planted foot is locked to its spot in the
// world until the walk cycle lifts it, so it never slides; a swinging foot keeps its animated lift
// above a ground that blends from where it left to where it will land. His hips drop when the lower
// foot needs it (slopes, steps), and each planted foot tilts a little with the ground under it.
// The animated pose is the input every frame (keloAnim.base is never touched), so switching IK off
// (sitting, riding, lying down, a tilted body) just blends back to it.
//
// Hands: setKeloReach(fn) gives a world point (or { l, r }) for his hands to reach while he stands
// at something (his PO box door, a machine's controls, a shelf slot, the keyboard, his plate); the
// arms bend to put his palms there, blended in and out. Without a target the pose stays as written.
//
// Ground under a foot: outdoors the terrain functions; inside (indoorTrip) a short ray down into the
// building's own meshes, cast only when a foot plants or lifts (a few times a second), never per frame.

const KELO_IK = {
  ankle: KELO_LEG_Y - KELO_THIGH - KELO_SHIN,   // ankle height above the sole
  heel: -0.1, toe: 0.2,                         // probe points along the foot, from the ankle
  side: 0.07,                                   // half the sole's width, for side slopes (outdoors)
  edge: 0.07,                                   // heel-to-toe height difference that is a step edge, not a slope
  maxDrop: 0.45,                                // the most his hips go down for a low foot
  lip: 0.16,                                    // on a level indoor floor: a mat or a low plate he may stand on, not a machine's bed
  stepUp: 0.45, stepDown: 0.6,                  // how far a probe looks above and below his floor
  carry: 8,                                     // riding: a grip moving slower than this (units/s) is followed, not eased
  reach: (KELO_THIGH + KELO_SHIN) * 0.985
};

const keloIK = {
  elbowTurn: { '-1': null, 1: null },   // (keloIkPartWay)
  legW: 0, pedalW: 0, drop: 0, dropV: 0, reachW: 0, reachWL: 0, reachWR: 0,
  reachPosL: new THREE.Vector3(), reachPosR: new THREE.Vector3(),
  holdPosL: new THREE.Vector3(), holdPosR: new THREE.Vector3(), holdL: false, holdR: false,
  hasReachL: false, hasReachR: false,
  lastRoot: null, lastYaw: 0,
  L: { planted: false, lx: 0, ly: 0, lz: 0, pitch: 0, roll: 0, liftX: 0, liftY: 0, liftZ: 0, landY: 0, landProbed: 0, probeX: null, probeZ: 0 },
  R: { planted: false, lx: 0, ly: 0, lz: 0, pitch: 0, roll: 0, liftX: 0, liftY: 0, liftZ: 0, landY: 0, landProbed: 0, probeX: null, probeZ: 0 },
  stats: { probes: 0, relocks: 0, short: 0 }
};

// A foot on a pedal as he stands at a machine: fn() returns the world point its ball rests on; the foot nearer to it goes there, its heel on the floor
const keloFootOn = { fn: null, side: null, w: 0, p: null, pitch: 0 };
// --- Reach targets --------------------------------------------------------------------------------
// fn() returns a world point for both hands (they take it from either side), or { l, r } with a point
// (or null) per hand. Read every frame, so it follows a swinging door or a moving part.
// opts.held: a thing in his hands (a tool he carries): kept while he walks, and his hands stay on it exactly as
// it moves (not eased after it, which trailed a carried tool by its speed / 14 s)
// walk: keep the reach while he walks too (a machine he pushes, js/chores.js), eased in his own frame
const keloReach = { fn: null, until: 0, held: false, walk: false, grip: null, swapFn: null, swap: false };
function setKeloReach(fn, ms = 10 * 60000, opts = null) {
      keloReach.fn = fn;
      keloReach.until = Date.now() + ms;
      keloReach.held = Boolean(opts && opts.held);
      keloReach.grip = opts && opts.grip !== undefined ? opts.grip : null;
    }
// How far a hand sent somewhere shuts (0 open, 1 a fist), and the way the handle in it runs (al, ar: a world direction; his fist turns round to it). From
// what fn() gives: gl, gr, al, ar beside l and r; else opts.grip (a number, or { l, r }). None given: the fist that holds his tool shuts, others stay as
// they are. (Nothing shut them at all: every saw, spoon and gun lay beside a half open hand, BUG-744)
// (nl, nr: a flat hand on a face, the way that face looks, in the world: his palm lies on it, js/kelo-ik.js keloFistRound)
const keloGripNow = { l: null, r: null, al: null, ar: null, nl: null, nr: null };
function keloGripsOf(p) {
      const G = keloGripNow, o = keloReach.grip, n = k => (p && p['g' + k] !== undefined ? p['g' + k] : o === null || o === undefined ? null : typeof o === 'number' ? o : o[k] === undefined ? null : o[k]);
      let l = n('l'), r = n('r'), al = p && p.al || null, ar = p && p.ar || null, nl = p && p.nl || null, nr = p && p.nr || null; const sw = p && !p.own && !p.sure && p.l && p.r && keloReach.swapFn === keloReach.fn && keloReach.swap;
      if (sw) { [l, r] = [r, l]; [al, ar] = [ar, al]; [nl, nr] = [nr, nl]; }
      if (r === null && keloReach.held && typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.fist) r = 0.88;
      G.l = l; G.r = r; G.al = al; G.ar = ar; G.nl = nl; G.nr = nr;
    }
const _igQ = new THREE.Quaternion(), _igB = new THREE.Quaternion(), _igD = new THREE.Quaternion(), _igH = new THREE.Quaternion(), _igA = new THREE.Vector3(), _igZ = new THREE.Vector3(), _igP = new THREE.Vector3(), _igT = new THREE.Vector3(), _igS = new THREE.Vector3();
const keloFistWay = { '-1': 1, 1: 1 };
// The fist round its handle: the hand turned at the wrist so that the handle runs through it (his fingers lie side by side along its own z), as far as a
// wrist goes, and the arm solved again so that the palm stays where it was sent
// (round the forearm's own length it goes further than it bends: stopped at the bend's limit the fist round a saw swung right over from one way to the other
// in the middle of a stroke, 5 cm off the handle)
const KELO_WRIST_MAX = 1.15, KELO_ROLL_MORE = 0.8, _igT2 = new THREE.Vector3();
// (flat: axis is the way a face looks, and his palm is laid on it: the same turn of the wrist, for the palm's own side)
// A bar held as a crate's hand hole is: his hand down along the outside of it, his fingers through under the bar and up. How his hand is turned in his body's own
// frame: `a` from straight in under it (0) to straight down (a quarter turn), the bar along A, his fingers side by side along it
const _hkIn = new THREE.Vector3(), _hkX = new THREE.Vector3(), _hkY = new THREE.Vector3(), _hkZ = new THREE.Vector3(), _hkM = new THREE.Matrix4();
function keloHookHand(a, u, T, A, out) {
      _hkIn.set(-A.z, 0, A.x).normalize(); if (_hkIn.x * T.x > 0) _hkIn.negate();
      _hkY.copy(_hkIn).multiplyScalar(-Math.cos(a)); _hkY.y += Math.sin(a);                        // (his fingers point along his hand's own -y)
      _hkX.copy(_hkIn).multiplyScalar(Math.sin(a)); _hkX.y += Math.cos(a); _hkX.multiplyScalar(-u);   // (the palm looks along -u x: in under the bar and up)
      _hkZ.crossVectors(_hkX, _hkY); return out.setFromRotationMatrix(_hkM.makeBasis(_hkX, _hkY.normalize(), _hkZ.normalize()));
    }
function keloFistRound(sh, el, hand, T, axis, w, flat = false) {
      const u = hand.userData.side || 1, palm = () => (flat ? _igP.set(-u * 0.022, -KELO_PALM, 0) : _igP.set(-u * 0.036, -KELO_PALM - 0.012, 0))   /* (the hollow of his fist, not the middle of his palm) */ .applyQuaternion(hand.quaternion).add(hand.position).applyQuaternion(el.quaternion).add(el.position).applyQuaternion(sh.quaternion).add(sh.position);
      _igA.copy(axis).applyQuaternion(_igB.setFromRotationMatrix(_ikMb).invert()).normalize(); hand.rotation.set(0, 0, 0); _igT.copy(T);
      for (let i = 0; i < 4; i++) {
        _igQ.copy(sh.quaternion).multiply(el.quaternion); _igZ.set(flat ? u : 0, 0, flat ? 0 : 1).applyQuaternion(_igQ); if (axis.way && !i) keloFistWay[u] = axis.way; if (flat) keloFistWay[u] = 1; const dot = _igZ.dot(_igA) * keloFistWay[u]; if (!i && !axis.way && !flat && dot < (w < 0.3 ? 0 : -0.45)) keloFistWay[u] *= -1; if (keloFistWay[u] < 0 && !i) _igA.negate();   /* (a handle square to his fist: one way round, not to and fro; axis.way: the tool says which, his thumb up on a saw) */
        const turn = _igZ.angleTo(_igA) * w, max = Math.min(turn, KELO_WRIST_MAX + KELO_ROLL_MORE * Math.abs(_igS.crossVectors(_igZ, _igA).normalize().dot(_igT2.set(0, 1, 0).applyQuaternion(_igQ)))); _igD.setFromUnitVectors(_igZ, _igA); _igH.identity().slerp(_igD, turn > 1e-4 ? w * max / turn : 0);
        hand.quaternion.copy(_igQ).invert().multiply(_igH).multiply(_igQ);
        if (axis.hook !== undefined) hand.quaternion.slerpQuaternions(_igD.identity(), keloHookHand(axis.hook, u, T, _igA, _igH).premultiply(_igQ.invert()), w);
        if (i === 3) break;   // (his hand last: turned for the arm as it is now)
        palm(); _igT.add(_igP.negate().add(T)); const ex = keloIkSolve(sh.position, _igT, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _ikPole, -1, sh.quaternion); el.rotation.set(Math.min(-0.08, ex), 0, 0);
      }
    }
// How far a hand is from the point p (the world) it was sent to: by the middle of his palm, or by the hollow of his fist where it is shut round a handle, and
// from the handle's own middle where his fist closed on that (js/kelo-grip.js). Every "are his hands on it yet" asks here: by the wrist, or the flat palm
// alone, a fist never came within 4 cm, he waited in vain and stepped on into the lathe
const _poP = new THREE.Vector3(), _poT = new THREE.Vector3(), _igSh = [new THREE.Vector3(), new THREE.Vector3()];
function keloPalmOff(hand, p) {
      if (!hand || !p) return 0;
      hand.updateWorldMatrix(true, false);
      const off = q => Math.min(hand.localToWorld(_poP.set(0, -KELO_PALM, 0)).distanceTo(q), hand.localToWorld(_poP.set(-(hand.userData.side || 1) * 0.036, -KELO_PALM - 0.012, 0)).distanceTo(q));
      const a = off(p); return hand.userData.palmShift ? Math.min(a, off(_poT.copy(p).add(hand.userData.palmShift))) : a;
    }
function clearKeloReach(fn) {
      if (!fn || keloReach.fn === fn) { keloReach.fn = null; keloReach.held = false; }
    }
// Two points, one for each hand: each goes to the arm on its own side. (keloLeftArm hangs at his own -x, which is his
// RIGHT as he faces +z, so a caller that gave the point on his left to l crossed his arms over his chest and cut
// centimetres off his reach, live: the picnic table, the forklift's sheet, the wood bench.) Points one behind the
// other (within 0.1 across him) stay as they were, so the hands do not change over back and forth.
function keloReachSides(l, r) {
      if (!l || !r) return { l, r };
      if (keloReach.swapFn !== keloReach.fn) { keloReach.swapFn = keloReach.fn; keloReach.swap = false; }
      if (typeof keloGroup !== 'undefined' && keloGroup) {
        const ry = keloGroup.rotation.y, across = (l.x - r.x) * Math.cos(ry) - (l.z - r.z) * Math.sin(ry);
        if (across > 0.1) keloReach.swap = true; else if (across < -0.1) keloReach.swap = false;
      }
      return keloReach.swap ? { l: r, r: l } : { l, r };
    }
function keloReachTargets() {
      if (!keloReach.fn) return null;
      if (Date.now() > keloReach.until) { keloReach.fn = null; return null; }
      try {
        const p = keloReach.fn(); keloReach.asks = Boolean(p);
        if (!p) return null;
        keloReach.said = p;
        const ok = q => q && Number.isFinite(q.x) && Number.isFinite(q.y) && Number.isFinite(q.z) ? q : null;
        if (p.l !== undefined || p.r !== undefined) { const l = ok(p.l), r = ok(p.r); if (p.own) return l || r ? { l, r } : null; if (p.sure) return { l, r, sure: p.sure }; return l || r ? keloReachSides(l, r) : null; }
        return ok(p) ? { both: p } : null;
      } catch (e) { return null; }
    }

// --- The ground under one point ----------------------------------------------------------------------
const _ikRay = new THREE.Raycaster(), _ikFrom = new THREE.Vector3(), _ikDown = new THREE.Vector3(0, -1, 0), _ikN = new THREE.Vector3();
function keloIkShown(o) {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    }
// refY is the floor his root stands on; returns the floor height at (x, z), or refY when unsure
function keloIkGroundAt(x, z, refY) {
      keloIK.stats.probes++;
      if (typeof keloCab !== 'undefined' && keloCab.out) return refY;   // (on a cab's step: js/kelo-cab.js)
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null;
      if (trip) {
        const g = trip.site && trip.site.group;
        if (!g) return refY;
        _ikRay.set(_ikFrom.set(x, refY + KELO_IK.stepUp, z), _ikDown);
        _ikRay.near = 0; _ikRay.far = KELO_IK.stepUp + KELO_IK.stepDown;
        const hits = _ikRay.intersectObject(g, true);
        // (his way is level here and at the next point: a foot belongs on the floor. By a machine it was put on the
        // machine's bed, 27 cm up, live on Workshop floor 1; on stairs, and a point before them, the full step height)
        const Q = trip.path, y0 = trip.pos ? trip.pos.y : refY, level = !Q || !Q.length || (Math.abs(Q[0].y - y0) < 0.02 && (!Q[1] || Math.abs(Q[1].y - y0) < 0.02));
        for (const h of hits) {
          if (level && h.point.y > refY + KELO_IK.lip) continue;
          if (!h.face || !keloIkShown(h.object)) continue;
          _ikN.copy(h.face.normal).transformDirection(h.object.matrixWorld);
          if (_ikN.y < 0.55) continue;   // a wall or a rail, not something to stand on
          keloIK.under = h.object;       // (what he stands on: js/groundmarks.js)
          return h.point.y;
        }
        return refY;
      }
      return typeof keloFloorAt === 'function' ? keloFloorAt(x, z) : getIslandGroundHeight(x, z);   // (ground, ice, drawn roads and paths: js/scene.js)
    }

// (the ankle target of the foot on the pedal: off its spot, over and down with the ball on the point, and back the same way. Not while he walks)
function keloFootToPedal(dt, ph, yaw, floorY) {
      const O = keloFootOn, q = O.fn && !ph ? O.fn() : null;
      if (q) { O.p = O.p || new THREE.Vector3(); O.p.copy(q); if (!O.side) O.side = Math.hypot(q.x - _ikT.L.x, q.z - _ikT.L.z) < Math.hypot(q.x - _ikT.R.x, q.z - _ikT.R.z) ? 'L' : 'R'; }
      if (!O.side || !O.p) { O.w = 0; return; }
      if (O.w === 0) O.pitch = keloIK[O.side].pitch;
      O.w = Math.max(0, Math.min(1, O.w + (q ? dt : -dt) / 0.5));
      const k = smoothstep(O.w), T = _ikT[O.side], F = KELO_IK, up = Math.max(0, O.p.y - floorY), pitch = Math.atan2(up, F.toe - F.heel);
      T.x += (O.p.x - Math.sin(yaw) * F.toe * 0.8 - T.x) * k; T.z += (O.p.z - Math.cos(yaw) * F.toe * 0.8 - T.z) * k;
      T.y += (floorY + F.ankle - F.heel * Math.sin(pitch) - T.y) * k + 0.07 * Math.sin(Math.PI * k);
      keloIK[O.side].pitch = O.pitch + (pitch - O.pitch) * k;
      if (O.w === 0) O.side = null;
    }
// Where a foot stands at (x, z), facing yaw: ankle-floor height, and how the sole tilts with it
const _ikProbe = { y: 0, pitch: 0, roll: 0 };
function keloIkProbeFoot(x, z, yaw, refY, sink) {
      const fx = Math.sin(yaw), fz = Math.cos(yaw);
      const yh = keloIkGroundAt(x + fx * KELO_IK.heel, z + fz * KELO_IK.heel, refY);
      const yt = keloIkGroundAt(x + fx * KELO_IK.toe, z + fz * KELO_IK.toe, refY);
      const diff = yt - yh, P = _ikProbe;
      // (a step edge only inside a building: outdoors the ground is smooth, so a big heel-to-toe
      // difference is a steep slope, and standing level on its high end left the sole in the air)
      const indoors = typeof indoorTrip !== 'undefined' && indoorTrip.active;
      if (indoors && Math.abs(diff) > KELO_IK.edge) {
        // half on a step: stand level on the higher one
        P.y = Math.max(yh, yt); P.pitch = 0;
      } else {
        P.y = (yh + yt) / 2 + Math.abs(diff) * 0.12;
        P.pitch = Math.atan2(diff, KELO_IK.toe - KELO_IK.heel) * 0.65;
      }
      P.roll = 0;
      if (!(typeof indoorTrip !== 'undefined' && indoorTrip.active)) {
        const sx = Math.cos(yaw) * KELO_IK.side, sz = -Math.sin(yaw) * KELO_IK.side;
        const yl = keloIkGroundAt(x + sx, z + sz, refY), yr = keloIkGroundAt(x - sx, z - sz, refY);
        const d = yl - yr;
        if (Math.abs(d) < KELO_IK.edge) { P.roll = Math.atan2(d, KELO_IK.side * 2) * 0.5; P.y += Math.abs(d) * 0.25; }
      }
      P.y -= sink;
      return P;
    }

// --- Stairs ----------------------------------------------------------------------------------------
// He took a flight with his walking stride: 0.8 u of height a step, four of the Workshop's treads, the leg behind him
// folded out sideways and his shins in the steps. A flight he is on (or comes to) is read off its drawn treads (js/solid.js)
// once: how many of them make one step, how fast he takes them (js/basements.js indoorPace, js/kelo-mocap.js the stride), and on
// which one each foot comes down.
const KELO_FLIGHT = { cadence: 1.1, step: 0.42, up: 0.08, down: 0.02, drop: 0.1 };   // strides a second; a step's length; how far ahead of the walk's place a foot comes down; the most his hips come down (the heel behind him comes up)
const _keloFlights = new Map();
function keloFlightBetween(a, b, way = [a, b]) {
      const h = Math.hypot(b.x - a.x, b.z - a.z), rise = b.y - a.y;
      if (!(h > 0.001) || typeof solidNear !== 'function') return null;
      const dx = (b.x - a.x) / h, dz = (b.z - a.z) / h, key = [b.x, b.y, b.z, dx, dz].map(v => Math.round(v * 50)).join();
      let F = _keloFlights.get(key);
      if ((!F || F.miss) && !(Math.abs(rise) > 0.15 && h > 0.15 && Math.abs(rise) / h > 0.25)) return null;
      if (F === undefined || (F && F.miss && performance.now() - F.miss > 1500)) {
        if (_keloFlights.size > 60) _keloFlights.clear();
        _keloFlights.set(key, F = h > 0.6 || F ? keloFlightRead(a, dx, dz, h, rise, way) : undefined);
      }
      return F && F.treads ? F : null;
    }
function keloFlightRead(a, dx, dz, h, rise, way) {
      // (how high his way is at s along it: it may begin or end with a stretch of landing)
      const W0 = way.map(q => ({ s: (q.x - a.x) * dx + (q.z - a.z) * dz, y: q.y }));
      const wayY = s => { for (let i = 1; i < W0.length; i++) if (s <= W0[i].s) { const p = W0[i - 1], q = W0[i], k = Math.max(0, Math.min(1, (s - p.s) / (q.s - p.s || 1))); return p.y + (q.y - p.y) * k; } return W0[W0.length - 1].y; };
      const E = 0.9, x0 = a.x - dx * E, z0 = a.z - dz * E, x1 = a.x + dx * (h + E), z1 = a.z + dz * (h + E), W = 0.12, lo = Math.min(a.y, a.y + rise) - 0.15, hi = Math.max(a.y, a.y + rise) + 0.15;
      const B = [Math.min(x0, x1) - W, lo, Math.min(z0, z1) - W, Math.max(x0, x1) + W, hi, Math.max(z0, z1) + W], all = [];
      for (const r of solidNear(...B, solidOwn())) solidTriangles(r, ...B, t => {
        if (Math.abs(t[1] - t[4]) > 0.01 || Math.abs(t[1] - t[7]) > 0.01) return;
        // (from where to where it lies under the middle of his way)
        let s0 = Infinity, s1 = -Infinity;
        for (let i = 0; i < 9; i += 3) {
          const j = (i + 3) % 9, px = t[i] - a.x, pz = t[i + 2] - a.z, qx = t[j] - a.x, qz = t[j + 2] - a.z, wp = px * dz - pz * dx + 1e-4, wq = qx * dz - qz * dx + 1e-4;
          if (wp > 0 === wq > 0) continue;
          const k = wp / (wp - wq), s = (px + (qx - px) * k) * dx + (pz + (qz - pz) * k) * dz; s0 = Math.min(s0, s); s1 = Math.max(s1, s);
        }
        s0 = Math.max(s0, -E); s1 = Math.min(s1, h + E);
        if (!(s1 - s0 > 0.01)) return;
        const T = all.find(q => Math.abs(q.y - t[1]) < 0.02 && q.a < s1 + 0.02 && q.b > s0 - 0.02);
        if (T) { T.a = Math.min(T.a, s0); T.b = Math.max(T.b, s1); } else all.push({ a: s0, b: s1, y: t[1] });
      });
      // (a tread's underside, and what lies close under another: not where a foot stands. A tread ends where the next one's nosing is over it)
      const L = all.filter(q => q.b - q.a > 0.07 && (q.b - q.a > 0.6 || Math.abs(q.y - wayY((q.a + q.b) / 2)) < 0.35) && !all.some(o => o !== q && o.y > q.y + 0.005 && o.y < q.y + 0.35 && o.a < q.a + 0.06 && o.b > q.b - 0.06)).sort((p, q) => (p.a + p.b) - (q.a + q.b));
      for (const q of L) for (const o of L) if (o.y > q.y + 0.1 && o.y < q.y + 0.6) { if (rise > 0 && o.a > q.a + 0.05) q.b = Math.min(q.b, o.a); if (rise < 0 && o.b < q.b - 0.05) q.a = Math.max(q.a, o.b); }
      const T = L.filter(q => q.b - q.a > 0.07), small = T.filter(q => q.b - q.a < 0.6), gaps = [];
      for (let i = 1; i < small.length; i++) { const g = (small[i].a + small[i].b - small[i - 1].a - small[i - 1].b) / 2; if (g > 0.08) gaps.push(g); }
      if (small.length < 3 || !gaps.length) return { miss: performance.now() };
      const run = gaps.sort((p, q) => p - q)[gaps.length >> 1], k = Math.max(1, Math.round(Math.min(KELO_FLIGHT.step / run, KELO_FLIGHT.step / (run * Math.abs(rise) / h))));
      return { x: a.x, z: a.z, dx, dz, h, up: rise > 0, treads: T, run, k, stride: 2 * k * run, v: 2 * k * run * KELO_FLIGHT.cadence };
    }
// The flight that point i of his way lies on (its way there from `from`): the points of one flight, a point a tread, are taken together
function keloFlightOn(path, i, from) {
      const q = path[i], x = q.x - from.x, z = q.z - from.z, h = Math.hypot(x, z), up = Math.sign(q.y - from.y);
      if (!Number.isFinite(q.y) || h < 0.001 || Math.abs(q.y - from.y) < 0.005) return null;
      let e = i;
      for (; e + 1 < path.length; e++) { const a = path[e], b = path[e + 1], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 0.001 || (dx * x + dz * z) / (d * h) < 0.98 || !((b.y - a.y) * up > 0.02 || (d < 0.6 && (b.y - a.y) * up > -0.005))) break; }
      const F = keloFlightBetween(from, path[e], [from, ...path.slice(i, e + 1)]);
      return F;
    }
// The flight he is on, or null
function keloFlightNow() {
      const T = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null, Q = T && T.path;
      return Q && Q.length && T.pos && !T.faceFn ? keloFlightOn(Q, 0, T.pos) : null;
    }
// (and the one he comes to, for his feet: they stop short of its edge, or come down on its first tread)
function keloFlightAhead() {
      const F = keloFlightNow(), T = !F && typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null, Q = T && T.path;
      if (F || !Q || Q.length < 2 || !T.pos || T.faceFn) return F;
      const x = Q[0].x - T.pos.x, z = Q[0].z - T.pos.z, h = Math.hypot(x, z), N = h < 0.8 ? keloFlightOn(Q, 1, Q[0]) : null;
      return N && (h < 0.02 || (x * N.dx + z * N.dz) / h > 0.95) ? N : null;
    }
// Where a foot that would come down at (x, z) has its place on the flight, the other foot being at (ox, oz): { x, y, z }, or null (off the flight)
function keloFlightFoot(F, x, z, ox, oz) {
      const S = (px, pz) => (px - F.x) * F.dx + (pz - F.z) * F.dz, s = S(x, z) + (F.up ? KELO_FLIGHT.up : KELO_FLIGHT.down), so = ox === null ? s - 0.4 : S(ox, oz), w = Math.max(-0.24, Math.min(0.24, (x - F.x) * F.dz - (z - F.z) * F.dx));   // (never far out to a side: still turning on to the flight he set a foot at its very edge, his shin in the wall)
      let best = null, far = 0.45;
      for (const T of F.treads) {
        const wide = T.b - T.a, c = wide < 0.6 ? (T.a + T.b) / 2 - (F.up ? 0.03 : 0) : Math.max(T.a + 0.15, Math.min(T.b - (F.up ? 0.25 : 0.12), s));
        if (c < so + 0.05 || c > so + F.k * F.run * 1.5 + 0.15) continue;   // (one step on, no more: a flight begins with a short one)
        const d = Math.abs(c - s); if (d < far) { far = d; best = { s: c, y: T.y }; }
      }
      return best && { x: F.x + F.dx * best.s + F.dz * w, y: best.y, z: F.z + F.dz * best.s - F.dx * w };
    }

// --- Two-bone solve -------------------------------------------------------------------------------
// From joint S to target T (both in the chain's parent space) with bone lengths L1, L2. pole is the
// way the middle joint points (knee forward, elbow back). bend is +1 for a knee (bends about +x)
// and -1 for an elbow (bends about -x). Writes the root joint's rotation into q, returns the middle
// joint's x angle. Bones hang along -y at rest, as in js/kelo-body.js.
const _ikD = new THREE.Vector3(), _ikG = new THREE.Vector3(), _ikE = new THREE.Vector3(), _ikU1 = new THREE.Vector3(),
  _ikU2 = new THREE.Vector3(), _ikX = new THREE.Vector3(), _ikY = new THREE.Vector3(), _ikZ = new THREE.Vector3(),
  _ikM = new THREE.Matrix4(), _ikTc = new THREE.Vector3();
function keloIkSolve(S, T, L1, L2, pole, bend, q) {
      const D = _ikD.subVectors(T, S);
      let d = D.length();
      if (d < 1e-5) { D.set(0, -1, 0); d = 1e-5; }
      D.divideScalar(d);
      d = Math.max(Math.abs(L1 - L2) + 0.02, Math.min((L1 + L2) * 0.9995, d));
      const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))), sinA = Math.sqrt(1 - cosA * cosA);
      const G = _ikG.copy(pole).addScaledVector(D, -pole.dot(D));
      if (G.lengthSq() < 1e-8) G.set(0, 0, bend > 0 ? 1 : -1).addScaledVector(D, -D.z);
      G.normalize();
      const E = _ikE.copy(S).addScaledVector(D, L1 * cosA).addScaledVector(G, L1 * sinA);
      const U1 = _ikU1.subVectors(E, S).divideScalar(L1);
      const Tc = _ikTc.copy(S).addScaledVector(D, d);
      const U2 = _ikU2.subVectors(Tc, E).divideScalar(L2);
      const X = bend > 0 ? _ikX.crossVectors(G, D) : _ikX.crossVectors(D, G);
      X.addScaledVector(U1, -X.dot(U1)).normalize();
      const Y = _ikY.copy(U1).negate(), Z = _ikZ.crossVectors(X, Y);
      _ikM.makeBasis(X, Y, Z);
      q.setFromRotationMatrix(_ikM);
      return Math.atan2(-U2.dot(Z), -U2.dot(Y));
    }

// --- Every frame, from finishKeloPose() -----------------------------------------------------------
// ctx: { walking, riding, resting }
const _ikQh = new THREE.Quaternion(), _ikQk = new THREE.Quaternion(), _ikQf = new THREE.Quaternion(), _ikQa = new THREE.Quaternion(),
  _ikQt = new THREE.Quaternion(), _ikQs = new THREE.Quaternion(), _ikEu = new THREE.Euler(), _ikV = new THREE.Vector3(),
  _ikA = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _ikW = { L: new THREE.Vector3(), R: new THREE.Vector3() },
  _ikT = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _ikPole = new THREE.Vector3(), _ikMb = new THREE.Matrix4(),
  _ikMi = new THREE.Matrix4(), _ikS = new THREE.Vector3(), _ikFootQ = { L: new THREE.Quaternion(), R: new THREE.Quaternion() };

// The animated ankle, in keloGroup's space (hips hang straight off keloGroup), and the foot's turn
function keloIkAnkle(hip, knee, foot, out, qFoot) {
      _ikQh.copy(hip.quaternion);
      _ikQk.copy(_ikQh).multiply(knee.quaternion);
      out.copy(hip.position).add(_ikV.set(0, -KELO_THIGH, 0).applyQuaternion(_ikQh)).add(_ikV.set(0, -KELO_SHIN, 0).applyQuaternion(_ikQk));
      if (qFoot) qFoot.copy(_ikQk).multiply(foot.quaternion);
      return out;
    }

function keloApplyIK(t, dt, ctx) {
      if (!keloBody || !keloGroup) return;
      const K = keloIK, a = keloAnim, P = keloGroup.position, yaw = keloGroup.rotation.y;
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const toWorld = (v, out) => out.set(P.x + v.x * cy + v.z * sy, P.y + v.y, P.z - v.x * sy + v.z * cy);
      const toLocal = (w, out) => { const dx = w.x - P.x, dz = w.z - P.z; return out.set(dx * cy - dz * sy, w.y - P.y, dx * sy + dz * cy); };
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null;
      const skating = Boolean(state.isSkating) && typeof keloSkatesOn !== 'undefined' && keloSkatesOn;
      // (on his snowshoes or skis he stands that much higher: js/snowgear.js)
      const rise = !trip && !ctx.riding && typeof snowGearRise === 'function' ? snowGearRise() : 0;
      if (rise) P.y += rise;
      const sink = (!trip && !skating && state.isWalking && typeof snowSink === 'function' ? snowSink(state.botPos) : 0) - rise;
      // (climbing down a cab's steps, js/kelo-cab.js: the step he is on is his floor, not the ground under it)
      const onCabStep = typeof keloCab !== 'undefined' && Boolean(keloCab.out);
      const floorY = (onCabStep ? P.y : Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : P.y) - sink + (skating ? 0.045 : 0);   // the floor his root stands on

      // The animated ankles
      const legs = { L: [keloLeftLeg, keloLeftKnee, keloLeftFoot], R: [keloRightLeg, keloRightKnee, keloRightFoot] };
      keloIkAnkle(...legs.L, _ikA.L, _ikFootQ.L);
      keloIkAnkle(...legs.R, _ikA.R, _ikFootQ.R);
      toWorld(_ikA.L, _ikW.L); toWorld(_ikA.R, _ikW.R);

      // --- How much IK his legs get: on his feet, upright, feet near the floor (disabled while skating so glides stay fluid)
      const tilt = Math.abs(keloGroup.rotation.x) + Math.abs(keloGroup.rotation.z);
      const footMode = a.mode === 'walk' || a.mode === 'idle';
      const near = side => Math.abs(_ikW[side].y - (floorY + KELO_IK.ankle)) < 0.12 && legs[side][0].rotation.x > -0.95 && legs[side][0].rotation.x < 0.6;
      const swimActive = typeof keloSwimState === 'function' && keloSwimState().active;
      let want = 0;
      if (!swimActive && !skating && !ctx.riding && !ctx.resting && tilt < 0.08 && state.microPose !== 'collapsed') {
        // (getting up off a high seat, his bed, his feet hang free until they come near the floor: he was pulled down to it)
        const rising = typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.phase === 'out' && keloClip.cur.A.hold && keloClip.root && keloClip.root.k > 0.1;
        const own = typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.A.legs;   // (legs: an action with a foot off the ground, its boot coming off it: as drawn)
        if (own || typeof makerSeat !== 'undefined' && makerSeat && makerSeat.high && makerSeat.k > 0) want = 0;   // (a stool or a chair he made, too high for his soles: they hang. Drawn down to the ground, his thighs went through it)
        else if (footMode && !rising) want = 1;
        else if (near('L') && near('R')) want = 1;
      }
      // in the air (a jump, js/motion.js) his legs are his own: the feet leave the ground and meet it again as drawn
      const airborne = typeof keloJumpAirborne === 'function' && keloJumpAirborne();
      // (let go at take-off: his legs are straight with the soles on the ground then, so nothing moves)
      if (airborne) { want = 0; K.legW = 0; }
      K.legW = dampTo(K.legW, want, want > K.legW ? 6 : 10, dt);
      // other poses keep their own foot placement (only the heights are fixed), and so does a clip that
      // glides his whole body (climbing out of a cab, getting up off a seat: js/kelo-clips.js keloClipRoot):
      // feet locked to the ground while the root slides past them re-plant in jumps every few frames
      const clipGlide = typeof keloClip !== 'undefined' && keloClip.root && (keloClip.root.k > 1e-3 || keloClip.root.kt > 1e-3);
      const lockXZ = footMode && !clipGlide && !onCabStep && !(typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.A.steps);   // (steps: an action that sets his feet elsewhere, they go there with it. Locked, the foot jumped 16 cm in a frame each time it had strayed so far)

      // A ride (elevator car) carries his planted feet along; a jump to a new place lets go of them
      const root = K.lastRoot || (K.lastRoot = new THREE.Vector3().copy(P));
      const dx = P.x - root.x, dy = P.y - root.y, dz = P.z - root.z;
      const platform = typeof keloOnMovingPlatform === 'function' && keloOnMovingPlatform();
      // (a jump bigger than he can move in a frame is a new place: let go and plant again where he is)
      const jumpXZ = Math.max(0.2, (a.speed || 0) * Math.max(dt, 1 / 60) * 3 + 0.08);
      // (and while js/motion.js is still easing out such a jump, his feet come along with him)
      const corr = typeof keloMotion !== 'undefined' && keloMotion.root && keloMotion.root.corr;
      const gliding = !platform && corr && Math.hypot(corr.x, corr.z) > 0.12;
      if (Math.hypot(dx, dz) > (platform ? 0.8 : jumpXZ) || Math.abs(dy) > 1.2 || gliding) { K.L.planted = K.R.planted = false; K.stats.jumps = (K.stats.jumps || 0) + 1; }
      else if (platform) {
        // (the car's floor is flat and moves with him: feet stay on it, never probed mid-ride)
        ['L', 'R'].forEach(s => { const F = K[s]; F.lx += dx; F.lz += dz; F.liftX += dx; F.liftZ += dz; F.ly = F.liftY = F.landY = floorY; F.pitch = F.roll = 0; });
      }
      root.copy(P);
      if (K.legW < 0.001) {
        K.L.planted = K.R.planted = false;
        K.drop = 0; K.dropV = 0;
        keloApplyPedals(dt, ctx, legs, toLocal);
        keloApplyReach(t, dt, ctx); // (which applies the head and torso IK too, once)
        return;
      }

      // --- Which feet are planted (the walk cycle's phase, a settle step, or both standing)
      const ph = a.ikPhase && a.stepAct > 0.05 && !a.settle ? a.ikPhase : null;
      const st = a.settle && a.settle.step;
      const state1 = side => {
        if (st) return st.side === side ? { planted: false, prog: clamp01(st.t / st.dur), settle: true } : { planted: true };
        if (ph) {
          const u = side === 'L' ? ph.uL : ph.uR;
          return u < ph.sf ? { planted: true, stance: u / ph.sf } : { planted: false, prog: (u - ph.sf) / (1 - ph.sf) };
        }
        return { planted: true };
      };
      const probe = (x, z) => platform ? Object.assign(_ikProbe, { y: floorY, pitch: 0, roll: 0 }) : keloIkProbeFoot(x, z, yaw, floorY + sink, sink);

      let dropNeed = 0;
      const flight = lockXZ && !platform && ph ? keloFlightAhead() : null;
      for (const side of ['L', 'R']) {
        const F = K[side], S = state1(side), A = _ikW[side], T = _ikT[side];
        // the animated foot's own heel-and-toe roll, relative to level
        _ikV.set(0, 0, 1).applyQuaternion(_ikFootQ[side]);
        const roll = Math.atan2(-_ikV.y, Math.hypot(_ikV.x, _ikV.z));
        if (S.planted) {
          const stray = Math.hypot(A.x - F.lx, A.z - F.lz);
          if (!F.planted || (!lockXZ && (F.probeX === null || Math.hypot(A.x - F.probeX, A.z - F.probeZ) > 0.04)) || stray > (a.turn ? 0.9 : ph ? 0.6 : 0.25)) {
            // touching down (or the pose moved this foot): lock it where it is, on the real ground
            if (F.planted && lockXZ) K.stats.relocks++;
            // (cut short in the air, a turn running into a walk: it comes down where it is, at most 0.3 u from where the step has it, BUG-268)
            let px = A.x, pz = A.z;
            if (!F.planted && lockXZ && F.src && F.rel < 1) { const ox = F.tx - A.x, oz = F.tz - A.z, d = Math.hypot(ox, oz), k = d > 0.3 ? 0.3 / d : 1; px += ox * k; pz += oz * k; }
            const g = !F.planted && lockXZ && F.src && F.go ? (px = F.go.x, pz = F.go.z, Object.assign(_ikProbe, { y: F.go.y, pitch: 0, roll: 0 })) : probe(px, pz);   // (on stairs: its place on the tread)
            F.lx = px; F.lz = pz; F.ly = g.y; F.pitch = g.pitch; F.roll = g.roll;
            F.probeX = px; F.probeZ = pz;
            if (!F.planted && ph && !onCabStep && typeof keloFootDown === 'function') keloFootDown(F.lx, F.ly, F.lz, yaw, a.speed || 0);   // (a step taken: its sound, its print)
            F.planted = true;
          }
          F.src = null; F.liftP = 0;
          if (!lockXZ) { F.lx = A.x; F.lz = A.z; }
          if (onCabStep) F.ly = floorY;   // (going down a cab's steps: the tread he is on, js/kelo-cab.js)
          // rolling onto the toe (or heel) lifts the ankle so the sole pivots on the ground
          const rel = roll - F.pitch;
          const raise = rel > 0 ? KELO_IK.ankle * (Math.cos(rel) - 1) + KELO_IK.toe * 1.15 * Math.sin(rel)
            : KELO_IK.ankle * (Math.cos(rel) - 1) + KELO_IK.heel * 1.2 * Math.sin(rel);
          // (in the walk or run cycle, the captured ankle is still above the floor as a stance starts and again as it
          // ends: kept there, the leg follows it down and up. Pulled to the floor, the leg could not reach and went
          // straight for a frame at each running touchdown and toe-off, then folded as his hips came down.)
          const air = S.stance !== undefined ? Math.max(0, A.y - (floorY + KELO_IK.ankle)) : 0;
          T.set(F.lx, F.ly + KELO_IK.ankle + Math.max(0, raise, air), F.lz);
          const n = toLocal(T, _ikV), hip = legs[side][0].position;
          // (a frame ahead: his hips move on over a planted foot, so they start down in time)
          const horiz = Math.max(Math.hypot(n.x - hip.x, n.z - hip.z), Math.hypot(n.x - hip.x, n.z - hip.z - (a.speed || 0) * Math.max(dt, 1 / 60)));
          const maxV = Math.sqrt(Math.max(0, KELO_IK.reach * KELO_IK.reach - horiz * horiz));
          dropNeed = Math.max(dropNeed, hip.y - n.y - maxV);
          F.w = 1;
        } else {
          const src = S.settle ? 'settle' : 'cycle';
          if (F.planted) {
            // lifting off: remember where from, and look where it will land
            F.planted = false;
            F.liftX = F.lx; F.liftY = F.ly; F.liftZ = F.lz;
            F.landProbed = 0; F.rel = 0; F.go = null; F.off = F.push = null;
            // (a late lift-off, e.g. the start clip handing over to the walk cycle with this foot already
            // mid-swing, lets go over the rest of the swing instead of leaping to the animated foot)
            F.liftP = S.prog;
          } else if (F.src !== src && F.tx !== undefined) {
            // already in the air when a different swing takes over (stopping: the settle step brings home
            // the foot that was swinging): carry on from where the foot is, not from where it lifted off
            F.liftX = F.tx; F.liftZ = F.tz;
            F.landProbed = 0; F.rel = 0; F.off = null;
            F.push = { x: F.vx || 0, z: F.vz || 0 };   // (and goes on with the speed it has: it stood still in the air for a frame)
            F.liftP = S.prog;
          }
          F.src = src;
          if (S.prog < (F.liftP || 0)) F.liftP = S.prog;   // (a swing that restarts lets go from its new start)
          if (F.landProbed === 0 || (F.landProbed === 1 && S.prog > 0.5)) {
            let lx, lz;
            if (S.settle) { const hp = legs[side][0].position; lx = P.x + hp.x * cy; lz = P.z - hp.x * sy; }
            else {
              const left = ph ? (1 - S.prog) * (1 - ph.sf) / ph.f : 0;
              const ahead = ph ? a.speed * left + 0.98 * Math.sin(ph.A) : 0;
              const hp = legs[side][0].position;
              lx = P.x + hp.x * cy + sy * ahead; lz = P.z - hp.x * sy + cy * ahead;
            }
            const O = K[side === 'L' ? 'R' : 'L'];
            if (!F.go && flight && !S.settle) F.go = keloFlightFoot(flight, lx, lz, O.planted ? O.lx : null, O.lz);
            if (F.go) { F.landY = F.go.y; F.landPitch = 0; }
            else { F.landY = probe(lx, lz).y; F.landPitch = _ikProbe.pitch; }
            F.landProbed++;
          }
          // keep the animated lift above a floor that goes from where it left to where it lands
          const p = S.prog, up = F.landY > F.liftY;
          const k = up ? smoothstep(p / 0.6) : smoothstep((p - 0.35) / 0.65);
          const g = F.liftY + (F.landY - F.liftY) * k;
          const clear = Math.max(0, A.y - (floorY + KELO_IK.ankle));
          // the first bit of the swing lets go of the planted spot (from where the swing really began)
          const p0 = Math.min(0.95, F.liftP || 0);
          // (he takes the step's own path from there, and how far his foot was off it goes away over the swing. Held on its spot
          // while the step went on without it, the foot caught up at 10.9 cm a frame, six times his walk, BUG-268)
          const y = g + KELO_IK.ankle + clear;
          if (!F.off) F.off = { x: F.liftX - A.x, y: F.ty !== undefined && Math.abs(F.ty - y) < 0.6 ? F.ty - y : 0, z: F.liftZ - A.z };
          else {   // (it gathers speed over the first quarter: the step's own path may be in full swing by then)
            const h = 1 - smoothstep((p - p0) / ((1 - p0) * 0.25));
            F.off.x -= (A.x - F.ax) * h; F.off.z -= (A.z - F.az) * h;
          }
          F.ax = A.x; F.az = A.z;
          if (F.push) { const e = Math.exp(-30 * dt); F.push.x *= e; F.push.z *= e; F.off.x += F.push.x * dt; F.off.z += F.push.z * dt; }
          let rel = smoothstep((p - p0) / ((1 - p0) * 0.85));
          // (and over 4 frames at the least: as a turn on the spot ran into a walk, the step was half over in one frame)
          rel = F.rel = Math.min(rel, (F.rel || 0) + dt * 14);
          T.set(A.x + F.off.x * (1 - rel), y + F.off.y * (1 - rel), A.z + F.off.z * (1 - rel));
          if (!lockXZ) T.set(A.x, g + KELO_IK.ankle + clear, A.z);
          // (on stairs up first and then forward, down the other way round: over the nosings between the two treads)
          else if (F.go) {
            const q = clamp01((p - p0) / (1 - p0)), w = up ? smoothstep((q - 0.1) / 0.9) : smoothstep(q / 0.85), e = up ? smoothstep(q / 0.7) : smoothstep((q - 0.3) / 0.7);
            T.set(F.liftX + (F.go.x - F.liftX) * w, F.liftY + (F.go.y - F.liftY) * e + KELO_IK.ankle + 0.1 * Math.sin(Math.PI * q), F.liftZ + (F.go.z - F.liftZ) * w);
            // (a step that is half over as the flight begins: his foot goes there, it does not jump)
            if (F.ty !== undefined) { const ox = T.x - F.tx, oy = T.y - F.ty, oz = T.z - F.tz, d = Math.hypot(ox, oy, oz), far = 8 * Math.max(dt, 1 / 60); if (d > far && d < 1.5) T.set(F.tx + ox * far / d, F.ty + oy * far / d, F.tz + oz * far / d); }
          }
          F.pitch = F.pitch * (1 - k) + (F.landPitch || 0) * k;
          F.w = 0;
        }
        if (F.tx !== undefined && dt > 0) { F.vx = F.w ? 0 : (T.x - F.tx) / dt; F.vz = F.w ? 0 : (T.z - F.tz) / dt; }
        F.tx = T.x; F.ty = T.y; F.tz = T.z;
      }
      if (keloFootOn.fn || keloFootOn.w > 0) keloFootToPedal(dt, ph, yaw, floorY);
      // His hips come down for the lower planted foot (slopes, a step down), smoothly
      // (not while he climbs out of a cab, js/kelo-cab.js: the climb path is his root, and his feet are on its treads.
      // Dropped, his hips sank 18.6 cm under a balloon basket's rim as he sat astride it to get out)
      const dropT = onCabStep ? 0 : Math.max(0, Math.min(KELO_IK.maxDrop, dropNeed)) * K.legW;
      // (on stairs every step would bob him 5 cm in a frame: he goes over the flight at the height its steps ask for, smoothly)
      if (flight) { K.flightDrop = Math.max(Math.min(dropT, KELO_FLIGHT.drop), (K.flightDrop || 0) - 0.1 * dt); K.drop = dampTo(K.drop, K.flightDrop, 6, dt); K.dropV = 0; }
      else { K.flightDrop = K.drop; const sp = keloSpringTo(K.drop, K.dropV, dropT, dropT > K.drop ? 40 : 14, dt); K.drop = sp.x; K.dropV = sp.v; }
      P.y -= K.drop;

      // --- Solve each leg and turn each foot to the ground
      for (const side of ['L', 'R']) {
        const F = K[side], [hip, knee, foot] = legs[side];
        // blend from the animated ankle to the IK target
        const T = _ikT[side].lerp(_ikV.copy(_ikW[side]).setY(_ikW[side].y - K.drop), 1 - K.legW);
        const n = toLocal(T, _ikS);
        if (n.distanceTo(hip.position) > (KELO_THIGH + KELO_SHIN) * 0.9995) {
          K.stats.short++;
          // Out of reach (the end of a stance up a steep slope): the heel comes up rather than the
          // planted foot sliding over the ground
          const hp = hip.position, R = (KELO_THIGH + KELO_SHIN) * 0.999, horiz = Math.hypot(n.x - hp.x, n.z - hp.z);
          // (and as it lifts off it goes on from up there: it was drawn down to the floor for a frame, 9 cm, BUG-268)
          if (F.planted && horiz < R) { const y = Math.max(n.y, hp.y - Math.sqrt(R * R - horiz * horiz)); F.ty += y - n.y; n.y = y; }
        }
        // knee forward, turned with the leg's own twist
        _ikPole.set(Math.sin(hip.rotation.y), 0, Math.cos(hip.rotation.y));
        _ikQa.copy(hip.quaternion);
        const animFoot = _ikQf.copy(_ikFootQ[side]);   // the foot's turn in keloGroup's space, as animated
        const kneeX = keloIkSolve(hip.position, n, KELO_THIGH, KELO_SHIN, _ikPole, 1, _ikQt);
        hip.quaternion.copy(_ikQa).slerp(_ikQt, K.legW);
        knee.rotation.set(knee.rotation.x + (kneeX - knee.rotation.x) * K.legW, knee.rotation.y, knee.rotation.z);
        // the sole: as animated, tilted with the ground under it (planted fully, swinging partly)
        const tw = K.legW * (F.planted ? 1 : 0.5);
        _ikEu.set(-F.pitch * tw, 0, (F.roll || 0) * tw);
        _ikQs.setFromEuler(_ikEu);
        const want = _ikQs.multiply(animFoot);
        _ikQk.copy(hip.quaternion).multiply(knee.quaternion).invert();
        foot.quaternion.copy(_ikQk.multiply(want));
      }
      // (just out of a seat: his feet leave the pedals over a moment, not in one frame; and getting on or off, while
      // this leg IK fades: his feet go onto the climb from where they stand. Only once pedalW was up, which only rises in
      // keloApplyPedals, the climb waited 40 frames for this IK to fade out and both feet jumped 21-30 cm a frame live)
      if (K.pedalW >= 0.002 || ctx.riding || onCabStep) keloApplyPedals(dt, ctx, legs, toLocal);
      keloApplyReach(t, dt, ctx);
    }

// --- Feet on pedals while riding ------------------------------------------------------------------
const _ikPedM = new THREE.Matrix4();
function keloApplyPedals(dt, ctx, legs, toLocal) {
      const K = keloIK;
      // (tilted with a seat on a slope: the targets into his frame by his whole turn, not his heading alone; by the
      // heading alone the row-crop tractor's pedal feet were 3.9-5.7 cm off at 0.04-0.06 rad)
      if (Math.abs(keloGroup.rotation.x) + Math.abs(keloGroup.rotation.z) > 1e-5) {
        keloGroup.updateMatrix();
        const gm = keloGroup.parent && keloGroup.parent !== scene ? _ikPedM.multiplyMatrices(keloGroup.parent.matrixWorld, keloGroup.matrix) : _ikPedM.copy(keloGroup.matrix);
        gm.invert();
        toLocal = (w, out) => out.copy(w).applyMatrix4(_ikPedM);
      }
      const cab = ctx.riding && typeof cabRiding === 'function' ? cabRiding() : null;
      // a Blender cab with anchors: right foot on the throttle or brake, left on the heel rest (js/kelo-cab.js)
      // (and on its steps while he climbs in or out)
      const feet = (ctx.riding || (typeof keloCab !== 'undefined' && keloCab.out)) && typeof keloCabFeetTargets === 'function' ? keloCabFeetTargets() : null;
      // (never the code-made pedals in a cab that has its own: while he climbs in his feet are on the steps)
      const own = ctx.riding && typeof keloCabRiding === 'function' && keloCabRiding();
      const peds = !feet && !own && cab && cab.pedals && cab.pedals.length >= 2 ? cab.pedals : null;
      // (a cab climb's targets start where his feet are: taken at once; eased in, the feet lagged the climb by up to
      // 10 cm over its first half second)
      K.pedalW = feet && feet.climb ? 1 : dampTo(K.pedalW, peds || feet ? 1 : 0, peds || feet ? 8 : 10, dt);
      if (K.pedalW < 0.002) { K.pedalHas = false; return; }
      // world ankle targets and each sole's tilt; with neither (he has just got out) the last ones, fading
      // out (they used to be dropped in one frame: his legs jumped off the pedals)
      const T = K.pedalT || (K.pedalT = { L: new THREE.Vector3(), R: new THREE.Vector3(), tilt: { L: 0, R: 0 }, level: false, maxR: 0.96 });
      if (feet) {
        T.L.copy(feet.L); T.R.copy(feet.R); T.tilt.L = feet.tilt ? feet.tilt.L : 0; T.tilt.R = feet.tilt ? feet.tilt.R : 0; T.level = true; T.maxR = feet.maxR || 0.985;   // (standing on a step: his leg straight)
        K.pedalHas = true;
      } else if (peds) {
        peds[0].updateMatrixWorld(true);
        const p0x = toLocal(peds[0].localToWorld(_ikV.set(-0.04, 0.08, 0)), _ikS).x;
        peds[1].updateMatrixWorld(true);
        const p1x = toLocal(peds[1].localToWorld(_ikV.set(-0.04, 0.08, 0)), _ikS).x;
        const pair = p0x <= p1x ? { L: peds[0], R: peds[1] } : { L: peds[1], R: peds[0] };
        if (peds[2] && Math.abs(peds[2].rotation.z) > 0.04) {
          peds[2].updateMatrixWorld(true);
          const p2x = toLocal(peds[2].localToWorld(_ikV.set(-0.04, 0.08, 0)), _ikS).x;
          if (p2x < 0) pair.L = peds[2]; else pair.R = peds[2];
        }
        for (const side of ['L', 'R']) { pair[side].localToWorld(T[side].set(-0.04, 0.08, 0)); T.tilt[side] = -pair[side].rotation.z * 0.8; }
        T.level = false; T.maxR = 0.96; K.pedalHas = true;
      } else if (!K.pedalHas) return;
      const maxR = (KELO_THIGH + KELO_SHIN) * T.maxR;
      for (const side of ['L', 'R']) {
        const [hip, knee, foot] = legs[side];
        const n = toLocal(T[side], _ikS);
        const d = n.distanceTo(hip.position);
        if (d > maxR) n.sub(hip.position).multiplyScalar(maxR / d).add(hip.position);
        // (knee forward and up: up changes nothing for a leg that goes down to a pedal, both lie in its own plane,
        // but sitting with the legs out (a kayak), forward runs along the leg and the knee fell down or in)
        _ikPole.set(Math.sin(hip.rotation.y), 1, Math.cos(hip.rotation.y));
        _ikQa.copy(hip.quaternion);
        // (the foot's turn as it is now, in keloGroup's space: animated, or as the leg IK left it)
        const animFoot = _ikQf.copy(hip.quaternion).multiply(knee.quaternion).multiply(foot.quaternion);
        const kneeX = keloIkSolve(hip.position, n, KELO_THIGH, KELO_SHIN, _ikPole, 1, _ikQt);
        hip.quaternion.copy(_ikQa).slerp(_ikQt, K.pedalW);
        knee.rotation.set(knee.rotation.x + (kneeX - knee.rotation.x) * K.pedalW, knee.rotation.y, knee.rotation.z);
        // the sole: level on the cab floor and pedal, or tipped with the old pedals
        let want;
        if (T.level) want = _ikQs.setFromEuler(_ikEu.set(T.tilt[side], 0, 0)).slerp(animFoot, 1 - K.pedalW);   // (tilt: a bicycle's low pedal, js/kelo-cab.js keloCabPedalToes)
        else { _ikEu.set(T.tilt[side] * K.pedalW, 0, 0); want = _ikQs.setFromEuler(_ikEu).multiply(animFoot); }
        _ikQk.copy(hip.quaternion).multiply(knee.quaternion).invert();
        foot.quaternion.copy(_ikQk.multiply(want));
      }
    }

// --- Hands to a target ---------------------------------------------------------------------------
const _ikMh = new THREE.Matrix4(), _ikMg = new THREE.Matrix4(), _ikMgi = new THREE.Matrix4(), _ikOwnT = new THREE.Vector3();
// A hand's reach point eased toward a world target in his own frame (gm his matrix, gmi its inverse): kept in his
// frame from frame to frame (K.rideOwnPosL/R), taken from the world point the first frame
// A grip on a control (a wheel, an oar, a lever) goes where the control carries it: the reach point is kept in the
// control's own frame from frame to frame, so it moves with the control, and only the gap left to the target (a new
// target, a control changed) is eased. A carry faster than KELO_IK.carry, or a sudden start, is a jump, eased as before. (Judged from
// the grip's moves alone, a wheel spun back to the middle after a turn, fast and slowing, did not count as steady
// and the hands trailed its grips by up to 15 cm live, the row-crop tractor; eased alone, a rowing stroke's by 8-13.)
// Without a control the old way stays: a move slower than KELO_IK.carry and close to the frame before's is followed.
const _ikOwnPrev = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _ikOwnD = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _ikOwnDn = new THREE.Vector3(),
  _ikObjLoc = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _ikObjOf = { L: null, R: null }, _ikObjCarry = { L: 0, R: 0 }, _ikCarry = new THREE.Vector3();
function keloIkEaseOwn(K, side, target, gm, gmi, a, dt, obj) {
      const own = side === 'L' ? (K.rideOwnPosL || (K.rideOwnPosL = new THREE.Vector3())) : (K.rideOwnPosR || (K.rideOwnPosR = new THREE.Vector3()));
      const pos = side === 'L' ? K.reachPosL : K.reachPosR, flag = 'rideOwn' + side, prev = _ikOwnPrev[side];
      _ikOwnT.copy(target).applyMatrix4(gmi);
      const fresh = !K[flag];
      if (fresh) { own.copy(pos).applyMatrix4(gmi); K[flag] = true; prev.copy(_ikOwnT); _ikOwnD[side].set(0, 0, 0); }
      const dn = _ikOwnDn.copy(_ikOwnT).sub(prev), moved = dn.length(), cap = KELO_IK.carry * Math.max(dt || 0, 1 / 60);
      if (obj && obj.matrixWorld) {
        // (carried by the control since last frame, in his frame; a new control or a fresh reach starts from here)
        if (!fresh && _ikObjOf[side] === obj) {
          _ikCarry.copy(_ikObjLoc[side]).applyMatrix4(obj.matrixWorld).applyMatrix4(gmi);
          // (a control that was still and is suddenly somewhere else, a wheel set straight in one frame, is a jump:
          // it may speed up by about a centimetre a frame, or double)
          const c = _ikCarry.distanceTo(own);
          if (c <= cap && c <= 2 * _ikObjCarry[side] + 0.03) own.copy(_ikCarry);
          _ikObjCarry[side] = c;
        } else _ikObjCarry[side] = 0;
      } else {
        const steady = moved > 0 && moved <= cap && dn.distanceTo(_ikOwnD[side]) <= Math.max(0.004, 0.35 * moved);
        if (steady) own.add(dn);
      }
      _ikOwnD[side].copy(dn); prev.copy(_ikOwnT);
      own.lerp(_ikOwnT, a);
      pos.copy(own).applyMatrix4(gm);
      _ikObjOf[side] = obj || null;
      if (obj && obj.matrixWorld) _ikObjLoc[side].copy(pos).applyMatrix4(_ikMh.copy(obj.matrixWorld).invert());
    }
// How much a hand is on its target, rising or falling: gently at first (a critically damped spring, twice the rate for
// the same time overall). An ease that starts at full speed took half the way in one frame on a slow machine: his arm
// popped 13-27 cm as a walk started or stopped (BUG-86).
function keloIkWeight(K, side, want, rate, dt) {
      const w = 'reachW' + side, v = 'reachV' + side, s = keloSpringTo(K[w], K[v] || 0, want, 2 * rate, dt);
      const x = Math.max(0, Math.min(1, s.x));
      K[v] = x === s.x ? s.v : 0;
      K[w] = want === 0 && x < 0.002 ? 0 : x;
    }
// A world target eased toward, and followed while it moves steadily (a lid already swinging as he reaches for it, a
// part moving in his hands): eased alone, the hand trailed it by its speed / 14 s, 20 cm behind a lid (BUG-86). To a new target (from a thing he put
// down to a lid) it sets off gently and goes at most 3 m/s: straight at full speed was a 15 cm step in one frame.
const KELO_HAND_MAX = 3 * 1.6;
const _ikFol = { L: { p: new THREE.Vector3(), d: new THREE.Vector3(), v: new THREE.Vector3(), last: new THREE.Vector3(), on: false }, R: { p: new THREE.Vector3(), d: new THREE.Vector3(), v: new THREE.Vector3(), last: new THREE.Vector3(), on: false } }, _ikFolT = new THREE.Vector3();
function keloIkFollow(side, pos, target, rate, dt) {
      const F = _ikFol[side], dn = _ikOwnDn.copy(target).sub(F.p), moved = dn.length();
      if (F.on && moved > 0 && moved <= KELO_IK.carry * Math.max(dt || 0, 1 / 60) && dn.distanceTo(F.d) <= Math.max(0.004, 0.35 * moved)) pos.copy(F.last).add(dn);   // (from where it was: js/longtools.js carries it along with him already, and it is not to go twice)
      if (F.on) F.d.copy(dn); else { F.d.set(0, 0, 0); F.v.set(0, 0, 0); }
      F.p.copy(target); F.on = true;
      if (!(dt > 0)) { F.last.copy(pos); return; }
      // (a critically damped spring, twice the rate for the same time overall)
      const om = 2 * rate, e = Math.exp(-om * dt), off = dn.copy(pos).sub(target).clampLength(0, KELO_HAND_MAX * 2 / om);
      const goal = pos.sub(off), tmp = _ikFolT.copy(off).multiplyScalar(om).add(F.v).multiplyScalar(dt);
      F.v.addScaledVector(tmp, -om).multiplyScalar(e);
      pos.copy(goal).add(off.add(tmp).multiplyScalar(e));
      F.last.copy(pos);
    }
// Part of the way (W) from the pose's palm to the target T, the elbow's side with it: the palm goes there in a
// straight line. Turned instead (a slerp of the shoulder), an arm more than half a turn from its target swung round
// the other way from one frame to the next: 47 to 63 cm at the hand (BUG-162). T and pole are changed in place.
// The elbow turns about the line to his palm from the pose's side to the target's; which way round it goes is kept from
// frame to frame (keloIK.elbowTurn), or it went over the other side where the two lie opposite (30 cm).
const _ikPwElbow = new THREE.Vector3(), _ikPwPalm = new THREE.Vector3(), _ikPwAlong = new THREE.Vector3(), _ikPwD = new THREE.Vector3(), _ikPwC = new THREE.Vector3(), _ikPwQ = new THREE.Quaternion();
const _ikPoleOut = new THREE.Vector3(1, 0.1, -0.2);
function keloIkPartWay(sh, el, T, W, pole, s) {
      const f = KELO_FOREARM + KELO_PALM, a = el.rotation.x, turn = keloIK.elbowTurn;
      const E = _ikPwElbow.set(0, -KELO_UPPER_ARM, 0).applyQuaternion(sh.quaternion);
      const P = _ikPwPalm.set(0, -Math.cos(a) * f, -Math.sin(a) * f).applyQuaternion(sh.quaternion).add(E);
      T.sub(sh.position).multiplyScalar(W).addScaledVector(P, 1 - W);
      const along = _ikPwAlong.copy(P).normalize(), D = _ikPwD.copy(T).normalize();
      E.addScaledVector(along, -E.dot(along)).applyQuaternion(_ikPwQ.setFromUnitVectors(along, D));
      pole.addScaledVector(D, -pole.dot(D));
      if (E.lengthSq() > 1e-8 && pole.lengthSq() > 1e-8) {
        E.normalize(); pole.normalize();
        let th = Math.atan2(_ikPwC.crossVectors(E, pole).dot(D), E.dot(pole));
        if (Number.isFinite(turn[s])) th += 2 * Math.PI * Math.round((turn[s] - th) / (2 * Math.PI));
        turn[s] = th;
        pole.copy(E).applyAxisAngle(D, th * W);
      }
      T.add(sh.position);
    }
// To a thing he takes up or sets down where he stands: eased, at most about 3.5 m/s (from the old filter he let go of to
// the new one his hand went 31 cm in a frame)
function keloIkHandTo(pos, target, rate, dt) {
      const d = _ikOwnDn.copy(target).sub(pos).multiplyScalar(1 - Math.exp(-rate * dt)), most = KELO_HAND_MAX * 1.2 * dt;
      pos.add(d.clampLength(0, Math.max(most, 1e-6)));
    }
const KELO_TAKE_LEAN = 0.22;
// How far he may lean over what he takes (H: the taking or setting down): as far as there is room before his chest. Into the side of the box the 3D printer lies in he
// went 3 cm deeper than without it. Two rays, five times in a taking
const _ikLeanRay = new THREE.Raycaster(), _ikLeanAt = new THREE.Vector3(), _ikLeanDir = new THREE.Vector3();
function keloLeanRoom(H) {
      if (H.leanMost !== undefined && H.t - H.leanSeen < 0.12) return H.leanMost;
      H.leanSeen = H.t; H.leanMost = KELO_TAKE_LEAN; if (typeof scene === 'undefined' || !scene || !scene.children) return H.leanMost;
      const y = keloGroup.rotation.y; _ikLeanDir.set(Math.sin(y), 0, Math.cos(y));
      // (his chest: 0.3 u thick before its middle, 0.55 over his hips; his head: 0.5, and 1.1. A bicycle's handlebar was 11 cm in his face)
      for (const [o, up, thick, arm] of [[keloBody, 0.4, 0.3, 0.55], [keloHead, 0.42, 0.5, 1.1]]) {
        if (!o) continue; o.localToWorld(_ikLeanAt.set(0, up, 0)); _ikLeanRay.set(_ikLeanAt, _ikLeanDir); _ikLeanRay.near = 0; _ikLeanRay.far = thick + arm * 0.23;
        const hit = _ikLeanRay.intersectObjects(scene.children, true).find(h => { if (!h.object.isMesh || !keloIkShown(h.object)) return false; for (let p = h.object; p; p = p.parent) if (p === keloGroup || p === H.obj) return false; return true; });
        if (hit) H.leanMost = Math.max(0, Math.min(H.leanMost, Math.asin(Math.max(0, Math.min(1, (hit.distance - thick) / arm)))));
      }
      return H.leanMost;
    }
const _ikArmT = new THREE.Vector3(), _ikArmQ = new THREE.Quaternion(),
  _ikReachL = new THREE.Vector3(), _ikReachR = new THREE.Vector3();
function keloApplyReach(t, dt, ctx) {
      if (!ctx.riding && typeof wsDrivesNow === 'function' && wsDrivesNow()) ctx = { ...ctx, riding: true, inside: true };   // (at the wheel indoors, js/workshopbuilding.js wsDrivePose)
      const K = keloIK;
      // (riding: hands on the steering wheel or rowboat oar grips while drive/row plays, js/kelo-clips.js)
      const rideTg = ctx.riding && typeof keloClipRideReach === 'function' ? keloClipRideReach() : null;
      const worldTg = !ctx.riding && !ctx.resting && (!state.isWalking || keloReach.held || keloReach.walk) ? keloReachTargets() : null;
      // An action clip can lift his hands off the target for a while (checking a machine, waiting, mixing paint)
      // (never with a held tool, walking or standing: a clip still playing or fading out let the hands drift off it,
      // weight ~0.5 and the target trailing 67 cm live, walking with the lathe gouge)
      const share = worldTg && keloReach.held ? 1
        : typeof keloClipValue === 'function' ? Math.max(0, Math.min(1, keloClipValue('reach', 1))) : 1;
      // Picking something up or setting it down (js/kelo-handoff.js): his hands to its sides, timed by the clip
      const ho = !ctx.riding && typeof keloHandoffReach === 'function' ? keloHandoffReach() : null;
      // A two-handed tool: his left hand on its handle (js/kelo-clips.js keloToolReach)
      const tool = !ctx.riding && !ho && !worldTg && typeof keloToolReach === 'function' ? keloToolReach() : null;

      if (worldTg) keloGripsOf(keloReach.said);
      let rawL = null, rawR = null, wantWL = 0, wantWR = 0, mode = 'world', isBoth = false;
      if (ho && ho.w > 0.001 && ho.w >= (rideTg || worldTg ? share * K.reachW : 0)) {
        rawL = ho.l; rawR = ho.r; wantWL = rawL ? ho.w : 0; wantWR = rawR ? ho.w : 0; mode = 'handoff';
      } else if (rideTg) {
        rawL = rideTg.l; rawR = rideTg.r; wantWL = rawL ? share : 0; wantWR = rawR ? share : 0; mode = 'ride';
      } else if (worldTg) {
        isBoth = Boolean(worldTg.both);
        rawL = worldTg.both || worldTg.l || null;
        rawR = worldTg.both || worldTg.r || null;
        wantWL = rawL ? share : 0; wantWR = rawR ? share : 0; mode = 'world';
      } else if (tool && tool.w > 0.001) {
        rawL = tool.l; rawR = tool.r; wantWL = rawL ? tool.w : 0; wantWR = rawR ? tool.w : 0; mode = 'tool';
      }

      const riseRate = ctx.riding ? 10 : (mode === 'handoff' || mode === 'tool') ? 12 : keloReach.held ? 5.5 : 4.6;
      // (let go of: his hands come down at a person's pace, 2 m/s at most from as far as he reaches. At 6.5 the glove went 0.4 m in a tenth of a
      // second as he left the plasma table's stop button and walked off, BUG-247)
      const fallRate = ctx.riding ? 10 : keloReach.fn ? 6.5 : 4.4;
      if (mode === 'world' && !ctx.riding) {
        keloIkWeight(K, 'L', wantWL, wantWL > K.reachWL ? riseRate : fallRate, dt);
        keloIkWeight(K, 'R', wantWR, wantWR > K.reachWR ? riseRate : fallRate, dt);
      } else {
        K.reachWL = dampTo(K.reachWL, wantWL, wantWL > K.reachWL ? riseRate : fallRate, dt);
        K.reachWR = dampTo(K.reachWR, wantWR, wantWR > K.reachWR ? riseRate : fallRate, dt);
        K.reachVL = K.reachVR = 0;
      }
      K.reachW = Math.max(K.reachWL, K.reachWR);

      const posRate = ctx.riding ? 24 : 14;
      // (a target let go of is held where it was relative to him while its weight fades, so it turns and moves
      // with him: left in the world, a wheel grip he turned away from climbing out ended up behind him across his
      // body and the arm swung round the other way in one frame, 42 cm at the hand)
      keloGroup.updateMatrix();
      const gm = keloGroup.parent && keloGroup.parent !== scene ? _ikMg.multiplyMatrices(keloGroup.parent.matrixWorld, keloGroup.matrix) : keloGroup.matrix;
      // (a ride target is on the vehicle, which carries him: eased in his own frame, so only its moves on the vehicle
      // are smoothed; eased in the world it trailed behind by speed / posRate, 15-25 cm at a truck's speed)
      let folL = false, folR = false;
      // (climbing out of a cab his hand's way starts on the hand and is timed by the climb already, js/kelo-cab.js: held to
      // KELO_HAND_MAX beside a body going down steps it fell behind, then caught up 12.3 cm in a frame, the dozer)
      const timed = typeof keloCabGrabOut === 'function' && keloReach.fn === keloCabGrabOut;
      // (what he carries as he walks too: eased in the world his hands hung 25 to 45 cm behind a carton at a quick walk)
      const ride = mode === 'ride' || (mode === 'world' && keloReach.walk) || (mode === 'handoff' && state.isWalking), gmi = ride ? _ikMgi.copy(gm).invert() : null;
      if (rawL && Number.isFinite(rawL.x)) {
        _ikReachL.copy(rawL); K.holdL = false;
        if (!K.hasReachL) { K.reachPosL.copy(_ikReachL); K.hasReachL = true; }
        else if (ride) keloIkEaseOwn(K, 'L', _ikReachL, gm, gmi, rideTg && rideTg.sure === 'l' ? 1 : 1 - Math.exp(-posRate * dt), dt, rideTg && rideTg.ol);
        else if (mode === 'world' && keloReach.held && K.reachWL > 0.98) K.reachPosL.copy(_ikReachL);
        else if (mode === 'handoff' && !state.isWalking) keloIkHandTo(K.reachPosL, _ikReachL, posRate, dt);
        else if (mode !== 'world' || timed) K.reachPosL.lerp(_ikReachL, worldTg && worldTg.sure === 'l' ? 1 : 1 - Math.exp(-posRate * dt));   // (sure: on a door he turns, js/cabdoors.js; timed by their clips; js/longtools.js carries a long tool's grips with him)
        else { keloIkFollow('L', K.reachPosL, _ikReachL, posRate, dt); folL = true; }
        if (!ride) K.rideOwnL = false;
      } else if (K.hasReachL) {
        K.rideOwnL = false;
        if (!K.holdL) { K.holdL = true; K.holdPosL.copy(K.reachPosL).applyMatrix4(_ikMh.copy(gm).invert()); }
        K.reachPosL.copy(K.holdPosL).applyMatrix4(gm);
      }
      if (rawR && Number.isFinite(rawR.x)) {
        _ikReachR.copy(rawR); K.holdR = false;
        if (!K.hasReachR) { K.reachPosR.copy(_ikReachR); K.hasReachR = true; }
        else if (ride) keloIkEaseOwn(K, 'R', _ikReachR, gm, gmi, rideTg && rideTg.sure === 'r' ? 1 : 1 - Math.exp(-posRate * dt), dt, rideTg && rideTg.or);
        else if (mode === 'world' && keloReach.held && K.reachWR > 0.98) K.reachPosR.copy(_ikReachR);
        else if (mode === 'handoff' && !state.isWalking) keloIkHandTo(K.reachPosR, _ikReachR, posRate, dt);
        else if (mode !== 'world' || timed) K.reachPosR.lerp(_ikReachR, worldTg && worldTg.sure === 'r' ? 1 : 1 - Math.exp(-posRate * dt));   // (sure: on a door he turns, js/cabdoors.js; timed by their clips; js/longtools.js carries a long tool's grips with him)
        else { keloIkFollow('R', K.reachPosR, _ikReachR, posRate, dt); folR = true; }
        if (!ride) K.rideOwnR = false;
      } else if (K.hasReachR) {
        K.rideOwnR = false;
        if (!K.holdR) { K.holdR = true; K.holdPosR.copy(K.reachPosR).applyMatrix4(_ikMh.copy(gm).invert()); }
        K.reachPosR.copy(K.holdPosR).applyMatrix4(gm);
      }
      _ikFol.L.on = folL; _ikFol.R.on = folR;
      if (K.reachWL < 0.002) K.hasReachL = false;
      if (K.reachWR < 0.002) K.hasReachR = false;
      if (typeof skinSit === 'function') skinSit(dt);   // (a big head in a small cab, js/skins.js)
      if (K.reachWL < 0.002 && K.reachWR < 0.002) { K.rideLean = 0; K.elbowTurn[-1] = K.elbowTurn[1] = null; keloApplyHeadAndTorsoIK(t, dt, ctx); return; }

      // keloBody's world matrix, from keloGroup's (keloGroup hangs straight off the scene)
      keloGroup.updateMatrix(); keloBody.updateMatrix();
      _ikMb.multiplyMatrices(keloGroup.matrix, keloBody.matrix);
      if (keloGroup.parent && keloGroup.parent !== scene) { keloGroup.parent.updateMatrixWorld(); _ikMb.premultiply(keloGroup.parent.matrixWorld); }
      _ikMi.copy(_ikMb).invert();

      const maxArm = (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM) * 0.965;
      const minArm = Math.abs(KELO_UPPER_ARM - (KELO_FOREARM + KELO_PALM)) + 0.06;
      // Holding a wheel or grips a little beyond his arms (a real cab's grips, js/kelo-cab.js), or a held tool or
      // work a little beyond them (a push stick at the end of a rip): he leans in from the hips, eased, as a driver or
      // a woodworker does, instead of his hands stopping short of them
      // (on a bicycle as far down to its bar as a rider goes: from the saddle 0.3 left his palms up to 13 cm short)
      let leanWant = 0;
      // (taking a thing or setting it down as well, up to KELO_TAKE_LEAN: what he took stood 0.9 u from his shoulders, his arms are 0.7, and it came the rest of the way to him.
      // A long tool has its own way down and up, js/longtools.js)
      const has = mode === 'handoff' ? keloHand.up || keloHand.down : null, takes = Boolean(has) && !has.long && !has.flat && !has.lay && !state.isWalking && ho.w > 0.3 && !(typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pose && !indoorTrip.pose.leans);   // (a step with a pose of its own knows its room)
      if ((mode === 'ride' && !(rideTg && rideTg.upright)) || (mode === 'world' && keloReach.held) || takes) {   // (upright: going in by a cab's steps with the door in his hand, js/cabdoors.js: leaning for the wheel from there put his chest in it)
        const sh = keloLeftArm.position, shY = Math.max(0.3, sh.y);
        for (const [W, p, arm] of [[K.reachWL, K.hasReachL ? K.reachPosL : null, keloLeftArm], [K.reachWR, K.hasReachR ? K.reachPosR : null, keloRightArm]]) {
          if (W < 0.002 || !p) continue;
          const T = _ikArmT.copy(p).applyMatrix4(_ikMi), over = T.distanceTo(arm.position) - maxArm * 0.99;
          if (over > 0) leanWant = Math.max(leanWant, Math.min(takes ? keloLeanRoom(has) : mode === 'ride' && typeof _kcbFeet !== 'undefined' && _kcbFeet.tilt ? 0.6 : 0.3, Math.asin(Math.min(1, over / shY)) * 1.3 * W));
        }
      }
      if (leanWant && !ctx.riding && typeof skinSits === 'object' && skinSits.size < 0.95) leanWant = Math.max(0, leanWant - 0.08);   // (a big head already in the machine's way, js/skins.js: his hands rather a little short)
      // (at the side of a machine only as far as his head has room there: the pose leaned him that far already and he goes down on his knees for the rest, js/basements.js
      // reachPose. 0.3 more on top of that put his head 8 to 16 cm in the excavator's cab at every step, however far off he stood)
      if (leanWant && mode === 'world' && typeof oilHeadRoom === 'function') { const room = oilHeadRoom(Math.max(K.hasReachL ? K.reachPosL.y : -99, K.hasReachR ? K.reachPosR.y : -99) - keloGroup.position.y); if (room < Infinity) leanWant = Math.min(leanWant, Math.max(0, reachLeanMost(room) - keloBody.rotation.x)); }
      K.rideLean = dampTo(K.rideLean || 0, leanWant, 5, dt);
      if (K.rideLean > 1e-4) {
        keloBody.rotation.x += K.rideLean;
        if (typeof keloHead !== 'undefined' && keloHead) keloHead.rotation.x -= K.rideLean * 0.8;   // (eyes stay on the road)
        keloBody.updateMatrix();
        _ikMb.multiplyMatrices(keloGroup.matrix, keloBody.matrix);
        if (keloGroup.parent && keloGroup.parent !== scene) _ikMb.premultiply(keloGroup.parent.matrixWorld);
        _ikMi.copy(_ikMb).invert();
      }
      const arms = [
        [-1, keloLeftArm, keloLeftElbow, typeof keloLeftHand !== 'undefined' ? keloLeftHand : null, K.reachWL, K.hasReachL ? K.reachPosL : null],
        [1, keloRightArm, keloRightElbow, typeof keloRightHand !== 'undefined' ? keloRightHand : null, K.reachWR, K.hasReachR ? K.reachPosR : null]
      ];
      for (const [s, sh, el, hand, W, p] of arms) {
        if (W < 0.002 || !p) { K.elbowTurn[s] = null; continue; }
        const T = _ikArmT.copy(p).applyMatrix4(_ikMi);
        // both hands on one point: each takes its own side of it
        if (isBoth) T.x += s * 0.09;
        // keep reach targets from clipping inside his torso or hyperextending behind his shoulder
        // (pushed straight out from his middle to the oval round it, fading in over the top and bottom 4 cm: one
        // that moved from his front face to his side in one frame swung the arm half a metre)
        if (T.y > -0.34 && T.y < 0.16) {
          const ox = T.x / 0.17, oz = (T.z - 0.005) / 0.145, r = Math.hypot(ox, oz);
          if (r < 1) {
            const f = smoothstep(Math.min(T.y + 0.34, 0.16 - T.y) / 0.04);
            const k = r > 1e-4 ? 1 / r : 0;
            const px = r > 1e-4 ? T.x * k : s * 0.17, pz = r > 1e-4 ? 0.005 + (T.z - 0.005) * k : T.z;
            T.x += (px - T.x) * f; T.z += (pz - T.z) * f;
          }
        }
        // (a bar he holds climbing in or out may be behind it, the further the more his arm is out to the side)
        const back = typeof keloCabHoldsBar === 'function' && keloCabHoldsBar(sh === keloLeftArm ? 'l' : 'r') ? keloCabBarBack(T.x - sh.position.x) : 0.16;
        if (T.z < -back) T.z = -back;
        // clamp distance to natural arm reach so the elbow keeps a soft bend instead of locking straight
        const dx = T.x - sh.position.x, dy = T.y - sh.position.y, dz = T.z - sh.position.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > maxArm) {
          const sc = maxArm / dist;
          T.set(sh.position.x + dx * sc, sh.position.y + dy * sc, sh.position.z + dz * sc);
        } else if (dist < minArm && dist > 1e-5) {
          const sc = minArm / dist;
          T.set(sh.position.x + dx * sc, sh.position.y + dy * sc, sh.position.z + dz * sc);
        }
        // elbow out to the side and back
        _ikPole.set(s * 0.55, -0.35, -1);
        // (what he works at straight before that, ahead and inward at his shoulder's height: back is no side at all there, and his elbow and fist swung right
        // over in the middle of a saw stroke. His elbow hangs down then)
        if (mode === 'world') { const k = (-(T.x - sh.position.x) * _ikPole.x - (T.y - sh.position.y) * _ikPole.y - (T.z - sh.position.z) * _ikPole.z) / (1.195 * Math.max(0.01, T.distanceTo(sh.position))); if (k > 0.86) _ikPole.y -= 1.1 * smoothstep(Math.min(1, (k - 0.86) / 0.1)); }
        if (s > 0 && mode === 'handoff' && typeof keloLong !== 'undefined' && keloLong.arm > 0) _ikPole.lerp(_ikPoleOut, keloLong.arm);   // (round the board under it, js/longtools.js)
        if (!ctx.riding && W < 0.999) {
          keloIkPartWay(sh, el, T, W, _ikPole, s);
          const elX = keloIkSolve(sh.position, T, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _ikPole, -1, sh.quaternion);
          el.rotation.set(elX, el.rotation.y * (1 - W), el.rotation.z * (1 - W));
        } else {
          K.elbowTurn[s] = null;
          _ikArmQ.copy(sh.quaternion);
          const elX = keloIkSolve(sh.position, T, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _ikPole, -1, _ikQt);
          sh.quaternion.copy(_ikArmQ).slerp(_ikQt, W);
          el.rotation.set(el.rotation.x + (Math.min(-0.08, elX) - el.rotation.x) * W, el.rotation.y * (1 - W), el.rotation.z * (1 - W));
        }
        let gk = mode === 'world' && worldTg ? (s < 0 ? keloGripNow.l : keloGripNow.r) : mode === 'handoff' && typeof keloHandoffFist === 'function' ? keloHandoffFist() : ctx.inside && mode === 'ride' ? 0.85 : null, ga = gk !== null && mode === 'world' ? (s < 0 ? keloGripNow.al : keloGripNow.ar) : null, gw = W;
        const gn = mode === 'world' && worldTg && !isBoth ? (s < 0 ? keloGripNow.nl : keloGripNow.nr) : null; if (gn) { if (gk === null) gk = 0.08; ga = gn; }
        const rail = s > 0 && mode === 'handoff' && typeof keloLongFist === 'function' ? keloLongFist() : null; if (rail) { gk = 0.88; ga = rail; }   // (a ladder at his side, js/longtools.js)
        // (the forklift's lever and rim, js/cabcontrols.js cabAlongLever; a crate's bars, js/kelo-handoff.js keloHandoffBar)
        const run = mode === 'ride' ? (s < 0 ? rideTg.al : rideTg.ar) : mode === 'handoff' && !rail && typeof keloHandoffBar === 'function' ? keloHandoffBar() : null; if (run) { gk = mode === 'ride' ? 0.8 : 0.72; ga = run; } if (hand) hand.userData.thumbOver = run && mode === 'handoff' ? W : 0;
        // (no grip from the step: what his hand is at says it, js/kelo-grip.js)
        const own = gk === null && mode === 'world' && worldTg && !isBoth && typeof keloGrabFor === 'function' ? keloGrabFor(s < 0 ? 'L' : 'R', keloReach.fn, p, dt, W) : null;
        if (hand) hand.userData.palmShift = own && own.shift && own.w > 0.02 ? _igSh[s < 0 ? 0 : 1].copy(own.shift).multiplyScalar(own.w) : null;
        if (own) { gk = own.g; ga = own.axis; gw = W * own.w; if (own.shift) T.add(_igS.copy(own.shift).multiplyScalar(own.w).applyQuaternion(_igB.setFromRotationMatrix(_ikMb).invert())); }
        if (hand && gk !== null) hand.userData.grip = hand.userData.grip + (gk - hand.userData.grip) * gw;
        // subtle wrist alignment toward what his hands are doing
        if (hand && ga && gw > 0.02) { keloFistRound(sh, el, hand, T, ga, gw, Boolean(gn)); setKeloGrip(hand, hand.userData.grip); }
        else if (hand) {
          if (gk !== null) setKeloGrip(hand, hand.userData.grip);
          if (isBoth || mode === 'handoff') {
            hand.rotation.x += (0.08 - hand.rotation.x) * 0.45 * W;
            hand.rotation.y += (-s * 0.18 - hand.rotation.y) * 0.45 * W;
          } else if (mode === 'ride') {
            hand.rotation.x += (-0.12 - hand.rotation.x) * 0.4 * W;
            hand.rotation.z += (s * 0.08 - hand.rotation.z) * 0.35 * W;
          } else if (mode === 'world') {
            hand.rotation.x += (-0.18 - hand.rotation.x) * 0.35 * W;
          }
        }
      }
      keloApplyHeadAndTorsoIK(t, dt, ctx);
    }

function keloApplyHeadAndTorsoIK(t, dt, ctx) {
      if (!keloGroup || !keloBody) return;
      const K = keloIK, a = keloAnim;
      // 1. Turn banking & speed forward lean
      const yaw = keloGroup.rotation.y;
      let dYaw = yaw - (K.lastYaw || yaw);
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      K.lastYaw = yaw;
      const yawRate = dt > 0.001 ? Math.max(-4, Math.min(4, dYaw / dt)) : 0;
      const spd = ctx.walking ? Math.min(1, (a.speed || 0) / 4.5) : 0;
      const wantBank = ctx.walking && !ctx.riding && !ctx.resting ? -yawRate * 0.025 : 0;
      const wantLean = ctx.walking && !ctx.riding && !ctx.resting ? spd * 0.055 : 0;
      K.bank = dampTo(K.bank || 0, Math.max(-0.09, Math.min(0.09, wantBank)), 7, dt);
      K.lean = dampTo(K.lean || 0, wantLean, 6, dt);
      keloBody.rotation.z += K.bank;
      keloBody.rotation.x += K.lean;

      // 2. Head look-at tracking toward walk target or nearby camera/visitor
      // (breathing is already applied in finishKeloPose in js/animations.js)
      if (typeof keloHead !== 'undefined' && keloHead && !ctx.resting && !ctx.riding && state.microPose !== 'collapsed') {
        let lookPt = null;
        if (ctx.walking && state.targetPos && Math.hypot(state.targetPos.x - keloGroup.position.x, state.targetPos.z - keloGroup.position.z) > 1.2) {
          lookPt = { x: state.targetPos.x, y: keloGroup.position.y + KELO_GAZE_Y, z: state.targetPos.z };
        } else if (!ctx.walking && !(typeof vehClimb !== 'undefined' && vehClimb) && typeof camera !== 'undefined' && camera) {   // (climbing out of a cab he minds his head, not the lens)
          const camD = Math.hypot(camera.position.x - keloGroup.position.x, camera.position.z - keloGroup.position.z);
          if (camD > 1.5 && camD < 12) lookPt = camera.position;
        }
        let wantY = 0, wantX = 0;
        if (lookPt) {
          const dx = lookPt.x - keloGroup.position.x, dz = lookPt.z - keloGroup.position.z;
          let relY = Math.atan2(dx, dz) - yaw;
          while (relY > Math.PI) relY -= Math.PI * 2;
          while (relY < -Math.PI) relY += Math.PI * 2;
          if (Math.abs(relY) < 1.35) {
            wantY = Math.max(-0.48, Math.min(0.48, relY * 0.65));
            const dy = (lookPt.y || (keloGroup.position.y + KELO_GAZE_Y)) - (keloGroup.position.y + KELO_GAZE_Y);
            wantX = Math.max(-0.22, Math.min(0.22, -Math.atan2(dy, Math.hypot(dx, dz) || 1) * 0.6));
          }
        }
        // (on the ground, pushing the cab's door shut: he looks past it, or his hat goes into it. By chance the lens drew his eyes there, until it stood further off)
        const door = typeof keloDoorLook === 'function' ? keloDoorLook() : null; if (door) { wantY = door.y; wantX = door.x; }
        K.headLookY = dampTo(K.headLookY || 0, wantY, 5, dt);
        K.headLookX = dampTo(K.headLookX || 0, wantX, 5, dt);
        keloHead.rotation.y += K.headLookY;
        keloHead.rotation.x += K.headLookX;
        if (typeof keloLongLookPast === 'function') keloHead.rotation.y += keloLongLookPast(dt);
      }
    }
