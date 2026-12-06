'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('vehicle-env: vehicleTerrainFactor terrain grip, slope & shoreline physics', () => {
  it('boosts speed on paved roads, slows off-road, uphill, and in shallow shoreline water', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/motion.js']);
    const res = runInCtx(ctx, `
      state.vehicles = [{ id: 'v1', name: 'Stand-up electric scooter', kind: 'scooter' }];
      state.riding = 'v1';
      state.ridingMode = 'land';
      let mockRoad = true;
      let mockHeight = () => 0.2;
      function tripOnRoad() { return mockRoad; }
      function getIslandGroundHeight(x, z) { return mockHeight(x, z); }

      const roadFlat = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockRoad = false;
      const offRoadFlat = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockHeight = (x, z) => (z > 0 ? 0.5 : 0.2);
      const uphill = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      mockHeight = () => -0.15;
      const shallowWater = vehicleTerrainFactor({ x: 0, z: 0 }, 0);
      ({ roadFlat, offRoadFlat, uphill, shallowWater })
    `);
    assert.ok(res.roadFlat > 1.05, 'paved road should boost speed');
    assert.ok(res.offRoadFlat < 0.85, 'off-road should slow small-wheeled scooter');
    assert.ok(res.uphill < res.offRoadFlat, 'uphill should be slower than flat off-road');
    assert.ok(res.shallowWater < res.offRoadFlat, 'shallow water should add extra drag');
  });
});
