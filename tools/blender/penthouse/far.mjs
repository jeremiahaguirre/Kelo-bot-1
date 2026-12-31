// The penthouse as the ground sees it: of the rooms' own models only the faces that show from below it, all round, near and far (js/lapenthouserooms.js laPhFar
// draws this until the lens comes up to it). What is hidden behind its slabs and furniture cost a tenth of a frame on the street.
//   node tools/blender/penthouse/far.mjs      after any of the others is built again; writes assets/models/la-penthouse/far.glb (20 s on four cores; tests/la-penthouse-model.test.js)
// How: the faces are drawn into a depth picture from 240 places on the ground and in the air under its floor; a face stays when a pixel of it, its middle or a corner shows there.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../assets/models/la-penthouse');
export const FILES = ['main', 'roof', 'salon', 'shell', 'terrace', 'upper', 'way', 'great', 'master', 'gallery', 'hall', 'kitchen', 'dressing', 'bath', 'lounge', 'media', 'guest', 'guesttwo', 'bar', 'family', 'spa', 'study', 'wine', 'drum'];
const LIT = /^(great|master|gallery|hall|kitchen|dressing|bath|lounge|media|guest|guesttwo|bar|family|spa|study|wine|drum)$/, SHELL = /^(zinc|glass|plaster|spandrel|curtain|sheer)$/;   // (the rooms with baked light: what of them stands in the glass or right behind it)
export const stamp = () => { const h = crypto.createHash('sha1'); for (const f of FILES) h.update(fs.readFileSync(path.join(DIR, f + '.glb'))); return h.digest('hex').slice(0, 12); };
const NODES = ['base', 'pool_water', 'spa_water', 'front', 'upper', 'roof', 'pad', 'shade', 'terrace', 'door_w1', 'door_w2', 'door_w3', 'door_w4', 'door_s1', 'door_s2', 'door_k1', 'door_k2', 'door_pad'], DRAPES = ['salon', 'library', 'rooms', 'wing'];
const NOT = /^(lava|soil|sedum|gravel|poollamp|net|cushion|oak)$/, ONLY = /^(curtain|sheer|downlight|bulb)$/, CLEAR = /^(glass|acrylic)$/;
const area = t => { const [a, b, c] = t.p, u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; };
function read() {   // every face: its three corners, their normals, its surface
  const T = [];
  for (const f of FILES) {
    const b = fs.readFileSync(path.join(DIR, f + '.glb')), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n)), at = 28 + n;
    G.nodes.forEach((q, qi) => {
      if (q.mesh === undefined) return; const up = G.nodes.find(p => (p.children || []).includes(qi)), names = [q.name, up && up.name].filter(Boolean), node = NODES.concat(DRAPES).find(k => names.some(s => s === k || s.startsWith(k + '__'))); if (!node && !LIT.test(f)) return;
      const t = [0, 1, 2].map(k => ((q.translation || [])[k] || 0) + ((up && up.translation || [])[k] || 0));
      for (const p of G.meshes[q.mesh].primitives) {
        const what = G.materials[p.material].name.replace(/^ph:/, '').replace(/\.\d+$/, ''); if (LIT.test(f) ? !(f === 'great' ? /^(zinc|glass|plaster)$/ : SHELL).test(what) : DRAPES.includes(node) ? !ONLY.test(what) : NOT.test(what)) continue;
        const acc = i => { const A = G.accessors[i], B = G.bufferViews[A.bufferView]; return { A, o: at + (B.byteOffset || 0) + (A.byteOffset || 0), s: B.byteStride }; }, P = acc(p.attributes.POSITION), N = acc(p.attributes.NORMAL), I = acc(p.indices), big = I.A.componentType === 5125, nb = N.A.componentType === 5120;
        const ix = i => (big ? b.readUInt32LE(I.o + i * 4) : b.readUInt16LE(I.o + i * 2)), v = i => [0, 1, 2].map(k => b.readFloatLE(P.o + i * (P.s || 12) + k * 4) + t[k]), nn = i => [0, 1, 2].map(k => (nb ? b.readInt8(N.o + i * (N.s || 4) + k) / 127 : b.readFloatLE(N.o + i * (N.s || 12) + k * 4)));
        for (let i = 0; i < I.A.count; i += 3) { const j = [0, 1, 2].map(k => ix(i + k)); const t3 = { what, p: j.map(v), n: j.map(nn) }; t3.area = area(t3); if (LIT.test(f) && what === 'plaster' && t3.area < 0.9) continue; T.push(t3); }
      }
    });
  }
  return T;
}
function seenFrom(T, seen, eye) {
  const W = 1280, H = 960, C = [12, 3, 13], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return a.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f = unit(sub(C, eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), S = [];
  let mx = 0.05; for (const t of T) for (const p of t.p) { const d = sub(p, eye), z = dot(d, f); if (z > 0.5) mx = Math.max(mx, Math.abs(dot(d, r)) / z, Math.abs(dot(d, u)) / z * W / H); }
  const k = W / 2 / Math.min(mx, 2.2), Z = new Float32Array(W * H).fill(0), O = new Int32Array(W * H).fill(-1);   // (1 / depth: the bigger the nearer)
  T.forEach((t, i) => {
    const c = t.p.map(p => { const d = sub(p, eye), z = dot(d, f); return [W / 2 + dot(d, r) / z * k, H / 2 - dot(d, u) / z * k, 1 / z, z]; }); if (c.some(q => q[3] < 0.5)) return;
    const a = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[1][1] - c[0][1]) * (c[2][0] - c[0][0]), front = a < 0; if (front) S.push([i, c]); if (CLEAR.test(t.what) || Math.abs(a) < 1e-9) return;   // (what is seen through hides nothing)
    const x0 = Math.max(0, Math.ceil(Math.min(c[0][0], c[1][0], c[2][0]) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(c[0][0], c[1][0], c[2][0]) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(c[0][1], c[1][1], c[2][1]) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(c[0][1], c[1][1], c[2][1]) - 0.5));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, w1 = ((px - c[0][0]) * (c[2][1] - c[0][1]) - (py - c[0][1]) * (c[2][0] - c[0][0])) / a, w2 = ((c[1][0] - c[0][0]) * (py - c[0][1]) - (c[1][1] - c[0][1]) * (px - c[0][0])) / a, w0 = 1 - w1 - w2; if (w0 < 0 || w1 < 0 || w2 < 0) continue;
      const z = c[0][2] * w0 + c[1][2] * w1 + c[2][2] * w2, o = y * W + x; if (z > Z[o]) { Z[o] = z; O[o] = front ? i : -1; }
    }
  });
  for (const o of O) if (o >= 0) seen[o] = 1;
  // (what is thinner than a pixel but not small, and glass: its middle and points near its corners, against the picture's depth, 4 cm to spare)
  for (const [i, c] of S) { if (seen[i] || T[i].area < 0.01) continue; for (const w of [[1 / 3, 1 / 3, 1 / 3], [0.9, 0.05, 0.05], [0.05, 0.9, 0.05], [0.05, 0.05, 0.9], [0.48, 0.48, 0.04], [0.48, 0.04, 0.48], [0.04, 0.48, 0.48]]) { const q = [0, 1, 2].map(j => c[0][j] * w[0] + c[1][j] * w[1] + c[2][j] * w[2]), x = Math.floor(q[0]), y = Math.floor(q[1]); if (x < 0 || y < 0 || x >= W || y >= H) continue; const z = Z[y * W + x]; if (!z || 1 / q[2] < 1 / z + 0.04) { seen[i] = 1; break; } } }
}
// the ground lies 32 m under its floor, the lens at least 12 m (laPhFar); on the ground close up and far off, and between
const EYES = []; for (const [y, R] of [[-31, [28, 45, 75, 140]], [-22, [30, 60, 120]], [-12, [30, 70, 150]]]) for (const r of R) for (let i = 0; i < 24; i++) { const a = (i + (r % 7) / 7) * Math.PI / 12; EYES.push([12 + Math.cos(a) * r, y, 13 + Math.sin(a) * r]); }
if (!isMainThread && workerData && workerData.far) { const T = read(), seen = new Uint8Array(T.length); EYES.forEach((e, i) => { if (i % workerData.of === workerData.far - 1) seenFrom(T, seen, e); }); parentPort.postMessage(seen); }
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const T = read(), seen = new Uint8Array(T.length), of = 4;
  for (const one of await Promise.all(Array.from({ length: of }, (_, i) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: { far: i + 1, of } }).on('message', ok).on('error', no))))) one.forEach((v, i) => { if (v) seen[i] = 1; });
  const keep = T.filter((t, i) => seen[i] || (t.area > 3 && !CLEAR.test(t.what)));   // (the great slabs stay whole: they throw its shadow)
  const by = new Map(); for (const t of keep) { if (!by.has(t.what)) by.set(t.what, { V: new Map(), p: [], n: [], i: [] }); const M = by.get(t.what); t.p.forEach((p, j) => { const key = p.map(v => v.toFixed(4)) + '|' + t.n[j].map(v => v.toFixed(2)); let k = M.V.get(key); if (k === undefined) { k = M.V.size; M.V.set(key, k); M.p.push(...p); M.n.push(...t.n[j].map(v => Math.max(-127, Math.min(127, Math.round(v * 127)))), 0); } M.i.push(k); }); }
  const G = { asset: { version: '2.0', generator: 'tools/blender/penthouse/far.mjs', extras: { of: stamp() } }, extensionsUsed: ['KHR_mesh_quantization'], extensionsRequired: ['KHR_mesh_quantization'], scene: 0, scenes: [{ nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] }, parts = []; let len = 0;
  const add = (b, target, stride) => { G.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: b.length, ...(stride ? { byteStride: stride } : {}), target }); const pad = Buffer.alloc((4 - b.length % 4) % 4); parts.push(b, pad); len += b.length + pad.length; return G.bufferViews.length - 1; };
  for (const [what, M] of [...by].sort()) {
    const c = M.V.size, lo = [0, 1, 2].map(k => Math.min(...M.p.filter((_, i) => i % 3 === k).map(Math.fround))), hi = [0, 1, 2].map(k => Math.max(...M.p.filter((_, i) => i % 3 === k).map(Math.fround))), a = G.accessors.length;
    G.accessors.push({ bufferView: add(Buffer.from(new Float32Array(M.p).buffer), 34962), componentType: 5126, count: c, type: 'VEC3', min: lo, max: hi }, { bufferView: add(Buffer.from(new Int8Array(M.n).buffer), 34962, 4), componentType: 5120, normalized: true, count: c, type: 'VEC3' }, { bufferView: add(Buffer.from((c > 65535 ? new Uint32Array(M.i) : new Uint16Array(M.i)).buffer), 34963), componentType: c > 65535 ? 5125 : 5123, count: M.i.length, type: 'SCALAR' });
    G.materials.push({ name: 'ph:' + what }); const k = G.meshes.length; G.scenes[0].nodes.push(k); G.nodes.push({ name: 'far__ph_' + what, mesh: k }); G.meshes.push({ name: 'far__ph_' + what, primitives: [{ attributes: { POSITION: a, NORMAL: a + 1 }, indices: a + 2, material: k }] });   // (a node for each surface, named as Blender names them: the game's loader goes by it)
  }
  G.buffers.push({ byteLength: len }); let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4);
  const out = path.join(DIR, 'far.glb'); fs.writeFileSync(out, Buffer.concat([h, j, t, ...parts])); console.log('faces', T.length, '-> seen', seen.reduce((a, b) => a + b, 0), '-> kept', keep.length, (fs.statSync(out).size / 1024).toFixed(0), 'KB');
}
