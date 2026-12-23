'use strict';

// A control in use takes his hand off the wheel (js/cabs.js cabHandWay): it goes over to it, and back, as an arm does. Set
// there at once, it went 32 cm in one frame in the low-loader's cab (BUG-195).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('../node_modules/three');
const { createGameContext, runInCtx, loadScript } = require('./harness');

describe('a hand between the wheel and a control', () => {
  it('goes over and back in a few tenths of a second, along with the vehicle, never in one frame', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
    loadScript(ctx, 'js/cabs.js');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const m = new THREE.Group(), h = { k: 0 }, out = new THREE.Vector3(), V = (x, y, z) => new THREE.Vector3(x, y, z); let L = null, most = 0; const at = [];
      for (let i = 0; i < 60; i++) {
        m.position.x = i * 0.3; m.updateMatrixWorld(true);
        const wheel = m.localToWorld(V(0.5, 1, 0)), lever = m.localToWorld(V(0.3, 0.6, 0.6)), q = cabHandWay(h, wheel, i >= 5 && i < 30 ? lever : null, m, 1000 / 30, out);
        const own = m.worldToLocal(q.clone()); if (L) most = Math.max(most, own.distanceTo(L) / 1.6 * 100); L = own; at.push([own.distanceTo(V(0.5, 1, 0)), own.distanceTo(V(0.3, 0.6, 0.6))]);
      }
      return JSON.stringify({ most, start: at[4][0], on: at[25][1], back: at[59][0], none: cabHandWay({}, null, null, m, 16, out), only: cabHandWay({}, null, V(1, 2, 3), m, 16, out).toArray().map(x => +x.toFixed(6)) });
    })()`));
    assert.ok(r.most < 6, 'cm in a frame: ' + r.most);
    assert.ok(r.start < 1e-6 && r.on < 1e-6 && r.back < 1e-6, JSON.stringify(r));
    assert.equal(r.none, null);
    assert.deepEqual(r.only, [1, 2, 3]);
  });
});
