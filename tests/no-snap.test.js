'use strict';

// Nothing teleports: when his walk to something gives up (blocked, as walkGiveUp in js/scene.js does: it stops him
// where he stands, which ends waitForArrival at once), nothing puts him there anyway.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const sleep = ms => new Promise(r => setTimeout(r, ms));
function makeCtx(extra = []) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/vehicles.js', ...extra], { sleep });
  runInCtx(ctx, `
    var getAnalyticalGroundHeight = () => 0.5;
    var townBuildingAt = () => false;
    var mapLayoutCovers = () => false;
    var keloRoadAt = () => ({ through: false });
    var onRunwayReserve = () => false;
    var PATH_MIN_X = -120, PATH_MAX_X = 120, PATH_MIN_Z = -60, PATH_MAX_Z = 60;
    function renderVehicles3D() {}
    function savePersistentBrainState() {}
    state.vehicles = [];
    state.riding = null;
    state.speechBubble = '';
    state.botPos = { x: 0, z: 0 };
    state.targetPos = { x: 0, z: 0 };
    function renderAllUI() {}
    // The frame loop's walk, with every path blocked: wherever he is sent, he gives up where he stands (walkGiveUp)
    var blockedWalks = 0, walkBlocked = false;
    var walkBlocker = setInterval(() => {
      if (walkBlocked && (state.targetPos.x !== state.botPos.x || state.targetPos.z !== state.botPos.z)) {
        blockedWalks++;
        state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      }
    }, 20);
  `);
  return ctx;
}
// Runs the code in the game, at most ms; the result comes back as plain JSON (or 'still waiting')
const settle = async (ctx, code, ms = 3000) => {
  const r = await runInCtx(ctx, `Promise.race([(async () => { ${code} })(), new Promise(r => setTimeout(() => r('still waiting'), ${ms}))]).then(x => JSON.stringify(x))`);
  runInCtx(ctx, 'clearInterval(walkBlocker); walkBlocked = false;');
  return JSON.parse(r);
};

describe('no-snap: he is never put across a gap he did not walk', () => {
  it('waitForArrival reports false when the walk gave up on the way, true when he is there', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 20, z: 0 };
      const p = waitForArrival(5000);
      state.targetPos = { x: 0, z: 0 };        // walkGiveUp: stopped where he stands
      const gaveUp = await p;
      state.targetPos = { x: 0.2, z: 0 };
      const there = await waitForArrival(5000);
      return { gaveUp, there };
    `);
    assert.deepEqual(r, { gaveUp: false, there: true });
  });

  it('driveVehicle with a blocked walk does not mount him (no jump into the seat)', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      const v = { id: 'veh-test', name: 'Stand-up electric scooter', x: -4.2, z: -10.8, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 1.7, z: 6.4 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await driveVehicle(v, { x: 10, z: 10 }, 'test');
      return { res, riding: state.riding, at: [state.botPos.x, state.botPos.z], v: [v.x, v.z], blockedWalks };
    `);
    assert.notEqual(r, 'still waiting', 'driveVehicle mounted him and drove off (it should have given up)');
    assert.equal(r.riding, null);
    assert.deepEqual(r.at, [1.7, 6.4], 'he must stay where his walk stopped');
    assert.deepEqual(r.v, [-4.2, -10.8], 'the scooter stays where it was');
    assert.equal(r.res, false);
    assert.ok(r.blockedWalks >= 1);
  });

  it('a trip caller (tripBoard) does not snap him into a seat after walkGiveUp', async () => {
    const ctx = makeCtx(['js/trips.js']);
    const r = await settle(ctx, `
      const v = { id: 'veh-truck', name: 'Pickup truck', x: 30, z: 0, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      // (tripGoTo keeps trying for up to 45 s: here it has its one try and stops)
      const goTo = tripGoTo;
      tripGoTo = (p, ms) => goTo(p, 1);
      const res = await tripBoard(v, 'test');
      return { res, riding: state.riding, at: [state.botPos.x, state.botPos.z] };
    `, 8000);
    assert.notEqual(r, 'still waiting');
    assert.equal(r.riding, null);
    assert.deepEqual(r.at, [0, 0]);
    assert.equal(r.res, false);
  });

  it('keloGoTo walks the gap (or gives up); only a step under 1 u is taken in place', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      walkBlocked = true;
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      const far = await keloGoTo({ x: 12, z: 0 }, 500, 2);
      const farAt = [state.botPos.x, state.botPos.z];
      const near = await keloGoTo({ x: 0.5, z: 0.5 });
      return { far, farAt, near, nearAt: [state.botPos.x, state.botPos.z] };
    `);
    assert.deepEqual(r, { far: false, farAt: [0, 0], near: true, nearAt: [0.5, 0.5] });
  });
});
