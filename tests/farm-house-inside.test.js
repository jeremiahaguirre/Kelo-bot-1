// The farmhouse and its rooms (assets/models/farm/farmhouse.glb, farmhouse_in.glb): nothing floating, real sizes, room for Kelo in every room
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), out = [];
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5121: Uint8Array, 5120: Int8Array }[a.componentType], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== c * T.BYTES_PER_ELEMENT) { const D = new DataView(bin.buffer, bin.byteOffset + o), q = new Float32Array(a.count * c); for (let i = 0; i < q.length; i++) { const at = Math.floor(i / c) * v.byteStride + i % c * T.BYTES_PER_ELEMENT; q[i] = T === Int16Array ? D.getInt16(at, true) : D.getFloat32(at, true); } return q; } return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * c * T.BYTES_PER_ELEMENT)); };
  j.nodes.forEach(q => (q.children || []).forEach(c => { const m = j.nodes[c]; const pos = i => { const p = acc(i); if (j.accessors[i].normalized) for (let k = 0; k < p.length; k++) p[k] = p[k] / 32767 * m.scale[k % 3] + m.translation[k % 3]; return p; }; if (m.mesh !== undefined && !/^(stock|tool)__/.test(q.name)) j.meshes[m.mesh].primitives.forEach(p => out.push({ node: q.name, mat: j.materials[p.material].name, pos: pos(p.attributes.POSITION), idx: acc(p.indices), uv: p.attributes.TEXCOORD_0 !== undefined })); }));
  return out;
};
const files = ['farmhouse.glb', 'farmhouse_in.glb'], all = files.flatMap(f => read(f).map(m => ({ ...m, file: f })));
// single parts: triangles joined by shared corners (to a tenth of a millimetre)
const parts = all.flatMap(m => {
  const key = new Map(), id = [], up = []; const find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < m.pos.length / 3; i++) { const k = [0, 1, 2].map(a => Math.round(m.pos[i * 3 + a] * 1e4)).join(); if (!key.has(k)) { key.set(k, up.length); up.push(up.length); } id.push(key.get(k)); }
  for (let t = 0; t < m.idx.length; t += 3) { const a = find(id[m.idx[t]]); up[find(id[m.idx[t + 1]])] = a; up[find(id[m.idx[t + 2]])] = find(a); }
  const box = new Map(); id.forEach((q, i) => { const r = find(q); if (!box.has(r)) box.set(r, { lo: [9e9, 9e9, 9e9], hi: [-9e9, -9e9, -9e9], node: m.node, mat: m.mat, file: m.file }); const b = box.get(r); for (let a = 0; a < 3; a++) { const v = m.pos[i * 3 + a]; if (v < b.lo[a]) b.lo[a] = v; if (v > b.hi[a]) b.hi[a] = v; } });
  return [...box.values()];
});
test('every part has a real material and its size on it', () => { for (const m of all) { assert.match(m.mat, /^[a-z]+\./, m.file + ' ' + m.mat); assert.ok(m.uv, m.mat); } });
test('nothing floats: every part touches another, down to the slab (to 15 mm, by the parts\' own bounds)', t => {
  const E = 0.015, P = parts.sort((a, b) => a.lo[2] - b.lo[2]), up = P.map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, g = P.length; up.push(g);
  let live = [];
  P.forEach((p, i) => { live = live.filter(k => P[k].hi[2] > p.lo[2] - E); for (const k of live) { const q = P[k]; if (q.hi[0] > p.lo[0] - E && q.lo[0] < p.hi[0] + E && q.hi[1] > p.lo[1] - E && q.lo[1] < p.hi[1] + E) up[find(i)] = find(k); } live.push(i); if (p.lo[1] < 0.156 + 0.012) up[find(i)] = find(g); });
  const off = P.filter((_, i) => find(i) !== find(g)); t.diagnostic(`${P.length} parts, ${off.length} floating`);
  const sums = {}; off.forEach(p => { const k = `${p.file} ${p.node} ${p.mat}`; (sums[k] = sums[k] || [0, p.lo.map((v, a) => ((v + p.hi[a]) / 2).toFixed(2)).join()])[0]++; }); for (const k in sums) t.diagnostic(sums[k] + ' ' + k);
  assert.deepStrictEqual(off.slice(0, 8).map(p => `${p.file} ${p.node} ${p.mat} ${p.lo.map((v, a) => ((v + p.hi[a]) / 2).toFixed(2))}`), []);
});

const solids = files.flatMap(f => { const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)); return JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))).scenes[0].extras.solids; });
test('as big as its lot says, two storeys', () => {
  const w = parts.filter(p => p.node === 'walls__b_long'), hi = a => Math.max(...w.map(p => p.hi[a])), lo = a => Math.min(...w.map(p => p.lo[a]));
  assert.ok(Math.abs(hi(0) - lo(0) - 13) < 0.1 && Math.abs(hi(2) - lo(2) - 10) < 0.1, `${hi(0) - lo(0)} x ${hi(2) - lo(2)}`); assert.ok(Math.abs(hi(1) - 0.156 - 5.4) < 0.05);
});
test('he gets from the porch into every room, as wide as he is with the widest skin (0.7 m), and to the things in them', () => {
  const R = 0.35, S = 0.05, free = (x, z) => Math.abs(x) < 6.4 && z > -4.9 && z < 7 && !solids.some(([a, b, hw, hd]) => Math.hypot(Math.max(0, Math.abs(x - a) - hw), Math.max(0, Math.abs(z - b) - hd)) < R);
  const seen = new Set(['0,120']), Q = [[0, 120]]; assert.ok(free(0, 6), 'on the porch');
  while (Q.length) { const [i, k] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (i + a) + ',' + (k + b); if (!seen.has(n) && free((i + a) * S, (k + b) * S)) { seen.add(n); Q.push([i + a, k + b]); } } }
  const near = (x, z) => [...seen].some(n => { const [i, k] = n.split(',').map(Number); return Math.hypot(i * S - x, k * S - z) < 0.3; });
  const to = { sink: [-5.3, 2.2], range: [-5.2, 0.1], pantry: [-2.3, 3], cooler: [-5.2, 4.3], bootbench: [-0.7, 3.7], washsink: [0.7, 3.8], stove: [4.25, 0.85], sofa: [4, 3.4], armchair: [5, 2.3], shelf: [2.4, 3.2], desk: [-1.5, -3.6], bed: [2.65, -3.5], chest: [1.9, -2.9], tub: [-5.1, -3.9], basin: [-4.4, -2] };
  assert.deepStrictEqual(Object.keys(to).filter(k => !near(...to[k])), []);
});
