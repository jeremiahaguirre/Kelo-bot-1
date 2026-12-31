'use strict';
// The LA penthouse's shell (assets/models/la-penthouse/shell.glb, tools/blender/penthouse/shell.py) measured against sheet A-401.
// Metres in the model's own frame: x east, y up, z south, the origin the interior's north-west corner at the main floor.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const d = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse/shell.glb'));
const J = JSON.parse(d.subarray(20, 20 + d.readUInt32LE(12)).toString());
// (the great room's own model, tools/blender/penthouse/bake.py, has the door leaves)
const dg = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse/great.glb')), JG = JSON.parse(dg.subarray(20, 20 + dg.readUInt32LE(12)).toString()), NOTE = JSON.parse(JG.scenes[0].extras.kelo);
// a node's bounds, over all it is made of, or only one material
const SHELL = J, box = (name, mat) => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], J = /^door_/.test(name) ? JG : SHELL, n = J.nodes.find(q => q.name === name); assert.ok(n, `node ${name}`);
  n.children.map(i => J.nodes[i]).filter(q => q.mesh !== undefined).forEach(q => J.meshes[q.mesh].primitives.forEach(p => {
    if (mat && J.materials[p.material].name !== 'ph:' + mat) return;
    const a = J.accessors[p.attributes.POSITION], t = q.translation || [0, 0, 0]; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k] + t[k]); hi[k] = Math.max(hi[k], a.max[k] + t[k]); }
  }));
  return { lo, hi, size: hi.map((v, k) => v - lo[k]) };
};
const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a.toFixed(3)}, not ${b}`);

describe('the LA penthouse shell: the sizes on sheet A-401', () => {
  it('the pool is 12 x 4.2 m of water on a 1.6 m deep floor, all of it west of the tower, 4.8 m out', () => {
    const w = box('pool_water'); near(w.size[2], 12, 0.05, 'length'); near(w.size[0], 4.2, 0.05, 'width'); near(w.lo[1], -1.57, 0.02, 'its floor');
    assert.ok(w.hi[0] < -4.6, 'beyond the tower\'s west face (x -4.6)'); near(-4.6 - box('base', 'acrylic').lo[0], 4.8, 0.2, 'the cantilever');
  });
  it('into the pool: broad tiled steps with a bent steel rail at one end, a steel ladder at the other; steps in the spa; the fires are lava stones, their flames no solid shapes', () => {
    const t = box('base', 'pooltile'); near(t.lo[1], -1.6, 0.01, 'its floor'); near(t.hi[1], -0.05, 0.02, 'tiles up to the rim');
    const s = fs.readFileSync(path.join(__dirname, '../js/lapenthouserooms.js'), 'utf8'), steps = eval(/steps: (\[\[-5.*?\]\])/.exec(s)[1]);
    steps.slice(1).forEach((q, i) => assert.ok(steps[i][2] - q[2] <= 0.27, `a riser of ${steps[i][2] - q[2]}`)); near(steps[0][2], -0.25, 0.01, 'the first step under the rim'); near(steps.at(-1)[2], -1.58, 0.01, 'the last is the floor');
    assert.ok(box('base', 'lava').lo[1] > -0.2, 'stones in their trays'); for (const m of J.materials) assert.notEqual(m.name, 'ph:fire');
  });
  it('the salon is 7.2 m clear; the storeys 3.4 m each, the upper floor at +3.8', () => {
    near(box('roof', 'plaster').lo[1], 7.2, 0.01, 'ceiling'); near(box('upper').lo[1], 3.4, 0.01, 'lower ceiling'); near(box('upper').hi[1], 3.8, 0.01, 'upper floor');
  });
  it('the helipad takes the helicopter (15.9 m long, rotor 15.3 m), the net round it whole, nothing on the roof as high as the deck', () => {
    const p = box('pad', 'padwhite'); assert.ok(p.size[0] >= 15.9 && p.size[2] >= 15.9, `${p.size}`); near(p.hi[1], 11.6, 0.01, 'deck');
    assert.ok(box('pad', 'net').size[0] > p.size[0] + 2.4, 'the net'); assert.ok(box('roof').hi[1] < 11, 'the roof stays under it');
  });
  it('every opening has its door leaf: 2.4 m high, 1.5 m wide', () => {
    for (const n of ['door_w1', 'door_w2', 'door_w3', 'door_w4', 'door_s1', 'door_s2', 'door_k1', 'door_k2']) { const b = box(n, 'zinc'); near(b.size[1], 2.4, 0.01, n); near(Math.max(b.size[0], b.size[2]), 1.5, 0.01, n); near(b.lo[1], 0, 0.01, n); }
  });
  it('the terraces\' guards are at least 1.1 m high and the floor lies at 0', () => {
    near(box('base', 'oak').hi[1], 0, 1e-3, 'floor'); assert.ok(box('base', 'glass').hi[1] >= 1.1 - 1e-6);
  });
});

// On the tower (js/lapenthouserooms.js, js/ladowntown.js): Jeremiah, 2026-12-30: "The tower should be the same height but just remove floors below the penthouse"
describe('the LA penthouse on Tower B', () => {
  const js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), U = 1.6;
  const T = new Function('return ' + /const LA_TOWER_B = (\{.*\});/.exec(js('ladowntown.js'))[1])(), W = new Function('return ' + /const LA_PH_AT = (\{.*?\});/.exec(js('lapenthouserooms.js'))[1])();
  const at = (px, pz) => ({ x: W.x + px * U, z: W.z + pz * U });
  it('its roof\'s edge lies where the old one\'s did (64.988 units); whole storeys went, the floor lies on the tower', () => {
    const edge = +/const LA_PH_EDGE = ([\d.]+)/.exec(js('ladowntown.js'))[1], floor = T.roof - edge * U;
    near(box('roof', 'zinc').hi[1] > 8.64 ? edge : 0, 8.64, 0.001, 'the edge'); near((56 - T.h) / 6.0625, Math.round((56 - T.h) / 6.0625), 1e-6, 'storeys gone');
    const under = floor + box('base', 'concrete').hi[1] * U - 1.1 * U; assert.ok(floor > T.h && under < T.h, `floor ${floor}, tower ${T.h}`);
  });
  it('the lift stands where it always stood, in the opening the model leaves for it', () => {
    const c = /CX, CZ, SHW, SHD = ([\d., ]+)/.exec(fs.readFileSync(path.join(__dirname, '../tools/blender/penthouse/shell.py'), 'utf8'))[1].split(',').map(Number), p = at(c[0], c[1]);
    near(p.x, T.core.x, 0.01, 'x'); near(p.z, T.core.z, 0.01, 'z'); near(p.x, (T.was.x0 + T.was.x1) / 2, 0.01, 'as before, x'); near(p.z, (T.was.z0 + T.was.z1) / 2, 0.01, 'as before, z');
  });
  it('as drawn (Jeremiah: "West"): the pool on the west side, clear of Tower A by 7 m at least, the fire pit on the south', () => {
    const p = box('base', 'acrylic'), f = box('base', 'lava'); assert.ok(at(p.lo[0], 0).x - 163.072 > 7 * U, `the pool ends at x ${at(p.lo[0], 0).x}`); assert.ok(f.lo[2] > 22.1, 'the fire'); assert.ok(p.hi[0] < -4.6, 'west of the deck');
  });
});

// His ways through the great room and over the terraces (js/lapenthouserooms.js) against everything that stands there, from the models' own triangles
describe('the LA penthouse: he walks clear of the furniture', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/lapenthouserooms.js'), 'utf8');
  const O = new Function('return ' + /const LA_PH_OUT = (\{[\s\S]*?\n\});/.exec(src)[1])();
  const S = {}; for (const m of src.matchAll(/(out|hall|kitchen|living|sofaFront|glass): P\(([-\d.]+), ([-\d.]+)\)/g)) S[m[1]] = [+m[2], +m[3]];
  const pts = [];   // points on all that stands between his shins and his head, 6 cm apart at most
  for (const f of ['salon', 'great', 'terrace']) {
    const b = fs.readFileSync(path.join(__dirname, `../assets/models/la-penthouse/${f}.glb`)), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n;
    for (const q of G.nodes) {
      if (q.mesh === undefined || /^(library|hearth|door_)/.test(q.name) || /rug/.test(q.name)) continue;
      for (const p of G.meshes[q.mesh].primitives) {
        const A = G.accessors[p.attributes.POSITION], V = G.bufferViews[A.bufferView], I = G.accessors[p.indices], J = G.bufferViews[I.bufferView], t = q.translation || [0, 0, 0];
        const v = i => [0, 1, 2].map(k => b.readFloatLE(at + (V.byteOffset || 0) + (A.byteOffset || 0) + i * (V.byteStride || 12) + k * 4) + t[k]);
        const ix = i => (I.componentType === 5125 ? b.readUInt32LE(at + (J.byteOffset || 0) + (I.byteOffset || 0) + i * 4) : b.readUInt16LE(at + (J.byteOffset || 0) + (I.byteOffset || 0) + i * 2));
        for (let i = 0; i < I.count; i += 3) {
          const T = [v(ix(i)), v(ix(i + 1)), v(ix(i + 2))]; if (Math.min(...T.map(q => q[1])) > 1.75 || Math.max(...T.map(q => q[1])) < 0.12) continue;
          const l = Math.max(...[0, 1, 2].map(k => Math.hypot(...T[k].map((c, j) => c - T[(k + 1) % 3][j])))), m = Math.max(1, Math.ceil(l / 0.06));
          for (let a = 0; a <= m; a++) for (let c = 0; c <= m - a; c++) { const u = a / m, w = c / m, y = T[0][1] + (T[1][1] - T[0][1]) * u + (T[2][1] - T[0][1]) * w; if (y > 0.12 && y < 1.75) pts.push(T[0][0] + (T[1][0] - T[0][0]) * u + (T[2][0] - T[0][0]) * w, T[0][2] + (T[1][2] - T[0][2]) * u + (T[2][2] - T[0][2]) * w); }
        }
      }
    }
  }
  const clear = (a, b) => { let best = 9, dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; for (let i = 0; i < pts.length; i += 2) { const t = Math.max(0, Math.min(1, ((pts[i] - a[0]) * dx + (pts[i + 1] - a[1]) * dz) / L)), d = Math.hypot(a[0] + dx * t - pts[i], a[1] + dz * t - pts[i + 1]); if (d < best) best = d; } return best; };
    const ways = { 'along the deck to the spa': [O.pool[1], ...O.spa.way], 'lift to the hall': [S.out, S.hall], 'to the kitchen': [S.hall, S.kitchen], 'to the seats': [S.hall, S.living, S.sofaFront], 'to the glass': [S.sofaFront, S.living, S.glass], 'to the pool door': [S.glass, ...O.door], 'to the pool': [O.door[2], ...O.pool], 'to the lounger': [O.door[2], O.lounger.by], 'to the fire': [S.glass, ...O.fire.way] };
  it('(a line through a sofa is seen to run into it)', () => assert.ok(clear([5, 6], [5, 9]) < 0.05));
  for (const [name, w] of Object.entries(ways)) it(name + ': at least 0.3 m from the line he walks to anything', () => { assert.ok(pts.length > 1e4); for (let i = 1; i < w.length; i++) { const d = clear(w[i - 1], w[i]); assert.ok(d >= 0.3, `${JSON.stringify(w[i - 1])} to ${JSON.stringify(w[i])}: ${d.toFixed(2)} m`); } });
});

// What the ground sees of it (far.glb): made again whenever one of the models is, or the street shows an old penthouse
describe('the LA penthouse from the ground', () => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse/far.glb')), G = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), tris = G.meshes.reduce((s, m) => s + G.accessors[m.primitives[0].indices].count / 3, 0);
  it('was worked out from the models as they are now (else: node tools/blender/penthouse/far.mjs)', async () => { const { stamp } = await import('../tools/blender/penthouse/far.mjs'); assert.equal(G.asset.extras.of, stamp()); });
  it('is small, and keeps what shows: concrete, glass, frames, the pool', () => { assert.ok(tris < 24000 && tris > 5000, String(tris)); const what = G.materials.map(m => m.name); for (const k of ['concrete', 'glass', 'zinc', 'acrylic', 'plaster']) assert.ok(what.includes('ph:' + k), k); });
  it('its nodes carry the names the game looks for', () => { for (const n of G.nodes) assert.match(n.name, /^(\w+?)__ph_(\w+)$/); assert.ok(G.nodes.length > 10); });
});

// The great room's baked light (js/labaked.js): a second set of places in every lit surface, and pictures not too heavy
describe('the LA penthouse: the great room in its own light', () => {
  const D = path.join(__dirname, '../assets/models/la-penthouse'), looks = JSON.parse(/\/\*looks\*\/([\s\S]*?)\/\*end\*\//.exec(fs.readFileSync(path.join(__dirname, '../js/lapenthousebaked.js'), 'utf8'))[1]);
  it('every surface brings its place in the light picture, inside it', () => { for (const m of JG.meshes) for (const p of m.primitives) { const a = JG.accessors[p.attributes.TEXCOORD_1]; assert.ok(a, m.name); assert.equal(a.componentType, 5123, m.name); assert.ok(a.normalized); } });
  it('every surface has a look, and the scan it names is there', () => { for (const m of JG.materials) { const k = m.name.slice(3); assert.ok(looks[k] || /^(art\d|glass|lava)$/.test(k), k); } for (const [k, L] of Object.entries(looks)) if (L.scan) for (const x of 'cn') assert.ok(fs.existsSync(path.join(__dirname, `../assets/textures/scans/${L.scan}_${x}.webp`)), `${k}: ${L.scan}_${x}`); });
  it('its note tells how bright the pictures are and where the floors lie; all of it under 14 MB', () => { for (const k of ['day', 'night']) assert.ok(NOTE[k] > 0.1 && NOTE[k] < 20, k); assert.deepEqual([...new Set(NOTE.floors.map(f => f.y))].sort(), [0, 3.8]); let b = 0; for (const f of ['great.glb', 'great-day.webp', 'great-night.webp', 'great-round-day.webp', 'great-round-night.webp']) b += fs.statSync(path.join(D, f)).size; assert.ok(b < 14 * 1048576, String(b)); });
  it('the live sun is looked up only where it can fall (js/labaked.js laBakedSun, on three\'s own shader)', () => {
    const src = fs.readFileSync(path.join(__dirname, '../js/labaked.js'), 'utf8'), a = src.indexOf('function laBakedSun('), sun = new Function(src.slice(a, src.indexOf('\n    }\n', a) + 6) + '; return laBakedSun;')();
    const chunk = fs.readFileSync(path.join(__dirname, '../node_modules/three/src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js'), 'utf8'), out = sun(chunk), i = out.indexOf('if ( lbSun > 0.0');
    assert.ok(i > out.indexOf('NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), 'in the sun\'s own part'); assert.ok(out.indexOf('directionalShadowMap', i) > i, 'its shadow lies inside'); assert.equal((out.match(/{/g) || []).length, (out.match(/}/g) || []).length);
  });
  it('all of the penthouse is under 20 MB as the site sends it, and a packed model unpacks to itself', async () => {
    const { packModels } = await import('../scripts/build-lib.mjs'), os = require('node:os'), zlib = require('node:zlib'), t = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-'));
    try {
      let sum = 0; for (const f of fs.readdirSync(D)) if (f.endsWith('.glb')) fs.copyFileSync(path.join(D, f), path.join(t, f)); else sum += fs.statSync(path.join(D, f)).size;
      const js = fs.readFileSync(path.join(__dirname, '../js/lapenthouserooms.js'), 'utf8'), fn = n => { const a = js.indexOf('function ' + n + '('); return js.slice(a, js.indexOf('\n    }\n', a) + 6); }, unpack = new Function(fn('laPhBlocks') + fn('laPhUnpack') + '; return laPhUnpack;')();
      packModels(t); for (const f of fs.readdirSync(t)) { const z = fs.readFileSync(path.join(t, f)); sum += z.length; assert.deepEqual([z[0], z[1]], [0x1f, 0x8b]); assert.ok(Buffer.from(unpack(new Uint8Array(zlib.gunzipSync(z)).buffer)).equals(fs.readFileSync(path.join(D, f))), f); }
      const S = path.join(__dirname, '../assets/textures/scans'); for (const f of fs.readdirSync(S)) sum += fs.statSync(path.join(S, f)).size; assert.ok(sum < 20 * 1048576, (sum / 1048576).toFixed(1) + ' MB');
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  });
  it('LA waits for its models in seconds the game runs: a page that stood still for 20 s has not lost them (js/laland.js laPatience)', async () => {
    const src = fs.readFileSync(path.join(__dirname, '../js/laland.js'), 'utf8'), a = src.indexOf('async function laPatience('); let n = 0; const wait = new Function('setTimeout', src.slice(a, src.indexOf('\n', a)) + '; return laPatience;')((f, ms) => { n++; assert.ok(ms <= 250); f(); }); await wait(12); assert.equal(n, 48);
  });
});

// Its other rooms with baked light, and how they come (js/lapenthouserooms.js laPhComeNear)
describe('the LA penthouse: the rooms that come when he is near', () => {
  const D = path.join(__dirname, '../assets/models/la-penthouse'), js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), looks = JSON.parse(/\/\*looks\*\/([\s\S]*?)\/\*end\*\//.exec(js('lapenthousebaked.js'))[1]);
  const list = k => eval(new RegExp(k + ": (\\[[^\\]]*\\])").exec(/const LA_PH_KIT = .*/.exec(js('lapenthouserooms.js'))[0])[1]), rooms = [...js('lapenthousebaked.js').matchAll(/^  (\w+): \{ .*inside:/gm)].map(m => m[1]);
  it('with the town comes only what the ground sees; every other model is on the list of what comes later', () => { assert.deepEqual(list('files'), ['far']); assert.deepEqual([...list('files'), ...list('inner')].sort(), fs.readdirSync(D).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()); });
  for (const r of ['great', 'master', 'gallery', 'hall', 'kitchen', 'dressing', 'bath', 'lounge', 'media', 'guest', 'guesttwo', 'bar', 'family', 'spa', 'study', 'wine', 'drum']) it(r + ': its light pictures are there, every surface has its place in them and a look', () => {
    assert.ok(rooms.includes(r), 'named in LA_PH_ROOMS'); const b = fs.readFileSync(path.join(D, r + '.glb')), G = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()), note = JSON.parse(G.scenes[0].extras.kelo);
    for (const k of ['day', 'night', 'round-day', 'round-night']) assert.ok(fs.statSync(path.join(D, `${r}-${k}.webp`)).size > 4000, k); for (const k of ['day', 'night']) assert.ok(note[k] > 0.05 && note[k] < 30, k + note[k]);
    for (const m of G.meshes) for (const p of m.primitives) assert.ok(p.attributes.TEXCOORD_1 !== undefined, m.name); for (const m of G.materials) { const k = m.name.slice(3); assert.ok(looks[k] || /^(art\d|glass|lava|screen|screentwo|water|crystal)$/.test(k), k); }
  });
  it('a scan\'s copies are not kept in userData: three writes that out as text for every copy of a texture, pictures and all (15 s for the penthouse)', () => { assert.ok(!/userData\.all/.test(js('labaked.js'))); assert.match(js('labaked.js'), /lbCopies\.push/); });
  it('the lift waits until its rooms stand, on a visit and when he looks at it before he buys it', () => { const s = js('ladowntown.js'); for (const f of ['async function laVisitPenthouse', 'async function laPenthouseViewing']) { const a = s.indexOf(f), b = s.indexOf('await laPenthouseUp(ph)', a), c = s.indexOf('await laPhStands(W)', a); assert.ok(a > 0 && c > a && c < b, f); } });
});
