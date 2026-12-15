'use strict';
// The shops' outside fixtures as Blender models (2026-12-15): the cafe's patio sets (a prop file, two of
// them) and its rooftop cup sign (in cafe.glb's roof), the Post Office's flagpole and mail drop boxes (in
// post-office.glb's body). Real size where they are real things (est. from typical makers' sizes), the
// cup sign as drawn; colliders from the files' footprints. What moves (the flag, the NetNode's dish, the
// doors) stays drawn.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'buildings');
const sc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');

function glb(file) {
  const buf = fs.readFileSync(path.join(DIR, file));
  return { json: JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8')), kb: buf.length / 1024 };
}
// bounds (metres) of a material's meshes under a part
function bounds(json, part, mat) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const visit = (ni, inPart) => {
    const n = json.nodes[ni], here = inPart || n.name === part;
    if (here && n.mesh !== undefined) json.meshes[n.mesh].primitives.forEach(p => {
      if (json.materials[p.material].name !== mat) return;
      const a = json.accessors[p.attributes.POSITION];
      for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
    });
    (n.children || []).forEach(c => visit(c, here));
  };
  json.scenes[0].nodes.forEach(ni => visit(ni, false));
  return { min, max, size: [0, 1, 2].map(i => max[i] - min[i]) };
}
const F = (() => { const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'buildingfootprints.js'), 'utf8'), ctx); return vm.runInContext('BUILDING_FOOTPRINTS', ctx); })();

test('the patio set: a 0.6 m bistro table 0.74 m high under a 2.74 m umbrella with 2 m head room; collider is the table', () => {
  const { json, kb } = glb('cafe-patio-set.glb');
  const t = bounds(json, 'set', 'cafe_table_top'), c = bounds(json, 'set', 'cafe_canvas_orange');
  assert.ok(Math.abs(t.size[0] - 0.6) < 0.01 && Math.abs(t.max[1] - 0.74) < 0.01, `table ${t.size[0].toFixed(2)} x ${t.max[1].toFixed(2)}`);
  assert.ok(Math.abs(c.size[0] - 2.74) < 0.06 && c.min[1] >= 2.0 - 1e-3, `canopy ${c.size[0].toFixed(2)} across, edge ${c.min[1].toFixed(2)}`);
  assert.ok(kb < 40, `${kb.toFixed(1)} KB`);
  const fp = F['cafe-patio-set.glb'];
  assert.ok(fp && fp.length === 1 && Math.abs(fp[0][2] - fp[0][0] - 0.6) < 0.01, `footprint ${JSON.stringify(fp)}`);
  assert.ok(/buildingPropModel\('cafe-patio-set\.glb', streetProps, patioSpots\)/.test(sc) && /buildingPropObstacles\('cafe-patio-set\.glb', ux, uz\)/.test(sc), 'placed, colliders from the footprint');
  // the cafe's own drawn patio table stood on the first set: it is that set's stand-in now, not a second table
  assert.ok(/fallback: ui === 0 \? \[pole, top, tbl, patio\]/.test(sc), 'the doubled table is gone once the model is in');
});

test('the cafe\'s cup sign is in its model\'s roof, the size it is drawn', () => {
  const { json } = glb('cafe.glb');
  const cup = bounds(json, 'roof', 'cafe_cup');
  // 0.42 model units across the rim (x 1.5 m a unit), 0.6 tall; the handle sticks out east (x)
  assert.ok(Math.abs(cup.size[2] - 2 * 0.42 * 1.5) < 0.02 && Math.abs(cup.size[1] - 0.6 * 1.5) < 0.02, `cup ${cup.size.map(v => v.toFixed(2))}`);
  assert.ok(Math.abs(cup.min[1] - (2.95 - 0.3) * 1.5) < 0.02, 'standing on the roof where drawn');
  assert.ok(/buildingModelAttachRoom\('cafe', cafe, \[sign, patio\]\)/.test(sc), 'the drawn cup goes with the shell');
});

test('the Post Office\'s flagpole (6.3 m) and its two drop boxes (1.25 m) are in its model, colliders in its footprint', () => {
  const { json } = glb('post-office.glb');
  const red = bounds(json, 'body', 'po_drop_red'), blue = bounds(json, 'body', 'po_drop_blue');
  [red, blue].forEach(b => assert.ok(Math.abs(b.max[1] - 1.1) < 0.01 && Math.abs(b.size[0] - 0.51) < 0.01, `box ${b.size.map(v => v.toFixed(2))}`));
  const ball = bounds(json, 'body', 'po_ball');
  assert.ok(Math.abs(ball.max[1] - 4.35 * 1.5) < 0.05, `ball ${ball.max[1].toFixed(2)} m up`);
  const fp = F['post-office.glb'], M = 1.5;
  const has = (x, z) => fp.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
  assert.ok(has(2.5 * M, 1.6 * M), 'the pole');
  assert.ok(has((-1.9 - 0.2) * M, 2.1 * M) && has((-1.9 + 0.2) * M, 2.1 * M), 'both boxes');
  assert.ok(/buildingModelAttachRoom\('post_office', po, \[door, mailBeacon, sign, flag\]\)/.test(sc), 'the drawn pole and boxes go with the shell; the flag stays (it waves)');
});

// fix/world-integrity c6f31d6 made each drawn table and pole solid as well (modelFootprintObstacles):
// a merge must keep one collider per table, the set's footprint, and the cafe's door spot its room
// (2026-12-15: 0.96 units with the east set where it was drawn; asked for >= 0.99).
test('one collider per patio table, and the cafe\'s door spot keeps >= 0.99 units of room from them', () => {
  const loop = sc.slice(sc.indexOf('const patioSpots = [];'), sc.indexOf("buildingPropModel('cafe-patio-set.glb'"));
  assert.ok(loop.length > 0 && loop.length < 3000, 'the patio loop');
  assert.ok(!/modelFootprintObstacles|cafe umbrella/.test(loop.replace(/\/\/.*$/gm, '')), 'no second collider from the drawn meshes');
  assert.strictEqual((loop.match(/buildingPropObstacles\(/g) || []).length, 1, 'the footprint, once');
  const ag = fs.readFileSync(path.join(ROOT, 'js', 'agent.js'), 'utf8');
  const B = ag.match(/\n  cafe: \{ x: ([-\d.]+), z: ([-\d.]+),/), scale = Number(ag.match(/const TOWN_BLDG_SCALE = ([\d.]+);/)[1]);
  const door = ag.match(/"cafe": \{[^}]*?"x": ([-\d.]+),\s*"z": ([-\d.]+)/);
  const cx = Number(B[1]), cz = Number(B[2]), dx = Number(door[1]), dz = Number(door[2]);
  const xs = loop.match(/\[cx - ([\d.]+) \* S, cx \+ ([\d.]+) \* S\]\.forEach/), uz = cz + Number(loop.match(/const uz = cz \+ ([\d.]+) \* S/)[1]) * scale;
  const [x0, z0, x1, z1] = F['cafe-patio-set.glb'][0].map(v => v * 1.6);
  [cx - Number(xs[1]) * scale, cx + Number(xs[2]) * scale].forEach(ux => {
    const room = Math.hypot(Math.max(0, ux + x0 - dx, dx - (ux + x1)), Math.max(0, uz + z0 - dz, dz - (uz + z1)));
    assert.ok(room >= 0.99, `table at ${ux.toFixed(2)}, ${uz.toFixed(2)}: ${room.toFixed(3)} from the door spot`);
  });
});
