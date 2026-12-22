'use strict';

// The rough lumber's way to the woodshop (js/forklift.js forkliftNorthBuildingPlan to the lumber rack's P/D on north
// floor 3). On its own: the plan takes over a minute, and runs beside tests/north-woodshop.test.js.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('rough lumber to the woodshop', () => {
  const { ctx, run } = loadBundle();
  it('the forklift gets the pallet from the hangar up the lift to the rack, and home', async () => {
    ctx.setTimeout = setTimeout;
    await run(`(async () => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      const plan = await forkliftNorthBuildingPlan(null, { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }, wsHeavyPD('woodshop').key, 'rough lumber');
      globalThis.__plan = JSON.stringify({ fail: plan.fail || null, floor: plan.floor });
    })()`);
    assert.deepEqual(JSON.parse(ctx.__plan), { fail: null, floor: 3 });
  });
});
