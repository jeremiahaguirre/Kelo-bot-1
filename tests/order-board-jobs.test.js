'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

function board() {
  const { run } = loadBundle();
  run(`showToast = savePersistentBrainState = renderAllUI = renderWorkshopBrain = vorderRenderSoon = () => {};
    state.workshop = {}; state.belongings = []; state.unstoredItems = []; vorderEnsureState().open = [];
    var custom = () => vorderBuildCandidates().filter(c => c.workshopMachine);
    var put = c => { const o = { ...c, id: 'vo-1', status: 'open', expiresAtHour: vorderWorldHours() + 20, queuedWorkshop: false }; vorderEnsureState().open.push(o); return o; };`);
  return run;
}

test('BUG-26: 3D prints are offered too, and what the machine makes answers the order', () => {
  const run = board();
  const got = JSON.parse(run(`(() => { const seen = {}; for (let i = 0; i < 600; i++) custom().forEach(c => { seen[c.workshopMachine + '|' + c.reqs[0].name] = { ...c, made: WORKSHOP_MACHINES[c.workshopMachine].plan({ make: c.workshopMake }).product }; }); return JSON.stringify(Object.values(seen)); })()`));
  const machines = new Set(got.map(c => c.workshopMachine));
  ['fdm', 'sla', 'sls', 'mjf', 'woodshop'].forEach(k => assert.ok(machines.has(k), `no ${k} order in 600 boards`));
  assert.equal(['dmls', 'ebm', 'ded', 'binder'].some(k => machines.has(k)), false, 'a metal print at the price of a plastic one');
  got.forEach(c => {
    assert.equal(c.made, c.reqs[0].name);
    assert.equal(/-printed.*-printed|-built.*-built/.test(c.made), false, c.made);
  });
});

test('BUG-26: a print he made fills the order', () => {
  const run = board();
  run(`var c = null; while (!c) c = custom().find(x => x.workshopMachine === 'fdm') || null; put(c); addMadeThing(c.reqs[0].name, 'FDM printer');`);
  assert.equal(run('vorderReqHave(c.reqs[0])'), 1);
  assert.equal(run('vorderCanFulfil(vorderEnsureState().open[0])'), true);
});

for (const how of ['declined', 'expired', 'filled from his shelves']) {
  test(`BUG-27: an order that is ${how} leaves no Workshop job behind; other jobs and one under way stay`, () => {
    for (const old of [false, true]) for (const started of [false, true]) {
      const run = board();
      run(`var c = custom()[0]; const o = put(c); workshopQueueJob(o.workshopMachine, { make: 'a different thing' }, { batch: false }); vorderAcceptOrder('vo-1');`);
      assert.equal(run('state.workshop.queue.length'), 2);
      if (old) run(`delete vorderEnsureState().open[0].workshopJobId`);
      if (started) run(`state.workshop.queue[1].status = 'running'`);
      if (how === 'declined') run(`vorderDeclineOrder('vo-1')`);
      if (how === 'expired') run(`vorderEnsureState().open[0].expiresAtHour = 0; vorderPruneExpired()`);
      if (how === 'filled from his shelves') run(`addMadeThing(c.reqs[0].name, 'shop'); vorderFulfilOrder('vo-1')`);
      assert.equal(run('vorderEnsureState().open.length'), 0);
      assert.deepEqual(JSON.parse(run('JSON.stringify(state.workshop.queue.map(q => q.job.make))')).length, started ? 2 : 1);
      assert.equal(run('state.workshop.queue[0].job.make'), 'a different thing');
    }
  });
}

test('BUG-34: a sold thing he had not put away yet is off that list too', () => {
  const run = board();
  run(`addMadeThing('A handmade maple stool', 'woodshop'); addMadeThing('A turned cherry bowl', 'lathe');
    vorderConsumeReq({ type: 'belonging', name: 'A handmade maple stool', need: 1 });`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(state.unstoredItems)')), ['A turned cherry bowl']);
});

test('BUG-147: two jobs queued in the same millisecond never share an id', () => {
  const run = board();
  const ids = JSON.parse(run(`(() => { const now = Date.now, rnd = Math.random; Date.now = () => 1800000000000; Math.random = () => 0.5;
    try { ['one', 'two', 'three'].forEach(make => workshopQueueJob('fdm', { make }, { batch: false })); } finally { Date.now = now; Math.random = rnd; }
    return JSON.stringify(state.workshop.queue.map(q => q.id)); })()`));
  assert.equal(new Set(ids).size, 3, ids.join(' '));
  run('workshopCancelJob(state.workshop.queue[1].id)');
  assert.deepEqual(JSON.parse(run('JSON.stringify(state.workshop.queue.map(q => q.job.make))')), ['one', 'three']);
});
