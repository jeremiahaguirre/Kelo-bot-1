'use strict';

// BUG-652: the dump truck was driven home without a heading, came into its bay in the Machine Park aslant, met the excavator's boom and was left there crooked.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const game = () => createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/machinepark.js']);
const home = (kind, name, x, z) => {
  const ctx = game();
  runInCtx(ctx, `renderAllUI = renderVehicles3D = () => {}; readyToOperate = () => true; keloIsFree = () => true; canDriveWay = async () => true; went = null;
    v = { id: 'v', name: '${name}', kind: '${kind}', x: ${x}, z: ${z}, rotY: 0 }; state.vehicles = [v]; bay = homeBayFor(v);
    driveVehicle = async (q, to, label, opts) => { went = opts || null; Object.assign(q, { x: to.x, z: to.z, rotY: opts && opts.rotY !== undefined ? opts.rotY : 2.4 }); return true; };`);
  return runInCtx(ctx, `returnVehicleHome(v).then(r => JSON.stringify({ r, went, bay, rotY: v.rotY }))`).then(JSON.parse);
};

describe('the dump truck home to its bay in the Machine Park', () => {
  it('goes straight in, nose first', async () => {
    const q = await home('truck', 'A dump truck', 72, -60);
    assert.equal(q.r, true);
    assert.equal(q.bay.x, 73.6, 'its own bay');
    assert.ok(q.went && Math.abs(Math.cos(q.went.rotY - q.bay.rotY) + 1) < 1e-9, `the heading ${JSON.stringify(q.went)}`);
  });
  it('from behind the row, or into another bay, as before', async () => {
    assert.equal((await home('truck', 'A dump truck', 60, -178)).went, null);
    assert.equal((await home('grader', 'A motor grader with a 14 ft moldboard', 72, -60)).went, null);
  });
});
