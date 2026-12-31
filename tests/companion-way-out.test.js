'use strict';
// The dog behind the house: let into a wall's margin for a ball that lay there, it was not let out again for the next one.
const test = require('node:test'), assert = require('node:assert'), { loadBundle } = require('./bundle-sandbox.js');
test('out of a margin it may no longer be in, away from the wall and never nearer to it', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    companionMinObstacleDist = (x, z) => x; companionPosBlocked = (x, z) => x < 0.55; companionLakeMaxZ = () => 1e9;   // (a wall along x = 0, its margin 0.55 wide)
    const c = { pos: { x: 0.2, z: 5 }, heading: Math.PI, speed: 0, stuckTime: 0, nav: null }, goal = { x: 0.9, z: 25 }; let secs = 0;
    companionWaypoint = (c, gx, gz, t, out) => { out.x = 0.2; out.z = 25; return out; };   // (its way leads along inside the margin)
    const at = companionWayOut(c, goal);
    for (let i = 0; i < 300 && c.pos.x < 0.55; i++) { companionGameClock += 1 / 30; const m = companionStep(c, goal, 3, 1 / 30, {}); c.stuckTime = m < 0.002 ? c.stuckTime + 1 / 30 : 0; secs += 1 / 30; }
    return JSON.stringify({ at, x: c.pos.x, secs }); })()`));
  assert.ok(r.at.x >= 0.55 && r.at.x < 0.8, JSON.stringify(r)); assert.ok(r.x >= 0.55, 'free'); assert.ok(r.secs < 5, `${r.secs} s`);
});
test('asked only of what stands near it, its step is let through where it would be with every thing in the world asked', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, was = worldObstacles, far = []; let other = 0, blocked = 0, most = 0, ways = 0, near = 0;
    worldObstacles = []; for (let i = 0; i < 900; i++) worldObstacles.push(i % 3 ? { x: rnd() * 90 - 45, z: rnd() * 90 - 45, r: 0.2 + rnd() * 1.5 } : { x: rnd() * 90 - 45, z: rnd() * 90 - 45, hw: 0.2 + rnd() * 9, hd: 0.2 + rnd(), rot: rnd() * 3 }); obstacleVersion++;
    companionNoGo = () => ''; companionLakeMaxZ = () => 1e9; let asked = 0; const probe = obstacleProbe; obstacleProbe = function (...a) { asked++; return probe(...a); };
    for (let i = 0; i < 600; i++) { const c = { pos: { x: rnd() * 60 - 30, z: rnd() * 60 - 30 } }, among = companionThings(c), x = c.pos.x + rnd() - 0.5, z = c.pos.z + rnd() - 0.5, goal = { x: x + rnd() * 4, z };
      const a = companionPosBlocked(x, z, goal); if (a) blocked++; if (a !== companionPosBlocked(x, z, goal, among) || companionEscapesBlock(c.pos.x, c.pos.z, x, z, goal) !== companionEscapesBlock(c.pos.x, c.pos.z, x, z, goal, among)) other++;
      asked = 0; const w = companionWayOut(c, goal); most = Math.max(most, asked); if (!w) continue; ways++; const from = companionMinObstacleDist(c.pos.x, c.pos.z, goal), L = Math.hypot(w.x - c.pos.x, w.z - c.pos.z); if (companionPosBlocked(w.x, w.z, goal)) near++;
      for (let q = 0.1; q < L - 0.05; q += 0.1) if (companionMinObstacleDist(c.pos.x + (w.x - c.pos.x) * q / L, c.pos.z + (w.z - c.pos.z) * q / L, goal) < Math.min(8, from) - 0.031) { near++; break; } }
    worldObstacles = was; return JSON.stringify({ other, blocked, ways, near, most }); })()`));
  assert.equal(r.other, 0, JSON.stringify(r)); assert.equal(r.near, 0, JSON.stringify(r)); assert.ok(r.blocked > 60 && r.blocked < 590 && r.ways > 60, JSON.stringify(r)); assert.ok(r.most < 60000, 'things asked in one search: ' + r.most);
});
