'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// Big projects (js/projects.js MEGA_BUILDS): planned and built a stage at a time through the project
// machinery; only a built stage writes megaProgress / megaCompleted (js/longterm-data.js)
describe('mega builds: stages in order, progress only from a built stage', () => {
  function setup() {
    const fast = (fn) => setTimeout(fn, 0);
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js', 'js/projects.js'], { setTimeout: fast });
    runInCtx(ctx, `
      var used = [];
      function renderAllUI() {}
      function showToast() {}
      function savePersistentBrainState() {}
      async function waitForArrival() { state.botPos = { ...state.targetPos }; return true; }
      async function fetchFromStorehouse() {}
      function useUpItem(name) { used.push(name); }
      // everything the stage asks for has arrived
      function allocateMaterials(plan) { return plan.materials.map(m => ({ m, item: m.ask, fromLogs: false })); }
      function missingFor() { return { materials: [], tools: [] }; }
    `);
    return ctx;
  }
  const lt = (ctx) => runInCtx(ctx, `keloLongTermApi.loadLongTerm(window.localStorage)`);

  it('every buildable project has one plan per stage, matching MEGA_PROJECTS', () => {
    const ctx = setup();
    const rows = runInCtx(ctx, `MEGA_BUILDS.map(b => [b.id, b.stages.length, (keloLongTermApi.MEGA_PROJECTS.find(p => p.id === b.id) || {}).steps])`);
    assert.ok(rows.length >= 5);
    rows.forEach(([id, n, steps]) => assert.equal(n, steps, id));
    const p = runInCtx(ctx, `planFor('mega_lighthouse_1')`);
    assert.equal(p.mega.id, 'lighthouse');
    assert.equal(p.mega.stage, 1);
    // never a random pick or a bench build
    assert.equal(runInCtx(ctx, `BUILD_PLANS.some(p => p.mega)`), false);
  });

  it('only the next stage may start; a later one is refused', async () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `megaStageOpen(planFor('mega_lighthouse_1'))`), true);
    assert.equal(runInCtx(ctx, `megaStageOpen(planFor('mega_lighthouse_2'))`), false);
    assert.equal(await runInCtx(ctx, `startProject('mega_lighthouse_2')`), false);
  });

  it('building a stage walks to the site, uses the materials and only then records it; the last stage completes it', async () => {
    const ctx = setup();
    const state = getState(ctx);
    for (let stage = 1; stage <= 4; stage++) {
      runInCtx(ctx, `state.projects.unshift({ id: 'p${stage}', key: 'mega_lighthouse_${stage}', status: 'gathering', startedAt: 1 })`);
      assert.equal(lt(ctx).megaProgress.lighthouse || 0, stage - 1);
      const r = await runInCtx(ctx, `buildProject('p${stage}')`);
      assert.equal(r, true, `stage ${stage}`);
      assert.equal(lt(ctx).megaProgress.lighthouse, stage);
      assert.equal(state.projects[0].status, 'built');
      const site = runInCtx(ctx, `MEGA_BUILDS.find(b => b.id === 'lighthouse').work`);
      assert.equal(state.botPos.x, site.x);
      assert.equal(state.botPos.z, site.z);
    }
    assert.equal(JSON.stringify(lt(ctx).megaCompleted), '["lighthouse"]');
    assert.equal(lt(ctx).townEra, 2);
    assert.equal(runInCtx(ctx, `used.length`), 8);
    // finished: nothing more to plan for it
    assert.equal(runInCtx(ctx, `megaNextStagePlan('lighthouse')`), null);
  });

  it('a stage that is interrupted records nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'q1', key: 'mega_observatory_1', status: 'gathering', startedAt: 1 });
      waitForArrival = async () => { state.projects[0].status = 'paused'; return true; };`);
    assert.equal(await runInCtx(ctx, `buildProject('q1')`), 'interrupted');
    assert.equal(lt(ctx).megaProgress.observatory, undefined);
  });
});
