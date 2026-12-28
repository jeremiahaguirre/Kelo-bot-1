'use strict';
// The excavator at the quarry loads the truck with him in its seat, and he climbs out again whatever happens (Quarry shift #1, 2026-12-28).
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'quarry.js'), 'utf8');
const i = src.indexOf('async function quarryInSeat('), fn = src.slice(i, src.indexOf('\n    }\n', i) + 7);
const world = near => {
  const log = [], C = { log, state: { riding: null, botPos: { x: 0, z: 0 } }, renderAllUI() {}, boardingSpot: () => ({ x: 1, z: 1 }), farmGo: async () => near, keloAtVehicle: () => near,
    vehicleTypeFor: () => ({ speed: 1 }), vehClimbIn: async () => { log.push('in'); }, farmUnboard: async () => { C.state.riding = null; log.push('out'); } };
  vm.createContext(C); vm.runInContext(fn, C); return C;
};
test('in, the work, out', async () => {
  const C = world(true), r = await C.quarryInSeat({ id: 'ex', name: 'x' }, async () => { C.log.push('works in ' + C.state.riding); return true; });
  assert.strictEqual(r, true); assert.deepStrictEqual(C.log, ['in', 'works in ex', 'out']);
});
test('out again when the arm does not get there or something throws', async () => {
  const C = world(true); assert.strictEqual(await C.quarryInSeat({ id: 'ex' }, async () => false), false); assert.deepStrictEqual(C.log, ['in', 'out']);
  const D = world(true); await assert.rejects(D.quarryInSeat({ id: 'ex' }, async () => { throw new Error('x'); })); assert.deepStrictEqual(D.log, ['in', 'out']);
});
test('no work from afar', async () => {
  const C = world(false); assert.strictEqual(await C.quarryInSeat({ id: 'ex' }, async () => { C.log.push('works'); return true; }), false); assert.strictEqual(C.log.length, 0);
});
test('the buckets are loaded from the seat', () => assert.match(src, /quarryInSeat\(ex, async \(\) => \{[\s\S]{0,400}excavatorCycle\(ex, face/));
