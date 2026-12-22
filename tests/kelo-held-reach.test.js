'use strict';
// A tool carried in his hands while he walks (js/kelo-ik.js setKeloReach(fn, ms, { held: true })): the hands stay on
// it whatever clip is still playing or fading out. Live, walking between the lathe's bed and his stand with the
// gouge, a clip's 'reach' share held the weight near 0.5 and the eased target trailed the grips by up to 67 cm.
// Standing too (the idle clip's reach let go of it for 1-2 s); a clip may still lift his hands off a target that
// is not a held tool (checking a machine, waiting).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function run(walking, held = true) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // (a clip that keeps his hands only 40 % on a target)
    const clipValue = keloClipValue; keloClipValue = (ch, d) => ch === 'reach' ? 0.4 : clipValue(ch, d);
    const U = 1.6, W = o => o.getWorldPosition(new THREE.Vector3());
    state.isWalking = ${walking}; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    // (grips across his body at waist height, carried with him; each goes to the arm on its own side, keloReachSides)
    const tg = () => ({ l: new THREE.Vector3(state.botPos.x + 0.18 * U, 0.95 * U, state.botPos.z + 0.3 * U),
      r: new THREE.Vector3(state.botPos.x - 0.12 * U, 0.9 * U, state.botPos.z + 0.38 * U) });
    setKeloReach(tg, 60000, ${held} ? { held: true } : null);
    let T = 0, worst = 0;
    for (let i = 0; i < 180; i++) {
      T += 1 / 60;
      if (${walking}) state.botPos = { x: 0, z: state.botPos.z + 1.4 / 60 };
      beginKeloPose(T); keloAnim.mode = ${walking} ? 'walk' : 'idle';
      keloGroup.position.set(state.botPos.x, 0, state.botPos.z); keloGroup.rotation.set(0, 0, 0);
      finishKeloPose(T); keloGroup.updateMatrixWorld(true);
      if (i >= 90) { const t = keloReachTargets(); worst = Math.max(worst, keloIK.reachPosL.distanceTo(t.l), keloIK.reachPosR.distanceTo(t.r)); }
    }
    return JSON.stringify({ wL: keloIK.reachWL, wR: keloIK.reachWR, trail: worst / U * 100 });
  })()`));
}

describe('Held tool while walking (js/kelo-ik.js)', () => {
  it('walking: the hands stay fully on the carried tool, the target does not trail', () => {
    const r = run(true);
    console.log(`# HELD walking: weight L ${r.wL.toFixed(3)} R ${r.wR.toFixed(3)}, target trail max ${r.trail.toFixed(2)} cm`);
    assert.ok(r.wL > 0.98 && r.wR > 0.98, `weight L ${r.wL} R ${r.wR}`);
    assert.ok(r.trail < 1, `target trailed the grips by ${r.trail.toFixed(1)} cm`);
  });
  it('standing with a held tool: the hands stay on it too (live, the idle clip dropped them off the tool for 1-2 s, gap 11 -> 55 cm)', () => {
    const r = run(false);
    assert.ok(r.wL > 0.98 && r.wR > 0.98, `weight L ${r.wL} R ${r.wR}`);
  });
  it('standing, a reach that is not a held tool: a clip can still take his hands partly off', () => {
    const r = run(false, false);
    assert.ok(Math.abs(r.wR - 0.4) < 0.05, `weight R ${r.wR}`);
  });
});
