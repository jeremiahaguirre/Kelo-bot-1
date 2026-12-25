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

it('the cover is cut at the knife to the centimetre: nothing of the strip lies beyond it, the others are not touched', async () => {
  const r = await J(`const was = getAnalyticalGroundHeight; getAnalyticalGroundHeight = (x, z) => x * 0.02 + z * 0.01; try {
    const base = [], n = 2, per = 12; for (let s = 0; s < n; s++) for (let i = 0; i < per; i++) { const x = i * 100 / (per - 1), z = s * 10; base.push(x, x * 0.02 + z * 0.01, z); }
    const mesh = { userData: { strips: { n, perStrip: per, base: Float32Array.from(base), was: ['0|100', '0|100'] } }, geometry: { attributes: { position: { array: Float32Array.from(base), addUpdateRange(a, b) { this.range = [a, b]; } } } } };
    cropStripStands(mesh, 1, 33.33, 100); const a = mesh.geometry.attributes.position.array, X = s => Array.from({ length: per }, (_, i) => a[(s * per + i) * 3]), off = Array.from({ length: per }, (_, i) => Math.abs(a[(per + i) * 3 + 1] - (a[(per + i) * 3] * 0.02 + 0.1)));
    return { lo: Math.min(...X(1)), hi: Math.max(...X(1)), other: Math.min(...X(0)), range: mesh.geometry.attributes.position.range, off: Math.max(...off) }; } finally { getAnalyticalGroundHeight = was; }`);
  assert.ok(Math.abs(r.lo - 33.33) < 0.01 && Math.abs(r.hi - 100) < 0.01 && r.other === 0, JSON.stringify(r)); assert.deepEqual(r.range, [36, 36]); assert.ok(r.off < 0.01, 'and it lies on the ground there');
});
