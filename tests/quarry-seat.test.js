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
test('the buckets are loaded from the seat', () => assert.match(src, /quarryInSeat\(ex, async \(\) => \{[\s\S]{0,400}excavatorCycle\(ex, muck/));
// The quarry's floor is level up to the lowest bench, 11.2 u high; the rock is loaded at its foot, never up on a bench with no ramp to it
const cutFn = n => { const k = src.indexOf('function ' + n + '('); return src.slice(k, src.indexOf('\n    }\n', k) + 7); };
const Q = { SITE: { quarry: { floorY: 0.6 } }, QUARRY_MOUTH: { x: -212, z: -212 }, BLAST_MACHINE_DIST: 80, getAnalyticalGroundHeight: (x, z) => (x + z < -476 ? 11.8 : 0.6) };
vm.createContext(Q); vm.runInContext(src.match(/^const QUARRY_WAIT = .*$/m)[0].replace('const', 'var') + cutFn('quarryMuckAt') + cutFn('quarryWaitSpot'), Q);
test('the rock is loaded on the floor, at the foot of the bench', () => {
  const far = Q.quarryMuckAt({ x: -250, z: -250 }), near = Q.quarryMuckAt({ x: -230, z: -230 });
  assert.ok(far.x + far.z > -476 && far.x + far.z < -468, JSON.stringify(far)); assert.ok(near.x + near.z >= -461 && near.x + near.z < -456);
});
test('both machines have a place out of the reach of every shot, and not the same one', () => {
  for (let face = 0; face < 12; face++) {
    const d = (26 + face * 7) * 0.7, at = { x: -212 - d, z: -212 - d }, a = Q.quarryWaitSpot({ kind: 'excavator' }, at), b = Q.quarryWaitSpot({ kind: 'truck' }, at);
    for (const p of [a, b]) assert.ok(p && Math.hypot(p.x - at.x, p.z - at.z) > 80, 'face ' + face);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 13);
  }
  assert.strictEqual(Q.quarryWaitSpot({ kind: 'grader' }, { x: -250, z: -250 }), null);
});
