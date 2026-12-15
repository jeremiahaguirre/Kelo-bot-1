'use strict';
// Loading bays at each end of Main Street and the platform trolley (2026-12-15; js/loadingbays.js,
// SITE.loadingBays): real sizes from the Blender files, colliders from their footprints, the west bay
// beside West Road just outside the town, the trolley parks off every vehicle road, and each shop has
// one bay. Measured from the data and files the game uses.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const U = 1.6;

function load() {
  const ctx = { console, Math };
  vm.createContext(ctx);
  for (const f of ['js/sitedata.js', 'js/roads.js', 'js/buildingfootprints.js']) vm.runInContext(src(f), ctx, { filename: f });
  return vm.runInContext('({ bays: SITE.loadingBays, inZone: inTownNoVehicles, roads: KELO_ROADS, F: BUILDING_FOOTPRINTS })', ctx);
}
function glb(file) {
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
const near = (r, x, z) => {
  let best = Infinity;
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
};
// every point of an axis-aligned box (x0, z0, x1, z1), on a 0.2-unit grid
const each = (b, fn) => { for (let x = b[0]; x <= b[2] + 1e-9; x += 0.2) for (let z = b[1]; z <= b[3] + 1e-9; z += 0.2) fn(x, z); };

test('the bay and the trolley are their real sizes (7 x 3.5 m bay for a 6 m van; 1200 x 600 mm trolley, 0.9 m handle)', () => {
  const bay = glb('loading-bay.glb'), tr = glb('trolley.glb');
  const lines = { min: [Infinity, 0, Infinity], max: [-Infinity, 0, -Infinity] };
  assert.ok(bay.json.nodes.some(n => n.name === 'bay') && bay.json.nodes.some(n => n.name === 'sign'));
  assert.ok(Math.abs(bay.max[1] - 2.6) < 0.01, `sign post 2.6 m: ${bay.max[1]}`);
  assert.ok(bay.size[0] > 7.0 && bay.size[0] < 9.0 && Math.abs(bay.size[2] - 3.94) < 0.05, `bay ${bay.size.map(v => v.toFixed(2))}`);
  assert.ok(Math.abs(tr.size[0] - 1.2) < 0.01 && Math.abs(tr.size[2] - 0.6) < 0.01, `trolley ${tr.size.map(v => v.toFixed(3))}`);
  assert.ok(Math.abs(tr.min[1]) < 1e-3, 'wheels on the ground');
  ['body', 'wheels', 'load'].forEach(p => assert.ok(tr.json.nodes.some(n => n.name === p), `trolley part ${p}`));
  assert.ok(bay.kb < 80 && tr.kb < 80, 'small files');
  void lines;
});

test('colliders come from the models: the sign post and the trolley\'s deck', () => {
  const { F } = load();
  const sign = F['loading-bay.glb'], tr = F['trolley.glb'];
  assert.strictEqual(sign.length, 1);
  assert.ok(sign[0][2] - sign[0][0] < 0.1 && sign[0][3] - sign[0][1] < 0.1, `the 76 mm post: ${sign[0]}`);
  assert.ok(sign[0][1] > 1.75, 'the post stands beyond the bay\'s far line, away from the road');
  const b = [Math.min(...tr.map(q => q[0])), Math.min(...tr.map(q => q[1])), Math.max(...tr.map(q => q[2])), Math.max(...tr.map(q => q[3]))];
  assert.ok(Math.abs(b[2] - b[0] - 1.2) < 0.01 && Math.abs(b[3] - b[1] - 0.6) < 0.01, `trolley collider ${b}`);
  assert.ok(/poCrateFootprintObstacles\(TROLLEY_FILE/.test(src('js/loadingbays.js')) && /poCrateFootprintObstacles\(LOADING_BAY_FILE/.test(src('js/loadingbays.js')));
});

// the bay's own frame (x along it, z across, metres) to the world (three.js rotation about y)
const toWorld = (b, lx, lz) => [b.x + (lx * Math.cos(b.ry) + lz * Math.sin(b.ry)) * U, b.z + (-lx * Math.sin(b.ry) + lz * Math.cos(b.ry)) * U];
const eachLocal = (b, hx, hz, fn) => { for (let lx = -hx; lx <= hx + 1e-9; lx += 0.1) for (let lz = -hz; lz <= hz + 1e-9; lz += 0.1) fn(...toWorld(b, lx, lz), lx, lz); };

test('the west bay lies beside West Road outside the town; no trolley park is on a vehicle road; every shop has a bay', () => {
  const { bays, inZone, roads } = load();
  const west = bays.find(b => b.id === 'west'), wr = roads.find(r => r.id === 'west_road');
  // turned to the road: its long side runs along the road's last stretch
  const [ax, az] = wr.pts[0], [bx, bz] = wr.pts[1];
  assert.ok(Math.abs(Math.atan2(-(az - bz), ax - bx) - west.ry) < 0.005, 'along the road');
  eachLocal(west, 3.55, 1.8, (x, z) => assert.ok(!inZone(x, z), `bay in town at ${x.toFixed(1)}, ${z.toFixed(1)}`));
  // it opens onto the road: its road-side line 0 to 0.3 units off the road's edge all along
  for (let lx = -3.55; lx <= 3.55; lx += 0.25) {
    const [x, z] = toWorld(west, lx, -1.8), gap = near(wr, x, z) - wr.w / 2;
    assert.ok(gap >= 0 && gap < 0.3, `bay to West Road's edge ${gap.toFixed(2)} at ${lx} m`);
  }
  eachLocal(west, 3.55, 1.8, (x, z) => roads.filter(r => r.kind !== 'path').forEach(r => assert.ok(near(r, x, z) >= r.w / 2, `bay on ${r.id} at ${x.toFixed(1)}, ${z.toFixed(1)}`)));
  // the trolley park is the model's (4.5 m along the bay from its middle)
  const tp = toWorld(west, 4.5, 0);
  assert.ok(Math.hypot(west.trolley.x - tp[0], west.trolley.z - tp[1]) < 0.02, `trolley park ${tp}`);
  bays.forEach(b => {
    const T = { x: b.trolley.x, z: b.trolley.z, ry: b.trolley.ry };
    eachLocal(T, 0.6, 0.3, (x, z) => roads.filter(r => r.kind !== 'path' && !r.walkOnly).forEach(r => assert.ok(near(r, x, z) >= r.w / 2 + 0.3, `${b.id} trolley on ${r.id}`)));
  });
  // nothing else stands in the bay: the wind sock moved off it (SITE.layout.windSock)
  const ws = vm.runInContext('SITE.layout.windSock', vm.createContext((() => { const c = { console, Math }; vm.createContext(c); vm.runInContext(src('js/sitedata.js'), c); return c; })()));
  eachLocal(west, 3.55, 1.8, (x, z) => assert.ok(Math.hypot(x - ws.x, z - ws.z) > 0.3 + 0.3, `the wind sock is in the bay at ${x.toFixed(1)}, ${z.toFixed(1)}`));
  const shops = bays.flatMap(b => b.shops).sort().join();
  assert.strictEqual(shops, 'cafe,cyber,museum,post_office');
});
