'use strict';
// Standing and stepping round to face a new way (js/kelo-mocap.js keloMcTurnYaw): if the way to face moves back
// behind him while he turns (an indoor walk ends facing one way, then face() turns him the other), he turns
// toward it from where he is. Live he went on to the end of the old turn, about 1 rad away, then all the way
// back, about 3 s.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

// seq: [frame, way to face]; returns his heading every frame
// (walk: from which frame he is on his way along an indoor path)
function run(seq, walk = 1e9) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botRotY = 0;
    let T = 0; const out = [], S = ${JSON.stringify(seq)};
    for (let i = 0; i < 300; i++) {
      T += 1 / 60;
      for (const [f, y] of S) if (i === f) state.botRotY = y;
      if (i >= ${walk}) { state.isWalking = true; state.botPos.x += 0.04; } beginKeloPose(T); keloAnim.mode = state.isWalking ? 'walk' : 'idle'; keloGroup.rotation.y = state.botRotY;
      finishKeloPose(T);
      out.push(keloAnim.yaw);
    }
    return JSON.stringify(out);
  })()`));
}

describe('Stepping round to face a new way (js/kelo-mocap.js)', () => {
  it('a way to face that moves back behind him mid-turn: he turns toward it from where he is, smoothly', () => {
    const y = run([[5, 1.5], [12, -0.6]]);
    const away = Math.max(...y.slice(12)), step = Math.max(...y.slice(1).map((v, i) => Math.abs(v - y[i])));
    const at = y.findIndex((v, i) => i > 12 && Math.abs(v + 0.6) < 0.01);
    console.log(`# TURN BACK: furthest the old way after the change ${away.toFixed(2)} rad, faces it after ${((at - 12) / 60).toFixed(2)} s, largest step ${step.toFixed(3)} rad/frame`);
    assert.ok(away < 0.3, `went on ${away.toFixed(2)} rad the old way`);
    assert.ok(at > 0 && at - 12 < 90, `faced the new way after ${((at - 12) / 60).toFixed(2)} s`);
    assert.ok(step < 0.12, `a jump of ${step.toFixed(3)} rad in one frame`);
  });
  it('a way to face that moves further the same way stretches the turn', () => {
    const y = run([[5, 1.5], [12, 2.5]]);
    assert.ok(Math.abs(y[299] - 2.5) < 0.01 && Math.max(...y) < 2.52, `ends at ${y[299].toFixed(2)}, max ${Math.max(...y).toFixed(2)}`);
  });
  it('a turn made longer near its end, and off he walks: no whirling round and round (BUG-331)', () => {
    const y = run([[5, 1.2], [40, 3.0]], 46), step = Math.max(...y.slice(1).map((v, i) => Math.abs(v - y[i])));
    assert.ok(Math.max(...y) < 3.3, `turned on to ${Math.max(...y).toFixed(2)} rad`); assert.ok(step < 0.13, `${step.toFixed(3)} rad in one frame`);
    assert.ok(Math.abs(y[299] - 3) < 0.02, `ends at ${y[299].toFixed(2)}`);
  });
});
