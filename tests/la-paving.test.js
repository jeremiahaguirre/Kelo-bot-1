'use strict';
// LA's streets (BUG-732): js/lapaving.js
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx } = require('./harness');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), P = src('lapaving.js');

it('a mark on the ground is as big as the real thing, lies flat, looks up and stays inside its own square of the picture', () => {
  const ctx = createGameContext([]); ctx.T3 = require('three');
  runInCtx(ctx, 'THREE = T3; var LA_U = 1.6, laGroundSheetPicture = {}, laGroundSheet = () => ({});' + P.match(/const LA_MARKS = .*\n/)[0].replace('const', 'var') + P.match(/function laMarksMesh[\s\S]*?\n {4}\}\n/)[0]);
  const r = JSON.parse(runInCtx(ctx, `JSON.stringify(Object.keys(LA_MARKS).map((k, n) => { const m = laMarksMesh([[k, 10, 0.06, 20, 0]]), g = m.geometry, p = g.attributes.position.array, u = g.attributes.uv.array, i = g.index.array;
    const v = j => new THREE.Vector3(p[i[j] * 3], p[i[j] * 3 + 1], p[i[j] * 3 + 2]), up = v(1).sub(v(0)).cross(v(2).sub(v(0))).y;
    return { k, w: (p[3] - p[0]) / 1.6, l: (p[8] - p[2]) / 1.6, up, want: LA_MARKS[k], us: [0, 2, 4, 6].map(q => u[q]), vs: [1, 3, 5, 7].map(q => u[q]) }; }))`));
  r.forEach(q => {
    assert.ok(Math.abs(q.w - q.want[1]) < 1e-4 && Math.abs(q.l - q.want[2]) < 1e-4, q.k); assert.ok(q.up > 0, q.k + ' faces up');
    const c = q.want[0] % 4 / 4, row = 1 - (q.want[0] >> 2) / 4;
    q.us.forEach(u => assert.ok(u > c && u < c + 0.25, q.k)); q.vs.forEach(v => assert.ok(v < row && v > row - 0.25, q.k));
  });
});
it('nobody walks into the marks, and the medians have plants, not boxes', () => {
  assert.match(P, /g\.userData\.solidPass = 'flat on the ground'/);
  assert.ok(!/shrubEvery/.test(src('laboulevard.js')));
  assert.match(P, /laScrubPlant\(W, W\.group, list\)/);
});
it('a sealed crack is 6 cm wide wherever it runs (js/floors.js; it was as wide as an arm where the noise lay flat)', () => {
  assert.match(src('floors.js'), /fcm = abs\( fcn \) \/ fcl/); assert.match(src('floors.js'), /0\.03 \+ fcq \* 0\.5 - fcm/);
});
