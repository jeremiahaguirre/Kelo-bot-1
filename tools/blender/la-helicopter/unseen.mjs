// What nobody can ever see is not drawn: from points on every triangle of both models looks go out over its front, against everything solid in its own set of triangles (near ones, and those for standing off, lod.mjs).
// - No look gets away: the triangle is never drawn (it lies behind plates, in the walls, under a cushion). What moves (door, gear, step, lids, rotor, fan, chair back ...) hides nothing else, and only itself hides it, so this holds in every pose. They lie at the end of the index, from extras.drawn on (extras.hid near ones, then the coarser): the tests ask for them, what joins the pieces and how far the coarser lie off.
// - What shows from a lens in the cabin or the cockpit (through the glass, the doors shut) comes first in the near set of both: extras.seen numbers of the index. js/laheli.js draws only that while the lens is in there.
// - The cabin: what shows from outside through the glass comes first in the set for standing off: extras.peek numbers.
//   node tools/blender/la-helicopter/unseen.mjs assets/models/la-helicopter        (after outside.py and cabin.py, about two minutes; a file done before is sorted anew. Whether it left holes: .claude/handoffs/la-helicopter/twin.py)
import fs from 'node:fs'; import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
const DIR = isMainThread ? process.argv[2] : workerData.dir, PARTS = 4, ROOM = [[-.94, 1.0, -1.1], [3.7, 2.75, 1.1]], WASH = [[-2.0, 1.0, -.95], [-.99, 2.75, .95]], ALL_IN = [[-9.7, 0, -2.2], [6.1, 4.6, 2.2]], RAYS = +(process.env.RAYS || 3e6), CLEAR = /smoked|clear|wine|shade/, MOVES = /^(door|strut|rod|blade|rotor|fan|gear|wheel|lid|step|tie|rings|chair_back|belt|flute|book|aftdoor|bezel)/;
const N1 = 8, N2 = 140, NS = 160, EPS = 2e-4;
const mul = (a, b) => { const r = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return r; };
const local = n => { if (n.matrix) return n.matrix; const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [a, b, c] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0]; return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0, 2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0, 2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, ...t, 1]; };
function read(f) {
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n, P = [];
  const acc = i => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], w = v.byteStride || { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type] * { 5126: 4, 5125: 4, 5123: 2, 5122: 2, 5121: 1 }[a.componentType], s = at + (v.byteOffset || 0) + (a.byteOffset || 0); return { a, v, w, buf: b.subarray(s, s + a.count * w) }; };
  const walk = (i, M, part) => { const q = G.nodes[i], m = mul(M, local(q)), p = q.mesh === undefined && MOVES.test(q.name || '') ? q.name : part; if (q.mesh !== undefined) for (const pr of G.meshes[q.mesh].primitives) {
    const X = acc(pr.indices), V = acc(pr.attributes.POSITION), I = new Uint32Array(X.a.count), pos = new Float32Array(V.a.count * 3); for (let k = 0; k < I.length; k++) I[k] = X.w === 4 ? X.buf.readUInt32LE(k * 4) : X.buf.readUInt16LE(k * 2);
    for (let k = 0; k < V.a.count; k++) { const [x, y, z] = [0, 4, 8].map(o => V.buf.readFloatLE(k * V.w + o)); for (let c = 0; c < 3; c++) pos[k * 3 + c] = m[c] * x + m[4 + c] * y + m[8 + c] * z + m[12 + c]; }
    const E = G.meshes[q.mesh].extras || {}; let near = E.near ?? I.length; if (E.drawn !== undefined) { const h = E.drawn + E.hid; I.set([...I.slice(0, near), ...I.slice(E.drawn, h), ...I.slice(near, E.drawn), ...I.slice(h)]); near += E.hid; }      // (sorted before: put back as it came)
    P.push({ mesh: G.meshes[q.mesh], pr, I, pos, near, part: p, mat: G.materials[pr.material].name, file: f }); } for (const c of q.children || []) walk(c, m, p); };
  for (const r of G.scenes[0].nodes) walk(r, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], ''); return { f, G, acc, P };
}
const HIT = { t: 0 };      // (how far off the nearest one lies)
// (a plate hides only what it is drawn over: its front must look at the lens. which: the look goes from the lens; else from the thing to the lens)
// a tree of boxes over triangles; is anything in the way of a look, up to `far`?
function tree(L) {
  const n = L.length / 9, id = Uint32Array.from({ length: n }, (_, i) => i), C = new Float32Array(n * 3), B = []; for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) C[i * 3 + c] = (L[i * 9 + c] + L[i * 9 + 3 + c] + L[i * 9 + 6 + c]) / 3;
  const make = (a, b) => { const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = a; i < b; i++) for (let k = 0; k < 9; k++) { const v = L[id[i] * 9 + k], c = k % 3; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; } const me = B.length; B.push(null); if (b - a <= 4) { B[me] = [lo, hi, a, b, -1]; return me; } const e = [0, 1, 2].sort((x, y) => hi[y] - lo[y] - hi[x] + lo[x])[0]; id.subarray(a, b).sort((x, y) => C[x * 3 + e] - C[y * 3 + e]); const h = (a + b) >> 1; make(a, h); const r = make(h, b); B[me] = [lo, hi, a, b, r]; return me; };
  if (n) make(0, n); const F = new Float32Array(B.length * 6), J = new Int32Array(B.length * 3); B.forEach((q, i) => { F.set(q[0], i * 6); F.set(q[1], i * 6 + 3); J.set(q.slice(2), i * 3); }); const st = new Int32Array(64);
  return (ox, oy, oz, dx, dy, dz, best = Infinity, which = false) => { if (!n) return which ? -1 : false; let sp = 0, got = -1; st[sp++] = 0; const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    while (sp) { const q = st[--sp], o = q * 6; let a = (F[o] - ox) * ix, b = (F[o + 3] - ox) * ix, t0 = Math.min(a, b), t1 = Math.max(a, b); a = (F[o + 1] - oy) * iy; b = (F[o + 4] - oy) * iy; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); a = (F[o + 2] - oz) * iz; b = (F[o + 5] - oz) * iz; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); if (t1 < Math.max(t0, 0) || t0 > best) continue;
      const r = J[q * 3 + 2]; if (r >= 0) { st[sp++] = r; st[sp++] = q + 1; continue; }
      for (let i = J[q * 3]; i < J[q * 3 + 1]; i++) { const p = id[i] * 9, e1x = L[p + 3] - L[p], e1y = L[p + 4] - L[p + 1], e1z = L[p + 5] - L[p + 2], e2x = L[p + 6] - L[p], e2y = L[p + 7] - L[p + 1], e2z = L[p + 8] - L[p + 2], hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz; if (which ? det < 1e-12 : det > -1e-12) continue; const f = 1 / det, sx = ox - L[p], sy = oy - L[p + 1], sz = oz - L[p + 2], u = f * (sx * hx + sy * hy + sz * hz); if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz); if (v < 0 || u + v > 1) continue; const t = f * (e2x * qx + e2y * qy + e2z * qz); if (t > 0 && t < best) { if (!which) return true; best = t; got = id[i]; HIT.t = t; } } } return which ? got : false; };
}
let sd = 7 + (isMainThread ? 0 : workerData.part * 9973); const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
const files = ['outside', 'cabin'].map(k => read(`${DIR}/${k}.glb`)), ALL = files.flatMap(q => q.P);
const tris = (L, set) => { const o = []; for (const p of L) for (let k = set ? p.near : 0, e = set ? p.I.length : p.near; k < e; k++) o.push(p.pos[p.I[k] * 3], p.pos[p.I[k] * 3 + 1], p.pos[p.I[k] * 3 + 2]); return Float32Array.from(o); };
if (isMainThread) {      // (shared out: every fourth triangle to each)
  const all = await Promise.all([...Array(PARTS)].map((_, part) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { dir: DIR, part } }); w.on('message', ok); w.on('error', no); })));
  const code = ALL.map((_, i) => all[0][i].map((v, k) => Math.max(...all.map(q => q[i][k]))));
  ALL.forEach((p, i) => { p.out = [0, 1].map(set => { const F = [], R = [], N = []; for (let k = set ? p.near : 0, e = set ? p.I.length : p.near; k < e; k += 3) { const v = code[i][k / 3]; (v === 2 ? F : v ? R : N).push(p.I[k], p.I[k + 1], p.I[k + 2]); } return [F, R, N]; }); });
} else { const OUT = ALL.map(p => new Uint8Array(p.I.length / 3)), some = b => b[0].map((v, c) => v + rnd() * (b[1][c] - v)), dir = () => { for (;;) { const d = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1], l = Math.hypot(...d); if (l > .01 && l < 1) return d.map(x => x / l + 1e-9); } };
for (const set of [0, 1]) {
  const isCab = p => p.file.endsWith('cabin.glb'), solid = ALL.filter(p => !CLEAR.test(p.mat)), from = L => { const T = tris(L, set), at = []; for (const p of L) for (let k = set ? p.near : 0, e = set ? p.I.length : p.near; k < e; k += 3) at.push([ALL.indexOf(p), k / 3]); return { T, at, hit: tree(T) }; };
  const S = from(solid.filter(p => !p.part)), D = from(solid.filter(p => /^(|door|aftdoor|bezel)$/.test(p.part))), M = from(solid.filter(p => !/^(|door|aftdoor|bezel)$/.test(p.part))), still = S.hit, shut = D.hit, own = {};
  // looks sent out from where a lens may stand: what each meets first is seen. From the cabin and the washroom, and from all round (at a point of the machine)
  const look = (q, o, d, code, far = Infinity) => { const i = q.hit(o[0], o[1], o[2], d[0], d[1], d[2], far, true); if (i < 0) return Infinity; const T = q.T, j = i * 9, e = [0, 1, 2].map(c => T[j + 3 + c] - T[j + c]), g = [0, 1, 2].map(c => T[j + 6 + c] - T[j + c]), t = HIT.t;
    if (d[0] * (e[1] * g[2] - e[2] * g[1]) + d[1] * (e[2] * g[0] - e[0] * g[2]) + d[2] * (e[0] * g[1] - e[1] * g[0]) < 0) { const [pi, k] = q.at[i], v = code(ALL[pi]); if (v > OUT[pi][k]) OUT[pi][k] = v; } return t; };
  for (let r = 0; r < RAYS / PARTS; r++) {
    if (!set) { const o = some(ROOM), d = dir(), t = look(D, o, d, () => 2); look(M, o, d, () => 2, t); if (r % 6 === 0) look(D, some(WASH), dir(), () => 1); }
    const a = some(ALL_IN), d = dir(), o = a.map((v, c) => v - d[c] * 14); look(S, o, d, () => 1); if (set) look(D, o, d, p => isCab(p) ? 2 : 1);
  }
  for (const [pi, p] of ALL.entries()) {
    const cab = isCab(p), a0 = set ? p.near : 0, a1 = set ? p.I.length : p.near, keep = /shade/.test(p.mat), hit = p.part ? own[p.part + cab] || (own[p.part + cab] = tree(tris(solid.filter(q => q.part === p.part && q.file === p.file), set))) : still, peek = cab && set, box = [ROOM, WASH];
    for (let k = a0; k < a1; k += 3) { if (k / 3 % PARTS !== workerData.part) continue;
      const T = [p.I[k], p.I[k + 1], p.I[k + 2]], V = T.map(i => [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]]), e = V[1].map((v, c) => v - V[0][c]), g = V[2].map((v, c) => v - V[0][c]), n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], l = Math.hypot(...n) || 1; n.forEach((v, c) => { n[c] = v / l; });
      let seen = keep || OUT[pi][k / 3] > 0, spec = OUT[pi][k / 3] === 2; const both = p.mat === 'smoked', W = [[1 / 3, 1 / 3], [.9, .05], [.05, .9], [.05, .05]], big = Math.min(6, Math.floor(Math.sqrt(l) / .06)); for (let i = 0; i < big * 4; i++) { let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } W.push([u, v]); }
      look: for (let i = 0; i < N2 && !(seen && (spec || i >= NS)); i++) for (const [u, v] of i < N1 ? W : W.slice(0, 4)) {
        let d = dir(), f = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (f < 0 && !both) { d = d.map(x => -x); f = -f; } const s = f < 0 ? -EPS : EPS, o = V[0].map((x, c) => x + e[c] * u + g[c] * v + n[c] * s);
        if (!seen && !hit(o[0], o[1], o[2], d[0], d[1], d[2])) seen = true;
        if (!spec && i < NS) {
          if (peek) spec = !shut(o[0], o[1], o[2], d[0], d[1], d[2]);
          else for (const b of cab && !seen ? box : [ROOM]) { const t = some(b).map((x, c) => x - o[c]), far = Math.hypot(...t); if ((both || t[0] * n[0] + t[1] * n[1] + t[2] * n[2] > 0) && !shut(o[0], o[1], o[2], t[0] / far + 1e-9, t[1] / far + 1e-9, t[2] / far + 1e-9, far)) { seen = true; if (b === ROOM) spec = true; } }
        }
        if (spec) seen = true; if (seen && spec) break look;
      }
      if (/^(blade|rotor)/.test(p.part)) spec = spec || seen && n[1] < .6;      // (it turns: from below every side of it comes round)
      OUT[pi][k / 3] = spec || (keep && !cab) ? 2 : seen || (set && !cab && (/^(blade|gear|wheel|tie|step|rotor|fan|rings)/.test(p.part) || /^(lacquer|sapphire|steelblue)$/.test(p.mat))) ? 1 : 0;      // (a shadow is thrown by the backs of the coarser ones: of what throws one, laHeliThrow, none is left out)
    }
  }
}
parentPort.postMessage(OUT); }
if (isMainThread) for (const q of files) {
  const { G, acc, P } = q, parts = [], views = [], accs = [], pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4)]), cab = q.f.endsWith('cabin.glb'); let len = 0, w0 = 0, w1 = 0, n0 = 0, n1 = 0, sp = 0, pk = 0; const was = fs.statSync(q.f).size;
  const add = (buf, a, v) => { buf = pad(buf); views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(v.byteStride ? { byteStride: v.byteStride } : {}), target: v.target }); parts.push(buf); len += buf.length; accs.push({ ...a, byteOffset: 0, bufferView: views.length - 1 }); return accs.length - 1; };
  for (const p of P) {
    const [[a, b, n], [c, d, m]] = p.out; w0 += p.near / 3; w1 += (p.I.length - p.near) / 3; let J = [...a, ...b, ...c, ...d, ...n, ...m];
    n0 += (a.length + b.length) / 3; n1 += (c.length + d.length) / 3; sp += a.length / 3; pk += c.length / 3; const id = new Map(), keep = []; J = J.map(i => { if (!id.has(i)) { id.set(i, keep.length); keep.push(i); } return id.get(i); });
    for (const k in p.pr.attributes) { const x = acc(p.pr.attributes[k]), lim = k === 'POSITION' ? (() => { const L = [9e9, 9e9, 9e9], H = [-9e9, -9e9, -9e9]; for (const i of keep) for (let j = 0; j < 3; j++) { const v = x.buf.readFloatLE(i * x.w + j * 4); L[j] = Math.min(L[j], v); H[j] = Math.max(H[j], v); } return { min: L, max: H }; })() : {}; p.pr.attributes[k] = add(Buffer.concat(keep.map(i => x.buf.subarray(i * x.w, (i + 1) * x.w))), { ...x.a, count: keep.length, ...lim }, x.v); }
    const wide = keep.length > 65535, x = Buffer.alloc(J.length * (wide ? 4 : 2)); J.forEach((v, i) => (wide ? x.writeUInt32LE(v, i * 4) : x.writeUInt16LE(v, i * 2))); p.pr.indices = add(x, { componentType: wide ? 5125 : 5123, count: J.length, type: 'SCALAR' }, { target: 34963 });
    p.mesh.extras = { ...(p.mesh.extras || {}), near: a.length + b.length, drawn: J.length - n.length - m.length, hid: n.length, seen: a.length, ...(cab ? { peek: c.length } : {}) };
  }
  G.accessors = accs; G.bufferViews = views; G.buffers = [{ byteLength: len }]; G.asset.extras = { ...(G.asset.extras || {}), unseen: 1 };
  let j = Buffer.from(JSON.stringify(G)); j = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]); const h = Buffer.alloc(20), t = Buffer.alloc(8); h.write('glTF'); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + len, 8); h.writeUInt32LE(j.length, 12); h.write('JSON', 16); t.writeUInt32LE(len, 0); t.write('BIN\0', 4); fs.writeFileSync(q.f, Buffer.concat([h, j, t, ...parts]));
  console.log(q.f.split('/').pop(), 'near', w0, '->', n0, 'standing off', w1, '->', n1, 'seen from the cabin', sp, 'through the glass', cab ? pk : '-', (was / 1048576).toFixed(2), '->', (fs.statSync(q.f).size / 1048576).toFixed(2), 'MB');
}
