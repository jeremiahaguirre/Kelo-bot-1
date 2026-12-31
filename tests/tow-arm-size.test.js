'use strict';
// js/maintenance.js: while it tows on the wheel-lift the truck is planned as it is with the arm folded (BUG-775: with LA the load was left beside the train, or never came past the rail bridge)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const s = fs.readFileSync(path.join(__dirname, '..', 'js', 'maintenance.js'), 'utf8'), i = s.indexOf("if (typeof drvSize === 'function') {\n  const maintBaseSize = drvSize;"), j = s.indexOf('async function maintTowIn(', i);
const size = (T, hold) => { assert.ok(i > 0 && j > i);
  const ctx = vm.createContext({ Math, Object, maintTow: T, maintLiftHold: hold, rigPlanTo: () => null, vehicleMeshes: {}, parkBody: () => ({ cx: 0, len: 8 }), drvSize: v => (v.id === 'w' ? { len: 18, cx: -0.7, half: 2.6, wid: 5.2, turnR: 10 } : { len: 8, cx: 0, half: 1.8 }) });
  return vm.runInContext(s.slice(i, j) + "drvSize({ id: 'w' }, {})", ctx); };
const T = o => ({ tow: { id: 'w' }, v: { id: 'p' }, following: true, ...o });
it('on the wheel-lift: the length with the arm folded; on the chain and with no tow: as it stands', () => {
  const folded = { size: { len: 16.4, cx: 0.1 } };
  const a = size(T({ lift: true }), folded); assert.equal(a.len, 16.4); assert.equal(a.cx, 0.1); assert.equal(a.half, 2.6); assert.ok(a.artic, 'driven as a rig');
  assert.equal(size(T({ lift: false }), null).len, 18); assert.equal(size(null, folded).len, 18);
});
