'use strict';
// Two flaws a close look finds, measured on the real triangles of a skin's file (assets/models/kelo/skins/<id>.glb), each rigid piece in its own space:
//   neck     how far the lowest edge of his neck stands outside his chest (a black plate at the collar)
//   flicker  the area where two surfaces lie at one depth and look the same way (they fight for the pixel)
// (A ring with a notch, a tube that ends where it began, is refused by tools/blender/kelo/skinlib.py tube() when the skin is built.)
// By hand: node tests/skin-clean.js [skin ids]
const path = require('node:path'), THREE = require('../node_modules/three');
const { readGlb, DIR } = require('./skin-attach.js');
const DEPTH = 0.0003, ALIKE = 0.9995;   // units (0.2 mm), and normals within 2 degrees
// every triangle of the file: { on: joint or moving part, slot, P: 3 points in game units, n, area }
function trianglesOf(id, dir = DIR) {
  const root = readGlb(path.join(dir, id + '.glb')), out = {}; root.updateMatrixWorld(true);
  let mesh = 0; root.traverse(o => {
    if (!o.isMesh) return; const on = o.parent.name, slot = o.material.name; mesh++;
    const g = o.geometry, I = g.index, A = g.attributes.position, L = out[on] || (out[on] = []); o.updateMatrix(); const M = o.matrix.clone(), at = [];
    for (let i = 0; i < A.count; i++) at.push(new THREE.Vector3().fromBufferAttribute(A, i).applyMatrix4(M).multiplyScalar(1.6));
    for (let i = 0; i < I.count; i += 3) { const P = [at[I.getX(i)], at[I.getX(i + 1)], at[I.getX(i + 2)]], n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])), l = n.length(); if (l > 1e-10) L.push({ on, slot, mesh, P, n: n.multiplyScalar(1 / l), area: l / 2 }); }
  });
  return out;
}
function islands(T) {
  const ids = new Map(), up = [], root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, k = p => { const s = `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}`; let q = ids.get(s); if (q === undefined) { ids.set(s, q = up.length); up.push(q); } return q; };
  for (const t of T) { t.k = t.P.map(k); up[root(t.k[0])] = root(t.k[1]); up[root(t.k[1])] = root(t.k[2]); }
  const by = new Map(); for (const t of T) { const r = root(t.k[0]); if (!by.has(r)) by.set(r, []); by.get(r).push(t); } return [...by.values()];
}
const inTri = (p, t, e = 1e-9) => { for (let i = 0; i < 3; i++) { const a = t.P[i], b = t.P[(i + 1) % 3]; if (new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(p, a)).dot(t.n) < -e) return false; } return true; };
// area of same-facing surfaces of two stuffs at one depth, by pair
function flicker(T) {
  const CELL = 0.02, grid = new Map(), out = {}, key = (x, y, z) => `${x},${y},${z}`, c = v => Math.floor(v / CELL);
  T.forEach(t => { const B = new THREE.Box3().setFromPoints(t.P); for (let x = c(B.min.x - DEPTH); x <= c(B.max.x + DEPTH); x++) for (let y = c(B.min.y - DEPTH); y <= c(B.max.y + DEPTH); y++) for (let z = c(B.min.z - DEPTH); z <= c(B.max.z + DEPTH); z++) { const k = key(x, y, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); } });
  for (const t of T) {   // (points spread over it, 4 mm apart at most)
    const m = Math.max(1, Math.min(12, Math.ceil(Math.sqrt(t.area) / 0.004))), share = t.area / (m * m);
    for (let i = 0; i < m; i++) for (let j = 0; j < 2 * i + 1; j++) {
      const a = 1 - (i + 0.6) / m, b = (1 - a) * (j + 0.5) / (2 * i + 1), p = new THREE.Vector3().addScaledVector(t.P[0], a).addScaledVector(t.P[1], b).addScaledVector(t.P[2], 1 - a - b);
      for (const q of grid.get(key(c(p.x), c(p.y), c(p.z))) || []) if (q.mesh < t.mesh && q.n.dot(t.n) > ALIKE && Math.abs(p.clone().sub(q.P[0]).dot(q.n)) < DEPTH && inTri(p, q)) { const n = `${t.on}: ${q.slot} and ${t.slot}`; if (process.env.WHERE) (flicker.at = flicker.at || {})[n] = p.toArray().map(x => +x.toFixed(3)).join(' '); out[n] = (out[n] || 0) + share; break; }
    }
  }
  return Object.fromEntries(Object.entries(out).map(([k, a]) => [k, +(a * 1e4 / 2.56).toFixed(2)]));   // (square centimetres)
}
// how far the foot of the neck stands out of the chest: from each corner of its lowest edge outwards, something of his chest must come
function neck(T) {
  const L = islands(T.filter(t => t.P.every(p => Math.hypot(p.x, p.z) < 0.2))).filter(I => { let lo = 9, hi = -9, mid = new THREE.Vector3(), n = 0; for (const t of I) for (const p of t.P) { lo = Math.min(lo, p.y); hi = Math.max(hi, p.y); mid.add(p); n++; } mid.multiplyScalar(1 / n); I.lo = lo; return lo < 0.66 && hi > 0.68 && hi - lo > 0.05 && Math.hypot(mid.x, mid.z) < 0.03; });
  const rest = I => T.filter(t => !I.includes(t)), ray = new THREE.Ray(), hit = new THREE.Vector3(); let worst = 0;
  for (const I of L) {
    const E = new Map(); for (const t of I) for (let i = 0; i < 3; i++) { const a = t.k[i], b = t.k[(i + 1) % 3], s = Math.min(a, b) + '_' + Math.max(a, b); E.set(s, (E.get(s) || []).concat([[t.P[i], t.P[(i + 1) % 3]]])); }
    const foot = [...E.values()].filter(v => v.length === 1).flat(2).filter(p => p.y < I.lo + 0.04 && Math.hypot(p.x, p.z) > 0.01), R = rest(I);
    const bare = foot.filter(p => { ray.origin.copy(p); ray.direction.set(p.x, 0, p.z).normalize(); return !R.some(t => ray.intersectTriangle(t.P[0], t.P[1], t.P[2], false, hit)); });
    if (foot.length) worst = Math.max(worst, bare.length / foot.length);
  }
  return { necks: L.length, bare: +worst.toFixed(3) };
}
function cleanOf(id, dir) { const by = trianglesOf(id, dir), out = { flicker: {}, neck: neck(by.body) }; for (const on in by) { const right = 'r' + on.slice(1); if (/^l[A-Z]/.test(on) && by[right] && by[right].length === by[on].length) continue;   // (his left is his right, mirrored)
  Object.assign(out.flicker, flicker(by[on])); } return out; }
module.exports = { cleanOf, flicker, neck, trianglesOf };
if (require.main === module) { const ids = process.argv[2] ? process.argv[2].split(',') : require('node:fs').readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)); for (const id of ids) { const t = Date.now(), c = cleanOf(id, process.env.DIR); console.log(id, `${Date.now() - t} ms neck`, JSON.stringify(c.neck), process.env.WHERE ? JSON.stringify(flicker.at) : '', 'flicker', JSON.stringify(Object.fromEntries(Object.entries(c.flicker).filter(([, a]) => a > 0.15)))); } }
