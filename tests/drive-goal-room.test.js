'use strict';

// A land drive to a spot with no room for the machine's body (js/vehicles.js vehicleDestination): the
// Row-Crop Tractor sent from its bay to (54.2, 1.4), 1.0 unit from the Workshop's wall (its box: centre
// (53.5, -7.1), half 8 x 7.5), got to 2.7 units of it, failed the manoeuvre and gave up its turn legs ("stuck").
// The goal is now the nearest open ground with room for half its length (any heading fits); a spot with room is
// kept as it is, and a posed stop (a parking bay, opts.rotY) is never moved.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const run1 = (posed, goal) => {
  const { run } = loadBundle();
  return JSON.parse(run(`(() => {
    worldObstacles.length = 0;
    worldObstacles.push({ x: 53.5, z: -7.1, hw: 8, hd: 7.5, rot: 0, r: Math.hypot(8, 7.5), building: true });
    groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 0.05; inWorkshopSite = () => false;
    const v = { id: 'rc', name: 'Row-Crop Tractor', kind: 'tractor', x: 24.2, z: -4.6, rotY: 0 };
    vehicleMeshes.rc = { rotation: { y: 0 }, position: { x: 24.2, z: -4.6 } };
    drvSize = () => ({ len: 7.2, wid: 3.8, half: 1.9 });
    state.vehicles = [v]; state.riding = 'rc'; state.botPos = { x: 40, z: 2 };
    const d = vehicleDestination(v, vehicleTypeFor(v.name), ${JSON.stringify(goal)}, ${posed});
    return JSON.stringify({ d, clear: obstacleClearAt(d.x, d.z, 7.2 / 2) });
  })()`));
};

describe('land drive goal with room for the machine', () => {
  it('a goal against the Workshop wall moves to open ground with room for half its length', () => {
    const r = run1(false, { x: 54.2, z: 1.4 });
    assert.equal(r.clear, true, JSON.stringify(r));
    assert.ok(Math.hypot(r.d.x - 54.2, r.d.z - 1.4) < 6, 'nearby: ' + JSON.stringify(r));
  });
  it('a goal with room is kept', () => {
    const r = run1(false, { x: 54.2, z: 12 });
    assert.deepEqual(r.d, { x: 54.2, z: 12 });
  });
  it('a posed stop (a bay) is kept', () => {
    const r = run1(true, { x: 54.2, z: 1.4 });
    assert.deepEqual(r.d, { x: 54.2, z: 1.4 });
  });
});
