'use strict';
// The way up to the LA penthouse's helipad (js/lapenthouseway.js), every step of it against the models' own triangles: he treads on
// something, nothing is in his way, 2.1 m of headroom, and a rail within his reach on every stair. Metres in the P-frame.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../js/lapenthouseway.js'), 'utf8');
const ctx = vm.createContext({}); vm.runInContext(src + ';globalThis.S = LA_PH_STAIR; globalThis.H = LA_PH_HINGED; globalThis.V = LA_PH_PADVIEW;', ctx);
const way = JSON.parse(JSON.stringify(ctx.laPhWayUp())), rails = JSON.parse(JSON.stringify(ctx.laPhWayRails()));
// every triangle of the building near the way, but the doors' leaves (they open before him) and water, flames and nets
const tris = [], kept = [];
for (const f of fs.readdirSync(path.join(__dirname, '../assets/models/la-penthouse')).filter(f => f.endsWith('.glb') && f !== 'far.glb')) {
  const b = fs.readFileSync(path.join(__dirname, '../assets/models/la-penthouse', f)), n = b.readUInt32LE(12), G = JSON.parse(b.subarray(20, 20 + n).toString()), at = 28 + n;
  // (the floors of the rooms with baked light: their boards are laid by the game, js/lapenthousebaked.js, from what the model's note says)
  for (const F of (G.scenes[0].extras?.kelo ? JSON.parse(G.scenes[0].extras.kelo).floors : null) || []) { const [x0, x1, z0, z1] = F.rect, y = F.y; for (const T of [[[x0, y, z0], [x1, y, z0], [x1, y, z1]], [[x0, y, z0], [x1, y, z1], [x0, y, z1]]]) { T.what = 'boards'; tris.push(T); } }
  for (const q of G.nodes) {
    if (q.mesh === undefined || /^(door_|pool_|spa_)/.test(q.name)) continue;
    for (const p of G.meshes[q.mesh].primitives) {
      const A = G.accessors[p.attributes.POSITION], B = G.bufferViews[A.bufferView], I = G.accessors[p.indices], J = G.bufferViews[I.bufferView], t = q.translation || [0, 0, 0], big = I.componentType === 5125;
      const v = i => { const o = at + (B.byteOffset || 0) + (A.byteOffset || 0) + i * (B.byteStride || 12); return [b.readFloatLE(o) + t[0], b.readFloatLE(o + 4) + t[1], b.readFloatLE(o + 8) + t[2]]; };
      const ix = i => { const o = at + (J.byteOffset || 0) + (I.byteOffset || 0) + i * (big ? 4 : 2); return big ? b.readUInt32LE(o) : b.readUInt16LE(o); };
      for (let i = 0; i < I.count; i += 3) { const T = [v(ix(i)), v(ix(i + 1)), v(ix(i + 2))]; T.what = q.name; tris.push(T); }
    }
  }
}
for (const T of tris) { const lo = [0, 1, 2].map(k => Math.min(...T.map(q => q[k]))), hi = [0, 1, 2].map(k => Math.max(...T.map(q => q[k]))); if (hi[0] > 9 && lo[2] < 20 && hi[2] > 7) kept.push({ T, lo, hi }); }
// the heights at which the building meets an upright line
const over = (x, z) => { const ys = []; for (const { T, lo, hi } of kept) { if (x < lo[0] || x > hi[0] || z < lo[2] || z > hi[2]) continue; const [a, b, c] = T, d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue; ys.push(u * a[1] + w * b[1] + (1 - u - w) * c[1]); } return ys; };
// how near anything stands to an upright man at (x, z) between knee and head
const nearest = (x, z, y0, y1) => { let best = 9, what = ''; for (const { T, lo, hi } of kept) { if (hi[1] < y0 || lo[1] > y1 || lo[0] > x + 0.6 || hi[0] < x - 0.6 || lo[2] > z + 0.6 || hi[2] < z - 0.6) continue; const m = Math.max(2, Math.ceil(Math.max(...hi.map((h, k) => h - lo[k])) / 0.05)); if (m > 400) continue; for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, w = j / m, p = [0, 1, 2].map(k => T[0][k] + (T[1][k] - T[0][k]) * u + (T[2][k] - T[0][k]) * w); if (p[1] < y0 || p[1] > y1) continue; const d = Math.hypot(p[0] - x, p[2] - z); if (d < best) { best = d; what = T.what; } } } return [best, what]; };

describe('the way up to the LA penthouse\'s helipad', () => {
  it('every point of it lies on something he can stand on (within 2 cm)', () => {
    for (const [x, z, y] of [...way, ctx.V]) assert.ok(over(x, z).some(q => Math.abs(q - y) < 0.02), `(${x.toFixed(2)}, ${z.toFixed(2)}) at ${y.toFixed(3)}: ${over(x, z).filter(q => Math.abs(q - y) < 1).map(q => q.toFixed(3))}`);
  });
  it('no riser over 18 cm, no jump: every stretch is walked', () => {
    way.slice(1).forEach((q, i) => { const p = way[i], up = q[2] - p[2]; assert.ok(up < 0.181 && up > -0.09, `${p} to ${q}`); if (up > 0.09) assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.8, `a step ${p} to ${q}`); });
  });
  it('nothing within 25 cm of him between knee and 2.1 m, all the way', () => {
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2));
      for (let k = 0; k <= n; k++) { const p = [0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n), y = Math.max(a[2], b[2]), [d, what] = nearest(p[0], p[1], y + 0.45, y + 2.1); assert.ok(d >= 0.25, `${what} ${d.toFixed(2)} m from (${p.map(v => v.toFixed(2))})`); }
    }
  });
  it('on every step a rail runs beside him, 30 to 55 cm off, 0.85 to 1.15 m over the step', () => {
    for (const [i, q] of way.entries()) {
      const p = way[i - 1], r = way[i + 1]; if (!p || !r || !(q[2] - p[2] > 0.1 && r[2] - q[2] > 0.1)) continue;
      let best = null; for (const R of rails) for (let j = 1; j < R.length; j++) for (let t = 0; t <= 1; t += 0.02) { const c = [0, 1, 2].map(k => R[j - 1][k] + (R[j][k] - R[j - 1][k]) * t), d = Math.hypot(c[0] - q[0], c[2] - q[1]), h = c[1] - q[2]; if (h > 0.5 && h < 1.5 && (!best || d < best.d)) best = { d, h }; }
      assert.ok(best && best.d > 0.3 && best.d < 0.55 && best.h > 0.85 && best.h < 1.15, `step at ${q.map(v => v.toFixed(2))}: ${JSON.stringify(best)}`);
    }
  });
  it('the helicopter\'s place stays free: nothing on the deck over 1.2 m but the net and the rails, its steps\' place empty', () => {
    for (const { T, lo, hi } of kept) if (hi[1] > 11.65 && lo[1] < 14) { assert.ok(hi[1] < 12.8, T.what); const x0 = Math.max(lo[0], 19.5), x1 = Math.min(hi[0], 21.6); assert.ok(!(x0 < x1 && lo[2] < 16.7 && hi[2] > 11), `${T.what} at ${lo}`); }
  });
});
