'use strict';
// A drive with no heading to stop at that comes within DRIVE_NEAR_UNPOSED of its goal while it is still manoeuvring
// (or on its way to a spot to turn round in) is there, and stops (js/vehicles.js waitForDriveArrival). Soak6: the
// pickup passed 1.6 u from a practice waypoint by yard B bay 1 facing away, drove off to turn round 10 u away and
// back, twice, then gave up (94 s); live repro (27.9,-1.8) -> (21.7,-5.3) facing -1.57: false after 50 s.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const RUN = posed => `(async () => {
  state.riding = 'pk'; state.ridingMode = 'land';
  state.botPos = { x: 20, z: 0 }; state.targetPos = { x: 21.6, z: 0 };
  manState.traj = { probe: true };
  manSetPoseGoal(${posed ? '{ x: 21.6, z: 0, rotY: 0 }' : 'null'});
  // (the first check runs at once: there or not yet, before any game time passes)
  let res = 'not yet'; waitForDriveArrival(20000, 4000).then(x => { res = x; });
  await Promise.resolve(); await Promise.resolve();
  manState.traj = null; manSetPoseGoal(null);
  return JSON.stringify({ res, target: state.targetPos });
})()`;

describe('a drive near its goal while manoeuvring', () => {
  it('unposed, 1.6 u off in a manoeuvre: there, stopped where it is', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(RUN(false)));
    assert.equal(r.res, true, JSON.stringify(r));
    assert.deepEqual(r.target, { x: 20, z: 0 });
  });
  it('posed (a bay with a heading): it still manoeuvres into the pose, not counted there 1.6 u off', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(RUN(true)));
    assert.equal(r.res, 'not yet', JSON.stringify(r));
    assert.deepEqual(r.target, { x: 21.6, z: 0 });
  });
});
