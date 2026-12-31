// Fewer triangles where nobody can see it: every mesh of a slim model gets two sets of triangles over the same corners, one after the other in its index:
// the near one, about NEAR metres off the shape as built at most, and one for a lens that stands off (js/laheli.js LA_HELI_NEAR.fine), about OFF metres off it (the measure is a mean one: with .0035 the worst corner stays within 8 mm, tests/la-helicopter.test.js).
// How many numbers of the index the near one has stands in the mesh's extras (near). Slopes count too, so nothing goes flat or edgy; open edges stay where they are (else daylight stands between two pieces), and no piece goes as a whole.
// Corner colours go out as they are seen (sRGB): the game's shaders make them linear themselves.
// NEAR as large as OFF: only the one set (the model for afar).
//   AGAIN=1: a file done before is made coarser still, out of its own near set.
//   [AGAIN=1] node tools/blender/la-helicopter/lod.mjs <near m> <off m> <file.glb> ...      (helikit.py done() runs it after slim.mjs; a file done before stays as it is)
import fs from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';
await S.ready;
// (what is small or dark, hub, blades, gear, pipes, walls: a little coarser when seen from afar; the skin, its glass and its gold lines are not)
const SMALL = .0063;
const [NEAR, OFF] = process.argv.slice(2, 4).map(Number);
// (is it small? asked of a mesh of the file at hand)
let G; const small = (m, p) => NEAR < OFF && !/lacquer|sapphire|steelblue|smoked|^k:/.test(G.materials[p.material].name) && !/^(body|door|fan)__gold/.test(m.name), pad4 = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]);
for (const f of process.argv.slice(4)) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12); G = JSON.parse(b.subarray(20, 20 + n).toString()); const at = 28 + n;
  const again = G.asset.extras && G.asset.extras.lod; if (again && !process.env.AGAIN) continue;
  const parts = [], views = [], accs = []; let len = 0, was = 0, near = 0, off = 0;
  const bytes = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], w = v.byteStride || { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type] * { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1 }[a.componentType]; return { a, w, v, buf: b.subarray(at + (v.byteOffset || 0) + (a.byteOffset || 0), at + (v.byteOffset || 0) + (a.byteOffset || 0) + a.count * w) }; };
  const add = (buf, a, v) => { buf = pad4(buf); views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(v.byteStride ? { byteStride: v.byteStride } : {}), target: v.target }); parts.push(buf); len += buf.length; accs.push({ ...a, byteOffset: 0, bufferView: views.length - 1 }); return accs.length - 1; };
  for (const m of G.meshes) for (const p of m.primitives) {
    const P = bytes(p.attributes.POSITION), N = bytes(p.attributes.NORMAL), X = bytes(p.indices), c = P.a.count, I = new Uint32Array(again && m.extras && m.extras.near || X.a.count), pos = new Float32Array(c * 3), nor = new Float32Array(c * 3);
    for (let i = 0; i < I.length; i++) I[i] = X.w === 4 ? X.buf.readUInt32LE(i * 4) : X.buf.readUInt16LE(i * 2);
    for (let i = 0; i < c * 3; i++) { pos[i] = P.buf.readFloatLE(i * 4); nor[i] = N.buf.readInt8((i / 3 | 0) * N.w + i % 3) / 127; }
    const less = (from, far, slope, how) => { const [r] = S.simplifyWithAttributes(from, pos, 3, nor, 3, [slope, slope, slope], null, 0, far, ['ErrorAbsolute', ...how]); return r.length ? r : from; };
    const A = less(I, NEAR, NEAR * 4, []), B = small(m, p) ? less(A, SMALL, SMALL * .4, ['Permissive', 'LockBorder']) : less(A, OFF * (/body__gold/.test(m.name) ? .62 : /body__lacquer/.test(m.name) ? .85 : 1), OFF * 1.2, ['Permissive', 'LockBorder']); was += I.length / 3; near += A.length / 3; off += B.length / 3;
    const one = NEAR >= OFF, id = new Map(), keep = [], J = (one ? [...B] : [...A, ...B]).map(i => { if (!id.has(i)) { id.set(i, keep.length); keep.push(i); } return id.get(i); }), wide = keep.length > 65535;
    for (const k in p.attributes) { const q = bytes(p.attributes[k]); if (k === 'COLOR_0' && q.a.componentType === 5123) { const c8 = Buffer.alloc(q.a.count * 4); for (let i = 0; i < q.a.count * 4; i++) { const v = q.buf.readUInt16LE((i >> 2) * q.w + (i & 3) * 2) / 65535; c8[i] = Math.round(255 * (i % 4 === 3 ? v : v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); } q.buf = c8; q.w = 4; q.a = { ...q.a, componentType: 5121, normalized: true, type: 'VEC4' }; q.v = { ...q.v, byteStride: 4 }; } p.attributes[k] = add(Buffer.concat(keep.map(i => q.buf.subarray(i * q.w, (i + 1) * q.w))), { ...q.a, count: keep.length, ...(k === 'POSITION' ? { min: [0, 1, 2].map(j => keep.reduce((s, i) => Math.min(s, pos[i * 3 + j]), 1e9)), max: [0, 1, 2].map(j => keep.reduce((s, i) => Math.max(s, pos[i * 3 + j]), -1e9)) } : {}) }, q.v); }
    const x = Buffer.alloc(J.length * (wide ? 4 : 2)); J.forEach((v, i) => (wide ? x.writeUInt32LE(v, i * 4) : x.writeUInt16LE(v, i * 2)));
    p.indices = add(x, { componentType: wide ? 5125 : 5123, count: J.length, type: 'SCALAR' }, { target: 34963 }); if (!one) m.extras = { ...(m.extras || {}), near: A.length };
  }
  G.accessors = accs; G.bufferViews = views; G.buffers = [{ byteLength: len }]; G.asset.extras = { ...(G.asset.extras || {}), lod: [NEAR, OFF] };
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8);
  h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4);
  fs.writeFileSync(f, Buffer.concat([h, j, t, ...parts])); console.log(f, 'triangles', was, '-> near', near, 'standing off', off, (b.length / 1048576).toFixed(2), '->', (fs.statSync(f).size / 1048576).toFixed(2), 'MB');
}
