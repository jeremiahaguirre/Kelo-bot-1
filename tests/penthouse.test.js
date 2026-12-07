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
    assert.match(runInCtx(ctx, 'state.diaryEntries[0].text'), /went to the LA penthouse's tower and bought it for \$1500/);
    // his now: no longer a goal to choose
    assert.equal(runInCtx(ctx, 'templates["la-penthouse"].params()'), null);
  });

  it('a payment that fails changes nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 5000; spendOk = false');
    const r = await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })');
    assert.equal(r, 'no-money');
    // he says what happened: he got to the tower (this build has no lift sequence), not that he looked round it
    assert.match(runInCtx(ctx, 'state.speechBubble'), /got to the LA penthouse's tower, but I don't have the \$1500/);
    assert.equal(owned(ctx), false);
    assert.equal(runInCtx(ctx, 'balance'), 5000);
  });

  it('no penthouse in LA yet (the tower not built): he goes, says so, buys nothing', async () => {
    const ctx = setup();
    runInCtx(ctx, 'state.unlockedFeatures = { laExpansion: true }; balance = 5000; laWorld.places = {}');
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), 'no-tower');
    assert.equal(owned(ctx), false);
    assert.ok(!runInCtx(ctx, 'log').some(l => /^spend/.test(l)));
  });

  it('with the tower\'s lift sequence: up, a look round, the payment up there, then down; the diary says so', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.unlockedFeatures = { laExpansion: true }; balance = 5000;
      async function laPenthouseViewing(W, pay) { log.push('lobby', 'lift up', 'look round'); const paid = pay(); log.push(paid ? 'paid up there' : 'not paid', 'lift down'); return { up: true, paid }; }`);
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), true);
    assert.deepEqual([...runInCtx(ctx, 'log')], ['trip', 'goto penthouse', 'lobby', 'lift up', 'look round', 'spend 1500 la', 'paid up there', 'lift down']);
    assert.match(runInCtx(ctx, 'state.diaryEntries[0].text'), /rode the lift to the top\. I looked round the LA penthouse/);
  });

  it('with the lift sequence, short of money at the top: he says he looked round it, and it is not his', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.unlockedFeatures = { laExpansion: true }; balance = 5000; spendOk = false;
      async function laPenthouseViewing(W, pay) { const paid = pay(); return { up: true, paid }; }`);
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), 'no-money');
    assert.match(runInCtx(ctx, 'state.speechBubble'), /I looked round the LA penthouse, but I don't have the \$1500/);
    assert.equal(owned(ctx), false);
  });

  it('a trip that will not start now is not a failure, and he says nothing about going', async () => {
    const ctx = setup();
    runInCtx(ctx, `state.unlockedFeatures = { laExpansion: true }; balance = 5000; state.speechBubble = 'before';
      laTripStart = async () => false;`);
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), false);
    assert.equal(runInCtx(ctx, 'state.speechBubble'), 'before');
    assert.equal(runInCtx(ctx, 'window._laWantActivity'), null);
  });

  it('the step ends as soon as the outcome is known (not after the whole trip)', async () => {
    const ctx = setup();
    // a trip that would last long after the failed purchase
    runInCtx(ctx, `state.unlockedFeatures = { laExpansion: true }; balance = 5000; spendOk = false;
      laTripStart = async () => { laTrip.phase = 'la'; const a = LA_ACTIVITIES.find(x => x.key === window._laWantActivity); window._laWantActivity = null;
        if (a) await a.run(laWorld); return new Promise(() => {}); };   // (he stays in LA: the trip never ends here)`);
    const t0 = Date.now();
    assert.equal(await runInCtx(ctx, 'actions.penthouse.run({}, { title: "x" })'), 'no-money');
    assert.ok(Date.now() - t0 < 5000, 'ended ' + (Date.now() - t0) + ' ms after');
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

  function pipeline(extra) {
    const fast = (fn) => setTimeout(fn, 0);
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/longterm-data.js', 'js/memory.js', 'js/outcomes.js', 'js/goals.js', 'js/goaltemplates.js'], { setTimeout: fast });
    runInCtx(ctx, `
      function savePersistentBrainState() {} function renderAllUI() {} function showToast(t) { toasts.push(t); }
      function currentPlaceLabel() { return 'Valley'; }
      var log = [], toasts = [], balance = 2000;
      function walletCanAfford(n) { return balance >= n; }
      function walletSpend(n, what, src) { log.push('spend ' + n + ' ' + src); if (balance < n) return false; balance -= n; return true; }
      function laUnlocked() { return true; }
      var laTrip = { phase: 'home' }, LA_ACTIVITIES = [], laWorld = { places: { penthouse: { id: 'penthouse' } } };
      async function laGoTo(id) { log.push('goto ' + id); return true; }
      async function laTripStart() { log.push('trip'); laTrip.phase = 'la'; const w = window._laWantActivity; window._laWantActivity = null;
        const a = LA_ACTIVITIES.find(x => x.key === w); if (a) await a.run(laWorld); laTrip.phase = 'home'; return true; }
      state.fullness = 80; state.health = 80; state.happiness = 50; state.diaryEntries = []; state.unlockedFeatures = { laExpansion: true };
      ${extra || ''}
    `);
    runInCtx(ctx, require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'lapenthouse.js'), 'utf8'));
    return ctx;
  }

  it('once he has saved enough he picks it himself (no force): first of what he could take up', () => {
    const ctx = pipeline('Math.random = () => 0.01;');
    const c = runInCtx(ctx, 'goalCandidates()');
    assert.equal(c[0].id, 'la-penthouse', JSON.stringify(c.map(x => [x.id, x.score])));
    const g = runInCtx(ctx, 'goalsMaybePick()');
    assert.ok(g && g.template === 'la-penthouse');
    assert.equal(g.title, 'Buy my LA penthouse');
    // the diary keeps LA in capitals
    assert.match(runInCtx(ctx, 'state.diaryEntries[0].text'), /buy my LA penthouse/);
  });

  it('his dream is taken up as soon as he can afford it, even with two other goals going and no pick due', () => {
    const ctx = pipeline('');
    runInCtx(ctx, `balance = 0; goalsState().lastPickAt = Date.now();
      ['g-x', 'g-y'].forEach(id => goalsState().list.push({ id, template: 'other-' + id, title: 'Something else', status: 'active', stages: [{ name: 'a', tasks: [{ do: 'x', status: 'todo' }] }], stage: 0, workDays: [], log: [] }));`);
    assert.equal(runInCtx(ctx, 'goalsOpen().length'), 2);
    assert.equal(runInCtx(ctx, 'goalsMaybePick()'), null, 'not while he cannot afford it');
    runInCtx(ctx, 'balance = 2000');
    const g = runInCtx(ctx, 'goalsMaybePick()');
    assert.ok(g && g.template === 'la-penthouse');
    assert.equal(runInCtx(ctx, 'goalsOpen().length'), 3);
    // and only once
    assert.equal(runInCtx(ctx, 'goalsMaybePick()'), null);
  });

  it('a purchase that keeps failing ends the goal as not reached: no "Goal reached", no reward', async () => {
    const ctx = pipeline('');
    runInCtx(ctx, `walletSpend = (n) => { log.push('spend ' + n); return false; };`);
    runInCtx(ctx, `goalStart('la-penthouse', { params: {} })`);
    const happy = runInCtx(ctx, 'state.happiness');
    for (let i = 0; i < 6 && runInCtx(ctx, 'goalsOpen().length'); i++) {
      runInCtx(ctx, `(function () { const g = goalsOpen()[0]; g.blocker = null; g.status = 'active'; if (typeof activityCooldowns !== 'undefined') Object.keys(activityCooldowns).forEach(k => delete activityCooldowns[k]); })();`);
      await runInCtx(ctx, `goalStep(goalsOpen()[0])`);
    }
    assert.equal(runInCtx(ctx, 'goalsOpen().length'), 0);
    const h = runInCtx(ctx, 'goalsState().history[0]');
    assert.equal(h.status, 'abandoned');
    assert.equal(owned(ctx), false);
    assert.ok(!runInCtx(ctx, 'state.diaryEntries').some(d => /Goal reached/.test(d.mood)), 'no "Goal reached"');
    assert.ok(!runInCtx(ctx, 'toasts').some(t => /reached his goal/.test(t)));
    assert.ok(runInCtx(ctx, 'state.happiness') <= happy, 'no reward');
    // and the diary does not leak the action key
    assert.ok(!runInCtx(ctx, 'state.diaryEntries').some(d => /\bla (went|differently)|Trying la\b/.test(d.text + ' ' + d.mood)));
  });
});

