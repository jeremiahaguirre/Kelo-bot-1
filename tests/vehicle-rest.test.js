'use strict';
// A loose thing that is laid down rests: the canoe's and the kayak's paddle, tied up (js/gearmodels.js rowboatOarPose), lie on the boat at
// two places at least, one on either side of their middle, and go into nothing. Measured on the shapes of the files, straight down.
const { it } = require('node:test'), assert = require('node:assert/strict'), path = require('node:path');
const { read, THREE } = require('./machine-attach.js'), { createGameContext, runInCtx } = require('./harness');
const CELL = 0.005, TOUCH = 0.003, DEEP = 0.004;
function shapesOf(file, name) {
  const root = read(path.join(__dirname, '../assets/models/vehicles', file)); root.updateMatrixWorld(true);
  const node = root.getObjectByName(name), inv = node.matrixWorld.clone().invert(), boat = [], thing = [], v = new THREE.Vector3();
  root.traverse(o => { let its = false; for (let a = o; a; a = a.parent) if (a === node) its = true; (o.prims || []).forEach(({ P, I }) => { for (const i of I) { v.fromArray(P, i * 3).applyMatrix4(o.matrixWorld); if (its) thing.push(v.clone().applyMatrix4(inv)); else boat.push(v.x, v.y, v.z); } }); });
  return { boat, thing };
}
// The boat's surfaces from above, below `top` (a thing on the floor lies under the thwarts)
function heights(T, top) {
  const H = new Map();
  for (let t = 0; t < T.length; t += 9) {
    const a = T.slice(t, t + 9); if (Math.max(a[1], a[4], a[7]) > top) continue; const D = (a[5] - a[8]) * (a[0] - a[6]) + (a[6] - a[3]) * (a[2] - a[8]); if (Math.abs(D) < 1e-12) continue;
    for (let i = Math.floor(Math.min(a[0], a[3], a[6]) / CELL); i <= Math.max(a[0], a[3], a[6]) / CELL; i++) for (let j = Math.floor(Math.min(a[2], a[5], a[8]) / CELL); j <= Math.max(a[2], a[5], a[8]) / CELL; j++) {
      const x = i * CELL, z = j * CELL, u = ((a[5] - a[8]) * (x - a[6]) + (a[6] - a[3]) * (z - a[8])) / D, w = ((a[8] - a[2]) * (x - a[6]) + (a[0] - a[6]) * (z - a[8])) / D; if (u < 0 || w < 0 || u + w > 1) continue;
      const y = u * a[1] + w * a[4] + (1 - u - w) * a[7], k = i * 1e5 + j; if (!(H.get(k) >= y)) H.set(k, y);
    }
  }
  return H;
}
for (const [file, build, top] of [['kayak.glb', 'kayakBoatModel()', 9], ['canoe.glb', 'canoeBoatModel()', 0.2]]) it(`${file}: the paddle laid down rests at two places`, () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/items3d.js', 'js/gearmodels.js'], { THREE: { ...THREE } });
  const pose = JSON.parse(runInCtx(ctx, `(() => { const d = ${build}.userData.paddle.userData; return JSON.stringify([d.stowPos.toArray(), d.stowQuat.toArray()]); })()`));
  const { boat, thing } = shapesOf(file, 'paddle'), H = heights(boat, top), M = new THREE.Matrix4().compose(new THREE.Vector3(...pose[0]), new THREE.Quaternion(...pose[1]), new THREE.Vector3(1, 1, 1)), on = []; let deepest = 0, sum = 0, n = 0;
  for (let i = 0; i < thing.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = thing[i + a], q = thing[i + b], m = Math.max(1, Math.ceil(p.distanceTo(q) / 0.012)); for (let k = 0; k < m; k++) { const s = p.clone().lerp(q, k / m).applyMatrix4(M), h = H.get(Math.round(s.x / CELL) * 1e5 + Math.round(s.z / CELL)); sum += s.x; n++; if (h === undefined) continue; deepest = Math.max(deepest, h - s.y); if (Math.abs(s.y - h) < TOUCH) on.push(s.x); } }
  const mid = sum / n; assert.ok(deepest < DEEP, `it is ${(deepest * 1000).toFixed(0)} mm inside the boat`);
  assert.ok(on.some(x => x < mid - 0.15) && on.some(x => x > mid + 0.15), `rests at ${on.length ? Math.min(...on).toFixed(2) + ' to ' + Math.max(...on).toFixed(2) : 'nothing'}, its middle at ${mid.toFixed(2)}`);
});
