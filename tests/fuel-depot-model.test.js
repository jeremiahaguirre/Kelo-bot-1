'use strict';
// The fuel depot and its towed bowser as real-size Blender models (tools/blender/buildings/fuel_depot.py,
// fuel_bowser.py): sizes against their specs (within 5%), resting on the ground, and the depot's colliders taken
// from the model's own footprint (js/buildingfootprints.js), each with the radius the walk grid needs.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

const ROOT = path.resolve(__dirname, '..');
function glbBounds(file) {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/models/buildings', file));
  assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  const json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  json.meshes.forEach(m => m.primitives.forEach(p => {
    const a = json.accessors[p.attributes.POSITION];
    for (let i = 0; i < 3; i++) { min[i] = Math.min(min[i], a.min[i]); max[i] = Math.max(max[i], a.max[i]); }
  }));
  return { json, min, max, size: [0, 1, 2].map(i => max[i] - min[i]) };
}
const within = (got, want, what) => assert.ok(Math.abs(got - want) / want <= 0.05, `${what}: ${got.toFixed(3)} m vs ${want} m`);

test('the bowser is the 1,000 L twin-axle bowser\'s size (3.175 x 1.76 x 1.568 m), on its wheels, coupling 1.975 m ahead', () => {
  const b = glbBounds('fuel-bowser.glb');
  within(b.size[0], 3.175, 'length'); within(b.size[2], 1.76, 'width'); within(b.size[1], 1.568, 'height');
  assert.ok(Math.abs(b.min[1]) < 0.005, 'tyres on the ground: ' + b.min[1]);
  assert.ok(Math.abs(b.max[0] - 1.975) < 0.01, 'coupling tip ' + b.max[0]);
  const names = b.json.nodes.map(n => n.name);
  assert.ok(names.includes('bowser') && names.includes('jockey'));
  const s = fs.readFileSync(path.join(ROOT, 'js/fueldepot.js'), 'utf8');
  assert.match(s, /hitchM: 1\.975/);
});

test('the depot: a 12 x 8 m bund and its 7.5 m apron, tanks 3.0 m across on 0.5 m saddles, standing on the ground', () => {
  const b = glbBounds('fuel-depot.glb');
  within(b.size[0], 12, 'width'); within(b.size[2], 15.5, 'bund and apron');
  assert.ok(Math.abs(b.min[1]) < 0.005, 'on the ground: ' + b.min[1]);
  within(b.max[1], 0.156 + 0.5 + 3.0 + 1.2, 'to the top of the vents');
});

test("the depot's colliders are the model's footprint, each with its bounding radius", () => {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/vehicles.js', 'js/knowhow.js', 'js/buildingfootprints.js', 'js/fueldepot.js'], { agendaRegisterKind: () => {} });
  const r = JSON.parse(runInCtx(c, `JSON.stringify({ obs: fuelDepotObstacles(), boxes: BUILDING_FOOTPRINTS['fuel-depot.glb'], F: FUEL_DEPOT })`));
  assert.ok(r.boxes.length >= 10, 'footprint boxes ' + r.boxes.length);
  assert.equal(r.obs.length, r.boxes.length);
  r.obs.forEach((o, i) => {
    const [x0, z0, x1, z1] = r.boxes[i];
    assert.ok(Math.abs(o.x - (r.F.x + (x0 + x1) / 2 * 1.6)) < 1e-6 && Math.abs(o.hw - (x1 - x0) / 2 * 1.6) < 1e-6);
    assert.ok(o.r >= Math.hypot(o.hw, o.hd) - 1e-9, 'radius');
  });
  // the four walls of the bund are among them: the bund's outline, 12 x 8 m
  const xs = r.obs.map(o => [o.x - o.hw, o.x + o.hw]).flat(), zs = r.obs.filter(o => o.z - o.hd > r.F.z - 7).map(o => [o.z - o.hd, o.z + o.hd]).flat();
  assert.ok(Math.abs(Math.min(...xs) - (r.F.x - 9.6)) < 0.01 && Math.abs(Math.max(...xs) - (r.F.x + 9.6)) < 0.01);
  assert.ok(Math.abs(Math.max(...zs) - (r.F.z + 6.4)) < 0.01);
});

test('the plates and screens: a box drawn in two pieces, not six, with the same sides, each in its own material', () => {
  const THREE = require('three'), src = fs.readFileSync(path.join(ROOT, 'js/fueldepot.js'), 'utf8');
  const face = new Function('THREE', src.match(/function fuelDepotFaceBox[\s\S]*?\n    }/)[0] + '\nreturn fuelDepotFaceBox;')(THREE);
  const sides = (g, matOf) => { const p = g.attributes, out = []; g.groups.forEach(q => { for (let i = q.start; i < q.start + q.count; i += 3) out.push(matOf(q.materialIndex) + ' ' + [0, 1, 2].map(k => { const v = g.index.getX(i + k); return ['position', 'normal', 'uv'].map(n => Array.from(p[n].array.slice(v * p[n].itemSize, (v + 1) * p[n].itemSize))).join('|'); }).join(' ')); }); return out.sort(); };
  const now = face(1.6, 0.8, 0.3);
  assert.strictEqual(now.groups.length, 2);
  assert.deepStrictEqual(sides(now, i => ['dark', 'face'][i]), sides(new THREE.BoxGeometry(1.6, 0.8, 0.3), i => (i === 4 ? 'face' : 'dark')));
  assert.ok(!/\[dark, dark/.test(src), 'no box here with a material for each side');
});
