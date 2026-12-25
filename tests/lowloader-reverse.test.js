'use strict';
// Backing a low-loader straight: the driver counter-steers (js/lowloader.js lowloaderFrame), so the trailer comes
// back in line over about a trailer length of travel. A fold of 0.15 rad must be nearly gone after 42 units of
// straight reverse (on the old Math.exp(back / Lt) it only cancelled the push geometry and stayed at ~0.148).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');

function reverse(startYaw, dist) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js']);
  runInCtx(ctx, `globalThis.HV_U = 1.6; function renderAllUI() {} function showToast() {} function savePersistentBrainState() {} function getIslandGroundHeight() { return 0; }`);
  loadScript(ctx, 'js/towtruck.js');
  loadScript(ctx, 'js/maintenance.js');
  loadScript(ctx, 'js/lowloader.js');
  return runInCtx(ctx, `
    state.vehicles = [{ id: 'R', kind: 'lowloader', x: 0, z: 0, rotY: 0, trailerYaw: ${startYaw} }];
    var m = { position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: { trailer: { rotation: { y: 0 } }, chains: { visible: false } } };
    vehicleMeshes.R = m;
    lowloaderFrame();
    // straight back along the tractor's heading (rotation.y = 0: forward is +x), 0.1 unit a frame
    for (let s = 0; s < ${dist} / 0.1; s++) { m.position.x -= 0.1; lowloaderFrame(); }
    state.vehicles[0].trailerYaw;
  `);
}

describe('low-loader reversing straight', () => {
  it('brings a 0.15 rad fold back in line over 42 units', () => {
    const yaw = reverse(0.15, 42);
    assert.ok(Math.abs(yaw) < 0.02, 'trailer yaw after 42 u of reverse: ' + yaw);
  });
  it('does not grow a straight trailer while reversing', () => {
    assert.equal(Math.abs(reverse(0, 20)), 0);
  });
});
