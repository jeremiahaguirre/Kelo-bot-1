// Kelo-bot-1 — getting into a parked vehicle keeps its heading (js/vehicles.js driveVehicle).
// While he rides, the vehicle faces his heading (state.botRotY - pi/2, js/vehicles.js updateVehicles). Boarding set
// his position to the vehicle's but kept the way he had walked up, so the vehicle swung round in one frame as he got
// in (183 degrees for the excavator, measured live). farm.js, trips.js and workshopnorth.js already set it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('driveVehicle: boarding keeps the parked heading', () => {
  it('the vehicle faces as it was parked the moment he is riding, whichever way he walked up', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    // (the heading is read where the boarding code next updates the screen: renderAllUI once he is riding)
    runInCtx(ctx, `var atBoard = null; function renderAllUI() { if (state.riding && atBoard === null) atBoard = state.botRotY; } function renderVehicles3D() {} function scheduleReturnHome() {}`);
    const r = await runInCtx(ctx, `(async () => {
      const v = { id: 'd', name: 'A dump truck', kind: 'truck', x: 10, z: 4, rotY: -1.571, fuel: 100 };
      state.vehicles = [v];
      state.botPos = { x: 12, z: 6 }; state.botRotY = 2.9;   // (walked up from the far side)
      // (he walks up at once: the walk-up, old or new, sees him at the door)
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; };
      if (typeof keloWalkUpTo === 'function') keloWalkUpTo = async () => { state.botPos = { ...state.targetPos }; return true; };
      await driveVehicle(v, { x: 30, z: 4 }, 'test');
      return JSON.stringify({ atBoard });
    })()`);
    const { atBoard } = JSON.parse(r);
    const off = Math.atan2(Math.sin(atBoard - Math.PI / 2 - -1.571), Math.cos(atBoard - Math.PI / 2 - -1.571));
    assert.ok(Math.abs(off) < 1e-3, 'riding heading ' + atBoard.toFixed(3) + ' turns the vehicle ' + (off * 180 / Math.PI).toFixed(0) + ' degrees from where it was parked (-1.571)');
  });
});
