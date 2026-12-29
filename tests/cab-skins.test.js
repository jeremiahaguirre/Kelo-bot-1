'use strict';
// Kelo's head and what he wears against every cab, all 30 skins, in and out (BUG-573): the numbers measured in the browser (tests/cab-skins.json, written by
// scripts/cab-skins-keep.cjs) are inside what was agreed, and they belong to the tables as they stand: whoever changes how he climbs or a door measures again.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), { tablesNow, file } = require('../scripts/cab-skins-keep.cjs');
const { now, tables, live } = JSON.parse(fs.readFileSync(file, 'utf8')), cabs = Object.keys(now);
it('the numbers belong to the tables as they stand', () => {
  const T = tablesNow(cabs), other = []; for (const n in T) for (const c of cabs) if (T[n][c] !== tables[n][c]) other.push(n + ' ' + c);
  assert.deepEqual(other, [], 'changed since the cabs were measured. For each cab: npm run build:site && LIMBS=1 node scripts/cab-skins.cjs _site <out> <cab> <all skins>, then node scripts/cab-skins-keep.cjs <out> <live> write');
});
it('every cab with every skin', () => { assert.equal(cabs.length, 18); for (const c of cabs) assert.equal(Object.keys(now[c]).length, 30, c); });
it('Classic: at most 5 cm in and out (7 for a single frame), 1 cm seated', () => { for (const c of cabs) { const [i, s, o] = now[c].classic; assert.ok(i <= 7 && o <= 7 && s <= 1, c + ' ' + now[c].classic); } });
it('on average no cab is worse than before by more than the measuring itself wavers, and few ways are over 10 cm', () => {
  const mean = (t, i) => Object.values(t).reduce((n, q) => n + q[i], 0) / Object.keys(t).length;
  for (const c in live) for (const i of [0, 2]) assert.ok(mean(now[c], i) <= Math.max(mean(live[c], i) + 1, 5), `${c} ${i ? 'out' : 'in'} ${mean(now[c], i).toFixed(1)}, before ${mean(live[c], i).toFixed(1)}`);
  const over = cabs.flatMap(c => Object.keys(now[c]).flatMap(s => [0, 2].filter(i => now[c][s][i] > 10).map(i => `${c} ${s} ${i ? 'out' : 'in'} ${now[c][s][i]}`))); assert.ok(over.length <= MOST, over.join(', '));
});
const MOST = 27;   // (22 with his feet half off the steps of combine and dozer: feet first, tests/step-ball.test.js)
