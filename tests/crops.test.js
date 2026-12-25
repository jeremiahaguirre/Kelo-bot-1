'use strict';
// How the crops stand (js/crops.js): the cut exactly at the knife and kept over a reload, a height that grows on without a
// jump, a cover that closes, a model and a picture for every look, and only what the camera sees planted.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), ROOT = path.join(__dirname, '..');
const J = async code => JSON.parse(await run(`(async () => JSON.stringify(await (async () => { ${code} })()))()`));
const FIELD = `const f = { id: 't', x0: 0, x1: 100, z0: 0, z1: 40, crop: 'wheat', soil: 'seeded', g: 1, p: 0, op: null };`;

it('every look a crop goes through has its height, its picture and its patch', async () => {
  const r = await J(`return Object.keys(CROP_STANDS).map(c => ({ c, looks: FARM_CROPS[c].stages.map(s => s[2]).filter(l => l !== 'bare').map(l => ({ l, tall: CROP_STANDS[c].tall[l], tile: cropOf(CROP_STANDS[c].tile, l) })), light: CROP_LIGHT }))`);
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/nature/crops.glb')), names = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString()).nodes.map(n => n.name);
  assert.equal(r.length, 8);
  for (const { c, looks, light } of r) for (const { l, tall, tile } of looks) {
    assert.ok(tall > 0, `${c} ${l} has a height`); assert.ok(light[tile] > 0, `${tile} has its light`);
    assert.ok(fs.existsSync(path.join(ROOT, `assets/textures/farm/crop_${tile}.webp`)), `the picture ${tile}`);
    assert.ok(names.some(n => n.startsWith(`crop_${c}_${l}_`)), `the patch ${c} ${l}`);
  }
  for (const n of ['crop_any_stubble_plant', 'cropx_any_stubble_leaf', 'crop_corn_stubble_plant']) assert.ok(names.includes(n), n);
});

it('a crop grows on without a jump from sowing to ripe, and wheat stands about 0.9 m', async () => {
  const r = await J(`return Object.fromEntries(Object.keys(CROP_STANDS).map(c => { let most = 0, was = cropHeight(c, 0); for (let g = 0; g <= 1.0001; g += 0.002) { const h = cropHeight(c, g); if (was > 0) most = Math.max(most, Math.abs(h - was)); was = h; } return [c, { most, ripe: cropHeight(c, 1.2) }]; }))`);
  for (const c in r) assert.ok(r[c].most < 0.06, `${c} jumps ${r[c].most.toFixed(3)} m`);
  assert.ok(Math.abs(r.wheat.ripe - 0.87) < 0.03 && Math.abs(r.corn.ripe - 2.5) < 0.01, JSON.stringify(r));
});

it('a full grain or hay crop leaves no earth to see, a young one and the plots do', async () => {
  const r = await J(`return { closed: ['wheat', 'canola', 'corn', 'hay'].map(c => cropCover(c, 1, 'ripe')), young: cropCover('wheat', 0.1, 'sprout'), rows: cropCover('bean', 1, 'ripe') }`);
  assert.deepEqual(r.closed, [1, 1, 1, 1]); assert.ok(r.young < 0.5 && r.rows < 0.97);
});

it('what stands of a strip: all, none, up to the knife from either side, as a save from before kept it, and the same after a reload', async () => {
  const r = await J(`${FIELD} const out = {}; out.none = cropStanding(f, 0); f.op = { key: 'harvest', n: 4, done: [1], cur: 1, prog: 0.25, dir: 1 }; out.done = cropStanding(f, 0); out.old = cropStanding(f, 1); f.op.dir = -1; out.oldBack = cropStanding(f, 1);
    f.op.cut = { 1: [30, 100], 2: [70, 70] }; out.cut = cropStanding(f, 1); out.through = cropStanding(f, 2); const g = JSON.parse(JSON.stringify(f)); out.again = cropStanding(g, 1); f.op = { key: 'spray', n: 2, done: [1] }; out.spray = cropStanding(f, 0); return out;`);
  assert.deepEqual(r, { none: [0, 100], done: null, old: [25, 100], oldBack: [0, 75], cut: [30, 100], through: null, again: [30, 100], spray: [0, 100] });
});

const COVER = `const was = getAnalyticalGroundHeight; getAnalyticalGroundHeight = (x, z) => x * 0.02 + z * 0.01;
    const n = 2, nx = 11, nz = 5, per = nx * nz, h = 10, base = [], up = []; for (let s = 0; s < n; s++) for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = i * 10, z = 20 - (s + 1) * h + k * h / (nz - 1); base.push(x, x * 0.02 + z * 0.01 + 0.05, z); up.push(1, 0); }
    const A = (a, r) => ({ array: Float32Array.from(a), addUpdateRange(q, b) { r.push([q, b]); } }), ranges = [], attributes = { position: A(base, ranges), cropUp: A(up, []) };
    const mesh = { userData: { strips: { n, perStrip: per, z1: 20, h, base: Float32Array.from(base), up: Float32Array.from(up), was: ['', ''] } }, geometry: { attributes } }, P = attributes.position.array, U = attributes.cropUp.array;
    const V = s => Array.from({ length: per }, (_, i) => ({ x: P[(s * per + i) * 3], y: P[(s * per + i) * 3 + 1], z: P[(s * per + i) * 3 + 2], up: U[(s * per + i) * 2] }));`;

it('the cover stands back from the knife by the edge\'s depth, low there, on the ground, and no other strip is touched', async () => {
  const r = await J(`${COVER} try { const all = [0, 100]; cropStripStands(mesh, 1, 33.33, 100, [all, all]); const v = V(1), o = V(0);
    return { lo: Math.min(...v.map(q => q.x)), hi: Math.max(...v.map(q => q.x)), low: v.filter(q => q.x < 35).map(q => q.up), other: Math.min(...o.map(q => q.x)), ranges, off: Math.max(...v.map(q => Math.abs(q.y - q.x * 0.02 - q.z * 0.01 - 0.05))), back: CROP_EDGE.back, per }; } finally { getAnalyticalGroundHeight = was; }`);
  assert.ok(Math.abs(r.lo - 33.33 - r.back) < 0.01 && Math.abs(r.hi - 100 + r.back) < 0.01 && r.other === 0, JSON.stringify(r)); assert.ok(r.low.length && r.low.every(u => u < 0.01), 'it begins at the ground');
  assert.deepEqual(r.ranges, [[r.per * 3, r.per * 3]]); assert.ok(r.off < 0.01, 'and it lies on the ground there');
});

it('beside a cut strip the cover stands back, beside a standing one it goes on without a groove, and the edge opens without a jump', async () => {
  const r = await J(`${COVER} try { const all = [0, 100], at = (s, x) => V(s).filter(q => Math.abs(q.x - x) < 0.01), z1 = q => Math.max(...q.map(p => p.z)), open = {};
    for (const [k, side] of [['whole', all], ['none', null], ['half', [50, 100]]]) { cropStripStands(mesh, 1, 0, 100, [all, side]); open[k] = [z1(at(1, 30)), z1(at(1, 80)), Math.min(...at(1, 30).map(q => q.up)), Math.min(...at(1, 80).map(q => q.up))]; }
    let jump = 0, last = null; for (let x = 0; x <= 100; x += 0.05) { cropStripStands(mesh, 1, 0, 100, [all, [x, 100]]); const z = V(1).map(q => q.z); if (last) z.forEach((q, i) => { jump = Math.max(jump, Math.abs(q - last[i])); }); last = z; }
    return { ...open, jump }; } finally { getAnalyticalGroundHeight = was; }`);
  assert.deepEqual(r.whole.map(q => +q.toFixed(2)), [10, 10, 1, 1]); assert.deepEqual(r.none.map(q => +q.toFixed(2)), [9.05, 9.05, 0, 0]); assert.deepEqual(r.half.map(q => +q.toFixed(2)), [9.05, 10, 0, 1]);
  assert.ok(r.jump < 0.1, `it moves ${r.jump} units at once for 5 cm of the knife's way`);
});

it('of a strip that is all cut nothing is left standing on end at the border', async () => {
  const r = await J(`${COVER} try { cropStripStands(mesh, 1, 0, 0, [[0, 100], null]); const v = V(1); return { x: v.every(q => q.x === 0), up: Math.max(...v.map(q => q.up)), off: Math.max(...v.map(q => Math.abs(q.y - q.z * 0.01))) }; } finally { getAnalyticalGroundHeight = was; }`);
  assert.ok(r.x && r.up === 0 && r.off < 0.001, JSON.stringify(r));
});

it('the knife takes a plant whole: a leaf and an ear stand where their stem does', async () => {
  const r = await J(`const P = [0, 0, 0, 0.02, 0, 0, 0.1, 1, 0,  0.1, 1, 0.01, 0.1, 1.1, 0.02, 0.12, 1.1, 0,  0.5, 0, 0, 0.52, 0, 0, 0.5, 1, 0,  0.5, 0.5, 0, 0.3, 0.6, 0, 0.3, 0.62, 0]; return Array.from(cropRoots(Float32Array.from(P), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])).filter((_, i) => i % 2 === 0).map(q => +q.toFixed(2))`);
  assert.deepEqual(r, [0, 0, 0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]);
});

it('every crop that closes has its edge in the model, the plots and young crops none', () => {
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/nature/crops.glb')), names = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12)).toString()).nodes.map(n => n.name);
  for (const n of ['crope_wheat_any_', 'crope_canola_any_', 'crope_canola_flower_', 'crope_corn_any_', 'crope_hay_any_', 'crope_any_verge_leaf']) assert.ok(names.some(q => q.startsWith(n)), n);
});

it('weeds stand only in a crop, and come up with it: none on ploughed ground, stubble, grass or worked earth', async () => {
  const r = await J(`const was = farmFieldMeshes.t, out = {}; try { for (const [k, soil, crop, g] of [['ploughed', 'ploughed', null, 0], ['stubble', 'stubble', null, 0], ['sod', 'sod', null, 0], ['harrowed', 'harrowed', null, 0], ['sown', 'seeded', 'wheat', 0], ['young', 'seeded', 'wheat', 0.1], ['grown', 'seeded', 'wheat', 0.6]]) {
      let size = 0; const im = { setMatrixAt(i, m) { size = Math.max(size, 1); }, instanceMatrix: {} }; farmFieldMeshes.t = { weeds: im, spots: Array.from({ length: 200 }, (_, i) => [i / 2, 20, (i * 0.377) % 1, 0]) };
      farmFillWeeds({ id: 't', x0: 0, x1: 100, z0: 0, z1: 40, soil, crop, g, w: 0.6, op: null }); out[k] = im.count; } return out; } finally { farmFieldMeshes.t = was; }`);
  for (const k of ['ploughed', 'stubble', 'sod', 'harrowed', 'sown']) assert.equal(r[k], 0, k);
  assert.ok(r.young > 0 && r.young === r.grown, JSON.stringify(r));
});
