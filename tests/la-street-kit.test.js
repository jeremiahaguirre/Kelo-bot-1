// What stands along LA's streets and before its bank, the planters' plants and the arcade's games (BUG-732): sizes measured in the models
const { it, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
function glb(file) { const b = fs.readFileSync(path.join(root, file)), n = b.readUInt32LE(12); return JSON.parse(b.subarray(20, 20 + n).toString()); }
function sizes(j) {
  const out = {};
  const add = (name, mesh) => { const B = out[name] = out[name] || { lo: [9, 9, 9], hi: [-9, -9, -9] }; for (const q of j.meshes[mesh].primitives) { const a = j.accessors[q.attributes.POSITION]; for (let i = 0; i < 3; i++) { B.lo[i] = Math.min(B.lo[i], a.min[i]); B.hi[i] = Math.max(B.hi[i], a.max[i]); } } };
  for (const p of j.nodes) if (p.children) p.children.forEach(c => add(p.name, j.nodes[c].mesh)); else if (p.mesh !== undefined) add(p.name, p.mesh);
  return out;
}
const near = (a, b, e, what) => assert.ok(Math.abs(a - b) <= e, `${what}: ${a} is not ${b}`);
describe('the street kit', () => {
  const K = sizes(glb('assets/models/la-kit/street.glb'));
  it('is of real size and stands on the ground', () => {
    near(K.atm.hi[1], 2.02, 0.02, 'cash machine high'); near(K.atm.hi[0] - K.atm.lo[0], 0.74, 0.03, 'cash machine wide');
    near(K.bench.hi[0] - K.bench.lo[0], 1.83, 0.02, 'bench long'); near(K.bench.hi[1], 0.84, 0.04, 'bench back');
    near(K.bin.hi[1], 1.02, 0.01, 'bin'); near(K.hoop.hi[1], 0.91, 0.02, 'bicycle stand'); near(K.column.hi[1], 6, 0.01, 'column'); near(K.postshaft.hi[0] * 2, 0.0603, 0.001, 'post, 60.3 mm');
    near(K.claw.hi[1], 2, 0.01, 'crane machine'); near(K.hockey.hi[0] - K.hockey.lo[0], 2.44, 0.01, 'air hockey');
    for (const k of ['atm', 'postbase', 'bench', 'bin', 'hoop', 'lamp', 'column', 'claw', 'hockey', 'skee']) near(K[k].lo[1], 0, 0.003, k + "'s foot");
  });
  it('the cash machine: his hand goes to its keys, he stands clear of its shelf, its back clear of the steps', () => {
    const d = read('js/ladowntown.js'), U = 1.6;
    assert.match(d, /kit\.piece\(\['atm', 'atmscreen'\], ax - 0\.44, LA_CURB, atmZ, wEnd\)/); assert.match(d, /atm: \{ x: ax - 0\.31, y: LA_CURB \+ 0\.925 \* LA_U/);
    const keys = 0.965 - (0.20 - (0.045 + 1.5 * 0.032)) * 0.45; near(keys, 0.925, 0.012, 'the middle of the keys');
    assert.ok(0.75 - (0.44 - 0.31) - K.atm.hi[2] * U > 0.45, 'he stands before it'); assert.ok(-0.44 - K.atm.lo[2] * U < -4.4 * -1 - 3.45, 'its back before the lowest step');
  });
  it('no wall of black boxes is left: lamps, bulbs, boards and tees are models', () => {
    const c = read('js/lacoast.js'), i = c.indexOf('function laBeachSurf('), surf = c.slice(i, c.indexOf('\nfunction', i + 20));
    assert.doesNotMatch(surf, /CapsuleGeometry|laClothesRun/); assert.match(surf, /laGarmentStock\(f, out\)/); assert.doesNotMatch(c, /ConeGeometry\(2\.2, 0\.8/);
    const l = c.slice(c.indexOf('function laStringLights'), c.indexOf('// --- The pier -')); assert.match(l, /'postbase'/); assert.match(l, /piece\('bulb'/);
  });
});
describe('the planters', () => {
  const K = sizes(glb('assets/models/la-kit/garden.glb'));
  it('hold agave, lavender, dusty miller and a green one, waited for before the town is built', () => {
    for (const [k, h] of [['agave', 0.38], ['lavender', 0.57], ['miller', 0.29], ['green', 0.38]]) near(K[k].hi[1], h, 0.03, k);
    assert.match(read('js/laland.js'), /laScrubLoad\(LA_GARDEN_KIT\), /); assert.ok(fs.existsSync(path.join(root, 'assets/textures/blender/la_garden_leaves.webp')));
  });
});
it('the arcade: the way in and the three aisles he walks are clear of the bigger games', () => {
  const c = read('js/lacoast.js'), K = sizes(glb('assets/models/la-kit/street.glb')), U = 1.6, D = 32, boxes = [];
  const at = (k, x, z, turn = 1) => boxes.push([k, x + Math.min(K[k].lo[0] * U * turn, K[k].hi[0] * U * turn), x + Math.max(K[k].lo[0] * U * turn, K[k].hi[0] * U * turn), z + Math.min(K[k].lo[2] * U * turn, K[k].hi[2] * U * turn), z + Math.max(K[k].lo[2] * U * turn, K[k].hi[2] * U * turn)]);
  const claws = JSON.parse(c.match(/(\[-31[^\]]*\])\.forEach\(x => S\.piece\(\['claw'/)[1]); claws.forEach(x => at('claw', x, -1.55, -1)); [-7.2, 7.2].forEach(x => [-9.3, -16.7].forEach(z => at('hockey', x, z)));
  assert.match(c, /\[-7\.2, 7\.2\]\.forEach\(x => \[-9\.3, -16\.7\]/); for (let i = 0; i < 8; i++) [-1, 1].forEach(s => at('skee', s * (12.5 + i * 0.82 * U), -D + 2.7));
  for (const [k, x0, x1, z0, z1] of boxes) { assert.ok(x0 > 0.9 || x1 < -0.9, k + ' in the way in'); for (const z of [-5, -12.5, -20]) assert.ok(z1 < z - 0.8 || z0 > z + 0.8, `${k} in the aisle at ${z}: ${z0} to ${z1}`); assert.ok(z0 > -D && z1 < 0, k + ' in the hall'); }
});
it('walls of render, stone and brick weather without patches; boards keep theirs', () => {
  const l = read('js/look.js'); assert.match(l, /soft = !LOOK_WEATHER_BOARDS\.has\(key\)/); assert.doesNotMatch(l.match(/LOOK_WEATHER_BOARDS = new Set\(\[([^\]]*)/)[1], /plaster|brick|stone|concrete/);
});
