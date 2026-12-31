// Kelo-1 — js/farmpick.js. Loaded after js/farmbarnwork.js.
// Picking the orchard by hand, as it is done: the tripod ladder set down before a tree and its third leg let out into the row, the picking bag off its step
// and on before his chest, the low fruit off the next tree from the ground, then three steps up for the high fruit, one after the other into the bag, which
// fills; down, the ladder shut and on to the next row. He stood there with a folded ladder in his hands and no apple went anywhere (Hands and mind #4).
// All sizes in metres (times FARM_U in the game's units); the ladder's own shape: tools/blender/items/models/orchard-ladder.py.
const FARM_PICK = { lean: 0.24, step: 0.305, long: 2.44, foot: 0.70, hinge: 2.39, half: y => 0.33 - 0.23 * y / 2.44, one: 1500, low: 4, high: 6, out: 0.29, off: 0.42, near: 0.18, bagK: 0.74,
  bag: [0, 0.58, 0.20] };   // (one: ms a fruit; off, near: how far from its foot he stands as he swings it up, and as it leans to the tree; bag: where its back's top edge hangs, on his trunk, game units)
const farmPick = { on: false, p: 0, feet: 0, yaw: 0, at: { x: 0, y: 0, z: 0, rotY: 0 }, L: null, up: 4, bag: null, load: null, gone: new Map(), busy: false, fill: 0, hand: null, loose: [], parked: null };
const farmPickAt = { L: null, R: null };
function farmPickStand() { return farmPick.on ? farmPick.at : null; }
// A point of the ladder (its own metres: across, up along it, out toward him) in the world, as it stands
function farmPickOn(x, y, z, out) {
      const S = farmPick.L, c = Math.cos(FARM_PICK.lean), s = Math.sin(FARM_PICK.lean), v = z * c - y * s, h = y * c + z * s, U = FARM_U;
      return out.set(S.x + (S.nz * x + S.nx * v) * U, S.y + h * U, S.z + (-S.nx * x + S.nz * v) * U);
    }
// Where his weight is at a step: 0 the ground before it
function farmPickLevel(l, out) {
      const P = FARM_PICK, S = farmPick.L, up = (n, o) => farmPickOn(0, n * P.step + 0.004, 0.02, o);
      if (l >= 1) return up(l, out);
      const a = farmPickT.g.set(S.x + S.nx * 0.16 * FARM_U, S.floor, S.z + S.nz * 0.16 * FARM_U);
      return l <= 0 ? out.copy(a) : up(1, out).lerp(a, 1 - l);
    }
const farmPickT = { g: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), l: new THREE.Vector3(), r: new THREE.Vector3(), q: new THREE.Quaternion() };
function farmPickClimbPose() {
      const K = farmPick, S = K.L, N = K.up, F = farmPickAt, V = farmPickT.v; if (!F.L) { F.L = new THREE.Vector3(); F.R = new THREE.Vector3(); }
      const p = Math.max(0, Math.min(N + 1, K.p)), n = Math.min(N, Math.floor(p)), e = farmLifeSmooth(p - n), out = FARM_PICK.out * FARM_U;
      farmPickLevel(Math.max(0, n - 1 + e), V); K.at.x = V.x + S.nx * out; K.at.y = V.y; K.at.z = V.z + S.nz * out; K.at.rotY = Math.atan2(-S.nx, -S.nz);
      const mover = n % 2 ? F.R : F.L, other = n % 2 ? F.L : F.R, was = Math.max(0, n - 1), to = Math.min(N, n + 1);
      farmPickLevel(n, other); farmPickLevel(was, mover);
      if (was !== to) { mover.lerp(farmPickLevel(to, V), e); const k = Math.sin(Math.PI * e); mover.x += S.nx * 0.16 * k; mover.z += S.nz * 0.16 * k; mover.y += 0.08 * k; }
      for (const [f, k] of [[F.L, -1], [F.R, 1]]) { f.x += S.nx * 0.06 - S.nz * 0.13 * k; f.z += S.nz * 0.06 + S.nx * 0.13 * k; f.y += KELO_IK.ankle; }
    }
// His hands on the rails as he climbs, one over the other
function farmPickRails() {
      const P = FARM_PICK, p = farmPick.p, side = (k, off, o) => { const m = Math.floor((p + off) / 2), e = farmEase(((p + off) / 2 - m) * 2.4 - 0.2), y = Math.min(2.2, (2 * (m + e) - off + 4.0) * P.step); return farmPickOn(k * (P.half(y) + 0.015), y, 0.03, o); };
      return { l: side(-1, 0, farmPickT.l), r: side(1, 1, farmPickT.r), own: true };
    }
// Up or down to where his weight is on step `to` (0: the ground)
async function farmPickClimb(to) {
      const K = farmPick, p0 = K.on ? K.p : 0, p1 = to ? to + 1 : 0, c = keloClock(), ms = Math.abs(p1 - p0) * 620; let done = 0, was = 0, waited = 0; if (!ms) return;
      K.p = p0; farmPickClimbPose(); if (!K.on) { K.on = true; K.feet = 0; } setKeloReach(farmPickRails, ms + 30000, { held: true }); keloReach.walk = true;
      await farmUntil(() => { const t = c(), dt = t - was; was = t; if (keloIK.reachW < 0.985 && waited < 1500) waited += dt; else done += dt; const k = Math.min(1, done / ms); K.p = p0 + (p1 - p0) * k; return k >= 1; }, ms + 8000);
      if (!to) { state.botPos = { x: K.at.x, z: K.at.z }; state.targetPos = { ...state.botPos }; state.botRotY = K.at.rotY; K.on = false; K.feet = 0; }
      clearKeloReach(farmPickRails); keloReach.walk = false;
    }
// The parts of what he carries: null while its file is not there (then it is done as it was)
function farmPickParts(o) { const n = k => o && o.getObjectByName(k), ladder = n('ladder'), leg = n('leg'), bag = n('bag'), load = n('load'); return ladder && leg && (bag && load || farmPick.bag) ? { o, ladder, leg, bag, load } : null; }
// The whole ladder so that its foot stands at p, turned by q
function farmPickPlace(G, p, q) { const o = G.o; o.quaternion.copy(q).multiply(farmPickT.q.copy(G.rq).invert()); o.position.copy(G.rp).multiply(o.scale).applyQuaternion(o.quaternion).negate().add(p); o.updateMatrixWorld(true); }
function farmPickRel(G) { const M = new THREE.Matrix4(), s = new THREE.Vector3(); G.o.updateMatrixWorld(true); M.copy(G.o.matrixWorld).invert().multiply(G.ladder.matrixWorld); G.rp = new THREE.Vector3(); G.rq = new THREE.Quaternion(); M.decompose(G.rp, G.rq, s); }
const farmPickFoot = (G, p, q) => { G.ladder.getWorldPosition(p); G.ladder.getWorldQuaternion(q); };
// His fists on its rails, wherever it is: the one he carries it by (G.side: that rail's side of the ladder) all the way, the other as it stands before him.
// G.at: so high up along it (m)
function farmPickHold(G) {
      const at = (x, o) => G.ladder.localToWorld(o.set(x * (FARM_PICK.half(G.at) - 0.013), G.at, 0).divideScalar(G.k)), up = new THREE.Vector3(), out = { l: null, r: null, own: true, gl: 0.88, gr: 0.88, al: up, ar: up };
      return () => { G.o.updateMatrixWorld(true); up.set(0, 1, 0).transformDirection(G.ladder.matrixWorld); out.r = at(G.side, farmPickT.r); out.l = G.both ? at(-G.side, farmPickT.l) : null; return out; };
    }
// Between its place at his side (p, q: its foot) and upright before him, its foot at u, facing him: tipped up beside him about the fist that carries it, then its
// other rail round out ahead of him. Straight from one to the other its top went through his head
async function farmPickSwing(G, ps, qs, u, yaw, ms, stand) {
      const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), up = V().set(0, 1, 0), qu = Q().setFromAxisAngle(up, yaw), qm = Q().setFromUnitVectors(V().copy(up).applyQuaternion(qs), up).multiply(qs), g0 = V().set(G.side * (FARM_PICK.half(1.12) - 0.013), 1.12, 0).multiplyScalar(FARM_U);
      const grip = (P, q) => g0.clone().applyQuaternion(q).add(P), bs = grip(ps, qs), bu = grip(u, qu), bm = bs.clone().lerp(bu, 0.25).setY(bu.y), p = V(), q = Q(), g = V(), b = V(), c = keloClock(); let k = 0;
      while (k < 1) {
        k = Math.min(1, c() / ms); const t = stand ? k : 1 - k, e = farmLifeSmooth(t / 0.62), f = farmLifeSmooth((t - 0.5) / 0.5);
        q.slerpQuaternions(qs, qm, e).slerp(qu, f); b.lerpVectors(bs, bm, e).lerp(bu, f); p.copy(b).sub(g.copy(g0).applyQuaternion(q)); if (k < 1) p.y = Math.max(p.y, u.y + 0.04 * (1 - f)); G.both = f > 0.6; farmPickPlace(G, p, q); if (k < 1) await keloNextFrame();
      }
    }
// Upright and leaned to the tree or back, its third leg out or in, and he a step nearer or back with it: his arms are 46 cm long
async function farmPickLean(G, S, leg, on) {
      const u = new THREE.Vector3(S.x, S.y, S.z), yaw = Math.atan2(S.nx, S.nz), q = new THREE.Quaternion(), E = new THREE.Euler(0, yaw, 0, 'YXZ'), c = keloClock(), at = G.spot(on ? FARM_PICK.near : FARM_PICK.off), off = Math.max(-0.2, Math.min(0.2, (state.botPos.x - S.x) * S.nz - (state.botPos.z - S.z) * S.nx)), step = farmPickStep({ ...at, x: at.x + off * S.nz, z: at.z - off * S.nx }); let k = 0;   // (straight in and out: to its middle he turned on the way)
      G.both = true; keloReach.walk = true;
      while (k < 1) { k = Math.min(1, c() / 650); const t = farmLifeSmooth(on ? k : 1 - k); E.x = -FARM_PICK.lean * t; G.at = 1.12 - 0.12 * t; farmPickPlace(G, u, q.setFromEuler(E)); G.leg.rotation.x = leg * t; if (k < 1) await keloNextFrame(); }
      await step; keloReach.walk = false;
    }
// Out of his hands and up before the tree S.t: S is where its foot comes to stand
async function farmPickSetUp(G, S) {
      const o = G.o, hold = farmPickHold(G), a = FARM_PICK.lean, p = new THREE.Vector3(), q = new THREE.Quaternion(); keloGroup.updateMatrixWorld(true); const y = x => G.ladder.localToWorld(farmPickT.v.set(x, 1.12, 0).divideScalar(G.k)).y; G.side = y(0.2) > y(-0.2) ? 1 : -1; G.both = false; G.at = 1.12; G.held = { p: o.position.clone(), q: o.quaternion.clone(), u: { ...o.userData } };
      setKeloReach(hold, 60000, { held: true }); carriedObject = null; carriedUntil = 0; scene.attach(o); o.userData.solidPass = 'he works round his own ladder'; o.userData.hoStand = { x: state.botPos.x, z: state.botPos.z }; o.userData.hoYaw = keloGroup.rotation.y; farmPickRel(G); farmPickFoot(G, p, q);
      G.legOut = a + Math.acos(Math.min(1, (FARM_PICK.hinge * Math.cos(a) + (S.y - S.legY) / FARM_U) / FARM_PICK.hinge));
      await farmPickSwing(G, p, q, new THREE.Vector3(S.x, S.y, S.z), Math.atan2(S.nx, S.nz), 1250, true); await farmPickLean(G, S, G.legOut, true); clearKeloReach(hold);
    }
async function farmPickTakeUp(G, S) {
      const o = G.o, H = G.held, hold = farmPickHold(G); G.both = true; G.at = 1.0; setKeloReach(hold, 60000, { held: true }); await farmPause(200); await farmPickLean(G, S, G.legOut, false);
      // (back to where he carries it, worked out from where he stands now)
      const M = new THREE.Matrix4().compose(H.p, H.q, o.scale), foot = new THREE.Matrix4().compose(G.rp, G.rq, new THREE.Vector3(1, 1, 1)), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); keloGroup.updateMatrixWorld(true);
      new THREE.Matrix4().multiplyMatrices(keloGroup.matrixWorld, M).multiply(foot).decompose(p, q, s); await farmPickSwing(G, p, q, new THREE.Vector3(S.x, S.y, S.z), Math.atan2(S.nx, S.nz), 1100, false);
      keloGroup.attach(o); Object.assign(o.userData, H.u); carriedObject = o; carriedUntil = 0; if (typeof keloLong !== 'undefined') Object.assign(keloLong, { lie: null, fresh: false }); clearKeloReach(hold); await farmPause(100);
    }
// The bag off the ladder's step, opened, and on: straight from where it hung to before his chest, both hands on its rim
async function farmPickBagOn(G) {
      const b = G.bag, K = farmPick, c = keloClock(), ms = 1700, W = new THREE.Vector3(), rim = () => { b.updateWorldMatrix(true, false); const at = (x, o) => b.localToWorld(o.set(x / G.k, -0.02 / G.k, 0.10 / G.k)); return { l: at(-0.17, farmPickT.l), r: at(0.17, farmPickT.r) }; };
      b.getWorldScale(W); G.load.visible = false; setKeloReach(rim, 60000, { held: true }); await farmPause(500);
      keloBody.attach(b); const p0 = b.position.clone(), q0 = b.quaternion.clone(), s0 = b.scale.clone(), s1 = new THREE.Vector3().setScalar(FARM_PICK.bagK * FARM_U / (keloGroup.scale.x || 1)), p1 = new THREE.Vector3(...FARM_PICK.bag), q1 = new THREE.Quaternion(); let k = 0;
      while (k < 1) { k = Math.min(1, c() / ms); const e = farmLifeSmooth(k); b.position.lerpVectors(p0, p1, e); b.position.z += 0.12 * Math.sin(Math.PI * e); b.quaternion.slerpQuaternions(q0, q1, e); b.scale.lerpVectors(s0, s1, e); if (k < 1) await keloNextFrame(); }
      clearKeloReach(rim); K.bag = b; K.load = G.load; K.loadY = G.load.position.y; farmPickFill(0);
    }
// How full it is, 0 to 1: the apples in it lie that high
function farmPickFill(f) { const K = farmPick; K.fill = f; if (!K.load) return; K.load.visible = f > 0.01; K.load.position.y = K.loadY + 0.20 * Math.min(1, f); K.load.scale.setScalar(0.86 + 0.14 * Math.min(1, f)); }
// He takes it off and it goes, flat again, into the pack on his back
async function farmPickBagOff() {
      const K = farmPick, b = K.bag; if (!b) return; const c = keloClock(), s0 = b.scale.clone(), rim = () => { b.updateWorldMatrix(true, false); return { l: b.localToWorld(farmPickT.l.set(-0.17, -0.02, 0.10)), r: b.localToWorld(farmPickT.r.set(0.17, -0.02, 0.10)) }; };
      setKeloReach(rim, 8000, { held: true }); await farmPause(400); const t0 = c(); let k = 0; while (k < 1) { k = Math.min(1, (c() - t0) / 900); const e = farmLifeSmooth(k); b.scale.set(s0.x * (1 - 0.3 * e), s0.y * (1 - 0.75 * e), s0.z * (1 - 0.85 * e)); farmPickFill(K.fill * (1 - e)); if (k < 1) await keloNextFrame(); }
      clearKeloReach(rim); K.bag = K.load = null; scene.attach(b); keloHandoffStow(b); await farmPause(350);
    }
// --- The fruit ------------------------------------------------------------------------------------------------------------
// One tree's fruit as pieces of its own, each where it hangs, so that the ones he takes are gone and the others stay
function farmPickTree(t) {
      const im = farm2V.orchard && farm2V.orchard.getObjectByName('farm2Fruit'); if (!im || !im.count) return null;
      const m = new THREE.Matrix4(), p = new THREE.Vector3(); let n = -1; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); p.setFromMatrixPosition(m); if (Math.hypot(p.x - t.x, p.z - t.z) < 0.05) { n = i; break; } } if (n < 0) return null; im.getMatrixAt(n, m);
      const col = new THREE.Color(); if (im.instanceColor) im.getColorAt(n, col); const G = im.geometry.index ? im.geometry.toNonIndexed() : im.geometry, P = G.attributes.position, parts = farmPickSplit(P), g = new THREE.Group(); g.name = 'farmPick:fruit'; g.userData.pickOf = { x: p.x, z: p.z };   // (its tree: they fade with it, js/followcam.js fcamRowLoose)
      for (const [a, len] of parts) {
        const q = new THREE.BufferGeometry(); for (const k in G.attributes) { const A = G.attributes[k]; q.setAttribute(k, new THREE.BufferAttribute(A.array.slice(a * A.itemSize, (a + len) * A.itemSize), A.itemSize)); }
        q.applyMatrix4(m); q.computeBoundingBox(); const mid = q.boundingBox.getCenter(new THREE.Vector3()); q.translate(-mid.x, -mid.y, -mid.z);
        const f = farm2Instanced(q, 1, 'farmPick:one', farm2TintMat()); f.setMatrixAt(0, new THREE.Matrix4()); f.setColorAt(0, col); f.count = 1; f.frustumCulled = false; f.position.copy(mid); f.userData.solidPass = 'a fruit he picks'; g.add(f);
      }
      scene.add(g); im.setMatrixAt(n, new THREE.Matrix4().makeScale(0, 0, 0)); im.instanceMatrix.needsUpdate = true; farmPick.loose.push(g); return g;
    }
// Where each fruit of a tree hangs (the middle of each run), without taking it apart
function farmPickHangs(t) {
      const im = farm2V.orchard && farm2V.orchard.getObjectByName('farm2Fruit'); if (!im || !im.count) return []; const g = im.geometry;
      if (!g.userData.pickMids) { const G = g.index ? g.toNonIndexed() : g, P = G.attributes.position; g.userData.pickMids = farmPickSplit(P).map(([a, n]) => { const c = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = a; i < a + n; i++) c.add(v.fromBufferAttribute(P, i)); return c.divideScalar(n); }); }
      const m = farmPickM; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); if (m.elements[0] || m.elements[2]) if (Math.hypot(m.elements[12] - t.x, m.elements[14] - t.z) < 0.05) return g.userData.pickMids.map(c => c.clone().applyMatrix4(m)); } return [];
    }
// How many of these he gets at from (x, y, z) facing (fx, fz)
const farmPickArm = () => (KELO_UPPER_ARM + KELO_FOREARM) * 0.97;
function farmPickCount(L, x, y, z, fx, fz) { const A = farmPickArm() * 0.92; let n = 0; for (const f of L) for (const s of [-1, 1]) { const sx = x + fz * KELO_SHOULDER.x * s + fx * 0.05, sz = z - fx * KELO_SHOULDER.x * s + fz * 0.05, d = Math.hypot(f.x - sx, f.y - y - KELO_SHOULDER.y, f.z - sz); if (d < A && (f.x - x) * fx + (f.z - z) * fz > 0.25) { n++; break; } } return n; }
// The best place on the ground before a tree for what still hangs there (null: nothing in reach). Always out in the alley: between two young trees he shut himself in
function farmPickGround(t, L, nz) {
      let best = null; for (let a = -70; a <= 70; a += 10) for (const d of [1.0, 1.15, 1.3, 1.45]) { const w = a * Math.PI / 180, ox = Math.sin(w), oz = Math.cos(w) * nz; if (Math.cos(w) * d < 0.98) continue; const x = t.x + ox * d, z = t.z + oz * d, n = farmPickCount(L, x, keloFloorAt(x, z), z, -ox, -oz) - Math.abs(a) * 0.002 + d * 0.05; if (n > 0.9 && (!best || n > best.n)) best = { n, x, z, face: Math.atan2(-ox, -oz) }; }
      return best;
    }
// The tree and the place of the ladder before it from which he gets at the most, step by step: { t, dx, steps, n }
function farmPickHigh(list, nz) {
      const P = FARM_PICK; let best = null; for (const t of list) { const L = farmPickHangs(t); for (const dx of [-0.36, -0.24, -0.12, 0.12, 0.24, 0.36]) { let left = L, n = 0; const steps = [], x = t.x + dx * FARM_U, z0 = t.z + nz * P.foot * FARM_U, y0 = keloFloorAt(x, z0);
        for (const up of [1, 2, 3, 4]) { const y = y0 + up * P.step * Math.cos(P.lean) * FARM_U, z = z0 + nz * (P.out - up * P.step * Math.sin(P.lean)) * FARM_U, rest = left.filter(f => !farmPickCount([f], x, y, z, 0, -nz)); if (rest.length < left.length) { steps.push(up); n += left.length - rest.length; left = rest; } }
        if (steps.length && steps[steps.length - 1] > 1 && (!best || n > best.n)) best = { t, dx, steps, n }; } }
      return best;
    }
// (the tree's fruit is one mesh: each fruit in it is a run of triangles as long as the next)
function farmPickSplit(P) {
      const N = P.count, at = i => [P.getX(i), P.getY(i), P.getZ(i)], out = []; let a = 0;
      const box = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], grow = v => { for (let j = 0; j < 3; j++) { box[j] = Math.min(box[j], v[j]); box[j + 3] = Math.max(box[j + 3], v[j]); } }, clear = () => { for (let j = 0; j < 3; j++) { box[j] = 1e9; box[j + 3] = -1e9; } };
      for (let i = 0; i < N; i += 3) {
        const tri = [at(i), at(i + 1), at(i + 2)], c = [0, 1, 2].map(j => (tri[0][j] + tri[1][j] + tri[2][j]) / 3), size = Math.max(...tri[0].map((v, j) => Math.abs(v - tri[1][j])), ...tri[0].map((v, j) => Math.abs(v - tri[2][j]))) * 4;
        if (i > a && c.some((v, j) => v > box[j + 3] + 0.02 || v < box[j] - 0.02) && Math.hypot(...c.map((v, j) => v - (box[j] + box[j + 3]) / 2)) > size) { out.push([a, i - a]); a = i; clear(); }
        tri.forEach(grow);
      }
      if (N > a) out.push([a, N - a]); return out;
    }
// Fruit after fruit off the tree and into the bag: hand by turns, up to it, a turn of the wrist, down into the bag. want: how many; each(): one more is in
async function farmPickSome(g, want, each) {
      const K = farmPick, sh = new THREE.Vector3(), mouth = new THREE.Vector3(), v = new THREE.Vector3(), arm = farmPickArm(); let side = 1, got = 0;
      const shoulder = s => keloGroup.localToWorld(sh.set(KELO_SHOULDER.x * s, KELO_SHOULDER.y, 0.05)), over = (s, o) => K.bag.localToWorld(o.set(0.07 * s, 0.03, 0.11));
      const l = new THREE.Vector3(), r = new THREE.Vector3(), rest = (s, o) => keloGroup.localToWorld(o.set(0.30 * s, 1.60, 0.62));
      let from = null, one = null, k = 0; const reach = () => {
        rest(-1, l); rest(1, r); const o = side > 0 ? r : l; if (one || from) { over(side, mouth); const a = k < 0.42 ? farmLifeSmooth(k / 0.42) : k < 0.55 ? 1 : 1 - farmLifeSmooth((k - 0.55) / 0.3); o.lerpVectors(mouth, from, a); o.y += 0.10 * Math.sin(Math.PI * a) * (k > 0.55 ? 1 : 0.3); }
        return { l, r, own: true };
      };
      setKeloReach(reach, 120000, { held: true });
      try {
        while (got < want && !state.riding) {
          let best = null, bd = 1e9; for (const s of [side, -side]) { shoulder(s); for (const f of g.children) { f.getWorldPosition(v); const d = v.distanceTo(sh); if (d < arm && d < bd) { bd = d; best = f; } } if (best) { side = s; break; } }
          if (!best) break;
          one = best; from = best.getWorldPosition(new THREE.Vector3()); K.hand = null; const c = keloClock(), ms = FARM_PICK.one / Math.max(1, farmFastK()); k = 0; let taken = false;
          while (k < 0.9) {
            k = c() / ms; if (k >= 0.5 && !taken) { taken = true; scene.attach(one); K.hand = { f: one, h: side > 0 ? 1 : -1 }; } if (taken) one.rotation.y = Math.min(1, (k - 0.5) / 0.12) * 1.2;
            await keloNextFrame(); if (state.riding) return got;
          }
          K.hand = null; scene.remove(one); one.geometry.dispose(); one = null; got++; each(); side = -side;
        }
      } finally { K.hand = null; if (one && one.parent === scene) scene.remove(one); clearKeloReach(reach); }
      return got;
    }
// (what he took lies in the palm that took it: laid there after his arms have found their place)
function farmPickFrame() {
      const K = farmPick; if (K.on) { farmPickClimbPose(); solarPutFeet(0.1, K, farmPickAt); }
      if (K.hand) { let d = 1e9; const q = farmPickT.w; for (const h of [keloLeftHand, keloRightHand]) { h.updateWorldMatrix(true, false); h.localToWorld(farmPickT.v.set(0, -KELO_PALM - 0.03, 0.02)); const e = farmPickT.v.distanceTo(K.hand.f.position); if (e < d) { d = e; q.copy(farmPickT.v); } } K.hand.f.position.copy(q); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmPickFrame);
// The other trees of a row he has done: theirs is off too, one tree at a time and only where it cannot be seen going
if (typeof perfEvery === 'function') perfEvery(700, () => {
  const K = farmPick; if (!K.gone.size || typeof farm2V === 'undefined' || !farm2V.orchard) return; const im = farm2V.orchard.getObjectByName('farm2Fruit'); if (!im || !im.count) { K.gone.clear(); return; }
  const c = camera.position; let n = 0; for (const [key, t] of K.gone) { if (Math.hypot(t.x - c.x, t.z - c.z) < 26 || n > 3) continue; const m = farmPickM; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); if (Math.hypot(m.elements[12] - t.x, m.elements[14] - t.z) < 0.05) { im.setMatrixAt(i, m.makeScale(0, 0, 0)); n++; break; } } K.gone.delete(key); }
  if (n) im.instanceMatrix.needsUpdate = true;
});
const farmPickM = new THREE.Matrix4();

// --- One row: true when he picked there (false: no ladder drawn, no way to it, nothing in reach) --------------------------------------
async function farmPickRow(crop, share, last) {
      const K = farmPick, G = farmPickParts(carriedObject), P = FARM_PICK, U = FARM_U; if ((!G && !K.bag) || typeof farm2TreeSpots !== 'function' || !farm2V.orchard) return false;
      const B = state.botPos, L = FARM2_LAYOUT.orchard, trees = farm2TreeSpots().filter(t => t.crop === crop), near = trees.reduce((a, t) => (!a || Math.abs(t.z - B.z) < Math.abs(a.z - B.z) - 0.05 ? t : a), null), mine = trees.filter(t => Math.abs(t.z - near.z) < 0.6).sort((a, b) => Math.abs(a.x - B.x) - Math.abs(b.x - B.x)); if (mine.length < 3) return false;
      const nz = Math.sign(B.z - mine[0].z) || 1, nx = 0, size = (0.55 + 0.45 * Math.min(1, farm2TreeAge(crop) / 3)) * (crop === 'cherry' ? 1.15 : 1), H = size > 0.72 ? farmPickHigh(mine.slice(1, 9), nz) : null, tall = Boolean(H), t = H ? H.t : mine[1], next = mine.slice(0, 10).filter(q => q !== t).map(q => ({ q, n: (farmPickGround(q, farmPickHangs(q), nz) || { n: 0 }).n - Math.abs(q.x - t.x) * 0.06 })).sort((a, b) => b.n - a.n).slice(0, 3).map(e => e.q);   // (where the most hangs within his reach)
      const S = { nx, nz, x: t.x + (H ? H.dx : 0.12) * U, z: t.z + nz * P.foot * U }; S.y = S.floor = keloFloorAt(S.x, S.z); S.legY = keloFloorAt(t.x, t.z + nz * (P.foot - 2 * P.long * Math.sin(P.lean)) * U);
      const spot = d => ({ x: S.x, z: S.z + nz * d * U, face: Math.atan2(-nx, -nz) });
      // (a young tree is no taller than he is: the ladder stays where he took the bag off it, and he picks from the ground)
      const had = K.fill, want = P.low + P.high; let done = 0; const add = () => { done++; farmPickFill(had + (share - had) * Math.min(1, done / want)); }, took = [];
      const from = async (q, n) => { const g = farmPickTree(q); if (!g) return 0; took.push(q); let left = n; for (let i = 0; i < 4 && left > 0 && g.children.length; i++) { const at = farmPickGround(q, g.children.map(f => f.position), nz); if (!at || !(await farmPickStep(at))) break; const k = await farmPickSome(g, left, add); if (!k) break; left -= k; } return n - left; };
      K.busy = true;
      try {
        if (tall || !K.bag) {
          if (!G) return false;
          if (!(await farm2StandAt(spot(P.off))) || carriedObject !== G.o) return false;
          G.k = G.ladder.getWorldScale(farmPickT.v).x / U; G.spot = spot; K.L = S; await farmPickSetUp(G, S); K.parked = { G, S, spot: spot(P.near) };
          if (!K.bag) { if (!(await farmPickStep(spot(0.30)))) return false; await farmPickBagOn(G); }
        }
        for (let i = 0, left = P.low; i < next.length && left > 0; i++) left -= await from(next[i], left);
        if (!tall) await from(t, P.high);
        else { const g = farmPickTree(t); if (g && (await farmPickStep(spot(0.16 + P.out)))) { took.push(t); for (const up of H.steps) { await farmPickClimb(up); await farmPickSome(g, P.high, add); } await farmPickClimb(0); } }
        if (done) farmPickFill(share);
      } finally {
        if (K.on) await farmPickClimb(0);   // (broken off up there: down the way he came)
        if (tall || !K.bag) await farmPickFetch();
        mine.forEach(q => { if (!took.includes(q)) K.gone.set(q.x.toFixed(2) + ',' + q.z.toFixed(2), q); }); K.busy = false;
      }
      return done > 0;
    }
// A few steps beside the ladder: straight there, nothing stands between (planned as a walk he went round the whole row)
async function farmPickStep(q) {
      const off = () => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z); if (off() > 6) return farm2StandAt(q);
      state.targetPos = { x: q.x, z: q.z }; let was = 1e9, still = 0, c = keloClock(), t0 = 0; await farmUntil(() => { const d = off(), t = c(); still = Math.abs(was - d) < 0.002 ? still + t - t0 : 0; was = d; t0 = t; return d < 0.08 || still > 700; }, 6000); state.targetPos = { ...state.botPos }; await farmFaceTo(q.face); return off() < 0.5;
    }
// The ladder that stands in the row, back into his hands
async function farmPickFetch() {
      const K = farmPick, W = K.parked; if (!W) return true; K.parked = null;
      if (!state.riding && !carriedObject && (await farm2StandAt(W.spot))) { await farmPickTakeUp(W.G, W.S); return true; }
      jobToolSetDown(W.G.o); return false;
    }
// Whatever is left of it as the job ends or breaks off
async function farmPickOver(kept) {
      const K = farmPick; await farmPickFetch(); K.gone.clear(); if (K.bag && !kept) { const b = K.bag; K.bag = K.load = null; scene.attach(b); keloHandoffStow(b); }
      K.loose.splice(0).forEach(g => { const h = setInterval(() => { if (g.parent && Math.hypot(camera.position.x - (g.children[0] ? g.children[0].position.x : 1e9), camera.position.z - (g.children[0] ? g.children[0].position.z : 1e9)) < 26) return; clearInterval(h); scene.remove(g); g.children.forEach(o => o.geometry.dispose()); }, 1000); });
    }
