'use strict';
// The vehicle yard's bays (js/vehicles.js YARD_SLOTS; vehicles park facing +x): a parked pickup, at its
// real size, stays inside the yard and clear of the e-scooter dock, the Post Office's crate pad, the
// forklift's aisle and its turning circle. Measured from the data the game uses.
//
// The pickup's size was measured live (2026-12-15, a pickup at each slot, rotY 0, the Box3 of its
// visible meshes): x -3.95 to +3.52 of the slot (7.47 units; the rear is the tow ball), z +-1.40 (the
// mirrors; the body is 2.70 wide). One hidden mesh reaches +5.45; it is not drawn and is left out.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const U = 1.6;
const PICKUP = { back: 3.95, front: 3.52, half: 1.40 };
const MARGIN = 0.25;   // clear space kept round a parked pickup

function load() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js']) vm.runInContext(src(f), ctx, { filename: f });
  const v = src('js/vehicles.js');
  vm.runInContext(v.match(/const VEHICLE_YARD = [^;]*;/)[0] + v.match(/const YARD_SLOTS = [^;]*;/)[0]
    + v.match(/const YARD_OLD_SLOTS = [^;]*;/)[0] + v.match(/function inVehicleYard[\s\S]*?\n    }\n/)[0]
    + v.match(/const FERRY_PIER_SITE = [^;]*;/)[0] + v.match(/function onFerryPierSite[^\n]*\n/)[0]
    + v.match(/const OVERFLOW_BOX = [^;]*;/)[0] + v.match(/function overflowBoxClear[\s\S]*?\n    }\n/)[0]
    + v.match(/function onCratePadWay[\s\S]*?\n    }\n/)[0] + v.match(/function onScooterDock[\s\S]*?\n    }\n/)[0], ctx);
  return vm.runInContext('({ Y: VEHICLE_YARD, inYard: inVehicleYard, old: YARD_OLD_SLOTS, slots: YARD_SLOTS, C: SITE.poCratePad, D: SITE.scooterDock, way: onCratePadWay, onDock: onScooterDock, roadAt: keloRoadAt, clear: overflowBoxClear })', ctx);
}
const box = ([x, z]) => [x - PICKUP.back, z - PICKUP.half, x + PICKUP.front, z + PICKUP.half];
// the gap between two axis-aligned boxes (negative: they overlap)
const gap = (a, b) => Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);

test('the pickup size the test uses is the drawn pickup (js/trips.js PICKUP_DIM)', () => {
  const D = Function('return ' + src('js/trips.js').match(/const PICKUP_DIM = (\{[^}]*\})/)[1])();
  assert.ok(Math.abs(D.front - PICKUP.front) < 0.01, `front ${D.front}`);
  assert.ok(PICKUP.back > -D.hitchX, `the tow ball is behind the hitch ${D.hitchX}`);
  assert.ok(Math.abs(D.half * 2 - 2.70) < 0.01 && PICKUP.half >= D.half, `body ${D.half * 2} wide`);
});

test('every bay holds a real pickup inside the yard, clear of the dock, the crate pad, its aisle and turning circle', () => {
  const { inYard, slots, C, D, way } = load();
  const dock = [[D.x - 0.55, D.z - 0.9, D.x + 0.55, D.z + 0.9], [D.postX - 0.35, D.postZ - 0.35, D.postX + 0.35, D.postZ + 0.35],
    [D.x - 0.9 - 0.4, D.z - 0.4, D.x - 0.9 + 0.4, D.z + 0.4]];   // the scooter, its post, the spot he stands at
  const pad = [C.x - 0.8 * U, C.z - 0.78 * U, C.x + 0.8 * U, C.z + 0.78 * U], A = C.aisle;
  const aisle = [A.minX, A.minZ, A.maxX, A.maxZ];
  assert.strictEqual(slots.length, 2, 'yard option B: two bays');
  slots.forEach(s => {
    const b = box(s), at = `bay ${s[0]}, ${s[1]}`;
    for (let x = b[0]; x <= b[2] + 1e-9; x += (b[2] - b[0]) / 8) for (const z of [b[1], b[3]]) assert.ok(inYard(x, z), `${at} inside the yard at ${x.toFixed(2)}, ${z}`);
    dock.forEach(d => assert.ok(gap(b, d) >= MARGIN, `${at} vs the scooter dock ${d}: gap ${gap(b, d).toFixed(2)}`));
    assert.ok(gap(b, pad) >= MARGIN, `${at} vs the crate pad: gap ${gap(b, pad).toFixed(2)}`);
    assert.ok(gap(b, aisle) >= MARGIN, `${at} vs the forklift aisle: gap ${gap(b, aisle).toFixed(2)}`);
    const nx = Math.max(b[0], Math.min(C.turn.x, b[2])), nz = Math.max(b[1], Math.min(C.turn.z, b[3]));
    assert.ok(Math.hypot(nx - C.turn.x, nz - C.turn.z) - C.turn.r >= MARGIN, `${at} vs the turning circle`);
    // and every point of it is off the forklift's way (the game's own test)
    for (let x = b[0]; x <= b[2]; x += 0.25) for (let z = b[1]; z <= b[3]; z += 0.25) assert.ok(!way(x, z), `${at} on the forklift's way at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  });
});

// Yard option B (Jeremiah, 2026-12-15): the bays are in one row on the south strip, which runs on to
// x 35.5; the aisle (z -2.9 to 3.1) is the forklift's way. Pickups nose to tail keep their margin, and no
// bay's pickup is on Main Street's east end, the Town bypass's start or Workshop Road's start.
test('no two bays\' pickups touch', () => {
  const { slots } = load();
  slots.forEach((a, i) => slots.slice(i + 1).forEach(b => assert.ok(gap(box(a), box(b)) >= MARGIN, `bays ${a} and ${b}: gap ${gap(box(a), box(b)).toFixed(2)}`)));
});
test('no bay\'s pickup is on a road, or within the margin of one', () => {
  const { slots, roadAt } = load();
  slots.forEach(s => { const b = box(s);
    for (let x = b[0] - MARGIN; x <= b[2] + MARGIN; x += 0.05) for (let z = b[1] - MARGIN; z <= b[3] + MARGIN; z += 0.1) { const r = roadAt(x, z); assert.ok(!r, `bay ${s} on ${r && r.id} at ${x.toFixed(2)}, ${z.toFixed(2)}`); } });
});
test('the yard keeps its footprint and only the south strip grows, to x 35.5; the aisle is 6.0 units', () => {
  const { Y, inYard, C } = load();
  assert.deepStrictEqual([Y.minX, Y.maxX, Y.minZ, Y.maxZ], [17.4, 32.2, -6.2, 3.8]);
  assert.deepStrictEqual([Y.south.maxX, Y.south.maxZ], [35.5, -2.9]);
  assert.ok(inYard(35.4, -3.0) && !inYard(35.4, -2.8) && !inYard(33, 0) && inYard(32.1, 3.7));
  assert.deepStrictEqual([C.aisle.minZ, C.aisle.maxZ], [-2.9, 3.1]);
  assert.ok(Math.abs(C.aisle.maxZ - C.aisle.minZ - 6.0) < 1e-9);
});
test('an old save\'s vehicle on a bay that is gone re-parks; one on a kept bay stays', () => {
  const { old, slots } = load();
  const near = (list, [x, z]) => list.some(([a, b]) => Math.hypot(x - a, z - b) < 1.2);
  const gone = old.filter(p => !near(slots, p));
  assert.strictEqual(gone.length, 4, 'all four old bays are gone');
  const v = src('js/vehicles.js');
  assert.ok(/YARD_OLD_SLOTS\.some\(\(\[ox, oz\]\) => Math\.hypot\(v\.x - ox, v\.z - oz\) < 1\.2\)\s*&& !YARD_SLOTS\.some/.test(v), 'reparkOldVehicles marks them stale');
});

test('the dock is outside the yard, and parking, trees and old saves keep off it', () => {
  const { Y, D, onDock } = load();
  assert.ok(D.postZ - 0.35 > Y.maxZ && D.z - 0.9 > Y.maxZ, 'north of the yard');
  assert.ok(onDock(D.x, D.z) && onDock(D.postX, D.postZ) && onDock(D.x - 0.9, D.z), 'the scooter, its post and his spot');
  const v = src('js/vehicles.js');
  assert.ok(/\|\| onScooterDock\(x, z, r\);/.test(v), 'inParkingArea covers it (trees and rocks keep off)');
  assert.ok(/if \(onScooterDock\(x, z, 1\.5\)\) continue;/.test(v), 'overflow parking skips it');
  assert.ok(/SITE\.scooterDock\.old\.some/.test(v), 'an old save\'s scooter on an old dock spot moves to it');
  assert.ok(D.old.some(([x, z]) => x === 18.2 && z === 3.0), 'the old yard spot is listed');
});

test('an overflow spot holds a whole pickup clear of the bays, other parked vehicles, roads and the forklift\'s way', () => {
  const { slots, clear } = load();
  // a spot 3.6 on from the last bay (the old overflow spacing) would put a pickup into it
  assert.ok(!clear(slots[1][0] + 3.6, slots[1][1], []), 'into the east bay');
  assert.ok(!clear(slots[0][0] - 3.6, slots[0][1], []), 'into the west bay and Main Street');
  // (2026-12-23: 35.6, 9.8, the spot of 2026-12-15, has its nose over the turning ground of the new shore; one that stands there stays)
  assert.ok(!clear(35.6, 9.8, []), 'its nose over the shore\'s turning ground');
  assert.ok(clear(35.2, 9.8, []), 'just west of the turning ground');
  assert.ok(!clear(35.2, 9.8 + 2.4, [{ x: 35.2, z: 9.8, rotY: 0 }]), 'beside a parked pickup with less than its margin');
  assert.ok(!clear(37.0, 0.1 + 2.0, []), 'on the forklift\'s turning circle');
  assert.ok(!clear(45, 5.2, []), 'on Workshop Road');
});
