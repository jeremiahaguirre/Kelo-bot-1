'use strict';
// His foot on a machine's foot switch (js/kelo-ik.js keloFootOn, js/additive.js wshFootOn: the waterjet): the nearer foot goes to it, eased, the
// ball of it on the pedal, the other one stays where it stands, and it comes back to its own spot.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function run() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  return JSON.parse(runInCtx(ctx, `(() => {
    buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    const P = new THREE.Vector3(-0.17, 0.05, 0.34), at = f => f.getWorldPosition(new THREE.Vector3()), rows = []; let T = 0, was = null, jump = 0;
    const go = n => { for (let i = 0; i < n; i++) { T += 1 / 60; beginKeloPose(T); keloAnim.mode = 'idle'; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); finishKeloPose(T); keloGroup.updateMatrixWorld(true); const a = at(keloRightFoot), b = at(keloLeftFoot); if (was) jump = Math.max(jump, was[0].distanceTo(a), was[1].distanceTo(b)); was = [a, b]; } return was.map(v => v.toArray()); };
    const rest = go(120); jump = 0; keloFootOn.fn = () => P; const on = go(60), side = keloFootOn.side; keloFootOn.fn = null; const back = go(60);
    return JSON.stringify({ rest, on, back, side, jump, toe: KELO_IK.toe, w: keloFootOn.w });
  })()`));
}

describe('his foot on a foot switch', () => {
  it('one foot goes to it and back, without a jump, the other stands', () => {
    const r = run(), i = r.on.map((p, k) => Math.hypot(p[0] - r.rest[k][0], p[2] - r.rest[k][2])).indexOf(Math.max(...r.on.map((p, k) => Math.hypot(p[0] - r.rest[k][0], p[2] - r.rest[k][2])))), D = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
    assert.ok(Math.abs(r.on[i][0] + 0.17) < 0.03 && Math.abs(r.on[i][2] - (0.34 - 0.8 * r.toe)) < 0.03, 'ankle ' + r.on[i]);
    assert.ok(D(r.on[1 - i], r.rest[1 - i]) < 0.02, 'the other foot'); assert.ok(D(r.back[i], r.rest[i]) < 0.02, 'back ' + r.back[i]); assert.equal(r.w, 0);
    assert.ok(r.jump < 0.03, 'in one frame ' + r.jump);
  });
});
