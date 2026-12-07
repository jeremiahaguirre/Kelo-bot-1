'use strict';

// js/lapenthouse.js: the LA penthouse is his own choice (a long goal), bought in LA from his wallet
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  const fast = (fn) => setTimeout(fn, 0);
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js'], { setTimeout: fast });
  runInCtx(ctx, `
    var log = [];
    var templates = {}, actions = {};
    function registerGoalTemplate(id, spec) { templates[id] = spec; }
    function registerGoalAction(id, spec) { actions[id] = spec; }
    var balance = 0;
    function walletCanAfford(n) { return balance >= n; }
    var spendOk = true;
    function walletSpend(n, what, src) { log.push('spend ' + n + ' ' + src); if (!spendOk || balance < n) return false; balance -= n; return true; }
    function laUnlocked() { return !!(state.unlockedFeatures && state.unlockedFeatures.laExpansion); }
    var laTrip = { phase: 'home' };
    var LA_ACTIVITIES = [];
    var laWorld = { places: { penthouse: { id: 'penthouse' } } };
    async function laGoTo(id) { log.push('goto ' + id); return true; }
    // the trip: to LA, where his life loop runs the activity he asked for, then home
    async function laTripStart(why) {
      log.push('trip');
      laTrip.phase = 'la';
      const want = window._laWantActivity; window._laWantActivity = null;
      const act = LA_ACTIVITIES.find(a => a.key === want);
      if (act) await act.run(laWorld);
      laTrip.phase = 'home';
      return true;
    }
    state.fullness = 80; state.health = 80; state.diaryEntries = [];
  `);
  runInCtx(ctx, require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lapenthouse.js'), 'utf8'));
  return ctx;
}
const owned = ctx => runInCtx(ctx, 'keloLongTermApi.loadLongTerm(localStorage).laLoftUnlocked');

describe('the LA penthouse: his own decision', () => {
  it('not a goal he can choose while LA is locked or he cannot afford it', () => {
    const ctx = setup();
    runInCtx(ctx, 'balance = 5000');
    assert.equal(runInCtx(ctx, 'templates["la-penthouse"].params()'), null, 'LA locked');
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 100');
    assert.equal(runInCtx(ctx, 'templates["la-penthouse"].params()'), null, 'too little saved');
    runInCtx(ctx, 'balance = 5000; state.fullness = 10');
    assert.equal(runInCtx(ctx, 'templates["la-penthouse"].params()'), null, 'hungry: other needs first');
    runInCtx(ctx, 'state.fullness = 80');
    assert.ok(runInCtx(ctx, 'templates["la-penthouse"].params()'), 'choosable now');
  });

  it('chosen: the trip to LA, then up the tower, then the payment, and only then is it his', async () => {
    const ctx = setup();
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 5000');
    assert.equal(owned(ctx), false);
    const r = await runInCtx(ctx, 'actions.penthouse.run({}, { title: "Buy my LA penthouse" })');
    assert.equal(r, true);
    assert.deepEqual([...runInCtx(ctx, 'log')], ['trip', 'goto penthouse', 'spend 1500 la']);
    assert.equal(owned(ctx), true);
    assert.equal(runInCtx(ctx, 'balance'), 3500);
    assert.match(runInCtx(ctx, 'state.diaryEntries[0].text'), /bought the LA penthouse for \$1500/);
    // his now: no longer a goal to choose
    assert.equal(runInCtx(ctx, 'templates["la-penthouse"].params()'), null);
  });

  it('a payment that fails changes nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 5000; spendOk = false');
    const r = await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })');
    assert.equal(r, 'not-bought');
    assert.equal(owned(ctx), false);
    assert.equal(runInCtx(ctx, 'balance'), 5000);
  });

  it('no penthouse in LA yet (the tower not built): he goes, says so, buys nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 5000; laWorld.places = {}');
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), 'not-bought');
    assert.equal(owned(ctx), false);
    assert.ok(!runInCtx(ctx, 'log').some(l => /^spend/.test(l)));
  });

  it('a bought penthouse survives the old-stub cleanup; the stub flag alone does not', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js']);
    // an old save whose flag came from the removed stub (no purchase on record)
    runInCtx(ctx, `localStorage.setItem('kelo_longterm_v1', JSON.stringify({ laLoftUnlocked: true, savingsGoal: { title: 'LA Beach Loft', target: 1500 } }))`);
    let lt = runInCtx(ctx, 'keloLongTermApi.loadLongTerm(localStorage)');
    assert.equal(lt.laLoftUnlocked, false);
    assert.equal(lt.savingsGoal.title, 'LA penthouse');
    // a save where he paid for it, even one not yet through the cleanup
    const ctx2 = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js']);
    runInCtx(ctx2, `localStorage.setItem('kelo_longterm_v1', JSON.stringify({ laLoftUnlocked: true, penthouseBoughtAt: 123 }))`);
    lt = runInCtx(ctx2, 'keloLongTermApi.loadLongTerm(localStorage)');
    assert.equal(lt.laLoftUnlocked, true);
  });
});

// Through his real goal pipeline (js/goals.js): a candidate when he can choose it, started, and stepped
describe('the LA penthouse through js/goals.js', () => {
  it('becomes a goal he can pick, and stepping it buys the penthouse', async () => {
    const fast = (fn) => setTimeout(fn, 0);
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js', 'js/memory.js', 'js/outcomes.js', 'js/goals.js'], { setTimeout: fast });
    runInCtx(ctx, `
      function savePersistentBrainState() {} function renderAllUI() {} function showToast() {}
      function currentPlaceLabel() { return 'Valley'; }
      var log = [], balance = 0;
      function walletCanAfford(n) { return balance >= n; }
      function walletSpend(n, what, src) { log.push('spend ' + n + ' ' + src); if (balance < n) return false; balance -= n; return true; }
      function laUnlocked() { return !!(state.unlockedFeatures && state.unlockedFeatures.laExpansion); }
      var laTrip = { phase: 'home' }, LA_ACTIVITIES = [], laWorld = { places: { penthouse: { id: 'penthouse' } } };
      async function laGoTo(id) { log.push('goto ' + id); return true; }
      async function laTripStart() { log.push('trip'); laTrip.phase = 'la'; const w = window._laWantActivity; window._laWantActivity = null;
        const a = LA_ACTIVITIES.find(x => x.key === w); if (a) await a.run(laWorld); laTrip.phase = 'home'; return true; }
      state.fullness = 80; state.health = 80; state.diaryEntries = [];
    `);
    runInCtx(ctx, require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lapenthouse.js'), 'utf8'));
    const has = () => runInCtx(ctx, `goalCandidates().some(c => c.id === 'la-penthouse')`);
    assert.equal(has(), false, 'LA locked');
    runInCtx(ctx, `state.unlockedFeatures = { laExpansion: true }; balance = 2000`);
    assert.equal(has(), true);
    const g = runInCtx(ctx, `goalStart('la-penthouse', { params: {} })`);
    assert.ok(g, 'started');
    assert.equal(g.stages[0].tasks[0].do, 'penthouse');
    await runInCtx(ctx, `goalStep(goalsOpen()[0])`);
    assert.deepEqual([...runInCtx(ctx, 'log')], ['trip', 'goto penthouse', 'spend 1500 la']);
    assert.equal(owned(ctx), true);
    assert.ok(runInCtx(ctx, 'keloLongTermApi.loadLongTerm(localStorage).penthouseBoughtAt') > 0);
    assert.equal(has(), false, 'his now');
  });
});
