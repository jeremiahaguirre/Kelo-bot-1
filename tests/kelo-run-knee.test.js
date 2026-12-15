'use strict';
// Running, each foot lands and pushes off with the knee as captured (js/kelo-ik.js keloApplyIK, the walk and run
// cycles of js/kelo-mocap.js). The cycle counts a foot as planted while its captured ankle is still above the floor
// at the start and the end of a stance; pulled to the floor there, the leg could not reach and went straight for a
// frame at each running touchdown and toe-off (0.5-0.6 rad in one frame and back), then folded as his hips came down.
// Measured on flat ground at a walk and at running speeds, adult proportions: no planted knee straightening for a
// single frame, and the sole on the floor in every stance.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function run(speed) {
  const search = '?keloadult=1';
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const W = o => o.getWorldPosition(new THREE.Vector3()), U = 1.6;
    let T = 0; const F = [];
    state.isWalking = true; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    // (speeding up over a second, then 5 s at the speed; the last 2 s are measured)
    for (let i = 0; i < 360; i++) {
      T += 1 / 60; const v = Math.min(${speed}, ${speed} * i / 60);
      state.botPos = { x: 0, z: state.botPos.z + v / 60 };
      beginKeloPose(T); keloAnim.mode = 'walk';
      keloGroup.position.set(state.botPos.x, 0, state.botPos.z); keloGroup.rotation.set(0, 0, 0);
      finishKeloPose(T); keloGroup.updateMatrixWorld(true);
      const ph = keloAnim.ikPhase, st = u => ph && u < ph.sf ? u / ph.sf : -1;
      if (i >= 240) F.push({ knee: [keloLeftKnee.rotation.x, keloRightKnee.rotation.x], stance: [st(ph.uL), st(ph.uR)],
        sole: [W(keloLeftFoot).y - KELO_IK.ankle, W(keloRightFoot).y - KELO_IK.ankle].map(y => y / U * 100) });
    }
    // (a planted leg's knee: straighter for one frame than both frames round it; the swing leg's own reach forward
    // before it lands is as captured and not counted)
    let spike = { rad: 0, at: -1 };
    for (let i = 1; i < F.length - 1; i++) for (const s of [0, 1]) {
      if (F[i].stance[s] < 0) continue;
      const d = Math.min(F[i - 1].knee[s], F[i + 1].knee[s]) - F[i].knee[s];
      if (d > spike.rad) spike = { rad: d, at: i };
    }
    // each whole stance in the window: the lowest the sole gets (it must reach the floor)
    let reach = 0;
    for (const s of [0, 1]) { let lo = null; F.forEach((f, i) => { if (f.stance[s] >= 0) lo = lo === null ? Math.abs(f.sole[s]) : Math.min(lo, Math.abs(f.sole[s]));
      else if (lo !== null) { if (F[0].stance[s] < 0 || i > 20) reach = Math.max(reach, lo); lo = null; } }); }
    return JSON.stringify({ spike, reach, stanceKnee: Math.max(...F.flatMap(f => [0, 1].filter(s => f.stance[s] >= 0).map(s => f.knee[s]))) });
  })()`));
}

describe('Running touchdown and toe-off (js/kelo-ik.js on the captured run)', () => {
  for (const speed of [1.5, 4, 5, 7, 9]) it(speed + ' units/s: no one-frame straightening of a planted knee, the sole on the floor in every stance', () => {
    const r = run(speed);
    console.log(`# RUN ${speed} u/s: planted knee straightened for one frame ${r.spike.rad.toFixed(2)} rad, sole lowest in a stance up to ${r.reach.toFixed(1)} cm, stance knee max ${r.stanceKnee.toFixed(2)} rad`);
    assert.ok(r.spike.rad < 0.1, `a planted knee straightened ${r.spike.rad.toFixed(2)} rad for one frame (frame ${r.spike.at})`);
    assert.ok(r.reach < 1, `in a stance the sole came no closer than ${r.reach.toFixed(1)} cm to the floor`);
  });
});
