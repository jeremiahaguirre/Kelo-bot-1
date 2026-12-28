'use strict';
// Before a tool he set down he drives no further than he can turn from (js/farm.js farmClearBend, BUG-579: ten units ahead of the seed drill were the rails of the cattle pen)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), cut = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)));
const src = read('js/farm.js'), shunt = read('js/farmshunt.js'), state = { round: false }, seen = [];
const make = clear => new Function('farmImplState', 'farmPathClear', cut(shunt, 'function farmShuntMove(', '// From where he stands') + cut(src, 'function farmClearBend(', '// Away from the implement he set down') + 'return farmClearBend;')(state, (me, p) => { seen.push(state.round); return clear(p); });
const me = { turnR: 8 }, from = { x: 0, z: 0 };
test('a fence twelve units before him: he turns off sooner, the whole way short of it, and is well round at the end', () => {
  const T = make(p => p.every(a => a.z + 4 * Math.abs(Math.cos(a.h)) + 1.5 * Math.abs(Math.sin(a.h)) < 14.2))(me, from, 0); assert.ok(T); const e = T[T.length - 1];
  assert.ok(T.every(a => a.z < 12.7)); assert.ok(Math.abs(e.h) >= 0.8 - 1e-9 && Math.abs(e.x) > 2, JSON.stringify(e)); for (let i = 1; i < T.length; i++) assert.ok(Math.hypot(T[i].x - T[i - 1].x, T[i].z - T[i - 1].z) < 0.36);
});
test('open land: ten ahead as ever; no bend anywhere: the old way', () => { assert.equal(make(() => true)(me, from, 0), null); assert.equal(make(p => p.every(a => a.h === 0))(me, from, 0), null); });
test('the tool counts as solid while he looks, and not after', () => { assert.ok(seen.length && seen.every(Boolean)); assert.equal(state.round, false); });
