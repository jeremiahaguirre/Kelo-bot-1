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
