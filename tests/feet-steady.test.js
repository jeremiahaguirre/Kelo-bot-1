// BUG-268: a foot in the air never leaps and one on the ground never slips: walking, off again before he has come to rest, stopping
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function walk(speed) {
  const search = '?keloadult=1', ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    let T = 0, v = 0; const out = { step: 0, jerk: 0, slip: 0 }, was = {}; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    // (a walk of 2 s and then again and again: he stands for so many frames, and is off before or after his feet are home)
    const on = []; for (const still of [2, 5, 9, 14, 20, 60]) { for (let i = 0; i < 110 + still; i++) on.push(i < 110); }
    on.forEach((go, i) => {
      T += 1 / 60; v = go ? Math.min(${speed}, v + 0.08) : 0; state.isWalking = go; state.botPos = { x: 0, z: state.botPos.z + v / 60 };
      beginKeloPose(T); keloAnim.mode = go ? 'walk' : 'idle'; keloGroup.position.set(0, 0, state.botPos.z); keloGroup.rotation.set(0, 0, 0); finishKeloPose(T); keloGroup.updateMatrixWorld(true);
      for (const [k, h] of [['L', keloLeftFoot], ['R', keloRightFoot]]) {
        const p = h.getWorldPosition(new THREE.Vector3()), q = was[k], s = { p, down: keloIK[k].planted, d: new THREE.Vector3() };
        if (q) { s.d.subVectors(p, q.p); if (i > 20) { out.step = Math.max(out.step, s.d.length() / 0.016); out.jerk = Math.max(out.jerk, s.d.distanceTo(q.d) / 0.016); if (s.down && q.down) out.slip = Math.max(out.slip, Math.hypot(s.d.x, s.d.z) / 0.016); } }
        was[k] = s;
      } });
    return JSON.stringify(out); })()`));
}
describe('his feet as he walks and stops', () => {
  for (const [v, step, jerk] of [[0.6, 7.5, 5.5], [1.2, 10.5, 5.5], [1.8, 12, 6], [2.6, 14, 8]]) it(v + ' u/s: no leap in the air, no slip on the ground', () => {
    const r = walk(v); console.log('# FEET', v, JSON.stringify(r));
    assert.ok(r.slip < 0.5, 'a planted foot slips ' + r.slip.toFixed(1) + ' cm a frame');
    assert.ok(r.step < step && r.jerk < jerk, `a foot goes ${r.step.toFixed(1)} cm in a frame, ${r.jerk.toFixed(1)} more or less than in the one before`);
  });
});
