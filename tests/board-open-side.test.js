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
  // (live, SEED 42 trial 2026-12-16: the scooter's dock (21.4, 5) has the cafe on its east side and a bench and a post
  // on its west side; both sides were "inside", the door spot (19.5, 5.06) was kept, his walk ended 1.01 u from it
  // between the bench and the post (18.9, 4.25), 2.61 u from the scooter, and keloAtVehicle said no three times:
  // "I can't get over to the Stand-up electric scooter from here")
  it('both sides blocked: the nearest spot he can stand on, within reach of it', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;
      worldObstacles.push({ x: 26, z: 5, hw: 3.5, hd: 4, rot: 0, building: true });   // the cafe, x 22.5..29.5
      worldObstacles.push({ x: 19.8, z: 4.6, hw: 0.24, hd: 0.24, rot: 0 });             // a post
      worldObstacles.push({ x: 17.6, z: 6, hw: 2.16, hd: 0.88, rot: 0 });                // a bench
      var sc = { id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 21.4, z: 5, rotY: Math.PI / 2, fuel: 100 };
      state.vehicles = [sc]; state.riding = null;
      const b = boardingSpot(sc), inside = boardingSpotInside(b);
      state.botPos = { x: b.x, z: b.z };
      return JSON.stringify({ b, inside, dV: Math.hypot(b.x - sc.x, b.z - sc.z), dDoor: Math.hypot(b.x - 19.5, b.z - 5), at: keloAtVehicle(sc) });
    })()`));
    assert.equal(r.inside, false, 'a spot he can stand on: ' + JSON.stringify(r));
    assert.ok(r.dV <= 3.2, 'within his reach of the scooter: ' + r.dV);
    assert.ok(r.dDoor <= 1.25, 'next to the door spot: ' + r.dDoor);
    assert.equal(r.at, true);
  });
  // (live 2026-12-16: js/boarding.js turns every land vehicle's spot to the door side pushed out past half its
  // width, whatever the base chose; with a mesh the scooter's spot was the door side between the bench and the post)
  it('with its mesh (js/boarding.js): the open side, not the blocked door side', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;
      worldObstacles.push({ x: 19.8, z: 4.6, hw: 0.24, hd: 0.24, rot: 0 });             // a post
      worldObstacles.push({ x: 17.6, z: 6, hw: 2.16, hd: 0.88, rot: 0 });                // a bench
      var sc = { id: 'sc', name: 'Stand-up electric scooter', kind: 'scooter', x: 21.4, z: 5, rotY: Math.PI / 2, fuel: 100 };
      const m = new THREE.Group(); m.userData.seat = { x: 0, z: 0 }; vehicleMeshes.sc = m;
      state.vehicles = [sc]; state.riding = null;
      const b = boardingSpot(sc);
      return JSON.stringify({ b, inside: boardingSpotInside(b), dV: Math.hypot(b.x - sc.x, b.z - sc.z) });
    })()`));
    assert.equal(r.inside, false, JSON.stringify(r));
    assert.ok(r.b.x > 21.4, 'the open east side: ' + JSON.stringify(r.b));
    assert.ok(r.dV <= 3.2, String(r.dV));
  });
});
