'use strict';
// What he does in the rooms of the LA penthouse (js/lapenthouseuse.js): every way there against the models' own triangles, his hands and
// seats against what they are on. Metres in the P-frame.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const js = f => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8'), ctx = vm.createContext({});
vm.runInContext(js('lapenthouseway.js') + '\n' + js('lapenthouseuse.js') + ';globalThis.N = LA_PH_NODES; globalThis.L = LA_PH_LINKS; globalThis.U = LA_PH_USES;', ctx);
const { N, L, U } = ctx, cell = 0.5, grid = new Map(), at3 = (i, j, k) => (i * 256 + j) * 256 + k, key = (x, y, z) => at3(Math.floor(x / cell), Math.floor(y / cell) + 8, Math.floor(z / cell));
// (only what lies within 0.9 m of a way of his)
const lines = L.flatMap(l => { const s = l.split(' '); return s.slice(1).map((n, i) => { const a = N[s[i]], b = N[n]; return [Math.min(a[0], b[0]) - 0.9, Math.max(a[0], b[0]) + 0.9, a[2] - 0.1, a[2] + 2, Math.min(a[1], b[1]) - 0.9, Math.max(a[1], b[1]) + 0.9]; }); }).concat(U.map(u => { const n = N[u.then || u.at], p = u.seat || n; return [p[0] - 1, p[0] + 1, n[2] - 0.1, n[2] + 2, p[1] - 1, p[1] + 1]; }));
// points on all that stands there, 5 cm apart at most
let count = 0; const put = (x, y, z, w) => { const k = key(x, y, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push([x, y, z, w]); count++; };
for (const f of fs.readdirSync(path.join(__dirname, '../assets/models/la-penthouse')).filter(f => f.endsWith('.glb') && f !== 'far.glb')) {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse', f)), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n;
  for (const q of G.nodes) {
    if (q.mesh === undefined || /^(door_|pool_|spa_|pad__)/.test(q.name) || /sheer/.test(q.name)) continue;
    for (const p of G.meshes[q.mesh].primitives) {
      const A = G.accessors[p.attributes.POSITION], B = G.bufferViews[A.bufferView], I = G.accessors[p.indices], J = G.bufferViews[I.bufferView], t = q.translation || [0, 0, 0], big = I.componentType === 5125;
      const v = i => { const o = at + (B.byteOffset || 0) + (A.byteOffset || 0) + i * (B.byteStride || 12); return [b.readFloatLE(o) + t[0], b.readFloatLE(o + 4) + t[1], b.readFloatLE(o + 8) + t[2]]; };
      const ix = i => { const o = at + (J.byteOffset || 0) + (I.byteOffset || 0) + i * (big ? 4 : 2); return big ? b.readUInt32LE(o) : b.readUInt16LE(o); };
      for (let i = 0; i < I.count; i += 3) {
        const T = [v(ix(i)), v(ix(i + 1)), v(ix(i + 2))], hi = [0, 1, 2].map(k => Math.max(...T.map(q => q[k]))), lo = [0, 1, 2].map(k => Math.min(...T.map(q => q[k])));
        if (!lines.some(q => hi[0] > q[0] && lo[0] < q[1] && hi[1] > q[2] && lo[1] < q[3] && hi[2] > q[4] && lo[2] < q[5])) continue;
        const l = Math.max(...[0, 1, 2].map(k => Math.hypot(...T[k].map((c, j) => c - T[(k + 1) % 3][j])))), m = Math.max(1, Math.ceil(l / 0.07));
        if (Math.abs(hi[1] - lo[1]) < 1e-3 && l > 7) continue;   // (floors and ceilings)
        for (let a = 0; a <= m; a++) for (let c = 0; c <= m - a; c++) { const u = a / m, w = c / m, y = T[0][1] + (T[1][1] - T[0][1]) * u + (T[2][1] - T[0][1]) * w; if (y < lo[1] - 1 || !lines.some(q => y > q[2] && y < q[3])) continue; put(...[0, 1, 2].map(k => T[0][k] + (T[1][k] - T[0][k]) * u + (T[2][k] - T[0][k]) * w), q.name); }
      }
    }
  }
}
// (the lift's shaft and the fire stair on the main floor are the game's own boxes)
for (const [x0, x1, z0, z1] of [[18.34, 20.62, 11.3, 13.42], [20.62, 23.42, 8.4, 13.42]]) for (let y = 0.2; y < 3; y += 0.2) { for (let x = x0; x <= x1; x += 0.05) { put(x, y, z0, 'core'); put(x, y, z1, 'core'); } for (let z = z0; z <= z1; z += 0.05) { put(x0, y, z, 'core'); put(x1, y, z, 'core'); } }
const near = (x, z, y0, y1, r = 0.4) => { let best = [r, '']; for (let i = Math.floor((x - r) / cell); i <= Math.floor((x + r) / cell); i++) for (let k = Math.floor((z - r) / cell); k <= Math.floor((z + r) / cell); k++) for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) for (const p of grid.get(at3(i, j + 8, k)) || []) if (p[1] > y0 && p[1] < y1) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < best[0]) best = [d, `${p[3]} (${p.slice(0, 3).map(v => v.toFixed(2))})`]; } return best; };

describe('the LA penthouse: what he does in its rooms', () => {
  it('every use has its way from the hall and back', () => { assert.ok(count > 5e4); for (const u of U) for (const n of [u.at, u.then].filter(Boolean)) { const r = ctx.laPhRoute('hall', n); assert.ok(r && r.length > 1, u.id); assert.deepEqual([...r.at(-1)], [...N[n]]); } });
  it('no line of the net comes nearer than 25 cm to anything', () => {
    const bad = []; for (const l of L) { const s = l.split(' '); for (let i = 1; i < s.length; i++) { const a = N[s[i - 1]], b = N[s[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1); let w = [9]; for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n, d = near(x, z, a[2] + 0.14, a[2] + 1.6); if (d[0] < w[0]) w = [...d, x.toFixed(2), z.toFixed(2)]; } if (w[0] < 0.25) bad.push(`${s[i - 1]}-${s[i]}: ${w[0].toFixed(2)} m at ${w[2]},${w[3]} from ${w[1]}`); } }
    assert.deepEqual(bad, []);
  });
  it('his hands stay on what he works at and within his reach (62 cm from his shoulders\' line)', () => {
    const bad = []; for (const u of U) { if (!u.hands) continue; const y = N[u.at][2], [sx, sz] = u.seat || N[u.at], l = Math.hypot(...u.face), f = u.face.map(v => v / l);
      for (const t of [0, 0.4, 1.1, 2.3, 5]) for (const h of u.hands(t)) { const dx = h[0] - sx, dz = h[2] - sz, ahead = dx * f[0] + dz * f[1], d = Math.hypot(dx, dz); if (ahead < 0.2 || d > 0.62) bad.push(`${u.id}: hand ${ahead.toFixed(2)} m ahead, ${d.toFixed(2)} m off`); let on = 9, w = ''; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const p of grid.get(key(h[0] + i * cell, y + h[1] + j * cell, h[2] + k * cell)) || []) { const e = Math.hypot(p[0] - h[0], p[1] - y - h[1], p[2] - h[2]); if (e < on) { on = e; w = p[3]; } } if (on > 0.14) bad.push(`${u.id}: hand at ${h.map(v => v.toFixed(2))} is ${on.toFixed(2)} m from ${w}`); } }
    assert.deepEqual([...new Set(bad)], []);
  });
  it('every seat is there, at its height', () => {
    const bad = []; for (const u of U) { if (!u.seat) continue; const y = N[u.then || u.at][2] + u.seat[2]; let best = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const p of grid.get(key(u.seat[0] + i * cell, y + j * cell, u.seat[1] + k * cell)) || []) if (Math.hypot(p[0] - u.seat[0], p[2] - u.seat[1]) < 0.12) best = Math.min(best, Math.abs(p[1] - y)); if (best > 0.04) bad.push(`${u.id}: ${best.toFixed(2)}`); const s = N[u.then || u.at]; if (Math.hypot(s[0] - u.seat[0], s[1] - u.seat[1]) > 1.0) bad.push(`${u.id}: stands ${Math.hypot(s[0] - u.seat[0], s[1] - u.seat[1]).toFixed(2)} m from it`); }
    assert.deepEqual(bad, []);
  });
});
