'use strict';
// No vehicles in the home town (Jeremiah, 2026-12-15): Main Street is walk-only, vehicles go round on the
// Town bypass (single lane, 3.5 m), and SITE.townNoVehicles (TOWN_NO_VEHICLES, js/roads.js) is the one
// zone the routers, parking and the world soak read. Measured here from the data the game uses.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function load() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js']) vm.runInContext(src(f), ctx, { filename: f });
  return vm.runInContext('({ roads: KELO_ROADS, zone: TOWN_NO_VEHICLES, inZone: inTownNoVehicles, dock: SITE.scooterDock })', ctx);
}
const near = (r, x, z) => {
  let best = Infinity;
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
const samples = (r, step = 0.5) => {
  const out = [];
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], L = Math.hypot(bx - ax, bz - az);
    for (let s = 0; s <= L; s += step) out.push([ax + (bx - ax) * s / L, az + (bz - az) * s / L]);
  }
  return out;
};

test('Main Street is walk-only and the Town bypass is a 3.5 m lane', () => {
  const { roads } = load();
  assert.strictEqual(roads.find(r => r.id === 'main_street').walkOnly, true);
  const b = roads.find(r => r.id === 'town_bypass');
  assert.ok(b && Math.abs(b.w / 1.6 - 3.5) < 1e-9, 'bypass 3.5 m');
});

test('no vehicle road runs into the town: every road but the walk-only street and paths stays out of the zone, width and all', () => {
  const { roads, inZone } = load();
  roads.filter(r => r.kind !== 'path' && !r.walkOnly).forEach(r => samples(r).forEach(([x, z]) => {
    assert.ok(!inZone(x, z), `${r.id} runs into town at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }));
  const b = roads.find(r => r.id === 'town_bypass');
  samples(b).forEach(([x, z]) => assert.ok(!inZone(x, z, b.w / 2), `the bypass's edge is in town near ${x.toFixed(1)}, ${z.toFixed(1)}`));
});

test('the vehicle yard, the e-scooter dock and the Disposal Pit are outside the town; the pit is 1 m or more off the bypass', () => {
  const { roads, inZone } = load();
  JSON.parse(src('js/vehicles.js').match(/const YARD_SLOTS = (\[[^;]*\]);/)[1]).forEach(([x, z]) => assert.ok(!inZone(x, z, 1.2), `yard slot ${x}, ${z}`));
  const { dock } = load();
  assert.ok(/const SCOOTER_DOCK = SITE\.scooterDock;/.test(src('js/escooter.js')), 'the dock is SITE.scooterDock');
  assert.ok(!inZone(dock.x, dock.z, 0.6, true), 'the e-scooter dock');
  const pit = src('js/disposal.js').match(/const DISPOSAL_PIT = \{ x: ([-\d.]+), z: ([-\d.]+), r: ([\d.]+)/).slice(1).map(Number);
  assert.ok(!inZone(pit[0], pit[1], pit[2]), 'the pit');
  const b = roads.find(r => r.id === 'town_bypass');
  assert.ok(near(b, pit[0], pit[1]) - pit[2] - b.w / 2 >= 1.6, `pit to bypass edge ${((near(b, pit[0], pit[1]) - pit[2] - b.w / 2) / 1.6).toFixed(2)} m`);
  // the dump truck tips from the pit's west side (js/vehicles.js), outside town
  assert.ok(!inZone(pit[0] - pit[2] - 4.4, pit[1] + 1, 1.5), 'the dump truck\'s spot');
});

test('bikes and the e-scooter may ride the town footpaths (Jeremiah: "bikes can use footpaths"); nothing else may', () => {
  const { roads, inZone, zone } = load();
  assert.strictEqual(zone.smallVehicles, false);
  const paths = roads.filter(r => r.walkOnly || r.kind === 'path');
  assert.strictEqual(paths.map(r => r.id).sort().join(), ['garden_lane', 'main_street', 'netnode_lane', 'netnode_lane_mouth', 'shore_promenade'].join());
  let inTown = 0;
  paths.forEach(r => samples(r).forEach(([x, z]) => {
    if (!inZone(x, z)) return;
    inTown++;
    assert.strictEqual(inZone(x, z, 0, true), false, `a bike may ride ${r.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.strictEqual(inZone(x, z, 0, false), true, `no car on ${r.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }));
  assert.ok(inTown > 100, `footpath samples in town: ${inTown}`);
  // off the footpaths (a lawn between Main Street and the shore) bikes count as vehicles too
  const lawn = [-20, -1];
  assert.ok(!paths.some(r => near(r, lawn[0], lawn[1]) < r.w / 2), 'the lawn spot is off every path');
  assert.strictEqual(inZone(lawn[0], lawn[1], 0, true), true);
  // and outside the town nothing is in the zone
  assert.strictEqual(inZone(40, 40, 0, true), false);
  assert.strictEqual(inZone(40, 40, 0, false), false);
});
