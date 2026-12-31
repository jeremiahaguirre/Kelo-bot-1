// Kelo-bot-1 — js/farmhitch.js
// Loaded after farmshunt.js, before farm.js. The three-point hitch between the farm's tractors and their tools (BUG-770): the links of the tractor's model
// (tools/blender/vehicles/farmkit.py linkage) reach for the pins of the tool's (tools/blender/farm/farmtoolkit.py headstock, the same places on every tool), the
// tool goes up and down on them, and the hoses hang from its holder to the couplers. Metres on the ground under the hitch, +x to the tractor.
const FARM_PINS = { y: 0.62, z: 0.4825, mast: 0.685, holder: [-0.15, 1.02, -0.3], hoses: [-0.28, 0.84, -0.2] };
// long: the lower links; top: the top link as drawn; rod: the rods; rest: how the top link hangs on its spring (its end just over the mast's pin); hose: the couplers, from the hitch
const FARM_LINKS = {
  farmbigtractor: { long: 0.93, top: Math.hypot(0.48, 0.15), rod: 0.72, rest: 0.1, hose: [0.43, 1.19, -0.15] },
  farmtractor: { long: 1.17, top: Math.hypot(0.74, 0.15), rod: 0.72, rest: 0, hose: [0.4, 1.06, -0.08] },
  farmcompact: { long: 0.62, top: Math.hypot(0.42, 0.15), rod: 0.52, rest: -0.05, hose: null }
};
const FARM_LINK_GRIP = [-0.05, -0.19];   // (the end of the turnbuckle's handle, y and z from the middle of the top link: tools/blender/vehicles/farmkit.py linkage)
// How high each tool with a frame of its own hangs over its place on the ground (m): at work, and carried; its land wheel's arm and that one's cylinder
const FARM_RAISE = {
  plough: { work: -0.22, up: 0.3, over: 0.42, mms: 0.00022, front: -1.15, back: -4.45, half: 1.35, stands: [[-0.45, 0.06, -0.72, 0.7], [-1.0, -0.4, -0.3, 0.75], [-5.3, -0.95, -1.45, 1.7]], wheel: { y: 0.85, r: 0.38, long: 0.85 } }
};
// How a reversible plough rolls over (the same places as in tools/blender/farm/plough.py, metres in the frame of its roll shaft): the arm and the beam on its end at work,
// how far the beam is swung in behind the tractor for it, the guide rod, the swing cylinder's lug on the arm, the crank under the roll cylinder; ms: swinging in, rolling, out
const FARM_ROLLS = { plough: { arm: Math.hypot(1.24, 0.71818), at: Math.atan2(0.71818, 1.24), in: 0.0175, beam: 0.349, lug: [-0.36, -0.17], head: [-0.12, -0.21], ram: [-0.78, -0.085], crank: 0.17, high: 0.45, ms: [1100, 3200, 1100] } };
const FARM_TOOL_GLB = { plough: '../farm/plough.glb' };
const _fkP = new THREE.Vector3(), _fkQ = new THREE.Vector3(), _fkR = new THREE.Vector3();

// The tool's model from its file, in place of the drawn one, when that is in
function farmToolGlb(g, key) {
      const file = FARM_TOOL_GLB[key]; if (!file || typeof vglbLoadFile !== 'function') return;
      vglbLoadFile(file).then(scene => {
        if (!scene) return;
        const root = scene.clone(true), N = {}, mats = new Map();
        root.traverse(o => {
          if (o.name && !o.isMesh) N[o.name] = o;
          if (!o.isMesh) return;
          if (!mats.has(o.material)) mats.set(o.material, vglbMaterial(o.material, o)); o.material = mats.get(o.material); o.castShadow = true; o.receiveShadow = true;
        });
        root.scale.multiplyScalar(FARM_U);
        while (g.children.length) g.remove(g.children[0]);
        g.add(root); const U = g.userData; U.nodes = N; U.wheels = N.wheel_land ? [N.wheel_land] : []; U.parkBox = U.pitchBack = null; U.rise = U.rise || 0; U.set = null; U.shut = null; U.guide = 0;
        if (N.wheel_land) N.wheel_land.userData.wheelRadius = 0.38 * FARM_U;
        farmToolRise(g, key, U.rise); farmRollAt(g, key, 0, U.roll || 0);
      });
    }
// The tool `up` metres over its place on the ground: its land wheel stays on the ground, on its arm and its cylinder; on = false: as it stands parked,
// its pins half out and its stand down
function farmToolRise(g, key, up, on = null) {
      const U = g.userData, R = FARM_RAISE[key], N = U.nodes; U.rise = up; if (!R || !N) return;
      const joined = on === null ? U.joined || 0 : on; if (U.set === up && U.shut === joined) return; U.set = up; U.shut = U.joined = joined;
      const W = R.wheel, a = Math.asin(Math.max(-0.95, Math.min(0.72, (W.y + up - W.r) / W.long)));   /* (its stop screws: lifted, the wheel comes up too) */ U.wheelAt = a;
      if (N.arm_wheel) N.arm_wheel.rotation.z = a * Math.cos(farmEase(U.roll || 0) * Math.PI);
      const J = typeof joined === 'object' ? joined : { L: joined, R: joined, top: joined, stand: joined };
      if (N.pin_L) N.pin_L.position.z = -FARM_PINS.z - 0.11 * (1 - J.L); if (N.pin_R) N.pin_R.position.z = FARM_PINS.z + 0.11 * (1 - J.R); if (N.pin_top) N.pin_top.position.z = -0.11 * (1 - J.top);
      if (N.stand) N.stand.rotation.set(0, 0, 1.75 * J.stand);
    }
// The plough swung in by e (0 at work, 1 in line behind the tractor) and rolled over by r (0: the set that throws to the right is down, 1: the other one). The arm, the
// beam, the guide rod and both cylinders each at their place, the land wheel swings through to the side that is down
function farmRollAt(g, key, e, r) {
      const U = g.userData, N = U.nodes, K = FARM_ROLLS[key]; if (!N || !K || !N.roll) return; U.swing = e; U.roll = r;
      const E = farmEase(e), th = farmEase(r) * Math.PI, a = K.at + (K.in - K.at) * E, d = K.beam * E, ca = Math.cos(a), sa = Math.sin(a), cd = Math.cos(d), sd = Math.sin(d);
      N.roll.rotation.x = th; N.arm_in.rotation.y = a - K.at; N.beam.rotation.y = d - a + K.at;
      const aim = (o, x, z, X, Z) => { o.rotation.y = Math.atan2(Z - z, x - X); return Math.hypot(X - x, Z - z); }, [hx, hz] = K.head;
      const l = aim(N.rod_in, hx, hz, -K.arm * ca + K.lug[0] * cd + K.lug[1] * sd, K.arm * sa - K.lug[0] * sd + K.lug[1] * cd); N.rod_in.scale.x = l / (U.guide || (U.guide = l));
      const px = K.ram[0] * ca + K.ram[1] * sa, pz = -K.ram[0] * sa + K.ram[1] * ca; aim(N.cyl_in, hx, hz, px, pz); N.cyl_in_rod.position.x = px; N.cyl_in_rod.position.z = pz; N.cyl_in_rod.rotation.y = N.cyl_in.rotation.y;
      const y = K.crank * Math.sin(th), z = -K.crank * Math.cos(th), o = Math.atan2(-z, K.high - y); N.cyl_barrel.rotation.x = N.cyl_rod.rotation.x = o; N.cyl_rod.position.y = N.cyl_barrel.position.y - K.high + y; N.cyl_rod.position.z = z;
      if (N.arm_wheel) N.arm_wheel.rotation.z = (U.wheelAt || 0) * Math.cos(th);
    }
// One frame of it: on towards `side` (1: throws to the right). True while it is at it; it begins once the plough is up
function farmRollOn(g, key, side, dt) {
      const U = g.userData, K = FARM_ROLLS[key], N = U.nodes; if (!K || !N || !N.roll) return false;
      const to = side < 0 ? 1 : 0, e = U.swing || 0, r = U.roll === undefined ? 0 : U.roll; if (r === to && !e) return false;
      if ((U.rise || 0) < FARM_RAISE[key].over - 0.02) return true;
      if (r !== to && e < 1) farmRollAt(g, key, Math.min(1, e + dt / K.ms[0]), r); else if (r !== to) farmRollAt(g, key, 1, to ? Math.min(1, r + dt / K.ms[1]) : Math.max(0, r - dt / K.ms[1])); else farmRollAt(g, key, Math.max(0, e - dt / K.ms[2]), r);
      return true;
    }
// Measured as it stands at work, not half rolled over: returns what puts it back
function farmRollHeld(g) {
      const U = g.userData || {}, e = U.swing, r = U.roll, key = U.nodes && U.nodes.roll && 'plough'; if (!key || (!e && (!r || r === 1))) return () => {};
      farmRollAt(g, key, 0, Math.round(r || 0)); return () => farmRollAt(g, key, e, r || 0);
    }
// Its disc coulters: the one that is down runs in the ground and turns with the way driven
function farmCoulters(U, d) { const N = U.nodes; if (!N || !N.coulter_R || (U.rise || 0) > -0.03 || !d) return; if (U.roll === 1) N.coulter_L.rotation.z += d / (0.25 * FARM_U); else N.coulter_R.rotation.z -= d / (0.25 * FARM_U); }
// The links on the tractor's mesh, or null while its model is not in (they hang on the model inside it)
function farmLinkParts(vm) {
      const K = vm.userData.linkParts; if (K && K.n === vm.children.length && K.C) return K.C;
      const now = Date.now(); if (K && now < K.next) return null;
      let C = null; vm.traverse(o => { if (!C && o.userData.controls && o.userData.controls.link_low) C = o.userData.controls; });
      vm.userData.linkParts = { n: vm.children.length, C, next: now + 1000 }; return C;
    }
// One of the tractor's links turned (and by a hair drawn out) so that its end, `long` behind its pivot, lies at the world point p
function farmLinkTo(o, p, long, stretch = 0.12) {
      o.parent.worldToLocal(_fkQ.copy(p)); const k = o.userData.linkK || (o.userData.linkK = o.scale.x), dx = o.position.x - _fkQ.x, dy = o.position.y - _fkQ.y, d = Math.hypot(dx, dy) / (k * long);
      o.rotation.set(0, 0, Math.atan2(dy, dx)); o.scale.x = k * Math.max(1 - stretch, Math.min(1 + stretch, d));
    }
function farmLinksAt(C, L, low, top) {
      const O = C.link_low, k = O.userData.linkK || (O.userData.linkK = O.scale.x);
      if (low) farmLinkTo(O, low, L.long); else { O.rotation.set(0, 0, -0.2); O.scale.x = k; }
      const a = O.rotation.z, mx = O.position.x - Math.cos(a) * L.long * k / 2, my = O.position.y - Math.sin(a) * L.long * k / 2;
      if (C.link_lift && C.link_rod) {
        const F = C.link_lift, Q = C.link_rod, b = Math.asin(Math.max(-0.95, Math.min(0.95, Math.sin(a) * 1.316))); F.rotation.set(0, 0, b);
        const tx = F.position.x - Math.cos(b) * L.long * 0.38 * k, ty = F.position.y - Math.sin(b) * L.long * 0.38 * k; Q.position.set(mx, my, Q.position.z);
        const q = Q.userData.linkK || (Q.userData.linkK = Q.scale.y); Q.rotation.set(0, 0, -Math.atan2(tx - mx, ty - my)); Q.scale.y = q * Math.hypot(tx - mx, ty - my) / (k * L.rod);
      }
      if (C.link_top) { if (top) farmLinkTo(C.link_top, top, L.top, 0.3); else { C.link_top.rotation.set(0, 0, L.rest); if (C.link_top.userData.linkK) C.link_top.scale.x = C.link_top.userData.linkK; } }
    }
// The hose pair from the tool's frame to `ends` (two world points): one still list of points, moved when an end moved
function farmHoses(g, ends, key) {
      const U = g.userData, S = 12, R = 6; let H = U.hoseMesh;
      if (!H) {
        const n = 2 * (S + 1) * R, geo = new THREE.BufferGeometry(), idx = []; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
        for (let h = 0; h < 2; h++) for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) { const a = (h * (S + 1) + i) * R, b = a + j, c = a + (j + 1) % R; idx.push(b, c, b + R, c, c + R, b + R); }
        geo.setIndex(idx); H = U.hoseMesh = new THREE.Mesh(geo, farmMat(0x17181a, { roughness: 0.85 })); H.name = 'farmHoses'; H.castShadow = true; H.frustumCulled = false; H.userData.solidPass = 'hoses hang free'; g.add(H);
      }
      const P = H.geometry.attributes.position, V = H.geometry.attributes.normal, u = FARM_U, w = ends.map(e => g.worldToLocal(e.clone())), sig = w.map(e => [e.x, e.y, e.z].map(q => q.toFixed(3)).join()).join('|'); if (H.userData.sig === sig) return; H.userData.sig = sig;
      for (let h = 0; h < 2; h++) {
        const A = _fkP.set(FARM_PINS.hoses[0] * u, FARM_PINS.hoses[1] * u, (FARM_PINS.hoses[2] - 0.05 + h * 0.1) * u), B = w[h], at = t => { const m = 4 * t * (1 - t); return [A.x + (B.x - A.x) * t - 0.1 * u * m, A.y + (B.y - A.y) * t + (key ? 0.16 : 0.05) * u * m, A.z + (B.z - A.z) * t - 0.05 * u * m]; };
        for (let i = 0; i <= S; i++) {
          const p = at(i / S), q = at(Math.min(1, i / S + 0.02)), o = at(Math.max(0, i / S - 0.02)), d = _fkR.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), nx = -d.y, ny = d.x, l = Math.hypot(nx, ny) || 1;
          for (let j = 0; j < R; j++) { const a = j / R * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), X = nx / l * c - d.z * ny / l * -s * -1, Y = ny / l * c + d.z * nx / l * -s * -1, Z = s * (d.x * ny / l - d.y * nx / l), n = (h * (S + 1) + i) * R + j; V.setXYZ(n, X, Y, Z); const rr = (i >= S - 1 ? 0.02 : 0.012) * u; P.setXYZ(n, p[0] + X * rr, p[1] + Y * rr, p[2] + Z * rr); }   // (its coupling at the end, thicker: that is what he takes)
        }
      }
      P.needsUpdate = V.needsUpdate = true;
    }
// Carried, its tail keeps off the ground behind him: it leans as the ground under its wheel does, and where that is a dip its end stood 6 cm in the far side
// of it as it rolled over at the field's end, 28 cm swung in. It is held up by as much as that takes, eased (rolling, its bottoms reach 27 cm under its shaft's place)
const FARM_TAIL = [1.2, 2.2, 3.2, 4.4, 5.2, 6];
function farmToolNose(m, R, up, dt) {
      const U = m.userData, lie = m.rotation.z, low = up - (U.swing || (U.roll && U.roll !== 1) ? 0.27 : 0) - 0.06; let most = lie;
      if (up > 0.1) { const a = m.rotation.y, g = getAnalyticalGroundHeight(m.position.x, m.position.z); for (const b of FARM_TAIL) { if (b > -R.back + (U.swing ? 1.6 : 0.8)) break; const u = b * FARM_U, h = (g - getAnalyticalGroundHeight(m.position.x - Math.cos(a) * u, m.position.z + Math.sin(a) * u)) / FARM_U; most = Math.min(most, Math.asin(Math.max(-0.4, Math.min(0.4, (h + low) / b)))); } }
      const want = most - lie, now = U.nose || 0; U.nose = now + Math.max(-0.0004 * dt, Math.min(0.0004 * dt, want - now)); if (U.nose) m.rotation.z += U.nose;
    }
// Is the plough in the ground at p, its headstock there? Its bottoms are between the ends of the strip he is on
function farmToolIn(key, p, h) {
      const S = farmImplState.strip, R = FARM_RAISE[key]; if (farmImplState.working !== key || !S) return false; if (!R || S.x0 === undefined) return true;
      const x = p.x + Math.sin(h) * (R.front + 0.6) * FARM_U; return x > S.x0 && x < S.x1;
    }
// Each frame, the tool on the hitch already set down where it goes: up or down, the links to its pins, the hoses to the couplers
let farmHitchAt = 0;
function farmHitchFrame(key, vid, m, vm, p, work) {
      const v = state.vehicles.find(o => o.id === vid), L = v && FARM_LINKS[v.kind], R = FARM_RAISE[key], t = Date.now(), dt = Math.min(200, Math.max(0, t - farmHitchAt)); farmHitchAt = t; if (!L) return;
      if (R) { const U = m.userData, over = farmRollOn(m, key, farmImplState.side, dt), want = farmImplState.down ? 0 : over ? R.over : work && farmToolIn(key, p, vm.rotation.y + Math.PI / 2) ? R.work : R.up, d = want - (U.rise || 0), up = (U.rise || 0) + Math.sign(d) * Math.min(Math.abs(d), R.mms * dt); farmToolRise(m, key, up, 1); farmToolNose(m, R, up, dt); m.position.y += up * FARM_U; }
      const C = farmLinkParts(vm); if (!C) return;
      m.updateMatrixWorld(true); const at = (x, y, z) => m.localToWorld(new THREE.Vector3(x * FARM_U, y * FARM_U, z * FARM_U)), framed = R && m.userData.nodes;
      farmLinksAt(C, L, framed ? at(0, FARM_PINS.y, 0) : null, framed ? at(0, FARM_PINS.y + FARM_PINS.mast, 0) : null);
      if (framed && L.hose) { const hook = vm.userData.hitch, q = o => hook.parent.localToWorld(hook.position.clone().add(new THREE.Vector3(L.hose[0], L.hose[1] - 0.6, L.hose[2] + o).multiplyScalar(hook.parent === vm ? FARM_U : FARM_U / (hook.parent.getWorldScale(_fkQ).x || 1)))); farmHoses(m, [q(-0.05), q(0.05)], key); }
      farmLinked[vid] = key;
    }
const farmLinked = {};
// The tractors with nothing on: their links up out of the way (once)
function farmLinksRest(on) {
      for (const v of state.vehicles) { const L = FARM_LINKS[v.kind], vm = L && v.id !== on && vehicleMeshes[v.id], C = vm && farmLinkParts(vm); if (!C || farmLinked[v.id] === C.link_low) continue; farmLinked[v.id] = C.link_low; farmLinksAt(C, L, null, null); }
    }
// The tool as it stands parked: down, its pins half out, its hoses on their holder
function farmToolStands(m, key) {
      if (!FARM_RAISE[key] || !m.userData.nodes) return; if (m.userData.roll || m.userData.swing) farmRollAt(m, key, 0, 0); farmToolRise(m, key, 0, 0); m.updateMatrixWorld(true);
      farmHoses(m, [-0.05, 0.05].map(o => m.localToWorld(new THREE.Vector3(FARM_PINS.holder[0], FARM_PINS.holder[1], FARM_PINS.holder[2] + o).multiplyScalar(FARM_U))), key);
    }
// --- He hitches it with his own hands -----------------------------------------------------------------------------------------------------------------
// While he is at it: the tractor, the tool, the arms' way down (0 up, 1 at the pins), each pin and the stand, where the top link's end and the hoses' ends are
let farmHand = null;
const FARM_HAND = { right: [0.05, 1.12], left: [0.05, -1.12], in: [0.2, -0.69, 1.3], off: -1.55, stand: [-0.12, -1.28], reach: null, grip: null, axis: null, down: 0, lean: 0, turn: 0, k: 0, l: 0, t: 0 };
const farmHandReach = () => (FARM_HAND.reach ? { l: FARM_HAND.reach(), r: null, gl: FARM_HAND.grip, al: FARM_HAND.axis } : null);
if (typeof keloApplyIK === 'function') {   // (the pins are at his knees: he bends down to them, his soles flat; turn: round at the waist, his shoulder nearer)
  const keloApplyIKBeforeHitch = keloApplyIK;
  keloApplyIK = function (...args) {
    const D = FARM_HAND, on = D.down || D.lean; D.k += (D.down - D.k) * 0.1; D.l += (D.lean - D.l) * 0.1; D.t += (D.turn - D.t) * 0.1; if (!on && D.k < 0.004) D.k = 0; if (!on && D.l < 0.004) D.l = 0; if (!D.turn && Math.abs(D.t) < 0.004) D.t = 0;
    if (D.k && keloGroup && !state.isWalking) { const a = keloSquat(D.k); keloLeftFoot.rotation.x = keloRightFoot.rotation.x = -a; keloGroup.position.y -= D.k; }
    if (D.l && keloBody && !state.isWalking) keloBody.rotation.x += D.l;
    if (D.t && keloBody && !state.isWalking) keloBody.rotation.y += D.t;
    return keloApplyIKBeforeHitch.apply(this, args);
  };
}
// Each frame of it: the links, the pins, the hoses as his hands have them. True while he is at it
function farmHandFrame() {
      const H = farmHand; if (!H) return false; const m = farmImplMeshes[H.key], vm = vehicleMeshes[H.vid], C = vm && farmLinkParts(vm), L = FARM_LINKS[H.kind]; if (!m || !C) return true;
      m.userData.set = null; farmToolRise(m, H.key, 0, H.J); vm.updateMatrixWorld(true); m.updateMatrixWorld(true);
      farmLinksAt(C, L, farmToolAt(m, 0, FARM_PINS.y + 0.24 * (1 - H.low), 0), H.top && H.top()); farmLinked[H.vid] = C.link_low;
      farmHoses(m, H.ends.map(e => e()), H.key); return true;
    }
const farmToolAt = (m, x, y, z) => m.localToWorld(new THREE.Vector3(x * FARM_U, y * FARM_U, z * FARM_U));
// What stands of the tool while he goes round it: the headstock, the arm behind it and the rest, not one box with the places in it where he has to stand
function farmHandBoxes(q) {
      const m = farmImplMeshes[q.key], P = FARM_RAISE[q.key].stands; return P.map(([x0, x1, z0, z1]) => { const a = farmToolAt(m, x0, 0, z0), b = farmToolAt(m, x1, 0, z1); return { ...q, x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, hl: Math.abs(a.x - b.x) / 2, hw: Math.abs(a.z - b.z) / 2 }; });
    }
// His hand to a point that may move, closed round it; the furthest it was off (cm) is kept for the live check
async function farmHandOn(get, axis, down, lean, turn = 0) {
      Object.assign(FARM_HAND, { reach: get, grip: 0.35, axis, down, lean, turn }); setKeloReach(farmHandReach, 60000, { held: true });   /* (climbing out set another one; held: his hand on it as it moves, not after it) */ await fuelHandThere(keloLeftHand, get, 2600); FARM_HAND.grip = 1; await keloTween(250, () => {});
    }
async function farmHandMoves(ms, fn) { let far = 0; await keloTween(ms, k => { fn(farmEase(k)); far = Math.max(far, keloPalmOff(keloLeftHand, FARM_HAND.reach())); }); if (farmHand) farmHand.far.push([farmHand.step, Math.round(far / 0.016)]); }
async function farmHandOff() { FARM_HAND.grip = 0; await keloTween(180, () => {}); FARM_HAND.reach = null; FARM_HAND.down = FARM_HAND.lean = FARM_HAND.turn = 0; await keloTween(350, () => {}); }
// The places of the couplers and of the holder's sockets, k: which hose; the top link's end as it hangs
function farmHosePlug(H, k) { const hook = vehicleMeshes[H.vid].userData.hitch, L = FARM_LINKS[H.kind]; return hook.parent.localToWorld(hook.position.clone().add(new THREE.Vector3(L.hose[0], L.hose[1] - 0.6, L.hose[2] - 0.05 + 0.1 * k).multiplyScalar(hook.parent === vehicleMeshes[H.vid] ? FARM_U : FARM_U / (hook.parent.getWorldScale(new THREE.Vector3()).x || 1)))); }
const farmHoseRest = (m, k) => farmToolAt(m, FARM_PINS.holder[0], FARM_PINS.holder[1], FARM_PINS.holder[2] - 0.05 + 0.1 * k);
function farmTopHangs(H) { const C = farmLinkParts(vehicleMeshes[H.vid]), o = C.link_top, a = FARM_LINKS[H.kind].rest, l = FARM_LINKS[H.kind].top; return o.parent.localToWorld(new THREE.Vector3(o.position.x - Math.cos(a) * l * (o.userData.linkK || o.scale.x), o.position.y - Math.sin(a) * l * (o.userData.linkK || o.scale.x), o.position.z)); }
// Where he takes the top link: the end of its turnbuckle's handle
function farmLinkGrip(H) { return farmLinkParts(vehicleMeshes[H.vid]).link_top.localToWorld(new THREE.Vector3(-FARM_LINKS[H.kind].top / 2, ...FARM_LINK_GRIP)); }
// All of it: on, or off again the other way round. The tool stands in its place, he sits in the cab. False: he could not (the tool is on, or off, all the same)
async function farmByHand(v, key, on) {
      const m = farmImplMeshes[key], N = m && m.userData.nodes, R = FARM_RAISE[key], vm = vehicleMeshes[v.id], L = FARM_LINKS[v.kind]; if (!N || !R || !L || !vm || !farmLinkParts(vm) || typeof fuelStandAt !== 'function') return false;
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) chunkDynamic.add(m);
      const o = on ? 0 : 1, H = farmHand = { vid: v.id, kind: v.kind, key, low: o, J: { L: o, R: o, top: o, stand: o }, far: [], step: '', missed: [], ends: [], top: null }, T = FARM_PINS.y + FARM_PINS.mast, mast = () => farmToolAt(m, 0, T, 0);
      const both = !!L.hose, ends = [0, 1].map(k => (on || !both ? () => farmHoseRest(m, k) : () => farmHosePlug(H, k))); H.ends = ends; H.top = on ? null : mast;
      const what = FARM_IMPLEMENTS[key].label.toLowerCase(), say = (title, speech) => { H.step = title; farmSay(title, '🔗', speech); };
      const zAxis = () => new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), xAxis = () => new THREE.Vector3(1, 0, 0).transformDirection(m.matrixWorld), up = new THREE.Vector3(0, 1, 0);
      const at = async (where, x, z) => { const p = farmToolAt(m, ...[where[0], 0, where[1]]), q = farmToolAt(m, x, 0, z), ok = await fuelStandAt({ x: p.x, z: p.z }, Math.atan2(q.x - p.x, q.z - p.z)); if (!ok) H.missed.push(H.step); return ok; };
      // In between the tyre and the tool, 0.4 m: sideways in from outside, upright, his face to the tractor and his right hand to the middle. Top link and hoses from there, he stays for both
      const out = async () => { const q = H.in; H.in = null; if (q && Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) < 2) await fuelStep(q); };
      const inside = async () => {
        if (H.in) return true; const [x, z, a] = FARM_HAND.in, p = farmToolAt(m, x, 0, z), o = farmToolAt(m, x, 0, FARM_HAND.off), q = farmToolAt(m, x + Math.sin(a), 0, z + Math.cos(a)), face = Math.atan2(q.x - p.x, q.z - p.z); await fuelStepOff();
        const ok = (await choreStand(o.x, o.z, face, 0.22)) && Math.hypot(o.x - state.botPos.x, o.z - state.botPos.z) < 0.6; if (!ok) { H.missed.push(H.step); return false; }
        H.in = { x: o.x, z: o.z }; await fuelStep({ x: p.x, z: p.z }); await keloTween(350, () => {}); return true;
      };
      // (a thing he cannot get to is done all the same, but not by a hand that is not there)
      const move = async (ok, get, axis, down, lean, ms, fn, turn = 0, turned = turn) => { if (!ok) { await keloTween(ms, k => fn(farmEase(k))); return; } await farmHandOn(get, axis, down, lean, turn); await farmHandMoves(ms, k => { FARM_HAND.turn = turn + (turned - turn) * Math.min(1, k * 1.6); fn(k); }); await farmHandOff(); };
      const to = k => (on ? k : 1 - k), pin = s => { const n = N['pin_' + s], z = s === 'R' ? 0.175 : -0.175; return () => n.localToWorld(new THREE.Vector3(0, 0, z)); };
      const lower = async s => { await out(); say(on ? `Pinning the ${s === 'R' ? 'right' : 'left'} arm` : `Pulling the ${s === 'R' ? 'right' : 'left'} pin`, on ? 'The ball sits between the plates. Pin through, handle down.' : 'Handle up, and it comes.'); const ok = await at(s === 'R' ? FARM_HAND.right : FARM_HAND.left, 0, s === 'R' ? 0.6 : -0.6); await move(ok, pin(s), up, 0.6, 0.6, 900, k => { H.J[s] = to(k); }); };
      const link = async () => {
        say(on ? 'Setting the top link' : 'Taking the top link off', on ? 'Up onto the mast, and its own pin through.' : 'Its pin out, and the link hangs on the tractor again.'); const ok = await inside(), p = new THREE.Vector3(), swing = async (a, b, last) => { p.copy(a); H.top = () => p; await move(ok, () => farmLinkGrip(H), xAxis(), 0, 0.05, 1300, k => { p.copy(a).lerp(b, k); p.y += Math.sin(Math.PI * k) * 0.06; }); H.top = last; };
        if (on) await swing(farmTopHangs(H), mast(), mast); await move(ok, pin('top'), up, 0, 0.05, 700, k => { H.J.top = to(k); }, -0.2); if (!on) await swing(mast(), farmTopHangs(H), null);
      };
      const hoses = async () => { if (!both) return; say(on ? 'Plugging the hoses in' : 'Unplugging the hoses', on ? 'Two of them, to the couplers. Wiped first, no dirt in the oil.' : 'Back into their holder, ends off the ground.'); const ok = await inside(); for (const i of [0, 1]) { const k = on ? i : 1 - i, a = ends[k](), b = on ? farmHosePlug(H, k) : farmHoseRest(m, k), p = a.clone(); ends[k] = () => p; await move(ok, () => p, xAxis(), 0, 0.1, 1500, q => { p.copy(a).lerp(b, q); p.addScaledVector(zAxis(), -Math.sin(Math.PI * q) * 0.12); p.y += Math.sin(Math.PI * q) * 0.03; }, on ? -0.4 : 0.15, on ? 0.15 : -0.4); ends[k] = on ? () => farmHosePlug(H, k) : () => farmHoseRest(m, k); } };
      // (a tool that is driven: its shaft, node `pto`, slides on to the stub, R.pto metres)
      const shaft = async () => { if (!R.pto || !N.pto) return; say(on ? 'Sliding the PTO shaft on' : 'Taking the PTO shaft off', 'Collar back, onto the splines, till it clicks. Engine off for this one.'); const ok = await inside(), x = N.pto.position.x; await move(ok, () => N.pto.getWorldPosition(new THREE.Vector3()), xAxis(), 0.42, 0.45, 1300, k => { N.pto.position.x = x + (on ? 1 : -1) * R.pto * k; }); };
      const stand = async () => { say(on ? 'Folding the stand up' : 'Folding the stand down', on ? 'It hangs on the arms now. Stand up and out of the way.' : 'So that it stands by itself.'); await out(); const ok = await at(FARM_HAND.stand, -0.22, -0.8); await move(ok, () => N.stand.localToWorld(new THREE.Vector3(0, -0.24, -0.09)), zAxis(), on ? 0.72 : 0.36, 0.7, 1500, k => { H.J.stand = to(k); FARM_HAND.down = 0.72 - 0.36 * H.J.stand; }); };   // (up with it as it folds, his hand on its grip)
      try {
        if (on) { say('Lowering the arms', `Down to the ${what}'s pins, a finger on the lever.`); await keloTween(2200, k => { H.low = farmEase(k); }); }
        await farmUnboard(v);
        for (const step of on ? [() => lower('R'), () => lower('L'), link, hoses, shaft, stand] : [stand, shaft, hoses, link, () => lower('L'), () => lower('R')]) await step();
        await out(); await fuelStepOff(); say(on ? `The ${what} is on` : `The ${what} is off`, on ? 'Pins, link, hoses, stand. Now up with it.' : 'Pins out, hoses up. I leave it standing.');
        for (let i = 0; i < 3 && state.riding !== v.id; i++) await farmBoard(v);
        if (!on) await keloTween(900, k => { H.low = 1 - farmEase(k); });
      } finally { clearKeloReach(farmHandReach); FARM_HAND.reach = null; FARM_HAND.down = FARM_HAND.lean = FARM_HAND.turn = 0; farmHandLast = { far: H.far, missed: H.missed }; farmHand = null; if (m.userData) m.userData.set = m.userData.shut = null; }
      return true;
    }
let farmHandLast = null;
// Down onto the ground in its place, or up from it: the hitch may stand a little off the place itself, the tool goes over to it as it is let down, and comes over the hitch as it is lifted
function farmToolParkAt(m, key, on) { const p = farmImplParkSpot(key); m.userData.park = { x: p.x, z: p.z, yaw: farmImplFacing(key) - Math.PI / 2 }; farmImplState.down = !on; }
async function farmToolUpDown(m, key, on) { farmToolParkAt(m, key, on); const U = m.userData, R = FARM_RAISE[key], t0 = Date.now(); while (Date.now() - t0 < 6000 && (on ? U.rise < R.up - 0.02 : U.rise > 0.004)) await keloNextFrame(); if (on) U.park = null; }
function farmParkEase(m, key) { const U = m.userData, P = U.park, R = FARM_RAISE[key]; if (!P || !R) return; const k = 1 - Math.max(0, Math.min(1, (U.rise || 0) / R.up)); m.position.x += (P.x - m.position.x) * k; m.position.z += (P.z - m.position.z) * k; m.position.y = getAnalyticalGroundHeight(m.position.x, m.position.z); m.rotation.y += manWrap(P.yaw - m.rotation.y) * k; }
