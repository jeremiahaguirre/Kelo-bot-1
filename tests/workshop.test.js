'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('workshop: workshopQueueJob, workshopMoveJob, workshopBatchGroups, makerPipelineFor', () => {
  function setup() {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/itemuse.js',
      'js/machines.js',
      'js/shopmaker.js'
    ]);
    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {
        cnc: { key: 'cnc', name: 'Haas CNC Mill', short: 'CNC' },
        lathe: { key: 'lathe', name: 'Taurus Lathe', short: 'Lathe' }
      };
      function savePersistentBrainState() {}
      function renderAllUI() {}
      function showToast() {}
      function makerShowCastings() {}
      function normalizeBom(b) { return b; }
    `);
    return ctx;
  }

  it('workshopQueueJob rejects unknown machines and queues valid workshop or outside-shop machines', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `workshopQueueJob('nonexistent_machine', {})`), null);

    const job = runInCtx(ctx, `workshopQueueJob('cnc', { make: 'aluminum bracket' }, { priority: 'high' })`);
    assert.ok(job);
    assert.equal(job.machine, 'cnc');
    assert.equal(job.priority, 'high');
    assert.equal(job.status, 'queued');
    assert.equal(job.batchCount, 1);

    // Outside shop from MAKER_OUTSIDE_SHOPS (e.g. weldstudio)
    const outsideKey = runInCtx(ctx, `Object.keys(MAKER_OUTSIDE_SHOPS)[0]`);
    const outJob = runInCtx(ctx, `workshopQueueJob(${JSON.stringify(outsideKey)}, { make: 'steel frame' })`);
    assert.ok(outJob);
    assert.equal(outJob.machine, outsideKey);
  });

  it('workshopQueueJob batches identical queued jobs and upgrades priority when higher', () => {
    const ctx = setup();
    runInCtx(ctx, `
      workshopQueueJob('cnc', { make: 'gear' }, { priority: 'low' });
      workshopQueueJob('cnc', { make: 'gear' }, { priority: 'high', batchCount: 2 });
    `);
    const q = runInCtx(ctx, `workshopState().queue`);
    assert.equal(q.length, 1);
    assert.equal(q[0].batchCount, 3);
    assert.equal(q[0].priority, 'high');

    // batch: false creates a separate queue entry
    runInCtx(ctx, `workshopQueueJob('cnc', { make: 'gear' }, { batch: false })`);
    assert.equal(runInCtx(ctx, `workshopState().queue.length`), 2);
  });

  it('workshopMoveJob reorders queue items with up, down, top, bottom and handles boundaries', () => {
    const ctx = setup();
    const ids = runInCtx(ctx, `(() => {
      const a = workshopQueueJob('cnc', { make: 'A' }, { batch: false });
      const b = workshopQueueJob('cnc', { make: 'B' }, { batch: false });
      const c = workshopQueueJob('cnc', { make: 'C' }, { batch: false });
      return [a.id, b.id, c.id];
    })()`);

    // Moving first item up or top returns false
    assert.equal(runInCtx(ctx, `workshopMoveJob(${JSON.stringify(ids[0])}, 'up')`), false);
    assert.equal(runInCtx(ctx, `workshopMoveJob(${JSON.stringify(ids[0])}, 'top')`), false);

    // Move C to top -> [C, A, B]
    assert.equal(runInCtx(ctx, `workshopMoveJob(${JSON.stringify(ids[2])}, 'top')`), true);
    assert.deepEqual([...runInCtx(ctx, `workshopState().queue.map(q => q.id)`)], [ids[2], ids[0], ids[1]]);

    // Move C down -> [A, C, B]
    assert.equal(runInCtx(ctx, `workshopMoveJob(${JSON.stringify(ids[2])}, 'down')`), true);
    assert.deepEqual([...runInCtx(ctx, `workshopState().queue.map(q => q.id)`)], [ids[0], ids[2], ids[1]]);

    // Move A to bottom -> [C, B, A]
    assert.equal(runInCtx(ctx, `workshopMoveJob(${JSON.stringify(ids[0])}, 'bottom')`), true);
    assert.deepEqual([...runInCtx(ctx, `workshopState().queue.map(q => q.id)`)], [ids[2], ids[1], ids[0]]);

    // Unknown id returns false
    assert.equal(runInCtx(ctx, `workshopMoveJob('missing-id', 'up')`), false);
  });

  it('workshopBatchGroups aggregates queued jobs per machine and ignores non-queued entries', () => {
    const ctx = setup();
    runInCtx(ctx, `
      workshopQueueJob('cnc', { make: 'part1' }, { batchCount: 2 });
      workshopQueueJob('cnc', { make: 'part2' }, { batchCount: 3 });
      const done = workshopQueueJob('lathe', { make: 'shaft' }, { batchCount: 1 });
      done.status = 'done';
      workshopQueueJob('lathe', { make: 'bushing' }, { batchCount: 4 });
    `);

    const groups = runInCtx(ctx, `workshopBatchGroups()`);
    assert.equal(groups.length, 2);
    const cnc = groups.find(g => g.machine === 'cnc');
    const lathe = groups.find(g => g.machine === 'lathe');
    assert.equal(cnc.count, 2);
    assert.equal(cnc.totalRuns, 5);
    assert.equal(lathe.count, 1);
    assert.equal(lathe.totalRuns, 4);
  });

  it('workshopCancelJob and workshopSetJobPriority manage queued entries', () => {
    const ctx = setup();
    const id = runInCtx(ctx, `workshopQueueJob('cnc', { make: 'bracket' }).id`);
    assert.equal(runInCtx(ctx, `workshopSetJobPriority(${JSON.stringify(id)}, 'high')`), true);
    assert.equal(runInCtx(ctx, `workshopState().queue[0].priority`), 'high');
    assert.equal(runInCtx(ctx, `workshopCancelJob(${JSON.stringify(id)})`), true);
    assert.equal(runInCtx(ctx, `workshopState().queue.length`), 0);
    assert.equal(runInCtx(ctx, `workshopCancelJob(${JSON.stringify(id)})`), false);
  });

  it('makerPipelineFor returns multi-stage pipelines when defined and [shopKey] fallback otherwise', () => {
    const ctx = setup();
    const fallback = runInCtx(ctx, `makerPipelineFor('unknown_shop')`);
    assert.deepEqual([...fallback], ['unknown_shop']);

    const multi = runInCtx(ctx, `MAKER_CAPS.find(c => Array.isArray(c.pipeline) || Array.isArray(c.stages))`);
    assert.ok(multi, 'expected at least one multi-stage shop in MAKER_CAPS');
    const stages = runInCtx(ctx, `makerPipelineFor(${JSON.stringify(multi.key)})`);
    assert.ok(stages.length >= 2);
  });

  it('foodRecipeFor matches new FOOD_RECIPES (iced matcha latte, cedar-planked salmon, berry smoothie)', async () => {
    const ctx = setup();
    const matcha = await runInCtx(ctx, `foodRecipeFor('iced matcha latte')`);
    assert.equal(matcha.from, 'recipe');
    assert.equal(matcha.drink, true);
    assert.ok(matcha.ingredients.some(i => /matcha/i.test(i.ask)));

    const salmon = await runInCtx(ctx, `foodRecipeFor('cedar-planked salmon')`);
    assert.equal(salmon.from, 'recipe');
    assert.equal(salmon.drink, false);
    assert.ok(salmon.ingredients.some(i => /salmon/i.test(i.ask)));
    assert.ok(salmon.ingredients.some(i => /cedar/i.test(i.ask)));

    const smoothie = await runInCtx(ctx, `foodRecipeFor('berry smoothie')`);
    assert.equal(smoothie.from, 'recipe');
    assert.equal(smoothie.drink, true);
    assert.ok(smoothie.ingredients.some(i => /berries/i.test(i.ask)));
  });

  it('bomFromReading uses new MAKER_FAMILIES (greenhouse, wind_turbine)', () => {
    const ctx = setup();
    const gh = runInCtx(ctx, `bomFromReading('greenhouse', [{ title: 'Greenhouse', extract: 'A cedar and polycarbonate greenhouse.' }])`);
    assert.ok(gh);
    assert.equal(gh.emoji, '🌿');
    assert.equal(gh.site, 'spot');
    assert.ok(gh.subs.some(s => s.key === 'glazing'));

    const wt = runInCtx(ctx, `bomFromReading('wind turbine', [{ title: 'Wind turbine', extract: 'A steel mast wind turbine with rotor blades.' }])`);
    assert.ok(wt);
    assert.equal(wt.emoji, '🌬️');
    assert.equal(wt.site, 'spot');
    assert.ok(wt.subs.some(s => s.key === 'rotor'));
    assert.ok(wt.subs.some(s => s.key === 'nacelle'));

    const ks = runInCtx(ctx, `bomFromReading('kinetic sculpture', [{ title: 'Kinetic sculpture', extract: 'A wind-driven kinetic sculpture.' }])`);
    assert.ok(ks);
    assert.equal(ks.emoji, '🌬️');
  });

  it('WORKSHOP_SUPPLIES includes brassStock, opticalLens, and carbonSheet with valid schema and ITEM_KINDS rules', () => {
    const ctx = setup();
    for (const key of ['brassStock', 'opticalLens', 'carbonSheet']) {
      const s = runInCtx(ctx, `WORKSHOP_SUPPLIES[${JSON.stringify(key)}]`);
      assert.ok(s, `expected WORKSHOP_SUPPLIES.${key}`);
      assert.equal(typeof s.ask, 'string');
      assert.ok(s.re instanceof RegExp || typeof s.re.test === 'function');
      assert.ok(s.re.test(s.ask), `${key}.re should match ${key}.ask`);
      assert.ok(['stock', 'consumable', 'tooling', 'workholding', 'safety'].includes(s.kind));
      assert.equal(typeof s.per, 'number');
      assert.equal(typeof s.unit, 'string');
      assert.equal(typeof s.label, 'string');
      assert.ok(Array.isArray(s.uses) && s.uses.length > 0);
      const registered = runInCtx(ctx, `ITEM_KINDS.some(k => k.kind === ${JSON.stringify('ws ' + key)})`);
      assert.equal(registered, true, `expected ws ${key} in ITEM_KINDS`);
    }
  });

  it('MAKER_KINDS recognizes drone, lantern, compass, and terrarium and integrates with makerShopFor', () => {
    const ctx = setup();
    for (const [name, expectedKind] of [
      ['An SLS-printed nylon drone', 'drone'],
      ['A welded steel lantern', 'lantern'],
      ['A Haas-machined aluminium compass', 'compass'],
      ['A hand-blown glass terrarium', 'terrarium']
    ]) {
      const k = runInCtx(ctx, `itemKindOf(${JSON.stringify(name)})`);
      assert.equal(k.kind, expectedKind, `expected ${name} to match kind ${expectedKind}`);
    }
    const shop = runInCtx(ctx, `makerShopFor('lantern', ['steel'])`);
    assert.ok(shop && shop.cap && shop.cap.key === 'weldstudio');
    assert.equal(runInCtx(ctx, `makerFormOk(makerCap('glassstudio'), 'terrarium') && makerFits(makerCap('glassstudio'), 'terrarium')`), true);
  });

  it('makerStartOrder prunes done/cancelled orders before dropping active orders and addMadeThing guards cancelled orders', () => {
    const ctx = setup();
    runInCtx(ctx, `
      state.belongings = [];
      state.unstoredItems = [];
      state.diaryEntries = [];
      function currentPlaceLabel() { return 'his Workshop'; }
      function needsVitalsText() { return ''; }
      const s = makerState();
      for (let i = 0; i < 18; i++) {
        s.makerOrders.push({ id: 'old-' + i, name: 'Old Thing ' + i, noun: 'thing', shop: 'fdm', status: i % 2 === 0 ? 'done' : 'cancelled', at: i });
      }
      s.makerOrders.push({ id: 'active-1', name: 'Active Stool', noun: 'stool', shop: 'woodshop', status: 'waiting', at: 100 });
      s.makerOrders.push({ id: 'active-2', name: 'Active Vase', noun: 'vase', shop: 'glassstudio', status: 'ready', at: 101 });
      makerStartOrder({ noun: 'bracket', purposes: ['build'], art: false, whole: { shop: 'cnc', material: 'aluminium', name: 'A Haas-machined aluminium bracket' } });
    `);
    const orders = runInCtx(ctx, `makerState().makerOrders`);
    assert.equal(orders.length, 20);
    assert.ok(orders.some(o => o.id === 'active-1'), 'active-1 should not be dropped');
    assert.ok(orders.some(o => o.id === 'active-2'), 'active-2 should not be dropped');

    // Guard addMadeThing when order is cancelled
    const res = runInCtx(ctx, `(() => {
      makerJob = { product: 'Cancelled Part', order: { id: 'c1', status: 'cancelled' } };
      const r = addMadeThing('Cancelled Part', 'CNC');
      makerJob = null;
      return r;
    })()`);
    assert.equal(res, null);
    assert.equal(runInCtx(ctx, `state.belongings.length`), 0);
  });

  it('edm.plan uses job.metal (aluStock, tiStock, steelPlate), migtig has own learnAs, and MAKER_CAPS covers new machines without double-run pipelines', () => {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/itemuse.js',
      'js/machines.js'
    ]);
    runInCtx(ctx, `
      var POST_ANIMS = { edm: {} };
      function postStop(k, title, ms, anim, opts) { return { key: k, title, ms, opts }; }
      function madeName(prefix, mat, make, fallback) { return 'A ' + prefix + ' ' + mat + ' ' + (make || 'part'); }
      function savePersistentBrainState() {}
      function renderAllUI() {}
      function showToast() {}
      function makerShowCastings() {}
      function normalizeBom(b) { return b; }
      var WORKSHOP_MACHINES = {
        edm: { key: 'edm', name: 'Sodick Wire EDM', short: 'wire EDM' },
        migtig: { key: 'migtig', name: 'MIG/TIG welder', short: 'MIG/TIG', learnAs: 'garage' },
        haasvs1: { key: 'haasvs1', name: 'Haas VS-1', plan() {} },
        pcbline: { key: 'pcbline', name: 'PCB line', plan() {} },
        dlp: { key: 'dlp', name: 'DLP', plan() {} },
        msla: { key: 'msla', name: 'MSLA', plan() {} },
        avid60120: { key: 'avid60120', name: 'Avid 60120', plan() {} },
        altmill: { key: 'altmill', name: 'AltMill', plan() {} },
        shopsaber: { key: 'shopsaber', name: 'ShopSaber', plan() {} },
        laguna: { key: 'laguna', name: 'Laguna', plan() {} },
        haasvs3: { key: 'haasvs3', name: 'Haas VS-3', plan() {} },
        taurus: { key: 'taurus', name: 'Taurus', plan() {} }
      };
    `);
    const fs = require('node:fs');
    const path = require('node:path');
    runInCtx(ctx, fs.readFileSync(path.join(__dirname, '..', 'js/shopmaker.js'), 'utf8'));

    assert.equal(runInCtx(ctx, `WORKSHOP_MACHINES.migtig.learnAs`), 'migtig');
    assert.deepEqual([...runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.edm, { make: 'gear', metal: 'aluminium' })`)], ['edmWire', 'aluStock', 'gloves', 'safetyGlasses']);
    assert.deepEqual([...runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.edm, { make: 'gear', metal: 'titanium' })`)], ['edmWire', 'tiStock', 'gloves', 'safetyGlasses']);
    assert.deepEqual([...runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.edm, { make: 'gear', metal: 'steel' })`)], ['edmWire', 'steelPlate', 'gloves', 'safetyGlasses']);

    const aluPlan = runInCtx(ctx, `WORKSHOP_MACHINES.edm.plan({ make: 'gear', metal: 'aluminium' })`);
    assert.ok(/aluminium/i.test(aluPlan.product));
    assert.ok(/aluminium/i.test(aluPlan.stops[1].opts.speech));

    const tiPlan = runInCtx(ctx, `WORKSHOP_MACHINES.edm.plan({ make: 'gear', metal: 'titanium' })`);
    assert.ok(/titanium/i.test(tiPlan.product));
    assert.ok(/titanium/i.test(tiPlan.stops[1].opts.speech));

    for (const k of ['dlp', 'msla', 'avid60120', 'altmill', 'shopsaber', 'laguna', 'haasvs3', 'taurus']) {
      assert.ok(runInCtx(ctx, `Boolean(makerCap(${JSON.stringify(k)}))`), `expected ${k} in MAKER_CAPS`);
    }
    assert.deepEqual([...runInCtx(ctx, `makerPipelineFor('ded')`)], ['ded']);
    assert.deepEqual([...runInCtx(ctx, `makerPipelineFor('pcbmill')`)], ['pcbmill']);
  });

  it('OUTCOME_RUNNERS includes shopmaker and gadget, and WORKSHOP_SUPPLIES are wired into jobNeeds', () => {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/itemuse.js',
      'js/machines.js',
      'js/outcomes.js'
    ]);
    assert.equal(runInCtx(ctx, `typeof OUTCOME_RUNNERS.shopmaker`), 'function');
    assert.equal(runInCtx(ctx, `typeof OUTCOME_RUNNERS.gadget`), 'function');

    runInCtx(ctx, `
      var WORKSHOP_MACHINES = {
        taurus: { key: 'taurus', needs: ['bigCasting', 'faceMill'] },
        edm: { key: 'edm', needs: ['edmWire', 'steelPlate'] },
        laser: { key: 'laser', needs: ['acrylic', 'safetyGlasses'] },
        waterjet: { key: 'waterjet' },
        fdm: { key: 'fdm', needs: ['filament'] },
        haasvs3: { key: 'haasvs3', needs: ['aluStock'] },
        bandsaw: { key: 'bandsaw' },
        garage: { key: 'garage', needs: ['engineOil'] },
        woodlathe: { key: 'woodlathe', learnAs: 'wood', plan() {} }
      };
      workshopState().known.woodturning = { at: 1 };
    `);

    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.taurus, {}).includes('brassStock')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.edm, { metal: 'brass' }).includes('brassStock')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.laser, {}).includes('opticalLens')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.waterjet, { make: 'optical lens' }).includes('opticalLens')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.fdm, { make: 'carbon drone frame' }).includes('carbonSheet')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.haasvs3, { make: 'drone frame plate' }).includes('carbonSheet')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.bandsaw, {}).includes('bandsawBlade')`));
    assert.ok(runInCtx(ctx, `jobNeeds(WORKSHOP_MACHINES.garage, {}).includes('jackStands')`));
    assert.ok(runInCtx(ctx, `Boolean(WORKSHOP_SUPPLIES.tiStock)`));
    assert.equal(runInCtx(ctx, `machineKnown('woodlathe')`), true);

    // When a machine is known but missing supplies, workshopOnMyOwn returns 'needs-materials'
    runInCtx(ctx, `
      WORKSHOP_MACHINES = {
        laser: { key: 'laser', name: 'Laser', needs: ['acrylic', 'safetyGlasses'], plan() { return {}; } }
      };
      workshopState().known.laser = { at: 1 };
      workshopQueueJob('laser');
      function savePersistentBrainState() {}
      function renderAllUI() {}
      function showToast() {}
      function addItemRequest() {}
    `);
    assert.equal(runInCtx(ctx, `workshopOnMyOwn()`), 'needs-materials');
  });

  it('wsStairWaypoints and wsChooseFloorRoute support both workshop stairs and lift across floors 1, 2, and 3', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/workshopbuilding.js']);
    const check = runInCtx(ctx, `(() => {
      const pairs = [[1, 2], [2, 3], [1, 3], [3, 2], [2, 1], [3, 1]];
      const results = {};
      for (const [a, b] of pairs) {
        const pts = wsStairWaypoints(a, b);
        const first = pts[0], last = pts[pts.length - 1], endEntry = wsStairEntry(b);
        results[a + '->' + b] = {
          count: pts.length,
          startFloor: first.floor,
          endFloor: last.floor,
          endX: last.x,
          endZ: last.z,
          endY: last.y,
          expectedEndX: endEntry.x,
          expectedEndZ: endEntry.z,
          expectedEndY: wsFloorY(b),
          monotonic: b > a ? pts.every((p, i) => i === 0 || p.y >= pts[i - 1].y - 1e-6)
                           : pts.every((p, i) => i === 0 || p.y <= pts[i - 1].y + 1e-6)
        };
      }
      return {
        results,
        westRoute: wsChooseFloorRoute({ x: -6.0, z: 4.0 }, 1, 2),
        eastRoute: wsChooseFloorRoute({ x: 3.0, z: 5.5 }, 1, 2),
        f2WestRoute: wsChooseFloorRoute({ x: -3.0, z: 6.0 }, 2, 3),
        f2EastRoute: wsChooseFloorRoute({ x: 2.5, z: 5.5 }, 2, 3)
      };
    })()`);

    for (const [key, r] of Object.entries(check.results)) {
      assert.ok(r.count >= 6, `${key} should have switchback waypoints`);
      assert.equal(r.endX, r.expectedEndX, `${key} endX`);
      assert.equal(r.endZ, r.expectedEndZ, `${key} endZ`);
      assert.ok(Math.abs(r.endY - r.expectedEndY) < 1e-6, `${key} endY`);
      assert.ok(r.monotonic, `${key} y should move monotonically`);
    }
    assert.equal(check.westRoute, 'stairs');
    assert.equal(check.eastRoute, 'lift');
    assert.equal(check.f2WestRoute, 'stairs');
    assert.equal(check.f2EastRoute, 'lift');
  });
});

describe('shopmaker: naming a shop in Talk is not an order', () => {
  function setup() {
    return createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/machines.js', 'js/shopmaker.js']);
  }

  it('questions and compliments that mention the weld studio or batch plant start nothing', () => {
    const ctx = setup();
    ['How is the batch plant doing?', 'Is the welding table clean?', 'I love your concrete plant',
      'What did you weld at the welding table today?', 'Did you build anything at the batch plant?', 'Build something at the weld shop'].forEach(msg => {
      assert.equal(runInCtx(ctx, `parseExplicitShopAsk(${JSON.stringify(msg)})`), null, msg);
    });
  });

  it('a real request at a named shop still becomes a maker order there', () => {
    const ctx = setup();
    const a = runInCtx(ctx, `parseExplicitShopAsk('Build a gate at the welding shop')`);
    assert.equal(a.shop, 'weldstudio');
    assert.equal(a.what, 'gate');
    const b = runInCtx(ctx, `parseExplicitShopAsk('Can you pour a birdbath at the batch plant?')`);
    assert.equal(b.shop, 'batchplant');
  });

  // The whole Talk path (machines.js and shopmaker.js wrap parseUseRequest from js/skills.js)
  function talk() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/skills.js', 'js/itemuse.js', 'js/machines.js', 'js/shopmaker.js']);
    runInCtx(ctx, `var WORKSHOP_MACHINES = { cnc: { key: 'cnc', name: 'Haas CNC Mill', short: 'CNC' } };`);
    return msg => runInCtx(ctx, `(() => { const r = parseUseRequest(${JSON.stringify(msg)}); return r && r.maker ? r.maker : null; })()`);
  }

  it("the shop's own name is not a verb and an item, and questions about a shop are not orders", () => {
    const ask = talk();
    ['Tell me about the weld table', 'Nice weld shop!', 'Can you tell me what you made at the weld studio?',
      'Could the batch plant make more concrete?', 'Did you make me a stool at the weld shop?'].forEach(msg => {
      assert.equal(ask(msg), null, msg);
    });
  });

  it('a vague ask makes up no item, with or without a shop named', () => {
    const ask = talk();
    ['Make me something at the batch plant', 'Make me something', 'make me anything', 'Build me some stuff'].forEach(msg => {
      assert.equal(ask(msg), null, msg);
    });
  });

  it('real requests still become maker orders', () => {
    const ask = talk();
    assert.deepEqual({ ...ask('make me a stool') }, { what: 'stool' });
    assert.deepEqual({ ...ask('Weld me a gate at the weld shop') }, { what: 'gate', shop: 'weldstudio' });
    assert.deepEqual({ ...ask('Can you pour a birdbath at the batch plant?') }, { what: 'birdbath', shop: 'batchplant' });
    assert.deepEqual({ ...ask('Make me a planter at the batch plant please') }, { what: 'planter', shop: 'batchplant' });
  });
});
