// The big barn's inside (assets/models/farm/barn.glb, barn_in.glb, stalls.glb): real sizes, nothing floating, room for a cow and for Kelo
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const read = f => {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/farm', f)), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), out = [];
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5121: Uint8Array, 5120: Int8Array }[a.componentType], c = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== c * T.BYTES_PER_ELEMENT) { const D = new DataView(bin.buffer, bin.byteOffset + o), q = new Float32Array(a.count * c); for (let i = 0; i < q.length; i++) { const at = Math.floor(i / c) * v.byteStride + i % c * T.BYTES_PER_ELEMENT; q[i] = T === Int16Array ? D.getInt16(at, true) : D.getFloat32(at, true); } return q; } return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + a.count * c * T.BYTES_PER_ELEMENT)); };
  j.nodes.forEach(q => (q.children || []).forEach(c => { const m = j.nodes[c]; const pos = i => { const p = acc(i); if (j.accessors[i].normalized) for (let k = 0; k < p.length; k++) p[k] = p[k] / 32767 * m.scale[k % 3] + m.translation[k % 3]; return p; }; if (m.mesh !== undefined && !/^(stock|tool)__/.test(q.name)) j.meshes[m.mesh].primitives.forEach(p => out.push({ node: q.name, mat: j.materials[p.material].name, pos: pos(p.attributes.POSITION), idx: acc(p.indices), uv: p.attributes.TEXCOORD_0 !== undefined })); }));
  return out;
};
const files = ['barn.glb', 'barn_in.glb', 'stalls.glb'], all = files.flatMap(f => read(f).map(m => ({ ...m, file: f })));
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
test('as big as the lot says, the doors 4.24 x 4.25 m, 2.4 m and more under everything over the feed alley', () => {
  const by = re => parts.filter(p => re.test(p.node)), hi = (L, a) => Math.max(...L.map(p => p.hi[a])), lo = (L, a) => Math.min(...L.map(p => p.lo[a])), walls = by(/^walls__b_long/);
  assert.ok(Math.abs(hi(walls, 0) - 9.07) < 0.03 && Math.abs(hi(walls, 2) - 15) < 0.02 && Math.abs(lo(walls, 2) + 15) < 0.02);
  const inWay = parts.filter(p => !/^door__/.test(p.node) && !/rope|conduit/.test(p.mat) && p.lo[0] < 1.65 && p.hi[0] > -1.65 && p.hi[1] > 0.4 && p.lo[1] < 0.156 + 4.2 && p.hi[2] > -14.7 && p.lo[2] < 14.7 && p.hi[0] - p.lo[0] < 5);
  assert.deepStrictEqual(inWay.map(p => p.node + ' ' + p.mat + ' ' + p.lo.map(v => v.toFixed(2)) + ' ' + p.hi.map(v => v.toFixed(2))), []);
  const loft = by(/joists/); assert.ok(lo(loft, 1) - 0.156 > 2.95, 'head room under the loft');
});
test('a cow fits her stall and the way to it', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/farminside.js'), 'utf8'), B = eval('(' + /const FARM_BARN = (\{.*\});/.exec(src)[1] + ')');   // eslint-disable-line no-eval
  // (a dairy cow: 0.35 m to either side, 0.95 back and 1.6 to the muzzle; low things over 0.25 m high in her way)
  const hit = (x0, x1, z0, z1, y1 = 1.1) => parts.filter(p => p.file === 'stalls.glb' && !/^fit/.test(p.node) && p.lo[0] < x1 && p.hi[0] > x0 && p.lo[2] < z1 && p.hi[2] > z0 && p.hi[1] > 0.156 + 0.45 && p.lo[1] < 0.156 + y1).map(p => p.node + p.mat + p.lo.map(v => v.toFixed(2)));
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z = B.z0 - (k + 0.5) * B.pitch, x = [s * (B.stall - 0.95), s * (B.stall + 0.9)].sort((a, b) => a - b); assert.deepStrictEqual(hit(x[0], x[1], z - 0.4, z + 0.4), []); }
  for (const s of [-1, 1]) { const x = [s * (B.alley - 0.4), s * (B.alley + 0.4)].sort((a, b) => a - b); assert.deepStrictEqual(hit(x[0], x[1], 3.8, 14.7, 1.6), []); }
  // a standing Angus's withers, 1.33 m over a 0.29 m bed, under the neck rail; her head and neck (0.42 m wide, 0.5 to 1.4 m up) through the headlock nearest her stall
  const rail = parts.filter(p => /^frame/.test(p.node) && p.lo[0] > 7.8 && p.hi[0] < 8.1 && p.hi[2] - p.lo[2] > 7); assert.equal(rail.length, 1); assert.ok(rail[0].lo[1] - 0.156 > 0.29 + 1.36, 'neck rail ' + rail[0].lo[1]);
  const feedZ = eval('(FARM_BARN => { ' + /function farmBarnFeedZ[^\n]*/.exec(src)[0] + ' return farmBarnFeedZ; })')(B), used = new Set();   // eslint-disable-line no-eval
  for (let k = 0; k < 6; k++) { const z = B.z0 - (k + 0.5) * B.pitch, q = feedZ(z); used.add(q); assert.ok(Math.abs(q - z) < 0.56);
    for (const s of [-1, 1]) { const x = [s * (B.feed - 1.6), s * (B.feed - 0.55)].sort((a, b) => a - b), H = parts.filter(p => p.file === 'stalls.glb' && !/^fit/.test(p.node) && p.lo[0] < x[1] && p.hi[0] > x[0] && p.lo[2] < q + 0.21 && p.hi[2] > q - 0.21 && p.hi[1] > 0.156 + 0.5 && p.lo[1] < 0.156 + 1.4); assert.deepEqual(H.map(p => p.node + p.lo.map(v => v.toFixed(2)) + '|' + p.hi.map(v => v.toFixed(2))), []); } }
  assert.equal(used.size, 6);
});
