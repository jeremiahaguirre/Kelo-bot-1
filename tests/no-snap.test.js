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
    // (walkMoves: a plain walker, 1 u per tick straight at the target; blockedAt: targets near these points give up)
    var blockedWalks = 0, walkBlocked = false, walkMoves = false, blockedAt = [];
    var walkBlocker = setInterval(() => {
      const t = state.targetPos, p = state.botPos;
      if (t.x === p.x && t.z === p.z) return;
      if (walkBlocked || blockedAt.some(b => Math.hypot(t.x - b.x, t.z - b.z) < b.r)) {
        blockedWalks++;
        state.targetPos = { x: p.x, z: p.z };
        return;
      }
      if (walkMoves) {
        const d = Math.hypot(t.x - p.x, t.z - p.z), k = Math.min(1, 1 / d);
        state.botPos = { x: p.x + (t.x - p.x) * k, z: p.z + (t.z - p.z) * k };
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

  it('farmGo on its own: a walk that gives up is not arriving (false), a real arrival is true', async () => {
    const ctx = makeCtx(['js/farmdata.js', 'js/farm.js']);
    const r = await settle(ctx, `
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const blocked = await farmGo({ x: 20, z: 0 }, 5000);
      const blockedAt = [state.botPos.x, state.botPos.z];
      walkBlocked = false; walkMoves = true;
      const walked = await farmGo({ x: 5, z: 0 }, 5000);
      return { blocked, blockedAt, walked };
    `, 9000);
    assert.deepEqual(r, { blocked: false, blockedAt: [0, 0], walked: true });
  });

  it('keloAtVehicle: at the door or closer than the door counts; a few units off does not', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      const v = { id: 'v1', name: 'Pickup truck', x: 0, z: 0, rotY: 0 };
      const b = boardingSpot(v), door = Math.hypot(b.x, b.z);
      const at = (x, z) => { state.botPos = { x, z }; return keloAtVehicle(v); };
      return { door: +door.toFixed(2), atDoor: at(b.x, b.z), nearDoor: at(b.x + 0.5, b.z), closer: at(b.x * 0.5, b.z * 0.5), off: at(b.x * 2.5 + 1, b.z * 2.5 + 1), far: at(10, 10) };
    `);
    assert.equal(r.atDoor, true); assert.equal(r.nearDoor, true); assert.equal(r.closer, true);
    assert.equal(r.off, false); assert.equal(r.far, false);
  });

  it('driveVehicle reports false when the drive stopped well short of where it was going', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      const v = { id: 'veh-t', name: 'Stand-up electric scooter', x: 2, z: 0, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos };
      walkMoves = true; blockedAt = [{ x: 30, z: 0, r: 1 }];
      const res = await driveVehicle(v, { x: 30, z: 0 }, 'test');
      return { res, v: [Math.round(v.x), Math.round(v.z)] };
    `, 9000);
    assert.notEqual(r, 'still waiting');
    assert.equal(r.res, false);
  });

  it('turnPlaneTo: nothing turns and he is not put at the tail when he could not walk round to it', async () => {
    const ctx = makeCtx(['js/assembly.js']);
    const r = await settle(ctx, `
      globalThis.keloNextFrame = () => new Promise(r => setTimeout(r, 5));
      const v = { id: 'p1', name: 'Ultralight airplane', x: 20, z: 0, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 0, z: 10 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await turnPlaneTo(v, 1.0, 'Lining his airplane up on the strip');
      return { res, at: [state.botPos.x, state.botPos.z], rotY: v.rotY };
    `, 8000);
    assert.deepEqual(r, { res: false, at: [0, 10], rotY: 0 });
  });

  it('runDirectTrip with no trailer: he cannot reach it, so nothing moves him and the trip is not credited', async () => {
    const ctx = makeCtx(['js/trips.js']);
    const r = await settle(ctx, `
      const v = { id: 'sm', name: 'Snowmobile', x: 30, z: -1.9, rotY: 0 };
      state.vehicles.push(v);
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const goTo = tripGoTo; tripGoTo = (p, ms) => goTo(p, 1);
      const res = await runDirectTrip({ vehicle: v, key: 'snowmobile', route: [{ x: 40, z: -1.9 }], dest: { label: 'up to the snow' } });
      return { res, riding: state.riding, at: [state.botPos.x, state.botPos.z] };
    `, 9000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { res: false, riding: null, at: [0, 0] });
  });

  it('out on the lake with the dock blocked he rows to the nearest shore and steps out onto dry ground', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      globalThis.getAnalyticalGroundHeight = (x, z) => (z > 10 ? WATER_LEVEL - 3 : WATER_LEVEL + 1);   // lake to the south of z = 10
      const boat = { id: 'b2', kind: 'boat', name: 'Canoe', x: 0, z: 20, rotY: 0 };
      state.vehicles.push(boat);
      state.botPos = { x: 0, z: 20 }; state.targetPos = { ...state.botPos };
      walkMoves = true; blockedAt = [{ x: 50, z: 8.6, r: 2 }];
      const ok = await boatRowAshore(boat, { x: 50, z: 8.6 });
      return { ok, riding: state.riding, dry: getAnalyticalGroundHeight(state.botPos.x, state.botPos.z) > WATER_LEVEL, boatWet: getAnalyticalGroundHeight(boat.x, boat.z) < WATER_LEVEL || Math.abs(boat.z - 10) < 3.5 };
    `, 12000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { ok: true, riding: null, dry: true, boatWet: true });
  });

  it('road paving: no hot mix is used and nothing is counted when the paver could not be reached', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/postoffice.js', 'js/vehicles.js', 'js/roadworks.js'], { sleep, setInterval: () => 0, clearInterval: () => {}, HMA_TONNES: 10 });
    const r = await runInCtx(ctx, `(async () => {
      Object.assign(globalThis, { renderAllUI() {}, renderVehicles3D() {}, savePersistentBrainState() {} });
      state.vehicles = []; state.riding = null; state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 };
      const paver = { id: 'pv', name: 'Asphalt paver', x: 40, z: 0, rotY: 0 }, truck = { id: 'tk', name: 'Dump truck', x: 42, z: 0, rotY: 0 };
      state.vehicles.push(paver, truck);
      let used = 0;
      rwGearOwned = k => (k === 'paver' ? paver : k === 'truck' ? truck : null);
      rwEdit = () => ({ x: 0, z: 0, toX: 50, toZ: 0, width: 6 });
      rwNeeds = () => ({ hma: 100 });
      hasItem = () => true; hotMixName = () => 'Hot mix asphalt'; useUpItem = () => { used++; };
      rwSay = () => {}; rwWatch = () => () => {}; rwTipTruck = async () => {};
      // (every walk gives up at once)
      waitForArrival = async () => { state.targetPos = { ...state.botPos }; return false; };
      const t = { id: 'j1', title: 'My road', data: { hmaDone: 0 } };
      const res = await RW_STEP_RUN.pave(t);
      return JSON.stringify({ res, used, hmaDone: t.data.hmaDone, at: [state.botPos.x, state.botPos.z] });
    })()`);
    assert.deepEqual(JSON.parse(r), { res: 'unreachable', used: 0, hmaDone: 0, at: [0, 0] });
  });

  it('wading into the lake does not clear the flag of a job that took him over meanwhile', async () => {
    const ctx = makeCtx();
    const r = await settle(ctx, `
      globalThis.randRange = (a, b) => (a + b) / 2;
      state.isPracticing = false; state.isBusy = false; state.isBuilding = false; state.isSleeping = false; state.knowsLakeDanger = true;
      state.botPos = { x: 0, z: 0 }; state.targetPos = { ...state.botPos };
      const wade = wadeIntoLake('test');
      await new Promise(r => setTimeout(r, 50));
      // another job takes him over while he wades: its own place, its own target, its own flag
      state.customPlaceName = 'the dirt pile'; state.targetPos = { x: 12, z: -10 }; state.isPracticing = true;
      state.botPos = { x: 12, z: -10 };
      await wade;
      const kept = state.isPracticing;
      // and a wade on its own still ends its own flag
      state.isPracticing = false; state.botPos = { x: 0, z: 9.4 }; state.targetPos = { ...state.botPos };
      walkMoves = true;
      await wadeIntoLake('test');
      return { kept, own: state.isPracticing };
    `, 15000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { kept: true, own: false });
  });

  it('straightening a bent tool happens at the welding bench only: a blocked walk leaves it bent and him where he stopped', async () => {
    const ctx = makeCtx(['js/materials.js']);
    const r = await settle(ctx, `
      state.belongings = [{ name: 'Bent shovel', category: 'junk' }]; state.toolInventory = []; state.unstoredItems = ['Bent shovel']; state.diaryEntries = [];
      globalThis.ownedItemNames = () => ['Bent shovel'];
      globalThis.replaceOwnedItem = () => { throw new Error('should not straighten'); };
      state.isPracticing = state.isBusy = state.isBuilding = state.isSleeping = false;
      state.botPos = { x: 60, z: -40 }; state.targetPos = { ...state.botPos };
      walkBlocked = true;
      const res = await straightenAtBench('Bent shovel');
      return { res, stillBent: state.belongings.some(b => b.name === 'Bent shovel'), tools: state.toolInventory.length, at: [state.botPos.x, state.botPos.z] };
    `, 10000);
    assert.notEqual(r, 'still waiting');
    assert.deepEqual(r, { res: false, stillBent: true, tools: 0, at: [60, -40] });
  });
});

