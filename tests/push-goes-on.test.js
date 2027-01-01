'use strict';
// js/pushtools.js pushWalkOn: a walk that did not get there is walked again, the job with the barrow is not over with it (BUG-805); after some tries it says so, and when he
// has let go of what he pushed meanwhile it does not go on without it
const { it } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '../js/pushtools.js'), 'utf8'), from = src.indexOf('const PUSH_AGAIN'), part = src.slice(from, src.indexOf('\n    }\n', from) + 7);
it('a job\'s walk that was stopped is tried again, a few times', async () => {
  let n = 0, no = 2, slept = 0; const barrow = { key: 'barrow' }, c = vm.createContext({ pushHeld: barrow, pushRoute: { x: 1 }, state: { targetPos: { x: 1, z: 2 } }, sleep: async ms => { slept += ms; }, pushWalk: async () => ++n > no });
  vm.runInContext(part + ';globalThis.on = pushWalkOn;', c);
  assert.equal(await c.on(1, 2), true); assert.equal(n, 3); assert.equal(slept, 4000); assert.equal(c.pushRoute, null, 'its way looked for anew');
  n = 0; no = 99; assert.equal(await c.on(1, 2), false); assert.equal(n, 4);
  n = 0; c.state.targetPos = { x: 30, z: 2 }; assert.equal(await c.on(1, 2), false); assert.equal(n, 1, 'sent somewhere else: the job stops'); c.state.targetPos = { x: 1, z: 2 };
  n = 0; c.pushHeld = null; assert.equal(await c.on(1, 2), false); assert.equal(n, 1, 'on foot without it: as ever'); c.pushHeld = barrow;
  n = 0; c.pushWalk = async () => { n++; c.pushHeld = null; return false; }; assert.equal(await c.on(1, 2), false); assert.equal(n, 1);
});
