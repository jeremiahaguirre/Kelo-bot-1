'use strict';
// The mixer truck at the concrete plant: its hopper, not its middle, under the chute; the driver's door free to walk
// to; driven there, never set there (js/plantsite.js plantSpot, js/plants.js plantBringTruck).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const ROOT = path.join(__dirname, '..');

test('the hopper stops under the chute', () => {
  const { run } = loadBundle();
  const d = fs.readFileSync(path.join(ROOT, 'assets/models/vehicles/mixer.glb')), n = d.readUInt32LE(12);
  const nodes = JSON.parse(d.subarray(20, 20 + n).toString()).nodes, hopper = nodes.find(q => q.name === 'body_chute_grey').translation;
  const r = JSON.parse(run(`JSON.stringify({ bay: plantSpot('batch', 'bay'), chute: PLANT_MODEL_DATA.batch.marks.chute, O: plantOrigin('batch'), lane: PLANT_LANE_Z, U: SITE.unitsPerMetre })`));
  const chute = { x: r.O.x + r.chute.x * r.U, z: r.O.z + r.lane + r.chute.z * r.U };
  assert.equal(r.bay.rotY, 0);
  assert.ok(Math.abs(r.bay.x + hopper[0] * r.U - chute.x) < 0.1 * r.U, 'along the lane, within 10 cm');
  assert.ok(Math.abs(r.bay.z + hopper[2] * r.U - chute.z) < 0.1 * r.U, 'across it');
});

test('the truck is driven all the way to the bay; one that stops short or askew is not there', async () => {
  const { ctx, run } = loadBundle();
  await run(`(async () => {
    const bay = plantSpot('batch', 'bay'), out = [], asked = [];
    renderVehicles3D = () => {};
    for (const [dx, dz, turn] of [[0.05, -0.05, 0], [-3, 0, 0], [0, 0, 0.11]]) {
      const v = { id: 'm', name: 'A concrete mixer truck', x: bay.x + 60, z: bay.z, rotY: 0 };
      driveVehicle = async (w, t, l, o) => { asked.push([t.x === bay.x && t.z === bay.z, o.rotY, o.lineUp > 0]); w.x = t.x + dx; w.z = t.z + dz; w.rotY = turn; return true; };
      out.push([await plantBringTruck(v, bay, 'x'), Math.abs(v.x - bay.x - dx) < 1e-9, v.rotY === turn]);
    }
    globalThis.__b = JSON.stringify({ out, asked: asked.every(a => a[0] && a[1] === 0 && a[2]) });
  })()`);
  const r = JSON.parse(ctx.__b);
  assert.ok(r.asked);
  assert.deepEqual(r.out, [[true, true, true], [false, true, true], [false, true, true]]);
});

test('a mixer saved at the old stop goes up to the bay once', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const bay = plantSpot('batch', 'bay'); state.riding = null;
    state.vehicles = [{ id: 'm', kind: 'mixer', name: 'A concrete mixer truck', x: 172, z: -57.45, rotY: 0 }, { id: 'n', kind: 'mixer', name: 'Another mixer truck', x: 120, z: -57.45, rotY: 1 }];
    plantMoveOldParking(); plantMoveOldParking();
    return JSON.stringify([state.vehicles.map(v => [v.x, v.z, v.rotY]), [bay.x, bay.z]]);
  })()`));
  assert.deepEqual(r[0], [[r[1][0], r[1][1], 0], [120, -57.45, 1]]);
});

test('at a pour the truck stands beside the path with room to walk between, never on it', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const truck = { id: 'm', name: 'A concrete mixer truck', kind: 'mixer' }, half = 2, out = [];
    offLimits = () => null; plantDryAt = () => true; worldObstacles = [];
    for (let k = 0; k < 8; k++) for (const wall of [false, true]) {
      const a = k * Math.PI / 4, p = { x: 76, z: -38, toX: 76 + 8 * Math.cos(a), toZ: -38 + 8 * Math.sin(a), w: 1.2 };
      worldObstacles = [];
      const first = plantPourStop(truck, p);
      if (wall) worldObstacles = [{ x: first.x, z: first.z, r: 1 }];
      const s = plantPourStop(truck, p);
      let gap = Infinity;
      for (let u = -7.65; u <= 7.65; u += 0.15) gap = Math.min(gap, segDist(s.x + Math.cos(s.rotY) * u, s.z - Math.sin(s.rotY) * u, p) - half - p.w / 2);
      out.push([gap, !wall || Math.hypot(s.x - first.x, s.z - first.z) > 1, Number.isFinite(s.rotY)]);
    }
    return JSON.stringify(out);
  })()`));
  r.forEach(([gap, moved, posed]) => { assert.ok(gap >= 1.1, `room to walk: ${gap}`); assert.ok(moved && posed); });
});
