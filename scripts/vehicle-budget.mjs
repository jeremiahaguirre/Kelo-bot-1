// What a vehicle's file costs to draw, brought down without a visible change (LOOK-6; the recipe is in .claude/handoffs/fix-vehicle-looks.md).
//   node scripts/vehicle-budget.mjs <file.glb> ...        (tools/blender/vehicles/look.py finish() runs it at the end of every build)
//   1. Triangles nobody can see are left out: from every one, rays go out over the whole half sphere; a triangle whose every ray
//      meets another face of the same moving part within REACH is shut in (the bottom of a box on a plate, a bolt's back).
//      And only fronts are drawn: a face whose back can be seen from outside (a thin sheet) gets a face of its own for it, all the
//      rest is closed, so the graphics card need not draw the insides (`front` in the extras; js/vehiclebudget.js).
//   2. FAR: plainer lists of triangles over the same corners, for further off (js/vehiclebudget.js picks one by the size on the
//      screen). No corner strays more than FAR_ERR of a screen dot at the nearest distance a list is used at.
//      FINE: one more, below 72 dots a metre, written last (finer(); FINE=1 gives it to a finished file, no Blender needed).
//   3. CAST: the shadow is drawn from the same lists, and only from the shapes that reach the light and stand off what is under
//      them: those come first in the list, the file says how many.
// Kept in the primitive's extras: cast (of the near list), far: [{ view, n, cast }] (numbers of corners; view -1: nothing, -2: the near list again, else the steps from one corner to the next, packed
// by packList; js/vehiclebudget.js reads them). Other readers of the file never see them.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MeshoptSimplifier as S } from 'meshoptimizer';
const { read, shapes, loose } = createRequire(import.meta.url)('../tests/machine-attach.js');

export const FAR = [36, 16, 7];                 // dots a metre at which each list begins
export const FINE = 72;                        // and one between the near list and those, for the picture alone (finer())
const FAR_ERR = 0.4;                            // of a dot
export const CAST = [{ least: 0.012, stand: 0.006 }, { least: 0.03, stand: 0.02 }, { least: 0.08, stand: 0.06 }];   // metres: the near list, FAR 0, FAR 1
const SHEEN = { 'excavator.glb': /^paint_/ }, SHEEN_BY = +process.env.SHEEN || 4;   // painted panels whose light may not wander: how a face is turned counts this many times over (its engine cover went blotchy at 20 m on Low)
const WHOLE = /^(fabric_|load_tape)/, THIN = /^(hull_|deck_orange|coaming)/;            // skins with something a few millimetres behind or on them: left whole, or a quarter of that
const UNDER = Number(process.env.UNDER || -2);        // nobody looks at a street car from lower than this (the sine of the angle); -2: from everywhere; BACKS=0: a skin another part closes, no backs
const REACH = 0.6, DIRS = 72, CLEAR = /glass|^bits$|water|flame/;

const COMP = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
export function readGlb(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12); return { J: JSON.parse(b.subarray(20, 20 + n)), D: b.subarray(28 + n) };
}
export function accessor({ J, D }, i) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = COMP[a.componentType], k = SIZE[a.type], z = T.BYTES_PER_ELEMENT, at = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || z * k, out = new T(a.count * k), dv = new DataView(D.buffer, D.byteOffset);
  const get = { 5120: 'getInt8', 5121: 'getUint8', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType];
  for (let q = 0; q < a.count; q++) for (let c = 0; c < k; c++) out[q * k + c] = dv[get](at + q * st + c * z, true);
  return out;
}

// --- a tree of boxes over triangles; blocked(): does a ray of this length meet any triangle that is on? ----------------
class Tree {
  constructor(T) { // T: Float64Array of 9 a triangle
    this.T = T; this.n = T.length / 9; this.on = new Uint8Array(this.n).fill(1); this.order = Uint32Array.from({ length: this.n }, (_, i) => i); this.nodes = [];
    const mid = i => [0, 1, 2].map(c => (T[i * 9 + c] + T[i * 9 + 3 + c] + T[i * 9 + 6 + c]) / 3), M = Array.from({ length: this.n }, (_, i) => mid(i));
    const build = (lo, hi) => {
      const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let q = lo; q < hi; q++) for (let k = 0; k < 9; k++) { const v = T[this.order[q] * 9 + k], c = k % 3; if (v < b[c]) b[c] = v; if (v > b[c + 3]) b[c + 3] = v; }
      const id = this.nodes.push({ b, lo, hi, l: -1, r: -1 }) - 1; if (hi - lo <= 4) return id;
      const s = [b[3] - b[0], b[4] - b[1], b[5] - b[2]], ax = s.indexOf(Math.max(...s)); this.order.subarray(lo, hi).sort((x, y) => M[x][ax] - M[y][ax]); const m = (lo + hi) >> 1;
      const l = build(lo, m), r = build(m, hi); this.nodes[id].l = l; this.nodes[id].r = r; return id;
    };
    if (this.n) build(0, this.n); this.stack = new Int32Array(256); const m = this.nodes.length; this.B = new Float64Array(m * 6); this.K = new Int32Array(m * 2);   // (K: the two below, or -1 - first and how many)
    this.nodes.forEach((N, q) => { this.B.set(N.b, q * 6); if (N.l >= 0) { this.K[q * 2] = N.l; this.K[q * 2 + 1] = N.r; } else { this.K[q * 2] = -1 - N.lo; this.K[q * 2 + 1] = N.hi - N.lo; } }); this.last = -1;
    this.E = new Float64Array(this.n * 6); for (let i = 0; i < this.n; i++) for (let c = 0; c < 3; c++) { this.E[i * 6 + c] = T[i * 9 + 3 + c] - T[i * 9 + c]; this.E[i * 6 + 3 + c] = T[i * 9 + 6 + c] - T[i * 9 + c]; }
  }
  meets(i, ox, oy, oz, dx, dy, dz, far) {
    const { T, E } = this, k = i * 9, e = i * 6, ax = E[e], ay = E[e + 1], az = E[e + 2], bx = E[e + 3], by = E[e + 4], bz = E[e + 5], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det < 1e-14 && det > -1e-14) return false;
    const f = 1 / det, sx = ox - T[k], sy = oy - T[k + 1], sz = oz - T[k + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) return false;
    const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) return false;
    const t = (bx * qx + by * qy + bz * qz) * f; return t > 1e-6 && t < far;
  }
  enters(q, ox, oy, oz, ix, iy, iz, far) { // how far off its box begins, or -1
    const B = this.B, b = q * 6, x0 = (B[b] - ox) * ix, x1 = (B[b + 3] - ox) * ix, y0 = (B[b + 1] - oy) * iy, y1 = (B[b + 4] - oy) * iy, z0 = (B[b + 2] - oz) * iz, z1 = (B[b + 5] - oz) * iz;
    const a = Math.max(x0 < x1 ? x0 : x1, y0 < y1 ? y0 : y1, z0 < z1 ? z0 : z1, 0), c = Math.min(x0 < x1 ? x1 : x0, y0 < y1 ? y1 : y0, z0 < z1 ? z1 : z0); return c >= a - 1e-9 && a <= far ? a : -1;
  }
  blocked(ox, oy, oz, dx, dy, dz, far, skip) { // skip(i): not this triangle
    if (!this.n) return false; const { K, order, stack, on } = this;
    if (this.last >= 0 && on[this.last] && !skip(this.last) && this.meets(this.last, ox, oy, oz, dx, dy, dz, far)) return true;   // (the one before stopped at it too, most often)
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; if (this.enters(0, ox, oy, oz, ix, iy, iz, far) < 0) return false; let sp = 0; stack[sp++] = 0;
    while (sp) {
      const q = stack[--sp], l = K[q * 2], r = K[q * 2 + 1];
      if (l < 0) { for (let w = -1 - l, e = w + r; w < e; w++) { const i = order[w]; if (on[i] && !skip(i) && this.meets(i, ox, oy, oz, dx, dy, dz, far)) { this.last = i; return true; } } continue; }
      const a = this.enters(l, ox, oy, oz, ix, iy, iz, far), b = this.enters(r, ox, oy, oz, ix, iy, iz, far);
      if (a >= 0 && b >= 0) { if (a < b) { stack[sp++] = r; stack[sp++] = l; } else { stack[sp++] = l; stack[sp++] = r; } } else if (a >= 0) stack[sp++] = l; else if (b >= 0) stack[sp++] = r;
    }
    return false;
  }
}
const SPHERE = Array.from({ length: DIRS * 2 }, (_, i) => { const y = 1 - (i + .5) / DIRS, r = Math.sqrt(1 - y * y), a = i * 2.399963; return [r * Math.cos(a) + 1e-7, y + 1e-7, r * Math.sin(a) + 1e-7]; });

// Points spread over a triangle: its middle, near its corners, and more on a big one
function spots(t) {
  const L = Math.max(Math.hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]), Math.hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]), Math.hypot(t[6] - t[3], t[7] - t[4], t[8] - t[5])), n = Math.min(26, Math.max(2, Math.ceil(L / 0.045))), out = [];   // (a wide plate may show through a slit of two centimetres only)
  for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) { let u = i / n, v = j / n, w = 1 - u - v; u = u * .94 + .02; v = v * .94 + .02; w = 1 - u - v; out.push([0, 1, 2].map(c => t[c] * w + t[3 + c] * u + t[6 + c] * v)); }
  return out;
}
// Corner numbers as steps from the one before, folded to positive, seven bits a byte
export function packList(L) { const o = []; let was = 0; for (const i of L) { let d = i - was; was = i; d = d < 0 ? -2 * d - 1 : 2 * d; while (d > 127) { o.push(d & 127 | 128); d >>= 7; } o.push(d); } return Buffer.from(o); }
const area = (L, P) => { let s = 0; for (let t = 0; t < L.length; t += 3) { const [a, b, c] = [L[t] * 3, L[t + 1] * 3, L[t + 2] * 3], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; s += Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 2; } return s; };
// The pieces a list of triangles falls into (corners at one place are one corner)
function pieces(I, P) {
  const R = S.generatePositionRemap(P, 3), par = Int32Array.from({ length: P.length / 3 }, (_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (let t = 0; t < I.length; t += 3) { const a = f(R[I[t]]); par[f(R[I[t + 1]])] = a; par[f(R[I[t + 2]])] = f(a); }
  return Array.from({ length: I.length / 3 }, (_, t) => f(R[I[t * 3]]));
}
const mul = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function matrixOf(n) {
  if (n.matrix) return n.matrix; const [x, y, z] = n.translation || [0, 0, 0], [a, b, c, w] = n.rotation || [0, 0, 0, 1], [i, j, k] = n.scale || [1, 1, 1];
  return [(1 - 2 * (b * b + c * c)) * i, 2 * (a * b + c * w) * i, 2 * (a * c - b * w) * i, 0, 2 * (a * b - c * w) * j, (1 - 2 * (a * a + c * c)) * j, 2 * (b * c + a * w) * j, 0, 2 * (a * c + b * w) * k, 2 * (b * c - a * w) * k, (1 - 2 * (a * a + b * b)) * k, 0, x, y, z, 1];
}

const at4 = (M, x, y, z) => [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]];
function worldOf(J, i) { // of the part a mesh node hangs on
  const up = c => J.nodes.findIndex(n => (n.children || []).includes(c)); let M = matrixOf({}), n = up(i); while (n >= 0) { M = mul(matrixOf(J.nodes[n]), M); n = up(n); } return M;
}
// Loose parts of a file as boxes in metres (only those that hung on before are looked for)
const looseIn = file => loose(shapes(read(file)));
export async function budget(file, opts = {}) {
  const was = fs.readFileSync(file), before = opts.keepAll ? [] : looseIn(file), out = opts.out || file; let r = await budgetOnce(file, opts);
  if (opts.keepAll) return r;
  for (let joints = [], turn = 0; turn < 4; turn++) {
    const S0 = shapes(read(out)), now = loose(S0); if (now.length <= before.length) return r;
    for (const g of now) if (!before.some(b => b.n === g.n && b.at.every((v, c) => Math.abs(v - g.at[c]) <= 2))) joints.push(...S0.filter(s => g.names.has(s)).map(s => ({ lo: s.lo, hi: s.hi })));
    // (the last way out: a file that had loose parts before keeps every face)
    const tmp = out + '.was.glb'; fs.writeFileSync(tmp, was); try { r = await budgetOnce(tmp, { ...opts, out, joints, whole: turn === 2 }); } finally { fs.unlinkSync(tmp); }
  }
  throw new Error(path.basename(file) + ': parts come loose: ' + looseIn(out).map(l => l.name + ' ' + l.at).join('; '));
}
async function budgetOnce(file, opts) {
  await S.ready;
  const G = readGlb(file), { J } = G, geo = new Map();   // one entry a primitive's own shape (wheels share theirs)
  // moving parts: a node that is not a mesh, with the meshes that hang on it (js/vehicleglb.js hangs them the same way)
  const parts = []; J.nodes.forEach((n, i) => { const kids = (n.children || []).filter(c => 'mesh' in J.nodes[c]); if (kids.length) parts.push(kids); });
  const keyOf = p => [p.attributes.POSITION, p.indices].join(); let had = 0, seenAll = 0;
  for (const kids of parts) {
    const list = []; // every primitive of the part, in the part's frame
    for (const c of kids) for (const p of J.meshes[J.nodes[c].mesh].primitives) {
      const k = keyOf(p); if (!geo.has(k)) geo.set(k, { p, P: accessor(G, p.attributes.POSITION), I: Uint32Array.from(accessor(G, p.indices)), N: p.attributes.NORMAL === undefined ? null : accessor(G, p.attributes.NORMAL), name: (J.materials[p.material] || {}).name || '', done: false });
      list.push({ g: geo.get(k), M: matrixOf(J.nodes[c]), prim: p });
    }
    if (list.every(l => l.g.done)) continue;
    const tris = [], own = []; list.forEach((l, li) => { const { P, I } = l.g, M = l.M, q = i => { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; return [M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]]; }; l.from = own.length; for (let t = 0; t < I.length; t += 3) { tris.push(...q(I[t]), ...q(I[t + 1]), ...q(I[t + 2])); own.push(li); } });
    const T = Float64Array.from(tris), opaque = list.map(l => !(CLEAR.test(l.g.name) || (J.materials[l.prim.material] || {}).alphaMode === 'BLEND')), tree = new Tree(T); for (let i = 0; i < own.length; i++) if (!opaque[own[i]]) tree.on[i] = 0;
    // 1. seen at all?
    const seen = new Uint8Array(own.length);   // 1 its front, 2 its back
    for (let i = 0; i < own.length; i++) {
      const t = T.subarray(i * 9, i * 9 + 9), nx = (t[4] - t[1]) * (t[8] - t[2]) - (t[5] - t[2]) * (t[7] - t[1]), ny = (t[5] - t[2]) * (t[6] - t[0]) - (t[3] - t[0]) * (t[8] - t[2]), nz = (t[3] - t[0]) * (t[7] - t[1]) - (t[4] - t[1]) * (t[6] - t[0]), l = Math.hypot(nx, ny, nz); if (l < 1e-12) continue;   // (no surface at all)
      const same = j => j === i; let nb = 0, all = 0;
      const at = spots(t), every = Math.max(1, Math.floor(at.length / 24));   // (many points on a big face: each takes its share of the directions)
      hunt: for (let q = 0; q < at.length; q++) for (let w = q % every; w < SPHERE.length; w += every) { const s = at[q], d = SPHERE[w], f = (d[0] * nx + d[1] * ny + d[2] * nz) / l, side = f > 0 ? 1 : 2; if (side === 2 && process.env.BACKS === '0' || d[1] < UNDER || Math.abs(f) < 0.05 || seen[i] & side) continue; const o = Math.sign(f) * 4e-4 / l; if (!tree.blocked(s[0] + nx * o, s[1] + ny * o, s[2] + nz * o, d[0], d[1], d[2], side === 1 ? REACH : 50, same)) { if (side === 2 && process.env.HIST) { nb++; continue; } seen[i] |= side; if (seen[i] === 3) break hunt; } }
      if (nb) { seen[i] |= 2; (globalThis.H = globalThis.H || []).push([nb, l / 2, list[own[i]].g.name, seen[i]]); }
    }
    // (and where a joint is made of faces nobody sees, they stay: every part must still hold on to the next, tests/vehicle-holds.test.js)
    if (opts.whole) seen.forEach((v, i) => { if (!v) seen[i] = 1; });
    if (opts.joints) { const W = worldOf(J, kids[0]); for (let i = 0; i < own.length; i++) if (!seen[i] && opaque[own[i]]) { const p = [0, 1, 2].map(v => at4(W, T[i * 9 + v * 3], T[i * 9 + v * 3 + 1], T[i * 9 + v * 3 + 2])); if (opts.joints.some(b => [0, 1, 2].every(c => Math.min(p[0][c], p[1][c], p[2][c]) <= b.hi[c] + 0.004 && Math.max(p[0][c], p[1][c], p[2][c]) >= b.lo[c] - 0.004))) seen[i] = 1; } }
    // 3a. which pieces throw a shadow of their own: small ones first, each held against those still there
    const piece = new Array(own.length), box = new Map(); list.forEach((l, li) => { pieces(l.g.I, l.g.P).forEach((c, t) => { piece[l.from + t] = li + ':' + c; }); });
    piece.forEach((k, i) => { let b = box.get(k); if (!b) box.set(k, b = { t: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); b.t.push(i); for (let c = 0; c < 9; c++) { b.lo[c % 3] = Math.min(b.lo[c % 3], T[i * 9 + c]); b.hi[c % 3] = Math.max(b.hi[c % 3], T[i * 9 + c]); } });
    const order = [...box.entries()].map(([k, b]) => { const e = [0, 1, 2].map(c => b.hi[c] - b.lo[c]).sort((a, z) => z - a); b.mid = e[1]; b.size = Math.min(e[1] * 10, Math.sqrt(e[0] * e[1])); return { k, b, size: b.size, all: e[0] * e[1] }; }).sort((a, z) => a.all - z.all);
    const casts = CAST.map(C => {
      for (let i = 0; i < own.length; i++) tree.on[i] = opaque[own[i]] ? 1 : 0; const keep = new Uint8Array(own.length);
      for (const o of order) {
        const drop = () => o.b.t.forEach(i => { tree.on[i] = 0; }); if (!opaque[own[o.b.t[0]]]) continue; if (o.size < C.least) { drop(); continue; }
        const mine = i => piece[i] === o.k, pts = []; const step = Math.max(1, Math.floor(o.b.t.length / 30)); for (let q = 0; q < o.b.t.length; q += step) { const t = T.subarray(o.b.t[q] * 9, o.b.t[q] * 9 + 9); pts.push([0, 1, 2].map(c => (t[c] + t[c + 3] + t[c + 6]) / 3)); if (o.b.t.length < 60) for (let v = 0; v < 3; v++) pts.push([0, 1, 2].map(c => t[v * 3 + c] * .96 + pts[pts.length - 1][c] * .04)); }
        let throws = false; look: for (const s of pts) for (const d of SPHERE) { if (d[1] < 0.1) continue; if (!tree.blocked(...s, ...d, 50, mine) && !tree.blocked(...s, -d[0], -d[1], -d[2], C.stand, mine)) { throws = true; break look; } }
        if (throws) o.b.t.forEach(i => { keep[i] = 1; }); else drop();
      }
      return keep;
    });
    list.forEach((l, li) => {
      const g = l.g; if (g.done) return; g.done = true; const n = g.I.length / 3, pick = f => { const o = []; for (let t = 0; t < n; t++) if (f(l.from + t)) o.push(g.I[t * 3], g.I[t * 3 + 1], g.I[t * 3 + 2]); return Uint32Array.from(o); };
      had += n; g.near = opts.keepAll ? g.I : pick(i => seen[i] || !opaque[li]); seenAll += g.near.length / 3;
      // (its back: the same three corners the other way round, with their normals turned. Behind the others, so they stay as they were)
      if (opaque[li] && g.N && !opts.keepAll) {
        const k0 = g.N.length / (g.P.length / 3), turned = new Map(), add = [], extra = [], base = g.P.length / 3, only = new Set();
        const twin = i => { if (!turned.has(i)) { turned.set(i, base + extra.length); extra.push(i); } return turned.get(i); };
        for (let t = 0; t < n; t++) if (seen[l.from + t] & 2) { add.push(twin(g.I[t * 3]), twin(g.I[t * 3 + 2]), twin(g.I[t * 3 + 1])); if (!(seen[l.from + t] & 1)) only.add(t); g.backs = (g.backs || 0) + 1; }
        g.near = Uint32Array.from([...pick(i => seen[i] & 1), ...add]); g.front = true; g.extra = extra;
        const P = new Float32Array(g.P.length + extra.length * 3), N = new g.N.constructor(g.N.length + extra.length * k0); P.set(g.P); N.set(g.N);
        extra.forEach((i, q) => { for (let c = 0; c < 3; c++) { P[(base + q) * 3 + c] = g.P[i * 3 + c]; N[(base + q) * k0 + c] = -g.N[i * k0 + c]; } }); g.P0 = g.P; g.P = P; g.N = N;
      }
      const turn = (SHEEN[path.basename(file).replace('.was.glb', '')] || /^$/).test(g.name) ? SHEEN_BY : 1, W = g.N ? Float32Array.from(g.N, (v, i) => v / (g.N instanceof Float32Array ? 1 : 127)) : null, k = g.N ? g.N.length / (g.P.length / 3) : 3;
      // (piece by piece: thin wires close together make a surface, so none goes while it covers a dot, and none is bent by more than a third of
      // its thickness)
      const of = new Map(); for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) of.set(g.I[t * 3 + v], l.from + t); if (g.extra) g.extra.forEach((i, q) => of.set(g.P0.length / 3 + q, of.get(i)));
      const by = new Map(); for (let t = 0; t < g.near.length; t += 3) { const c = piece[of.get(g.near[t])]; if (!by.has(c)) by.set(c, []); by.get(c).push(g.near[t], g.near[t + 1], g.near[t + 2]); }
      let from = [...by].map(([c, L]) => [box.get(c), Uint32Array.from(L)]);
      g.far = FAR.map(p => {
        if (WHOLE.test(g.name)) return g.near;
        from = from.filter(([b]) => b.size * p >= 1).map(([b, L]) => { const e = Math.min(FAR_ERR / p * (THIN.test(g.name) ? 0.25 : 1), b.mid * 0.35), F = ['ErrorAbsolute', 'Permissive', 'Sparse']; if (L.length <= 6) return [b, L]; const less = e => (W ? S.simplifyWithAttributes(L, g.P, 3, W, k, [e * turn, e * turn, e * turn].slice(0, k), null, 0, e, F)[0] : S.simplify(L, g.P, 3, 0, e, F)[0]);
          // (still as much surface as before? A thin wire can fold up into nothing)
          const all = area(L, g.P); for (const d of [e, e / 3, e / 9]) { const Q = less(d); if (area(Q, g.P) > all * 0.55) return [b, Q]; } return [b, L]; });
        const o = []; for (const [, L] of from) for (const i of L) o.push(i); return o;
      });
      // (whose shapes throw a shadow come first, a back only where its front is not there too, each part of the list in the order the graphics card likes)
      const split = (L, q) => { const yes = [], no = []; for (let t = 0; t < L.length; t += 3) (q < CAST.length && casts[q][of.get(L[t])] && !(g.P0 && L[t] >= g.P0.length / 3 && seen[of.get(L[t])] & 1) ? yes : no).push(L[t], L[t + 1], L[t + 2]); return { L: [...yes, ...no], cast: yes.length }; };
      g.far = g.far.map((L, q) => split(L, q + 1)); const N0 = split(g.near, 0); g.near = Uint32Array.from(N0.L); g.cast = N0.cast;
    });
  }
  // --- written again: the corners still used, and the lists behind them
  const out = [], views = [], accs = [], done = new Map(); let len = 0;
  const same = new Map();   // (the same bytes, the wheels of one axle and the next, are written once)
  const put = (buf, target, stride) => { const key = target + ':' + stride + ':' + buf.toString('latin1'); if (same.has(key)) return same.get(key); same.set(key, views.length); while (len % 4) { out.push(Buffer.alloc(1)); len++; } views.push({ buffer: 0, byteOffset: len, byteLength: buf.length, ...(target ? { target } : {}), ...(stride ? { byteStride: stride } : {}) }); out.push(buf); len += buf.length; return views.length - 1; };
  const bytes = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength), move = i => { const k = 'a' + i; if (!done.has(k)) { const a = J.accessors[i]; accs.push({ ...a, byteOffset: 0, bufferView: put(bytes(accessor(G, i))) }); done.set(k, accs.length - 1); } return done.get(k); };
  const sum = { near: 0, backs: 0, far: FAR.map(() => 0), cast: CAST.map(() => 0) };
  for (const m of J.meshes) m.primitives = m.primitives.filter(p => { const g = geo.get(keyOf(p)); return !g || g.near.length; });
  for (const m of J.meshes) for (const p of m.primitives) {
    const k = keyOf(p), g = geo.get(k); if (!g) { for (const n in p.attributes) p.attributes[n] = move(p.attributes[n]); p.indices = move(p.indices); continue; }
    if (!done.has(k)) {
      const at = new Int32Array(g.P.length / 3).fill(-1); let n = 0; for (const L of [g.near]) for (const i of L) if (at[i] < 0) at[i] = n++;
      const attributes = {}; for (const a in p.attributes) { const A = J.accessors[p.attributes[a]], raw = accessor(G, p.attributes[a]), c = SIZE[A.type], d = a === 'POSITION' ? g.P : a === 'NORMAL' ? g.N : g.extra ? raw.constructor.from([...raw, ...g.extra.flatMap(i => [...raw.subarray(i * c, i * c + c)])]) : raw, pad = d.BYTES_PER_ELEMENT * c % 4 ? 4 : 0, w = pad ? pad / d.BYTES_PER_ELEMENT : c, o = new d.constructor(n * w); for (let i = 0; i < at.length; i++) if (at[i] >= 0) for (let q = 0; q < c; q++) o[at[i] * w + q] = d[i * c + q];
        const B = { ...A, bufferView: put(bytes(o), 34962, pad || undefined), byteOffset: 0, count: n }; if (a === 'POSITION') { B.min = [0, 1, 2].map(q => { let v = 1e9; for (let i = q; i < o.length; i += 3) v = Math.min(v, o[i]); return v; }); B.max = [0, 1, 2].map(q => { let v = -1e9; for (let i = q; i < o.length; i += 3) v = Math.max(v, o[i]); return v; }); } delete B.sparse; accs.push(B); attributes[a] = accs.length - 1; }
      const list = L => { const o = (n < 65535 ? Uint16Array : Uint32Array).from(L, i => at[i]); accs.push({ bufferView: put(bytes(o), 34963), componentType: n < 65535 ? 5123 : 5125, count: o.length, type: 'SCALAR' }); return accs.length - 1; };
      const extras = { ...(g.front ? { front: true } : {}), cast: g.cast, far: g.far.map(({ L, cast }) => ({ view: WHOLE.test(g.name) ? -2 : L.length ? put(packList(L.map(i => at[i]))) : -1, n: L.length, cast })) }; done.set(k, { attributes, indices: list(g.near), extras });
    }
    const r = done.get(k); p.attributes = { ...r.attributes }; p.indices = r.indices; p.extras = r.extras; sum.near += g.near.length / 3; sum.backs += g.backs || 0; g.far.forEach(({ L, cast }, i) => { sum.far[i] += L.length / 3; if (i + 1 < CAST.length) sum.cast[i + 1] += cast / 3; }); sum.cast[0] += g.cast / 3;
  }
  while (len % 4) { out.push(Buffer.alloc(1)); len++; }
  J.accessors = accs; J.bufferViews = views; J.buffers = [{ byteLength: len }]; const j = Buffer.from(JSON.stringify(J)), jp = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]), h = Buffer.alloc(20), h2 = Buffer.alloc(8);
  h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jp.length + len, 8); h.writeUInt32LE(jp.length, 12); h.write('JSON', 16); h2.writeUInt32LE(len, 0); h2.write('BIN\0', 4);
  fs.writeFileSync(opts.out || file, Buffer.concat([h, jp, h2, ...out]));
  return { had, seen: seenAll, ...sum, kb: Math.round((28 + jp.length + len) / 1024) };
}
// The list between: worked out from the finished file, so a file that has the others already can be given it alone (FINE=1). The
// dearest shapes first, as far as the file may grow.
export async function finer(file, most = 556) {
  await S.ready; const G = readGlb(file), { J } = G, add = [], seen = new Map(), all = [], sum = { near: 0, fine: 0 }; let len = G.D.length;
  for (const m of J.meshes) for (const p of m.primitives) if (p.extras && p.extras.far) { delete p.extras.fine; const k = p.attributes.POSITION + ':' + p.indices; if (!seen.has(k)) { seen.set(k, []); all.push(k); } seen.get(k).push(p); }
  // (an old one goes out: it was written last)
  if (J.asset.extras && J.asset.extras.fine) { const { views, bytes } = J.asset.extras.fine; J.bufferViews.length = views; len = bytes; G.D = G.D.subarray(0, len); delete J.asset.extras.fine; }
  const from = { views: J.bufferViews.length, bytes: len }, jobs = all.map(k => { const p = seen.get(k)[0], I = Uint32Array.from(accessor(G, p.indices)); return { k, p, I }; }).sort((a, z) => z.I.length - a.I.length); let room = most * 1024 - 28 - Buffer.byteLength(JSON.stringify(J)) - len;
  for (const { k, p, I } of jobs) {
    sum.near += I.length / 3; const name = (J.materials[p.material] || {}).name || ''; if (WHOLE.test(name) || I.length < 90) { sum.fine += I.length / 3; continue; }
    const P = accessor(G, p.attributes.POSITION), N = p.attributes.NORMAL === undefined ? null : accessor(G, p.attributes.NORMAL), W = N && Float32Array.from(N, v => v / (N instanceof Float32Array ? 1 : 127)), c = pieces(I, P), by = new Map(), out = [];
    c.forEach((q, t) => { if (!by.has(q)) by.set(q, []); by.get(q).push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); });
    for (const l of by.values()) {
      const L = Uint32Array.from(l), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const i of L) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i * 3 + a]); hi[a] = Math.max(hi[a], P[i * 3 + a]); }
      // (none bent by more than a fifth of its thickness: a tread strip stands 5 mm proud of its plate and must not sink into it)
      const e = [0, 1, 2].map(a => hi[a] - lo[a]).sort((a, z) => z - a); if (Math.min(e[1] * 10, Math.sqrt(e[0] * e[1])) * FINE < 1) continue;
      let Q = L; if (L.length > 6) { const all = area(L, P), E = Math.min(FAR_ERR / FINE * (THIN.test(name) ? 0.25 : 1), e[1] * 0.35, Math.max(e[2] * 0.2, 0.0005)), F = ['ErrorAbsolute', 'Permissive', 'Sparse']; for (const d of [E, E / 3]) { const q = W ? S.simplifyWithAttributes(L, P, 3, W, 3, [d, d, d], null, 0, d, F)[0] : S.simplify(L, P, 3, 0, d, F)[0]; if (area(q, P) > all * 0.8) { Q = q; break; } } }
      for (const i of Q) out.push(i);
    }
    const b = packList(out); if (out.length > I.length * 0.92 || b.length + 160 > room) { sum.fine += I.length / 3; continue; }
    room -= b.length + 160; sum.fine += out.length / 3; J.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: b.length }); add.push(b); len += b.length; for (const q of seen.get(k)) q.extras.fine = { view: J.bufferViews.length - 1, n: out.length };
  }
  if (add.length) J.asset.extras = { ...J.asset.extras, fine: from }; const pad = (4 - len % 4) % 4; len += pad; J.buffers = [{ byteLength: len }];
  const j = Buffer.from(JSON.stringify(J)), jp = Buffer.concat([j, Buffer.alloc((4 - j.length % 4) % 4, 32)]), h = Buffer.alloc(20), h2 = Buffer.alloc(8); h.write('glTF', 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + jp.length + len, 8); h.writeUInt32LE(jp.length, 12); h.write('JSON', 16); h2.writeUInt32LE(len, 0); h2.write('BIN\0', 4);
  fs.writeFileSync(file, Buffer.concat([h, jp, h2, G.D, ...add, Buffer.alloc(pad)])); return { ...sum, kb: Math.round((28 + jp.length + len) / 1024) };
}
if (process.env.FINE) { for (const f of process.argv.slice(2)) { const r = await finer(f); console.log(`FINE ${path.basename(f)}: near ${r.near}, below ${FINE} dots a metre ${r.fine}, ${r.kb} KB`); } process.exit(0); }
if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) for (const f of process.argv.slice(2)) { const t = Date.now(), r = await budget(f, process.env.OUT ? { out: path.join(process.env.OUT, path.basename(f)) } : {}), q = await finer(process.env.OUT ? path.join(process.env.OUT, path.basename(f)) : f); console.log(`BUDGET ${path.basename(f)}: shapes ${r.had} -> seen ${r.seen}; drawn near ${r.near} (${r.backs} for backs), ${q.fine} below ${FINE}, far ${r.far.join(' / ')}, shadow ${r.cast.join(' / ')} triangles; ${q.kb} KB (${Date.now() - t} ms)`); }
