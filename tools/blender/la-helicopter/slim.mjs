// The helicopter's models without what the game does not use: texture coordinates only where a surface has a picture (js/laheli.js), corners that
// then are the same made one, normals in bytes (KHR_mesh_quantization, read by three's own loader). A third less to work out in every frame.
//   node tools/blender/la-helicopter/slim.mjs <file.glb> ...      (helikit.py done() runs it; a file already slim stays as it is)
import fs from 'node:fs';
const PICTURE = /^(lacquer|sapphire|steelblue|leather|navyleather|quilt|walnut|marble|carpet|case|starlight|display)$/;
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n;
  if ((G.extensionsUsed || []).includes('KHR_mesh_quantization')) continue;
  const get = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], [w, r] = { 5126: [4, 'readFloatLE'], 5125: [4, 'readUInt32LE'], 5123: [2, 'readUInt16LE'], 5121: [1, 'readUInt8'] }[a.componentType], o = at + (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * k); if (v.byteStride && v.byteStride !== w * k) throw new Error('stride'); for (let j = 0; j < out.length; j++) out[j] = b[r](o + j * w); return out; };
  const parts = [], views = [], accs = []; let len = 0, before = 0, after = 0;
  const add = (buf, a, target, stride) => { while (len % 4) { parts.push(Buffer.alloc(1)); len++; } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(stride ? { byteStride: stride } : {}), target }); parts.push(buf); len += buf.length; accs.push({ ...a, bufferView: views.length - 1 }); return accs.length - 1; };
  for (const m of G.meshes) for (const p of m.primitives) {
    const P = get(p.attributes.POSITION), N = get(p.attributes.NORMAL), T = PICTURE.test(G.materials[p.material].name) && !/far\.glb$/.test(f) ? get(p.attributes.TEXCOORD_0) : null, I = get(p.indices), id = new Map(), to = [], from = [];
    for (let i = 0; i < P.length / 3; i++) { const q = [0, 1, 2].map(k => Math.round(N[i * 3 + k] * 127)), k = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]].map(v => Math.round(v * 2e4)).join() + '|' + q + (T ? '|' + Math.round(T[i * 2] * 5e3) + ',' + Math.round(T[i * 2 + 1] * 5e3) : ''); if (!id.has(k)) { id.set(k, from.length); from.push(i); } to.push(id.get(k)); }
    const c = from.length, A = {}, pos = Buffer.alloc(c * 12), nor = Buffer.alloc(c * 4), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; before += to.length; after += c;
    from.forEach((i, j) => { for (let k = 0; k < 3; k++) { const v = Math.fround(P[i * 3 + k]); pos.writeFloatLE(v, (j * 3 + k) * 4); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); nor.writeInt8(Math.max(-127, Math.min(127, Math.round(N[i * 3 + k] * 127))), j * 4 + k); } });
    A.POSITION = add(pos, { componentType: 5126, count: c, type: 'VEC3', min: lo, max: hi }, 34962); A.NORMAL = add(nor, { componentType: 5120, normalized: true, count: c, type: 'VEC3' }, 34962, 4);
    if (T) { const t = Buffer.alloc(c * 8); from.forEach((i, j) => { t.writeFloatLE(T[i * 2], j * 8); t.writeFloatLE(T[i * 2 + 1], j * 8 + 4); }); A.TEXCOORD_0 = add(t, { componentType: 5126, count: c, type: 'VEC2' }, 34962); }
    const J = []; for (let i = 0; i < I.length; i += 3) { const q = [to[I[i]], to[I[i + 1]], to[I[i + 2]]]; if (q[0] !== q[1] && q[1] !== q[2] && q[2] !== q[0]) J.push(...q); }
    const wide = c > 65535, x = Buffer.alloc(J.length * (wide ? 4 : 2)); J.forEach((v, i) => (wide ? x.writeUInt32LE(v, i * 4) : x.writeUInt16LE(v, i * 2)));
    p.attributes = A; p.indices = add(x, { componentType: wide ? 5125 : 5123, count: J.length, type: 'SCALAR' }, 34963);
  }
  while (len % 4) { parts.push(Buffer.alloc(1)); len++; }
  G.accessors = accs; G.bufferViews = views; G.buffers = [{ byteLength: len }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) G[k] = [...new Set([...(G[k] || []), 'KHR_mesh_quantization'])];
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, j, t, ...parts])); console.log(f, before, '->', after, 'corners,', (b.length / 1048576).toFixed(2), '->', (fs.statSync(f).size / 1048576).toFixed(2), 'MB');
}
