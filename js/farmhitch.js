// Kelo-bot-1 — js/farmhitch.js
// Loaded after farmshunt.js, before farm.js. The three-point hitch between the farm's tractors and their tools (BUG-770): the links of the tractor's model
// (tools/blender/vehicles/farmkit.py linkage) reach for the pins of the tool's (tools/blender/farm/farmtoolkit.py headstock, the same places on every tool), the
// tool goes up and down on them, and the hoses hang from its holder to the couplers. Metres on the ground under the hitch, +x to the tractor.
const FARM_PINS = { y: 0.62, z: 0.4825, mast: 0.685, holder: [-0.15, 1.02, -0.3], hoses: [-0.28, 0.84, -0.2] };
// long: the lower links; top: the top link as drawn; lift: how long the lift arms are of the lower ones; rod: the rods; hose: the couplers, from the hitch
const FARM_LINKS = {
  farmbigtractor: { long: 0.93, top: Math.hypot(0.48, 0.15), rod: 0.72, hose: [0.43, 1.19, -0.15] },
  farmtractor: { long: 0.75, top: Math.hypot(0.32, 0.15), rod: 0.72, hose: [0.28, 1.06, -0.08] },
  farmcompact: { long: 0.62, top: Math.hypot(0.42, 0.15), rod: 0.52, hose: null }
};
// How high each tool with a frame of its own hangs over its place on the ground (m): at work, and carried; its land wheel's arm and that one's cylinder
const FARM_RAISE = {
  plough: { work: -0.22, up: 0.3, over: 0.42, mms: 0.00022, front: -1.15, back: -4.45, half: 1.35, wheel: { y: 0.85, r: 0.38, long: 0.85 } }
};
// How a reversible plough rolls over (the same places as in tools/blender/farm/plough.py, metres in the frame of its roll shaft): the arm and the beam on its end at work,
// how far the beam is swung in behind the tractor for it, the guide rod, the swing cylinder's lug on the arm, the crank under the roll cylinder; ms: swinging in, rolling, out
const FARM_ROLL = { plough: { arm: Math.hypot(1.24, 0.71818), at: Math.atan2(0.71818, 1.24), in: 0.0175, beam: 0.349, lug: [-0.36, -0.17], head: [-0.12, -0.21], ram: [-0.78, -0.085], crank: 0.17, high: 0.45, ms: [1100, 3200, 1100] } };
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
      const W = R.wheel, a = Math.asin(Math.max(-0.95, Math.min(0.95, (W.y + up - W.r) / W.long))); U.wheelAt = a;
      if (N.arm_wheel) N.arm_wheel.rotation.z = a * Math.cos(farmEase(U.roll || 0) * Math.PI);
      const J = typeof joined === 'object' ? joined : { L: joined, R: joined, top: joined, stand: joined };
      if (N.pin_L) N.pin_L.position.z = -FARM_PINS.z - 0.11 * (1 - J.L); if (N.pin_R) N.pin_R.position.z = FARM_PINS.z + 0.11 * (1 - J.R); if (N.pin_top) N.pin_top.position.z = -0.11 * (1 - J.top);
      if (N.stand) N.stand.rotation.set(0, 0, 1.75 * J.stand);
    }
// The plough swung in by e (0 at work, 1 in line behind the tractor) and rolled over by r (0: the set that throws to the right is down, 1: the other one). The arm, the
// beam, the guide rod and both cylinders each at their place, the land wheel swings through to the side that is down
const farmEase = k => k * k * (3 - 2 * k);
function farmRollAt(g, key, e, r) {
      const U = g.userData, N = U.nodes, K = FARM_ROLL[key]; if (!N || !K || !N.roll) return; U.swing = e; U.roll = r;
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
      const U = g.userData, K = FARM_ROLL[key], N = U.nodes; if (!K || !N || !N.roll) return false;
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
      if (C.link_top) { if (top) farmLinkTo(C.link_top, top, L.top, 0.3); else { C.link_top.rotation.set(0, 0, -1.2); if (C.link_top.userData.linkK) C.link_top.scale.x = C.link_top.userData.linkK; } }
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
          for (let j = 0; j < R; j++) { const a = j / R * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), X = nx / l * c - d.z * ny / l * -s * -1, Y = ny / l * c + d.z * nx / l * -s * -1, Z = s * (d.x * ny / l - d.y * nx / l), n = (h * (S + 1) + i) * R + j; V.setXYZ(n, X, Y, Z); P.setXYZ(n, p[0] + X * 0.012 * u, p[1] + Y * 0.012 * u, p[2] + Z * 0.012 * u); }
        }
      }
      P.needsUpdate = V.needsUpdate = true;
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
      if (R) { const U = m.userData, over = farmRollOn(m, key, farmImplState.side, dt), want = over ? R.over : work && farmToolIn(key, p, vm.rotation.y + Math.PI / 2) ? R.work : R.up, d = want - (U.rise || 0), up = (U.rise || 0) + Math.sign(d) * Math.min(Math.abs(d), R.mms * dt); farmToolRise(m, key, up, 1); m.position.y += up * FARM_U; }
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
