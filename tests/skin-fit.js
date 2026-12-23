'use strict';
// Measures how his skins fit him while he moves (used by tests, and by hand: node tests/skin-fit.js [skin id]).
// Every skin is worn by the real rig (js/kelo-body.js, js/skins.js) through the real pose code (js/animations.js, kelo-mocap.js,
// kelo-clips.js): standing, walking, sitting, crouching, kneeling, reaching and arms overhead, on a flat floor.
// clip: how deep a point of the skin's own parts goes into a part of him it does not hang on (head, torso, arms, legs), in cm.
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })();`;
function skinRig() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `
    var T = 0, now = 0; performance.now = () => now;
    scene = new THREE.Scene(); keloFloorAt = () => 0;
    Math.random = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    function wear(id) { if (typeof keloGroup !== 'undefined' && keloGroup) scene.remove(keloGroup); buildKelo1Character3D({ skin: id, detached: true }); scene.add(keloGroup); }
    function frame(z, mode, act) {
      T += 1 / 60; now += 1000 / 60; state.riding = null; state.isWalking = mode === 'walk'; state.botPos = { x: 0, z };
      keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0); beginKeloPose(T); keloAnim.mode = mode; if (act) keloAction(act); finishKeloPose(T);
    }
    // his poses, sampled once on Classic: [name, joint rotations, hips]
    function takePoses() {
      const out = [], take = n => out.push([n, KELO_JOINTS.map(([, g]) => g().rotation.toArray().slice(0, 3)), keloBody.position.toArray(), keloGroup.position.y, [keloLeftHand.userData.grip, keloRightHand.userData.grip], Math.abs(keloLeftLeg.rotation.x - keloRightLeg.rotation.x), Math.min(...[keloLeftHand, keloRightHand].map(h => { h.updateWorldMatrix(true, false); return h.matrixWorld.elements[13]; })), keloLeftLeg.position.x - (keloLeftLeg.userData.hipX === undefined ? keloLeftLeg.position.x : keloLeftLeg.userData.hipX)]);
      wear('classic'); let z = 0;
      const rest = () => { for (let i = 0; i < 150; i++) frame(z, 'idle'); };
      rest(); take('stand');
      for (let i = 0; i < 210; i++) { z += 2.4 / 60; frame(z, 'walk'); if (i > 90 && i % 6 === 0) take('walk'); }
      rest(); for (let i = 0; i < 200; i++) { z += 6 / 60; frame(z, 'walk'); if (i > 100 && i % 6 === 0) take('run'); }
      for (const [n, a, len] of [['sit', 'sit', 360], ['crouch', 'inspect', 300], ['kneel', 'plant', 300], ['up', 'celebrate', 180]]) { rest(); for (let i = 0; i < len; i++) { frame(z, 'other', a); if (i > 20 && i % 12 === 0) take(n); } for (let i = 0; i < 200; i++) frame(z, 'idle'); }
      rest(); keloClipShot('pickHigh'); for (let i = 0; i < 100; i++) { frame(z, 'idle'); if (i % 8 === 0) take('reach'); }
      return out;
    }
    // the parts of him: turned shapes [profile, across, deep] on their joints, a point's depth in them
    function hisParts(R) {
      const S = R.S, cap = (rt, rb, len, off) => ({ p: keloCapsuleProfile(rt, rb, len, 0.008).map(([r, y]) => [r, y + off]), sx: 1, sz: 1 }), A = S.arm, G = S.leg, o = [];
      if (S.torso.profile) o.push(['torso', R.body, { p: R.torsoProfile, sx: R.TSX, sz: R.TSZ }]);
      if (S.head.profile) o.push(['head', R.head, { p: R.headProfile, sx: R.HSX, sz: R.HSZ }]);
      for (const s of ['l', 'r']) o.push([s + ' upper arm', R[s + 'Arm'], cap(A.upper[0], A.upper[1], KELO_UPPER_ARM - 0.03, -0.02)], [s + ' forearm', R[s + 'Elbow'], cap(A.fore[0], A.fore[1], KELO_FOREARM - 0.05, -0.025)],
        [s + ' thigh', R[s + 'Leg'], cap(G.thigh[0], G.thigh[1], KELO_THIGH - 0.04, -0.02)], [s + ' shin', R[s + 'Knee'], cap(G.shin[0], G.shin[1], KELO_SHIN - 0.08, -0.04)]);
      return o;
    }
    function clipOf(id, poses) {
      wear(id); const R = keloSkinRig, his = hisParts(R), bones = Object.fromEntries(['body', 'head', 'lArm', 'rArm', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lLeg', 'rLeg', 'lKnee', 'rKnee', 'lFoot', 'rFoot'].map(k => [k, R[k]]));
      const own = new Map(Object.entries(bones).map(([k, b]) => [b, k])), mine = [], stock = new Set();
      wearStock(R, stock); keloGroup.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let b = o.parent, skin = false; for (; b && !own.has(b); b = b.parent) if (b.userData.keloSkin) skin = true; if (b && (skin || o.userData.moving || (o.parent !== b && stock.has(o)))) mine.push([o, own.get(b)]); });
      const worst = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4();
      for (const [name, j, hips, , , , , aside] of poses) {
        KELO_JOINTS.forEach(([, g], k) => g().rotation.set(...j[k])); keloBody.position.set(...hips); keloHipsAt(keloLeftLeg, keloRightLeg, aside); now += 137;
        if (keloSkinBuilt.update) keloSkinBuilt.update(); keloGroup.updateMatrixWorld(true);
        for (const [part, joint, L] of his) for (const [o, on] of mine) {
          if (bones[on] === joint) continue;
          M.copy(joint.matrixWorld).invert().multiply(o.matrixWorld); const P = o.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 900)), y0 = L.p[0][1], y1 = L.p[L.p.length - 1][1];
          for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(M); if (v.y <= y0 || v.y >= y1) continue; const d = Math.min(keloProfileR(L.p, v.y) - Math.hypot(v.x / L.sx, v.z / L.sz), v.y - y0, y1 - v.y); if (d <= 0) continue; const key = on + ' in ' + part, w = worst.get(key); if (!w || d > w[0]) worst.set(key, [d, name]); }
        }
      }
      return [...worst].map(([k, [d, n]]) => ({ what: k, cm: +(d / 1.6 * 100).toFixed(1), pose: n })).sort((a, b) => b.cm - a.cm);
    }
    // meshes an old-style skin hung straight on a joint (not in a "skin" group)
    function wearStock(R, set) { Object.values(R.fx || {}).forEach(f => f && f.traverse && f.traverse(o => set.add(o))); }
  `);
  return { ctx, run: s => runInCtx(ctx, s) };
}
module.exports = { skinRig };
if (require.main === module) {
  const R = skinRig(); R.run('var POSES = takePoses()');
  if (process.argv[2] === '--poses') {   // one of each for the picture script (scripts/skin-sheets.cjs): the longest step, the highest hands, else the last
    const P = JSON.parse(R.run('JSON.stringify(POSES)')), out = {};
    for (const n of new Set(P.map(p => p[0]))) { const L = P.filter(p => p[0] === n), by = n === 'walk' || n === 'run' ? 5 : n === 'up' || n === 'reach' ? 6 : 0, b = by ? L.reduce((a, c) => c[by] > a[by] ? c : a) : L[L.length - 1]; out[n] = { j: b[1], body: b[2], dy: b[3], grip: b[4], hips: b[7] }; }
    require('node:fs').writeFileSync(require('node:path').join(__dirname, '..', 'scripts', 'skin-poses.json'), JSON.stringify(out, (k, v) => typeof v === 'number' ? +v.toFixed(4) : v) + '\n'); process.exit(0);
  }
  for (const id of process.argv[2] ? process.argv[2].split(',') : R.run('KELO_SKINS.map(s => s.id)')) console.log(id.padEnd(16), JSON.parse(R.run(`JSON.stringify(clipOf('${id}', POSES))`)).filter(c => c.cm >= 1).slice(0, 5).map(c => `${c.what} ${c.cm} (${c.pose})`).join(', ') || 'clear');
}
