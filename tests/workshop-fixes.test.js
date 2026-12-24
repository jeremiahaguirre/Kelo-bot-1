'use strict';

// Fixes from the Workshop audit (branch fix/std-workshop)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState, loadScript } = require('./harness');

function setup(extra = []) {
  const ctx = createGameContext([
    'js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/shopkeeping.js', 'js/realplaces.js', 'js/machines.js',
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
  for (const f of ['js/basements.js', 'js/storehouse.js', 'js/workshop.js', 'js/weldstudio.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js']) loadScript(ctx, f);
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

  it('never reached the Storehouse door: he is sent again, and then the tool stays on its shelf', async () => {
    const ctx = weldSetup();
    const state = getState(ctx);
    state.belongings = [{ name: 'A sturdy shovel', category: 'tool' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: 'A sturdy shovel', slot: 0, out: false }];
    runInCtx(ctx, `var __trips = 0, __walks = 0, __hands = 0; goIndoors = async () => { __trips++; return true; }; indoorTrip.active = false;
      basementSite = () => ({ outside: { x: 0, z: 0 } }); siteToWorld = () => ({ x: 8, z: -10 }); waitForArrival = async () => { __walks++; };
      buildItemModel3D = () => ({}); renderStorehouseShelves3D = () => {}; setCarriedObject = () => { __hands++; }; doWhenFree = () => {}; state.botPos = { x: 40, z: -40 };`);
    assert.equal(await runInCtx(ctx, `fetchFromStorehouse('A sturdy shovel')`), null);
    assert.deepEqual([runInCtx(ctx, '__walks'), runInCtx(ctx, '__trips'), runInCtx(ctx, '__hands')], [3, 0, 0]);
    assert.equal(state.storeCopies[0].out, false);
    runInCtx(ctx, `waitForArrival = async () => { __walks++; if (__walks === 5) state.botPos = { x: 8, z: -10 }; };`);
    assert.ok(await runInCtx(ctx, `fetchFromStorehouse('A sturdy shovel')`));
    assert.equal(runInCtx(ctx, '__trips'), 1);
  });

  it('weld gear on a shelf is fetched before the Workshop visit, never during it', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js']);
    runInCtx(ctx, `function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}`);
    for (const f of ['js/basements.js', 'js/storehouse.js', 'js/workshop.js', 'js/weldstudio.js', 'js/welding.js', 'js/weldlook.js', 'js/weldhood.js']) loadScript(ctx, f);
    const state = getState(ctx);
    const gas = 'A 75/25 argon-CO2 shielding gas cylinder', wire = 'A spool of ER70S-6 MIG wire';   // (the cylinder is never on a shelf, BUG-175)
    state.belongings = [{ name: gas, category: 'tool' }, { name: wire, category: 'tool' }];
    state.unstoredItems = [];
    state.storeCopies = [{ id: 'sc1', name: wire, slot: 0, out: false }];
    runInCtx(ctx, `
      var __log = [];
      weldPlanFor = () => ({ process: 'mig', info: { gas: true }, consumables: [] });
      weldGear = () => ({ gas: { name: ${JSON.stringify(gas)} }, wire: { name: ${JSON.stringify(wire)} }, hood: {}, gloves: {} });
      fetchFromStorehouse = async n => { __log.push(['fetch', indoorTrip.active, n]); return { name: n }; };
      weldGoToTable = async act => { indoorTrip.active = true; __log.push(['visit']); try { return await act(); } finally { indoorTrip.active = false; } };
      weldSay = () => {};
      setCarriedObject = () => {};
    `);
    assert.equal(await runInCtx(ctx, `weldBringGearAhead({ title: 'x' })`), true);
    const log = JSON.parse(runInCtx(ctx, 'JSON.stringify(__log)'));
    assert.deepEqual(log, [['fetch', false, wire], ['visit']]);
    assert.ok(state.weldSetup.kept.includes(wire.toLowerCase()));
  });
});

describe('H6 / M4: every Workshop supply is recognised once it is delivered, as itself only', () => {
  function supplies() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/realplaces.js', 'js/machines.js']);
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

describe('H3: machine jobs take real time on the world clock', () => {
  // A machine with a main step, steps after it in the same stop, and a post-processing stop
  function cycleSetup() {
    const ctx = setup();
    const state = getState(ctx);
    state.belongings = [];
    state.workshop = { known: { fdm: { at: 1 } } };
    runInCtx(ctx, `
      var __log = [];
      var WORKSHOP_MACHINES = {
        fdm: { key: 'fdm', name: 'Prusa FDM printer', short: 'FDM printer', needs: [],
          plan: job => {
            const name = job.product || ('An FDM-printed thing ' + Math.floor(Math.random() * 1e6));
            return { title: 'Printing', product: name, stops: [
              { key: 'fdm', act: async ctx => { await machineStep(ctx, 'Slicing the model', 10); __log.push('slice');
                await machineStep(ctx, 'Printing ' + name, 7000); __log.push('after-print-step');
                await machineStep(ctx, 'Flexing it off the steel sheet', 10); __log.push('flex'); return true; } },
              { key: 'wash', act: async ctx => { __log.push('post'); return true; } }
            ], finish: () => { addMadeThing(name, 'FDM printer'); __log.push('finish'); } };
          } }
      };
      // the Workshop visit: each stop in turn, stopping when a machine is left running
      goIntoWorkshop = async plan => { const r = []; for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
        r.push(await st.act({ say() {}, work() {}, wait: ms => new Promise(res => setTimeout(res, Math.min(ms, 5))), animate: ms => new Promise(res => setTimeout(res, Math.min(ms, 5))) })); } return r; };
      buildWorkshop3D = () => {};
    `);
    return { ctx, state };
  }

  it('game time: one world hour is 30 real minutes; the FDM cycle is 3 game hours', () => {
    const { ctx } = cycleSetup();
    assert.equal(runInCtx(ctx, 'wsWorldHourMs()'), 30 * 60000);
    assert.equal(runInCtx(ctx, 'wsGameTime(30 * 60000)'), '1 h');
    assert.equal(runInCtx(ctx, 'wsGameTime(45 * 60000)'), '1 h 30 min');
    assert.equal(runInCtx(ctx, 'WS_CYCLES.fdm.hours * wsWorldHourMs()'), 3 * 30 * 60000);
  });

  it('an unattended print is started, he leaves, and nothing is made until he collects it', async () => {
    const { ctx, state } = cycleSetup();
    const t0 = Date.now();
    assert.equal(await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`), 'running');
    // the stop's own code runs to its end (its later machine steps are skipped), the next stop waits
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')), ['slice', 'after-print-step', 'flex']);
    assert.ok(Date.now() - t0 < 10000);
    assert.equal(state.workshop.cycles.length, 1);
    const rec = state.workshop.cycles[0];
    assert.equal(rec.alone, true);
    assert.equal(rec.durMs, 3 * 30 * 60000);
    assert.equal(state.workshop.made.length, 0);
    // not done yet: no collection, however often the tick runs
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), false);
    // done (its time has passed on the clock): he collects it, the post stop runs, then the product
    rec.startAt -= rec.durMs + 1000;
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')), ['slice', 'after-print-step', 'flex', 'post', 'finish']);
    assert.equal(state.workshop.cycles.length, 0);
    assert.equal(state.workshop.made[0].name, rec.product);
  });

  it('a collect visit waits, queued, until his hands are free (nothing carried or held)', async () => {
    const { ctx, state } = cycleSetup();
    assert.equal(await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`), 'running');
    const rec = state.workshop.cycles[0];
    rec.startAt -= rec.durMs + 1000;
    const queued = () => runInCtx(ctx, `freeQueue.some(j => j.key === 'ws-collect:' + state.workshop.cycles[0].id)`);
    // carrying something (the Post Office gift 3D printer): no collect, not queued, still waiting in his cycles
    runInCtx(ctx, `carriedObject = { name: 'gift' }`);
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), false);
    runInCtx(ctx, 'wsCycleTick()');
    assert.equal(queued(), false);
    assert.equal(state.workshop.cycles.length, 1);
    assert.equal(state.workshop.made.length, 0);
    // holding a tool (hands kept on it): the same
    runInCtx(ctx, `carriedObject = null; if (typeof keloReach === 'undefined') globalThis.keloReach = { fn: null, until: 0, held: false }; Object.assign(keloReach, { fn: () => ({ x: 0, y: 1, z: 0 }), until: Date.now() + 60000, held: true })`);
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), false);
    runInCtx(ctx, 'wsCycleTick()');
    assert.equal(queued(), false);
    // hands free: queued, and the visit collects it
    runInCtx(ctx, `Object.assign(keloReach, { fn: null, held: false })`);
    runInCtx(ctx, 'wsCycleTick()');
    assert.equal(queued(), true);
    runInCtx(ctx, `freeQueue.length = 0`);
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    assert.equal(state.workshop.cycles.length, 0);
    assert.equal(state.workshop.made[0].name, rec.product);
  });

  it('a stale collect (queued, fired after the cycle was already collected) does nothing', async () => {
    const { ctx, state } = cycleSetup();
    assert.equal(await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`), 'running');
    runInCtx(ctx, `var __rec = state.workshop.cycles[0]; __rec.startAt -= __rec.durMs + 1000;`);
    assert.equal(await runInCtx(ctx, `wsCollectCycle(__rec)`), true);
    const log1 = Array.from(runInCtx(ctx, '__log'));
    const made1 = state.workshop.made.length, jobs1 = state.workshop.jobs;
    assert.equal(await runInCtx(ctx, `wsCollectCycle(__rec)`), false);
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')), log1);
    assert.equal(state.workshop.made.length, made1);
    assert.equal(state.workshop.jobs, jobs1);
    assert.equal(runInCtx(ctx, 'workshopJobRunning'), null);
  });

  it('plan.before(ctx) runs and is awaited before the job takes the busy state; cleanup runs once either way', async () => {
    const { ctx, state } = cycleSetup();
    runInCtx(ctx, `var __clean = 0, __seen = null, __pre = true;
      const __orig = WORKSHOP_MACHINES.fdm.plan;
      WORKSHOP_MACHINES.fdm.plan = job => Object.assign(__orig(job), {
        before: async c => {
          // (a forklift trip from here would refuse to start while the job holds the busy state)
          __seen = { running: workshopJobRunning, practicing: state.isPracticing, key: c.key, def: c.def === WORKSHOP_MACHINES.fdm, job: c.job.tag };
          await new Promise(res => setTimeout(res, 20));
          __log.push('before');
          return __pre;
        },
        cleanup: async () => { __clean += 1; } });`);
    assert.equal(await runInCtx(ctx, `runMachineJob('fdm', { tag: 'x' }, 'test')`), 'running');
    assert.deepEqual(JSON.parse(runInCtx(ctx, 'JSON.stringify(__seen)')), { running: null, practicing: false, key: 'fdm', def: true, job: 'x' });
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')).slice(0, 2), ['before', 'slice']);
    assert.equal(runInCtx(ctx, '__clean'), 1);
    // before says no: the job does not start, nothing runs, cleanup still once, nothing left busy
    const b = cycleSetup();
    runInCtx(b.ctx, `var __clean = 0, __seen = null, __pre = false;
      const __orig = WORKSHOP_MACHINES.fdm.plan;
      WORKSHOP_MACHINES.fdm.plan = job => Object.assign(__orig(job), {
        before: async c => { __log.push('before'); return __pre; },
        cleanup: async () => { __clean += 1; } });`);
    assert.equal(await runInCtx(b.ctx, `runMachineJob('fdm', {}, 'test')`), false);
    assert.deepEqual(Array.from(runInCtx(b.ctx, '__log')), ['before']);
    assert.equal(runInCtx(b.ctx, '__clean'), 1);
    assert.equal(runInCtx(b.ctx, 'workshopJobRunning'), null);
    assert.equal(b.state.isPracticing, false);
    assert.equal(b.state.workshop.cycles.length, 0);
    // before throws: the same
    runInCtx(b.ctx, `__log.length = 0; __clean = 0; WORKSHOP_MACHINES.fdm.plan = job => Object.assign(__orig(job), {
        before: async () => { throw new Error('trip failed'); }, cleanup: async () => { __clean += 1; } });`);
    assert.equal(await runInCtx(b.ctx, `runMachineJob('fdm', {}, 'test')`), false);
    assert.deepEqual(Array.from(runInCtx(b.ctx, '__log')), []);
    assert.equal(runInCtx(b.ctx, '__clean'), 1);
  });

  it('plan.afterLift(ctx) runs after the heavy stock went up (the delivery ended) and before the visit; false or a throw stops the job, cleanup once', async () => {
    const mk = pre => {
      const b = cycleSetup();
      runInCtx(b.ctx, `var __clean = 0, __seen = null;
        var forkliftBusy = false;
        const __lift = wsLiftHeavySupplies;
        wsLiftHeavySupplies = async (...a) => { forkliftBusy = true; __log.push('lift'); await new Promise(r => setTimeout(r, 10)); forkliftBusy = false; return __lift(...a); };
        const __orig = WORKSHOP_MACHINES.fdm.plan;
        WORKSHOP_MACHINES.fdm.plan = job => Object.assign(__orig(job), {
          afterLift: async c => { __seen = { forklift: forkliftBusy, running: Boolean(workshopJobRunning), key: c.key, fetched: Array.isArray(c.fetched) };
            __log.push('afterLift'); ${pre} },
          cleanup: async () => { __clean += 1; } });`);
      return b;
    };
    const a = mk('return true;');
    assert.equal(await runInCtx(a.ctx, `runMachineJob('fdm', {}, 'test')`), 'running');
    assert.deepEqual(Array.from(runInCtx(a.ctx, '__log')).slice(0, 3), ['lift', 'afterLift', 'slice']);
    assert.deepEqual(JSON.parse(runInCtx(a.ctx, 'JSON.stringify(__seen)')), { forklift: false, running: true, key: 'fdm', fetched: true });
    assert.equal(runInCtx(a.ctx, '__clean'), 1);
    for (const pre of ['return false;', "throw new Error('sheet run failed');"]) {
      const b = mk(pre);
      assert.equal(await runInCtx(b.ctx, `runMachineJob('fdm', {}, 'test')`), false, pre);
      assert.deepEqual(Array.from(runInCtx(b.ctx, '__log')), ['lift', 'afterLift'], 'no stop runs');
      assert.equal(runInCtx(b.ctx, '__clean'), 1, 'cleanup once');
      assert.equal(runInCtx(b.ctx, 'workshopJobRunning'), null);
      assert.equal(b.state.isPracticing, false);
      assert.equal(b.state.workshop.cycles.length, 0);
    }
  });

  it('CNC routers are unattended: started, left, collected (Jeremiah\'s rule)', () => {
    const { ctx } = cycleSetup();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify(['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna'].map(k => [k, WS_CYCLES[k].alone, typeof WS_CYCLES[k].collect]))`));
    r.forEach(([k, alone, c]) => { assert.equal(alone, true, k); assert.equal(c, 'string', k); });
  });

  it('short job times (Jeremiah, 2026-12-21; JOB_TIMES keys named at each value)', () => {
    const { ctx } = cycleSetup();
    const r = JSON.parse(runInCtx(ctx, `(() => { const g = t => WS_CYCLES.garage.steps.find(([re]) => re.test(t))[1];
      return JSON.stringify({ taurus: WS_CYCLES.taurus.hours, dedAlone: WS_CYCLES.ded.alone, laser: WS_CYCLES.laser.hours * 60, plasma: WS_CYCLES.plasma.hours * 60,
        mig: WS_CYCLES.migtig.hours, sanding: WS_CYCLES.woodshop.hours * 60, calipers: g('Calipers cleaned, new pads in'), frame: g('MIG welding the cracked frame'),
        hyd: g('Hydraulic oil draining: 20 L'), battery: g('Terminals cleaned, new battery in') * 60,
        engine: +(g('Pulling the engine with the hoist') + g('Pressing new bearings in') + g('New gaskets, engine back in')).toFixed(6) }); })()`));
    assert.deepEqual(r, { taurus: 0.5, dedAlone: true, laser: 4, plasma: 4, mig: 1, sanding: 5, calipers: 0.25, frame: 0.25, hyd: 3 / 60, battery: 10, engine: 3 });
  });

  it('a plan with its own collect(ctx, title, rec) collects that way, and its cleanup runs once after the visit', async () => {
    const { ctx, state } = cycleSetup();
    await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`);
    const rec = state.workshop.cycles[0];
    runInCtx(ctx, `var __plan = wsCyclePlans.get(state.workshop.cycles[0].id); var __clean = 0;
      __plan.collect = async (c, title, r) => { __log.push('own-collect:' + title + ':' + (r === state.workshop.cycles[0])); };
      __plan.cleanup = async () => { __clean += 1; };`);
    rec.startAt -= rec.durMs + 1000;
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    const log = Array.from(runInCtx(ctx, '__log'));
    assert.ok(log.some(x => /^own-collect:.+:true$/.test(x)), log.join(','));
    assert.deepEqual(log.slice(-2), ['post', 'finish']);
    assert.equal(runInCtx(ctx, '__clean'), 1);
    assert.equal(runInCtx(ctx, 'wsCycleRun'), null);
  });

  it('after a reload a running print finishes under the name it was started with, never instantly', async () => {
    const { ctx, state } = cycleSetup();
    await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`);
    const rec = JSON.parse(JSON.stringify(state.workshop.cycles[0]));
    // a new page: same save, no plans in memory
    const b = cycleSetup();
    b.state.workshop.cycles = [rec];
    runInCtx(b.ctx, 'var __sched = []; doWhenFree = (fn, o) => __sched.push(o.key);');
    runInCtx(b.ctx, 'wsCycleTick()');
    assert.equal(runInCtx(b.ctx, '__sched.length'), 0);
    assert.equal(await runInCtx(b.ctx, `wsCollectCycle(state.workshop.cycles[0])`), false);
    b.state.workshop.cycles[0].startAt -= rec.durMs + 1000;
    runInCtx(b.ctx, 'wsCycleTick()');
    assert.equal(runInCtx(b.ctx, '__sched.length'), 1);
    assert.equal(await runInCtx(b.ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    assert.equal(b.state.workshop.made[0].name, rec.product);
  });

  it('hands-on work counts only while he is at it, and a reload half-way sends him back to finish it', async () => {
    const { ctx, state } = cycleSetup();
    runInCtx(ctx, `WS_CYCLES.fdm = { step: /^Printing /, hours: 0.0002, alone: false };`);   // 0.36 s of real work
    assert.equal(await runInCtx(ctx, `runMachineJob('fdm', {}, 'test')`), true);
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')), ['slice', 'after-print-step', 'flex', 'post', 'finish']);
    assert.equal(state.workshop.cycles.length, 0);
    // a save from half-way through the work: he goes back, does the rest, then finishes it
    const b = cycleSetup();
    runInCtx(b.ctx, `WS_CYCLES.fdm = { step: /^Printing /, hours: 0.0002, alone: false };`);
    b.state.workshop.cycles = [{ id: 'cyc-x', key: 'fdm', job: { product: 'An FDM-printed bracket' }, product: 'An FDM-printed bracket', title: 'Printing An FDM-printed bracket',
      alone: false, startAt: Date.now() - 1e6, durMs: 360, doneMs: 180, stopIdx: 0, stopKey: 'fdm', floor: 1 }];
    const t0 = Date.now();
    assert.equal(await runInCtx(b.ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    assert.ok(Date.now() - t0 >= 150, 'the remaining work takes its time');
    assert.equal(b.state.workshop.made[0].name, 'An FDM-printed bracket');
    assert.equal(b.state.workshop.cycles.length, 0);
  });
});

describe('H3: welds and pours are hands-on real time too', () => {
  it('a weld joint is 2 game minutes (1 real), a pour 30 game minutes (15 real); every cycle has a real time', () => {
    const ctx = weldSetup();
    for (const f of ['js/realplaces.js', 'js/machines.js', 'js/shopmaker.js']) loadScript(ctx, f);
    assert.equal(runInCtx(ctx, 'WELD_BEAD_GAME_HOURS * wsWorldHourMs()'), 60000);
    assert.equal(runInCtx(ctx, 'CAST_POUR_GAME_HOURS * wsWorldHourMs()'), 15 * 60000);
    const bad = JSON.parse(runInCtx(ctx, `JSON.stringify([...Object.entries(WS_CYCLES), ...Object.entries(WS_STATION_CYCLES).map(([k, c]) => ['station:' + k, c])].filter(([k, c]) => {
      const okSteps = Array.isArray(c.steps) && c.steps.length && c.steps.every(([re, h]) => re && typeof re.test === 'function' && h > 0);
      const okOne = c.hours > 0 && (k.startsWith('station:') || (c.step && typeof c.step.test === 'function'));
      return !(okSteps || okOne) || (c.alone && !c.collect);
    }).map(([k]) => k))`));
    assert.deepEqual(bad, []);
  });
});

describe('M10: art he makes is carried to the Museum, not put there from afar', () => {
  it('a finished print or ornament waits in his pending builds and is placed only when he has carried it', async () => {
    const ctx = weldSetup();
    const state = getState(ctx);
    runInCtx(ctx, `var __goes = 0, __toasts = []; weldGoToTable = async () => { __goes++; return true; }; showToast = t => __toasts.push(t);
      runWorkshop = async () => {};   // (the queue runner itself is not under test here)
      museumCarryLater({ title: 'Hand-blown glass ornament', x: 0, z: 0, archetype: 'custom_weld', colorHex: '#38bdf8' });`);
    const before = state.inventedCreations.length;
    assert.equal(state.pendingBuilds.length, 1);
    assert.equal(state.pendingBuilds[0].creation.welded, true);
    assert.equal(state.inventedCreations.length, before);
    assert.equal(await runInCtx(ctx, `runWeldJob(state.pendingBuilds[0].creation, 'his Museum')`), true);
    assert.equal(runInCtx(ctx, '__goes'), 0, 'not welded again');
    assert.equal(state.inventedCreations.length, before + 1);
    assert.match(runInCtx(ctx, '__toasts.slice(-1)[0]'), /carried to his Museum/);
    assert.equal(state.pendingBuilds.length, 0);
  });
});

describe('M12: the chip spray makes no new material or mesh frame by frame', () => {
  it('one material per colour per machine, particles reused, materials freed when the job is cleared', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `
      // just enough of three.js for the spray: points, a mesh, a group
      class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
        copy(v) { return this.set(v.x, v.y, v.z); } add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
        addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } }
      THREE.Vector3 = V3;
      THREE.Mesh = class { constructor(g, m) { this.geometry = g; this.material = m; this.userData = {}; this.position = new V3(); this.scale = { setScalar() {} }; this.rotation = { x: 0 }; } };
      THREE.Group = class { constructor() { this.children = []; this.userData = {}; } add(o) { this.children.push(o); } remove(o) { this.children = this.children.filter(c => c !== o); } };
      var __made = 0;
      THREE.MeshStandardMaterial = function (o) { __made++; this.opts = o; this.dispose = () => { this.__disposed = true; }; };
      var MM_GEO = { box: {} };
`);
    // just the spray functions from js/cnc.js (the rest of the file builds machine models)
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'cnc.js'), 'utf8');
    runInCtx(ctx, src.slice(src.indexOf('// Scratch points for the spray callers'), src.indexOf('// A hold-down clamp')));
    runInCtx(ctx, `var __m = new THREE.Group(); __m.userData = {}; var __t = 0; const __pn = performance.now; performance.now = () => (__t += 16);
      for (let f = 0; f < 300; f++) wsSpray(__m, new THREE.Vector3(0, 1, 0), { color: 0xd1d5db, metal: true, rate: 2, speed: 0.8, up: 0.8, size: 0.01, floor: 0, life: 0.6, max: 30 });`);
    assert.equal(runInCtx(ctx, '__made'), 1);
    assert.ok(runInCtx(ctx, '__m.userData.spray.length') <= 30);
    runInCtx(ctx, 'var __mats = [...__m.userData.sprayMats.values()]; wsClearSpray(__m);');
    assert.equal(runInCtx(ctx, '__mats.every(m => m.__disposed)'), true);
  });
});

describe('M19: Workshop doors are real size (1.6 units a metre)', () => {
  it('the staff door is at least 2.1 m tall and 0.9 m wide; vehicle doors at least 2.8 m tall', () => {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'workshopbuilding.js'), 'utf8');
    const block = src.slice(src.indexOf('const WS_DOORS = {'), src.indexOf('};', src.indexOf('const WS_DOORS = {')));
    const door = k => { const m = block.match(new RegExp(k + ': \\{[^}]*w: ([0-9.]+), h: ([0-9.]+)')); return { w: Number(m[1]) / 1.6, h: Number(m[2]) / 1.6 }; };
    assert.ok(door('person').h >= 2.1 && door('person').w >= 0.9, JSON.stringify(door('person')));
    assert.ok(door('vehicle').h >= 2.8 && door('hangar').h >= 2.8);
  });
});

describe('Hangar door 5: a wall with a door under a window band leaves the doorway open', () => {
  it('no wall panel covers any part of a door opening', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'workshopbuilding.js'), 'utf8');
    const i = src.indexOf('function wsWallWithOpenings(');
    runInCtx(ctx, `var __panels = []; function wsPanel(parent, w, hh, d, mat, x, y, z) { __panels.push({ w, hh, d, x, y, z }); return {}; }` + src.slice(i, src.indexOf('\n    }\n', i) + 7));
    // the hangar's east wall: the full-width window band and door 5 (4.4 wide, 4.9 high, centred at -3)
    runInCtx(ctx, `wsWallWithOpenings({}, 'z', 10.5, -7, 7, 9, 0.16, null, [{ c: 0, w: 11, h: 1.4, y0: 6.6 }, { c: -3, w: 4.4, h: 4.9 }], 1.28)`);
    const panels = JSON.parse(runInCtx(ctx, 'JSON.stringify(__panels)'));
    const blocking = panels.filter(p => p.z + p.d / 2 > -5.2 + 1e-6 && p.z - p.d / 2 < -0.8 - 1e-6 && p.y < 4.9 - 1e-6);
    assert.deepEqual(blocking, []);
    // and the wall is still closed elsewhere: something stands beside the door and under the window band
    assert.ok(panels.some(p => p.z > 0 && p.y === 0 && p.hh >= 6.5));
  });
});

describe('H3: a job with a station cycle after the machine (print, then wash): he comes back twice', () => {
  it('print runs alone, he collects it; the wash runs alone, he collects that; only then the product', async () => {
    const ctx = setup();
    const state = getState(ctx);
    state.workshop = { known: { sla: { at: 1 } } };
    runInCtx(ctx, `
      var __log = [];
      var workshopTrip = { stop: null };
      var WORKSHOP_MACHINES = { sla: { key: 'sla', name: 'Formlabs Form 3 (SLA)', short: 'SLA printer', needs: [],
        plan: job => ({ title: 'Printing', product: job.product || 'An SLA-printed part', stops: [
          { key: 'sla', act: async ctx => { await machineStep(ctx, 'Printing a part layer by layer', 8000); __log.push('print-stop'); return true; } },
          { key: 'wash', act: async ctx => { await machineStep(ctx, 'Washing the print in IPA', 4500); __log.push('wash-stop'); return true; } },
          { key: 'clip', act: async ctx => { __log.push('clip'); return true; } }
        ], finish: () => { addMadeThing(job.product || 'An SLA-printed part', 'SLA printer'); __log.push('finish'); } }) } };
      goIntoWorkshop = async plan => { const r = []; for (const st of plan.stops) { if (plan.leave && plan.leave()) break;
        workshopTrip.stop = { key: st.key || null, i: plan.stops.indexOf(st), origIdx: st.origIdx };
        r.push(await st.act({ say() {}, work() {}, wait: ms => new Promise(res => setTimeout(res, Math.min(ms, 5))), animate: ms => new Promise(res => setTimeout(res, Math.min(ms, 5))) })); } return r; };
      buildWorkshop3D = () => {};
    `);
    assert.equal(await runInCtx(ctx, `runMachineJob('sla', {}, 'test')`), 'running');
    assert.equal(state.workshop.cycles.length, 1);
    assert.equal(state.workshop.cycles[0].durMs, 4 * 30 * 60000);
    state.workshop.cycles[0].startAt -= state.workshop.cycles[0].durMs + 1;
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), 'running');
    assert.equal(state.workshop.cycles.length, 1);
    assert.equal(state.workshop.cycles[0].stopKey, 'wash');
    assert.equal(state.workshop.cycles[0].durMs, 0.25 * 30 * 60000);
    assert.equal(state.workshop.made.length, 0);
    state.workshop.cycles[0].startAt -= state.workshop.cycles[0].durMs + 1;
    assert.equal(await runInCtx(ctx, `wsCollectCycle(state.workshop.cycles[0])`), true);
    assert.equal(state.workshop.cycles.length, 0);
    assert.deepEqual(Array.from(runInCtx(ctx, '__log')), ['print-stop', 'wash-stop', 'clip', 'finish']);
    assert.equal(state.workshop.made[0].name, 'An SLA-printed part');
  });
});

// A machine step while a tool is in his hands (js/machines.js machineStep): the hands' reach is put back as it was,
// still held. Put back plain, the lathe gouge was let go of as he walked it back to the bed (hands 43 cm off it live).
describe('a machine step keeps a held tool held', () => {
  it('the reach in his hands before the step is held again after it', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      var keloReach = { fn: null, until: 0, held: false };
      function setKeloReach(fn, ms = 600000, opts = null) { keloReach.fn = fn; keloReach.until = Date.now() + ms; keloReach.held = Boolean(opts && opts.held); }
      function clearKeloReach(fn) { if (!fn || keloReach.fn === fn) { keloReach.fn = null; keloReach.held = false; } }
      var __grips = () => ({ l: { x: 0, y: 1, z: 0 }, r: { x: 0.2, y: 1, z: 0 } });
      setKeloReach(__grips, 600000, { held: true });
    `);
    await runInCtx(ctx, `machineStep({ say() {}, work() {}, wait: () => Promise.resolve(), animate: () => Promise.resolve() }, 'Turning the bowl with the gouge', 10)`);
    assert.equal(runInCtx(ctx, 'keloReach.fn === __grips'), true);
    assert.equal(runInCtx(ctx, 'keloReach.held'), true);
    assert.ok(runInCtx(ctx, 'keloReach.until - Date.now()') > 500000);
  });
});
