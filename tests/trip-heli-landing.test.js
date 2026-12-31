'use strict';
// The helicopter's own trip comes down on today's ground, past the old island's edge (x 86) too, with room for its rotor where there is any (js/trips.js planTripSteps)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = fs.readFileSync(path.join(__dirname, '../js/trips.js'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const plan = (dest, o = {}) => { const c = vm.createContext({ TOWN: { minX: -36, maxX: 43, minZ: -40, maxZ: 5 }, getAnalyticalGroundHeight: () => 0.1, WATER_LEVEL: -1, airLandingClear: () => true, fuelFor: () => {}, dest, ...o });
  vm.runInContext(cut('function tripCellsRound', 'function tripCellAt') + "function* tripGridSteps() { throw new Error('the old grid'); }\nfunction* steps(dest) { const key = 'helicopter', plain = 'helicopter', v = { x: 205, z: -182 }, plan = { ok: true, dest };\n" + cut("      if (key === 'helicopter') {", "      if (key === 'boat' && !boatOnLand") + '}\nglobalThis.go = () => { const g = steps(dest); let q; do { q = g.next(); } while (!q.done); return q.value; };', c); return c.go(); };
test('a place past the old edge is flown to, and the landing is right there', () => { const p = plan({ x: 250, z: -100 }); assert.equal(p.mode, 'fly'); assert.ok(Math.hypot(p.landing.x - 250, p.landing.z + 100) < 2); });
test('it takes the nearest spot with room for its rotor, not the nearest flat one', () => { const p = plan({ x: 250, z: -100 }, { airLandingClear: x => x > 257 }); assert.ok(p.landing.x > 257 && p.landing.x < 260, JSON.stringify(p.landing)); });
test('with no such spot near it goes as before to the flat one; on the water, in the town: no', () => {
  assert.equal(plan({ x: 60, z: -20 }, { airLandingClear: () => false }).ok, true); assert.equal(plan({ x: 0, z: -20 }).ok, false);
  assert.equal(plan({ x: 250, z: -100 }, { getAnalyticalGroundHeight: () => -3 }).ok, false); });
test('the mountain is looked at round itself', () => assert.equal(plan({ x: 300, z: -900, mountain: true }).mode, 'fly'));
