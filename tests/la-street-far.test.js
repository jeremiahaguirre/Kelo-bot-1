'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => { const b = fs.readFileSync(path.join(__dirname, '..', 'assets', 'models', 'studio', f)), n = b.readUInt32LE(12), j = JSON.parse(b.toString('utf8', 20, 20 + n)); return j; };
const size = j => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let tris = 0, meshes = 0; for (const o of j.nodes) if (o.mesh !== undefined) for (const p of j.meshes[o.mesh].primitives) { const a = j.accessors[p.attributes.POSITION], s = o.scale || [1, 1, 1], t = o.translation || [0, 0, 0]; meshes++; tris += j.accessors[p.indices].count / 3; for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], a.min[k] / (a.normalized ? 32767 : 1) * s[k] + t[k]); hi[k] = Math.max(hi[k], a.max[k] / (a.normalized ? 32767 : 1) * s[k] + t[k]); } } return { lo, hi, tris, meshes }; };
// tools/blender/studio/set_far.py: made again whenever a set is
it('the street sets have far shapes of the same size, in two meshes, of less than half the triangles', () => {
  for (const n of ['coffee', 'saloon', 'palace']) {
    const a = size(read(`set-${n}.glb`)), b = size(read(`set-${n}-far.glb`));
    assert.equal(b.meshes, 2, n); assert.ok(b.tris < a.tris * 0.5, `${n}: ${b.tris} of ${a.tris}`);
    for (let k = 0; k < 3; k++) { assert.ok(Math.abs(a.lo[k] - b.lo[k]) < 0.12, `${n} low ${k}: ${a.lo[k]} ${b.lo[k]}`); assert.ok(Math.abs(a.hi[k] - b.hi[k]) < 0.12, `${n} high ${k}: ${a.hi[k]} ${b.hi[k]}`); }
  }
});
it('each picture gets the whole set near and the far shape far off, one of the two always, and the set stays solid', () => {
  const ctx = { LA_ORIGIN: { x: 12000, z: 0 }, Math, console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'lastudiolot.js'), 'utf8'), ctx);
  const F = { x: -41, z: -84, w: 35, h: 12, far: { visible: false }, set: { visible: true, userData: {} } }, W = { studio: { backlot: { fronts: { DINER: F } } } };
  const look = (x, y, z) => { ctx.W = W; ctx.cam = { matrixWorld: { elements: [...Array(12).fill(0), 12000 + x, y, z, 1] } }; vm.runInContext('laStreetLook(W, cam)', ctx); assert.notEqual(F.far.visible, F.set.visible); return F.far.visible; };
  assert.equal(look(-41, 5, 0), false); assert.equal(look(-250, 5, 40), true); assert.equal(F.set.userData.solidKept, true);
  assert.equal(look(-41, 5, -84 + 8 + 135), true); assert.equal(look(-41, 5, -84 + 8 + 125), false); assert.equal(look(-41, 5, -84 + 8 + 135), false); assert.equal(F.set.userData.solidKept, false);   // (between the two it stays as it is)
});
