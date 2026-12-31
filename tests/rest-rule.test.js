'use strict';
// BUG-704, 706: the whole day. What he has just done rests, look-ups are gathered into one sitting at NetNode, one welding plan waits at a time, and he goes
// to bed at night.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const c = createGameContext(['js/sitedata.js', 'js/siteterrain.js', 'js/agent.js', 'js/loopguard.js', 'js/disposal.js', 'js/goaltemplates.js', 'js/readydeeds.js', 'js/goldvein.js', 'js/needs.js', 'js/workshop.js']);
runInCtx(c, 'globalThis.WIND_SOCK_SPOT = { x: MAP_LAYOUT.windSock.x, z: MAP_LAYOUT.windSock.z };');   // (js/wind.js; how far a place is counts now, BUG-788)
runInCtx(c, `globalThis.__at = Date.UTC(2026, 6, 1); Date.now = () => __at; globalThis.__w = { isNight: false, hour: 12, season: 'Summer' }; globalThis.worldNow = () => __w;
  setInterval = () => 0; renderAllUI = () => {}; savePersistentBrainState = () => {}; globalThis.agendaWorking = null; globalThis.__went = [];
  globalThis.interiorVisitNow = null;
  globalThis.__look = key => { if (netLater(key, () => __look(key))) return false; __went.push(key); return true; };
  globalThis.__fresh = () => { __at += 86400000; state.activityCooldowns = {}; __went = []; netList.length = 0; agendaWorking = null; interiorVisitNow = null; recentActivities.length = 0; Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isSleeping: false, isCollectingMail: false, riding: null }); };`);
const run = s => { const r = runInCtx(c, s); return r === undefined ? r : JSON.parse(JSON.stringify(r)); };

describe('one sitting at NetNode', () => {
  it('the first look-up goes; what he thinks of afterwards waits on the list, once each', () => {
    run('__fresh()');
    assert.deepEqual(run(`[__look('a'), (pursuitDone('netnode'), __look('b')), __look('b'), __look('c'), __went, netList.length]`), [true, false, false, false, ['a'], 2]);
  });
  it('the next sitting does the whole list', () => {
    run('__fresh(); pursuitDone("netnode"); ["a", "b", "c"].forEach(__look);');
    assert.equal(run('netListGo()') || run('__went.length') > 0, false);   // still resting: he does not set off
    run('interiorVisitNow = { key: "cyber", readyAt: Date.now(), leaving: false }; for (let i = 0; i < 5; i++) netListGo();');
    assert.deepEqual(run('__went'), ['a', 'b', 'c']);
  });
  it('after three hours of his day he goes by himself', () => {
    run('__fresh(); pursuitDone("netnode"); __look("a"); __at += 5460000; netListGo();');
    assert.deepEqual(run('__went'), ['a']);
  });
  it('what the task in hand waits for or a visitor asks goes at once', () => {
    run('__fresh(); pursuitDone("netnode"); agendaWorking = "t"; __look("task"); agendaWorking = null; netAtOnce(() => __look("asked")); const f = netKeep(() => __look("later")); f(); __look("own");');
    assert.deepEqual(run('__went'), ['task', 'asked']);
  });
  it('he does not pick browsing while NetNode rests', () => {
    run('__fresh()'); assert.equal(run('canTry("browse")'), true);
    assert.equal(run('(pursuitDone("netnode"), canTry("browse"))'), false);
  });
});

describe('what he has just done rests', () => {
  it('a story by the fire, a row or a flight not again for three hours of his day', async () => {
    for (const k of ['campfirestory', 'boat', 'balloon', 'wade']) {
      run('__fresh()'); await runInCtx(c, `Promise.resolve(tryActivity('${k}', async () => true)).then(() => new Promise(r => setTimeout(r, 5)))`);
      run("recentActivities.push('walk', 'walk2')");
      assert.equal(run(`canTry('${k}')`), false, k); assert.equal(run(`(__at += 5300000, canTry('${k}'))`), false, k); assert.equal(run(`(__at += 200000, canTry('${k}'))`), true, k);
    }
  });
  it('the shore is one place, however he spends his time there; with all at rest there is still one deed, the one done longest ago', () => {
    run('__fresh(); lakeFrozen = () => false; isRaining = () => false; readyDone(readyDeed("shore-sit"));');
    assert.equal(run('readyDeedsOpen().some(d => /^shore/.test(d.key))'), false);
    run('readyDeedsNow().filter(d => !/^shore/.test(d.key)).forEach(d => { __at += 1000; readyDone(d); });');
    assert.deepEqual(run('readyDeedsOpen().map(d => d.key.slice(0, 5))'), ['shore']);
  });
});

describe('one welding plan', () => {
  it('while a piece waits to be welded no new one is thought up', () => {
    run('__fresh(); state.pendingBuilds = [{ creation: { title: "Arch" } }]');
    assert.equal(run('Array.from({ length: 400 }, () => generateProceduralDecision({ raw: true })).filter(d => d.build).length'), 0);
    assert.ok(run('(state.pendingBuilds = [{ creation: { title: "Arch", welded: true } }], Array.from({ length: 400 }, () => generateProceduralDecision({ raw: true })).filter(d => d.build).length)') > 0);
  });
});

describe('bed', () => {
  it('at night once, with a full battery too; not by day, not twice in a night', () => {
    run('__fresh(); state.sleptAt = 0; state.health = 100');
    assert.deepEqual(run('[nightBedDue(), (__w = { isNight: true, hour: 20 }, nightBedDue()), (__w = { isNight: true, hour: 22 }, nightBedDue()), (state.sleptAt = __at, __at += 1800000, nightBedDue()), (__at += 6 * 3600000, nightBedDue())]'), [false, false, true, false, true]);
  });
});
