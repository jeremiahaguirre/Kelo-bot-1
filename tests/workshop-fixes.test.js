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

describe('H2: he carries a job\'s supplies from the Storehouse to the machine', () => {
  function jobSetup() {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = [{ name: 'A block of 6061 aluminium', category: 'material' }, { name: 'A pair of safety glasses', category: 'tool' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: 'A block of 6061 aluminium', slot: 0, out: false }, { id: 'sc2', name: 'A pair of safety glasses', slot: 1, out: false }];
    state.workshop = { known: { mill: { at: 1 } } };
    runInCtx(ctx, `
      var __log = [];
      var WORKSHOP_MACHINES = { mill: null };
      WORKSHOP_MACHINES.mill = { key: 'mill', name: 'Test mill', needs: ['aluStock', 'safetyGlasses'],
        plan: () => ({ title: 'Milling', product: 'A Haas-machined aluminium part', stops: [{ key: 'mill', act: async () => { __log.push(['stop', JSON.stringify(workshopState().kept)]); return true; } }],
          finish: () => __log.push(['finish']) }) };
      fetchFromStorehouse = async n => { __log.push(['fetch', n]); const c = state.storeCopies.find(c => c.name === n); if (c) c.out = true; invalidateStoreCache(); return { name: n }; };
      goIntoWorkshop = async plan => { __log.push(['visit']); const r = []; for (const st of plan.stops) r.push(await st.act({})); return r; };
      buildWorkshop3D = () => {}; setCarriedObject = () => {}; buildItemModel3D = () => ({});
    `);
    return { ctx, state };
  }

  it('fetches each supply off its shelf before the visit and sets them down at the first stop', async () => {
    const { ctx, state } = jobSetup();
    assert.equal(await runInCtx(ctx, `runMachineJob('mill', {}, 'test')`), true);
    const log = JSON.parse(runInCtx(ctx, 'JSON.stringify(__log)'));
    assert.deepEqual(log.map(l => l[0]), ['fetch', 'fetch', 'visit', 'stop', 'finish']);
    assert.deepEqual(JSON.parse(log[3][1]), { 'a block of 6061 aluminium': 1, 'a pair of safety glasses': 1 });
    // in the Workshop now: off the shelves
    assert.deepEqual(Array.from(runInCtx(ctx, 'storedItems().map(i => i.name)')), []);
    // the next job finds them there and fetches nothing
    runInCtx(ctx, '__log.length = 0');
    assert.equal(await runInCtx(ctx, `runMachineJob('mill', {}, 'test')`), true);
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__log)')).map(l => l[0]), ['visit', 'stop', 'finish']);
    assert.ok(state.workshop.kept);
  });

  it('a used-up supply leaves the Workshop record; a new delivery of it goes on the shelf, not into the Workshop', async () => {
    const { ctx, state } = jobSetup();
    await runInCtx(ctx, `runMachineJob('mill', {}, 'test')`);
    state.belongings = state.belongings.filter(b => b.name !== 'A block of 6061 aluminium');
    runInCtx(ctx, 'wsKeptSync()');
    assert.equal(runInCtx(ctx, `keptInWorkshop('A block of 6061 aluminium')`), 0);
    state.belongings.push({ name: 'A block of 6061 aluminium', category: 'material' });
    runInCtx(ctx, 'invalidateStoreCache()');
    assert.deepEqual(Array.from(runInCtx(ctx, 'storedItems().map(i => i.name)')), ['A block of 6061 aluminium']);
  });

  it('if a supply cannot be fetched, the job does not run', async () => {
    const { ctx } = jobSetup();
    runInCtx(ctx, `fetchFromStorehouse = async () => null;`);
    assert.equal(await runInCtx(ctx, `runMachineJob('mill', {}, 'test')`), false);
    assert.ok(!JSON.parse(runInCtx(ctx, 'JSON.stringify(__log)')).some(l => l[0] === 'visit'));
  });
});

describe('M1: he never asks again for what is already at the Post Office', () => {
  function gw() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js']);
    runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} var __toasts = []; function showToast(t) { __toasts.push(t); } function doWhenFree() {} var ITEM_MODEL_RULES = [];
      function hasItem(re) { return ownedItemNames().find(n => re.test(n)) || null; }`);
    loadScript(ctx, 'js/groundwork.js');
    runInCtx(ctx, `GROUND_JOBS.testweld = { title: 'MIG welding steel', tools: [{ re: /welding hood/i, ask: 'A welding hood with an auto-darkening lens', why: 'for the eyes' }],
      materials: [{ re: /mig wire|er70s/i, ask: 'A spool of ER70S-6 MIG wire (0.030 inch)', why: 'as filler' }] };
      state.jobKnowledge = { testweld: { at: 1 } };`);
    return ctx;
  }
  it('asks once; while the parcels wait at the Post Office it asks for nothing and says so', () => {
    const ctx = gw();
    const state = getState(ctx);
    runInCtx(ctx, `groundworkReady('testweld', 'test')`);
    assert.equal(state.requestsToUser.filter(r => !r.fulfilled).length, 2);
    // Jeremiah sends both: they are parcels at the Post Office now
    state.requestsToUser.forEach(r => { r.fulfilled = true; });
    state.mailbox = [{ kind: 'request', name: 'A welding hood with an auto-darkening lens' }, { kind: 'request', name: 'A spool of ER70S-6 MIG wire (0.030 inch)' }];
    runInCtx(ctx, `groundworkReady('testweld', 'test')`);
    assert.equal(state.requestsToUser.filter(r => !r.fulfilled).length, 0);
    assert.match(state.speechBubble, /already on the way or at the Post Office/);
    assert.doesNotMatch(state.speechBubble, /I asked/);
  });
});

describe('M3: what he says after asking for Workshop supplies is what happened', () => {
  it('a new list, then "already on my list", then a full inbox are each said as they are', () => {
    const ctx = setup();
    const state = getState(ctx);
    runInCtx(ctx, `var WORKSHOP_MACHINES = { mill: { key: 'mill', name: 'Test mill', needs: ['aluStock', 'vise'] } };`);
    runInCtx(ctx, `requestSupplies(WORKSHOP_MACHINES.mill, ['aluStock', 'vise'], 'test')`);
    assert.match(state.speechBubble, /I put them on one list for you\./);
    runInCtx(ctx, `requestSupplies(WORKSHOP_MACHINES.mill, ['aluStock', 'vise'], 'test')`);
    assert.match(state.speechBubble, /They are already on my list or on the way\./);
    assert.doesNotMatch(state.speechBubble, /I put/);
    // a different machine while his letters are full: nothing can be asked, and he says so
    state.requestsToUser = [];
    runInCtx(ctx, `keloRequestsCapped = () => true; WORKSHOP_MACHINES.lathe = { key: 'lathe', name: 'Test lathe', needs: ['brassStock'] };
      requestSupplies(WORKSHOP_MACHINES.lathe, ['brassStock'], 'test')`);
    assert.match(state.speechBubble, /couldn't ask for .* yet: my letters to you are full/);
  });
});

describe('M5: a curing casting and a food order survive a reload', () => {
  it('both are restored from the save by the real loader', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `keloStore.setItem(BRAIN_KEY, JSON.stringify({ makerCastings: [{ id: 'cast-1', product: 'A cast concrete paver', castAt: 5 }],
      foodOrders: [{ id: 'food-1', dish: 'ramen', status: 'waiting' }] })); keloStore.setItem(FRESH_WORLD_KEY, '1');
      try { loadPersistentBrainState(); } catch (e) { var __err = String(e); }`);
    const state = getState(ctx);
    assert.equal(state.makerCastings.length, 1);
    assert.equal(state.makerCastings[0].id, 'cast-1');
    assert.equal(state.foodOrders.length, 1);
  });
});

describe('M6: a food order says what was really asked for, and asks again later', () => {
  it('a capped inbox is said as such, and foodTick asks once it can', async () => {
    const ctx = setup();
    const state = getState(ctx);
    runInCtx(ctx, `var __said = []; sayToVisitor = (t) => __said.push(t); recordVisitorMemory = () => {}; foodAdvance = () => {};
      foodRecipeFor = async () => ({ dish: 'pancakes', drink: false, from: 'basics', ingredients: [{ ask: 'A bag of flour', re: '\\\\bflour' }, { ask: 'A dozen eggs', re: '\\\\begg' }] });
      keloRequestsCapped = () => true;`);
    await runInCtx(ctx, `answerFoodAsk({ what: 'pancakes' }, 'Jeremiah')`);
    const said = runInCtx(ctx, '__said[0]');
    assert.doesNotMatch(said, /I asked at the Post Office/);
    assert.match(said, /can't ask for .* just yet/);
    assert.equal(state.requestsToUser.length, 0);
    runInCtx(ctx, `keloRequestsCapped = () => false; state.foodOrders[0].askedAt = 0; foodTick();`);
    assert.equal(state.requestsToUser.filter(r => /flour|eggs/i.test(r.requestedGear)).length, 2);
  });
});
