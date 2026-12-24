'use strict';
// The fuel trailer to a machine: his truck stood 42 s on the road while its way was looked for (part v9: 190 s live, 303 s here)
const { test } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const play = body => JSON.parse(run(`(() => { worldObstacles.length = 0; const V = { id: 'tow', kind: 'pickup', name: 'A pickup truck' }; ${body} })()`));

test('the room for a rig asks for the ground grid once, not at every place it looks at', () => {
  const n = play(`const was = drvTerrain; let n = 0; drvTerrain = function () { n++; return was(); };
    try { const room = articRoom(V, { x: 0, z: -149 }, [{ x: 60, z: -160 }], 1.83); for (let x = 0; x < 60; x++) for (let z = -160; z < -145; z++) room(x, z); } finally { drvTerrain = was; }
    return JSON.stringify(n);`);
  assert.ok(n <= 1, 'asked for ' + n + ' times');
});

test('truck and fuel trailer turn in beside a machine: with its wider curves a way is found, on the tightest alone the short trailer folds too far', () => {
  const r = play(`const from = { x: -7.8, z: -149.5, h: Math.PI / 2 }, goal = { x: 57.4, z: -161.8, h: 3.62 }, T = FUEL_BOWSER.lenM * 0.8, L = FUEL_BOWSER.hitchM * 1.6;
    // (pickup and bowser as measured in the game; the KX308 at (52.4, -161), the dump truck at (75.5, -161))
    const box = (x, z, x0, x1, z0, z1) => x > x0 && x < x1 && z > z0 && z < z1, room = (x, z) => box(x, z, 48.5, 56.5, -165.5, -150.5) || box(x, z, 71.5, 79.5, -168.5, -153.5) ? 0 : 2;
    const B = bends => ({ kp: -3.86, Lt: L, front: [-1.9, 0, 1.9], back: [L - T / 2, L, L + T - 1.83], bx: from.x - 7, bz: from.z, bends });
    const go = bends => { const w = articAtOnce(articWayJob(V, { turnR: 4.64 }, from, goal, [goal], room, B(bends), FUEL_TOW_LOOKS)); return w.length ? w.dense : null; };
    const w = go(FUEL_TOW_BENDS), end = w && w[w.length - 1];
    return JSON.stringify({ tight: Boolean(go([1])), ok: Boolean(w), off: end && Math.hypot(end.x - goal.x, end.z - goal.z), h: end && Math.cos(end.h - goal.h), hit: w && w.some(p => !room(p.x, p.z)) });`);
  assert.equal(r.tight, false);
  assert.equal(r.ok, true); assert.ok(r.off < 0.6, 'ends ' + r.off + ' u off'); assert.ok(r.h > 0.99); assert.equal(r.hit, false);
});
