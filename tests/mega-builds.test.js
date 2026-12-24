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

      // the world clock in the tests: each look at it is 10 real minutes later (a third of a world hour)
      var fakeNow = 1.7e12; megaNow = () => (fakeNow += 600000);
      // he works a stage in sessions: back to it until it is built or something stops him for good
      async function buildUntil(id) { for (let i = 0; i < 2000; i++) { const r = await buildProject(id); if (r !== 'stopped for now' && r !== 'not now') return r; } return 'gave up'; }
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
      runInCtx(ctx, `state.megaCureUntil = {}`);   // (the cure between stages: its own test below)
      const r = await runInCtx(ctx, `buildUntil('p${stage}')`);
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
    assert.equal(await runInCtx(ctx, `buildUntil('r1')`), true);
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
    runInCtx(ctx, `give(['2 gallons of red exterior masonry paint', '7 steel railing sections (1.5 m)'])`);
    assert.deepEqual([...runInCtx(ctx, `allocateMaterials(planFor('${key}')).map(a => a.item)`)], ['2 gallons of red exterior masonry paint', '7 steel railing sections (1.5 m)']);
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

  // --- game time (Jeremiah, 7 Dec 2026): a stage takes its real hours on the world clock ---------------
  it('a stage takes its real hours of work (world hours: 30 real minutes each) and concrete cures after', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `MEGA_HOUR_MS`), 30 * 60000);
    // real hours, and (Jeremiah, 8 Dec) a tenth of them in game: real quantities, shorter build hours
    assert.equal(runInCtx(ctx, `planFor('mega_lighthouse_1').mega.realHours`), 231);
    assert.equal(runInCtx(ctx, `planFor('mega_lighthouse_1').mega.hours`), 23.1);
    assert.equal(runInCtx(ctx, `planFor('mega_lighthouse_1').mega.cureHours`), 67.2);
    assert.equal(runInCtx(ctx, `planFor('mega_observatory_1').mega.cureHours`), 16.8);
    // the real quantities: 26 m³ of concrete and 140 m² of blockwork for the rock and the 14 m tower
    assert.deepEqual([...runInCtx(ctx, `planFor('mega_lighthouse_1').materials.map(m => m.haul.n)`)], [1530, 1750]);
    assert.equal(runInCtx(ctx, `MEGA_BUILD_PLANS.every(p => p.mega.hours > 0)`), true);
    assert.equal(runInCtx(ctx, `megaHoursText(231)`), '9 days and 15 hours');
    assert.equal(runInCtx(ctx, `megaHoursText(0.5)`), '30 minutes');
  });
  it('he works in sessions: one stops after 4 world hours with the work kept; the next carries on without fetching again', async () => {
    const ctx = setup();
    runInCtx(ctx, `var fetched = 0; fetchFromStorehouse = async () => { fetched++; };
      state.projects.unshift({ id: 'g1', key: 'mega_observatory_1', status: 'gathering', startedAt: 1 }); giveStage('mega_observatory_1');
      megaWalkTo = async spot => { state.botPos = { x: spot.x, z: spot.z }; return true; };`);
    assert.equal(await runInCtx(ctx, `buildProject('g1')`), 'stopped for now');
    const w = runInCtx(ctx, `state.projects[0].work`);
    assert.ok(w.workedMs >= 4 * 1800000 - 600000 && w.workedMs <= 4 * 1800000 + 600000, `worked ${w.workedMs / 1800000} h`);
    assert.equal(w.carried, true);
    assert.equal(runInCtx(ctx, 'fetched'), 2);
    assert.equal(lt(ctx).megaProgress.observatory, undefined, 'nothing counts until the stage is done');
    assert.match(runInCtx(ctx, `state.speechBubble`), /% done, about \d+ (minute|hour|day)/);
    // straight away he is on a break; then back to it, from where he was, nothing fetched again
    assert.equal(await runInCtx(ctx, `buildProject('g1')`), 'not now');
    assert.equal(await runInCtx(ctx, `buildUntil('g1')`), true);
    assert.equal(runInCtx(ctx, 'fetched'), 2);
    assert.equal(lt(ctx).megaProgress.observatory, 1);
  });
  it('a stack of boards or a pallet never comes out of the Storehouse in his arms', async () => {
    const ctx = setup();
    runInCtx(ctx, `var inArms = [], bulk = []; fetchFromStorehouse = async n => { inArms.push(n); }; storeTakeOut = n => { bulk.push(n); };
      var P = MEGA_BUILD_PLANS.find(p => p.materials.some(m => m.haul) && p.materials.some(m => !m.haul));
      megaLongTerm().lt.megaProgress[P.mega.id] = P.mega.stage - 1; state.projects.unshift({ id: 'g1', key: P.key, status: 'gathering', startedAt: 1 }); giveStage(P.key);
      megaHaul = async () => true; megaWalkTo = async spot => { state.botPos = { x: spot.x, z: spot.z }; return true; };`);
    await runInCtx(ctx, `buildProject('g1')`);
    const n = JSON.parse(runInCtx(ctx, `JSON.stringify([P.materials.filter(m => m.haul).length, P.materials.filter(m => !m.haul).length, bulk.length, inArms.length])`));
    assert.deepEqual([n[2], n[3]], [n[0], n[1]]);
  });
  it('BUG-366: what he brought stands on the work spot: he walks to the nearest free place beside it, near enough to work; a free spot is his goal itself', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
      state.botPos = { x: 10, z: 0 };
      pointBlocked = (x, z) => Math.abs(z) < 0.9 && Math.abs(x) < 5;   // (a bundle of 6 m bars, lying across it)
      const q = megaFreeSpot({ x: 0, z: 0 }), at = { x: 0, z: 9 };
      return { d: Math.hypot(q.x, q.z), shut: pointBlocked(q.x, q.z), most: MEGA_AT_SITE - 0.4, same: megaFreeSpot(at) === at };
    })())`));
    assert.ok(!r.shut && r.d <= r.most, JSON.stringify(r));
    assert.equal(r.same, true);
  });
  it('he does not build in the dark, asleep, or hungry: nothing is added', async () => {
    const ctx = setup();
    runInCtx(ctx, `{ const L = megaLongTerm(); L.lt.megaProgress.lighthouse = 1; L.api.saveLongTerm(L.lt, window.localStorage); }
      state.projects.unshift({ id: 'n1', key: 'mega_lighthouse_2', status: 'gathering', startedAt: 1 }); giveStage('mega_lighthouse_2');`);
    runInCtx(ctx, `var hour = 22; worldNow = () => ({ hour });`);
    assert.equal(await runInCtx(ctx, `buildProject('n1')`), 'not now');
    runInCtx(ctx, `hour = 10; state.isSleeping = false; state.fullness = 10;`);
    assert.equal(await runInCtx(ctx, `buildProject('n1')`), 'not now');
    assert.equal(runInCtx(ctx, `megaWork(state.projects[0]).workedMs`), 0);
    // nightfall while he works stops him, with the work so far kept
    runInCtx(ctx, `state.fullness = 90; let calls = 0; worldNow = () => ({ hour: ++calls > 4 ? 20 : 10 });`);
    assert.equal(await runInCtx(ctx, `buildProject('n1')`), 'stopped for now');
    assert.match(runInCtx(ctx, `state.speechBubble`), /dark/);
    assert.ok(runInCtx(ctx, `megaWork(state.projects[0]).workedMs`) > 0);
  });
  it('a reload half-way keeps what was done: the saved project carries on from there', async () => {
    const ctx = setup();
    runInCtx(ctx, `{ const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }
      state.projects.unshift({ id: 'h1', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); giveStage('mega_ferry_pier_5');`);
    assert.equal(await runInCtx(ctx, `buildProject('h1')`), 'stopped for now');
    const saved = JSON.stringify(runInCtx(ctx, `({ projects: state.projects, belongings: state.belongings })`));
    // a fresh game from that save (the long-term plan: lighthouse stage 1 built)
    const ctx2 = setup();
    runInCtx(ctx2, `const s = ${saved}; state.projects = s.projects; state.belongings = s.belongings;
      var fetched = 0; fetchFromStorehouse = async () => { fetched++; };`);
    runInCtx(ctx2, `{ const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }`);
    const before = runInCtx(ctx2, `megaStageProgress(state.projects[0], planFor('mega_ferry_pier_5')).frac`);
    assert.ok(before > 0.6 && before < 0.9, `${before}`);
    assert.equal(await runInCtx(ctx2, `buildUntil('h1')`), true);
    assert.equal(runInCtx(ctx2, 'fetched'), 0, 'the materials were already at the site');
    assert.equal(lt(ctx2).megaProgress.ferry_pier, 5);
  });
  it('an old save: a stage under way with no record of work starts from nothing and loads', () => {
    const ctx = setup();
    const w = runInCtx(ctx, `megaWork({ id: 'o', key: 'mega_lighthouse_1', status: 'gathering' })`);
    assert.deepEqual({ ...w }, { workedMs: 0, sessions: 0, restUntil: 0, carried: false });
    assert.deepEqual({ ...runInCtx(ctx, 'state.megaCureUntil') }, {});
  });
  it('fresh concrete cures before the next stage is planned or built on it', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'k1', key: 'mega_observatory_1', status: 'gathering', startedAt: 1 }); giveStage('mega_observatory_1');`);
    assert.equal(await runInCtx(ctx, `buildUntil('k1')`), true);
    const until = runInCtx(ctx, `state.megaCureUntil.observatory`), now = runInCtx(ctx, 'fakeNow');
    assert.ok(until - now > 16 * 1800000 && until - now < 17 * 1800000, 'a tenth of 7 days: 16.8 world hours to go');
    assert.equal(runInCtx(ctx, `megaNextStagePlan('observatory')`), null);
    runInCtx(ctx, `state.projects.unshift({ id: 'k2', key: 'mega_observatory_2', status: 'gathering', startedAt: 1 }); giveStage('mega_observatory_2');`);
    assert.equal(await runInCtx(ctx, `buildProject('k2')`), 'not now');
    runInCtx(ctx, `fakeNow = state.megaCureUntil.observatory + 1; state.projects.shift();`);
    assert.equal(runInCtx(ctx, `megaNextStagePlan('observatory').key`), 'mega_observatory_2');
  });

  it('a bulk material goes out on his forklift a pallet a trip, or load by load (wheelbarrow or hand), every trip walked', async () => {
    const run = async (extra) => {
      const ctx = setup();
      runInCtx(ctx, `var walks = 0, drives = [];
        megaWalkTo = async spot => { walks++; state.botPos = { x: spot.x, z: spot.z }; return true; };
        { const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }
        ${extra}
        state.projects.unshift({ id: 'pl', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); giveStage('mega_ferry_pier_5');`);
      assert.equal(await runInCtx(ctx, `buildUntil('pl')`), true);
      return { walks: runInCtx(ctx, 'walks'), drives: runInCtx(ctx, 'drives.length'), hauled: runInCtx(ctx, 'JSON.stringify(state.projects[0].work.hauled)') };
    };
    // 69 decking boards: by hand 3 a trip = 23 trips out and 22 back, plus the screws carried out once
    const hand = await run('');
    assert.equal(hand.drives, 0);
    assert.equal(hand.walks, 23 + 22 + 1);
    assert.equal(hand.hauled, '{"0":69,"1":"set"}');
    const barrow = await run(`state.belongings.push({ name: 'A wheelbarrow', category: 'tool' });`);
    assert.equal(barrow.walks, 12 + 11 + 1);
    const fork = await run(`state.vehicles = [{ id: 'f1', name: 'Electric forklift', x: 0, z: 0, charge: 80 }];
      theForklift = () => state.vehicles[0]; forkliftCharge = v => v.charge; readyToOperate = () => true;
      driveVehicle = async () => true; megaPalletPut = () => true;
      megaForkPallet = async (p, v, plain, to) => { drives.push(to); state.botPos = { x: to.x, z: to.z }; return true; };`);
    assert.equal(fork.drives, 1, 'one pallet');
    assert.equal(fork.walks, 1, 'only the screws walked out');
    // (its pallet's place in the picture all the time, or no way for the truck: by hand then, it never stops for good)
    const truck = `state.vehicles = [{ id: 'f1', name: 'Electric forklift', x: 0, z: 0, charge: 80 }]; theForklift = () => state.vehicles[0]; forkliftCharge = v => v.charge; readyToOperate = () => true; driveVehicle = async () => true;`;
    const seen = await run(truck + `megaPalletPut = () => false; megaForkPallet = async () => { drives.push(1); return true; };`);
    assert.deepEqual([seen.drives, seen.walks, seen.hauled], [0, 46, '{"0":69,"1":"set"}']);
    const stuck = await run(truck + `megaPalletPut = () => true; megaForkPallet = async () => { drives.push(1); return false; };`);
    assert.deepEqual([stuck.drives, stuck.walks, stuck.hauled], [6, 46, '{"0":69,"1":"set"}'], 'the forklift is tried again after every four loads');
  });
  it('hauling stops for the dark with what is out kept, and carries on from there', async () => {
    const ctx = setup();
    runInCtx(ctx, `var walks = 0; megaWalkTo = async spot => { walks++; state.botPos = { x: spot.x, z: spot.z }; return true; };
      { const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }
      let calls = 0; worldNow = () => ({ hour: ++calls > 6 ? 20 : 10 });
      state.projects.unshift({ id: 'hd', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); giveStage('mega_ferry_pier_5');`);
    assert.equal(await runInCtx(ctx, `buildProject('hd')`), 'stopped for now');
    const out = runInCtx(ctx, `state.projects[0].work.hauled[0]`);
    assert.ok(out > 0 && out < 69, `${out} out`);
    assert.match(runInCtx(ctx, 'state.speechBubble'), /I'll bring the rest/);
    runInCtx(ctx, `worldNow = () => ({ hour: 10 });`);
    assert.equal(await runInCtx(ctx, `buildUntil('hd')`), true);
    assert.equal(runInCtx(ctx, `state.projects[0].work.hauled[0]`), 69);
  });

  it('a stage with a pallet or more of something asks for a forklift, unless he already has one', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js', 'js/disposal.js', 'js/longterm-data.js', 'js/projects.js']);
    runInCtx(ctx, `state.belongings = []; state.vehicles = []; state.toolInventory = [];`);
    assert.deepEqual([...runInCtx(ctx, `planFor('mega_lighthouse_1').tools`)], ['hammer', 'forklift']);
    assert.deepEqual([...runInCtx(ctx, `planFor('mega_boathouse_restore_4').tools`)], ['hammer', 'drill']);   // 10 bundles: under a pallet
    assert.ok(runInCtx(ctx, `missingFor(planFor('mega_lighthouse_1')).tools`).includes('forklift'));
    assert.equal(runInCtx(ctx, `BUILD_TOOLS.forklift.ask`), 'An electric workshop forklift');
    runInCtx(ctx, `state.vehicles.push({ id: 'f', name: 'Electric forklift' });`);
    assert.ok(!runInCtx(ctx, `missingFor(planFor('mega_lighthouse_1')).tools`).includes('forklift'));
  });

  it('what is set down at the site stays there: it is listed as at the site until the stage is built in', async () => {
    const ctx = setup();
    runInCtx(ctx, `megaWalkTo = async spot => { state.botPos = { x: spot.x, z: spot.z }; return true; };
      { const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }
      state.projects.unshift({ id: 'st', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); giveStage('mega_ferry_pier_5');`);
    assert.deepEqual([...runInCtx(ctx, 'megaItemsAtSite()')], []);
    assert.equal(await runInCtx(ctx, `buildProject('st')`), 'stopped for now');
    assert.deepEqual([...runInCtx(ctx, 'megaItemsAtSite()')], ['69 cedar decking boards (3 m)', '2 boxes of deck screws']);
    assert.equal(await runInCtx(ctx, `buildUntil('st')`), true);
    assert.deepEqual([...runInCtx(ctx, 'megaItemsAtSite()')], []);
  });

  it('if something else sends him off while he works (his hunger, a research trip) the session stops with the work kept; it does not fight it', async () => {
    const ctx = setup();
    runInCtx(ctx, `megaWalkTo = async spot => { state.botPos = { x: spot.x, z: spot.z }; return true; };
      { const L = megaLongTerm(); L.lt.megaProgress.ferry_pier = 4; L.api.saveLongTerm(L.lt, window.localStorage); }
      state.projects.unshift({ id: 'sa', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); giveStage('mega_ferry_pier_5');
`);
    // a tick that moves him off with a different target, as eatSomething does
    runInCtx(ctx, `var ticks = 0; const st = setTimeout; setTimeout = (fn, ms) => { if (ms === MEGA_TICK_MS && ++ticks === 6) { state.botPos = { x: state.botPos.x + 6, z: state.botPos.z }; state.targetPos = { x: 5, z: 12 }; } return st(fn, 0); };`);
    const r = await runInCtx(ctx, `buildProject('sa')`);
    assert.equal(r, 'stopped for now');
    assert.match(runInCtx(ctx, 'state.speechBubble'), /something else came up/);
    assert.equal(runInCtx(ctx, `state.projects[0].work.lastOff.sentAway`), true);
    assert.ok(runInCtx(ctx, `state.projects[0].work.workedMs`) > 0);
  });
  it('he stops to eat or drink before his needs routine takes him off (below 45, it acts at 35)', () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'hn', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); state.fullness = 44; state.hydration = 90; var hr = 10; worldNow = () => ({ hour: hr });`);
    assert.equal(runInCtx(ctx, `megaWhyNotNow(state.projects[0])`), 'I need to eat first');
    runInCtx(ctx, `state.fullness = 90; state.hydration = 44;`);
    assert.equal(runInCtx(ctx, `megaWhyNotNow(state.projects[0])`), 'I need a drink first');
    runInCtx(ctx, `state.hydration = 90;`);
    assert.equal(runInCtx(ctx, `megaWhyNotNow(state.projects[0])`), null);
  });

  it('he stops to recharge before bed takes him (his charge is state.health; below 40, bed at 30: BUG-25)', () => {
    const ctx = setup();
    runInCtx(ctx, `state.projects.unshift({ id: 'hc', key: 'mega_ferry_pier_5', status: 'gathering', startedAt: 1 }); state.fullness = 90; state.hydration = 90; state.health = 39; var hr = 10; worldNow = () => ({ hour: hr });`);
    assert.equal(runInCtx(ctx, `megaWhyNotNow(state.projects[0])`), 'I need to recharge first');
    runInCtx(ctx, `state.health = 80;`);
    assert.equal(runInCtx(ctx, `megaWhyNotNow(state.projects[0])`), null);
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

      // the world clock in the tests: each look at it is 10 real minutes later (a third of a world hour)
      var fakeNow = 1.7e12; megaNow = () => (fakeNow += 600000);
      // he works a stage in sessions: back to it until it is built or something stops him for good
      async function buildUntil(id) { for (let i = 0; i < 2000; i++) { const r = await buildProject(id); if (r !== 'stopped for now' && r !== 'not now') return r; } return 'gave up'; }
    `);
    assert.equal(await runInCtx(ctx, `buildUntil('c1')`), true);
    assert.equal(await runInCtx(ctx, `buildUntil('w1')`), true);
    assert.deepEqual([...runInCtx(ctx, 'milled')], ['mega_ferry_pier_1']);
  });
});
