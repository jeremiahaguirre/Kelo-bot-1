// Kelo-bot-1 — js/fuelhose.js
// Filling up by hand at the depot and from the fuel trailer (BUG-342): the nozzle hangs on the pump with its hose. He takes it, walks
// to the vehicle's filler with the hose behind him, takes the cap off (it hangs on its strap), puts the nozzle in, and when the tank is
// full puts all of it back. Before this he stood at the pump and the tank filled by itself, 4 to 5 m away.
const FUEL_HOSE = { n: 44, m: 6, r: 0.021 * 1.6 };
// Where the filler is on each kind (metres on the model: +x its nose, z - its left side); the skin there is found by a ray from the side, so
// the cap sits on what is drawn. Both sides given: it has a tank on each, and he takes the one nearer the pump.
const FUEL_FILLERS = {
  truck: [[1.2, 0.93, -1]], mixer: [[1.2, 0.93, -1]], graintruck: [[1.53, 0.92, -1]], wrecker: [[0.35, 0.95, -1], [0.35, 0.95, 1]], lowloader: [[0.95, 0.95, -1], [0.95, 0.95, 1]],
  pickup: [[-1.15, 1.0, -1]], excavator: [[0.52, 1.35, 1]], dozer: [[-1.9, 1.3, -1], [-1.9, 1.3, 1]],
  // (between the wheels, or clear of them: never on a tyre)
  farmtractor: [[0.2, 1.15, 1], [0.2, 1.15, -1]], farmcompact: [[0.35, 0.95, 1], [0.35, 0.95, -1], [0.5, 1.05, 1], [0.5, 1.05, -1]], farmbigtractor: [[0.6, 1.2, -1], [0.6, 1.2, 1]], combine: [[-1.8, 1.3, -1], [-1.8, 1.3, 1]], grader: [[-4.25, 1.2, -1], [-4.25, 1.2, 1]],
  soilroller: [[-1.9, 1.2, -1], [-1.9, 1.2, 1]], tandemroller: [[-0.4, 1.15, -1], [-0.4, 1.15, 1]], paver: [[-0.5, 1.1, -1], [-0.5, 1.1, 1]], crusher: [[0.2, 1.2, -1], [0.2, 1.2, 1]], screenplant: [[-6, 1.3, -1], [-6, 1.3, 1]],
  bowser: [[-0.1, 1.2, 1], [-0.1, 1.2, -1]]
};
const fuelRigs = {};
const _fhA = new THREE.Vector3(), _fhB = new THREE.Vector3(), _fhT = new THREE.Vector3(), _fhN = new THREE.Vector3(), _fhR = new THREE.Vector3(), _fhL = new THREE.Vector3(), _fhR2 = new THREE.Vector3();

// The nozzle: his hand closes round its origin; the spout points along +z and bends down, the hose comes in at the back (one mesh, coloured by its corners)
function fuelNozzleModel(color) {
      const U = 1.6, parts = [], c = new THREE.Color(), put = (g, col, x = 0, y = 0, z = 0, rx = 0) => { g = g.index ? g.toNonIndexed() : g; if (rx) g.rotateX(rx); g.translate(x * U, y * U, z * U); c.set(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g); };
      const cyl = (r0, r1, l) => new THREE.CylinderGeometry(r0 * U, r1 * U, l * U, 12);
      put(cyl(0.021, 0.021, 0.15), 0x1f2937, 0, 0, 0, Math.PI / 2);                         // the grip
      put(cyl(0.03, 0.03, 0.09), color, 0, 0.004, 0.11, Math.PI / 2);                       // the valve body
      put(new THREE.TorusGeometry(0.055 * U, 0.006 * U, 6, 16, Math.PI).rotateY(Math.PI / 2).rotateX(Math.PI), 0x9ca3af, 0, -0.012, 0.03);   // the guard round the lever
      put(cyl(0.0125, 0.0125, 0.08), 0xcbd5e1, 0, 0.004, 0.19, Math.PI / 2);                // the spout, and its bend
      put(cyl(0.0125, 0.0125, 0.13), 0xcbd5e1, 0, -0.021, 0.283, Math.PI / 2 + 0.42);
      put(cyl(0.017, 0.017, 0.05), 0x9ca3af, 0, 0, -0.095, Math.PI / 2);                    // the swivel the hose is on
      const n = parts.reduce((a, g) => a + g.attributes.position.count, 0), G = new THREE.BufferGeometry();
      for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } G.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
      parts.forEach(g => g.dispose());
      const mesh = new THREE.Mesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4 }));
      mesh.name = 'fuel-nozzle'; mesh.castShadow = true;
      return mesh;
    }
const FUEL_SPOUT = new THREE.Vector3(0, -0.047 * 1.6, 0.342 * 1.6);   // (its tip)

// A pump with its nozzle: home is what it stands on (the depot, the trailer), reel where the hose comes out and hook where the nozzle hangs (home's frame, units)
function fuelRig(key, home, reel, hook, out, color) {
      if (fuelRigs[key] || typeof THREE === 'undefined') return fuelRigs[key] || null;
      const H = FUEL_HOSE, g = new THREE.BufferGeometry(), idx = [], nozzle = fuelNozzleModel(color);
      for (const a of ['position', 'normal']) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array((H.n + 1) * H.m * 3), 3));
      for (let i = 0; i < H.n; i++) for (let j = 0; j < H.m; j++) { const a = i * H.m + j, b = i * H.m + (j + 1) % H.m; idx.push(a, a + H.m, b, b, a + H.m, b + H.m); }
      g.setIndex(idx);
      const hose = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
      hose.name = 'fuel-hose'; hose.castShadow = true;
      // (hung spout down, its back up: the hose falls from it)
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(out.x, out.z)));
      home.add(hose); home.add(nozzle);
      nozzle.position.copy(hook); nozzle.quaternion.copy(q);
      const rig = fuelRigs[key] = { key, home, reel, hook: hook.clone(), hookQ: q, out, nozzle, hose, round: null, busy: false };
      if (typeof chunkDynamic !== 'undefined' && chunkDynamic.add) { chunkDynamic.add(hose); chunkDynamic.add(nozzle); }
      fuelHoseShape(rig);
      return rig;
    }
// The hose along the ground from the reel to the nozzle, round the corners of the vehicle it would go through (rig.round: its box)
function fuelHoseWay(a, b, R) {
      const way = [a, b]; if (!R) return way;
      const to = p => { const dx = p.x - R.x, dz = p.z - R.z; return [dx * R.c - dz * R.s, dx * R.s + dz * R.c]; }, hits = (p, q) => {
        const [x0, z0] = to(p), [x1, z1] = to(q); let t0 = 0, t1 = 1;
        for (const [o, d, h] of [[x0, x1 - x0, R.hl - 0.02], [z0, z1 - z0, R.hw - 0.02]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o) > h) return false; continue; } const u = (-h - o) / d, v = (h - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
        return t0 < t1;
      };
      if (!hits(a, b)) return way;
      const C = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const x = i * R.hl, z = j * R.hw; return new THREE.Vector3(R.x + x * R.c + z * R.s, 0, R.z - x * R.s + z * R.c); });
      let best = null; const D = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), look = pts => { const w = [a, ...pts, b]; let d = 0; for (let i = 1; i < w.length; i++) { if (hits(w[i - 1], w[i])) return; d += D(w[i - 1], w[i]); } if (!best || d < best.d) best = { d, w }; };
      for (let i = 0; i < 4; i++) { look([C[i]]); look([C[i], C[(i + 1) % 4]]); look([C[i], C[(i + 3) % 4]]); }
      return best ? best.w : way;
    }
function fuelHoseShape(rig) {
      const H = FUEL_HOSE, h = rig.home; h.updateWorldMatrix(true, false); rig.nozzle.updateWorldMatrix(true, false);
      const a = h.localToWorld(_fhA.copy(rig.reel)), b = rig.nozzle.localToWorld(_fhB.set(0, 0, -0.12 * 1.6)), way = fuelHoseWay(a.clone(), b.clone(), rig.round);
      const len = [0]; for (let i = 1; i < way.length; i++) len.push(len[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z));
      const L = len[len.length - 1], s1 = Math.min(1, L / 4), slack = s1 * s1 * (3 - 2 * s1), fall = Math.max(0.05, Math.min(1.5, L / 2));
      const on = s => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < way.length - 1 && s > len[i]) i++; const k = (s - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return [way[i - 1].x + (way[i].x - way[i - 1].x) * k, way[i - 1].z + (way[i].z - way[i - 1].z) * k]; };
      // (the ground under it at a few places, not under every ring; hung up, a loop that stays off the ground)
      const F = 6, floor = Array.from({ length: F + 1 }, (_, i) => { const [x, z] = on(L * i / F); return choreFloor(x, z) + H.r; });
      const P = rig.pts || (rig.pts = Array.from({ length: H.n + 1 }, () => new THREE.Vector3()));
      for (let i = 0; i <= H.n; i++) {
        const k = i / H.n, s = L * k, w = Math.min(0.5, s, L - s); let x = 0, z = 0; for (let j = -2; j <= 2; j++) { const q = on(s + j * w / 2); x += q[0] / 5; z += q[1] / 5; }
        const f = k * F, fi = Math.min(F - 1, Math.floor(f)), g0 = floor[fi] + (floor[fi + 1] - floor[fi]) * (f - fi), low = g0 + (Math.max(g0, Math.min(a.y, b.y) - 0.75) - g0) * (1 - slack);
        const da = Math.max(0, 1 - s / fall), db = Math.max(0, 1 - (L - s) / fall);
        P[i].set(x, low + (a.y - low) * da * da + (b.y - low) * db * db, z);
      }
      const A = rig.hose.geometry.attributes.position, N = rig.hose.geometry.attributes.normal;
      for (const p of P) h.worldToLocal(p);
      _fhN.set(0.31, 0.2, 0.93);
      for (let i = 0; i <= H.n; i++) {
        const p = P[i]; _fhT.copy(P[Math.min(H.n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize();
        _fhN.addScaledVector(_fhT, -_fhN.dot(_fhT)); if (_fhN.lengthSq() < 1e-4) _fhN.set(_fhT.y, _fhT.z, _fhT.x).addScaledVector(_fhT, -(_fhT.y * _fhT.x + _fhT.z * _fhT.y + _fhT.x * _fhT.z)); _fhN.normalize(); _fhR.crossVectors(_fhT, _fhN);
        for (let j = 0; j < H.m; j++) { const w = j / H.m * Math.PI * 2, c = Math.cos(w), s = Math.sin(w), o = i * H.m + j, x = _fhN.x * c + _fhR.x * s, y = _fhN.y * c + _fhR.y * s, z = _fhN.z * c + _fhR.z * s; A.setXYZ(o, p.x + x * H.r, p.y + y * H.r, p.z + z * H.r); N.setXYZ(o, x, y, z); }
      }
      A.needsUpdate = N.needsUpdate = true; rig.hose.geometry.computeBoundingSphere();
    }
function fuelHoseFrame() { for (const k in fuelRigs) if (fuelRigs[k].busy) fuelHoseShape(fuelRigs[k]); }
if (typeof keloEveryFrame === 'function') keloEveryFrame(fuelHoseFrame);

// The fillers of v, the one nearest `from` first: [{ at, n (outward), cap, stand, face, d }] in the world. The neck and its cap are put on the vehicle the first time, and stay on it.
// (v: a vehicle, or the fuel trailer itself: { kind: 'bowser', mesh })
function fuelMeshOf(v) { return v.mesh || (typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]) || null; }
function fuelFillers(v, from) {
      const m = fuelMeshOf(v); if (!m) return [];
      const kind = v.kind || (vehicleTypeFor(v.name) || {}).kind, U = 1.6, list = FUEL_FILLERS[kind] || [];   // (none known: he brings it by the can)
       m.updateMatrixWorld(true);
      let F = m.userData.fuelFiller;
      if (!F) {
        const caps = m.userData.fuelFiller = F = [], size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()), far = Math.max(size.x, size.z) + 1;
        for (const [x, y, s] of list) {
          if (caps.some(c => c.s === s)) continue;
          const o = m.localToWorld(new THREE.Vector3(x * U, y * U, s * far)), d = new THREE.Vector3(0, 0, -s).transformDirection(m.matrixWorld);
          const hit = new THREE.Raycaster(o, d, 0, far + 0.4).intersectObject(m, true).find(h => { let q = h.object; while (q && q.visible) q = q.parent; return !q && h.face && !h.object.isSprite && !(h.object.material && h.object.material.transparent && !h.object.material.userData.fcamFade); });   // (see-through only for the camera, js/followcam.js: its steel is there all the same)
          if (!hit) continue;
          const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld); if (n.dot(d) > 0) n.negate(); if (n.dot(d) > -0.5) n.copy(d).negate();
          const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6, metalness: 0.3 });
          const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * U, 0.04 * U, 0.03 * U, 16, 1).rotateX(Math.PI / 2), metal), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046 * U, 0.046 * U, 0.034 * U, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.55 }));
          neck.position.z = 0.012 * U; cap.position.z = 0.036 * U; g.add(neck, cap); g.name = 'fuel-filler'; cap.name = 'fuel-cap';
          const on = m.userData.house && m.userData.house.isObject3D ? m.userData.house : m;
          g.position.copy(hit.point); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); scene.add(g); on.attach(g);
          caps.push({ s, g, cap });
        }
        if (!caps.length) delete m.userData.fuelFiller;   // (none found: looked for again the next time)
      }
      return F.map(c => {
        const at = c.g.getWorldPosition(new THREE.Vector3()), n = new THREE.Vector3(0, 0, 1).transformDirection(c.g.matrixWorld), f = Math.hypot(n.x, n.z) || 1, dx = n.x / f, dz = n.z / f, stand = { x: at.x + dx * 1.0 + dz * 0.16, z: at.z + dz * 1.0 - dx * 0.16 };
        return { ...c, at, n, stand, face: Math.atan2(-dx, -dz), d: Math.hypot(stand.x - from.x, stand.z - from.z) };
      }).sort((a, b) => a.d - b.d);
    }
// Its box on the ground, which the hose goes round
function fuelRoundBox(v) {
      const m = fuelMeshOf(v), me = v.mesh ? { cx: 0, len: 5, wid: 2.8 } : typeof parkBody === 'function' ? { ...parkBody(v, m), wid: drvSize(v, m).wid } : null, r = m.rotation.y;
      return me ? { x: m.position.x + me.cx * Math.cos(r), z: m.position.z - me.cx * Math.sin(r), c: Math.cos(r), s: Math.sin(r), hl: me.len / 2 + 0.3, hw: me.wid / 2 + 0.3 } : null;
    }
// Where he stands to take the nozzle: h its hook, o the way it faces
function fuelPumpSpot(h, o) { return { x: h.x + o.x * 0.85 + o.z * 0.3, z: h.z + o.z * 0.85 - o.x * 0.3 }; }

// --- His hands on it --------------------------------------------------------------------------------------------------
// (keloLeftHand hangs on his right: `l` of a reach is his right hand, js/kelo-ik.js)
const fuelHand = { rig: null, cap: null };
function fuelHandsAt() {
      const R = fuelHand.rig; if (!R) return null;
      R.nozzle.updateWorldMatrix(true, false); if (fuelHand.cap) fuelHand.cap.updateWorldMatrix(true, false);
      return { l: fuelHand.grip ? fuelHand.grip : R.nozzle.getWorldPosition(_fhL), r: fuelHand.cap ? fuelHand.cap.localToWorld(_fhR2.set(0, 0, 0.03)) : null };
    }
async function fuelHandThere(hand, get, ms = 1600) {
      const t0 = performance.now(), p = new THREE.Vector3();
      while (performance.now() - t0 < ms) { await keloNextFrame(); hand.updateWorldMatrix(true, false); if (hand.localToWorld(p.set(0, -KELO_PALM, 0)).distanceTo(get()) < 0.08) return true; }
      return false;
    }
// The nozzle, eased from where it is to p, q in its parent's frame
async function fuelEase(o, p, q, ms, lift = 0) {
      const p0 = o.position.clone(), q0 = o.quaternion.clone();
      await keloTween(ms, k => { const e = k * k * (3 - 2 * k); o.position.copy(p0).lerp(p, e); o.position.y += Math.sin(Math.PI * e) * lift; if (q) o.quaternion.copy(q0).slerp(q, e); });
    }
const FUEL_CARRY = { p: new THREE.Vector3(-0.36, 1.72, 0.56), q: null };   // (in his own frame)
// To p, facing face. The way there ends a little off a machine (js/scene.js walkGoalFor, up to 0.7 m): the last step in to it on his own feet where
// there is room for him, and the same step back before he walks on (fuelStepOff)
let fuelStepFrom = null;
async function fuelStep(p) {
      const b = { ...state.botPos }, d = Math.hypot(p.x - b.x, p.z - b.z); if (d < 0.05) return;
      await keloTween(250 + d * 700, k => { const e = k * k * (3 - 2 * k); state.botPos.x = b.x + (p.x - b.x) * e; state.botPos.z = b.z + (p.z - b.z) * e; state.targetPos = { ...state.botPos }; });
    }
async function fuelStepOff() { const p = fuelStepFrom; fuelStepFrom = null; if (p && Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) < 1.4) await fuelStep(p); }
// Straight back from p, as far as his walk keeps off the boxes round machines (0.8 u at the most; null: further). Sent to p itself he was led to the
// nearest corner of the bulldozer's box, 0.65 u off to the side, and gave up there
function fuelBefore(p, face) {
      for (let d = 0; d <= 0.81; d += 0.1) { const q = { x: p.x - Math.sin(face) * d, z: p.z - Math.cos(face) * d }; if (typeof worldObstacles === 'undefined' || !worldObstacles.some(o => o.hw !== undefined && obstacleProbe(o, q.x, q.z).d < KELO_RADIUS + 0.02)) return q; }
      return null;
    }
async function fuelStandAt(p, face) {
      await fuelStepOff();
      const q = fuelBefore(p, face) || p;
      if (!(await choreStand(q.x, q.z, face, 0.22))) return false;
      const d = Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z), s = typeof solidStandSpot === 'function' ? solidStandSpot(p.x, p.z, face) : p;
      if (d > 0.1 && d < 1.3 && s && Math.hypot(s.x - p.x, s.z - p.z) < 0.25) { fuelStepFrom = { ...state.botPos }; await fuelStep(s); }
      await keloTween(450, () => {});
      return Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z) < 0.45;
    }
// The whole of it: `pour` is awaited with the nozzle in the filler (`to`: which of its fillers, else the nearest). False when he could not get there (nothing was poured)
async function fuelByNozzle(rig, v, pour, say = () => {}, to = null) {
      if (!rig || rig.busy || typeof choreStand !== 'function' || typeof setKeloReach !== 'function') return false;
      const hook = () => rig.home.localToWorld(rig.hook.clone()), h = hook(), o = rig.out.clone().transformDirection(rig.home.matrixWorld);
      const byPump = fuelPumpSpot(h, o), toPump = Math.atan2(-o.x, -o.z), F = to || fuelFillers(v, byPump)[0];
      if (!F || !(await fuelStandAt(byPump, toPump))) { await fuelStepOff(); return false; }
      FUEL_CARRY.q = FUEL_CARRY.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, 0.1, 0));
      rig.busy = true; let poured = false;
      rig.round = fuelRoundBox(v);
      try {
        // the nozzle off its hook
        fuelHand.rig = rig; fuelHand.cap = null; setKeloReach(fuelHandsAt, 10 * 60000, { held: true });
        await fuelHandThere(keloLeftHand, () => rig.nozzle.getWorldPosition(new THREE.Vector3()));
        keloGroup.attach(rig.nozzle); await fuelEase(rig.nozzle, FUEL_CARRY.p, FUEL_CARRY.q, 800);
        say('over');
        if (await fuelStandAt(F.stand, F.face)) {
          // the cap: a turn, and it hangs on its strap under the filler
          const cap = F.cap, on = cap.position.clone(), off = new THREE.Vector3(), gq = F.g.getWorldQuaternion(new THREE.Quaternion()).invert();
          off.set(0.05 * 1.6, 0, 0).add(new THREE.Vector3(0, -0.1 * 1.6, 0).applyQuaternion(gq)); off.z += 0.05 * 1.6;
          fuelHand.cap = cap; await fuelHandThere(keloRightHand, () => cap.getWorldPosition(new THREE.Vector3()));
          const turn = async (a, b) => { await keloTween(900, k => { cap.rotation.z = a + (b - a) * k; }); };
          await turn(0, 4); await fuelEase(cap, off, null, 600); fuelHand.cap = null; await keloTween(300, () => {});
          // the spout in the neck
          const dir = F.n.clone().negate(); dir.y -= 0.3; dir.normalize();
          const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.42));
          const inAt = d => F.at.clone().addScaledVector(dir, d).sub(FUEL_SPOUT.clone().applyQuaternion(q));
          scene.attach(rig.nozzle); await fuelEase(rig.nozzle, inAt(-0.08), q, 700); await fuelEase(rig.nozzle, inAt(0.12), q, 350);
          await pour(); poured = true;
          await fuelEase(rig.nozzle, inAt(-0.08), q, 350); keloGroup.attach(rig.nozzle); await fuelEase(rig.nozzle, FUEL_CARRY.p, FUEL_CARRY.q, 700);
          fuelHand.cap = cap; await fuelHandThere(keloRightHand, () => cap.getWorldPosition(new THREE.Vector3()));
          await fuelEase(cap, on, null, 600); await turn(4, 0); fuelHand.cap = null; await keloTween(300, () => {});
          say('back');
        }
        for (let i = 0; i < 3 && !(await fuelStandAt(byPump, toPump)); i++);
      } finally {
        // (back on its hook; he stands before it)
        F.cap.position.set(0, 0, 0.036 * 1.6); F.cap.rotation.set(0, 0, 0);
        rig.home.attach(rig.nozzle); await fuelEase(rig.nozzle, rig.hook, rig.hookQ, 700);
        fuelHoseShape(rig); clearKeloReach(fuelHandsAt); fuelHand.rig = null; rig.round = null; rig.busy = false; await fuelStepOff();
      }
      return poured;
    }
