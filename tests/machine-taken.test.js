'use strict';
// js/machines.js: a machine with a build still in it takes no second job (BUG-271).
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();

it('the printer runs, or its part waits in it: the next job waits, once, and goes in after it', async () => {
  const r = JSON.parse(await run(`(async () => {
    renderAllUI = renderWorkshopBrain = savePersistentBrainState = showToast = () => {}; const w = workshopState(), known = machineKnown, miss = missingSupplies; machineKnown = () => true; missingSupplies = () => []; w.queue = []; w.log = [];
    const cyc = { id: 'c1', key: 'mjf', job: {}, product: 'A nylon bracket', alone: true, startAt: Date.now(), durMs: 1e7, stopIdx: 0, stopKey: 'mjf', at: 0, used: {} }; w.cycles = [cyc];
    const out = {}; out.running = await runMachineJob('mjf', { make: 'pedal' }, 'A Visitor Asked'); out.again = await runMachineJob('mjf', { make: 'gear' }, 'Shop order');
    out.queue = w.queue.map(q => [q.machine, q.job.make]); out.says = state.speechBubble; out.pickBusy = (pickWorkshopActivity() || {}).key === 'mjf';
    cyc.startAt = 0; out.done = await runMachineJob('mjf', {}, 'Shop order'); out.says2 = state.speechBubble;
    cyc.stopKey = 'beadblast'; out.atStation = [Boolean(wsMachineTaken('mjf')), Boolean(wsMachineTaken('beadblast'))];
    w.cycles = []; out.ready = wsQueueItemReady(w.queue[0]); out.next = (pickWorkshopActivity() || {}).key; out.cycles = w.cycles.length;
    machineKnown = known; missingSupplies = miss; return JSON.stringify(out); })()`));
  assert.equal(r.running, 'waiting'); assert.equal(r.again, 'waiting'); assert.equal(r.done, 'waiting');
  assert.deepEqual(r.queue, [['mjf', 'pedal']], 'only what somebody asked for once is kept in the queue');
  assert.match(r.says, /still has a? ?nylon bracket in it, about/); assert.match(r.says2, /done and waiting/);
  assert.equal(r.pickBusy, false); assert.deepEqual(r.atStation, [false, true]); assert.equal(r.ready, true); assert.equal(r.next, 'mjf');
});
