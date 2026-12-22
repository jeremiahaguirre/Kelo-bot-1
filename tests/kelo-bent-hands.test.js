'use strict';
// His hands go down to a low part and up again without a jump (BUG-162: js/kelo-ik.js keloIkPartWay, js/animations.js
// KELO_CALM_TOP and the step's end). Live, his palms moved 20 to 63 cm in one frame of 1/30 s: the pose was taken at
// full speed, and an arm more than half a turn from its target swung round the other way from one frame to the next.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

// steps: [seconds, h or null (stand), reach point in his frame or null, walking]; returns the most a palm moves in a frame (cm)
function run(steps) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js', 'js/basements.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0; keloIkGroundAt = (x, z, y) => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    Object.assign(indoorTrip, { active: true, site: null, pos: { x: 0, y: 0, z: 0 }, rotY: 0, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null });
    state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    const palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0)), dt = 1 / 30;
    let T = 0, n = 0, worst = 0, last = null, gap = null; const at = [];
    for (const [s, h, reach, walk] of ${JSON.stringify(steps)}) {
      indoorTrip.pose = h === null ? null : () => reachPose(h, 0.6); if (h === null) indoorTrip.crouchTarget = 0;
      if (walk) { indoorTrip.path = [{ x: 0, y: 0, z: indoorTrip.pos.z + s * 2.2 }]; indoorTrip.speed = 2.2; indoorTrip.walkStarted = Date.now(); } else indoorTrip.path = null;
      const z0 = indoorTrip.pos.z;
      if (reach) setKeloReach(() => ({ l: new THREE.Vector3(reach[0], reach[1], z0 + reach[2]), r: new THREE.Vector3(-reach[0], reach[1], z0 + reach[2]) })); else clearKeloReach(keloReach.fn);
      for (let e = 0; e < s; e += dt) {
        T += dt; n++;
        beginKeloPose(T); updateIndoorTrip(T); finishKeloPose(T); keloGroup.updateMatrixWorld(true);
        const p = [palm(keloLeftHand), palm(keloRightHand)];
        if (last && n > 20 && !state.isWalking) { const d = Math.max(p[0].distanceTo(last[0]), p[1].distanceTo(last[1])) / 1.6 * 100; if (d > worst) { worst = d; at[0] = T; } }
        last = p;
      }
      if (reach) gap = Math.min(last[0].distanceTo(new THREE.Vector3(-reach[0], reach[1], z0 + reach[2])), last[0].distanceTo(new THREE.Vector3(reach[0], reach[1], z0 + reach[2]))) / 1.6 * 100;
    }
    return JSON.stringify({ worst, at: at[0], gap });
  })()`));
}

describe('Bent pick-ups (BUG-162)', () => {
  it('down to a part on the floor and up again: his palms never move more than 9 cm in a frame', () => {
    const r = run([[1, null, null], [1.5, 0.3, null], [1.5, null, null]]);
    console.log('# BEND worst ' + r.worst.toFixed(1) + ' cm a frame at ' + r.at.toFixed(2) + ' s');
    assert.ok(r.worst < 9, r.worst + ' cm');
  });
  it('from an engine bay over his head straight down to the floor: under 20 cm a frame, and his hands get there', () => {
    const r = run([[1, null, null], [2, 2.6, [0.12, 2.6, 0.5]], [2.5, 0.35, null], [2, 0.35, [0.15, 0.45, 0.6]], [1.5, null, null]]);
    console.log('# OVERHEAD worst ' + r.worst.toFixed(1) + ' cm a frame at ' + r.at.toFixed(2) + ' s, gap ' + r.gap.toFixed(1) + ' cm');
    assert.ok(r.worst < 20, r.worst + ' cm');
    assert.ok(r.gap < 12, r.gap + ' cm from the part');
  });
  it('reaching for a machine the moment his walk ends: under 20 cm a frame', () => {
    const r = run([[1, null, null], [1.4, null, null, true], [2, 1.7, [0.2, 1.7, 0.6]], [1, null, null]]);
    console.log('# WALK worst ' + r.worst.toFixed(1) + ' cm a frame at ' + r.at.toFixed(2) + ' s');
    assert.ok(r.worst < 20, r.worst + ' cm');
  });
});
