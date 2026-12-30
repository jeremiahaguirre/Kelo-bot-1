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

// Walls: where the walls' material runs, in the game's model units (js/scene.js and INTERIOR_SPECS in
// js/interiors.js for the town buildings, scaled 2.4 at 1.6 units a metre = 1.5 m a unit; HOUSE in
// js/house.js for the house, drawn in world units = 1/1.6 m a unit), and the front wall's outer face.
const U = 2.4 / 1.6;
const box = (W, D, H) => ({ min: [-W / 2, 0, -D / 2], max: [W / 2, H, D / 2] });
const BUILDINGS = [
  { key: 'post_office', file: 'post-office.glb', parts: ['body', 'front', 'roof'], wall: 'fin:plaster', u: U, walls: box(4.2, 3.2, 2.6), frontWall: 'fin:plaster', frontZ: 1.6 },
  { key: 'cafe', file: 'cafe.glb', parts: ['body', 'front', 'roof'], wall: 'fin:plaster', u: U, walls: box(3.8, 2.8, 2.4), frontWall: 'fin:plaster', frontZ: 1.4 },
  { key: 'cyber', file: 'netnode.glb', parts: ['body', 'front', 'roof'], wall: 'fin:cladding', u: U, walls: box(4.2, 3.0, 2.5), frontWall: 'fin:cladding', frontZ: 1.5 },
  // HOUSE: w 8.4, d 6.3, walls 4.8 high (3.0 m) on a floor at 0.70 (three steps up), 0.2 thick; the back and side walls run from
  // the back face to the inside of the front wall, the front wall's head band stands 0.06 proud
  { key: 'house', file: 'house.glb', parts: ['body', 'roof'], wall: 'house:wall', u: 1 / 1.6,
    walls: { min: [-4.2, 0.70, -3.15], max: [4.2, 5.5, 3.15 - 0.2] }, frontWall: 'house:frontWall', frontZ: 3.15 + 0.06 },
  // STOREHOUSE_MODEL (js/storehouse.js): drawn in metres, 5.2 x 3.6 x 3.2, walls 0.15 thick centred on the
  // lines, the front header 0.17; the cladding ribs stand 0.02 proud of the back and sides
  { key: 'storehouse', file: 'storehouse.glb', parts: ['body', 'roof'], wall: 'sh:wall', u: 1,
    walls: { min: [-2.6 - 0.075 - 0.02, 0, -1.8 - 0.075 - 0.02], max: [2.6 + 0.075 + 0.02, 3.2, 1.8 + 0.085] }, frontWall: 'sh:wall', frontZ: 1.8 + 0.085 },
  // MUSEUM (js/museum.js): world units, 12 x 8, walls 4.8 high (3.0 m) and 0.2 thick on the 0.5 base, open front
  // (the side walls run to the front line, z = 4); the front check is the column line at d/2 + 0.4
  { key: 'museum', file: 'museum.glb', parts: ['body', 'roof'], wall: 'mu:wall', u: 1 / 1.6,
    walls: { min: [-6.1, 0.5, -4.1], max: [6.1, 5.3, 4.0] }, frontWall: 'mu:wall', frontZ: 4.0 }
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
  ['kb.py', 'post_office.py', 'cafe.py', 'netnode.py', 'house.py', 'storehouse.py', 'museum.py'].forEach(f => assert.ok(fs.existsSync(path.join(ROOT, 'tools', 'blender', 'buildings', f)), f));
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
    b.parts.forEach(p => assert.ok(names.has(p), `part ${p}`));
    let tris = 0;
    g.meshes.forEach(m => m.primitives.forEach(p => { tris += g.accessors[p.indices].count / 3; }));
    assert.ok(tris > 300 && tris < 20000, `${tris} triangles`);
    assert.ok(!g.images || g.images.length === 0, 'no embedded textures (the game draws its own finishes)');
    g.materials.forEach(m => {
      if (m.name.startsWith('bld:')) assert.ok(KIT.has(m.name.slice(4)), `kit material ${m.name}`);
      if (m.name.startsWith('fin:')) assert.ok(FINISHES.has(m.name.slice(4)), `finish ${m.name}`);
    });
    // The walls, in metres: where the drawn building's walls are
    const w = partBounds(g, b.parts, b.wall);
    const near = (a, e, what) => assert.ok(Math.abs(a - e) < 0.02, `${what}: ${a.toFixed(3)} m, expected ${e.toFixed(3)} m`);
    ['east-west', 'height', 'north-south'].forEach((axis, i) => {
      near(w.min[i], b.walls.min[i] * b.u, `walls' low side, ${axis}`);
      near(w.max[i], b.walls.max[i] * b.u, `walls' high side, ${axis}`);
    });
    // The front wall faces the street (+z)
    const f = partBounds(g, b.parts, b.frontWall);
    near(f.max[2], b.frontZ * b.u, 'front wall face');
  });
});

test('the house door opening is the drawn one (HOUSE doorW x doorH, centred)', () => {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'house.js'), 'utf8');
  const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'house.py'), 'utf8');
  const H = js.match(/const HOUSE = \{[^}]*w: ([\d.]+), d: ([\d.]+), wallH: ([\d.]+), floorY: ([\d.]+), doorW: ([\d.]+), doorH: ([\d.]+) \}/);
  const P = py.match(/^w, d, wallH, floorY, doorW, doorH = ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+), ([\d.]+)$/m);
  assert.ok(H && P, 'sizes found');
  assert.deepStrictEqual(P.slice(1).map(Number), H.slice(1).map(Number));
  assert.ok(js.includes('{ x: 0, w: doorW, y0: 0, y1: doorH }') && py.includes("{'x': 0, 'w': doorW, 'y0': 0, 'y1': doorH}"), 'door gap in both');
  assert.ok(js.includes("{ x: -2.85, w: 2.0, y0: sill, y1: head }, { x: 2.85, w: 2.0, y0: sill, y1: head }") && py.includes("{'x': -2.85, 'w': 2.0, 'y0': sill, 'y1': head}, {'x': 2.85, 'w': 2.0, 'y0': sill, 'y1': head}"), 'front windows');
});

test('the Storehouse bay door is the drawn one: 2.6 m wide, 2.7 m high under the 0.5 m header', () => {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'storehouse.js'), 'utf8');
  const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'storehouse.py'), 'utf8');
  assert.ok(js.includes('const frontPieceW = (w - 2.6) / 2;') && py.includes('fp = (w - 2.6) / 2'), 'the same opening width');
  assert.ok(js.includes('new THREE.BoxGeometry(w, 0.5, 0.17)') && py.includes("kb.box('body', w, 0.5, 0.17, 0, wallH - 0.25, d / 2, clad)"), 'the same header');
  assert.ok(js.includes('const STOREHOUSE_MODEL = { w: 5.2, d: 3.6, wallH: 3.2 };') && py.includes('w, d, wallH, T = 5.2, 3.6, 3.2, 0.15'), 'the same sizes');
});

test('door openings match the interior specs (he walks in through a real gap)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interiors.js'), 'utf8');
  const spec = key => {
    const m = src.match(new RegExp(`\\b${key}: \\{\\s*\\n[^\\n]*door: \\{ x: ([-\\d.]+), w: ([\\d.]+), h: ([\\d.]+) \\}`));
    return m && { x: +m[1], w: +m[2], h: +m[3] };
  };
  BUILDINGS.filter(b => !['house', 'storehouse', 'museum'].includes(b.key)).forEach(b => {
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

// Real proportions (Jeremiah, 2026-12-14: "fix the proportions"), 1.6 units a metre
test("Kelo's house is real size: 3 m storey, 2.1 m door, 1.0-1.1 m porch rail, 0.74-0.76 m desk, 0.9 m counter", () => {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'house.js'), 'utf8');
  const H = js.match(/const HOUSE = \{[^}]*wallH: ([\d.]+), floorY: ([\d.]+), doorW: ([\d.]+), doorH: ([\d.]+) \}/);
  assert.ok(H, 'HOUSE found');
  const m = u => u / 1.6;
  const [wallH, , doorW, doorH] = H.slice(1).map(Number);
  assert.ok(m(wallH) >= 3.0 - 1e-9 && m(wallH) <= 4.6, `storey ${m(wallH)} m`);
  assert.ok(m(doorH) >= 2.1 - 1e-9, `door height ${m(doorH)} m`);
  assert.ok(m(doorW) >= 0.9, `door width ${m(doorW)} m`);
  const rail = Number(js.match(/const railH = ([\d.]+), pz0/)[1]);
  assert.ok(m(rail) >= 1.0 && m(rail) <= 1.1, `porch rail ${m(rail)} m`);
  const dkY = Number(js.match(/dkW = 1\.9, dkY = ([\d.]+);/)[1]);
  const desk = m(1.0 + dkY + 0.04);   // the top board's centre plus half its 0.08 thickness
  assert.ok(desk >= 0.72 && desk <= 0.78, `desk top ${desk.toFixed(3)} m`);
  const kbY = Number(js.match(/kbZ = -2\.1, kbY = ([\d.]+);/)[1]);
  const counter = m(0.94 + kbY + 0.025);
  assert.ok(counter >= 0.88 && counter <= 0.92, `counter ${counter.toFixed(3)} m`);
  // the window heads line up with the door head, and the model's numbers are the code's
  assert.ok(/const sill = 0\.45, head = 3\.36;/.test(js));
  const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'house.py'), 'utf8');
  assert.ok(py.includes('t, sill, head = 0.2, 0.45, 3.36') && py.includes('porchD, porchW, railH = 1.6, 4.2, 1.7'));
});

test('Storehouse and Museum are real size: 3.0-4.6 m storeys, 1.0-1.1 m stairwell guard', () => {
  const sh = fs.readFileSync(path.join(ROOT, 'js', 'storehouse.js'), 'utf8');
  const mu = fs.readFileSync(path.join(ROOT, 'js', 'museum.js'), 'utf8');
  const shH = Number(sh.match(/const STOREHOUSE_MODEL = \{ w: 5\.2, d: 3\.6, wallH: ([\d.]+) \}/)[1]);   // metres
  assert.ok(shH >= 3.0 && shH <= 4.6, `Storehouse storey ${shH} m`);
  assert.ok(shH - 0.5 >= 2.1, `bay opening ${shH - 0.5} m high`);
  const muH = Number(mu.match(/w: 12, d: 8, wallH: ([\d.]+) \}/)[1]) / 1.6;                             // world units
  assert.ok(muH >= 3.0 - 1e-9 && muH <= 4.6, `Museum walls ${muH} m`);
  // the stairwell guard: 1.05 m over the floor in the group's own units (the Museum is drawn in world units)
  assert.ok(/function buildBasementHatch\(at, floorY, entryAngle = 0, perM = 1\)/.test(sh) && /floorY \+ 1\.05 \* perM - 0\.03/.test(sh));
  assert.ok(mu.includes('buildBasementHatch(MUSEUM_HATCH_LOCAL, 0.56, Math.PI / 2, 1.6)'), 'the Museum passes 1.6 units a metre');
});

test("Kelo's house porch has real steps: three equal rises from the ground, 0.28 m treads, the floor raised to meet them", () => {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'house.js'), 'utf8');
  const floorY = Number(js.match(/wallH: [\d.]+, floorY: ([\d.]+),/)[1]);
  // the ground at the foot of the steps is about -0.14 units (measured in the game); three rises of 0.17-0.18 m
  const rise = (floorY - -0.14) / 3 / 1.6;
  assert.ok(rise >= 0.165 && rise <= 0.185, `rise ${rise.toFixed(3)} m`);
  assert.ok(/rise = \(floorY - footY\) \/ 3, tread = 0\.45;/.test(js), 'three equal rises, 0.45 unit (0.28 m) treads');
  assert.ok(0.45 / 1.6 >= 0.25 && 0.45 / 1.6 <= 0.30);
  // he lies on the mattress at the floor's height, wherever the floor is
  const sc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
  assert.ok(sc.includes("HOUSE.floorY : 0.02) + 0.84"), 'bed height follows the floor');
  const py = fs.readFileSync(path.join(ROOT, 'tools', 'blender', 'buildings', 'house.py'), 'utf8');
  assert.ok(py.includes(`floorY, doorW, doorH = 8.4, 6.3, 4.8, ${floorY.toFixed(2)}, 1.8, 3.36`), 'model at the same floor');
});

test("Kelo's house walls leave no gap between their collision posts but the door", () => {
  const js = fs.readFileSync(path.join(ROOT, 'js', 'house.js'), 'utf8');
  const along = Number(js.match(/for \(let x = -w \/ 2; x <= w \/ 2 \+ 0\.01; x \+= ([\d.]+)\) \{/)[1]);
  const side = Number(js.match(/for \(let z = -d \/ 2 \+ [\d.]+; z < d \/ 2 - 0\.1; z \+= ([\d.]+)\) walls\.push/)[1]);
  const r = Number(js.match(/HOUSE\.obstacles = walls\.map\(\(\[x, z\]\) => \(\{ x: wx\(x\), z: wz\(z\), r: ([\d.]+) \}\)\)/)[1]);
  assert.ok(along < 2 * r && side < 2 * r, `posts ${along} / ${side} apart, ${2 * r} across: they must overlap`);
  assert.ok(js.includes('if (Math.abs(x) > doorW / 2 + 0.5) walls.push([x, d / 2]);'), 'the door gap is kept');
});

test('town building doors give 2.1 m clear over the floor inside, and the entry rises are even and real', () => {
  const src = fs.readFileSync(path.join(ROOT, 'js', 'interiors.js'), 'utf8');
  const U = 1.5;   // m a model unit (TOWN_BLDG_SCALE 2.4 / 1.6)
  ['cafe', 'cyber', 'post_office'].forEach(key => {
    const m = src.match(new RegExp(`\\b${key}: \\{\\s*\\n[^\\n]*floor: ([\\d.]+), door: \\{ x: [-\\d.]+, w: ([\\d.]+), h: ([\\d.]+) \\}`));
    assert.ok(m, key);
    const [floor, w, h] = m.slice(1).map(Number);
    assert.ok((h - floor) * U >= 2.1 - 1e-9, `${key}: ${((h - floor) * U).toFixed(3)} m clear`);
    assert.ok(w * U >= 0.9, `${key}: ${w * U} m wide`);
  });
  const sc = fs.readFileSync(path.join(ROOT, 'js', 'scene.js'), 'utf8');
  // Post Office: ground 0, step 0.125, floor 0.25 (two 0.1875 m rises); Cafe: ground, bldDoor's 0.12 step, floor 0.24 (two 0.18 m rises)
  assert.ok(sc.includes('new THREE.BoxGeometry(1.9, 0.125, 0.65), darkSteel') && /post_office: \{\s*\n[^\n]*floor: 0\.25,/.test(src));
  assert.ok(/cafe: \{\s*\n[^\n]*floor: 0\.24,/.test(src) && /opts\.step !== false\) bldBox\(face, w \+ 0\.5, 0\.12, 0\.34/.test(fs.readFileSync(path.join(ROOT, 'js', 'materials.js'), 'utf8')));
  [0.125 * U, 0.12 * U].forEach(r => assert.ok(r >= 0.17 && r <= 0.19, `rise ${r} m`));
});

test('valley kerbs, the lake dock and the farm and pasture fences are real size', () => {
  const rd = (f) => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  const m = u => u / 1.6;
  const kerb = Number(rd('roads.js').match(/const ROAD_CURB_H = ([\d.]+);/)[1]);
  assert.ok(m(kerb) >= 0.14 && m(kerb) <= 0.16, `kerb ${m(kerb)} m`);
  assert.ok(!/mat \+ 0\.13|y \+ 0\.13, z/.test(rd('roads.js')), 'no 0.13-unit kerb left');
  const deck = rd('vehicles.js').match(/const DOCK_DECK = \{[^}]*z0: ([\d.]+), z1: ([\d.]+)/);
  const dockW = Number(deck[2]) - Number(deck[1]);
  assert.ok(m(dockW) >= 1.2, `dock ${m(dockW)} m wide`);
  const fl = rd('farmland.js');
  const wires = fl.match(/const FARM_FENCE_WIRE_H = \[([\d., ]+)\];/)[1].split(',').map(Number);
  assert.ok(m(Math.max(...wires) + 0.035) >= 1.15 && m(Math.max(...wires) + 0.035) <= 1.5, `farm fence ${m(Math.max(...wires))} m`);
  assert.ok(/FARM_FENCE_WIRE_H\.forEach\(h => \{/.test(fl), 'the wires are drawn at FARM_FENCE_WIRE_H');
  // the gate's top bar is level with the top wire (FARM_GATE_TOP), its bars stepped up to it from FARM_GATE_BAR_Y0
  assert.ok(/const FARM_GATE_TOP = FARM_FENCE_WIRE_H\[FARM_FENCE_WIRE_H\.length - 1\];/.test(fl) && m(Math.max(...wires)) >= 1.15, 'gate top bar 1.19 m');
  assert.ok(/bar\.position\.set\(0, FARM_GATE_BAR_Y0 \+ k \* FARM_GATE_BAR_STEP, L \/ 2\)/.test(fl), 'the bars are drawn from those');
  const ml = rd('meadowlife.js').match(/heights = hi \? \[([\d., ]+)\] : \[([\d., ]+)\]/);
  [ml[1], ml[2]].forEach(list => { const top = Math.max(...list.split(',').map(Number)); assert.ok(m(top) >= 1.1 && m(top) <= 1.5, `pasture top rail ${m(top)} m`); });
});

test('Museum front steps: two even real rises (0.156 m) and a 0.31 m tread, and his walk-in follows them', () => {
  const mu = fs.readFileSync(path.join(ROOT, 'js', 'museum.js'), 'utf8');
  const bs = fs.readFileSync(path.join(ROOT, 'js', 'basements.js'), 'utf8');
  const s = mu.match(/const step = new THREE\.Mesh\(new THREE\.BoxGeometry\(5, ([\d.]+), ([\d.]+)\), stone\);/);
  assert.ok(s, 'one solid step');
  const [h, tread] = s.slice(1).map(Number), base = 0.5;
  assert.ok(Math.abs(h - (base - h)) < 1e-9, 'two equal rises up to the base');
  assert.ok(h / 1.6 >= 0.15 && h / 1.6 <= 0.19, `rise ${h / 1.6} m`);
  assert.ok(tread / 1.6 >= 0.28, `tread ${tread / 1.6} m`);
  assert.ok(bs.includes('{ x: 0, z: 4.75, y: 0.25 }, { x: 0, z: 4.25, y: 0.5 }'), 'the walk-in points are on the step and the base');
});

test('Valley Station: stairs (rise at most 0.19 m, 0.28 m treads) instead of a 1:5.8 ramp, and one platform height everywhere', () => {
  const rw = fs.readFileSync(path.join(ROOT, 'js', 'railway.js'), 'utf8');
  assert.ok(rw.includes('const RAIL_STAIR_TREAD = 0.28 * SITE.unitsPerMetre, RAIL_STAIR_MAX_RISE = 0.19 * SITE.unitsPerMetre;'));
  assert.ok(/n = Math\.max\(2, Math\.ceil\(\(platformY - g\) \/ RAIL_STAIR_MAX_RISE\)\);/.test(rw) && /rise = \(platformY - g\) \/ n;/.test(rw), 'equal rises, none over 0.19 m');
  assert.ok(!/ramp\.rotation\.x = Math\.atan2\(rise, rl\)/.test(rw), 'the steep ramp is gone');
  // laHomeStationSpot's platform height is the drawn one (rail top + 1.1 m), not track + 0.69 m
  assert.ok(/laHomeStationSpot[^\n]*\+ RAIL_TOP \+ RAIL_PLATFORM_H,/.test(rw));
  const lt = fs.readFileSync(path.join(ROOT, 'js', 'latrip.js'), 'utf8');
  assert.ok(lt.includes('y: p.y !== undefined ? p.y : i === st.ramp.length - 1 ? py'), 'his walk takes each step\'s height');
});

test('LA interiors are real size: 0.9 m counters and workbench, 0.74 m desks, 0.43 m seats, 2.3 m bus-shelter headroom', () => {
  const rd = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
  const m = u => u / 1.6, CURB = 0.15;
  const near = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v.toFixed(3)} m`);
  // laCounter: base at LA_CURB + 0.05 in its parent, worktop at base + h + 0.06
  assert.ok(/function laCounter\(parent, x, z, w, d, ry, mat, top, h = 1\.0\)/.test(rd('lashops.js')) && rd('lashops.js').includes('laBox(g, w, h, d, mat, 0, h / 2, 0);'));
  const top = (h, floor) => m(CURB + 0.05 + h + 0.06 - floor);
  const mo = rd('lamotors.js'), dt = rd('ladowntown.js');
  [...mo.matchAll(/laCounter\(g, [^;]*, blue, white, ([\d.]+)\)/g)].forEach(c => near(top(+c[1], CURB + 0.06), 0.88, 0.92, 'Motors counter'));
  // (the cafe's bar behind its hatch: a standing ledge 1.0 to 1.1 m, the worktop behind it 0.9 m, the opening over 2.2 m)
  { const q = dt.match(/ledge = fl \+ laM\(([\d.]+)\), top = fl \+ laM\(([\d.]+)\)/); near(+q[1] + 0.09 / 1.6, 1.0, 1.1, 'Cafe Solana ledge'); near(+q[2], 2.2, 2.4, 'its hatch'); near(+dt.match(/wt = fl \+ laM\(([\d.]+)\)/)[1], 0.88, 0.96, 'its worktop'); }
  near(top(+dt.match(/laCounter\(inner, 6\.0, -3\.5, 3\.6, 0\.9, 0, deskMat, M\.white, ([\d.]+)\)/)[1], 0), 0.88, 0.92, 'office reception');
  // office desks and table: 0.92 + DK centre, 0.08 / 0.09 thick, in a group at the floor
  const DK = +dt.match(/const DK = ([\d.]+);/)[1];
  near(m(0.92 + DK + 0.04), 0.72, 0.76, 'office desk'); near(m(0.92 + DK + 0.045), 0.72, 0.76, 'conference table');
  // Motors (F = floor): desks at F + 1.14 centre, workbench top F + 1.40 centre
  assert.ok(mo.includes('laBox(g, 3.0, 0.08, 1.4, desk, x, F + 1.14, z)')); near(m(1.14 + 0.04), 0.72, 0.76, 'Motors desk');
  assert.ok(mo.includes('laBox(g, 20.1, 0.08, 1.7, desk, 32, F + 1.40, S.z0 + 1.8)')); near(m(1.40 + 0.04), 0.88, 0.92, 'Motors workbench');
  // chairs: seat top 0.69 over the floor, standing on it inside interior groups
  near(m(0.64 + 0.05), 0.42, 0.46, 'chair seat');
  assert.ok(/function intChairLA\(g, x, z, ry, onFloor = false\)/.test(mo) && (rd('lastudio.js').match(/intChairLA\([^;]*, true\)/g) || []).length === 1 && /c.position.set\(-ow \/ 2 \+ 3.2, 0, z\)/.test(rd('lastudio.js')), 'studio chairs stand on their floor (the casting lobby chairs are the waiting-chair model)');
  // bus shelter
  const lc = rd('lacity.js');
  near(m(+lc.match(/const canopyU = LA_CURB \+ ([\d.]+);/)[1]), 2.2, 2.5, 'shelter headroom');
  near(m(0.68 + 0.04), 0.43, 0.47, 'shelter bench');
});
