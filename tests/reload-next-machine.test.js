'use strict';
// js/machines.js wsCycleStep: he collects from one unattended machine and sets the next one going. Saved right then, the job stands in the
// list once, at the new machine: with the first still there too, a reload made the part twice (BUG-238).
const { it } = require('node:test'), assert = require('node:assert/strict'), { run } = require('./bundle-sandbox').loadBundle();
it('as the next machine is set going, the one he collected from is over', async () => {
  const saved = JSON.parse(await run(`(async () => {
    const w = workshopState(), a = { id: 'a', key: 'mjf', job: {}, product: 'A part', alone: true, stopIdx: 0, at: 0, startAt: 0, durMs: 1, used: {} }, other = { ...a, id: 'other' }; w.cycles = [a, other];
    renderAllUI = () => {}; let seen = null; const s2 = savePersistentBrainState; savePersistentBrainState = () => { seen = seen || w.cycles.map(c => c.id === 'a' || c.id === 'other' ? c.id : 'next at ' + c.stopIdx); };
    workshopTrip.stop = { key: 'mjf', i: 1, origIdx: 1 }; wsCycleRun = { key: 'mjf', job: {}, plan: { product: 'A part', stops: [{ floor: 2 }, { floor: 2 }] }, rec: a, leave: false, ledger: a };
    performance.now = (t => () => (t += 3000))(0); await wsCycleStep({ say() {} }, { alone: true, hours: 1 }, 'Cooling', () => {}); savePersistentBrainState = s2; return JSON.stringify([seen, wsCycleRun.leave]); })()`));
  assert.deepEqual(saved, [['other', 'next at 1'], true]);
});
