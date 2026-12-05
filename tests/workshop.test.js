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
});
