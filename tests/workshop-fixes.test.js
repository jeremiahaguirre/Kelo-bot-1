'use strict';

// Fixes from the Workshop audit (branch fix/std-workshop)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState, loadScript } = require('./harness');

function setup(extra = []) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/shopkeeping.js', 'js/machines.js',
    'js/shopmaker.js', 'js/printer.js', 'js/coderequests.js', 'js/workshoplist.js', 'js/storehouse.js', ...extra
  ]);
  runInCtx(ctx, `
    function savePersistentBrainState() {}
    function renderAllUI() {}
    function showToast() {}
  `);
  return ctx;
}

describe('H7: the Workshop Run and Queue buttons make a named item', () => {
  it('a job asked for by kind only gets the shop\'s product name', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `makerJobNamed('weldstudio', { make: 'steel bracket' }).product`), 'A welded steel bracket');
    assert.equal(runInCtx(ctx, `makerJobNamed('batchplant', { make: 'concrete paver' }).product`), 'A cast concrete paver');
    // a job that already has its product keeps it
    assert.equal(runInCtx(ctx, `makerJobNamed('weldstudio', { make: 'bench', product: 'A welded steel bench' }).product`), 'A welded steel bench');
  });

  it('makerShopRun hands the outside shops a named job (the button passes { make } only)', () => {
    const ctx = setup();
    runInCtx(ctx, `var __seen = []; MAKER_OUTSIDE_SHOPS.weldstudio.run = job => { __seen.push(job.product); return true; };
      MAKER_OUTSIDE_SHOPS.batchplant.run = job => { __seen.push(job.product); return true; };
      makerShopRun('weldstudio', { make: 'steel bracket' }, 'test'); makerShopRun('batchplant', { make: 'concrete paver' }, 'test');`);
    assert.deepEqual(Array.from(runInCtx(ctx, '__seen')), ['A welded steel bracket', 'A cast concrete paver']);
  });

  it('a made thing without a name is never added', () => {
    const ctx = setup();
    const state = getState(ctx);
    const before = state.belongings.length;
    assert.equal(runInCtx(ctx, `addMadeThing(undefined, 'Welding Studio')`), null);
    assert.equal(state.belongings.length, before);
    assert.ok(!state.unstoredItems.includes(undefined));
  });

  it('a nameless copy from an older save cannot break the Storehouse shelves', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = [{ name: 'A pair of safety glasses', category: 'thing' }, { name: undefined, category: 'made' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: 'A pair of safety glasses', slot: 0, out: false }, { id: 'sc2', name: undefined, slot: 1, out: false }];
    const names = Array.from(runInCtx(ctx, 'storedItems().map(i => i.name)'));
    assert.deepEqual(names, ['A pair of safety glasses']);
  });
});

// The welding rig: js/workshop.js (sculpture builds), js/shopmaker.js (shop jobs), js/welding.js
function weldSetup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js']);
  runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
  for (const f of ['js/basements.js', 'js/storehouse.js', 'js/workshop.js', 'js/weldstudio.js', 'js/welding.js']) loadScript(ctx, f);
  // no 3D, no walking: the table is always reached, the weld itself is stubbed per test
  runInCtx(ctx, `
    var MUSEUM_DOOR = undefined;
    weldingReady = () => true;
    weldBringGearAhead = async () => true;
    buildCreationGroup = () => ({ scale: { setScalar() {} } });
    setCarriedObject = () => {};
    spawnEmergent3DObjectInWorld = () => {};
    waitForArrival = async () => { state.botPos = { ...state.targetPos }; };
    designCreationWithAI = undefined;
    getIslandGroundHeight = () => 0;
  `);
  return ctx;
}

describe('weld rig: one job at a time, placed only once really welded', () => {
  it('the rig is taken by one job; only its owner frees it', () => {
    const ctx = weldSetup();
    assert.equal(runInCtx(ctx, `weldRigTake('a')`), true);
    assert.equal(runInCtx(ctx, `weldRigTake('b')`), false);
    runInCtx(ctx, `weldRigFree('b')`);
    assert.equal(runInCtx(ctx, `weldRigTake('b')`), false);
    runInCtx(ctx, `weldRigFree('a')`);
    assert.equal(runInCtx(ctx, `weldRigTake('b')`), true);
  });

  it('a sculpture waits while the rig is busy with a shop job', async () => {
    const ctx = weldSetup();
    runInCtx(ctx, `weldRigTake('shop:A welded steel bracket'); var __goes = 0; weldGoToTable = async () => { __goes++; return true; };`);
    const r = await runInCtx(ctx, `runWeldJob({ title: 'Heron', x: 1, z: 1 }, 'the meadow')`);
    assert.equal(r, 'waiting');
    assert.equal(runInCtx(ctx, '__goes'), 0);
  });

  it('a weld that did not finish places nothing; after three tries the build is dropped and said so', async () => {
    const ctx = weldSetup();
    const state = getState(ctx);
    runInCtx(ctx, `weldGoToTable = async () => false; var __c = { title: 'Heron', x: 1, z: 1 }; state.pendingBuilds = [{ creation: __c, placeLabel: 'x' }];`);
    const before = state.inventedCreations.length;
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), 'waiting');
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), 'waiting');
    assert.equal(state.inventedCreations.length, before);
    assert.equal(state.pendingBuilds.length, 1);
    assert.equal(await runInCtx(ctx, `runWeldJob(__c, 'the meadow')`), true);
    assert.equal(state.inventedCreations.length, before);
    assert.equal(state.pendingBuilds.length, 0);
    assert.match(state.diaryEntries[0].text, /three times/);
    assert.equal(runInCtx(ctx, 'weldRigOwner'), null);
  });

  it('a finished weld is placed; a piece already welded (before a reload) is not welded again', async () => {
    const ctx = weldSetup();
    const state = getState(ctx);
    runInCtx(ctx, `var __goes = 0; weldGoToTable = async () => { __goes++; return true; };`);
    const before = state.inventedCreations.length;
    assert.equal(await runInCtx(ctx, `runWeldJob({ title: 'Heron', x: 1, z: 1 }, 'the meadow')`), true);
    assert.equal(runInCtx(ctx, '__goes'), 1);
    assert.equal(state.inventedCreations.length, before + 1);
    assert.equal(await runInCtx(ctx, `runWeldJob({ title: 'Owl', x: 1, z: 1, welded: true }, 'the meadow')`), true);
    assert.equal(runInCtx(ctx, '__goes'), 1);
    assert.equal(state.inventedCreations.length, before + 2);
  });
});

describe('H4: no Storehouse trip from inside another indoor trip', () => {
  it('fetchFromStorehouse never queues a trip while one is running', async () => {
    const ctx = weldSetup();
    const state = getState(ctx);
    state.belongings = [{ name: 'A 75/25 argon-CO2 shielding gas cylinder', category: 'tool' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: 'A 75/25 argon-CO2 shielding gas cylinder', slot: 0, out: false }];
    runInCtx(ctx, `var __trips = 0; goIndoors = async () => { __trips++; return true; }; indoorTrip.active = true;
      buildItemModel3D = () => ({}); renderStorehouseShelves3D = () => {}; setCarriedObject = () => {}; doWhenFree = () => {};`);
    const got = await runInCtx(ctx, `fetchFromStorehouse('A 75/25 argon-CO2 shielding gas cylinder')`);
    assert.equal(got, null);
    assert.equal(runInCtx(ctx, '__trips'), 0);
    runInCtx(ctx, `indoorTrip.active = false;`);
    const got2 = await runInCtx(ctx, `fetchFromStorehouse('A 75/25 argon-CO2 shielding gas cylinder')`);
    assert.ok(got2);
    assert.equal(runInCtx(ctx, '__trips'), 1);
  });

  it('weld gear on a shelf is fetched before the Workshop visit, never during it', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js']);
    runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
    for (const f of ['js/basements.js', 'js/storehouse.js', 'js/workshop.js', 'js/weldstudio.js', 'js/welding.js']) loadScript(ctx, f);
    const state = getState(ctx);
    const gas = 'A 75/25 argon-CO2 shielding gas cylinder';
    state.belongings = [{ name: gas, category: 'tool' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: gas, slot: 0, out: false }];
    runInCtx(ctx, `
      var __log = [];
      weldPlanFor = () => ({ process: 'mig', info: { gas: true }, consumables: [] });
      weldGear = () => ({ gas: { name: ${JSON.stringify(gas)} }, wire: {}, hood: {}, gloves: {} });
      fetchFromStorehouse = async n => { __log.push(['fetch', indoorTrip.active]); return { name: n }; };
      weldGoToTable = async act => { indoorTrip.active = true; __log.push(['visit']); try { return await act(); } finally { indoorTrip.active = false; } };
      weldSay = () => {};
      setCarriedObject = () => {};
    `);
    assert.equal(await runInCtx(ctx, `weldBringGearAhead({ title: 'x' })`), true);
    const log = JSON.parse(runInCtx(ctx, 'JSON.stringify(__log)'));
    assert.deepEqual(log, [['fetch', false], ['visit']]);
    assert.ok(state.weldSetup.kept.includes(gas.toLowerCase()));
  });
});

describe('H6 / M4: every Workshop supply is recognised once it is delivered, as itself only', () => {
  function supplies() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/machines.js']);
    return ctx;
  }
  it('each supply\'s own ask matches its own pattern (what he asks for is what he then recognises)', () => {
    const ctx = supplies();
    const bad = JSON.parse(runInCtx(ctx, `JSON.stringify(Object.entries(WORKSHOP_SUPPLIES).filter(([, s]) => s.re && s.ask && !s.re.test(s.ask)).map(([k]) => k))`));
    assert.deepEqual(bad, []);
  });
  it('no supply\'s ask is also taken for a different supply (one delivery never counts as two)', () => {
    const ctx = supplies();
    const bad = JSON.parse(runInCtx(ctx, `JSON.stringify(Object.entries(WORKSHOP_SUPPLIES).flatMap(([k, s]) => s.ask
      ? Object.entries(WORKSHOP_SUPPLIES).filter(([k2, s2]) => k2 !== k && s2.re && s2.re.test(s.ask)).map(([k2]) => k + ' <- ' + k2) : []))`));
    assert.deepEqual(bad, []);
  });
  it('a delivered titanium plate and PolyJet model cartridge are owned; the support cartridge alone is not a model cartridge', () => {
    const ctx = supplies();
    const state = getState(ctx);
    state.belongings = [{ name: 'A plate of Grade 5 titanium', category: 'material' }, { name: 'A PolyJet SUP706 support cartridge', category: 'material' }];
    assert.equal(runInCtx(ctx, `supplyOwned('tiStock')`), 'A plate of Grade 5 titanium');
    assert.equal(runInCtx(ctx, `supplyOwned('supportCart')`), 'A PolyJet SUP706 support cartridge');
    assert.equal(runInCtx(ctx, `supplyOwned('polyjetCart')`), null);
    state.belongings.push({ name: 'A PolyJet VeroWhite model cartridge', category: 'material' });
    assert.equal(runInCtx(ctx, `supplyOwned('polyjetCart')`), 'A PolyJet VeroWhite model cartridge');
  });
});
