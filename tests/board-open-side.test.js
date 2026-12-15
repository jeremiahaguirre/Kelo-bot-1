'use strict';

// He boards from the side of the vehicle that is open ground (js/vehicles.js boardingSpot), and he is at its
// door only when he stands there (keloAtVehicle). Soak SEED 42: the e-scooter's dock stands against the cafe,
// its door side was inside the building, arrivalRadius counted that reached at the building's door, and he was
// put on the deck 6.8 u away (kelo-drawn-jump 6.7 u, three times).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  // a building box west of the scooter: x 14..20, z 2..8
  worldObstacles.length = 0;
  worldObstacles.push({ x: 17, z: 5, hw: 3, hd: 3, rot: 0, building: true });
  var sc = { id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 21.4, z: 5, rotY: Math.PI / 2, fuel: 100 };
  state.vehicles = [sc];
`;

describe('boarding from the open side', () => {
  it('the door side inside a building: he boards from the other side, 1.9 u out', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${SETUP}
      const b = boardingSpot(sc), inside = boardingSpotInside(b);
      return JSON.stringify({ b, inside, d: Math.hypot(b.x - sc.x, b.z - sc.z), plainInside: boardingSpotInside({ x: 19.5, z: 5 }) });
    })()`));
    assert.equal(r.plainInside, true, 'the driver side (19.5, 5) is inside the box');
    assert.equal(r.inside, false, JSON.stringify(r));
    assert.ok(r.b.x > 21.4, 'east of the scooter: ' + JSON.stringify(r.b));
    assert.ok(Math.abs(r.d - 1.9) < 0.01, String(r.d));
  });
  it("standing at the building's door is not being at the scooter", () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${SETUP}
      arrivalRadius = () => 7;   // (a target inside a building: reached at its door)
      state.riding = null; state.botPos = { x: 14.4, z: 6.4 };
      const far = keloAtVehicle(sc);
      const b = boardingSpot(sc); state.botPos = { x: b.x + 0.3, z: b.z };
      return JSON.stringify({ far, near: keloAtVehicle(sc) });
    })()`));
    assert.equal(r.far, false, '6.8 u away is not at the door');
    assert.equal(r.near, true);
  });
});
