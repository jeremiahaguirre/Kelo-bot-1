'use strict';
// The young trees on the farm's uncleared land (TREE-1): the file's parts and sizes as the land's trees always were, a tree close by drawn with all its boughs and one far off with
// the light ones, a log without limbs once they are sawn off, and nothing hidden as a thing of one place (js/chunks.js) or in his way but the log
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle(), J = code => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
const buf = fs.readFileSync(path.join(__dirname, '../assets/models/nature/farmtrees.glb')), json = JSON.parse(buf.slice(20, 20 + buf.readUInt32LE(12)).toString('utf8'));
const part = {}; for (const n of json.nodes) { const p = json.meshes[n.mesh].primitives[0], a = json.accessors[p.attributes.POSITION]; part[n.name] = { min: a.min.map(v => v * 1.6), max: a.max.map(v => v * 1.6), tris: json.accessors[p.indices].count / 3 }; }

it('the file: every part, in game units as high and as wide as the drawn trees were, light far off', () => {
  assert.deepEqual(Object.keys(part).sort(), ['birch_a_leaves', 'birch_a_limbs', 'birch_b_leaves', 'birch_b_limbs', 'birch_far_leaves', 'birch_far_limbs', 'birch_trunk', 'spruce_a_boughs', 'spruce_b_boughs', 'spruce_far_boughs', 'spruce_trunk']);
  for (const k of ['spruce_trunk', 'birch_trunk']) { assert.ok(Math.abs(part[k].min[1] + 0.5) < 0.05, k + ' root ' + part[k].min[1]); assert.ok(part[k].max[1] > 2.1 && part[k].max[1] < 2.5, k + ' top ' + part[k].max[1]); }
  for (const k of ['spruce_a_boughs', 'spruce_b_boughs', 'spruce_far_boughs', 'birch_a_leaves', 'birch_b_leaves', 'birch_far_leaves']) {
    assert.ok(part[k].max[1] > 5.4 && part[k].max[1] < 5.9, k + ' top ' + part[k].max[1]); assert.ok(Math.max(part[k].max[0], part[k].max[2], -part[k].min[0], -part[k].min[2]) < 1.75, k + ' wide'); }
  assert.ok(part.spruce_far_boughs.tris * 1.7 < part.spruce_a_boughs.tris); assert.ok(part.birch_far_leaves.tris * 3 < part.birch_a_leaves.tris && part.birch_far_limbs.tris * 2.5 < part.birch_a_limbs.tris);
  assert.ok(buf.length < 300000);
});
it('each tree goes into the meshes for its kind, its distance and what is left of it', () => {
  const r = J(`const was = [farmInstancedBounds, camera]; farmInstancedBounds = () => {}; const pool = () => ({ count: 0, at: [], instanceMatrix: {}, instanceColor: {}, setMatrixAt(i, m) { this.at[i] = m.elements[0]; }, setColorAt() {} });
    const names = ['log1', 'log0', 'far1', 'far0', 'near10', 'near11', 'near00', 'near01', 'limbs0', 'limbs1', 'limbsfar']; const P = farmTrees.pools = Object.fromEntries(names.map(k => [k, pool()]));
    const mat = x => ({ elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, 0, 1], copy(o) { this.elements = o.elements.slice(); return this; }, scale(v) { this.elements[0] *= v.k; return this; } });
    Object.assign(farmTreeM, { m: mat(0), s: { setScalar(k) { this.k = k; return this; } }, c: { setRGB() { return this; } } }); const tree = (pine, shape, x, limbs) => ({ pine, shape, shade: 1, limbs, m: mat(x) });
    farmTrees.list = [tree(true, 0, 5, 1), tree(true, 1, 200, 1), tree(false, 1, 5, 1), tree(false, 0, 200, 1), tree(true, 0, 6, 0), tree(false, 0, 6, 0.5), { pine: true, m: null, limbs: 1 }]; farmTrees.in = true; camera = { position: { x: 0, y: 0, z: 0 } };
    farmTreesDeal(); const a = Object.fromEntries(names.map(k => [k, P[k].count])), half = P.near00.at[0], log = P.log0.at[2]; camera.position.x = 195; farmTreesDeal(); const b = Object.fromEntries(names.map(k => [k, P[k].count])), shown = P.near10.visible;
    farmTrees.in = false; farmTreesDeal(); const c = [P.near11.count, P.far1.count, P.far0.count, P.limbsfar.count]; farmTrees.pools = null; farmTrees.list = []; farmTreeM.m = null; [farmInstancedBounds, camera] = was; return { a, b, half, log, shown, c };`);
  assert.deepEqual(r.a, { log1: 3, log0: 3, far1: 1, far0: 1, near10: 1, near11: 0, near00: 1, near01: 1, limbs0: 1, limbs1: 1, limbsfar: 1 });
  assert.equal(r.half, 0.5); assert.equal(r.log, 1, 'the log stays as it is under the saw');
  assert.deepEqual(r.b, { log1: 3, log0: 3, far1: 1, far0: 2, near10: 0, near11: 1, near00: 1, near01: 0, limbs0: 1, limbs1: 0, limbsfar: 2 }); assert.equal(r.shown, false);
  assert.deepEqual(r.c, [0, 2, 3, 0], 'before the file is in: the drawn shapes, all of them');
});
it('its meshes are never a thing of one place, and the twigs are in nobody\'s way', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farmtrees.js'), 'utf8');
  assert.match(src, /chunkDynamic\.add\(m\)/); assert.equal((src.match(/solidPass = 'twigs give way'/g) || []).length, 2);
});
