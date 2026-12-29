// Kelo-bot-1 — js/farmbarnwork.js
// Loaded after farminside.js. What he does by hand in the big barn: hay from the loft (up the ladder, a bale at a time to the gap in the rail and over the
// edge, down again, set out along the feed line and forked to the headlocks), feed pushed up with the scraper, fresh straw into the stalls and the calving
// pen, the look at the herd from the feed alley, a cow treated at her headlock, small squares from the wagon up into the loft on the hay track.
// Metres in the barn's own frame, as js/farminside.js; poses of a tool in units from where he stands (x to his left hand's side, y up, z before him).

const FARM_TOOLS = {   // where each hangs on the south gable's rail (tools/blender/farm/barn_in.py), and where his hands have it: metres up its shaft, rear and front, at work and (wall) as he takes it down
  fork: { x: -3.7, y: 2.12, z: 14.8, turn: [Math.PI, 0], grip: [1.72, 1.4575], wall: [1.17, 0.92] },
  scraper: { x: -4.35, y: 0.485, z: 14.8, turn: [0, Math.PI], grip: [1.47, 1.2075], wall: [0.76, 0.5] }
};
// r: the hand at the shaft's end, t: where its business end points; both in units from where he stands, in his own frame. He forks and pushes side on, as people do:
// his work is FARM_SIDE to his one side, the shaft goes across before him, clear of his belly, and both arms reach it (searched for with his own arms and body:
// .claude/handoffs/fix-farm-inside6/fork-lab.cjs)
const FARM_SIDE = 1.0, FARM_TINES = 1.47;   // (radians; metres from him to the tines as they go in)
const farmSide = (d, y) => [-Math.sin(FARM_SIDE) * d, y, Math.cos(FARM_SIDE) * d];
const FARM_POSE = {
  carry: { r: [0.22, 1.1, 0.32], t: [0.18, 3.6, 0.4] },
  low: { r: [0.19, 1.59, 0.35], t: farmSide(2.35, 0.14) },
  stab: { r: [0.1, 1.58, 0.36], t: farmSide(2.44, 0.06) },
  lift: { r: [0.31, 1.44, 0.3], t: farmSide(2.6, 1.2) },
  bear: { r: [0.39, 1.39, 0.07], t: [-1.1, 2.3, 1.9] },   // (a forkful carried as he walks)
  back: { r: [0.3, 1.43, 0.32], t: farmSide(2.6, 1.35) },
  toss: { r: [0.25, 1.3, 0.33], t: farmSide(2.6, 2) },
  push0: { r: [0.16, 1.6, 0.34], t: farmSide(1.7, 0.02) },
  push1: { r: [0.11, 1.53, 0.37], t: farmSide(1.95, 0.02) }
};
const farmHold = { g: null, key: '', P: null, from: null, k: 1, ms: 1, clock: null, wall: 0, load: null, w0: null, q0: null };
const farmFly = [];       // what is in the air: { o, a, b, k, clock, ms, up, land }
const farmClumps = [];    // forkfuls lying where he threw them, eaten or trodden down in the end
const farmLoft = { on: false, quiet: 0 };
const FARM_LADDER = { x: 3.1, z0: 11.98, lean: 0.58 / 4.35, rung: 0.29, rungs: 11, deck: 3.3, end: 13, top: 10.75 };
const farmClimb = { on: false, p: 0, yaw: 0, feet: 0, at: { x: 0, y: 0, z: 0, rotY: 0 }, from: { x: 0, y: 0, z: 0 } };
const farmFeetAt = { L: null, R: null };
const farmWV = {};        // (vectors and turns used again)

function farmBarnFloorY() { return farmBuildingMeshes.barn.position.y + 0.25; }
function farmBarnV(x, y, z, out = new THREE.Vector3()) { const p = farmInAt('barn', x, z); return out.set(p.x, farmBarnFloorY() + y * FARM_U, p.z); }
function farmBarnYaw(dx, dz) { const f = farmInFlip('barn'); return Math.atan2(f * dx, f * dz); }
// To where he works in here: he comes to a stop, steps over the rest, turns to it. (farm2StandAt walks him on to 0.2 u beside it: his arms are 0.44 m long, and with the fork
// still up his hands came 21 cm off the shaft, 14 so.) If something held him back and he does not stand there, farm2StandAt has him walk on to it
// He turns on the spot, 230 degrees a second at most: told only which way to face he was round in one picture, a hay fork swinging 1.6 m with him
async function farmFaceTo(face) {
      if (typeof keloGroup === 'undefined' || !keloGroup || state.riding) { state.botRotY = face; return; }
      const a = keloGroup.rotation.y, d = manWrap(face - a), ms = Math.abs(d) / 4 * 1500, c = keloClock(), set = y => { state.botRotY = y; if (typeof keloMotion !== 'undefined' && keloMotion) keloMotion.heading = y; };   // (eased: at its quickest one and a half times the mean)
      if (Math.abs(d) > 0.02) await farmUntil(() => { const k = Math.min(1, c() / ms); set(a + d * k * k * (3 - 2 * k)); return k >= 1 || state.riding; }, ms + 2000); if (!state.riding) set(face);
    }
async function farmBarnSpot(q) {
      if (!(await farmGo(q, 240000)) || !(await farmStepIn(q))) return false;
      await farmFaceTo(q.face);
      return Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) <= 0.2 || farm2StandAt(q);
    }
function farmBarnStand(x, z, dx, dz) { return farmBarnSpot({ ...farmInAt('barn', x, z), face: farmBarnYaw(dx, dz) }); }
const farmEase = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// Side on to his work that way (dx, dz of the barn's frame)
function farmBarnSide(x, z, dx, dz) { return farmBarnSpot({ ...farmInAt('barn', x, z), face: farmBarnYaw(dx, dz) + FARM_SIDE }); }
async function farmUntil(fn, ms) { const c = keloClock(); while (!fn()) { if (c() > ms) return false; await keloNextFrame(); } return true; }
// Into the barn to work there: true once he stands before it and it is there with its inside. Otherwise the job is done as it was before the barn had one
async function farmBarnReady() {
      if (typeof carriedObject !== 'undefined' && carriedObject) { setCarriedObject(null); await keloHandoffSettled(); }   // (his hands free for it)
      if (!farmBarnOpen() || farmFastK() > 1 || (farmState().buildings.stalls || {}).stage !== 'done') return false;
      if (!(await farmGo(farmInAt('barn', 0, 17.5), 240000, 2.5))) return false;
      return farmUntil(() => farmIn.group && farmTool('fork') && farmTool('scraper') && farmIn.doors.s > 0.97, 20000);   // (the door slid back first. At five pictures a second that takes it eight seconds)
    }
function farmBarnHerdIn() { return (farm2V.big || []).filter(s => !s.dead && s.area === 'barn' && farmBarnInside(s)); }
// They stay where they are while he works among them (js/farminside.js farmBarnNext); a function that lets them go on
function farmBarnStill() {
      farmLoft.quiet = Date.now() + 15 * 60000; farmBarnHerdIn().forEach(s => { if (s.feeding || s.drinking) s.t = Math.min(s.t, 2); }); return () => { farmLoft.quiet = 0; };
    }

// --- His tools ----------------------------------------------------------------------------------------------------------
function farmPiece(name) {
      const sc = farmGlbScene('barnIn'), node = sc && sc.children.find(o => o.name === name); if (!node) return null;
      const g = new THREE.Group(); g.name = 'farmTool:' + name; g.userData.solidPass = 'in his hands, or a loose forkful';
      node.traverse(o => { if (!o.isMesh) return; const c = new THREE.Mesh(o.geometry, farmGlbMat(o.material)); c.applyMatrix4(o.matrixWorld); c.castShadow = /^stock/.test(name); c.receiveShadow = true; c.userData.castLocked = true; g.add(c); });   // (a bale is carried out in the sun too, the tools stay in the barn)
      g.scale.setScalar(FARM_U); return g;
    }
function farmTool(key) {
      const T = FARM_TOOLS[key], I = farmIn; if (!I.group) return null;
      const L = I.tools && I.toolsOf === I.group ? I.tools : (I.toolsOf = I.group, I.tools = {});
      if (!L[key]) { const g = L[key] = farmPiece('tool__' + key); if (!g) { delete L[key]; return null; } farmToolHang(key, g); }
      return L[key];
    }
function farmToolWall(key, P, Q) { const T = FARM_TOOLS[key]; farmBarnV(T.x, T.y, T.z, P); Q.setFromEuler(new THREE.Euler(T.turn[0], 0, 0)); if (T.turn[1]) Q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), T.turn[1])); Q.premultiply(farmBuildingMeshes.barn.quaternion); }
function farmToolHang(key, g) {   // (drawn with the inside: hidden with it)
      const P = new THREE.Vector3(), Q = new THREE.Quaternion(); farmToolWall(key, P, Q); farmIn.group.updateMatrixWorld(true);
      g.position.copy(P); g.quaternion.copy(Q); farmIn.group.attach(g);
    }
const farmV3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// The tool from where his hands and its end are, on his own frame as he stands now
function farmToolPose(P, Q) {
      const H = farmHold, W = farmWV, k = farmEase(H.k), a = H.from, b = H.P, r = a ? farmV3(a.r, b.r, k) : b.r, t = a ? farmV3(a.t, b.t, k) : b.t, yaw = keloGroup.rotation.y, c = Math.cos(yaw), s = Math.sin(yaw), G = keloGroup.position;
      const at = (q, out) => out.set(G.x + q[0] * c + q[2] * s, G.y + q[1], G.z - q[0] * s + q[2] * c);
      const R = at(r, W.R), D = at(t, W.D).sub(R).normalize(), Y = W.Y.copy(D).negate(), Z = W.Z.set(D.x * 0.3, 1, D.z * 0.3); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); W.X.crossVectors(Y, Z);
      Q.setFromRotationMatrix(W.M.makeBasis(W.X, Y, Z)); P.copy(R).addScaledVector(D, FARM_TOOLS[H.key].grip[0] * FARM_U);
    }
function farmToolHands() {
      const H = farmHold, W = farmWV, g = H.g, T = FARM_TOOLS[H.key]; if (!g) return null; const w = H.wall ? (H.wall > 0 ? 1 - farmEase(H.k) : farmEase(H.k)) : 0, G = [0, 1].map(i => T.grip[i] + (T.wall[i] - T.grip[i]) * w); g.updateMatrixWorld(true);
      return { l: g.localToWorld(W.l.set(0, G[1], 0)), r: g.localToWorld(W.r.set(0, G[0], 0)) };
    }
function farmToolFrame() {
      const H = farmHold, W = farmWV; if (!H.g) return;
      if (!W.R) Object.assign(W, { R: new THREE.Vector3(), D: new THREE.Vector3(), X: new THREE.Vector3(), Y: new THREE.Vector3(), Z: new THREE.Vector3(), M: new THREE.Matrix4(), l: new THREE.Vector3(), r: new THREE.Vector3(), P: new THREE.Vector3(), Q: new THREE.Quaternion(), P1: new THREE.Vector3(), Q1: new THREE.Quaternion() });
      if (H.k < 1) H.k = Math.min(1, H.clock() / H.ms);
      farmToolPose(W.P, W.Q);
      if (H.wall) { farmToolWall(H.key, W.P1, W.Q1); const k = farmEase(H.k), e = H.wall > 0 ? k : 1 - k; W.P.lerpVectors(W.P1, W.P.clone(), e); W.Q.copy(W.Q1.slerp(W.Q, e)); }
      H.g.position.copy(W.P); H.g.quaternion.copy(W.Q);
      // (side on to it he looks at what he does, not past it)
      if (!H.wall && !state.isWalking && H.P !== FARM_POSE.carry && typeof keloAnim !== 'undefined') { keloAnim.lookTarget = { x: 0.16, y: -0.72, z: 0 }; keloAnim.nextLookAt = Infinity; H.looks = true; } else if (H.looks) farmToolLook();
    }
function farmToolLook() { farmHold.looks = false; keloAnim.lookTarget = { x: 0, y: 0, z: 0 }; keloAnim.nextLookAt = 0; }
async function farmToolTo(name, ms, over = null) {
      const H = farmHold; if (!H.g) return false;
      const k = farmEase(H.k), was = H.from ? { r: farmV3(H.from.r, H.P.r, k), t: farmV3(H.from.t, H.P.t, k) } : H.P;
      Object.assign(H, { from: was, P: { ...FARM_POSE[name], ...over }, k: 0, ms, clock: keloClock(), wall: 0 });
      return farmUntil(() => H.k >= 1 || !H.g, ms + 4000);
    }
async function farmToolTake(key) {
      const T = FARM_TOOLS[key], H = farmHold, g = farmTool(key); if (!g || H.g) return Boolean(H.g);
      if (!(await farmBarnStand(T.x, T.z - 0.72, 0, 1))) return false;
      scene.attach(g); farmToolFrame(); Object.assign(H, { g, key, from: null, P: FARM_POSE.carry, k: 1, wall: 0 });
      // (his hands to it on its pegs, then off them into the way he carries it)
      Object.assign(H, { k: 0, ms: 1e9, clock: keloClock(), wall: 1 }); farmToolFrame(); setKeloReach(farmToolHands, 60 * 60000, { held: true }); keloReach.walk = true;
      await farmUntil(() => false, 650);
      Object.assign(H, { k: 0, ms: 1100, clock: keloClock(), wall: 1 }); await farmUntil(() => H.k >= 1, 3000); H.wall = 0;
      return true;
    }
async function farmToolBack() {
      const H = farmHold, T = FARM_TOOLS[H.key]; if (!H.g) return true;
      farmLoadOff(); await farmToolTo('carry', 500);
      const there = await farmBarnStand(T.x, T.z - 0.72, 0, 1);
      if (there) { Object.assign(H, { from: null, P: FARM_POSE.carry, k: 0, ms: 1100, clock: keloClock(), wall: -1 }); await farmUntil(() => H.k >= 1, 3000); await farmUntil(() => false, 200); }
      farmToolDrop(); return there;
    }
// Out of his hands and on its pegs (a job broken off as well)
function farmToolDrop() {
      const H = farmHold, g = H.g; if (H.looks) farmToolLook(); farmLoadOff(); clearKeloReach(farmToolHands); keloReach.walk = false; Object.assign(H, { g: null, wall: 0, k: 1, from: null });
      if (g) { if (farmIn.group) farmToolHang(H.key, g); else if (g.parent) g.parent.remove(g); }
    }
function farmLoadOff() { const H = farmHold; if (H.load && H.load.parent) H.load.parent.remove(H.load); H.load = null; }
function farmLoadOn(kind) {
      const H = farmHold; farmLoadOff(); const m = farmPiece('tool__' + kind); if (!m || !H.g) return;
      m.scale.setScalar(1); m.rotation.set(Math.PI / 2, 0, 0); m.position.set(0, 0.17, 0.03); H.g.add(m); H.load = m;
    }
// One forkful: into the heap before him, up, and over to where it goes (a world point; walk: where he carries it first). bite: called as the tines come up full
async function farmForkful(kind, to, { bite = null, walk = null } = {}) {
      const H = farmHold;
      await farmToolTo('low', 550); await farmToolTo('stab', 320);
      farmLoadOn(kind); if (bite) bite();
      await farmToolTo('lift', 600);
      if (walk) { await farmToolTo('bear', 300); if (!(await farm2StandAt({ ...walk, face: walk.face + FARM_SIDE }))) { farmLoadOff(); return false; } }
      else await farmFaceTo(Math.atan2(to.x - state.botPos.x, to.z - state.botPos.z) + FARM_SIDE);
      await farmToolTo('back', 260); await farmToolTo('toss', 260);
      const m = H.load; H.load = null;
      if (m) { scene.attach(m); m.name = 'farmForkful'; farmThrow(m, to, 520, 0.5, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6), () => { m.scale.multiplyScalar(1.35); m.scale.y *= 0.4; farmClumps.push({ m, t: performance.now() }); while (farmClumps.length > 36) { const q = farmClumps.shift().m; if (q.parent) q.parent.remove(q); } }); }
      await farmToolTo('lift', 320);
      return true;
    }
// A bale's strings are off: it falls apart into its six flakes, and he forks them away from one end. In laid the flakes take the bale's place
const FARM_FLAKES = 6;
async function farmFlakes(o, kind, laid) {
      const g = new THREE.Group(), L = []; g.name = 'farmFlakes'; g.userData.solidPass = 'loose hay'; g.position.copy(o.position); g.quaternion.copy(o.quaternion);
      for (let i = 0; i < FARM_FLAKES; i++) { const f = farmPiece('tool__flake_' + kind); if (!f) return o; f.position.x = (i - 2.5) * 0.15 * FARM_U; g.add(f); L.push(f); }
      scene.add(g); if (o.parent) o.parent.remove(o); const k = laid.indexOf(o); if (k >= 0) laid[k] = g; else laid.push(g);
      const c = keloClock(); await farmUntil(() => { const e = farmEase(c() / 700); L.forEach((f, i) => { const q = i - 2.5; f.position.x = q * (0.15 + 0.022 * e) * FARM_U; f.rotation.z = -q * 0.075 * e; f.rotation.y = Math.sin(i * 2.4) * 0.09 * e; f.position.y = Math.abs(q) * 0.006 * e * FARM_U; }); return e >= 1; }, 3000);
      return g;
    }
// The k-th of n forkfuls out of it (0 the first); after the last it is gone
function farmFlakesBite(g, k, n, laid) {
      const left = Math.round(FARM_FLAKES * (1 - (k + 1) / n)); g.children.forEach((f, i) => { f.visible = i < left; }); if (left > 0) return;
      if (g.parent) g.parent.remove(g); const i = laid.indexOf(g); if (i >= 0) laid.splice(i, 1);
    }
// Something through the air from where it is to a point, up units over the straight line at the middle
function farmThrow(o, to, ms, up, q, land = null) { const F = { o, a: o.position.clone(), qa: o.quaternion.clone(), b: to.clone(), q: q || o.quaternion.clone(), ms, up, clock: keloClock(), land, done: false }; farmFly.push(F); return F; }
function farmFlyFrame() {
      for (let i = farmFly.length - 1; i >= 0; i--) { const F = farmFly[i], k = Math.min(1, F.clock() / F.ms); F.o.position.lerpVectors(F.a, F.b, k); F.o.position.y += 4 * F.up * k * (1 - k); F.o.quaternion.slerpQuaternions(F.qa, F.q, Math.min(1, k * 1.2)); if (k >= 1) { farmFly.splice(i, 1); F.done = true; if (F.land) F.land(); } }
      // (hay and straw thrown down goes within some minutes: eaten, trodden in)
      const now = performance.now(); if (farmClumps.length && now - farmClumps[0].t > 420000) { const q = farmClumps[0]; q.m.scale.multiplyScalar(0.97); if (now - q.t > 430000) { farmClumps.shift(); if (q.m.parent) q.m.parent.remove(q.m); } }
    }

// --- Bales ---------------------------------------------------------------------------------------------------------------
// The last one of the pile, into his arms: { o }, or null. Hay goes from the count of bales to loose hay, straw out of the store: fed or strewn, nothing is lost
async function farmBaleTake(kind) {
      const n = farmBaleStock()[kind]; if (n < 1) return null;
      const L = farmBaleSpots(kind, n), s = (kind === 'straw' && !farmLoft.on ? L.filter(q => q[1] < 3) : L).pop(), up = s[1] > 3;   /* (more in store than there is room for: the last one there is) */ if (up !== farmLoft.on) return null;
      // (the bale against the west wall, its row beside the post there: a little to the right of it. Between pile and post there was no way to stand, and no stall got its straw while that bale was next)
      const aside = !up && kind === 'straw' && s.in && s.in[1] === 0 && s.in[3] >= 3 ? 0.35 : 0;
      if (!(await farmBarnStand(s[0] + aside, s[2] + (kind === 'straw' && !up ? 0.66 : 0.54), 0, -1)) || farmBaleStock()[kind] < 1) return null;
      const o = farmPiece('stock__' + kind); if (!o) return null;
      farmBarnV(s[0], s[1] - 0.156, s[2], o.position); o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s[3]).premultiply(farmBuildingMeshes.barn.quaternion); scene.add(o);
      if (kind === 'hay') { const H = farm2State().hay; H.square--; H.loose = Math.round(((H.loose || 0) + 25) * 10) / 10; } else farmUse('bedding', FARM_BALES.strawM3);
      Object.assign(o.userData, { itemName: 'A small square bale of ' + kind, ownSize: true, bale: kind });
      if (!(await farmBaleUp(o))) return null;
      await farmStepBack(0.45); return o;
    }
// A step back, his face to what he took it from: turning on the spot he swung the bale through the ones beside it
async function farmStepBack(m) {
      const c = keloClock(), a = { ...state.botPos }, y = keloGroup.rotation.y, d = m * FARM_U;
      await farmUntil(() => { const k = farmEase(c() / 600), q = { x: a.x - Math.sin(y) * d * k, z: a.z - Math.cos(y) * d * k }; state.botPos = { ...q }; state.targetPos = q; state.botRotY = y; return c() >= 600; }, 3000);
    }
// The last half step to where he stands to work: he walks on to it, and what the walk leaves over goes at a step's own pace (it was one jump of up to 40 cm)
async function farmStepIn(q) {
      const off = () => Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z); let d = off(); if (d > 1.2) return keloGoTo(q);
      if (d > 0.17 && !state.riding) { let best = d, since = 0, last = 0; const c = keloClock(); state.targetPos = { x: q.x, z: q.z }; await farmUntil(() => { d = off(); if (d < best - 0.02) { best = d; since = c(); } last = c(); return d < 0.17 || last - since > 350 || Math.hypot(state.targetPos.x - q.x, state.targetPos.z - q.z) > 0.05; }, 3000); }
      if (Math.hypot(state.targetPos.x - q.x, state.targetPos.z - q.z) > 0.05) return false;   // (sent elsewhere meanwhile)
      const a = { ...state.botPos }, ms = off() / 1.6 * 1000, c = keloClock(); d = off();
      if (d > 0.02) await farmUntil(() => { const k = Math.min(1, c() / ms), p = { x: a.x + (q.x - a.x) * k, z: a.z + (q.z - a.z) * k }; state.botPos = p; state.targetPos = { ...p }; return k >= 1; }, ms + 2000);
      state.botPos = { x: q.x, z: q.z }; state.targetPos = { x: q.x, z: q.z }; return true;
    }
async function farmBaleUp(o) { setCarriedObject(o, 0, { lies: true }); await keloHandoffSettled(); return carriedObject === o; }
// Down out of his arms at a place in the barn (x, y, z: its underside); it lies there, with along: its long side north to south
async function farmBaleDown(x, y, z) {
      const o = carriedObject, to = farmBarnV(x, y, z); if (!o || !o.userData.bale) return null;
      let there = false; setCarriedObject(null, 0, { to, placed: () => { there = true; } }); await farmUntil(() => there, 4000); await keloHandoffSettled();
      if (o.parent !== scene) scene.attach(o); return o;
    }

// --- The loft --------------------------------------------------------------------------------------------------------------
// What is in his way up there: the open middle behind its rail, the south edge, the walls, the piles
function farmLoftSolids() {
      const out = [], add = (x0, x1, z0, z1, wall) => { const p = farmInAt('barn', (x0 + x1) / 2, (z0 + z1) / 2); out.push({ x: p.x, z: p.z, hw: (x1 - x0) / 2 * FARM_U, hd: (z1 - z0) / 2 * FARM_U, farm: true, barn: true, low: !wall }); }, n = farmBaleStock();
      add(-2.6, 2.6, -15, 15); add(2.6, 9, 11.25, 15); add(-9, -2.6, 11.25, 15); add(8.75, 9.3, -15, 15, true); add(-9.3, -8.75, -15, 15, true); add(-9, 9, -15.3, -14.8, true);
      for (const k of ['hay', 'straw']) { let left = n[k]; for (const S of FARM_BALES[k]) { const c = Math.min(left, S.nx * S.nz * S.ny), rows = Math.ceil(c / (S.nx * S.ny)); left -= c; if (rows && S.y > 3) add(S.x, S.x + S.nx * 0.91, S.z, S.z + rows * 0.47); } }
      return out;
    }
function farmLoftFloor(x, z) { if (!farmLoft.on || farmClimb.on) return null; const p = farmInLocal('barn', { x, z }, { x: 0, z: 0 }); return Math.abs(p.x) > 2.5 && Math.abs(p.x) < 9 && p.z < 11.35 && p.z > -15 ? farmBarnFloorY() + FARM_LADDER.deck * FARM_U : null; }
function farmLoftSet(on) { if (farmLoft.on === on) return; farmLoft.on = on; farmBuildingObstacles(); }

// The ladder: p counts his steps, step n lifts one foot from level n - 1 to n + 1; 0 the floor, 1 to 11 the rungs, 12 the deck's edge, 13 two steps in on it
function farmLadderAt(l, out) {
      const A = FARM_LADDER, on = n => (n > A.rungs ? { y: A.deck, z: n > A.rungs + 1 ? A.top : 11.12 } : { y: n * A.rung + 0.019, z: A.z0 - A.lean * n * A.rung + 0.25 });
      const n = Math.max(0, Math.min(A.end, l)), a = Math.floor(n), k = n - a, q = a < 1 ? { y: 0, z: A.z0 + 0.36 } : on(a), b = k ? on(a + 1) : q; return farmBarnV(A.x, q.y + (b.y - q.y) * k, q.z + (b.z - q.z) * k, out);
    }
function farmClimbPose() {
      const U = farmClimb, F = farmFeetAt, N = FARM_LADDER.end, p = Math.max(0, Math.min(N, U.p)), n = Math.min(N - 1, Math.floor(p)), e = farmEase(p - n), V = farmWV.c || (farmWV.c = new THREE.Vector3());
      if (!F.L) { F.L = new THREE.Vector3(); F.R = new THREE.Vector3(); }
      farmLadderAt(Math.max(0, n - 1 + e) + (p > N - 1 ? e : 0), V); U.at.x = V.x; U.at.y = V.y; U.at.z = V.z; U.at.rotY = farmBarnYaw(0, -1);
      const mover = n % 2 ? F.R : F.L, other = n % 2 ? F.L : F.R, s = Math.sin(U.at.rotY), c = Math.cos(U.at.rotY);
      farmLadderAt(n, other); if (p > N - 1) other.lerp(farmLadderAt(N, V), e);
      farmLadderAt(Math.max(0, n - 1), mover).lerp(farmLadderAt(Math.min(N, n + 1), V), e);
      const lift = Math.sin(Math.PI * e); mover.x -= s * 0.17 * lift; mover.z -= c * 0.17 * lift; mover.y += 0.08 * lift;
      for (const [f, k] of [[F.L, -1], [F.R, 1]]) { f.x += s * 0.32 + c * 0.13 * k; f.z += c * 0.32 - s * 0.13 * k; f.y += KELO_IK.ankle; }
    }
function farmClimbHands() {
      const A = FARM_LADDER, W = farmWV, p = farmClimb.p; if (p > 11.2) return null;
      const side = (k, off) => { const m = Math.floor((p + off) / 2), e = farmEase(((p + off) / 2 - m) * 2.4 - 0.2), y = Math.min(4.25, (2 * (m + e) - off + 2.8) * A.rung), x = A.x + k * (0.26 + 0.1 * farmEase((y - 3.24) / 0.25)); return farmBarnV(x, y, A.z0 - A.lean * y + 0.03, k > 0 ? (W.hr || (W.hr = new THREE.Vector3())) : (W.hl || (W.hl = new THREE.Vector3()))); };
      return { l: side(-1, 0), r: side(1, 1) };
    }
function farmClimbStand() { return farmClimb.on ? farmClimb.at : typeof farmPickStand === 'function' ? farmPickStand() : null; }
async function farmLoftGo(up) {
      const A = FARM_LADDER, U = farmClimb; if (farmLoft.on === up) return true;
      if (!(await farmBarnStand(A.x, up ? A.z0 + 0.36 : A.top, 0, -1))) return false;
      // (none of the herd at its foot, on her way in or out)
      await farmUntil(() => !farmBarnHerdIn().some(s => { const q = farmInLocal('barn', s, farmBarnTmp); return Math.hypot(q.x - A.x, q.z - A.z0) < 2.1; }), 30000);
      Object.assign(U, { p: up ? 0 : A.end, on: true, feet: 0 }); farmClimbPose(); setKeloReach(farmClimbHands, 60000, { held: true }); keloReach.walk = true;
      if (!up) farmLoftSet(false);
      // (he goes on only with his hands on it: he waits at the foot, and on the deck's edge as he comes down, until they have it)
      const c = keloClock(), ms = A.end * 720; let done = 0, was = 0, waited = 0;
      await farmUntil(() => { const t = c(), dt = t - was; was = t; if (farmClimbHands() && keloIK.reachW < 0.985 && waited < 2500) waited += dt; else done += dt; const k = Math.min(1, done / ms); U.p = up ? A.end * k : A.end * (1 - k); return k >= 1; }, ms + 30000);
      const q = farmInAt('barn', A.x, up ? A.top : A.z0 + 0.36); state.botPos = { ...q }; state.targetPos = { ...q }; state.botRotY = farmBarnYaw(0, -1);
      if (up) farmLoftSet(true);
      U.on = false; U.feet = 0; clearKeloReach(farmClimbHands); keloReach.walk = false; return true;
    }
function farmBarnWorkFrame() {
      if (farmClimb.on) { farmClimbPose(); solarPutFeet(0.1, farmClimb, farmFeetAt); }
      if (farmHold.g) farmToolFrame();
      if (farmIn.group && farmIn.group.visible) farmHoistFrame();
      if (farmFly.length || farmClumps.length) farmFlyFrame();
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(farmBarnWorkFrame);
// A job broken off while he is up there: what he has in his arms goes down where he stands, and he climbs down by the ladder like any other time
async function farmLoftLeave() {
      if (!farmLoft.on || farmClimb.on) return;
      if (carriedObject) { const o = carriedObject, y = keloGroup.rotation.y, p = keloGroup.position; if (o.userData.bale) { let there = false; setCarriedObject(null, 0, { to: new THREE.Vector3(p.x + Math.sin(y) * 0.95, farmBarnFloorY() + FARM_LADDER.deck * FARM_U, p.z + Math.cos(y) * 0.95), placed: () => { there = true; } }); await farmUntil(() => there, 4000); await keloHandoffSettled(); (farmIn.laid || (farmIn.laid = [])).push(o); if (o.parent !== scene) scene.attach(o); } else { setCarriedObject(null); await keloHandoffSettled(); } }
      farmSay('Climbing down from the hay loft', '🪜'); for (let i = 0; i < 2 && farmLoft.on; i++) await farmLoftGo(false);
    }
// Whatever a job left in his hands or half done as it broke off
function farmBarnTidy() {
      if (farmHold.g) farmToolDrop();
      if (farmLoft.on || farmClimb.on) { Object.assign(farmClimb, { on: false, feet: 0 }); clearKeloReach(farmClimbHands); keloReach.walk = false; farmLoftSet(false); const q = farmInAt('barn', FARM_LADDER.x, FARM_LADDER.z0 + 0.36); state.botPos = { ...q }; state.targetPos = { ...q }; }
      (farmIn.laid || []).forEach(o => { if (o.parent === scene) scene.remove(o); }); farmIn.laid = [];
    }

// --- The jobs ---------------------------------------------------------------------------------------------------------------
// Hay by hand: down from the loft, set out along the feed line, forked to the headlocks. kg fed, 0 when it could not be done in here
const FARM_LINE = [[-1, 9.7], [1, 9.7], [-1, 5.4], [1, 5.4], [-1, 7.6], [1, 7.6], [-1, 11], [1, 11]];
async function farmBarnFeed(kg) {
      const n = Math.min(farmBaleStock().hay, Math.ceil(kg / 25), 8), laid = farmIn.laid = []; if (n < 1) return 0;
      const still = farmBarnStill(); let fed = 0;
      try {
        farmSay('Climbing up to the hay loft', '🪜', `${n} small squares for the cows, down from the loft.`);
        if (!(await farmLoftGo(true))) return 0;
        farmSay('Throwing hay down from the loft', '🌾', 'A bale at a time to the gap in the rail, and over the edge into the feed alley.');
        for (let i = 0; i < n; i++) {
          if (!(await farmBaleTake('hay'))) break;
          const z = -0.3 + ((i % 3) - 1) * 0.4; if (!(await farmBarnStand(3.5, z, -1, 0))) break;
          const o = await farmBaleDown(2.98, FARM_LADDER.deck, z); if (!o) break;
          await farmBaleOver(o, i); laid.push(o);
        }
        await farmLoftGo(false);
        farmSay('Setting the hay out along the feed line', '🌾');
        const out = [];
        for (let i = laid.length - 1; i >= 0; i--) {
          const o = laid[i], p = farmInLocal('barn', o.position, { x: 0, z: 0 }), [s, z] = FARM_LINE[out.length];
          if (!(await farmBarnStand(p.x - 0.52, p.z, 1, 0)) || !(await farmBaleUp(o))) continue;
          if (!(await farmBarnStand(s * 0.84, z, s, 0)) || !(await farmBaleDown(s * 1.36, 0, z))) continue;
          out.push([o, s, z]);
        }
        if (out.length && (await farmToolTake('fork'))) {
          farmSay('Forking hay to the cows', '🐄', 'Strings off, and shaken out along the headlocks.');
          for (const [o, s, z] of out) {
            let g = null;
            for (let k = 0; k < 3; k++) {
              const zk = z + (1 - k) * 0.3; if (!(await farmBarnSide(s * (1.36 - FARM_TINES), zk, s, 0))) break;
              if (!g) { farmToolTo('low', 700); g = await farmFlakes(o, 'hay', laid); }
              await farmForkful('hay', farmBarnV(s * 2.16, 0.27, z + (k - 1) * 0.55), { bite: () => farmFlakesBite(g, k, 3, laid) });
            }
            if (g && !g.parent) fed += 25;
          }
        }
        await farmToolBack();
      } finally { await farmLoftLeave(); still(); farmBarnTidy(); }
      return fed;
    }
// Over the edge and down into the feed alley, three beside each other, the next three before them, the rest on top
async function farmBaleOver(o, i) {
      const z = -0.3 + ((i % 3) - 1) * 0.55, row = Math.floor(i / 3), c = keloClock(), x0 = o.position.clone(), edge = farmBarnV(2.36, FARM_LADDER.deck, -0.3 + ((i % 3) - 1) * 0.4);
      await farmUntil(() => { const k = Math.min(1, c() / 450); o.position.lerpVectors(x0, edge, k * k); return k >= 1; }, 2000);
      const F = farmThrow(o, farmBarnV(1.55 - (row % 2) * 0.62, row > 1 ? 0.365 : 0.005, z), 800, 0.75, o.quaternion.clone()); await farmUntil(() => F.done, 3000);
    }
// What the cows have nosed away, back to the headlocks with the scraper (after the mixer has been round). true when done
async function farmBarnPushUp() {
      const still = farmBarnStill();
      try {
        farmSay('Pushing the feed up to the cows', '🐄', 'What they have nosed out into the alley goes back to the headlocks.');
        if (!(await farmToolTake('scraper'))) return false;
        for (const s of [-1, 1]) for (let z = s < 0 ? 10.6 : 4.4; s < 0 ? z > 4 : z < 11; z += s < 0 ? -1.24 : 1.24) {
          if (farmBarnHerdIn().some(q => { const p = farmInLocal('barn', q, farmBarnTmp); return p.x * s > 1 && p.x * s < 3.9 && Math.abs(p.z - z) < 0.75; })) continue;   // (her head is through there)
          if (!(await farmBarnSide(s * 0.92, z, s, 0))) return false;
          await farmToolTo('push0', 500); await farmToolTo('push1', 700); await farmToolTo('push0', 450);
        }
        return await farmToolBack();
      } finally { still(); farmBarnTidy(); }
    }
// Fresh straw: a bale to each side's cow alley, a forkful into every stall nobody lies in. How many stalls, or 0
async function farmBarnBedStalls() {
      const still = farmBarnStill(), laid = farmIn.laid = []; let n = 0;
      try {
        const bales = [];
        for (const s of [-1, 1]) {
          farmSay('Fetching straw for the stalls', '🌾', 'A bale from the stack in the north bay to each cow alley.');
          if (!(await farmBaleTake('straw')) || !(await farmBarnStand(0, 11.6, s, 0)) || !(await farmAlleyClear(s)) || !(await farmBarnStand(s * 4.4, 7.5, -s, 0))) return 0;
          const o = await farmBaleDown(s * 3.86, 0, 7.5); if (!o) return 0; laid.push(o); bales.push(o);
        }
        if (!(await farmToolTake('fork'))) return 0;
        farmSay('Forking fresh straw into the stalls', '🐄', 'A dry bed under every cow: it saves the udder and the legs.');
        for (const s of [-1, 1]) {
          const o = bales[s < 0 ? 0 : 1], free = [0, 1, 2, 3, 4, 5].map(k => 11.25 - (k + 0.5) * 1.25).filter(z => !farmBarnHerdIn().some(q => { const p = farmInLocal('barn', q, farmBarnTmp); return p.x * s > 5.2 && Math.abs(p.z - z) < 0.8; }));
          let g = null;
          for (let k = 0; k < free.length; k++) {
            await farmAlleyClear(s, 30000); if (!(await farmBarnSide(s * 5.3, 7.5, -s, 0))) break;   // (one on her way back to her stall goes first)
            if (!g) { farmToolTo('low', 700); g = await farmFlakes(o, 'straw', laid); }
            if (await farmForkful('straw', farmBarnV(s * 7.3, 0.2, free[k]), { walk: { ...farmInAt('barn', s * 5.3, free[k]), face: farmBarnYaw(s, 0) }, bite: () => farmFlakesBite(g, k, free.length, laid) })) n++;
          }
        }
        await farmToolBack(); return n;
      } finally { still(); farmBarnTidy(); }
    }
// Nobody on her feet in the cow alley of that side (metres to the side: -1 west, 1 east), so that he can go in there
function farmAlleyClear(s, ms = 45000) { return farmUntil(() => !farmBarnHerdIn().some(q => { const p = farmInLocal('barn', q, farmBarnTmp); return (q.errand && q.stall && q.stall.side === s) || (p.x * s > 1.5 && p.x * s < 6 && p.z > 3); }), ms); }   // (errand: at the feed or the tank, she comes back that way)
// The calving pen: a bale of straw carried in and shaken out over its floor
async function farmBarnBedPen(name) {
      const laid = farmIn.laid = [];
      try {
        farmSay('Fetching straw for the calving pen', '🌾', `${name} is close to calving: a clean, deep bed first.`);
        if (!(await farmBaleTake('straw')) || !(await farmBarnStand(-5.1, -3.6, -1, 0))) return false;
        const o = await farmBaleDown(-5.67, 0.15, -3.6); if (!o) return false; laid.push(o);
        if (!(await farmToolTake('fork'))) return false;
        farmSay('Bedding the calving pen', '🐄', 'Straw shaken out deep and dry.');
        const to = [[-7.6, -1.7], [-7.8, -3.6], [-7.4, -5.8], [-5.4, -6.4], [-3.6, -5.6]];
        let g = null;
        for (let k = 0; k < to.length; k++) { if (!(await farmBarnSide(-4.2, -3.6, -1, 0))) break; if (!g) { farmToolTo('low', 700); g = await farmFlakes(o, 'straw', laid); } await farmForkful('straw', farmBarnV(to[k][0], 0.12, to[k][1]), { bite: () => farmFlakesBite(g, k, to.length, laid) }); }
        return await farmToolBack();
      } finally { farmBarnTidy(); }
    }
// --- The hay track under the ridge -----------------------------------------------------------------------------------------
// The trolley (z along the rail) and its fork (where its sheave is), the rope between them; load: the bales it has hold of, each with its place under the fork
const FARM_HOIST = { ridge: 9.6, rest: 13.2, at: -12.9, pile: -14.72, cleat: [2.5, 0.8, -14.78], over: [1.6, 4.5, -14.5], lift: 8 };
const farmHoist = { g: null, of: null, z: 13.2, p: [0, 7.85, 13.2], sig: '', load: [] };
function farmHoistFrame() {
      const H = farmHoist, R = FARM_HOIST;
      if (H.of !== farmIn.group) { const g = ['trolley', 'hayfork', 'rope'].map(n => farmPiece('tool__' + n)); if (g.some(q => !q)) return; g.forEach(q => farmIn.group.add(q)); H.g = g; H.of = farmIn.group; H.sig = ''; }
      const sig = H.z + '|' + H.p.join(); if (sig !== H.sig) {
        H.sig = sig; const U = FARM_U, [t, f, r] = H.g, a = new THREE.Vector3(0, R.ridge - 0.7, H.z), b = new THREE.Vector3(...H.p), fy = 0.25;   // (in the building's own frame, units)
        t.position.set(0, fy + (R.ridge - 0.6) * U, H.z * U); f.position.set(b.x * U, fy + b.y * U, b.z * U); r.position.set(0, fy + a.y * U, a.z * U);
        const d = b.sub(a), L = d.length(); r.scale.set(U, U * L, U); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
      }
      for (const [o, x, y, z] of H.load) farmBarnV(H.p[0] + x, H.p[1] + y, H.p[2] + z, o.position);
    }
async function farmHoistTo(p, ms, z = farmHoist.z) { const H = farmHoist, a = H.p.slice(), z0 = H.z, c = keloClock(); return farmUntil(() => { const k = farmEase(c() / ms); H.p = farmV3(a, p, k); H.z = z0 + (z - z0) * k; return c() >= ms; }, ms + 5000); }
// His hands on the rope, one over the other, as it comes down to its cleat
function farmRopeHands() {
      const W = farmWV, R = FARM_HOIST, t = performance.now() / 850, on = k => { const u = (t + k / 2) % 1, y = u < 0.6 ? 1.3 - 0.42 * farmEase(u / 0.6) : 0.88 + 0.42 * farmEase((u - 0.6) / 0.4), q = (y - R.cleat[1]) / (R.over[1] - R.cleat[1]); return farmBarnV(R.cleat[0] + (R.over[0] - R.cleat[0]) * q, y, R.cleat[2] + (R.over[2] - R.cleat[2]) * q + (u > 0.6 ? 0.06 : 0.02), k ? (W.hr || (W.hr = new THREE.Vector3())) : (W.hl || (W.hl = new THREE.Vector3()))); };
      return { l: on(0), r: on(1) };
    }
// The squares lying on the wagon's deck, the last ones at the edge toward the barn: [along the deck, up, across], metres of the wagon's own frame
function farmWagonSpots(n, side) { const out = [], per = 11 * 2; for (let i = 0; i < n; i++) { const l = Math.floor(i / per), k = i % per, row = k < 11 ? -1 : 1, c = k % 11; out.push([-4.1 + (c - 5) * 0.475, 1.08 + l * 0.358, side * row * 0.5]); } return out; }
function farmWagonShow(n, side = 1) {
      const m = farmImplMeshes.balewagon; if (!m) return; let g = m.userData.squares; if (g && g.userData.n === n) return;
      if (g) { m.remove(g); g.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); m.userData.squares = null; } if (!n) return;
      const node = farmPiece('stock__hay'); if (!node) return; g = m.userData.squares = new THREE.Group(); g.userData.n = n; g.name = 'farmWagonSquares';
      const S = farmWagonSpots(n, side), M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2), v = new THREE.Vector3(), u = new THREE.Vector3(FARM_U, FARM_U, FARM_U);
      node.children.forEach(c => { const im = new THREE.InstancedMesh(c.geometry, c.material, n); c.updateMatrix(); S.forEach(([x, y, z], i) => im.setMatrixAt(i, M.compose(v.set(x * FARM_U, y * FARM_U, z * FARM_U), q, u).multiply(c.matrix))); im.castShadow = true; im.computeBoundingSphere(); g.add(im); }); m.add(g);
    }
// The tractor with the wagon along the barn's north wall, its deck across before the door: true when it stands there square, within his reach from the ramp
async function farmBarnWagonIn(v) {
      const at = (x, z) => farmInAt('barn', x, z), deck = () => { const w = farmImplMeshes.balewagon; return w ? farmInLocal('barn', w.localToWorld(new THREE.Vector3(-4.1 * FARM_U, 0, 0)), { x: 0, z: 0 }) : { x: 99, z: 99 }; };
      // (by the hay shed's front, where he brings every load: the way there is a known one, and the grain dryer closes the other end of the lane behind the barn. The
      // west site is the east one mirrored, the barn is not: there he comes in from the other side, and heads west)
      const m = farmState().site.id === 'west' ? -1 : 1, h = farmBarnYaw(m, 0), q = farmWorld(28, 81.5), off = () => Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z);
      await farmDrive(v, q); if (state.riding !== v.id || off() > 8 * FARM_U) return false;
      for (const [x, z] of [[-7, -17.75], [6.02, -17.75]]) { await farmToolDrive(v, at(x * m, z), 1, h); if (state.riding !== v.id) return false; }
      const d = deck(); return Math.abs(d.x) < 1.2 && Math.abs(d.z + 17.75) < 0.3 && Math.abs(manWrap(state.botRotY - h)) < 0.12;
    }
// n small squares off the wagon, which stands across before the north door: each by hand onto the pile inside it, eight at a time up on the fork and
// over the rail into the loft. How many are up there
async function farmBarnHaulIn(n) {
      const X = farm2State(), H = farmHoist, R = FARM_HOIST, wag = farmImplMeshes.balewagon, still = farmBarnStill(), laid = farmIn.laid = []; let left = n, up = 0;
      if (!wag || !(await farmUntil(() => farmIn.group && H.of === farmIn.group, 5000))) { still(); return 0; }
      const at = farmInLocal('barn', wag.localToWorld(new THREE.Vector3(-4.1 * FARM_U, 0, 0)), { x: 0, z: 0 }), side = Math.sign(wag.worldToLocal(farmBarnV(at.x, 0, 0)).z) || 1, cx = Math.max(-0.9, Math.min(0.9, at.x));
      try {
        farmWagonShow(left, side); farmSay('Unloading the small squares at the barn', '🌾', 'Off the wagon and in at the north door, eight to a pile under the hay track.');
        while (left > 0) {
          const m = Math.min(R.lift, left), pile = [];
          for (let i = 0; i < m; i++) {
            if (!(await farmBarnStand(cx, -15.95, 0, -1))) return up;
            const o = farmPiece('stock__hay'); farmBarnV(cx, 0, at.z + 0.75, o.position); o.position.y = wag.localToWorld(new THREE.Vector3(-4.1 * FARM_U, 1.08 * FARM_U, 0)).y; o.quaternion.copy(farmBuildingMeshes.barn.quaternion); scene.add(o);
            Object.assign(o.userData, { itemName: 'A small square bale of hay', ownSize: true, bale: 'hay' }); left--; farmWagonShow(left, side); X.fieldBales.square = Math.max(0, X.fieldBales.square - 1); X.wagonBales = left; X.hay.square++; X.hay.lift = (X.hay.lift || 0) + 1; laid.push(o);
            if (!(await farmBaleUp(o))) return up;
            await farmStepBack(0.3); if (!(await farmBarnStand(cx * 0.4, -15.3, 0, 1)) || !(await farmBaleDown((i % 2 ? 1 : -1) * 0.46, Math.floor(i / 2) * 0.36, R.pile))) return up;
            pile.push(o);
          }
          const rows = Math.ceil(m / 2), top = rows * 0.36, spots = farmBaleSpots('hay', farmBaleStock().hay + m).slice(-m), t = [0, 1, 2].map(k => spots.reduce((a, s) => a + s[k], 0) / m);
          if (!(await farmBarnStand(2.4, -14.34, 0, -1))) return up;
          farmSay('Pulling the hay up into the loft', '🪢', 'Hand over hand on the rope: the old hay track under the ridge does the lifting.');
          setKeloReach(farmRopeHands, 60000, { held: true });
          await farmHoistTo([0, top + 1.6, R.pile], H.z > 0 ? 4200 : 1300, R.at); await farmHoistTo([0, top + 0.45, R.pile], 700);
          H.load = pile.map((o, i) => [o, (i % 2 ? 1 : -1) * 0.46, Math.floor(i / 2) * 0.36 - top - 0.45, 0]);
          await farmHoistTo([0, 5.1 + top, R.at], 2600); const over = Math.max(4.75, t[1] + 0.9); await farmHoistTo([t[0], over + top, t[2]], 1900); await farmHoistTo([t[0], t[1] + 0.35 + top, t[2]], 900);
          // (let go: each bale into its place on the pile)
          H.load = []; pile.forEach((o, i) => { const s = spots[i]; farmThrow(o, farmBarnV(s[0], s[1] - 0.156, s[2]), 420 + i * 60, 0.05, new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), s[3]).premultiply(farmBuildingMeshes.barn.quaternion)); });
          await farmUntil(() => !farmFly.length, 3000); X.hay.lift = Math.max(0, X.hay.lift - m); up += m; await keloNextFrame(); await keloNextFrame(); pile.forEach(o => { scene.remove(o); laid.splice(laid.indexOf(o), 1); });
          clearKeloReach(farmRopeHands); if (left > 0) farmSay('Unloading the small squares at the barn', '🌾');
        }
        await farmHoistTo([0, 7.85, R.rest], 4500, R.rest); return up;
      } finally { clearKeloReach(farmRopeHands); X.hay.lift = 0; H.load = []; H.z = R.rest; H.p = [0, 7.85, R.rest]; farmWagonShow(0); still(); farmBarnTidy(); }
    }
// A look at every one from the feed alley, a hand on the headlocks, and over the rails of the pens
async function farmBarnLook(say, ms) {
      const still = farmBarnStill(); let said = false;   // at: side, where along the alley, how far apart his hands, how high: the bars of the headlocks, the neck rail, the pens' rails
      const at = [[-1, 9.62, 0.36, 1], [1, 8.91, 0.36, 1], [-1, 5.87, 0.36, 1], [1, 5.6, 0.22, 1.18], [-1, -5.6, 0.22, 1.05], [1, -3.2, 0.22, 1.05]];
      const hold = () => { const s = farmWV.look; return s ? { l: farmBarnV(2.5 * s[0], s[2], s[1] - s[3] * s[0], farmWV.hl || (farmWV.hl = new THREE.Vector3())), r: farmBarnV(2.5 * s[0], s[2], s[1] + s[3] * s[0], farmWV.hr || (farmWV.hr = new THREE.Vector3())) } : null; };
      try {
        for (const [s, z, w, y] of at) {
          await farmUntil(() => !farmBarnHerdIn().some(q => { const p = farmInLocal('barn', q, farmBarnTmp); return p.x * s > 2 && p.x * s < 3.9 && Math.abs(p.z - z) < 1; }), 30000);   // (no head through the bars where he goes)
          if (!(await farmBarnStand(s * 1.98, z, s, 0))) return false;
          await farmStepBack(-0.2);   // (up to the bars)
          if (!said) { say(); said = true; }
          farmWV.look = [s, z, y, w]; setKeloReach(hold, 10 * 60000, { held: true }); await farmPause(ms / at.length); clearKeloReach(hold); farmWV.look = null; await farmStepBack(0.2);
        }
        return true;
      } finally { still(); clearKeloReach(hold); farmWV.look = null; }
    }
