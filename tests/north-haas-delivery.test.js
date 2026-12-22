'use strict';

// The forklift brings a pallet to the Haas mills' P/Ds in the north building's real, built shell (js/forklift.js
// forkliftNorthBuildingPlan / forkliftNorthDownPlan on every wall, column, machine and the jib's pillar): the VS-1's
// beside the main aisle on floor 1, the VS-3's just inside its bay, forks first from the end of the aisle.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('north building: the forklift reaches the Haas mills', () => {
  for (const [key, machine] of [['A1', 'taurus'], ['A2', 'haasvs1'], ['A3', 'haasvs3']]) {
    it(`P/D ${key} (${machine}): there, set down, home; and a part from it to the hangar`, async () => {
      const { ctx, run } = loadReal();
      ctx.setTimeout = setTimeout;
      const r = JSON.parse(await run(`(async () => {
        workshopTrip.floor = 1;
        // (the doors on the way open for it by their sensors)
        WS_DOOR_LIST.forEach(d => { d.open = 1; d.want = 1; wsDoorPose(d); });
        const park = FORKLIFT_CHARGER.park, pd = northBuildingPD().find(p => p.key === ${JSON.stringify(key)});
        vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
        const v = { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY };
        const up = await forkliftNorthBuildingPlan(null, v, pd.key, 'steel plate');
        const down = up.fail ? {} : await forkliftNorthDownPlan(null, v, pd.key, 'machined part');
        const S = WORKSHOP_SITE, w = northBuildingToWorld(pd.x, pd.z);
        return JSON.stringify({ machine: pd.machine, fail: up.fail || null, off: up.drop ? Math.hypot(S.x + up.drop.x - w.x, S.z + up.drop.z - w.z) : null, down: down.fail || null, legs: (up.legs || []).length });
      })()`));
      assert.equal(r.machine, machine);
      assert.equal(r.fail, null);
      assert.ok(r.off < 0.35, `set down ${r.off} from the P/D`);
      assert.equal(r.down, null);
    });
  }
});
