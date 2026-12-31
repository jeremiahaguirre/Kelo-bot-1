// The hall's baked model with its normals in bytes and both texture places in 16 bits (KHR_mesh_quantization, read by three's own loader): a good third smaller.
//   node tools/blender/la-station/slim.mjs assets/models/la-station/inside.glb      (inside.py runs it; a file already slim stays as it is)
// The first place is metres on the piece, over 64 m each way: the note `uv` says so to js/lastationin.js. After tools/blender/penthouse/slim.mjs (there 32 m)
import fs from 'node:fs';
const WIDE = 64;
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n; if ((G.extensionsUsed || []).includes('KHR_mesh_quantization')) continue;
  const parts = [], views = [], accs = []; let len = 0;
  const add = (buf, target, stride) => { while (len % 4) { parts.push(Buffer.alloc(1)); len++; } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(stride ? { byteStride: stride } : {}), target }); parts.push(buf); len += buf.length; return views.length - 1; };
  const bytes = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], c = { 5123: 2, 5125: 4, 5126: 4 }[a.componentType] * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = at + (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== c) throw new Error('interleaved: ' + f); return b.subarray(o, o + a.count * c); };
  const keep = (i, target) => { const { bufferView, byteOffset, ...a } = G.accessors[i]; return accs.push({ ...a, bufferView: add(bytes(i), target) }) - 1; };
  for (const m of G.meshes) for (const p of m.primitives) {
    const A = { POSITION: keep(p.attributes.POSITION, 34962) }, c = G.accessors[p.attributes.NORMAL].count, N = bytes(p.attributes.NORMAL), o = Buffer.alloc(c * 4), uv = bytes(p.attributes.TEXCOORD_0), li = bytes(p.attributes.TEXCOORD_1), a = Buffer.alloc(c * 4), l = Buffer.alloc(c * 4);
    for (let i = 0; i < c; i++) {
      for (let k = 0; k < 3; k++) o.writeInt8(Math.max(-127, Math.min(127, Math.round(N.readFloatLE((i * 3 + k) * 4) * 127))), i * 4 + k);
      for (let k = 0; k < 2; k++) { const v = uv.readFloatLE((i * 2 + k) * 4) / WIDE * 32767; if (Math.abs(v) > 32767) throw new Error('texture place over 64 m: ' + f); a.writeInt16LE(Math.round(v), (i * 2 + k) * 2); l.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(li.readFloatLE((i * 2 + k) * 4) * 65535))), (i * 2 + k) * 2); }
    }
    const put = (buf, componentType, type) => accs.push({ bufferView: add(buf, 34962, 4), componentType, normalized: true, count: c, type }) - 1;
    A.NORMAL = put(o, 5120, 'VEC3'); A.TEXCOORD_0 = put(a, 5122, 'VEC2'); A.TEXCOORD_1 = put(l, 5123, 'VEC2'); p.attributes = A; p.indices = keep(p.indices, 34963);
  }
  const S = G.scenes[G.scene || 0], k = typeof S.extras.kelo === 'string' ? JSON.parse(S.extras.kelo) : S.extras.kelo; S.extras.kelo = JSON.stringify({ ...k, uv: WIDE });
  while (len % 4) { parts.push(Buffer.alloc(1)); len++; }
  G.accessors = accs; G.bufferViews = views; G.buffers = [{ byteLength: len }]; for (const q of ['extensionsUsed', 'extensionsRequired']) G[q] = [...new Set([...(G[q] || []), 'KHR_mesh_quantization'])];
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, j, t, ...parts])); console.log(f, (b.length / 1048576).toFixed(2), '->', (fs.statSync(f).size / 1048576).toFixed(2), 'MB');
}
