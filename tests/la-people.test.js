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
  return [...m[1].matchAll(/\{\s*file:\s*'([^']+)',\s*h:\s*([\d.]+)(,\s*close:\s*true)?\s*\}/g)].map(x => ({ file: x[1], h: Number(x[2]), close: Boolean(x[3]) }));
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


// One accessor's values as arrays (float, unsigned byte/short; no sparse, no normalised reading needed here)
function readAccessor(g, idx) {
  const j = g.json, a = j.accessors[idx], v = j.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const T = { 5126: Float32Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * T.BYTES_PER_ELEMENT;
  const out = [];
  const dv = new DataView(g.bin.buffer, g.bin.byteOffset);
  for (let i = 0; i < a.count; i++) {
    const row = [];
    for (let c = 0; c < n; c++) {
      const o = off + i * stride + c * T.BYTES_PER_ELEMENT;
      row.push(T === Float32Array ? dv.getFloat32(o, true) : T === Uint8Array ? dv.getUint8(o) : T === Uint16Array ? dv.getUint16(o, true) : dv.getUint32(o, true));
    }
    out.push(row);
  }
  return { rows: out, normalized: a.normalized, max: T === Uint8Array ? 255 : T === Uint16Array ? 65535 : 1 };
}

const REQUIRED_BONES = ['hips', 'spine', 'chest', 'neck', 'head'].concat(...['L', 'R'].map(s => ['upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot'].map(b => b + s)));

describe('LA people models', () => {
  it('the table lists twelve people, the worker 5th (the studio camera and boom crew)', () => {
    assert.equal(TABLE.length, 12);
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
        // shoulders about 0.26 H wide plus the arms: between 0.18 H and 0.4 H; depth (shoes) under 0.4 m
        const width = max[0] - min[0], depth = max[2] - min[2];
        assert.ok(width > 0.18 * h && width < 0.4 * h, `width ${width}`);
        assert.ok(depth > 0.2 && depth < 0.4, `depth ${depth}`);
        // the height the rig records matches
        const rig = j.nodes.find(n => n.extras && n.extras.heightM);
        assert.ok(rig, 'rig extras');
        assert.equal(rig.extras.heightM, h);
      });


      it('has real proportions: the head (skull and hair) about 1/7.5 of the height, the chin at 0.87 H', () => {
        const g = readGlb(f), j = g.json, prim = j.meshes[0].primitives[0];
        const joints = j.skins[0].joints, headJ = joints.findIndex(i => j.nodes[i].name === 'head');
        const P = readAccessor(g, prim.attributes.POSITION).rows, J = readAccessor(g, prim.attributes.JOINTS_0).rows;
        const Wt = readAccessor(g, prim.attributes.WEIGHTS_0);
        let lo = 1e9, hi = -1e9;
        P.forEach((p, i) => {
          const k = J[i].indexOf(headJ); if (k < 0) return;
          const w = Wt.rows[i][k] / (Wt.max || 1);
          // (the front half only: the face and the crown, not long hair or a ponytail down the back; +z is the front)
          if (w > 0.99 && p[2] > 0) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
        });
        // without hat/hair the skull is 0.128 H (make_people.py); hair or a hat on top makes it a little taller
        const ratio = h / (hi - lo);
        assert.ok(ratio > 6.3 && ratio < 8.2, `height / head = ${ratio.toFixed(2)}`);
        // the chin at 0.870 H (Drillis & Contini)
        assert.ok(Math.abs(lo / h - 0.870) < 0.01, `chin at ${(lo / h).toFixed(3)} H`);
        console.log(`# ${file}: height/head ${ratio.toFixed(2)}, chin ${(lo / h).toFixed(3)} H`);
      });

      it('records its clothes\' colours, which are in the vertices and in no other part (so a copy can be dressed differently)', () => {
        const g = readGlb(f), j = g.json, prim = j.meshes[0].primitives[0];
        const rig = j.nodes.find(n => n.extras && n.extras.topLin);
        assert.ok(rig && rig.extras.bottomLin, 'topLin / bottomLin extras');
        const C = readAccessor(g, prim.attributes.COLOR_0).rows;
        const near = (c, t) => Math.hypot(c[0] - t[0], c[1] - t[1], c[2] - t[2]) < 0.004;
        const P = readAccessor(g, prim.attributes.POSITION).rows;
        let top = 0, bottom = 0, topLow = 0, bottomHigh = 0;
        C.forEach((c, i) => {
          if (near(c, rig.extras.topLin)) { top++; if (P[i][1] < 0.30 * h) topLow++; }
          if (near(c, rig.extras.bottomLin)) { bottom++; if (P[i][1] > 0.70 * h) bottomHigh++; }
        });
        assert.ok(top > 50 && bottom > 50, `top ${top}, bottom ${bottom} vertices`);
        // the shirt colour is never down at the feet and the trousers' never up at the shoulders (no clash with
        // shoes, skin or hair that the game would recolour by mistake)
        assert.equal(topLow, 0); assert.equal(bottomHigh, 0);
        assert.ok(!near(rig.extras.topLin, rig.extras.bottomLin));
      });

      it('has every bone the clips move, and walk / idle / sit / drive clips that move them', () => {
        const { json: j } = readGlb(f);
        const names = j.skins[0].joints.map(i => j.nodes[i].name);
        for (const b of REQUIRED_BONES) assert.ok(names.includes(b), `bone ${b}`);
        const clips = Object.fromEntries(j.animations.map(a => [a.name, a]));
        for (const c of ['walk', 'idle', 'sit', 'drive']) assert.ok(clips[c], `clip ${c}`);
        const moved = c => new Set(clips[c].channels.map(ch => j.nodes[ch.target.node].name));
        for (const b of ['thighL', 'thighR', 'shinL', 'shinR', 'upperarmL', 'upperarmR', 'hips']) assert.ok(moved('walk').has(b), `walk moves ${b}`);
        for (const b of ['thighL', 'shinL', 'hips']) assert.ok(moved('sit').has(b), `sit moves ${b}`);
        for (const b of ['thighL', 'upperarmL', 'spine', 'hips']) assert.ok(moved('drive').has(b), `drive moves ${b}`);
        assert.ok(j.nodes.some(n => n.extras && n.extras.driveHipM > 0.2 && n.extras.driveHipM < 0.35), 'drive hip point recorded');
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

  it('dresses each copy in its own colours with one shared program, and frees those materials with LA', () => {
    assert.match(SRC, /m\.customProgramCacheKey = \(\) => 'la-people-dress';/);
    assert.match(SRC, /if \(n === 0\) return null;/);
    assert.match(SRC, /m\.defines = Object\.assign\(\{\}, o\.material\.defines\);/);
    const lamap = fs.readFileSync(path.join(ROOT, 'js', 'lamap.js'), 'utf8');
    assert.match(lamap, /if \(c\.userData\.laOwnMaterial\) c\.material\.dispose\(\);/);
    assert.match(SRC, /if \(o\.userData\.laOwnMaterial\) o\.material\.dispose\(\);/);
    assert.match(fs.readFileSync(path.join(ROOT, 'js', 'lastudio.js'), 'utf8'), /if \(c\.userData && c\.userData\.laOwnMaterial\) c\.material\.dispose\(\);/);
  });

  it('keeps the Kenney characters as the stand-in if our files cannot load', () => {
    assert.match(SRC, /if \(own\.length\) \{ laFetchClosePeople\([^;]*; return own; \}/);
    for (const n of ['character-female-a', 'character-worker']) {
      assert.ok(SRC.includes(`'${n}'`));
      assert.ok(fs.existsSync(path.join(ROOT, 'assets', 'models', 'cc0', 'kenney', 'mini-characters', n + '.glb')));
    }
  });
});

// BUG-755: from near they were dolls (tube shoulders, no fingers, painted faces). Those marked close in the table have a second model on the same bones
describe('LA people from near', () => {
  const byName = g => { const s = g.json.skins[0], m = readAccessor(g, s.inverseBindMatrices).rows; return new Map(s.joints.map((n, i) => [g.json.nodes[n].name, m[i]])); };
  for (const { file } of TABLE.filter(t => t.close)) {
    it(`${file}: one skinned mesh and one material, a picture and a relief, under 1 MB and 16 000 triangles`, () => {
      const g = readGlb(path.join(DIR, 'close', file + '.glb')), j = g.json, prim = j.meshes[0].primitives[0];
      assert.equal(j.meshes.length, 1); assert.equal(j.meshes[0].primitives.length, 1); assert.equal(j.materials.length, 1); assert.equal(j.images.length, 2); assert.ok(!j.animations, 'the clips are the light one\'s');
      assert.ok(g.bytes < 1024 * 1024, `${g.bytes} bytes`); const tris = j.accessors[prim.indices].count / 3; assert.ok(tris > 8000 && tris < 16000, `${tris} triangles`);
      assert.equal(j.materials[0].alphaMode, 'MASK', 'hair is cut out, not see-through: no sorting');
    });
    it(`${file}: it hangs on the very same bones as the one seen from far (nothing jumps when they change)`, () => {
      const near = byName(readGlb(path.join(DIR, 'close', file + '.glb'))), far = byName(readGlb(path.join(DIR, file + '.glb')));
      assert.deepEqual([...near.keys()].sort(), [...far.keys()].sort());
      for (const [n, m] of near) m.forEach((v, i) => assert.ok(Math.abs(v - far.get(n)[i]) < 1e-4, `${n} ${i}`));
    });
    it(`${file}: fingers told apart, and both wear the same shirt and trousers`, () => {
      const g = readGlb(path.join(DIR, 'close', file + '.glb')), j = g.json, prim = j.meshes[0].primitives[0], P = readAccessor(g, prim.attributes.POSITION).rows, W = readAccessor(g, prim.attributes.WEIGHTS_0), J = readAccessor(g, prim.attributes.JOINTS_0).rows;
      const hand = j.skins[0].joints.findIndex(i => j.nodes[i].name === 'handL'); let n = 0; P.forEach((p, i) => { const k = J[i].indexOf(hand); if (k >= 0 && W.rows[i][k] / W.max > 0.9) n++; });
      assert.ok(n > 150, `${n} points in one hand (24 in the drawn one)`);
      const C = readAccessor(g, prim.attributes.COLOR_0), rig = readGlb(path.join(DIR, file + '.glb')).json.nodes.find(q => q.extras && q.extras.topLin).extras;
      for (const k of ['topLin', 'bottomLin']) assert.ok(C.rows.some(c => Math.hypot(...[0, 1, 2].map(i => c[i] / C.max - rig[k][i])) < 0.004), k);
    });
  }
  it('the nearest few change, not one that goes to and fro at the edge, and none who are not seen', async () => {
    const THREE = await import('three'), cut = SRC.slice(SRC.indexOf('// p seen from near or from far.'), SRC.indexOf('// A copy of a skinned model with its own bones'));
    const F = Function('THREE', 'graphicsLevel', 'laDressMesh', `const LA_PEOPLE_CLOSE = ${SRC.match(/const LA_PEOPLE_CLOSE = (\{[^;]*\});/)[1]}; ${cut}; return { laClosePeople, LA_PEOPLE_CLOSE };`)(THREE, 'balanced', () => {});
    const geo = new THREE.BoxGeometry(), mat = new THREE.MeshBasicMaterial(), tpl = new THREE.SkinnedMesh(geo, mat); tpl.bind(new THREE.Skeleton([Object.assign(new THREE.Bone(), { name: 'hips' })]), new THREE.Matrix4());
    const src = { close: { mesh: tpl, names: ['hips'] } }, person = x => { const root = new THREE.Group(), b = Object.assign(new THREE.Bone(), { name: 'hips' }), body = new THREE.SkinnedMesh(geo, mat); root.add(b, body); body.bind(new THREE.Skeleton([b]), new THREE.Matrix4()); root.position.x = x; return { root, body, src }; };
    const C = { people: [3, 5, 40].map(person) }, near = () => C.people.map(p => Boolean(p.closeMesh && p.closeMesh.visible)), L = F.LA_PEOPLE_CLOSE;
    F.laClosePeople(C, 0, 1.5, 0); assert.deepEqual(near(), [true, true, false]); assert.deepEqual(C.people.map(p => p.body.visible), [false, false, true], 'one or the other, never both');
    assert.equal(C.people[0].closeMesh.skeleton.bones[0], C.people[0].body.skeleton.bones[0], 'on the bones they walk with');
    C.people[1].root.position.x = L.near.balanced + 1; F.laClosePeople(C, 0, 1.5, 0); assert.equal(near()[1], true); C.people[1].root.position.x += 1; F.laClosePeople(C, 0, 1.5, 0); assert.equal(near()[1], false);
    C.people[0].root.visible = false; F.laClosePeople(C, 0, 1.5, 0); assert.equal(near()[0], false);
    const D = { people: Array.from({ length: 12 }, (_, i) => person(11 - i)) }; F.laClosePeople(D, 0, 1.5, 0); assert.equal(D.people.filter(p => p.closeMesh && p.closeMesh.visible).length, L.most.balanced); assert.equal(D.people[11].closeMesh.visible, true, 'the nearest is one of them');
  });
});

describe('the Kuber driver', () => {
  const lalife = fs.readFileSync(path.join(ROOT, 'js', 'lalife.js'), 'utf8');
  it('keeps the drawn driver in its own group as the fallback, and hands it to laKuberDriverModel', () => {
    assert.match(lalife, /const dg = new THREE\.Group\(\); g\.add\(dg\);/);
    assert.match(lalife, /if \(typeof laKuberDriverModel === 'function'\) laKuberDriverModel\(g, dg, \{ x: sx, y: S\.fl, z: dz \}\);/);
    // every part of the drawn driver goes into dg (nothing of him left in the car group)
    const block = lalife.slice(lalife.indexOf('// the driver (left front)'), lalife.indexOf('// the roof sign'));
    assert.doesNotMatch(block, /\bbox\(/);
    assert.doesNotMatch(block, /\bg\.add\((head|hair)\)/);
  });
  it('lets go of the driver before the car is disposed (his meshes are the loaded file\'s, shared)', () => {
    const disp = lalife.slice(lalife.indexOf('function laKuberDispose('), lalife.indexOf('car.traverse', lalife.indexOf('function laKuberDispose(')));
    assert.match(disp, /laKuberDriverDrop\(car\)/);
    assert.match(SRC, /function laKuberDriverDrop\(car\)/);
    assert.match(SRC, /dg\.visible = false;/);
  });
  it('the drive clip was fitted to this car\'s wheel (make_people.py records the measured offsets)', () => {
    const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'people', 'make_people.py'), 'utf8');
    assert.match(py, /target = Vector\(\(0\.12, -0\.51, DRIVE_H \+ 0\.32\)\)/);
  });
});
