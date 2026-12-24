'use strict';
// Does every part of a machine hold on to the next one? The connected shapes of a Workshop model's file (.glb), joined where their
// surfaces cross or come within TOUCH, or where one lies inside the other; every group of joined shapes has to reach the floor (or hang on
// what `held` names). By hand: node tests/machine-attach.js [files]
const fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three');
const TOUCH = 0.002;   // metres
function read(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + n).toString()), bin = b.slice(28 + n);
  const T = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], A = T[a.componentType], k = a.type === 'VEC3' ? 3 : a.type === 'VEC2' ? 2 : 1, off = (v.byteOffset || 0) + (a.byteOffset || 0); return new A(bin.buffer.slice(bin.byteOffset + off, bin.byteOffset + off + a.count * k * A.BYTES_PER_ELEMENT)); };
  const objs = J.nodes.map(d => { const o = new THREE.Group(); o.name = d.name || ''; if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); o.prims = d.mesh === undefined ? [] : J.meshes[d.mesh].primitives.map(p => ({ P: acc(p.attributes.POSITION), I: p.indices === undefined ? null : acc(p.indices), mat: p.material === undefined ? '' : J.materials[p.material].name })); return o; });
  const root = new THREE.Group(); J.nodes.forEach((d, i) => (d.children || []).forEach(c => objs[i].add(objs[c]))); objs.forEach(o => { if (!o.parent) root.add(o); }); return root;
}
// pose(root): moves its nodes, or place(name, vector): moves the points of a mesh
function shapes(root, place = null) {
  root.updateMatrixWorld(true); const out = [], v = new THREE.Vector3();
  root.traverse(o => (o.prims || []).forEach(({ P, I, mat }) => {
    if (/^(label|decal)/.test(mat) || mat === 'hmi') return;   // (pictures lie on their wall)
    const n = P.length / 3, C = [], ids = new Map(), at = [], up = [];
    for (let i = 0; i < n; i++) { v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); const k = [v.x, v.y, v.z].map(q => Math.round(q * 2e4)).join(); let q = ids.get(k); if (q === undefined) { ids.set(k, q = up.length); up.push(q); v.applyMatrix4(o.matrixWorld); if (place) place(o.name, v); C.push([v.x, v.y, v.z]); } at.push(q); }
    const r = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, V = i => at[I ? I[i] : i], m = I ? I.length : n, by = new Map();
    for (let i = 0; i < m; i += 3) { up[r(V(i))] = r(V(i + 1)); up[r(V(i + 1))] = r(V(i + 2)); }
    // (a thin sheet's back is a face of its own over the same three corners, scripts/vehicle-budget.mjs: one wall, not two)
    const once = new Set();
    for (let i = 0; i < m; i += 3) { const f3 = [V(i), V(i + 1), V(i + 2)].sort((a, b) => a - b).join(); if (once.has(f3)) continue; once.add(f3); const k = r(V(i)); if (!by.has(k)) by.set(k, []); const t = [C[V(i)], C[V(i + 1)], C[V(i + 2)]]; t.lo = [0, 1, 2].map(q => Math.min(t[0][q], t[1][q], t[2][q])); t.hi = [0, 1, 2].map(q => Math.max(t[0][q], t[1][q], t[2][q])); by.get(k).push(t); }
    // (a vehicle's `bits`: signs and lettering are flat pictures 3 to 5 mm off their wall; its knobs and lamps are bodies and have to hold on)
    const flat = T => { const e = cr(sub(T[0][1], T[0][0]), sub(T[0][2], T[0][0])), L = Math.hypot(...e) || 1; return T.every(t => t.every(p => Math.abs(dot(sub(p, T[0][0]), e)) / L < 5e-4)); };
    by.forEach(T => (mat === 'bits' && flat(T)) || out.push({ name: o.name, T, lo: [0, 1, 2].map(q => Math.min(...T.map(t => t.lo[q]))), hi: [0, 1, 2].map(q => Math.max(...T.map(t => t.hi[q]))) }));
  }));
  return out;
}
const near = (a, b) => a.lo[0] <= b.hi[0] + TOUCH && b.lo[0] <= a.hi[0] + TOUCH && a.lo[1] <= b.hi[1] + TOUCH && b.lo[1] <= a.hi[1] + TOUCH && a.lo[2] <= b.hi[2] + TOUCH && b.lo[2] <= a.hi[2] + TOUCH;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function hits(A, B) {   // an edge of A through B, or a corner of A within TOUCH of it
  const e1 = sub(B[1], B[0]), e2 = sub(B[2], B[0]), n = cr(e1, e2), L = Math.hypot(...n); if (L < 1e-12) return false;
  const d = A.map(p => dot(sub(p, B[0]), n) / L); if (Math.min(...d) > TOUCH || Math.max(...d) < -TOUCH) return false;
  const inB = p => { const q = sub(p, B[0]), u = dot(cr(q, e2), n) / (L * L), v = dot(cr(e1, q), n) / (L * L), s = 0.01; return u >= -s && v >= -s && u + v <= 1 + s; };
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (Math.abs(d[i]) <= TOUCH && inB(A[i])) return true; if (d[i] * d[j] < 0) { const t = d[i] / (d[i] - d[j]); if (inB(A[i].map((c, k) => c + (A[j][k] - c) * t))) return true; } }
  return false;
}
function edges(A, B) {   // an edge of A within TOUCH of an edge of B (two flat faces laid crosswise on each other)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const p = A[i], q = B[j], d1 = sub(A[(i + 1) % 3], p), d2 = sub(B[(j + 1) % 3], q), r = sub(p, q), a = dot(d1, d1), e = dot(d2, d2), f = dot(d2, r), c = dot(d1, r), b = dot(d1, d2), D = a * e - b * b, cl = v => Math.max(0, Math.min(1, v));
    if (a < 1e-14 || e < 1e-14) continue; let s = D > 1e-14 ? cl((b * f - c * e) / D) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a); } else if (t > 1) { t = 1; s = cl((b - c) / a); }
    if (Math.hypot(...[0, 1, 2].map(k => r[k] + d1[k] * s - d2[k] * t)) <= TOUCH) return true;
  }
  return false;
}
function inside(p, S) {   // (a ray up through its triangles)
  if (![0, 1, 2].every(k => p[k] >= S.lo[k] && p[k] <= S.hi[k])) return false; let c = 0; const x = p[0] + 1.3e-5, z = p[2] + 1.7e-5;
  for (const t of S.T) { if (x < t.lo[0] || x > t.hi[0] || z < t.lo[2] || z > t.hi[2] || p[1] > t.hi[1]) continue; const [a, b, d] = t, D = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]); if (Math.abs(D) < 1e-14) continue; const u = ((b[2] - d[2]) * (x - d[0]) + (d[0] - b[0]) * (z - d[2])) / D, v = ((d[2] - a[2]) * (x - d[0]) + (a[0] - d[0]) * (z - d[2])) / D; if (u >= 0 && v >= 0 && u + v <= 1 && u * a[1] + v * b[1] + (1 - u - v) * d[1] > p[1]) c++; }
  return c % 2 === 1;
}
function joined(a, b) {
  if (!near(a, b)) return false; const A = a.T.filter(t => near(t, b)), B = b.T.filter(t => near(t, a));
  for (const s of A) for (const t of B) if (near(s, t) && (hits(s, t) || hits(t, s) || edges(s, t))) return true;
  return inside(a.T[0][0], b) || inside(b.T[0][0], a);
}
// the groups that hold on to nothing: [{ name, at (cm), n }]; held(shape): it hangs on something that is not in this file
function loose(S, held = () => false) {
  const up = S.map((_, i) => i), r = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, X = S.map((_, i) => i).sort((a, b) => S[a].lo[0] - S[b].lo[0]);
  for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length && S[X[j]].lo[0] <= S[X[i]].hi[0] + TOUCH; j++) if (r(X[i]) !== r(X[j]) && joined(S[X[i]], S[X[j]])) up[r(X[i])] = r(X[j]);
  const ok = new Set(); S.forEach((s, i) => { if (s.lo[1] <= 0.006 || held(s)) ok.add(r(i)); });
  const by = new Map(); S.forEach((s, i) => { if (!ok.has(r(i))) { if (!by.has(r(i))) by.set(r(i), []); by.get(r(i)).push(s); } });
  return [...by.values()].map(g => ({ name: [...new Set(g.map(s => s.name))].slice(0, 3).join('+'), n: g.length, names: new Set(g), at: [0, 1, 2].map(k => Math.round(50 * (Math.min(...g.map(s => s.lo[k])) + Math.max(...g.map(s => s.hi[k]))))) }));
}
module.exports = { read, shapes, loose, THREE };
if (require.main === module) for (const f of process.argv.slice(2)) { const S = shapes(read(f)), t = Date.now(), L = loose(S); console.log(path.basename(f), S.length, 'shapes', L.length ? L.map(l => `${l.name} x${l.n} @${l.at}`).join(' | ').slice(0, 900) : 'all held', Date.now() - t + ' ms'); }
