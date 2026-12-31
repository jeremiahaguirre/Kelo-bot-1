'use strict';
// BUG-774: the helicopter's pad stands past the old ground's edge (x 205); a practice round from it finds a place, and the helicopter comes down there and not back in the old valley
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8');
const world = (o = {}) => { const src = read('vehicles.js'), sk = read('skills.js');
  let r = 7; const M = Object.create(Math); M.random = () => (r = (r * 16807) % 2147483647) / 2147483647;   // (the same dice every time)
  const c = vm.createContext(Object.assign({ Math: M, WORLD_MIN_X: -60, WORLD_MAX_X: 86, WORLD_VALLEY_MIN_Z: -44, WORLD_MAX_Z: 10, WATER_LEVEL: -1, PAD_RADIUS: 4.8, state: { vehicles: [] }, SITE: { valley: { minX: -360, maxX: 680, minZ: -1500, maxZ: 40 }, railCorridor: { pts: [[122, -100], [122, 0]] } },
    getAnalyticalGroundHeight: () => 0.1, worldObstacles: [], flyTopAt: () => 0.1, sitePolylineDistance: (p, x) => Math.abs(x - 122), offLimits: () => null, vsLivingNear: () => {},
    AIR_SLOTS: [[205, -182]], BALLOON_SLOTS: [[-70, 0]], openGroundAt: () => false, openGroundNear: () => ({ x: 60, z: -40 }) }, o));
  const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return s.slice(i, j); };
  vm.runInContext(cut(src, 'function airSpotClear', '// An overflow spot') + cut(src, 'function vehicleDestination', '// Waits until he is there') + cut(sk, 'function practiceWaypoint', '// A real place for a round') + ';globalThis.G = { airLandingClear, vehicleDestination, practiceWaypoint };', c); return c; };
const pad = { x: 205, z: -182, name: 'A helicopter' };
test('from its pad there is a place 60 u off or a little more, and it lands right there', () => {
  const c = world(); for (let n = 0; n < 30; n++) { const p = c.G.practiceWaypoint(pad, 'air', 0, 0), d = Math.hypot(p.x - pad.x, p.z - pad.z); assert.ok(p && d > 59 && d < 125, JSON.stringify(p)); assert.deepEqual({ ...c.G.vehicleDestination(pad, { mode: 'air', kind: 'air' }, p) }, { x: p.x, z: p.z }); }
});
test('never on a tree, a road, a field, the rails, beside a vehicle or an animal, nor in the lake', () => {
  const at = (o, x = 260, z = -200) => world(o).G.airLandingClear(x, z);
  assert.equal(at({}), true); assert.equal(at({ flyTopAt: x => (x > 268 ? 6 : 0.1) }), false); assert.equal(at({ keloRoadAt: x => x > 268 }), false); assert.equal(at({ farmSite: () => ({ minX: 200, maxX: 300, minZ: -300, maxZ: -100 }) }), false);
  assert.equal(at({}, 125, -50), false); assert.equal(at({ state: { vehicles: [{ x: 265, z: -200 }] } }), false); assert.equal(at({ vsLivingNear: (x, z, r, out) => out.push({}) }), false); assert.equal(at({ getAnalyticalGroundHeight: () => -1 }), false);
  assert.equal(at({ getAnalyticalGroundHeight: x => x * 0.2 }), false); assert.equal(at({ onRunwayReserve: () => true }), false); assert.equal(at({}, 678, -200), false);
});
test('the snowmobile goes where it has room to turn round for the way home, further off when there is none near', () => {
  const c = world({ openGroundAt: (x, z, r) => r >= 8 && x < -45 && z < 0, inTown: x => x > -36 && x < 43 }), sled = { x: 32, z: -4.6, name: 'A snowmobile' }; let n = 0;
  for (let k = 0; k < 40; k++) { const p = c.G.practiceWaypoint(sled, 'snowmobile', 0, 0); if (p) { n++; assert.ok(p.x < -45 && p.z < 0, JSON.stringify(p)); } } assert.ok(n > 5, String(n));
});
test('no such place anywhere: no round; the balloon and the old valley as before', () => {
  assert.equal(world({ flyTopAt: () => 9 }).G.practiceWaypoint(pad, 'air', 0, 0), null);
  assert.deepEqual({ ...world().G.vehicleDestination({ name: 'A hot air balloon' }, { mode: 'air', kind: 'balloon' }, { x: 260, z: -200 }) }, { x: 60, z: -40 });
});
