'use strict';
// The survey kit stays by the line between two stretches of the same staking, and comes in when that is over, has to wait, or the day ends
const { test } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
test('it lies by the work while the staking goes on, by day; else it is put away', () => {
  const r = JSON.parse(loadBundle().run(`(() => { savePersistentBrainState = renderAllUI = showToast = () => {}; const name = RW_GEAR.survey.ask, out = {}; let hour = 10; worldNow = () => ({ hour, season: 'Summer' }); state.agenda = undefined; state.worldEdits = [{ id: 'e', type: 'road', x: 0, z: 0, toX: 0, toZ: 99 }];
    const t = agendaAdd({ ref: 'runway', kind: 'roadwork', title: 'Build runway', steps: RWY_STEPS.map(s => s[1]), step: 2, data: { runway: true, sec: 3, editId: 'e' } }), lies = { name, obj: { parent: {} } };
    storeCopiesOut = () => [{ name, slot: 1, out: true }, { name: 'A saw', slot: 2, out: true }]; state.unstoredItems = [name, 'A drum']; const see = () => [storeCopiesToPutBack().map(c => c.name === name ? 'kit' : c.name).join(), storeNewToPutAway().map(n => n === name ? 'kit' : n).join()];
    out.step = rwStepKey(t); out.notLying = see(); jobLaid.push(lies); out.lying = see(); hour = 22; out.night = see(); hour = 10; t.status = 'waiting'; out.waits = see(); t.status = 'active'; t.step = 3; out.over = see(); return JSON.stringify(out); })()`));
  const all = ['kit,A saw', 'kit,A drum'];
  assert.deepEqual(r, { step: 'survey', notLying: all, lying: ['A saw', 'A drum'], night: all, waits: all, over: all });
});
