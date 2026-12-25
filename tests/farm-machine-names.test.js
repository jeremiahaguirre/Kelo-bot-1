'use strict';
// js/items3d.js splitItemList takes "a truck and a tarp" for two things side by side. No machine or implement of the farm is that by its full name: the grain
// truck was ("... with a 20 ft box and roll tarp"), drawn 0.9 u long beside a folded tarp and driven as if it were 3.75 u long, on main too
const { it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
it('every machine and implement of the farm is one thing by its full name, and the grain truck is a truck', () => {
  const r = JSON.parse(loadBundle().run(`JSON.stringify([...Object.values(FARM_MACHINES), ...Object.values(FARM_IMPLEMENTS)].map(q => [q.ask, splitItemList(q.ask)]))`));
  assert.ok(r.length > 20); assert.deepEqual(r.filter(q => q[1]), []);
});
it('two things in one name are still two', () => {
  assert.deepEqual(JSON.parse(loadBundle().run(`JSON.stringify(splitItemList('a hammer and a wrench'))`)), ['a hammer', 'a wrench']);
});
