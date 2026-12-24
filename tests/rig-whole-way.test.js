'use strict';
// js/lowloader.js articWayJob: a tractor and its trailer planned forward together, round what the whole of it would meet (BUG-471, BUG-472)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
// (walls: boxes [x0, x1, z0, z1]; every way is driven again by the test's own trailer, 0.5 u finer than nothing: its rounds against the walls)
const play = (walls, body) => { const { run } = loadBundle(); return JSON.parse(run(`(() => { const W = ${JSON.stringify(walls)}; worldObstacles.length = 0;
  for (const [a, b, c, d] of W) worldObstacles.push({ x: (a + b) / 2, z: (c + d) / 2, hw: (b - a) / 2, hd: (d - c) / 2, rot: 0, building: true });
  drvBadGround = () => false; drvOffGridGrade = () => false; drvInTown = () => false; const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }; vehicleMeshes.rig = { userData: {} };
  const wall = (x, z) => Math.min(...W.map(([a, b, c, d]) => Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - d))));
  const go = (from, goal) => articAtOnce(articWayJob(V, LL_ARTIC, from, goal, [goal]));
  const least = (from, way) => { const B = articBody(V, from); let { bx, bz } = B, m = 99, turn = 0, p = from; for (const [i, q] of way.dense.entries()) { const kx = q.x + Math.sin(q.h) * B.kp, kz = q.z + Math.cos(q.h) * B.kp, L = Math.hypot(kx - bx, kz - bz), ux = (kx - bx) / L, uz = (kz - bz) / L; bx = kx - ux * B.Lt; bz = kz - uz * B.Lt;
    turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(q.h - p.h), Math.cos(q.h - p.h))) / Math.max(0.3, Math.hypot(q.x - p.x, q.z - p.z))); p = q;
    if (i > 6) { for (const a of B.front) m = Math.min(m, wall(q.x + Math.sin(q.h) * a, q.z + Math.cos(q.h) * a)); for (const a of B.back) m = Math.min(m, wall(kx - ux * a, kz - uz * a)); } } return [m, turn]; };
  ${body} })()`)); };
const LANE = [[-60, 0, 0, 40], [8.5, 70, 0, 40]];   // a lane 8.5 u wide between two blocks, going +z from z 0
describe('the rig plans its whole way', () => {
  it('into a narrow lane from beside it: out past the mouth first, no part of it in the blocks, no turn tighter than its circle', () => {
    const r = play(LANE, `const f = { x: -50, z: -30, h: Math.PI / 2 }, w = go(f, { x: 4.2, z: 30, h: 0 }); return JSON.stringify([w.length, ...(w.length ? least(f, w) : [0, 9])]);`);
    assert.ok(r[0] > 0, 'a way is found'); assert.ok(r[1] >= 2.1, `the nearest it comes: ${r[1]}`); assert.ok(r[2] <= 1 / 24 + 0.004, `turn ${r[2]} a unit`);
  });
  it('no way through a gap it does not fit: none, not one that clips', () => {
    const r = play([[-90, 0, 0, 6], [4, 90, 0, 6], [-90, -84, -90, 60], [84, 90, -90, 60], [-90, 90, 56, 60], [-90, 90, -90, -84]], `return JSON.stringify(go({ x: -40, z: -40, h: Math.PI / 2 }, { x: 2, z: 40 }).length);`);
    assert.equal(r, 0);
  });
  it('the squares drawn round him where he stands beside the rig are not in its way', () => {
    const r = play([[200, 201, 200, 201]], `solid.pass = 2; if (!vsReady()) return JSON.stringify("not ready"); vsHigh = () => 3; llDrawnNear = () => false; for (let x = 20; x < 30; x++) worldObstacles.push({ x, z: 0, r: 0.3, drawn: true });
      const w = go({ x: 0, z: 0, h: Math.PI / 2 }, { x: 60, z: 0, h: Math.PI / 2 }); return JSON.stringify(w.dense.length);`);
    assert.ok(r <= 62, String(r));
  });
  it('a stop where it would have to go on through a dead end is known as one', () => {
    const r = play([[-60, 0, 0, 40], [8.5, 70, 0, 40], [-60, 70, 40, 44]], `const f = { x: 4.2, z: -6, h: 0, straight: true }, out = go(f, { x: -50, z: -30, h: -Math.PI / 2 }).length; const g = { x: 4.2, z: -70, h: 0, straight: true }; return JSON.stringify([out, go(g, { x: -50, z: -30, h: -Math.PI / 2 }).length]);`);
    assert.equal(r[0], 0, 'its nose in the lane: no way out ahead'); assert.ok(r[1] > 0, 'from further back there is one');
  });
});
