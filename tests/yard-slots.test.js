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
    + v.match(/function onCratePadWay[\s\S]*?\n    }\n/)[0] + v.match(/function onScooterDock[\s\S]*?\n    }\n/)[0], ctx);
  return vm.runInContext('({ Y: VEHICLE_YARD, slots: YARD_SLOTS, C: SITE.poCratePad, D: SITE.scooterDock, way: onCratePadWay, onDock: onScooterDock, roadAt: keloRoadAt })', ctx);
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
  const { Y, slots, C, D, way } = load();
  const dock = [[D.x - 0.55, D.z - 0.9, D.x + 0.55, D.z + 0.9], [D.postX - 0.35, D.postZ - 0.35, D.postX + 0.35, D.postZ + 0.35],
    [D.x - 0.9 - 0.4, D.z - 0.4, D.x - 0.9 + 0.4, D.z + 0.4]];   // the scooter, its post, the spot he stands at
  const pad = [C.x - 0.8 * U, C.z - 0.78 * U, C.x + 0.8 * U, C.z + 0.78 * U], A = C.aisle;
  const aisle = [A.minX, A.minZ, A.maxX, A.maxZ];
  assert.ok(slots.length >= 4, `${slots.length} bays`);
  slots.forEach(s => {
    const b = box(s), at = `bay ${s[0]}, ${s[1]}`;
    assert.ok(b[0] >= Y.minX && b[2] <= Y.maxX && b[1] >= Y.minZ && b[3] <= Y.maxZ, `${at} inside the yard: ${b.map(v => v.toFixed(2))}`);
    dock.forEach(d => assert.ok(gap(b, d) >= MARGIN, `${at} vs the scooter dock ${d}: gap ${gap(b, d).toFixed(2)}`));
    assert.ok(gap(b, pad) >= MARGIN, `${at} vs the crate pad: gap ${gap(b, pad).toFixed(2)}`);
    assert.ok(gap(b, aisle) >= MARGIN, `${at} vs the forklift aisle: gap ${gap(b, aisle).toFixed(2)}`);
    const nx = Math.max(b[0], Math.min(C.turn.x, b[2])), nz = Math.max(b[1], Math.min(C.turn.z, b[3]));
    assert.ok(Math.hypot(nx - C.turn.x, nz - C.turn.z) - C.turn.r >= MARGIN, `${at} vs the turning circle`);
    // and every point of it is off the forklift's way (the game's own test)
    for (let x = b[0]; x <= b[2]; x += 0.25) for (let z = b[1]; z <= b[3]; z += 0.25) assert.ok(!way(x, z), `${at} on the forklift's way at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  });
});

// Open (2026-12-15), waiting on Jeremiah's choice of yard layout (enlarge the yard, or fewer bays with a
// wider aisle): measured, the two pickups in a row overlap by 0.47 units nose to tail (bays 7.0 apart, a
// pickup 7.47 long; the yard is 14.8 long), the south-west bay's pickup is on Main Street's east end and
// the Town bypass's start, and the north-east bay's is on Workshop Road's start. Kept as todo so the run
// shows them until the layout lands; the layout change turns these into plain tests.
test('no two bays\' pickups touch', { todo: 'yard layout: Jeremiah to choose A or B' }, () => {
  const { slots } = load();
  slots.forEach((a, i) => slots.slice(i + 1).forEach(b => assert.ok(gap(box(a), box(b)) >= MARGIN, `bays ${a} and ${b}: gap ${gap(box(a), box(b)).toFixed(2)}`)));
});
test('no bay\'s pickup is on a road', { todo: 'yard layout: Jeremiah to choose A or B' }, () => {
  const { slots, roadAt } = load();
  slots.forEach(s => { const b = box(s);
    for (let x = b[0]; x <= b[2]; x += 0.25) for (let z = b[1]; z <= b[3]; z += 0.25) { const r = roadAt(x, z); assert.ok(!r, `bay ${s} on ${r && r.id} at ${x.toFixed(2)}, ${z.toFixed(2)}`); } });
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
