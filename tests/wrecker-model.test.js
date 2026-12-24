'use strict';
// The heavy recovery truck (js/towtruck.js): what other scripts read from it stands where they look for it.
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function drawn() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js'], { THREE });
  runInCtx(ctx, CANVAS + `; var KELO_SIT_OFFSET = 0, vehicleGraphicsLow = () => true, miniature = (g, d) => { Object.assign(g.userData, d); return g; };`);
  for (const f of ['js/heavykit.js', 'js/heavymodels.js', 'js/towtruck.js']) loadScript(ctx, f);
  return ctx;
}
const near = (a, b, d, say) => assert.ok(a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < d), `${say}: ${a.map(v => v.toFixed(3))}, not ${b}`);

describe('the recovery truck as drawn in code', () => {
  it('its moving parts, wheels and levers are where the tow, the door and the tyres look for them', async () => {
    const r = JSON.parse(await runInCtx(drawn(), `(async () => {
      const m = wreckerModel(), u = m.userData, at = o => { const p = o.getWorldPosition(new THREE.Vector3()); return [p.x / HV_U, p.y / HV_U, p.z / HV_U]; }; m.updateMatrixWorld(true);
      const W = []; m.traverse(o => { if (Number.isFinite(o.userData.wheelRadius)) W.push([...at(o), o.userData.wheelRadius / HV_U]); });
      return JSON.stringify({ lift: at(u.lift), reach: at(u.liftReach), boom: at(u.boom), door: at(u.door), hinge: u.doorHinge, turn: u.lift.rotation.z, on: u.liftReach.parent === u.lift, W: W.sort((a, b) => b[0] - a[0] || a[2] - b[2]), L: WRECKER_LEVERS, S: WRECKER_LIFT, R: WRECKER_REACH });
    })()`));
    near(r.lift, [-4.6, 0.75, 0], 0.01, 'the wheel-lift hinge'); near(r.boom, [-1.5, 2.55, 0], 0.01, 'the boom'); near(r.door, [2.9, 0, -1.22], 0.01, 'the door'); assert.equal(r.hinge, 'front');
    assert.ok(r.on, 'the reach slides on the arm'); assert.ok(Math.abs(r.turn + r.S.stowed) < 1e-6, 'the arm is stowed'); assert.deepEqual(r.R, { in: -0.2, out: -1.4 }); assert.deepEqual(r.L, { x: -4.45, y: 1.13, z: 1.3 });
    assert.equal(r.W.length >= 4, true); near(r.W[0], [3.55, 0.55, -1.04, 0.55], 0.01, 'a front wheel'); assert.ok(r.W.some(w => Math.abs(w[0] + 2.25) < 0.01) && r.W.some(w => Math.abs(w[0] + 3.6) < 0.01), 'both back axles');
  });
});
