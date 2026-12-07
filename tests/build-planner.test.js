'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

describe('build-planner: queueBuildEntry, startOrQueueBuild, processBuildQueue', () => {
  function setup() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/assembly.js']);
    runInCtx(ctx, `
      var scheduled = [];
      var activeBuildResult = null;
      var activeProjectResult = null;
      var startedProjects = [];
      var researchedBuilds = [];
      function activeProject() { return activeProjectResult; }
      function startProject(key, why) { startedProjects.push({ key, why }); return true; }
      function researchBuild(target, thought, why) { researchedBuilds.push({ target, thought, why }); return true; }
      function tryKey(k, fn) { return fn(); }
      function doWhenFree(fn, opts) { scheduled.push({ fn, opts }); }
      function savePersistentBrainState() {}
      function showToast() {}
      function renderAllUI() {}
      // Override activeBuild from assembly.js if needed via state.buildProjects
    `);
    return ctx;
  }

  it('queueBuildEntry normalizes priority, kind, and rejects empty names', () => {
    const ctx = setup();
    const state = getState(ctx);
    assert.equal(runInCtx(ctx, `queueBuildEntry({ name: '   ' })`), null);
    assert.equal(state.buildQueue.length, 0);

    const item1 = runInCtx(ctx, `queueBuildEntry({ kind: 'plan', key: 'shed', name: 'Tool Shed', priority: 'high' })`);
    const item2 = runInCtx(ctx, `queueBuildEntry({ target: 'Go-Kart', priority: 'invalid' })`);
    assert.equal(item1.kind, 'plan');
    assert.equal(item1.priority, 'high');
    assert.equal(item2.kind, 'bom');
    assert.equal(item2.priority, 'normal');
    assert.equal(item2.name, 'Go-Kart');
    assert.equal(state.buildQueue.length, 2);
  });

  it('processBuildQueue respects busy/building/practicing/sleeping/assemblyJobRunning locks', () => {
    const ctx = setup();
    const state = getState(ctx);
    runInCtx(ctx, `queueBuildEntry({ name: 'Canoe', target: 'Canoe' })`);

    for (const flag of ['isBusy', 'isBuilding', 'isPracticing', 'isSleeping']) {
      state[flag] = true;
      assert.equal(runInCtx(ctx, `processBuildQueue()`), false, `should not run when ${flag} is true`);
      assert.equal(state.buildQueue.length, 1);
      state[flag] = false;
    }

    runInCtx(ctx, `assemblyJobRunning = true;`);
    assert.equal(runInCtx(ctx, `processBuildQueue()`), false);
    runInCtx(ctx, `assemblyJobRunning = false;`);
    assert.equal(state.buildQueue.length, 1);
  });

  it('processBuildQueue picks high > normal > low priority and preserves FIFO order within priority', () => {
    const ctx = setup();
    const state = getState(ctx);
    runInCtx(ctx, `
      queueBuildEntry({ name: 'Low Item', priority: 'low' });
      queueBuildEntry({ name: 'Normal 1', priority: 'normal' });
      queueBuildEntry({ name: 'High 1', priority: 'high' });
      queueBuildEntry({ name: 'High 2', priority: 'high' });
      queueBuildEntry({ name: 'Normal 2', priority: 'normal' });
    `);

    const order = [];
    while (state.buildQueue.length) {
      const ok = runInCtx(ctx, `processBuildQueue()`);
      assert.equal(ok, true);
      const last = runInCtx(ctx, `scheduled[scheduled.length - 1].opts.key`);
      order.push(last);
      // Reset planning lock so next item can be dequeued
      runInCtx(ctx, `assemblyPlanningPending = false;`);
    }

    assert.deepEqual(order, [
      'build:High 1',
      'build:High 2',
      'build:Normal 1',
      'build:Normal 2',
      'build:Low Item'
    ]);
  });

  it('processBuildQueue skips bom items when activeBuild() is busy, but still starts eligible plan items', () => {
    const ctx = setup();
    const state = getState(ctx);
    // Simulate an active build project in state.buildProjects
    state.buildProjects = [{ id: 'bp-1', name: 'Existing Build', status: 'building' }];
    runInCtx(ctx, `
      queueBuildEntry({ kind: 'bom', name: 'Blocked BOM', priority: 'high' });
      queueBuildEntry({ kind: 'plan', key: 'greenhouse', name: 'Greenhouse', priority: 'low' });
    `);

    const ok = runInCtx(ctx, `processBuildQueue()`);
    assert.equal(ok, true);
    assert.equal(state.buildQueue.length, 1);
    assert.equal(state.buildQueue[0].name, 'Blocked BOM');
    const lastKey = runInCtx(ctx, `scheduled[scheduled.length - 1].opts.key`);
    assert.equal(lastKey, 'project:greenhouse');
  });

  it('startOrQueueBuild queues when queueOnly=true or when planning is pending, and starts immediately when free', () => {
    const ctx = setup();
    const state = getState(ctx);

    assert.equal(runInCtx(ctx, `startOrQueueBuild({ name: 'Queued First' }, true)`), true);
    assert.equal(state.buildQueue.length, 1);

    assert.equal(runInCtx(ctx, `startOrQueueBuild({ name: 'Immediate Build' }, false)`), true);
    assert.equal(runInCtx(ctx, `assemblyPlanningPending`), true);
    assert.equal(state.buildQueue.length, 1);

    // Next bom startOrQueueBuild while assemblyPlanningPending is true should queue instead
    assert.equal(runInCtx(ctx, `startOrQueueBuild({ name: 'Queued While Pending' }, false)`), true);
    assert.equal(state.buildQueue.length, 2);
  });
  it('a planning job dropped unrun clears its flag and goes back in the queue', () => {
    const ctx = setup();
    const state = getState(ctx);
    assert.equal(runInCtx(ctx, `startOrQueueBuild({ name: 'Canoe', target: 'Canoe' }, false)`), true);
    assert.equal(runInCtx(ctx, `assemblyPlanningPending`), true);
    const job = runInCtx(ctx, `scheduled[0]`);
    assert.equal(typeof job.opts.onDrop, 'function');
    job.opts.onDrop();
    assert.equal(runInCtx(ctx, `assemblyPlanningPending`), false);
    assert.equal(state.buildQueue.length, 1);
    assert.equal(state.buildQueue[0].name, 'Canoe');

    assert.equal(runInCtx(ctx, `startOrQueueBuild({ kind: 'plan', key: 'shed', name: 'Tool Shed' }, false)`), true);
    assert.equal(runInCtx(ctx, `projectPlanningPending`), true);
    runInCtx(ctx, `scheduled[1].opts.onDrop()`);
    assert.equal(runInCtx(ctx, `projectPlanningPending`), false);
    assert.equal(state.buildQueue.length, 2);
  });
  it('a plan keeps the reason it was made (his own big project is not "Requested by Human")', () => {
    const ctx = setup();
    runInCtx(ctx, `startOrQueueBuild({ kind: 'plan', key: 'mega_x_1', name: 'X', why: 'My Big Project' })`);
    runInCtx(ctx, `scheduled[scheduled.length - 1].fn()`);
    assert.equal(runInCtx(ctx, `startedProjects[0].why`), 'My Big Project');
    // and through the queue
    runInCtx(ctx, `activeProjectResult = { id: 'busy' }`);
    runInCtx(ctx, `startOrQueueBuild({ kind: 'plan', key: 'mega_y_1', name: 'Y', why: 'My Big Project' })`);
    assert.equal(runInCtx(ctx, `state.buildQueue[0].why`), 'My Big Project');
    runInCtx(ctx, `activeProjectResult = null; projectPlanningPending = false; processBuildQueue()`);
    runInCtx(ctx, `scheduled[scheduled.length - 1].fn()`);
    assert.equal(runInCtx(ctx, `startedProjects[1].why`), 'My Big Project');
    // a human's request still says so
    runInCtx(ctx, `projectPlanningPending = false; startOrQueueBuild({ kind: 'plan', key: 'bench', name: 'Bench' })`);
    runInCtx(ctx, `scheduled[scheduled.length - 1].fn()`);
    assert.equal(runInCtx(ctx, `startedProjects[2].why`), 'Requested by Human');
  });
});

describe('doWhenFree: a job that expires unrun calls its onDrop', () => {
  it('runs onDrop once when the job is dropped', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
    runInCtx(ctx, `var dropped = 0; state.isBusy = true; doWhenFree(() => true, { key: 'x', delayMs: 0, maxWaitMs: -1, onDrop: () => { dropped++; } });`);
    await new Promise(r => setTimeout(r, 80));
    assert.equal(runInCtx(ctx, `dropped`), 1);
    assert.equal(runInCtx(ctx, `hasQueuedFreeJob()`), false);
    assert.equal(runInCtx(ctx, `dropped`), 1);
  });
});
