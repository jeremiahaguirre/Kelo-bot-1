'use strict';

// A boarding spot inside a round solid is not one he can stand on (js/vehicles.js boardingSpotInside). The concrete
// plant's solids are circles ({ r, plant }, js/plantsite.js aggregatePlantObstacles); boardingSpotInside counted only
// boxes (o.hw), so the climb-out (vehClimbStart 'out' to boardingSpot) could leave him inside one. Soak SEED 42
// round 8: he stood at (174.1, -62) inside two concrete-plant solids and was stuck there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('boarding spot and round solids', () => {
  it('a spot inside a circle obstacle counts as inside', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;
      worldObstacles.push({ x: 174, z: -62, r: 1.2, plant: 'batch' });
      return JSON.stringify({ inside: boardingSpotInside({ x: 174.1, z: -62 }), out: boardingSpotInside({ x: 177, z: -62 }) });
    })()`));
    assert.equal(r.inside, true);
    assert.equal(r.out, false);
  });
  it('the door side in a plant solid: he boards from the other side', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;
      var sc = { id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 21.4, z: 5, rotY: Math.PI / 2, fuel: 100 };
      state.vehicles = [sc]; state.riding = null;
      const door = boardingSpot(sc);
      worldObstacles.push({ x: door.x, z: door.z, r: 0.9, plant: 'batch' });
      const b = boardingSpot(sc);
      return JSON.stringify({ door, b, inside: boardingSpotInside(b) });
    })()`));
    assert.equal(r.inside, false, JSON.stringify(r));
    assert.ok(Math.hypot(r.b.x - r.door.x, r.b.z - r.door.z) > 1.5, 'the other side: ' + JSON.stringify(r));
  });
});
