'use strict';
// The Blender building models (assets/models/buildings/, made by tools/blender/buildings/): each file
// is valid glTF 2.0, has the parts the game puts in place (body, front, roof), is small enough for the
// web, uses only kit materials that exist, and its walls are the real size of the building the game
// draws (model units x TOWN_BLDG_SCALE 2.4 / 1.6 units a metre = 1.5 m a unit).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'assets', 'models', 'buildings');

function readGlb(file) {
  const buf = fs.readFileSync(file);
  assert.strictEqual(buf.readUInt32LE(0), 0x46546c67, 'glTF magic');
  assert.strictEqual(buf.readUInt32LE(4), 2, 'glTF version 2');
  assert.strictEqual(buf.readUInt32LE(8), buf.length, 'length in the header matches the file');
  const jsonLen = buf.readUInt32LE(12);
  assert.strictEqual(buf.readUInt32LE(16), 0x4e4f534a, 'first chunk is JSON');
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const binAt = 20 + jsonLen;
  assert.strictEqual(buf.readUInt32LE(binAt + 4), 0x004e4942, 'second chunk is BIN');
  return { json, size: buf.length };
}

// Bounds (metres, three.js axes) of the meshes under the named part nodes whose material is `matName`
function partBounds(g, parts, matName) {
  const { nodes, meshes, accessors, materials } = g;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const visit = (ni, t) => {
    const n = nodes[ni];
    assert.ok(!n.rotation || n.rotation.slice(0, 3).every(v => Math.abs(v) < 1e-6), 'parts are not rotated');
    const s = n.scale || [1, 1, 1], tr = n.translation || [0, 0, 0];
    const here = [0, 1, 2].map(i => t[i] + tr[i]);
    if (n.mesh !== undefined) {
      meshes[n.mesh].primitives.forEach(p => {
        if (matName && materials[p.material].name !== matName) return;
        const a = accessors[p.attributes.POSITION];
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], here[i] + a.min[i] * s[i]);
          max[i] = Math.max(max[i], here[i] + a.max[i] * s[i]);
        }
      });
    }
    (n.children || []).forEach(c => visit(c, here));
  };
  nodes.forEach((n, i) => { if (parts.includes(n.name)) visit(i, [0, 0, 0]); });
  return { min, max, size: [0, 1, 2].map(i => max[i] - min[i]) };
}

// bldKit()'s material names (js/materials.js), which 'bld:' materials must name
const kitSrc = fs.readFileSync(path.join(ROOT, 'js', 'materials.js'), 'utf8');
const kitBody = kitSrc.slice(kitSrc.indexOf('function bldKit()'), kitSrc.indexOf('bldKitMats = K;'));
const KIT = new Set([...kitBody.matchAll(/\b([a-zA-Z]+): std\(/g)].map(m => m[1]));
const finSrc = kitSrc.slice(kitSrc.indexOf('const FINISHES = {'));
const FINISHES = new Set([...finSrc.slice(0, finSrc.indexOf('\n};')).matchAll(/^\s+([a-zA-Z]+):\s*\{/gm)].map(m => m[1]));

// Walls: W x D x H in model units (js/scene.js and INTERIOR_SPECS in js/interiors.js), 1.5 m a unit
const U = 2.4 / 1.6;
const BUILDINGS = [
  { key: 'post_office', file: 'post-office.glb', wall: 'fin:plaster', W: 4.2, D: 3.2, H: 2.6 },
  { key: 'cafe', file: 'cafe.glb', wall: 'fin:plaster', W: 3.8, D: 2.8, H: 2.4 },
  { key: 'cyber', file: 'netnode.glb', wall: 'fin:cladding', W: 4.2, D: 3.0, H: 2.5 }
];

test('kit and finish names were read from js/materials.js', () => {
  assert.ok(KIT.has('litGlass') && KIT.has('darkMetal') && KIT.size >= 10, [...KIT].join(','));
  assert.ok(FINISHES.has('plaster') && FINISHES.has('cladding') && FINISHES.has('metalroof'), [...FINISHES].join(','));
});

test('every building model the loader names exists, with its Blender script', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'buildingmodels.js'), 'utf8');
  const listed = [...src.slice(src.indexOf('BUILDING_MODEL_FILES'), src.indexOf('};', src.indexOf('BUILDING_MODEL_FILES'))).matchAll(/(\w+): '([\w-]+\.glb)'/g)];
  assert.ok(listed.length >= BUILDINGS.length);
  listed.forEach(([, key, file]) => {
    assert.ok(fs.existsSync(path.join(DIR, file)), file);
    assert.ok(BUILDINGS.some(b => b.key === key && b.file === file), `${key} is checked here`);
  });
  ['kb.py', 'post_office.py', 'cafe.py', 'netnode.py'].forEach(f => assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'blender', 'buildings', f)), f));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(html.indexOf('js/interiors.js') < html.indexOf('js/buildingmodels.js'), 'loaded after interiors.js');
});

test('building models are recorded as original CC0 work', () => {
  const lic = fs.readFileSync(path.join(ROOT, 'assets', 'LICENSES.md'), 'utf8');
  BUILDINGS.forEach(b => assert.ok(lic.includes('models/buildings/' + b.file), b.file));
});

BUILDINGS.forEach(b => {
  test(`${b.file}: valid glTF, small, named parts, known materials, real size`, () => {
    const { json: g, size } = readGlb(path.join(DIR, b.file));
    assert.ok(size < 400 * 1024, `${(size / 1024).toFixed(0)} KB`);
    const names = new Set(g.nodes.map(n => n.name));
    ['body', 'front', 'roof'].forEach(p => assert.ok(names.has(p), `part ${p}`));
    let tris = 0;
    g.meshes.forEach(m => m.primitives.forEach(p => { tris += g.accessors[p.indices].count / 3; }));
    assert.ok(tris > 300 && tris < 20000, `${tris} triangles`);
    assert.ok(!g.images || g.images.length === 0, 'no embedded textures (the game draws its own finishes)');
    g.materials.forEach(m => {
      if (m.name.startsWith('bld:')) assert.ok(KIT.has(m.name.slice(4)), `kit material ${m.name}`);
      if (m.name.startsWith('fin:')) assert.ok(FINISHES.has(m.name.slice(4)), `finish ${m.name}`);
    });
    // The walls: footprint and eaves height of the drawn building, in metres
    const w = partBounds(g, ['body', 'front'], b.wall);
    const near = (a, e, what) => assert.ok(Math.abs(a - e) < 0.02, `${what}: ${a.toFixed(3)} m, expected ${e.toFixed(3)} m`);
    near(w.size[0], b.W * U, 'wall length east-west');
    near(w.size[2], b.D * U, 'wall depth north-south');
    near(w.max[1], b.H * U, 'wall height');
    near(w.min[1], 0, 'walls stand on the ground');
    near((w.min[0] + w.max[0]) / 2, 0, 'centred east-west');
    near((w.min[2] + w.max[2]) / 2, 0, 'centred north-south');
    // The front part is the front wall (+z): its wall faces the street
    const f = partBounds(g, ['front'], b.wall);
    near(f.max[2], b.D * U / 2, 'front wall on the front face');
  });
});

test('door openings match the interior specs (he walks in through a real gap)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interiors.js'), 'utf8');
  const spec = key => {
    const m = src.match(new RegExp(`\\b${key}: \\{\\s*\\n[^\\n]*door: \\{ x: ([-\\d.]+), w: ([\\d.]+), h: ([\\d.]+) \\}`));
    return m && { x: +m[1], w: +m[2], h: +m[3] };
  };
  BUILDINGS.forEach(b => {
    const d = spec(b.key);
    assert.ok(d, `door spec for ${b.key}`);
    const script = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', { post_office: 'post_office.py', cafe: 'cafe.py', cyber: 'netnode.py' }[b.key]), 'utf8');
    // The front wall's opening list holds a gap at the door spot, at least the door's width and height
    const wallCall = script.slice(script.indexOf("kb.wall('front'"), script.indexOf('\n', script.indexOf("kb.wall('front'") + 200));
    const doorDef = script.match(/DOOR = \{'x': ([-\d.]+), 'w': ([\d.]+), 'y0': 0\.0, 'y1': ([\d.]+)\}/);
    const gaps = [...wallCall.matchAll(/\{'x': ([-\d.]+), 'w': ([\d.]+), 'y0': ([\d.]+), 'y1': ([\d.]+)\}/g)].map(m => ({ x: +m[1], w: +m[2], y0: +m[3], y1: +m[4] }));
    if (doorDef && wallCall.includes('DOOR')) gaps.push({ x: +doorDef[1], w: +doorDef[2], y0: 0, y1: +doorDef[3] });
    const g = gaps.find(o => o.y0 === 0 && Math.abs(o.x - d.x) < 1e-6);
    assert.ok(g, `${b.key}: a gap from the floor at x ${d.x}`);
    assert.ok(g.w >= d.w - 1e-6 && g.y1 >= d.h - 1e-6, `${b.key}: gap ${g.w} x ${g.y1}, door ${d.w} x ${d.h}`);
  });
});
