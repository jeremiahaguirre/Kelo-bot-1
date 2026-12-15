'use strict';
// The town lampposts (js/scene.js buildCafe3D): a real-size Blender post-top lamp
// (tools/blender/buildings/town_lamppost.py: a 3.66 m post, est. the usual 12 ft pedestrian post-top,
// and an acorn globe), its collider from its own footprint, its globe lit by the game's own lamp
// material and dusk hook (glow, switching and the number of lights as before).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'assets', 'models', 'buildings', 'town-lamppost.glb');

function glb() {
  const buf = fs.readFileSync(FILE);
  assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  return { json: JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8')), kb: buf.length / 1024 };
}
function bounds(json, mat) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  json.meshes.forEach(m => m.primitives.forEach(p => {
    if (mat && json.materials[p.material].name !== mat) return;
    const a = json.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
  }));
  return { min, max };
}

test('the lamppost is real size, stands on its origin and is small', () => {
  const { json, kb } = glb();
  const all = bounds(json), g = bounds(json, 'town_lamp_globe');
  assert.ok(Math.abs(all.min[1]) < 1e-3, 'its foot on the origin');
  assert.ok(g.min[1] > 3.66 && g.min[1] < 3.9, `globe sits on the 3.66 m post: ${g.min[1].toFixed(2)}`);
  assert.ok(all.max[1] > 4.2 && all.max[1] < 4.7, `4.2-4.7 m to the finial: ${all.max[1].toFixed(2)}`);
  assert.ok(g.max[0] - g.min[0] > 0.35 && g.max[0] - g.min[0] < 0.45, 'acorn about 0.4 m across');
  assert.ok(kb < 60, `${kb.toFixed(1)} KB`);
  const node = json.nodes.find(n => n.name === 'light_town_lamp');
  assert.ok(node && node.translation[1] > g.min[1] && node.translation[1] < g.max[1], 'light node in the globe');
  assert.ok(json.nodes.find(n => n.name === 'post').children.includes(json.nodes.indexOf(node)), 'under the post part');
});

test('its collider is its footprint (the cast base), and the game uses it', () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'buildingfootprints.js'), 'utf8'), ctx);
  const F = vm.runInContext('BUILDING_FOOTPRINTS', ctx)['town-lamppost.glb'];
  assert.ok(F && F.length === 1, JSON.stringify(F));
  const [x0, z0, x1, z1] = F[0];
  assert.ok(Math.abs(x1 - x0 - 0.3) < 0.01 && Math.abs(z1 - z0 - 0.3) < 0.01, 'the 0.3 m shaft of the base');
  const sc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
  assert.ok(/buildingPropObstacles\('town-lamppost\.glb', lx, lz\)/.test(sc), 'colliders from the footprint');
  assert.ok(/buildingPropModel\('town-lamppost\.glb', streetProps, lampSpots, \{ mats: \{ town_lamp_globe: lampBulbMat \}, hooks: \{ town_lamp_globe: lampDusk \} \}\)/.test(sc), 'globe wears lampBulbMat, lit by the same hook');
  // the hook is the one the drawn head had (no new light, same brightness)
  assert.ok(/lampBulbMat\.emissiveIntensity = 0\.05 \+ dark \* 1\.5;/.test(sc) && !/town_lamp[^\n]*PointLight/.test(sc), 'same glow, no light added');
});
