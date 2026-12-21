'use strict';

// A balloon uses propane by the time it is up, not by how far the wind carried it (js/vehicles.js
// balloonPropaneUnits). By distance at 0.9 % a unit, a 70 s drift of 160 u emptied a full tank ("coughed and
// stopped. Out of propane", Kelo #12's probe flights with v.fuel = 100).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('balloon propane by time aloft', () => {
  it('a 70 s flight that drifted 160 u uses a few percent, and the pickup still burns by distance', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {}; windWillCrash = () => false; plantLoopWaypoints = () => []; vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
      const fly = async (name, kind) => {
        const v = { id: name, name, kind, x: 0, z: 0, rotY: 0, fuel: 100 };
        state.vehicles = [v]; state.riding = null; state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
        waitForDriveArrival = async () => { state.botPos = { x: 160, z: 0 }; keloSim.step += 70 * 60; return true; };
        await driveVehicleRun(v, { x: 160, z: 0 }, 'test');
        return v.fuel;
      };
      return JSON.stringify({ balloon: await fly('Hot Air Balloon', 'air'), pickup: await fly('Pickup truck', 'car'), pickupRate: fuelPerUnit({ name: 'Pickup truck', kind: 'car' }), said: state.speechBubble });
    })()`));
    assert.ok(r.balloon > 95 && r.balloon < 99, 'balloon propane left ' + r.balloon);
    // (by distance at its real-size rate, js/vehicles.js VEHICLE_FUEL: 160 u takes 160 times its rate)
    assert.ok(Math.abs(r.pickup - (100 - 160 * r.pickupRate)) < 1e-3, 'the pickup driven 160 u still burns by distance: ' + r.pickup);
  });
  it('a full load lasts about 1.7 world hours aloft', () => {
    const { run } = loadBundle();
    const pct = run(`(() => { const v = { name: 'Hot Air Balloon', kind: 'air' }; return balloonPropaneUnits(v, 1.7 * 3600000 * WORLD_DAY_MS / 86400000) * fuelPerUnit(v); })()`);
    assert.ok(Math.abs(pct - 100) < 0.5, String(pct));
  });
});
