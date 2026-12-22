'use strict';
// BUG-211: on foot in winter he keeps to bare ground where the snow would take him longer, and goes straight where it
// would not. BUG-219: a slow frame takes him on by a twelfth of a second of walking at most.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { ctx, run } = loadBundle();
const ask = code => { run(`globalThis.__o = JSON.stringify((() => { ${code} })())`); return JSON.parse(ctx.__o); };
// deep snow everywhere but a bare lane round the north: x -40 to -10 at z -20, and both ways down to z -8
run(`worldObstacles.length = 0; obstacleVersion++; state.riding = null; laIsAway = () => false; currentSeason = () => 'Winter'; inDeepSnow = p => inSnow(p);
  globalThis.__bare = p => (Math.abs(p.z + 20) < 1.2 && p.x > -41 && p.x < -9) || ((Math.abs(p.x + 40) < 1.2 || Math.abs(p.x + 10) < 1.2) && p.z > -21 && p.z < -7);
  inSnow = p => p.z < 6 && !__bare(p); globalThis.__gear = 0.28; snowWalkFactor = p => (inSnow(p) ? __gear : 1);
  for (let i = 0; i < 1e5 && pathSnow.doneAt === -Infinity; i++) pathSnowLook();`);
const way = `const a = { x: -10, z: -8 }, b = { x: -40, z: -8 }, w = findPath(a, b); return { len: pathLength(a, w), north: Math.min(...w.map(q => q.z)), shut: currentPathPartial };`;

test('round by the bare lane when the snow is deep, straight on with skis or on a ride', () => {
  const deep = ask(way);
  assert.equal(deep.shut, false); assert.ok(deep.north < -18, `went to z ${deep.north}`); assert.ok(deep.len > 40 && deep.len < 58, `${deep.len} u`);
  assert.ok(Math.abs(ask('__gear = 1.15; ' + way).len - 30) < 0.1);
  assert.ok(Math.abs(ask("__gear = 0.28; state.riding = 'x'; const c = pathSnowCosts(); state.riding = null; return { len: c === null ? 30 : 0 };").len - 30) < 0.1);
});

test('a short bit of snow is walked through, not gone round', () => {
  const r = ask(`const a = { x: -26, z: -8 }, b = { x: -26, z: -9.5 }, w = findPath(a, b); return pathLength(a, w);`);
  assert.ok(r < 1.6, `${r} u`);
});

test('one slow frame: five steps of walking at most, and he is still on the move after it', () => {
  const r = ask(`const n = []; let walked = 0; keloWalkStep = () => { walked++; keloMotion.simStep = keloSim.step; };
    let t = 100; keloSimAdvance(t); for (const ms of [16.7, 16.7, 60, 170, 16.7, 250]) { const real = keloSim.real; if (real) state.botPos = real; walked = 0; keloSimAdvance(t += ms / 1000); n.push([walked, keloSim.steps, keloMotion.simStep === keloSim.step]); }
    state.riding = 'v'; walked = 0; state.botPos = keloSim.real; keloSimAdvance(t += 0.17); const ride = walked; state.riding = null; return { n, ride };`);
  for (const [walked, , on] of r.n) { assert.ok(walked <= 5, `${walked} steps`); assert.equal(on, true); }
  assert.ok(r.n[3][1] >= 9 && r.n[3][0] === 5); assert.ok(r.ride >= 9, 'a vehicle keeps its pace');
});
