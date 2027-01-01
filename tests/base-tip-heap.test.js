'use strict';
// BUG-808: every card of a road job says "paved road", and the tipping took that for hot mix: the crushed base made no heap, and he said he tipped hot mix into the paver
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
it('crushed base makes a heap whatever the card says, hot mix none', async () => {
  const r = JSON.parse(await run(`(async () => { const out = [], tt = truckTip, ws = workFromSeat;
    truckTip = async (v, vol, o) => { out.push(Boolean(o && o.noPile)); }; workFromSeat = async (v, f, title) => { out.push(title); return f(); };
    state.moodTitle = 'Build a 16 m paved road: tipping the base'; await rwTipTruck({ id: 't' }); state.moodTitle = 'Something else'; await rwTipTruck({ id: 't' }, true);
    truckTip = tt; workFromSeat = ws; return JSON.stringify(out); })()`));
  assert.deepEqual(r, ['Tipping the base', false, 'Tipping the hot mix into the paver', true]);
});
it('each step says which it tips: the two that pave the mix, the two that lay the base not', () => {
  const s = fs.readFileSync(path.join(__dirname, '..', 'js', 'roadworks.js'), 'utf8'), calls = [...s.matchAll(/await rwTipTruck\((truck[^)]*)\)/g)].map(m => [/hot mix/i.test(s.slice(m.index - 900, m.index)), /true/.test(m[1])]);
  assert.equal(calls.length, 4); for (const [mix, hot] of calls) assert.equal(hot, mix);
});
