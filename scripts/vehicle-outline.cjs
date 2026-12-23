// Does a vehicle's file still have the outline the game steers by (js/vehiclesolid.js: slices of 0.6 units, three bands of height, part by part)?
//   node scripts/vehicle-outline.cjs <old.glb|dir> <new.glb|dir> [name,name]     every slice that grew or shrank by more than 2 cm
const fs = require('fs'), path = require('path'), { read, THREE } = require('../tests/machine-attach.js');
const src = fs.readFileSync(path.join(__dirname, '../js/vehiclesolid.js'), 'utf8'), get = n => eval(new RegExp(n + ' = (\\[[^\\]]*\\]|[\\d.]+)').exec(src)[1]);
const SL = get('VS_SLICE'), LOW = get('VS_LOW'), BANDS = get('VS_BANDS'), PARTS = get('VS_PARTS'), U = 1.6;
function outline(file) {
  const root = read(file), out = {}; root.updateMatrixWorld(true);
  root.traverse(o => (o.prims || []).forEach(({ P, I }) => {
    let p = o; while (p && !PARTS.includes(p.name)) p = p.parent; const part = p ? p.name : 'body', S = out[part] = out[part] || new Map(), v = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0, n = I ? I.length : P.length / 3; i < n; i += 3) {
      v.forEach((q, k) => q.fromArray(P, (I ? I[i + k] : i + k) * 3).applyMatrix4(o.matrixWorld).multiplyScalar(U)); const Y = v.map(q => q.y), y0 = Math.min(...Y), y1 = Math.max(...Y); if (y1 < LOW) continue;
      const X = v.map(q => q.x), band = y => (y < BANDS[0] ? 0 : y < BANDS[1] ? 1 : 2);
      for (let s = Math.floor(Math.min(...X) / SL); s <= Math.floor(Math.max(...X) / SL); s++) {
        const lo = s * SL, hi = lo + SL, z = []; for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (a.x >= lo && a.x <= hi) z.push([a.x, a.z]); if (a.x !== b.x) for (const c of [lo, hi]) { const t = (c - a.x) / (b.x - a.x); if (t > 0 && t < 1) z.push([c, a.z + (b.z - a.z) * t]); } }
        if (z.length) for (let y = band(y0); y <= band(y1); y++) { const k = s + ':' + y, B = S.get(k) || [9e9, -9e9, 9e9, -9e9]; z.forEach(([x, w]) => { B[0] = Math.min(B[0], x); B[1] = Math.max(B[1], x); B[2] = Math.min(B[2], w); B[3] = Math.max(B[3], w); }); S.set(k, B); }
      }
    }
  })); return out;
}
module.exports = { outline };
function diff(a, b) { const L = []; for (const p of new Set([...Object.keys(a), ...Object.keys(b)])) { const A = a[p] || new Map(), B = b[p] || new Map(); for (const k of new Set([...A.keys(), ...B.keys()])) { const x = A.get(k), y = B.get(k), [s, h] = k.split(':'), w = `${p} x ${(s * SL / U).toFixed(2)} ${['low', 'middle', 'high'][h]}`; if (!x) L.push([9, w + ' NEW z ' + y.slice(2).map(q => (q / U).toFixed(2))]); else if (!y) L.push([-1, w + ' gone']); else { const g = [x[0] - y[0], y[1] - x[1], x[2] - y[2], y[3] - x[3]].map(q => q / U), m = Math.max(...g), n = Math.min(...g); if (m > 0.02 || n < -0.02) L.push([m > 0.02 ? m : n, `${w} ${['back', 'front', 'left', 'right'].map((q, i) => (Math.abs(g[i]) > 0.02 ? q + ' ' + (g[i] > 0 ? '+' : '') + (g[i] * 100).toFixed(0) : '')).filter(Boolean).join(' ')} cm`]); } } } return L.sort((p, q) => q[0] - p[0]); }
if (require.main === module) { const [A, B, N] = process.argv.slice(2), f = (d, n) => (d.endsWith('.glb') ? d : path.join(d, n + '.glb')); for (const n of (N || path.basename(B, '.glb')).split(',')) { const L = diff(outline(f(A, n)), outline(f(B, n))), g = L.filter(l => l[0] > 0.02), s = L.filter(l => l[0] <= 0.02); console.log(`${n}: ${g.length} slices grew${g.length ? ': ' + g.map(l => l[1]).join('; ') : ''}\n  ${s.length} shrank${s.length ? ': ' + s.map(l => l[1]).join('; ') : ''}`); } }
