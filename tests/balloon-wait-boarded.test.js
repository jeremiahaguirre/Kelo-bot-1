'use strict';

// A balloon does not lift off while he is still climbing into the basket (js/vehicles.js driveVehicleRun,
// vehWaitBoarded; js/kelo-cab.js keloCabBoarding). Kelo #12: it rose 78 cm under him during the climb-in.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('balloon: lift-off after boarding', () => {
  it('held on the ground (landing) while he climbs in, then the burner goes on', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      setTimeout = f => { Promise.resolve().then(f); return 0; };
      renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {};
      windWillCrash = () => false; plantLoopWaypoints = () => []; vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
      waitForDriveArrival = async () => true;
      const v = { id: 'bl', name: 'Hot Air Balloon', kind: 'air', x: 0, z: 0, rotY: 0, fuel: 100 };
      const u = {}; vehicleMeshes.bl = { userData: u, rotation: { z: 0 }, children: [], traverse() {}, updateMatrixWorld() {} }; // (a bare mesh: no cab anchors, js/kelo-cab.js keloCabOf walks it)
      state.vehicles = [v]; state.riding = null; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
      const seen = []; let n = 0, liftAfter = null;
      keloCabBoarding = () => { seen.push(u.landing); return ++n <= 5; };
      waitForAltitude = async () => { if (liftAfter === null) liftAfter = { n, landing: u.landing }; };
      await driveVehicleRun(v, { x: 30, z: 0 }, 'test');
      return JSON.stringify({ seen, liftAfter, n });
    })()`));
    assert.ok(r.seen.length >= 6, JSON.stringify(r));
    assert.ok(r.seen.every(x => x === true), 'held down while boarding: ' + JSON.stringify(r.seen));
    assert.equal(r.liftAfter.landing, false, 'burner on after');
    assert.ok(r.liftAfter.n >= 6, 'lift-off waited for the climb-in');
  });
});
