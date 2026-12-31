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
// (the measure is a mean one: a corner that would lie more than WORST off the coarser triangles is kept, and it is done again)
const WORST = .0075, off1 = (q, a, b, c) => { const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = s(b, a), ac = s(c, a), ap = s(q, a), d1 = d(ab, ap), d2 = d(ac, ap), bp = s(q, b), d3 = d(ab, bp), d4 = d(ac, bp), cp = s(q, c), d5 = d(ab, cp), d6 = d(ac, cp), vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4; let v, w;
  if (d1 <= 0 && d2 <= 0) v = w = 0; else if (d3 >= 0 && d4 <= d3) { v = 1; w = 0; } else if (vc <= 0 && d1 >= 0 && d3 <= 0) { v = d1 / (d1 - d3); w = 0; } else if (d6 >= 0 && d5 <= d6) { v = 0; w = 1; } else if (vb <= 0 && d2 >= 0 && d6 <= 0) { v = 0; w = d2 / (d2 - d6); } else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { w = (d4 - d3) / (d4 - d3 + d5 - d6); v = 1 - w; } else { const k = 1 / (va + vb + vc); v = vb * k; w = vc * k; }
  return Math.hypot(...ap.map((x, i) => x - ab[i] * v - ac[i] * w)); };
function held(A, make, pos, c) {
  const lock = new Uint8Array(c), at = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], key = i => at(i).map(v => Math.round(v * 1e5)).join(); let B = make(null);
  for (let n = 0; n < 6; n++) {
    const T = []; for (let i = 0; i < B.length; i += 3) T.push([at(B[i]), at(B[i + 1]), at(B[i + 2])]); const bad = new Set();
    for (const i of new Set(A)) { const q = at(i); let best = 1; for (const t of T) { let skip = false; for (let k = 0; k < 3 && !skip; k++) skip = Math.min(t[0][k], t[1][k], t[2][k]) - q[k] > best || q[k] - Math.max(t[0][k], t[1][k], t[2][k]) > best; if (!skip) best = Math.min(best, off1(q, ...t)); if (best < WORST) break; } if (best >= WORST) bad.add(key(i)); }
    if (!bad.size) break; for (let i = 0; i < c; i++) if (bad.has(key(i))) lock[i] = 1; B = make(lock); console.log('kept', bad.size, 'corners more');
  } return B;
}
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
    const less = (from, far, slope, how, lock = null) => { const [r] = S.simplifyWithAttributes(from, pos, 3, nor, 3, [slope, slope, slope], lock, 0, far, ['ErrorAbsolute', ...how]); return r.length ? r : from; };
    const A = less(I, NEAR, NEAR * 4, []), B = /^body__(lacquer|sapphire|gold)$/.test(m.name) && NEAR < OFF ? held(A, l => less(A, OFF * (/gold/.test(m.name) ? .62 : 1), OFF * 1.2, ['Permissive', 'LockBorder'], l), pos, c) : small(m, p) ? less(A, SMALL, SMALL * .4, ['Permissive', 'LockBorder']) : less(A, OFF, OFF * 1.2, ['Permissive', 'LockBorder']); was += I.length / 3; near += A.length / 3; off += B.length / 3;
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
