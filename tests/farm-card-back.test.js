'use strict';
// js/farm.js farmSay: with the gate shut behind the hauler the card said "Off to work on the farm" for minutes, for "Waiting for the hauler"
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
it('after a short act the card before it is the farm\'s own again, and the next walk leaves it', () => {
  const r = JSON.parse(run(`(() => { renderAllUI = () => {}; farmBusy = 'mixed'; state.riding = null; state.moodTitle = 'Stored framing kit'; const out = [];
    farmWayCard('Off to work on the farm', '', 'x'); out.push(state.moodTitle); farmSay('Waiting for the hauler', ''); const a = farmSay('Opening the gate for the hauler', ''); const b = farmSay('Chain off', ''); b(); out.push(state.moodTitle); a(); out.push(state.moodTitle);
    farmWayCard('Off to work on the farm', '', 'x'); out.push(state.moodTitle); state.moodTitle = 'Something else'; farmWayCard('Off to work on the farm', '', 'x'); out.push(state.moodTitle); return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['Off to work on the farm', 'Opening the gate for the hauler', 'Waiting for the hauler', 'Waiting for the hauler', 'Off to work on the farm']);
});
