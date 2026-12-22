'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// BUG-15: heavy goods he asked for come in a crate on the Post Office's pad, and the forklift fetches them
const POWDER = 'A 10 kg flask of 316L stainless steel powder';
function game(setup = '') {
  const { run } = loadBundle();
  run(`
    showToast = savePersistentBrainState = renderAllUI = () => {}; poCrateShow = () => {};
    decideNextAction = async () => {}; var queued = []; doWhenFree = (fn, o) => { queued.push(o.key); };
    state.vehicles = [{ id: 'fl', name: 'An electric workshop forklift', kind: 'forklift', x: 0, z: 0, charge: 80 }];
    state.unstoredItems = []; state.belongings = []; state.poCrate = null; state.workshop = {};
    var deliver = (n, type = 'request') => openParcel({ id: 'p', kind: type, name: n, category: 'material', from: 'Ann', note: '' });
    ${setup}`);
  return run;
}

test('a heavy delivery waits in a crate, is his, and is not put on a Storehouse shelf', async () => {
  const run = game();
  await run(`deliver('${POWDER}')`);
  assert.equal(run('state.poCrate && state.poCrate.name'), POWDER);
  assert.equal(run('state.unstoredItems.length'), 0);
  assert.equal(run(`ownedItemNames().includes('${POWDER}')`), true);
  assert.equal(run(`keptInWorkshop('${POWDER}')`), 1);
  assert.equal(run('forkliftPoCrateWaiting()'), true);
  assert.equal(run(`queued.includes('po-crate')`), true);
});

test('light things, gifts, a second heavy one and a home without a forklift: as any parcel', async () => {
  for (const [setup, go, stored] of [
    ['', `deliver('A pair of nitrile gloves')`, 'A pair of nitrile gloves'],
    ['', `deliver('${POWDER}', 'gift')`, POWDER],
    [`state.poCrate = { what: 'x', at: 1 };`, `deliver('${POWDER}')`, POWDER],
    [`state.vehicles = [];`, `deliver('${POWDER}')`, POWDER]
  ]) {
    const run = game(setup);
    await run(go);
    assert.equal(run('state.unstoredItems[0]') || run('state.toolInventory[0]'), stored);
    assert.notEqual(run('state.poCrate && state.poCrate.name'), POWDER);
  }
});

test('a job that needs it waits until the forklift has set it down in the hangar', async () => {
  const run = game();
  run(`jobNeeds = () => ['steelPowder']; wsSupplyItemName = () => '${POWDER}';`);
  await run(`deliver('${POWDER}')`);
  const fetch = async () => (await run(`wsFetchSupplies({}, {})`)).ok;
  assert.equal(await fetch(), false, 'on the pad');
  run(`poCratePadTake(); theForklift().flCrate = 'powder'`);
  assert.equal(await fetch(), false, 'on the forks');
  run(`theForklift().flCrate = null`);
  assert.equal(await fetch(), true, 'in the hangar');
});

test('the forklift can not reach it three times: he opens it and carries it himself', async () => {
  const run = game();
  await run(`deliver('${POWDER}')`);
  run(`state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false; readyToOperate = () => true; driveVehicle = async () => false; forkliftChargerShow = () => {};
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };`);
  for (let i = 0; i < 3; i++) assert.equal(await run('forkliftFetchPoCrate()'), false);
  assert.equal(await run('forkliftFetchPoCrate()'), true);
  assert.equal(run('state.poCrate'), null);
  assert.equal(run('state.unstoredItems[0]'), POWDER);
  assert.equal(run(`keptInWorkshop('${POWDER}')`), 0);
});

test('tries are counted only when the forklift really set out: not while he is busy or without a forklift', async () => {
  const run = game();
  await run(`deliver('${POWDER}')`);
  run(`readyToOperate = () => true; driveVehicle = async () => false; state.isBusy = true;`);
  for (let i = 0; i < 4; i++) await run('forkliftFetchPoCrate()');
  run(`state.isBusy = false; state.vehicles = [];`);
  for (let i = 0; i < 4; i++) await run('forkliftFetchPoCrate()');
  assert.equal(run('state.poCrate.tries || 0'), 0);
});
