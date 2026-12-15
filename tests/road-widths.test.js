'use strict';
// Real road widths (1.6 units a metre, js/roads.js KELO_ROADS with js/sitedata.js SITE.roads): two-lane
// roads 6.5 m (two 3.25 m lanes), single-lane roads 3.5 m, the quarry haul road and Farm Road 5 m.
// Kerbs, lines, shoulders and street lights are laid from r.w, so they follow the width.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const U = 1.6;

function loadRoads() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
  return vm.runInContext('({ roads: KELO_ROADS, site: SITE })', ctx);
}

const TWO_LANE = ['yard_street', 'hangar_lane', 'north_apron', 'pass_road', 'east_road', 'plant_exit', 'helipad_lane'];
const ONE_LANE = ['workshop_road', 'haul_road', 'park_lane', 'balloon_lane'];
const FIVE_M = ['quarry_road', 'farm_road'];

test('two-lane roads are 6.5 m (two 3.25 m lanes)', () => {
  const { roads } = loadRoads();
  TWO_LANE.forEach(id => {
    const r = roads.find(o => o.id === id);
    assert.ok(r, id);
    assert.ok(Math.abs(r.w / U - 6.5) < 1e-9, `${id} is ${r.w / U} m`);
  });
});

test('single-lane roads are 3.5 m', () => {
  const { roads } = loadRoads();
  ONE_LANE.forEach(id => {
    const r = roads.find(o => o.id === id);
    assert.ok(r, id);
    assert.ok(Math.abs(r.w / U - 3.5) < 1e-9, `${id} is ${r.w / U} m`);
  });
});

test('the quarry haul road and Farm Road are 5 m', () => {
  const { roads } = loadRoads();
  FIVE_M.forEach(id => {
    const r = roads.find(o => o.id === id);
    assert.ok(r, id);
    assert.ok(Math.abs(r.w / U - 5) < 1e-9, `${id} is ${r.w / U} m`);
  });
});

test('no road a vehicle uses is narrower than a 3.0 m lane', () => {
  const { roads } = loadRoads();
  roads.filter(r => r.kind !== 'path' && r.id !== 'main_street').forEach(r => assert.ok(r.w / U >= 3.0 - 1e-9, `${r.id} is ${(r.w / U).toFixed(2)} m`));
});

test('the widened roads keep clear of the Disposal Pit', () => {
  const { roads } = loadRoads();
  const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  // the Disposal Pit (js/disposal.js); the rest of the world's obstacles are checked live (worldObstacles)
  const pit = JSON.parse(src('js/disposal.js').match(/const DISPOSAL_PIT = (\{[^}]*\})/)[1].replace(/(\w+):/g, '"$1":'));
  const near = (r, x, z) => {
    let best = Infinity;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  };
  [...TWO_LANE, ...ONE_LANE, ...FIVE_M].forEach(id => {
    const r = roads.find(o => o.id === id);
    assert.ok(near(r, pit.x, pit.z) - pit.r >= r.w / 2, `${id} reaches the Disposal Pit`);
  });
});

test('the roads leave the vehicle yard\'s parking slots clear', () => {
  const { roads } = loadRoads();
  const src = fs.readFileSync(path.join(ROOT, 'js', 'vehicles.js'), 'utf8');
  const slots = JSON.parse(src.match(/const YARD_SLOTS = (\[[^;]*\]);/)[1]);
  const near = (r, x, z) => {
    let best = Infinity;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  };
  roads.filter(r => r.kind !== 'path' && r.id !== 'main_street').forEach(r => slots.forEach(([x, z]) =>
    assert.ok(near(r, x, z) >= r.w / 2, `${r.id} reaches the yard slot at ${x}, ${z}`)));
});
