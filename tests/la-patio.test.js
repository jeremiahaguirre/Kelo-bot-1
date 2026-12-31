// LA's parasols, bistro chairs and awnings (js/lapatio.js) from their Blender kit, and the painted walls behind them (BUG-732)
const { it, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
function kit() {   // the size of each part, in metres
  const b = fs.readFileSync(path.join(root, 'assets/models/la-kit/patio.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), out = {};
  for (const p of j.nodes.filter(q => q.children)) { const B = out[p.name] = { lo: [9, 9, 9], hi: [-9, -9, -9], mats: new Set() }; for (const c of p.children) for (const q of j.meshes[j.nodes[c].mesh].primitives) { const a = j.accessors[q.attributes.POSITION]; for (let i = 0; i < 3; i++) { B.lo[i] = Math.min(B.lo[i], a.min[i]); B.hi[i] = Math.max(B.hi[i], a.max[i]); } B.mats.add(j.materials[q.material].name); } }
  return out;
}
describe('the patio kit', () => {
  const K = kit();
  it('has real sizes: a 2.6 m parasol he walks under, a chair with its seat where he sits', () => {
    assert.ok(Math.abs(K.parasol.hi[0] - K.parasol.lo[0] - 2.41) < 0.05, 'eight corners on a circle of 2.6 m'); assert.ok(K.parasol.hi[1] > 2.6 && K.parasol.hi[1] < 2.85);
    const seat = read('js/lacoast.js').match(/cafe: \{[^}]*bench: ([\d.]+)/)[1] / 1.6; assert.ok(Math.abs(seat - 0.43) < 0.01, 'the seat the game sets him on: ' + seat);
    assert.ok(Math.abs(K.chair.lo[1]) < 0.002, 'its feet on the ground'); assert.ok(K.chair.hi[1] > 0.78 && K.chair.hi[1] < 0.86);
    const py = read('tools/blender/buildings/la_patio_kit.py'); assert.match(py, /RIM, TOP = 'parasol', 8, 1\.30, 2\.20/); assert.ok(2.2 - 0.14 > 1.92, 'the valance hangs over his head (1.86 m)');
  });
  it('is one cloth and one metal, and is waited for before the town is built', () => {
    assert.deepEqual([...K.awning.mats], ['patio:cloth']); assert.ok(K.valance && K.rafter);
    assert.match(read('js/laland.js'), /laPatioKitLoad\(\)/); assert.match(read('js/laloader.js'), /lapatio\.js/); assert.match(read('scripts/build-lib.mjs'), /js\/lapatio\.js/);
  });
  it('stands at the ice cream shop, the stalls, the surf shop and the cafe; no cone and no board is left there', () => {
    const c = read('js/lacoast.js'), d = read('js/ladowntown.js'); for (const k of ['surf', 'sand', 'stalls']) assert.ok(c.includes(`laPatioSet(g, '${k}'`), k); assert.match(c, /ice[^\n]*laPatioSet\(|laPatioSet\(g, 'ice/); assert.match(d, /laPatioSet\([^)]*'cafe'/);
    assert.doesNotMatch(d, /ConeGeometry\(1\.6, 0\.5/); assert.doesNotMatch(c, /ConeGeometry\((2\.0, 0\.65|1\.7, 0\.5)/);
  });
});
it('a painted wall gets the fine stucco at its real size, small things plain paint', () => {
  const m = read('js/lamap.js'); assert.match(m, /if \(key === 'plaster'\) laPaintWall/); assert.match(m, /if \(!building && key === 'plaster'\) \{ m\.userData\.finish = 'paint'/); assert.match(m, /t\.repeat\.set\(1, 6\)/);
  for (const k of ['diff', 'nor_gl']) assert.ok(fs.existsSync(path.join(root, `assets/textures/cc0/beige_wall_002_${k}_1k.webp`)));
});
