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
});
