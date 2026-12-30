// The penthouse's models without what the game does not use: texture coordinates (all but the pictures' own; the game lays its surfaces out
// itself, js/lapenthouserooms.js) and normals in bytes instead of floats (KHR_mesh_quantization, read by three's own loader).
//   node tools/blender/penthouse/slim.mjs <file.glb> ...      (plib.py out() runs it; a file already slim stays as it is)
import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n;
  if ((G.extensionsUsed || []).includes('KHR_mesh_quantization')) continue;
  for (const m of G.materials || []) m.name = m.name.replace(/^(ph:\w+)\.\d+$/, '$1');   // (Blender numbers a name it already has)
  const parts = [], views = [], accs = []; let len = 0;
  const add = (buf, target, stride) => { while (len % 4) { parts.push(Buffer.alloc(1)); len++; } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(stride ? { byteStride: stride } : {}), target }); parts.push(buf); len += buf.length; return views.length - 1; };
  const bytes = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], c = { 5123: 2, 5125: 4, 5126: 4, 5121: 1 }[a.componentType] * { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], o = at + (v.byteOffset || 0) + (a.byteOffset || 0); if (v.byteStride && v.byteStride !== c) throw new Error('interleaved: ' + f); return b.subarray(o, o + a.count * c); };
  const seen = new Map(), keep = (i, target) => { if (!seen.has(i)) { const { bufferView, byteOffset, ...a } = G.accessors[i]; accs.push({ ...a, bufferView: add(bytes(i), target) }); seen.set(i, accs.length - 1); } return seen.get(i); };
  for (const m of G.meshes) for (const p of m.primitives) {
    const A = {}; A.POSITION = keep(p.attributes.POSITION, 34962);
    const src = bytes(p.attributes.NORMAL), c = G.accessors[p.attributes.NORMAL].count, out = Buffer.alloc(c * 4);
    for (let i = 0; i < c; i++) for (let k = 0; k < 3; k++) out.writeInt8(Math.max(-127, Math.min(127, Math.round(src.readFloatLE((i * 3 + k) * 4) * 127))), i * 4 + k);
    accs.push({ bufferView: add(out, 34962, 4), componentType: 5120, normalized: true, count: c, type: 'VEC3' }); A.NORMAL = accs.length - 1;
    if (/^ph:art\d$/.test(G.materials[p.material].name) && p.attributes.TEXCOORD_0 !== undefined) A.TEXCOORD_0 = keep(p.attributes.TEXCOORD_0, 34962);
    // (a room with baked light, tools/blender/bake/roombake.py: metres on the piece as 16 bits over 32 m each way, and the place in the light picture)
    if (p.attributes.TEXCOORD_1 !== undefined) {
      const uv = bytes(p.attributes.TEXCOORD_0), li = bytes(p.attributes.TEXCOORD_1), a = Buffer.alloc(c * 4), l = Buffer.alloc(c * 4), S16 = 32767 / 32;
      for (let i = 0; i < c; i++) for (let k = 0; k < 2; k++) { const v = uv.readFloatLE((i * 2 + k) * 4) * S16, w = li.readFloatLE((i * 2 + k) * 4); if (Math.abs(v) > 32767) throw new Error('texture place over 32 m: ' + f); a.writeInt16LE(Math.round(v), (i * 2 + k) * 2); l.writeUInt16LE(Math.max(0, Math.min(65535, Math.round(w * 65535))), (i * 2 + k) * 2); }
      accs.push({ bufferView: add(a, 34962, 4), componentType: 5122, normalized: true, count: c, type: 'VEC2' }); A.TEXCOORD_0 = accs.length - 1;
      accs.push({ bufferView: add(l, 34962, 4), componentType: 5123, normalized: true, count: c, type: 'VEC2' }); A.TEXCOORD_1 = accs.length - 1;
      if (p.attributes.COLOR_0 !== undefined) A.COLOR_0 = keep(p.attributes.COLOR_0, 34962);
    }
    p.attributes = A; p.indices = keep(p.indices, 34963);
  }
  while (len % 4) { parts.push(Buffer.alloc(1)); len++; }
  G.accessors = accs; G.bufferViews = views; G.buffers = [{ byteLength: len }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) G[k] = [...new Set([...(G[k] || []), 'KHR_mesh_quantization'])];
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, j, t, ...parts])); console.log(f, (b.length / 1048576).toFixed(2), '->', (fs.statSync(f).size / 1048576).toFixed(2), 'MB');
}
