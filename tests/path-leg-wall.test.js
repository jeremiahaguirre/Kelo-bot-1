'use strict';
// js/scene.js pathOffGridLeg: before a long wall he goes round the end that is nearer to him, wherever he stands. Looked for in a narrow strip round the
// straight line, only one of the ends lay in it, now the one, now the other: he paced to and fro before the wall till the job gave up
const { test } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
test('the way round a long wall is the shorter one, from every place before it', () => {
  const r = JSON.parse(run(`JSON.stringify((() => { const out = []; for (const cut of [-44, -65, -86]) { worldObstacles.length = 0;   // (the wall in two lengths, of which the straight line meets one)
    for (const [a, b] of [[-106, cut], [cut, -24]]) worldObstacles.push({ x: 415, z: (a + b) / 2, hw: 0.5, hd: (b - a) / 2 + 0.2, rot: 0 });
    const to = { x: 477, z: -62 }; for (const x of [403, 412]) for (let z = -100; z <= -30; z += 7) { currentPathPartial = false; const p = { x, z }, way = pathOffGridLeg(p, to), round = e => Math.hypot(415 - x, e - z) + Math.hypot(to.x - 415, to.z - e); let L = 0, a = p; for (const w of way) { L += Math.hypot(w.x - a.x, w.z - a.z); a = w; }
      out.push([cut, x, z, currentPathPartial, +(L / Math.min(round(-23), round(-107))).toFixed(2)]); } } return out; })())`));
  assert.ok(r.length === 66); assert.deepEqual(r.filter(q => q[3] || q[4] > 1.12), []);
});
