'use strict';
// BUG-513: past the parked snowmobile the pushed hand truck's way led him nearer to it than his body may come: every step was taken back
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const J = (run, code) => JSON.parse(run(`JSON.stringify((() => { ${code} })())`));
// (the snowmobile in the squares js/solid.js drew it in with, as seen in the game: columns of 0.25 from x 21.875, rows from z -5.375. Its nose is
// at x 21.77, up to 0.23 before the squares' middles)
const ROWS = ['...ssssssssssssssss.', 'ssssssssssssssssss..', 'ssssssssssssssssss..', 'sssssssssssssssssss.', 'sssssssssssssssssss.', 'sssssssssssssssssss.', '.sssssssssssssssss..', '...sssssssssssssssss'];
const SQUARES = ROWS.flatMap((r, i) => [...r].flatMap((c, k) => (c === 's' ? [{ x: 21.875 + k * 0.25, z: -5.375 + i * 0.25, r: -0.25, drawn: true }] : [])));
const SLED = `worldObstacles = ${JSON.stringify(SQUARES)}; obstacleVersion++; state.riding = null; pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS); const S = worldObstacles, mid = (x, z) => Math.min(...S.map(o => Math.hypot(o.x - x, o.z - z)));`;
test('the way with the hand truck past a parked snowmobile leaves his body the room the last check asks for', () => {
  const { run } = loadBundle();
  const r = J(run, `${SLED} const T = PUSH_TOOLS.handtruck, from = { x: 21.45, z: -4.359, h: 0.3926 }, g = pushRoutePlan(T, from, { x: 31.4, z: 6.36 }, null); let q; do q = g.next(); while (!q.done); if (!q.value) return null;
    const end = q.value.pop(); let least = 9; for (const b of q.value) for (let k = 0; k <= 40; k++) { let x = b.x, z = b.z; const t = k / 40; if (b.d !== undefined) { x += Math.sin(b.h) * b.d * t; z += Math.cos(b.h) * b.d * t; } else if (b.r) { const s = Math.sign(b.a), h = b.h + b.a * t; x += b.r * s * (Math.cos(b.h) - Math.cos(h)); z += b.r * s * (Math.sin(h) - Math.sin(b.h)); } least = Math.min(least, mid(x, z)); }
    return [least >= Math.min(SOLID.R + 0.15, mid(from.x, from.z) - 0.015), +least.toFixed(2), Math.hypot(end.x - 31.4, end.z - 6.36) < 0.3];`);
  assert.ok(r, 'a way'); assert.ok(r[0], `nearest ${r[1]}`); assert.ok(r[2], 'to its end');
});
test('a truck he cannot get behind he pulls round to him, only from near, and only where there is room for it', () => {
  const { run } = loadBundle();
  assert.deepEqual(J(run, `${SLED} const M = { ry: -2.76, tool: PUSH_TOOLS.handtruck }; const at = (x, z, sx, sz) => { state.botPos = { x, z }; const h = pushPullWay(M, { x: sx, z: sz }); return h === null ? null : pushRouteRoom(M.tool, { x: 1e6, z: 1e6, h: 0 }, { x: 1e6, z: 1e6 })(x, z, h); };
    const a = [at(20.4, -4.7, 21.18, -4.95), at(18, -4.7, 21.18, -4.95)]; worldObstacles = Array.from({ length: 24 }, (_, i) => ({ x: 20.4 + Math.sin(i * Math.PI / 12) * 1.1, z: -4.7 + Math.cos(i * Math.PI / 12) * 1.1, r: 0.2 })); obstacleVersion++; a.push(at(20.4, -4.7, 21.18, -4.95)); return a;`), [true, null, null]);
});
test('the roller\'s way along the railway platform keeps the roller itself off it, where there is room (BUG-805)', () => {
  const { run } = loadBundle();
  // (the platform in the squares it is drawn in with: their middles from z -29.375 on, its face up to half a square before them, at -29.5. From the end of the road he had paved home
  // with it: 7 cm over the edge, held there, and planned anew from in the edge 33 cm into it)
  const r = J(run, `worldObstacles = []; for (let x = -61; x < -46; x += 0.25) for (let z = -29.375; z < -28; z += 0.25) worldObstacles.push({ x, z, r: -0.25, drawn: true }); obstacleVersion++; state.riding = null; pathRoadCells = () => new Uint8Array(PATH_COLS * PATH_ROWS);
    const T = PUSH_TOOLS.roller, half = T.wide / 2 * PUSH_U, out = []; for (const [fx, fz, tx, tz] of [[-60, -32, 16, -8], [-59, -32, -45, -28.5]]) { const g = pushRoutePlan(T, { x: fx, z: fz, h: Math.PI / 2 }, { x: tx, z: tz }, null); let q; do q = g.next(); while (!q.done); if (!q.value) return null; q.value.pop(); let most = -99;
    for (const b of q.value) for (let k = 0; k <= 40; k++) { let x = b.x, z = b.z, h = b.h; const t = k / 40; if (b.d !== undefined) { x += Math.sin(h) * b.d * t; z += Math.cos(h) * b.d * t; } else if (b.r) { const s = Math.sign(b.a), e = b.h + b.a * t; x += b.r * s * (Math.cos(b.h) - Math.cos(e)); z += b.r * s * (Math.sin(e) - Math.sin(b.h)); h = e; } else h += b.a * t;
      for (const d of [T.hold, T.hold + T.long * PUSH_U]) for (const w of [-half, half]) { const px = x + Math.sin(h) * d + Math.cos(h) * w, pz = z + Math.cos(h) * d - Math.sin(h) * w; if (px > -61 && px < -46.1) most = Math.max(most, pz); } } out.push(+(most + 29.5).toFixed(3)); }
    return out;`);
  assert.ok(r, 'a way'); assert.ok(r.every(d => d < -0.04), `${r.join(' and ')} over the edge`);
});
