// A film set's file made small (KHR_mesh_quantization, which three reads by itself): places in 16 bits of the mesh's own box (under 1 mm in the 37 m hall,
// 0.2 mm in a set), normals in 8. Colours and faces stay. node tools/blender/studio/shrink.mjs <file.glb> ...
import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)), bin = b.subarray(28 + n), out = [];
  if ((j.extensionsUsed || []).includes('KHR_mesh_quantization')) { console.log(f, 'is small already'); continue; }
  let at = 0; const views = [], put = (buf, stride, target) => { while (at % 4) { out.push(Buffer.alloc(1)); at++; } const v = { buffer: 0, byteOffset: at, byteLength: buf.length, target }; if (stride) v.byteStride = stride; views.push(v); out.push(buf); at += buf.length; return views.length - 1; };
  const read = a => { const v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), w = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], z = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType]; return { o, w, z, s: v.byteStride || w * z }; };
  const raw = a => { const r = read(a), q = Buffer.alloc(a.count * r.w * r.z); for (let i = 0; i < a.count; i++) bin.copy(q, i * r.w * r.z, r.o + i * r.s, r.o + i * r.s + r.w * r.z); return { ...r, q }; };
  const done = new Set();   // (two meshes alike may share their faces)
  for (const node of j.nodes) {
    if (node.mesh === undefined) continue;
    if (node.scale || node.rotation || node.translation || j.meshes[node.mesh].primitives.length > 1) throw new Error(f + ': a mesh with a place of its own');
    const p = j.meshes[node.mesh].primitives[0], A = j.accessors[p.attributes.POSITION], P = raw(A), mid = [0, 1, 2].map(k => (A.min[k] + A.max[k]) / 2), half = Math.max(...[0, 1, 2].map(k => (A.max[k] - A.min[k]) / 2), 1e-6), q = Buffer.alloc(A.count * 8), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < A.count; i++) for (let k = 0; k < 3; k++) { const v = Math.max(-32767, Math.min(32767, Math.round((P.q.readFloatLE(i * 12 + k * 4) - mid[k]) / half * 32767))); q.writeInt16LE(v, i * 8 + k * 2); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
    Object.assign(A, { bufferView: put(q, 8, 34962), byteOffset: 0, componentType: 5122, normalized: true, min: lo, max: hi }); node.translation = mid; node.scale = [half, half, half];
    const N = j.accessors[p.attributes.NORMAL], R = raw(N), m = Buffer.alloc(N.count * 4); for (let i = 0; i < N.count; i++) for (let k = 0; k < 3; k++) m.writeInt8(Math.round(R.q.readFloatLE(i * 12 + k * 4) * 127), i * 4 + k); Object.assign(N, { bufferView: put(m, 4, 34962), byteOffset: 0, componentType: 5120, normalized: true });
    const C = j.accessors[p.attributes.COLOR_0], c = raw(C); if (c.z * c.w === 8) { const e = Buffer.alloc(C.count * 8); c.q.copy(e); C.bufferView = put(e, 8, 34962); } else C.bufferView = put(c.q, c.z * c.w, 34962); C.byteOffset = 0;
    const I = j.accessors[p.indices]; if (done.has(I)) continue; done.add(I); const x = raw(I); if (I.componentType === 5125 && A.count < 65536) { const e = Buffer.alloc(I.count * 2); for (let i = 0; i < I.count; i++) e.writeUInt16LE(x.q.readUInt32LE(i * 4), i * 2); I.componentType = 5123; I.bufferView = put(e, 0, 34963); } else I.bufferView = put(x.q, 0, 34963); I.byteOffset = 0;
  }
  while (at % 4) { out.push(Buffer.alloc(1)); at++; }
  j.bufferViews = views; j.buffers = [{ byteLength: at }]; j.extensionsUsed = [...(j.extensionsUsed || []), 'KHR_mesh_quantization']; j.extensionsRequired = [...(j.extensionsRequired || []), 'KHR_mesh_quantization'];
  let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - t.length % 4) % 4, 32)]); const h = Buffer.alloc(20), g = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + t.length + at, 8); h.writeUInt32LE(t.length, 12); h.write('JSON', 16); g.writeUInt32LE(at, 0); g.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, t, g, ...out])); console.log(f.split('/').pop(), (b.length >> 10) + ' KB ->', (fs.statSync(f).size >> 10) + ' KB');
}
