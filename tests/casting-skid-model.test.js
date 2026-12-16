'use strict';
// The GM-2-5AX casting's skid and the skid bay by the crate pad are real-size Blender models
// (tools/blender/buildings/casting_skid.py: casting-skid.glb, skid-bay.glb; js/machinemodels.js castingSkidModel,
// js/workshopnorth.js wsSkidBayDraw), not boxes drawn in code: the skid the casting's footprint (1.49 x 1.62 m,
// GM_SKID) with its deck top where the casting and the jib expect it, the bay the skid with 0.2 m round it,
// flush with the yard; the bay keeps the forklift's margin from the Post Office's wall (east face 16.53).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const src = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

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
const skidSpec = () => {
  const m = src('js/machinemodels.js').match(/const GM_SKID = \{ w: ([\d.]+), d: ([\d.]+), runner: \[([\d.]+), ([\d.]+)\], deckT: ([\d.]+) \}/);
  return { w: +m[1], d: +m[2], rw: +m[3], rh: +m[4], dt: +m[5] };
};

test('the skid is the casting footprint, its deck top where the casting sits, on its origin, named and small', () => {
  const S = skidSpec(), g = glbBounds('casting-skid.glb');
  assert.ok(Math.abs(g.size[0] - S.w) < 0.005 && Math.abs(g.size[2] - S.d) < 0.005, `skid ${g.size.map(v => v.toFixed(3))} vs ${S.w} x ${S.d}`);
  // (deck top = runner + deck: castingSkidModel's skidTop; the nail heads stand 3 mm over it)
  assert.ok(Math.abs(g.max[1] - (S.rh + S.dt)) < 0.004, `deck top ${g.max[1].toFixed(3)} vs ${S.rh + S.dt}`);
  assert.ok(Math.abs(g.min[1]) < 1e-3, 'it stands on its origin');
  assert.ok(g.json.nodes.some(n => n.name === 'skid'), "the node 'skid'");
  assert.ok(g.kb < 60, `small file (${g.kb.toFixed(1)} kB)`);
});

test('the bay is a flush slab: the skid with 0.2 m round it, its top 0.03 m over the ground, reaching 0.15 m below', () => {
  const S = skidSpec(), g = glbBounds('skid-bay.glb');
  assert.ok(Math.abs(g.size[0] - (S.w + 0.4 + 0.02)) < 0.02 && Math.abs(g.size[2] - (S.d + 0.4 + 0.02)) < 0.02, `bay ${g.size.map(v => v.toFixed(3))}`);
  assert.ok(Math.abs(g.max[1] - 0.034) < 0.003, `top ${g.max[1].toFixed(3)} (slab 0.03 m, lines 4 mm on it)`);
  assert.ok(g.min[1] <= -0.14, `reaches below the ground ${g.min[1].toFixed(3)}`);
  assert.ok(g.json.nodes.some(n => n.name === 'bay'), "the node 'bay'");
});

test('the game uses both files, the drawn skid only until the model loads, and the bay keeps the forklift margin', () => {
  const mm = src('js/machinemodels.js'), wn = src('js/workshopnorth.js'), fl = src('js/forklift.js');
  assert.match(mm, /CASTING_SKID_FILE = 'casting-skid\.glb'/);
  assert.match(mm, /buildingModelFile\(CASTING_SKID_FILE\)[\s\S]{0,300}g\.remove\(drawn\)/);
  assert.match(wn, /WS_SKID_BAY_FILE = 'skid-bay\.glb'/);
  assert.match(wn, /y: wsSkidBayTopY\(\)/, 'the skid stands on the bay slab');
  const B = wn.match(/const WS_SKID_BAY = \{ x: ([\d.]+), z: ([\d.]+)/);
  const S = skidSpec(), half = S.w * 1.6 / 2, margin = +fl.match(/const FL_MARGIN = ([\d.]+)/)[1];
  assert.ok(+B[1] - half - 16.53 >= margin, `skid's west end ${(+B[1] - half).toFixed(2)} keeps ${margin} from the Post Office wall (16.53)`);
  for (const f of ['casting-skid.glb', 'skid-bay.glb']) assert.match(src('assets/LICENSES.md'), new RegExp('models/buildings/' + f.replace('.', '\\.')));
});
