// Kelo-bot-1 — js/metalbench.js
// Loaded after benchtools.js. The steel bench beside his wood bench and the tube work on it: the notcher, the chop saw, the
// metal band saw's tubes, the vise with the angle grinder, and the safety glasses he puts on for all of it.
// Models: assets/models/workshop/metal-bench.glb and metal-hand-tools.glb (tools/blender/workshop/metal_bench.py, real size).
// The sizes here are that script's, in metres from the middle of the bench on the floor; its front toward +z.
const METAL_BENCH = {
  file: 'metal-bench', hand: 'metal-hand-tools', top: 0.594,
  notch: { x: -0.15, y: 0.694, z: -0.03, lever: [0.075, 0.165, -0.10], up: -0.55, down: 0.40, travel: 0.066, saw: 0.016, stand: -0.24 },
  chop: { x: -0.7625, y: 0.669, z: 0.02, pivot: [0.724, -0.185], up: -0.42, stand: -1.02 },
  vise: { x: -0.42, y: 0.749, z: 0.13, open: 0.022, stand: -0.28 },
  grinder: { p: [-0.28, 0.673, -0.13], disc: 0.0575 }, glasses: [0.42, -0.095, 0.69]   // (units from the middle of the wood bench's top: they hang on its front edge by their arms)
};
const TUBE_R = 0.0143, TUBE_WALL = 0.0024;   // 1-1/8 in tube, 0.095 in wall
Object.assign(BENCH_TOOLS, {
  notch: { verbs: ['notch'], re: /notcher/i, make: () => metalTubeMake([[-0.18, 0.18]]), at: 'notch', grips: [[-0.10, 0, 0], [0.10, 0, 0]], stroke: metalNotch, start: metalNotchStart, release: metalRelease },
  grind: { verbs: ['notch', 'cut'], re: /angle grinder/i, make: () => metalTubeMake([[-0.18, 0.18]]), at: 'vise', grips: [[-0.10, 0, 0], [0.10, 0, 0]], stroke: metalGrind, start: metalGrindStart, release: metalRelease },
  chop: { verbs: ['cut'], re: /chop ?saw|cut-?off saw/i, make: () => metalTubeMake([[-0.30, 0], [0.001, 0.11], [0.112, 0.221]]), at: 'chop', grips: [[-0.17, 0, 0], [0.09, 0, 0]], stroke: metalCut, start: metalCutStart, release: metalRelease },
  tubesaw: { verbs: ['cut'], re: /metal.*band ?saw/i, make: () => metalTubeMake([[-0.30, 0], [0.001, 0.11], [0.112, 0.221]]), at: 'saw', grips: [[-0.17, 0, 0], [0.09, 0, 0]], stroke: metalCut, start: metalCutStart, release: metalRelease }
});

// --- The tube --------------------------------------------------------------------------------------------------------
// One open tube along x from a to b. userData.ends[0 | 1]: a function (y, z) -> how far that end is cut back; redraw() after a change
function metalTubeGeo(a, b) {
      const N = 32, g = new THREE.BufferGeometry(), rows = 8, pos = new Float32Array((N + 1) * rows * 3), uv = new Float32Array((N + 1) * rows * 2), idx = [];
      for (let r = 0; r < rows; r += 2) for (let i = 0; i < N; i++) { const p = r * (N + 1) + i, q = p + N + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
      const ends = [null, null], Ro = TUBE_R, Ri = TUBE_R - TUBE_WALL;
      const redraw = () => {
        // rows in pairs: the outside, the right rim, the inside, the left rim
        const row = (k, end, R) => { for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, y = R * Math.cos(t), z = R * Math.sin(t), c = ends[end] ? ends[end](y, z) : 0, n = (k * (N + 1) + i); pos[n * 3] = end ? b - c : a + c; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; uv[n * 2] = i / N; uv[n * 2 + 1] = end; } };
        row(0, 0, Ro); row(1, 1, Ro); row(2, 1, Ro); row(3, 1, Ri); row(4, 1, Ri); row(5, 0, Ri); row(6, 0, Ri); row(7, 0, Ro);
        g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
      };
      redraw();
      g.userData = { ends, redraw };
      return g;
    }
let metalTubeLook = null;
// A tube in pieces: the first is the stock, the rest come off it as he cuts (node.userData.pieces)
function metalTubeMake(spans) {
      const g = new THREE.Group();
      if (!metalTubeLook) { metalTubeLook = benchMat(0xd0d6da, 0.36, 0.45); metalTubeLook.name = 'steel'; if (typeof finishMaterial === 'function') finishMaterial(metalTubeLook, 'metal'); metalTubeLook.userData.shared = true; }
      g.userData.pieces = spans.map(([a, b], i) => {
        const n = new THREE.Group(), m = new THREE.Mesh(metalTubeGeo(i ? (a - b) / 2 : a, i ? (b - a) / 2 : b), metalTubeLook);
        m.castShadow = true; m.userData.sharedMat = true; n.add(m); n.position.x = i ? (a + b) / 2 : 0; n.position.y = TUBE_R; g.add(n);
        n.userData.home = n.position.clone(); n.userData.tube = m.geometry.userData; n.userData.half = (b - a) / 2;
        return n;
      });
      return g;
    }

// --- The bench with its machines -------------------------------------------------------------------------------------
// into the group js/benchtools.js benchMachinesBuild makes (units, at the bench's middle); the moving parts are there from the start,
// their shapes as soon as the model has loaded
function metalBenchBuild(g, plain) {
      const M = METAL_BENCH, r = new THREE.Group(), parts = {};
      r.scale.setScalar(WOOD_U); r.name = 'metalBench'; g.add(r);
      const at = (name, x, y, z, to = r) => { const o = parts[name] = new THREE.Group(); o.position.set(x, y, z); to.add(o); return o; };
      const N = M.notch, C = M.chop, V = M.vise;
      at('notch_carriage', N.x, N.y + 0.045, N.z); at('notch_saw', 0, 0, 0, parts.notch_carriage); at('notch_clamp', N.x, N.y + 0.014, 0.085);
      at('notch_lever', N.x + N.lever[0], N.y + N.lever[1], N.z + N.lever[2]).rotation.x = N.up; at('lever_mark', 0, 0, 0.255, parts.notch_lever);
      at('chop_arm', C.x, C.pivot[0], C.pivot[1]).rotation.x = C.up; at('chop_disc', 0, C.y + 0.1575 - C.pivot[0], C.z - C.pivot[1], parts.chop_arm); at('chop_mark', 0, C.y + 0.3125 - C.pivot[0], C.z + 0.195 - C.pivot[1], parts.chop_arm);
      at('vise_jaw', V.x, V.y, V.z + V.open); at('vise_screw', 0, 0.686 - V.y, 0.05, parts.vise_jaw);
      const G = at('grinder', ...M.grinder.p); G.rotation.set(-Math.PI / 2, 0, 0); at('grinder_disc', 0, 0, 0, G);
      metalGlb(M.file, s => { ['notch_carriage', 'notch_saw', 'notch_clamp', 'notch_lever', 'chop_arm', 'chop_disc', 'vise_jaw', 'vise_screw'].forEach(n => metalDress(parts[n], s, n + '_mesh')); metalDress(r, s, 'bench_fixed'); if (plain) { g.remove(plain); plain.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } });
      metalGlb(M.hand, s => { metalDress(G, s, 'grinder_mesh'); metalDress(parts.grinder_disc, s, 'grinder_disc_mesh'); });
      return { r, parts, notch: { m: r, parts }, chop: { m: r, parts }, vise: { m: r, parts } };
    }
function metalGlb(file, then) {
      if (typeof wshGlb !== 'function') return;
      const rec = wshGlb(file);
      if (rec.scene) then(rec.scene); else if (rec.promise) rec.promise.then(s => { if (s) then(s); });
    }
// The Workshop's own finish for steel and black plastic; the model's other colours are linear and say so (js/lighting.js: else they are
// darkened twice)
function metalMat(m) {
      const w = typeof woodGlbMat === 'function' ? woodGlbMat(m) : m;
      if (w === m && !(m.defines && 'KELO_LINEAR_COLORS' in m.defines)) { m.defines = { ...m.defines, KELO_LINEAR_COLORS: '' }; m.needsUpdate = true; }
      return w;
    }
// The named mesh of the model (one object, a mesh a material) into its part, in the part's own frame
function metalDress(part, src, name) {
      const o = src.getObjectByName(name);
      if (!o) return;
      const c = o.clone(true);
      c.traverse(q => { delete q.userData.name; if (q.isMesh) { q.castShadow = q.receiveShadow = true; q.userData.sharedGeometry = true; q.material = metalMat(q.material); } });
      part.add(c);
    }

// --- Safety glasses: off the wood bench, onto his face, and back ----------------------------------------------------------
let metalGlasses = null;   // { o, on }
function metalGlassesReady() {
      if (metalGlasses || typeof workBenchGroup === 'undefined' || !workBenchGroup) return metalGlasses;
      const rec = typeof wshGlb === 'function' ? wshGlb(METAL_BENCH.hand) : null;
      if (!rec || !rec.scene) return null;
      const o = new THREE.Group();
      metalDress(o, rec.scene, 'glasses_frame'); metalDress(o, rec.scene, 'glasses_lens');
      o.traverse(m => { if (m.isMesh && m.material.transparent) { m.castShadow = false; m.material.depthWrite = false; } });
      metalGlasses = { o, on: false };
      metalGlassesDown();
      return metalGlasses;
    }
function metalGlassesDown() {
      const G = metalGlasses, p = METAL_BENCH.glasses;
      workBenchGroup.add(G.o); G.o.position.set(p[0], WORK_BENCH.top + p[1], p[2]); G.o.rotation.set(0, 0, 0); G.o.scale.setScalar(WOOD_U); G.on = false;
    }
const METAL_FACE = [0, 0.30, 0.352];   // (in his head's frame)
async function metalGlassesGo(on) {
      const G = metalGlassesReady();
      if (!G || G.on === on || !keloHead) return;
      // (away from the bench, a job cut short: they are laid back as he leaves)
      if (Math.hypot(state.botPos.x - WORK_BENCH.x, state.botPos.z - WORK_BENCH.z) > 1.3) { if (!on) metalGlassesDown(); return; }
      const c = workBenchTopCenter(), rest = new THREE.Vector3(c.x + METAL_BENCH.glasses[0], c.y + METAL_BENCH.glasses[1], c.z + METAL_BENCH.glasses[2]), face = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), qf = new THREE.Quaternion(), l = new THREE.Vector3(), r = new THREE.Vector3(), side = new THREE.Vector3();
      let k = on ? 0 : 1;
      const where = () => { keloHead.updateWorldMatrix(true, false); keloHead.localToWorld(face.fromArray(METAL_FACE)); keloHead.getWorldQuaternion(qf); const e = k * k * (3 - 2 * k); p.lerpVectors(rest, face, e); p.y += 0.10 * Math.sin(Math.PI * e); q.copy(qr).slerp(qf, e); };
      // (by the bridge in his right hand, the left one on the bench's edge)
      const reach = () => { where(); side.set(0, 0.10, 0.03).applyQuaternion(q); r.copy(p).add(side); l.set(c.x - 0.26, c.y + 0.02, c.z + 0.44); return { l, r }; };
      const J = { hands: reach, lean: 1 }, put = () => { where(); G.o.position.copy(p); G.o.quaternion.copy(q); G.o.scale.setScalar(WOOD_U); };
      setKeloReach(reach, 60000, { held: true });
      metalReachNow = J;
      try {
        await benchHandsOn(J, 2600);
        scene.attach(G.o);
        J.live = true;
        const t0 = performance.now(), ms = 1500;
        for (;;) { const e = Math.min(1, (performance.now() - t0) / ms); k = on ? e : 1 - e; J.lean = 1 - 0.5 * k; put(); if (e >= 1) break; await keloNextFrame(); }
        if (on) { keloHead.add(G.o); G.o.position.fromArray(METAL_FACE); G.o.quaternion.identity(); G.o.scale.setScalar(WOOD_U); G.on = true; } else metalGlassesDown();
      } finally { clearKeloReach(reach); metalReachNow = null; }
    }
let metalReachNow = null;   // his hands at the glasses: js/benchtools.js benchToolPose bends his back for it

// --- At work ---------------------------------------------------------------------------------------------------------
const metalEase = e => { e = Math.max(0, Math.min(1, e)); return e * e * (3 - 2 * e); }, metalPart = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
const _mbP = new THREE.Vector3(), _mbQ = new THREE.Vector3();
const metalSpan = J => Math.max(20, J.total || 60);
// The piece with its middle line at (x, y, z) of the bench, turned by yaw
function metalAt(J, x, y, z, yaw = 0) { J.mach.m.updateWorldMatrix(true, false); woodToolAt(J.tool, J.mach.m.localToWorld(_mbP.set(x, y - TUBE_R, z)), yaw); }
// Which of his hands is where, changed over in a moment when the work comes to its next part
function metalHands(J, phase, lever, near) { if (!J.live || J.phase === phase) return; J.phase = phase; J.change(() => { J.lever = lever; J.near = near; }); }

// The notcher: the tube's far end under the hole saw, his left hand on the tube, his right on the lever. One end, the tube turned
// end for end, the other end.
function metalNotch(J, t) {
      const N = METAL_BENCH.notch, P = J.mach.parts, u = Math.min(1, t / metalSpan(J)), S = J.tool.userData.pieceTube || (J.tool.userData.pieceTube = metalPiecesOf(J)[0].userData);
      const second = u > 0.5, k = second ? metalPart(u, 0.56, 0.97) : metalPart(u, 0.03, 0.44);
      // (down to the steel, through it slowly with the lever eased off now and then, and up)
      const cut = k < 0.1 ? metalEase(k / 0.1) * 0.44 : k < 0.9 ? 0.44 + 0.56 * (k - 0.1) / 0.8 - 0.05 * Math.max(0, Math.sin(k * 34)) * (1 - k) : 1 - metalEase((k - 0.9) / 0.1);
      const d = J.letGo ? J.depth * (1 - J.letGo) : cut; J.depth = J.letGo ? J.depth : d;
      const turn = metalEase(metalPart(u, 0.47, 0.53)), off = Math.sin(Math.PI * metalPart(u, 0.455, 0.545)), half = S.half;
      metalAt(J, N.x, N.y + 0.10 * off, N.z + half + 0.16 * off, -Math.PI / 2 + Math.PI * turn);
      P.notch_carriage.position.y = N.y + 0.045 - N.travel * d; P.notch_lever.rotation.x = N.up + (N.down - N.up) * d; P.notch_clamp.position.y = N.y + 0.014 + 0.03 * metalEase(off * 3);
      const on = k > 0.02 && k < 0.98 && !J.letGo; if (on) P.notch_saw.rotation.y = t * 22;
      // the end as far as the teeth are through it: the round of the saw comes out of it
      const low = 0.045 - N.travel * d, deep = S.deep || (S.deep = [9, 9]), e = second ? 1 : 0;
      if (k > 0 && low < deep[e] - 0.0004 && low < TUBE_R) {
        deep[e] = low;
        S.tube.ends[e] = (y, z) => (y > deep[e] && Math.abs(z) < N.saw ? Math.sqrt(N.saw * N.saw - z * z) : 0);
        S.tube.redraw();
      }
      metalSparks(null);
      if (u > 0.45 && u < 0.55) metalHands(J, 1, null, null); else metalHands(J, second ? 2 : 0, P.lever_mark, [second ? -0.07 : 0.07, 0.02, 0]);
    }
function metalPiecesOf(J) { let a = null; J.tool.traverse(o => { if (!a && o.userData.pieces) a = o.userData.pieces; }); return a; }
async function metalNotchStart(J) { J.live = true; await metalClamp(J); }
async function metalCutStart(J) { J.live = true; }
async function metalClamp(J) { J.phase = -1; metalNotch(J, 0); await benchWait(500); await benchHandsOn(J, 1200); }

// The chop saw and the metal band saw: two lengths off the stock. The tube is fed to its mark, cut through, the piece laid aside,
// the stock fed on; at the end both pieces go with it.
function metalCut(J, t) {
      const chop = J.kind === 'chop', u = Math.min(1, t / metalSpan(J)), P = J.mach.parts, pc = metalPiecesOf(J), L = 0.111;
      const D = chop ? METAL_BENCH.chop : { x: 0.05, y: BENCH_MACH.saw.table + TUBE_R, z: BENCH_MACH.saw.z };
      const i = u < 0.46 ? 0 : 1, w = u >= 0.92 ? 1 : i ? metalPart(u, 0.46, 0.92) : metalPart(u, 0, 0.46), e = metalPart(w, 0.12, 0.78), off = pc[2 - i], done = metalPart(u, 0.92, 1);
      const feed = i ? L * metalEase(metalPart(w, 0, 0.12)) : 0, thru = chop ? 0 : e < 0.88 ? 0.05 * (1 - e / 0.88) : 0, through = J.through || (J.through = [0, 0]);
      const back = chop ? 0 : 0.05 * metalEase(metalPart(w, 0.86, 1));
      metalAt(J, D.x - L + feed, D.y, D.z - 0.017 * (chop ? 0 : 1) + thru + back, 0);
      if (chop) {
        const d = e < 0.12 ? metalEase(e / 0.12) * 0.62 : e < 0.85 ? 0.62 + 0.38 * (e - 0.12) / 0.73 : 1 - metalEase((e - 0.85) / 0.15);
        J.depth = J.letGo ? J.depth : d; P.chop_arm.rotation.x = METAL_BENCH.chop.up * (1 - (J.letGo ? J.depth * (1 - J.letGo) : d));
        if (e > 0 && e < 1) P.chop_disc.rotation.x = t * 40;
        metalSparks(e > 0.12 && e < 0.84 && !J.letGo ? J.mach.m.localToWorld(_mbQ.set(D.x, D.y, D.z)) : null, 0, -0.2, -1);
      } else { J.mach.wheel.rotation.y = t * 14; }
      // the cut piece: off to the right in his hand, down on the table, and at the end both up against the stock again
      if (e >= (chop ? 0.86 : 0.9)) through[i] = 1;
      [0, 1].forEach(n => {
        const o = pc[2 - n], h = o.userData.home, aside = n < i ? 1 : n === i && through[n] ? metalEase(metalPart(w, 0.80, 0.97)) : 0;
        const X = J.mach.m.localToWorld(_mbQ.set(D.x + 0.055 + (chop ? 0.10 : 0.05), D.y, D.z + (chop ? 0.035 : 0.045) + 0.032 * (1 - n))); J.tool.updateWorldMatrix(true, false); J.tool.worldToLocal(X);
        o.position.lerpVectors(h, X, aside); o.position.y += 0.03 * Math.sin(Math.PI * aside);
        if (done > 0) { const q = metalEase(done); X.copy(o.position); o.position.lerpVectors(X, _mbP.set(0.062, TUBE_R + 0.0005, n ? 0.0145 : -0.0145), q); }
      });
      // his left hand on the stock; the right on the saw's handle, or pushing the end of the tube, or on the piece
      const near = [-0.17, 0.02, 0];
      if (chop && w > 0.06 && w < 0.79 && u < 0.92) metalHands(J, i * 3, P.chop_mark, near);
      else metalHands(J, i * 3 + (w < 0.5 ? 1 : 2) + (u >= 0.92 ? 9 : 0), pc[u >= 0.92 ? 1 : 2 - i], near);
    }

// The angle grinder: the tube shut in the vise, the grinder off the bench in both hands, its disc into the tube's end pass after pass
function metalGrind(J, t) {
      const V = METAL_BENCH.vise, P = J.mach.parts, G = P.grinder, S = metalPiecesOf(J)[0].userData, u = Math.min(1, t / metalSpan(J));
      metalAt(J, V.x + 0.05, V.y, V.z, 0);
      if (!J.live) { P.vise_jaw.position.z = V.z + V.open; return; }
      const shut = J.letGo ? metalEase((J.letGo - 0.6) / 0.4) : 1 - metalEase(metalPart(u, 0, 0.05)); P.vise_jaw.position.z = V.z + V.open * shut; P.vise_screw.rotation.z = shut * 9;
      if (u < 0.055 && !J.letGo) { metalHands(J, 0, P.vise_screw, [-0.13, 0.01, 0]); return; }
      // (up off the bench, over to the tube's end, and back at the end)
      const R = METAL_BENCH.grinder, held = J.letGo ? J.held2 * (1 - metalEase(J.letGo / 0.6)) : Math.min(metalEase(metalPart(u, 0.09, 0.13)), 1 - metalEase(metalPart(u, 0.95, 0.985)));
      if (!J.letGo) J.held2 = held;
      const work = metalPart(u, 0.13, 0.95), pass = held >= 1 && !J.letGo, tip = V.x + 0.05 + S.half, depth = 0.013 * work, sweep = Math.sin(t * 1.7) * 0.012, press = pass ? 0.5 + 0.5 * Math.cos(t * 0.55) : 0, lift = pass ? 0.022 * (1 - metalEase(press * 4)) : 0.022;
      const wx = tip + R.disc - depth + lift, wy = V.y, wz = V.z + sweep * (pass ? 1 : 0);
      G.position.set(R.p[0] + (wx - R.p[0]) * held, R.p[1] + (wy - R.p[1]) * held + 0.13 * Math.sin(Math.PI * held), R.p[2] + (wz - R.p[2]) * held);
      _mgQ0.setFromEuler(_mgE.set(-Math.PI / 2, 0, 0)); _mgQ1.setFromEuler(_mgE.set(0, Math.PI, 0)); G.quaternion.copy(_mgQ0).slerp(_mgQ1, held);
      if (held > 0.9) P.grinder_disc.rotation.z = -t * 45;
      if (pass && depth > (S.deep || 0) + 0.0003) { S.deep = depth; const Rd = R.disc; S.tube.ends[1] = y => Math.max(0, S.deep - (Rd - Math.sqrt(Rd * Rd - y * y))); S.tube.redraw(); }
      metalSparks(pass && lift < 0.002 ? J.mach.m.localToWorld(_mbQ.set(tip - depth, wy, wz)) : null, 0.25, -1, 0.35);
      if (u > 0.985 && !J.letGo) metalHands(J, 2, null, null); else metalHands(J, 1, 'grinder', null);
    }
const _mgQ0 = new THREE.Quaternion(), _mgQ1 = new THREE.Quaternion(), _mgE = new THREE.Euler();
async function metalGrindStart(J) { J.live = true; J.phase = -1; }
// both hands on the grinder (js/benchtools.js J.hands asks): the side handle and the body
function metalGrinderHands(J, l, r) { const G = J.mach.parts.grinder; G.updateWorldMatrix(true, false); G.localToWorld(l.set(-0.005, 0.085, -0.045)); G.localToWorld(r.set(-0.17, 0.0, -0.045)); }
// Stopped, at the end or half way: the saw up off the work, the grinder laid down, his hands back to the piece
async function metalRelease(J) {
      const t0 = performance.now(), t = (t0 - J.t0) / 1000, ms = J.kind === 'grind' ? 1400 : 400, T = BENCH_TOOLS[J.kind];
      J.pose = null;
      for (let k = 0; k < 1;) { k = Math.min(1, (performance.now() - t0) / ms); J.letGo = Math.max(0.001, k); T.stroke(J, t); await keloNextFrame(); }
      metalSparks(null);
      J.live = false; J.letGo = 0;
      if (J.lever) { J.change(() => { J.lever = J.near = null; }); await benchWait(500); }
    }
// A few sparks thrown along (dx, dy, dz) from the cut (null: none)
let metalSparkObj = null;
function metalSparks(at, dx = 0, dy = 0, dz = 1) {
      if (!at) { if (metalSparkObj) metalSparkObj.visible = false; return; }
      const n = 28;
      if (!metalSparkObj) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); metalSparkObj = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9, depthWrite: false })); metalSparkObj.frustumCulled = false; metalSparkObj.userData.sparks = true; scene.add(metalSparkObj); }
      const a = metalSparkObj.geometry.attributes.position, now = performance.now() / 1000;
      for (let i = 0; i < n; i++) { const s = (i * 0.618) % 1, life = 0.28 + 0.2 * s, q = ((now + s * 7) / life) % 1, v = 1.3 + 1.2 * ((i * 0.377) % 1), sx = (((i * 0.731) % 1) - 0.5) * 0.5, sy = (((i * 0.459) % 1) - 0.4) * 0.5; [q, Math.min(1, q + 0.09)].forEach((p, e) => a.setXYZ(i * 2 + e, (dx + sx) * v * p * life, (dy + sy) * v * p * life - 2.4 * (p * life) ** 2, (dz + sx * 0.4) * v * p * life)); }
      a.needsUpdate = true; metalSparkObj.position.copy(at); metalSparkObj.visible = true;
    }
