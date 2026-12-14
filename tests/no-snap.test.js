'use strict';

// Nothing teleports: when his walk to something gives up (blocked, as walkGiveUp in js/scene.js does: it stops him
// where he stands, which ends waitForArrival at once), nothing puts him there anyway.
const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const sleep = ms => new Promise(r => setTimeout(r, ms));
// (a regression can leave long game timers running, e.g. a 90 s drive: the file ends when its tests are done
// instead of hanging npm test)
after(() => { setTimeout(() => process.exit(process.exitCode || 0), 200).unref(); });
function makeCtx(extra = []) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/vehicles.js', ...extra], { sleep, agendaRegisterKind: () => {} });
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

  it('farmGo does not count a give-up as arriving, so farmBoard does not put him in the seat', async () => {
    const ctx = makeCtx(['js/farmdata.js', 'js/farm.js']);
    const r = await settle(ctx, `
      const v = { id: 'tr', name: 'Tractor', x: 30, z: 0, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const ok = await farmBoard(v);
      return { ok, riding: state.riding, at: [state.botPos.x, state.botPos.z] };
    `, 8000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { ok: false, riding: null, at: [0, 0] });
  });

  it('goBoating stops when he cannot get to the boat (no riding it from the shore, no boat dragged to him)', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      Object.assign(globalThis, { lakeFrozen: () => false, readyToOperate: () => true, boatOnLand: () => false, randRange: (a, b) => (a + b) / 2 });
      Object.assign(globalThis, { homeBayFor: () => null, pick: a => a[0] });
      state.diaryEntries = []; state.happiness = 50;
      const boat = { id: 'b1', kind: 'boat', name: 'Canoe', x: 5, z: 20, rotY: 0 };
      state.vehicles.push(boat);
      state.botPos = { x: -30, z: -20 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await goBoating('test');
      return { res, riding: state.riding, at: [state.botPos.x, state.botPos.z], boat: [boat.x, boat.z], diary: state.diaryEntries.length };
    `, 8000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { res: false, riding: null, at: [-30, -20], boat: [5, 20], diary: 0 });
  });

  it('pushing the plane: he is not put at the tail when he could not walk round to it', async () => {
    const ctx = makeCtx(['js/assembly.js']);
    const r = await settle(ctx, `
      globalThis.keloNextFrame = () => new Promise(r => setTimeout(r, 5));
      const v = { id: 'p1', name: 'Ultralight airplane', x: 20, z: 0, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 0, z: 10 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await pushPlane(v, { x: 24, z: 0 }, 'Pushing his airplane out of the hangar');
      return { res, at: [state.botPos.x, state.botPos.z], plane: [v.x, v.z] };
    `, 8000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { res: false, at: [0, 10], plane: [20, 0] });
  });

  it('a trailer unload he could not get to keeps the load record and the ramp up', async () => {
    const ctx = makeCtx(['js/trips.js']);
    const r = await settle(ctx, `
      const trailer = { id: 't1', name: 'Flatbed trailer', x: 30, z: 0, rotY: 0 }, cargo = { id: 'c1', name: 'Snowmobile', x: 30, z: 0, rotY: 0 };
      state.vehicles.push(trailer, cargo);
      const ts = tripStateNow(); ts.loads[trailer.id] = cargo.id;
      globalThis.getIslandGroundHeight = () => 0.5;
      let rampDown = 0; tripRampDown = (t, down) => { if (down) rampDown++; };
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await tripUnload(cargo, trailer);
      return { res, loaded: tripStateNow().loads[trailer.id] || null, rampDown, riding: state.riding, at: [state.botPos.x, state.botPos.z] };
    `, 8000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { res: false, loaded: 'c1', rampDown: 0, riding: null, at: [0, 0] });
  });
});

