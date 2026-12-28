'use strict';
// A model file looked at as it is made: its meshes under a node, its separate pieces, and which of them touch nothing (tests/weld-hood.test.js, tests/face-gear.test.js)
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('../node_modules/three'), ROOT = path.join(__dirname, '..');
// The meshes of a .glb under a node, in that node's space (metres): [{ name, mat, p: Float64Array, tri: [] }]; marks: every node's place there
function glb(file, under) {
  const b = fs.readFileSync(path.join(ROOT, file)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), out = [], marks = {};
  const acc = i => { const a = j.accessors[i], v = j.bufferViews[a.bufferView], c = { SCALAR: 1, VEC3: 3 }[a.type], sz = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], o = (v.byteOffset || 0) + (a.byteOffset || 0), st = v.byteStride || c * sz, r = new Array(a.count * c); assert.ok(sz && c, 'a plain accessor'); for (let q = 0; q < a.count; q++) for (let k = 0; k < c; k++) { const at = o + q * st + k * sz; r[q * c + k] = a.componentType === 5126 ? bin.readFloatLE(at) : sz === 4 ? bin.readUInt32LE(at) : sz === 2 ? bin.readUInt16LE(at) : bin[at]; } return r; };
  const walk = (i, M, on) => { const q = j.nodes[i], L = new THREE.Matrix4(); if (q.matrix) L.fromArray(q.matrix); else L.compose(new THREE.Vector3(...(q.translation || [0, 0, 0])), new THREE.Quaternion(...(q.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(q.scale || [1, 1, 1])));
    if (q.name === under) { M = new THREE.Matrix4(); on = true; } else M = M.clone().multiply(L);
    if (on) { marks[q.name] = new THREE.Vector3().setFromMatrixPosition(M); if (q.mesh !== undefined) for (const P of j.meshes[q.mesh].primitives) { const p = acc(P.attributes.POSITION), v = new THREE.Vector3(); for (let k = 0; k < p.length; k += 3) { v.set(p[k], p[k + 1], p[k + 2]).applyMatrix4(M); p[k] = v.x; p[k + 1] = v.y; p[k + 2] = v.z; } out.push({ name: q.name, mat: j.materials[P.material].name, p, tri: acc(P.indices) }); } }
    (q.children || []).forEach(c => walk(c, M, on)); };
  j.scenes[0].nodes.forEach(i => walk(i, new THREE.Matrix4(), false)); return { meshes: out, marks };
}
// Its separate pieces: triangles joined by the places of their corners
function pieces(meshes) {
  const all = [];
  for (const m of meshes) {
    const id = new Map(), up = [], v = []; const find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
    const of = m.p.length / 3, at = new Array(of); for (let i = 0; i < of; i++) { const k = [0, 1, 2].map(q => Math.round(m.p[i * 3 + q] * 2e4)).join(); if (!id.has(k)) { id.set(k, up.length); up.push(up.length); v.push(new THREE.Vector3(m.p[i * 3], m.p[i * 3 + 1], m.p[i * 3 + 2])); } at[i] = id.get(k); }
    for (let i = 0; i < m.tri.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => find(at[m.tri[i + q]])); up[b] = a; up[find(c)] = find(a); }
    const by = new Map(); for (let i = 0; i < m.tri.length; i += 3) { const r = find(at[m.tri[i]]); if (!by.has(r)) by.set(r, { mat: m.mat, name: m.name, tris: [], box: new THREE.Box3() }); const T = new THREE.Triangle(...[0, 1, 2].map(q => v[at[m.tri[i + q]]])); by.get(r).tris.push(T); [T.a, T.b, T.c].forEach(q => by.get(r).box.expandByPoint(q)); }
    all.push(...by.values());
  }
  return all;
}
const _c = new THREE.Vector3(), _b = new THREE.Box3(), _r = new THREE.Ray();
// Do two pieces touch: a corner or an edge's middle of one within `gap` of the other's skin, or an edge of one through the other
function touch(A, B, gap = 0.0008) {
  if (!_b.copy(A.box).expandByScalar(gap).intersectsBox(B.box)) return false;
  const near = _b.clone().intersect(B.box.clone().expandByScalar(gap)).expandByScalar(gap);
  for (const [P, Q] of [[A, B], [B, A]]) {
    const q = Q.tris.filter(t => near.intersectsTriangle(t));
    for (const t of P.tris) { if (!near.intersectsTriangle(t)) continue; for (const [s, e] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) for (const k of q) {
      if (k.closestPointToPoint(s, _c).distanceTo(s) < gap) return true;
      const l = s.distanceTo(e); if (l > 1e-7) { _r.origin.copy(s); _r.direction.copy(e).sub(s).divideScalar(l); const h = _r.intersectTriangle(k.a, k.b, k.c, false, _c); if (h && h.distanceTo(s) <= l) return true; }
    } }
  }
  return false;
}
const together = P => { const seen = new Set([0]), todo = [0]; while (todo.length) { const a = todo.pop(); P.forEach((q, i) => { if (!seen.has(i) && touch(P[a], q)) { seen.add(i); todo.push(i); } }); } return P.filter((q, i) => !seen.has(i)).map(q => `${q.mat} at ${q.box.getCenter(new THREE.Vector3()).toArray().map(v => v.toFixed(3))}`); };
module.exports = { glb, pieces, together, touch };
