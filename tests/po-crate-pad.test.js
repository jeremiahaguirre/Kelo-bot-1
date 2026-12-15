'use strict';
// The Post Office's crate staging pad (Jeremiah, 2026-12-15; js/cratepad.js, SITE.poCratePad): real-size
// Blender pad and crate, colliders from the models' own footprints, the pad beside the Post Office on
// the yard side and outside the town, and room for the real forklift (js/forklift.js FL_SIZE) to come in
// along the yard's middle row, take the pallet and turn on open ground east of the yard. Measured from
// the data and files the game uses.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const U = 1.6;   // units a metre

function load() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js', 'js/buildingfootprints.js']) vm.runInContext(src(f), ctx, { filename: f });
  const v = src('js/vehicles.js');
  vm.runInContext(v.match(/const YARD_SLOTS = [^;]*;/)[0] + v.match(/function onCratePadWay[\s\S]*?\n    }\n/)[0], ctx);
  return vm.runInContext('({ C: SITE.poCratePad, zone: TOWN_NO_VEHICLES, inZone: inTownNoVehicles, roadAt: keloRoadAt, F: BUILDING_FOOTPRINTS, slots: YARD_SLOTS, way: onCratePadWay })', ctx);
}

function glbBounds(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  json.meshes.forEach(m => m.primitives.forEach(p => {
    const a = json.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
  }));
  return { json, min, max, size: [0, 1, 2].map(i => max[i] - min[i]), kb: buf.length / 1024 };
}

// The forklift's size (js/forklift.js FL_SIZE, units) and the pose that has the pallet on its forks
function forklift() {
  const s = src('js/forklift.js');
  const S = +s.match(/const FORKLIFT_SCALE = ([\d.]+)/)[1];
  const body = s.match(/const FL_SIZE = \{([\s\S]*?)\n\};/)[1];
  const g = k => +body.match(new RegExp(`\\b${k}: (-?[\\d.]+) \\* FORKLIFT_SCALE`))[1] * S;
  const margin = +s.match(/const FL_MARGIN = ([\d.]+)/)[1];
  return { back: g('back'), forkTip: g('forkTip'), halfW: g('halfW'), load: g('load'), axle: g('axle'),
    loadX: +body.match(/loadHalf: \{ x: ([\d.]+) \* FORKLIFT_SCALE/)[1] * S, loadZ: +body.match(/z: ([\d.]+) \* FORKLIFT_SCALE \}/)[1] * S, margin };
}

// A rectangle (centre, half sizes, heading along x) overlaps an axis-aligned box?
const overlap = (a, b, pad = 0) => a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;
// The Post Office's walls and the scooter dock, as the game lays them (measured live 2026-12-15: the
// east wall's obstacles reach x 16.53; the dock's post at 18.2, 2.35 r 0.35 and the scooter at 18.2, 3)
const PO_EAST = 16.53;
function scooterDock() {
  const m = src('js/escooter.js').match(/const SCOOTER_DOCK = \{\s*x: ([-\d.]+),\s*z: ([-\d.]+),[\s\S]*?postX: ([-\d.]+),\s*postZ: ([-\d.]+)/);
  return { x: +m[1], z: +m[2], postX: +m[3], postZ: +m[4] };
}

test('the pad and the crate are their real sizes (ISO 6780 1200 x 1000 pallet, 1150 x 950 x 900 crate) and small', () => {
  const pad = glbBounds('po-crate-pad.glb'), crate = glbBounds('shipping-crate.glb');
  assert.ok(Math.abs(pad.size[0] - 1.6) < 0.05 && Math.abs(pad.size[2] - 1.56) < 0.05, `pad ${pad.size.map(v => v.toFixed(3))}`);
  assert.ok(Math.abs(pad.max[1] - (0.03 + 1.07)) < 0.015, `bollard caps at 1.1 m: ${pad.max[1].toFixed(3)}`);
  assert.ok(pad.min[1] <= -0.14, `the slab reaches 0.15 m below the ground: ${pad.min[1].toFixed(3)}`);
  assert.ok(Math.abs(crate.size[0] - 1.2) < 0.01 && Math.abs(crate.size[2] - 1.0) < 0.01, `pallet ${crate.size.map(v => v.toFixed(3))}`);
  assert.ok(Math.abs(crate.size[1] - (0.144 + 0.9)) < 0.02, `crate on pallet height ${crate.size[1].toFixed(3)}`);
  assert.ok(Math.abs(crate.min[1]) < 1e-3, 'the pallet stands on its origin');
  assert.ok(pad.json.nodes.some(n => n.name === 'pad') && crate.json.nodes.some(n => n.name === 'crate'), 'named parts');
  assert.ok(pad.kb < 80 && crate.kb < 80, 'small files');
});

test('colliders come from the models: the bollards and the crate, not the slab he walks over', () => {
  const { F } = load();
  const pad = F['po-crate-pad.glb'], crate = F['shipping-crate.glb'];
  assert.ok(pad && pad.length >= 2 && pad.every(b => b[2] < -0.6), `pad colliders are the bollards on its west edge: ${JSON.stringify(pad)}`);
  const cb = [Math.min(...crate.map(b => b[0])), Math.min(...crate.map(b => b[1])), Math.max(...crate.map(b => b[2])), Math.max(...crate.map(b => b[3]))];
  assert.ok(Math.abs(cb[2] - cb[0] - 1.15) < 0.06 && Math.abs(cb[3] - cb[1] - 0.95) < 0.06, `crate collider ${cb}`);
  // the game reads the same table (js/cratepad.js)
  const js = src('js/cratepad.js');
  assert.ok(/BUILDING_FOOTPRINTS\[file\]/.test(js) && /PO_CRATE_PAD_FILE = 'po-crate-pad.glb'/.test(js) && /PO_CRATE_FILE = 'shipping-crate.glb'/.test(js));
});

test('the pad is beside the Post Office on the yard side, outside the town, clear of the dock, the bypass and every bay', () => {
  const { C, inZone, roadAt, slots } = load();
  const p = [C.x - 0.8 * U, C.z - 0.78 * U, C.x + 0.8 * U, C.z + 0.78 * U];
  assert.ok(p[0] > PO_EAST && p[0] - PO_EAST < 0.5, `0 to 0.5 units off the Post Office's east wall: ${(p[0] - PO_EAST).toFixed(2)}`);
  for (let x = p[0]; x <= p[2]; x += 0.2) for (let z = p[1]; z <= p[3]; z += 0.2) {
    assert.ok(!inZone(x, z), `pad in town at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    const r = roadAt(x, z);
    assert.ok(!r || r.walkOnly, `pad on ${r && r.id}`);
  }
  // the Town bypass's start (a 2.8-unit cap round 17, -5.6) stays clear
  const nx = Math.max(p[0], Math.min(17, p[2])), nz = Math.max(p[1], Math.min(-5.6, p[3]));
  assert.ok(Math.hypot(nx - 17, nz + 5.6) - 2.8 > 0.3, `bypass start clear by ${(Math.hypot(nx - 17, nz + 5.6) - 2.8).toFixed(2)}`);
  const D = scooterDock();
  assert.ok(!overlap(p, [D.postX - 0.35, D.postZ - 0.35, D.postX + 0.35, D.postZ + 0.35], 0.3), 'the dock\'s post');
  assert.ok(!overlap(p, [D.x - 0.55, D.z - 0.9, D.x + 0.55, D.z + 0.9], 0.3), 'the scooter');
  // a pickup measured live in a bay: x -3.95 to +5.45 of the slot, z +-1.4
  slots.forEach(([x, z]) => assert.ok(!overlap(p, [x - 3.95, z - 1.4, x + 5.45, z + 1.4], 0.3), `bay ${x}, ${z}`));
});

test('the forklift reaches the pallet along the middle row and turns east of the yard with its margin', () => {
  const { C, slots, roadAt, way } = load();
  const L = forklift();
  const spot = { x: C.x + C.spotDx, z: C.z };
  // ry = PI: forks point west. The pose with the pallet's middle on the forks' load point
  assert.ok(Math.abs(Math.cos(C.ry) + 1) < 1e-9);
  const pose = { x: spot.x + L.load, z: spot.z };
  // the truck from the fork tips to its counterweight, and the pallet, while it drives in along the row
  const truck = x => [x - L.forkTip, spot.z - L.halfW, x - L.back, spot.z + L.halfW];
  const cars = slots.map(([x, z]) => [x - 3.95, z - 1.4, x + 5.45, z + 1.4]);
  const D = scooterDock();
  const fixed = [...cars, [D.x - 0.55, D.z - 0.9, D.x + 0.55, D.z + 0.9], [D.postX - 0.35, D.postZ - 0.35, D.postX + 0.35, D.postZ + 0.35], [12, -3, PO_EAST, 5.3]];
  for (let x = pose.x; x <= C.turn.x; x += 0.25) {
    const t = truck(x);
    fixed.forEach(b => assert.ok(!overlap(t, b, L.margin), `forklift at x ${x.toFixed(2)} meets ${b}`));
    assert.ok(t[1] >= C.aisle.minZ - 1e-9 && t[3] <= C.aisle.maxZ + 1e-9, 'inside the row');
  }
  // its fork tips stop short of the bollards (x -0.74 m, r 0.057 m from the slab's middle)
  const bollardEast = C.x + (-0.74 + 0.057) * U;
  assert.ok(pose.x - L.forkTip > bollardEast + 0.05, `fork tips ${(pose.x - L.forkTip).toFixed(2)} vs bollards ${bollardEast.toFixed(2)}`);
  // the loaded truck's sweep about its drive axle (the pallet's far corner is the farthest point)
  const sweep = Math.max(Math.hypot(L.load + L.loadX - L.axle, L.loadZ), Math.hypot(L.axle - L.back, L.halfW), Math.hypot(L.forkTip - L.axle, L.halfW));
  assert.ok(C.turn.r >= sweep + L.margin - 0.01, `turn r ${C.turn.r} vs sweep ${sweep.toFixed(2)} + ${L.margin}`);
  // the circle is on open ground or a road (Workshop Road), clear of the yard's bays and its own row's end
  fixed.forEach(b => {
    const nx = Math.max(b[0], Math.min(C.turn.x, b[2])), nz = Math.max(b[1], Math.min(C.turn.z, b[3]));
    assert.ok(Math.hypot(nx - C.turn.x, nz - C.turn.z) > C.turn.r, `turning circle meets ${b}`);
  });
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 16) for (const f of [0.4, 0.8, 1]) {
    const x = C.turn.x + Math.cos(a) * C.turn.r * f, z = C.turn.z + Math.sin(a) * C.turn.r * f, r = roadAt(x, z);
    assert.ok(!r || !r.walkOnly, `turning circle on a footpath at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  }
  // the row joins the circle
  assert.ok(C.aisle.maxX >= C.turn.x - C.turn.r, 'the row reaches the turning circle');
  // and nothing parks on the way: no bay is on it, and the parking search skips it
  slots.forEach(([x, z]) => assert.ok(!way(x, z, 0.3), `bay ${x}, ${z} on the forklift's way`));
  assert.ok(way(spot.x, spot.z) && way(26, -1.2) && way(C.turn.x, C.turn.z));
  const v = src('js/vehicles.js');
  assert.ok(/if \(onCratePadWay\(x, z, 1\.5\)\) continue;/.test(v), 'overflow parking skips it');
  assert.ok(/onCratePadWay\(v\.x, v\.z, 0\.3\)\)/.test(v), 'old saves\' vehicles there move to a bay');
});
