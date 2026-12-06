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
});
