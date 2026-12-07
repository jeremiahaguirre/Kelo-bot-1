'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// Big projects (js/projects.js MEGA_BUILDS): planned and built a stage at a time through the project
// machinery; only a built stage writes megaProgress / megaCompleted (js/longterm-data.js)
describe('mega builds: stages in order, progress only from a built stage', () => {
  function setup() {
    const fast = (fn) => setTimeout(fn, 0);
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/projects.js'], { setTimeout: fast });
    runInCtx(ctx, `
      var used = [], carried = [], planned = [];
      function renderAllUI() {}
      function showToast() {}
      function savePersistentBrainState() {}
      async function waitForArrival() { state.botPos = { ...state.targetPos }; return true; }
      async function fetchFromStorehouse() {}
      function setCarriedObject(o) { carried.push(o); }
      // (the real useUpItem and forgetItem: js/itemuse.js, js/disposal.js)
      function missingFor() { return { materials: [], tools: [] }; }
      function startOrQueueBuild(entry) { planned.push(entry); return true; }
      // what his human sent: the parcels carry the names he asked for
      function give(names) { names.forEach(n => state.belongings.push({ name: n, category: 'material' })); }
      function giveStage(key) { give(planFor(key).materials.map(m => m.ask)); }
      state.belongings = []; state.requestsToUser = [];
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
      runInCtx(ctx, `state.projects.unshift({ id: 'p${stage}', key: 'mega_lighthouse_${stage}', status: 'gathering', startedAt: 1 }); giveStage('mega_lighthouse_${stage}')`);
      assert.equal(lt(ctx).megaProgress.lighthouse || 0, stage - 1);
      const r = await runInCtx(ctx, `buildProject('p${stage}')`);
      assert.equal(r, true, `stage ${stage}`);
      assert.equal(lt(ctx).megaProgress.lighthouse, stage);
      assert.equal(state.projects[0].status, 'built');
      const site = runInCtx(ctx, `megaWorkSpot(MEGA_BUILDS.find(b => b.id === 'lighthouse'))`);
      assert.equal(state.botPos.x, site.x);
      assert.equal(state.botPos.z, site.z);
      // the landmark's name is a proper name: never lower-cased
      if (stage < 4) assert.equal(state.moodTitle, `Built the Okanagan Island Lighthouse ${['rock plinth and tower', 'red band and gallery', 'lantern room and cap'][stage - 1]}`);
    }
    assert.equal(JSON.stringify(lt(ctx).megaCompleted), '["lighthouse"]');
    assert.equal(lt(ctx).townEra, 2);
    // every material really went: nothing left over for a later stage
    assert.equal(runInCtx(ctx, `state.belongings.length`), 0);
    // finished: nothing more to plan for it
    assert.equal(runInCtx(ctx, `megaNextStagePlan('lighthouse')`), null);
  });

  it('a stage uses its materials up for real (rebar, glass, a beacon: things with no use count)', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'r1', key: 'mega_lighthouse_1', status: 'gathering', startedAt: 1 }); giveStage('mega_lighthouse_1')`);
    assert.equal(runInCtx(ctx, `itemKindOf('Lengths of rebar') && itemKindOf('Lengths of rebar').per ? 'counted' : 'not counted'`), 'not counted');
    assert.equal(await runInCtx(ctx, `buildProject('r1')`), true);
    assert.equal(runInCtx(ctx, `ownedItemNames().length`), 0);
    // nothing left over to count toward the observatory's footing
    assert.deepEqual([...runInCtx(ctx, `allocateMaterials(planFor('mega_observatory_1')).map(a => a.item)`)], [null, null]);
  });

  it('a stage that is interrupted records nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'q1', key: 'mega_observatory_1', status: 'gathering', startedAt: 1 }); giveStage('mega_observatory_1');
      waitForArrival = async () => { state.projects[0].status = 'paused'; return true; };`);
    assert.equal(await runInCtx(ctx, `buildProject('q1')`), 'interrupted');
    assert.equal(lt(ctx).megaProgress.observatory, undefined);
    // his hands are empty again (whatever he carried out is put down)
    assert.equal(runInCtx(ctx, `carried[carried.length - 1]`), null);
  });

  it('a stage takes exactly what he asked for: not look-alikes, not his firewood', () => {
    const ctx = setup();
    const key = 'mega_lighthouse_2';   // red masonry paint, steel railing sections
    runInCtx(ctx, `give(['A steel water bottle', 'A can of paint', 'A stack of firewood logs', 'unknown thing'])`);
    assert.deepEqual([...runInCtx(ctx, `allocateMaterials(planFor('${key}')).map(a => a.item)`)], [null, null]);
    // the parcels with the names he asked for (an article in front does not matter)
    runInCtx(ctx, `give(['a can of red exterior masonry paint', 'Steel railing sections'])`);
    assert.deepEqual([...runInCtx(ctx, `allocateMaterials(planFor('${key}')).map(a => a.item)`)], ['a can of red exterior masonry paint', 'Steel railing sections']);
    // a lumber stage never takes firewood logs, even with a saw
    runInCtx(ctx, `state.toolInventory.push('A hand saw')`);
    assert.equal(runInCtx(ctx, `allocateMaterials(planFor('mega_ferry_pier_1')).some(a => a.item || a.fromLogs)`), false);
  });

  it('he must really be at the site: short of it, nothing is built, used or recorded', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 's1', key: 'mega_lighthouse_1', status: 'gathering', startedAt: 1 }); giveStage('mega_lighthouse_1');
      waitForArrival = async () => { state.botPos = { x: state.targetPos.x + 10, z: state.targetPos.z }; return false; };`);
    assert.equal(await runInCtx(ctx, `buildProject('s1')`), 'interrupted');
    assert.equal(lt(ctx).megaProgress.lighthouse, undefined);
    assert.equal(runInCtx(ctx, `state.belongings.length`), 2);
    assert.equal(runInCtx(ctx, `state.projects[0].status`), 'gathering');
    assert.match(runInCtx(ctx, `state.speechBubble`), /couldn't get to/);
  });

  it('materials that went missing while he worked: nothing used, nothing recorded', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'm1', key: 'mega_lighthouse_1', status: 'gathering', startedAt: 1 }); giveStage('mega_lighthouse_1');
      const arrive = waitForArrival;
      waitForArrival = async () => { await arrive(); state.belongings = state.belongings.filter(b => !/blocks/i.test(b.name)); return true; };`);
    assert.equal(await runInCtx(ctx, `buildProject('m1')`), 'interrupted');
    assert.equal(lt(ctx).megaProgress.lighthouse, undefined);
    assert.equal(runInCtx(ctx, `state.belongings.length`), 1);   // (the concrete mix is still his)
    assert.match(runInCtx(ctx, `state.speechBubble`), /concrete blocks/);
  });

  it('a stage left open that can no longer be built in order is closed, so the right one can be planned', () => {
    const ctx = setup();
    const ltNow = lt(ctx);
    ltNow.megaProgress.lighthouse = 2;
    runInCtx(ctx, `keloLongTermApi.saveLongTerm(${JSON.stringify(ltNow)}, window.localStorage)`);
    runInCtx(ctx, `state.projects.push({ id: 'old', key: 'mega_lighthouse_2', status: 'gathering', startedAt: 1 },
      { id: 'early', key: 'mega_observatory_3', status: 'gathering', startedAt: 1 })`);
    // the out-of-order stage's letters are still open at the Post Office
    runInCtx(ctx, `missingFor = plan => ({ materials: plan.materials, tools: [] }); requestMissing(planFor('mega_observatory_3'))`);
    assert.equal(runInCtx(ctx, `state.requestsToUser.filter(r => !r.fulfilled).length`), 2);
    assert.equal(runInCtx(ctx, `megaCloseStale()`), 2);
    // closed with it, so they no longer fill the cap on open letters
    assert.equal(runInCtx(ctx, `state.requestsToUser.filter(r => !r.fulfilled).length`), 0);
    assert.equal(runInCtx(ctx, `state.projects.find(p => p.id === 'old').status`), 'built');
    assert.equal(runInCtx(ctx, `state.projects.find(p => p.id === 'early').status`), 'abandoned');
    assert.equal(runInCtx(ctx, `activeProject()`), null);
    assert.equal(runInCtx(ctx, `megaNextStagePlan('lighthouse').key`), 'mega_lighthouse_3');
    assert.equal(runInCtx(ctx, `megaNextStagePlan('observatory').key`), 'mega_observatory_1');
  });

  it('planning on his own: his reason, not while his letters are full, not an abandoned stage, not too often', () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.push({ id: 'ab', key: 'mega_lighthouse_1', status: 'abandoned', abandonedAt: Date.now() })`);
    // abandoned a moment ago: not planned again yet, not even from the button
    assert.equal(runInCtx(ctx, `megaNextStagePlan('lighthouse')`), null);
    runInCtx(ctx, `for (let i = 0; i < KELO_OPEN_REQUESTS_CAP; i++) state.requestsToUser.push({ id: 'r' + i, fulfilled: false })`);
    assert.equal(runInCtx(ctx, `megaPlanOnMyOwn()`), false, 'too many letters waiting');
    runInCtx(ctx, `state.requestsToUser = []`);
    assert.equal(runInCtx(ctx, `megaPlanOnMyOwn()`), true);
    const e = runInCtx(ctx, `planned[0]`);
    assert.equal(e.why, 'My Big Project');
    assert.notEqual(e.key, 'mega_lighthouse_1');
    // and then not again for a while
    assert.equal(runInCtx(ctx, `megaPlanOnMyOwn()`), false);
    assert.equal(runInCtx(ctx, `planned.length`), 1);
  });

  it('he says only what he really asked for', () => {
    const ctx = setup();
    runInCtx(ctx, `for (let i = 0; i < KELO_OPEN_REQUESTS_CAP; i++) state.requestsToUser.push({ id: 'r' + i, fulfilled: false })`);
    const miss = runInCtx(ctx, `requestMissing(Object.assign({}, planFor('mega_lighthouse_1'), { tools: [] }))`);
    assert.equal(miss.asked.length, 0);
    assert.equal(miss.unsent.length, 0);   // (missingFor is stubbed to nothing missing here)
    runInCtx(ctx, `missingFor = plan => ({ materials: plan.materials, tools: [] })`);
    const m2 = runInCtx(ctx, `requestMissing(planFor('mega_lighthouse_1'))`);
    assert.deepEqual([...m2.asked], []);
    assert.equal(m2.unsent.length, 2);
    assert.equal(runInCtx(ctx, `addItemRequest('A thing', 'material', 'x', 'y')`), false);
    runInCtx(ctx, `state.requestsToUser = []`);
    const m3 = runInCtx(ctx, `requestMissing(planFor('mega_lighthouse_1'))`);
    assert.equal(m3.asked.length, 2);
    assert.equal(m3.unsent.length, 0);
  });
});

// js/woodshop.js wraps buildProject: only a lumber stage of a big project is milled in the woodshop
describe('mega builds: the woodshop mills wood stages only', () => {
  it('a concrete stage goes straight to its site; a lumber stage is milled first', async () => {
    const fast = (fn) => setTimeout(fn, 0);
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/projects.js', 'js/workshopbuilding.js', 'js/machines.js', 'js/woodshop.js'], { setTimeout: fast });
    runInCtx(ctx, `
      var milled = [];
      function renderAllUI() {} function showToast() {} function savePersistentBrainState() {}
      async function waitForArrival() { state.botPos = { ...state.targetPos }; return true; }
      async function fetchFromStorehouse() {}
      missingFor = () => ({ materials: [], tools: [] });
      millProjectInWoodshop = async plan => { milled.push(plan.key); return true; };
      state.belongings = [];
      const give = key => planFor(key).materials.forEach(m => state.belongings.push({ name: m.ask }));
      give('mega_lighthouse_1'); give('mega_ferry_pier_1');
      state.projects.unshift({ id: 'c1', key: 'mega_lighthouse_1', status: 'gathering', startedAt: 1 });
      state.projects.unshift({ id: 'w1', key: 'mega_ferry_pier_1', status: 'gathering', startedAt: 1 });
    `);
    assert.equal(await runInCtx(ctx, `buildProject('c1')`), true);
    assert.equal(await runInCtx(ctx, `buildProject('w1')`), true);
    assert.deepEqual([...runInCtx(ctx, 'milled')], ['mega_ferry_pier_1']);
  });
});
