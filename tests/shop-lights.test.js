'use strict';
// The shops' light fixtures in their Blender models (tools/blender/buildings/kb.py light(), lamp(name=)):
// every fixture that glows has a named node light_<name> under the part it belongs to, at the fixture
// itself (measured against the glowing meshes in the file and against where js/scene.js draws the ones
// the game keeps). The nodes are places only: no light is added, and what glows, how bright and when
// stays the game's (the blinking mast beacon and the dusk-lit mail strip stay drawn).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'buildings');
const M = 2.4 / 1.6;   // metres a model unit (TOWN_BLDG_SCALE 2.4 at 1.6 units a metre)

function glb(file) {
  const buf = fs.readFileSync(path.join(DIR, file));
  return JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
}
// { name: { part, at: [x, y, z] metres } } for every light_ node, and the bounds of a material's meshes per part
function scan(g) {
  const lights = {}, mats = {};
  const visit = (ni, part, t) => {
    const n = g.nodes[ni], tr = n.translation || [0, 0, 0], at = [0, 1, 2].map(i => t[i] + tr[i]);
    if (n.name && n.name.startsWith('light_')) lights[n.name.slice(6)] = { part, at };
    if (n.mesh !== undefined) g.meshes[n.mesh].primitives.forEach(p => {
      const key = part + '|' + g.materials[p.material].name, a = g.accessors[p.attributes.POSITION];
      const b = mats[key] || (mats[key] = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
      for (let i = 0; i < 3; i++) { b.min[i] = Math.min(b.min[i], at[i] + a.min[i]); b.max[i] = Math.max(b.max[i], at[i] + a.max[i]); }
    });
    (n.children || []).forEach(c => visit(c, part, at));
  };
  g.scenes[g.scene || 0].nodes.forEach(ni => visit(ni, g.nodes[ni].name, [0, 0, 0]));
  return { lights, mats };
}
const inside = (p, b, pad = 0.02) => [0, 1, 2].every(i => p[i] >= b.min[i] - pad && p[i] <= b.max[i] + pad);
const near = (a, b, tol = 0.02) => [0, 1, 2].every(i => Math.abs(a[i] - b[i]) < tol);

const EXPECT = {
  'cafe.glb': { mat: 'bld:bulb', lights: { cafe_door_lamp: 'front', cafe_left_wall_lamp: 'body', cafe_right_wall_lamp: 'body' } },
  'netnode.glb': { mat: 'nn_led', lights: { nn_blade_led_west: 'front', nn_blade_led_east: 'front', nn_canopy_led: 'front', nn_downlight_1: 'front', nn_downlight_2: 'front', nn_downlight_3: 'front', nn_left_led: 'body', nn_right_led: 'body', nn_mast_beacon: 'roof' } },
  'post-office.glb': { mat: null, lights: { po_mail_beacon: 'front' } }
};

test('each shop fixture that glows has its named light node, under its part, on the glowing mesh', () => {
  Object.entries(EXPECT).forEach(([file, e]) => {
    const { lights, mats } = scan(glb(file));
    assert.deepStrictEqual(Object.keys(lights).sort(), Object.keys(e.lights).sort(), `${file} light nodes`);
    Object.entries(e.lights).forEach(([name, part]) => {
      const l = lights[name];
      assert.strictEqual(l.part, part, `${file} light_${name} in ${part}`);
      if (e.mat && name !== 'nn_mast_beacon') assert.ok(inside(l.at, mats[part + '|' + e.mat]), `${file} light_${name} at ${l.at.map(v => v.toFixed(2))} on the ${e.mat} meshes`);
    });
  });
});

test('the nodes sit where js/scene.js draws those fixtures', () => {
  const sc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
  const v = re => sc.match(re).slice(1).map(Number);
  // the cafe's door lamp: bldLamp(front, x, y) on the front face (z = depth / 2), its bulb 0.04 below and 0.24 out
  const [lx, ly] = v(/bldLamp\(front, ([\d.]+), ([\d.]+)\);/);
  const cafeD = v(/new THREE\.BoxGeometry\(3\.8, 2\.4, ([\d.]+)\), new THREE\.MeshStandardMaterial\(\{ color: 0xeadcc2/)[0];
  assert.ok(near(scan(glb('cafe.glb')).lights.cafe_door_lamp.at, [lx * M, (ly - 0.04) * M, (cafeD / 2 + 0.24) * M]), 'cafe door lamp');
  // the NetNode's blinking mast beacon and the Post Office's mail strip (both stay drawn by the game)
  const bc = v(/beacon\.position\.set\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\);/);
  assert.ok(near(scan(glb('netnode.glb')).lights.nn_mast_beacon.at, bc.map(c => c * M)), 'mast beacon');
  const mb = v(/mailBeacon\.position\.set\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\);/);
  assert.ok(near(scan(glb('post-office.glb')).lights.po_mail_beacon.at, mb.map(c => c * M)), 'mail strip');
  // and they stay drawn (the beacon blinks, the strip follows the dusk): kept by the model loader
  assert.ok(/buildingModelAttachRoom\('cyber', net, \[[^\]]*\bbeacon\]/.test(sc) && /buildingModelAttachRoom\('post_office', po, \[[^\]]*\bmailBeacon\b/.test(sc), 'kept drawn');
});
