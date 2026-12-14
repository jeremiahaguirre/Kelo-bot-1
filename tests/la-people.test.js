'use strict';

// LA's people (js/lacrowd.js): our own Blender models in assets/models/people (tools/blender/people).
// Each file is a valid glTF-Binary with one skinned mesh at a real adult height, the bones the clips move,
// and walk / idle / sit clips; light enough for a crowd. People stay out of the home town.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'people');
const SRC = fs.readFileSync(path.join(ROOT, 'js', 'lacrowd.js'), 'utf8');

// The table in js/lacrowd.js: [{ file, h }]
const TABLE = (() => {
  const m = SRC.match(/const LA_PEOPLE_MODELS = \[([\s\S]*?)\];/);
  assert.ok(m, 'LA_PEOPLE_MODELS is in js/lacrowd.js');
  return [...m[1].matchAll(/\{\s*file:\s*'([^']+)',\s*h:\s*([\d.]+)\s*\}/g)].map(x => ({ file: x[1], h: Number(x[2]) }));
})();

function readGlb(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.toString('ascii', 0, 4), 'glTF', 'magic');
  assert.equal(b.readUInt32LE(4), 2, 'glTF version 2');
  assert.equal(b.readUInt32LE(8), b.length, 'header length is the file length');
  const jlen = b.readUInt32LE(12);
  assert.equal(b.toString('ascii', 16, 20), 'JSON');
  const json = JSON.parse(b.toString('utf8', 20, 20 + jlen));
  const off = 20 + jlen;
  const blen = b.readUInt32LE(off);
  assert.equal(b.readUInt32LE(off + 4), 0x004E4942, 'BIN chunk');
  const bin = b.subarray(off + 8, off + 8 + blen);
  return { json, bin, bytes: b.length };
}

// Every vertex of the mesh at rest, through its node's transform (translation / scale only here)
function accessorMinMax(j, idx) { const a = j.accessors[idx]; return { min: a.min, max: a.max, count: a.count }; }

const REQUIRED_BONES = ['hips', 'spine', 'chest', 'neck', 'head'].concat(...['L', 'R'].map(s => ['upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot'].map(b => b + s)));

describe('LA people models', () => {
  it('the table lists seven people, the worker 5th (the studio camera and boom crew)', () => {
    assert.equal(TABLE.length, 7);
    assert.equal(TABLE[4].file, 'worker');
  });

  for (const { file, h } of TABLE) {
    describe(file, () => {
      const f = path.join(DIR, file + '.glb');
      it('exists and is a valid glTF-Binary, a few hundred KB at most', () => {
        assert.ok(fs.existsSync(f), f);
        const g = readGlb(f);
        assert.ok(g.bytes < 300 * 1024, `${g.bytes} bytes`);
        // every buffer view lies inside the binary chunk
        for (const v of g.json.bufferViews) assert.ok((v.byteOffset || 0) + v.byteLength <= g.bin.length);
        assert.equal(g.json.buffers.length, 1);
        assert.ok(g.json.buffers[0].byteLength <= g.bin.length);
      });

      it('is one skinned mesh with one material (vertex colours, no textures) and a light triangle count', () => {
        const { json: j } = readGlb(f);
        assert.equal(j.meshes.length, 1);
        assert.equal(j.meshes[0].primitives.length, 1, 'one draw call a person');
        const prim = j.meshes[0].primitives[0];
        assert.ok(prim.attributes.JOINTS_0 !== undefined && prim.attributes.WEIGHTS_0 !== undefined, 'skinned');
        assert.ok(prim.attributes.COLOR_0 !== undefined, 'coloured in its vertices');
        assert.equal(j.materials.length, 1);
        assert.ok(!j.images || !j.images.length, 'no textures');
        const tris = j.accessors[prim.indices].count / 3;
        assert.ok(tris > 800 && tris <= 3000, `${tris} triangles`);
        assert.equal(j.skins.length, 1);
      });

      it(`stands ${h} m tall (an adult, 1.55-1.90 m; hair or a hat adds a little), feet on the ground, as the game's table says`, () => {
        const { json: j } = readGlb(f);
        const prim = j.meshes[0].primitives[0];
        const { min, max } = accessorMinMax(j, prim.attributes.POSITION);
        const meshNode = j.nodes.find(n => n.mesh === 0);
        // the exported body sits untransformed under the rig (the height is in the vertices themselves)
        assert.ok(!meshNode.scale && !meshNode.rotation, 'the mesh node is not scaled or turned');
        const ty = meshNode.translation ? meshNode.translation[1] : 0;
        const height = max[1] - min[1];
        assert.ok(Math.abs(min[1] + ty) < 0.005, `soles at ${min[1] + ty} m`);
        // stature h is to the top of the skull (make_people.py); hair adds 1-2 cm, the worker's hard hat ~3 cm
        assert.ok(height >= h - 0.005 && height <= h + 0.04, `height ${height.toFixed(3)} m, stature ${h} m`);
        assert.ok(h >= 1.55 && h <= 1.90, `${h} m`);
        // shoulders about 0.26 H wide plus the arms: wider than 0.3 m, narrower than 0.7 m; depth (shoes) under 0.4 m
        const width = max[0] - min[0], depth = max[2] - min[2];
        assert.ok(width > 0.3 && width < 0.7, `width ${width}`);
        assert.ok(depth > 0.2 && depth < 0.4, `depth ${depth}`);
        // the height the rig records matches
        const rig = j.nodes.find(n => n.extras && n.extras.heightM);
        assert.ok(rig, 'rig extras');
        assert.equal(rig.extras.heightM, h);
      });

      it('has every bone the clips move, and walk / idle / sit clips that move them', () => {
        const { json: j } = readGlb(f);
        const names = j.skins[0].joints.map(i => j.nodes[i].name);
        for (const b of REQUIRED_BONES) assert.ok(names.includes(b), `bone ${b}`);
        const clips = Object.fromEntries(j.animations.map(a => [a.name, a]));
        for (const c of ['walk', 'idle', 'sit']) assert.ok(clips[c], `clip ${c}`);
        const moved = c => new Set(clips[c].channels.map(ch => j.nodes[ch.target.node].name));
        for (const b of ['thighL', 'thighR', 'shinL', 'shinR', 'upperarmL', 'upperarmR', 'hips']) assert.ok(moved('walk').has(b), `walk moves ${b}`);
        for (const b of ['thighL', 'shinL', 'hips']) assert.ok(moved('sit').has(b), `sit moves ${b}`);
        // the walk is one stride a little over a second long (about 1.8 steps a second)
        const ch = clips.walk.channels[0], s = clips.walk.samplers[ch.sampler];
        const len = j.accessors[s.input].max[0];
        assert.ok(len > 0.9 && len < 1.3, `walk clip ${len} s`);
      });

      it('records the walk clip\'s ground speed (so the feet do not slide), a normal stroll', () => {
        const { json: j } = readGlb(f);
        const rig = j.nodes.find(n => n.extras && n.extras.walkMps);
        assert.ok(rig);
        const v = rig.extras.walkMps;
        // stride per cycle = v * 1.1 s: 0.8-1.1 m (two steps of 0.4-0.55 m) at the clip's normal rate
        assert.ok(v > 0.7 && v < 1.0, `${v} m/s`);
        assert.ok(Math.abs(v / h - 0.5) < 0.03, 'in proportion to the height');
      });
    });
  }

  it('assets/LICENSES.md records the people as original work, CC0', () => {
    const lic = fs.readFileSync(path.join(ROOT, 'assets', 'LICENSES.md'), 'utf8');
    for (const { file } of TABLE) assert.ok(lic.includes('people/' + file + '.glb'), file);
    assert.match(lic, /people[\s\S]{0,400}CC0/i);
  });

  it('the generator script is in the repo, so the models can be rebuilt', () => {
    const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'people', 'make_people.py'), 'utf8');
    for (const { file, h } of TABLE) assert.ok(py.includes(`name='${file}', H=${h.toFixed(2)}`), file);
  });

  it('people are LA only: lacrowd.js loads with LA (laloader LA_FILES), never in the home page bundle', () => {
    const loader = fs.readFileSync(path.join(ROOT, 'js', 'laloader.js'), 'utf8');
    assert.match(loader, /'\.\/js\/lacrowd\.js'/);
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    assert.doesNotMatch(html, /lacrowd\.js/);
    assert.match(SRC, /LA_BUILDERS\.push\(function laCrowd\(W\)/);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'js', 'ambience.js'), 'utf8'), /assets\/models\/people/);
  });

  it('keeps the Kenney characters as the stand-in if our files cannot load', () => {
    assert.match(SRC, /if \(own\.length\) return own;/);
    for (const n of ['character-female-a', 'character-worker']) {
      assert.ok(SRC.includes(`'${n}'`));
      assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'models', 'cc0', 'kenney', 'mini-characters', n + '.glb')));
    }
  });
});
