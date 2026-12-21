'use strict';

// The walk up to a vehicle is part of the drive (js/agent.js keloIsFree, js/vehicles.js vehDriveRunning): free time
// does not start then. Live on this branch: a free-time pick took the walk to the canoe 146 u off to the NetNode,
// and the drive said "I can't get over to the canoe" (Kelo #10's first-try "I can't get over to...").
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('not free on the way to a vehicle', () => {
  it('while driveVehicle walks him up to it, keloIsFree is false; once it is done, true', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      renderAllUI = () => {}; readyToOperate = () => true;
      state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = state.isSleeping = false;
      const v = { id: 'pk', name: 'Pickup truck', kind: 'car', x: 40, z: -30, rotY: 0, fuel: 100 };
      state.vehicles = [v]; state.riding = null; state.botPos = { x: 0, z: 0 };
      let during = null;
      waitForArrival = async () => { during = keloIsFree(); return false; };
      const before = keloIsFree();
      await driveVehicle(v, { x: 60, z: -30 }, 'test');
      return JSON.stringify({ before, during, after: keloIsFree() });
    })()`));
    assert.equal(r.before, true);
    assert.equal(r.during, false, 'free on the walk to the pickup: ' + JSON.stringify(r));
    assert.equal(r.after, true);
  });
});
