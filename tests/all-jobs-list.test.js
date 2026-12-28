'use strict';
// Every activity in js/holds.js is in the every-job check (scripts/all-jobs-list.cjs): as a job of its own or as a named piece of one
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const L = require('../scripts/all-jobs-list.cjs');
test('every activity he has is in the every-job check', () => {
  const h = fs.readFileSync(path.join(__dirname, '../js/holds.js'), 'utf8'), all = new Set(Object.values(eval('(' + h.match(/const KELO_ACTIVITIES = (\{[\s\S]*?\n\})/)[1] + ')')).join(' ').split(' '));
  assert.ok(all.size > 100); assert.deepEqual([...all].filter(n => !L.ACTS[n] && !L.PARTS[n]), []);
  for (const n in L.ACTS) assert.doesNotThrow(() => new Function('return async () => (' + L.ACTS[n][0] + ')'), n);
});
test('his watering can is a watering can or a garden hose, not the dust collector\'s hose', () => {
  const m = fs.readFileSync(path.join(__dirname, '../js/plantcare.js'), 'utf8').match(/const PC_CAN_RE = \/(.*?)\/i;/), re = new RegExp(m[1], 'i');
  for (const n of ['A watering can', 'A garden hose', 'A hose']) assert.ok(re.test(n), n);
  for (const n of ['A 4 inch dust collection hose', 'An air hose', 'compressor hose']) assert.ok(!re.test(n), n);
});
test('a job on the farm\'s land runs with farmBusy set, as in the game, and gives it back (BUG-560)', () => {
  const src = fs.readFileSync(path.join(__dirname, '../scripts/all-jobs-list.cjs'), 'utf8'), line = src.split('\n').find(l => l.includes("add('farmland:'")), run = eval(line.match(/add\('farmland:' \+ s, (`.*`), \{ prep/)[1].replace(/^/, "(s => ").replace(/$/, ")('clear')"));
  const L0 = {}, seen = []; const F0 = { land: L0, fields: [1] };
  return new Function('farmState', 'again', 'farmLandStep', 'seen', 'farmRefreshWild', 'farmRefreshGround', 'let farmBusy = null; return ' + run + '.then(r => [r, farmBusy]);')(() => F0, f => f(), async () => { seen.push('x'); return true; }, seen, () => seen.push('land ' + L0.cleared + ' drawn'), () => {}).then(([r, b]) => { assert.equal(r, true); assert.equal(b, null); assert.deepEqual(seen, ['land 0 drawn', 'x']);   // (drawn anew before he begins: the trees of cleared land still stood and held the dozer)
    assert.match(run, /farmBusy = 'farmland'; try/); });
});
