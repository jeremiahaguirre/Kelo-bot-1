'use strict';
// What gives way looks like it (js/breakage.js): bent metal is bent without stretching, a snapped handle is two pieces,
// torn cloth has a rip, squashed cardboard is flat; the whole thing's model is untouched.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');
const { run } = loadReal();
const size = n => JSON.parse(run(`(() => { const s = new THREE.Box3().setFromObject(buildItemModel3D(${JSON.stringify(n)}, { label: false })).getSize(new THREE.Vector3()); return JSON.stringify([s.x, s.y, s.z]); })()`));
const area = n => Number(run(`(() => { let A = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); buildItemModel3D(${JSON.stringify(n)}, { label: false }).traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : p.count, at = i => I ? I.getX(i) : i; o.updateWorldMatrix(true, false); for (let i = 0; i + 2 < n; i += 3) { a.fromBufferAttribute(p, at(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, at(i + 1)).applyMatrix4(o.matrixWorld).sub(a); c.fromBufferAttribute(p, at(i + 2)).applyMatrix4(o.matrixWorld).sub(a); A += b.cross(c).length() / 2; } }); return A; })()`));

it('a bent steel sheet is bent: shorter, higher, and no steel is lost', () => {
  const a = size('A sheet of steel'), b = size('Bent sheet of steel'), L = Math.max(...a);
  assert.ok(Math.max(b[0], b[2]) < L * 0.97 && b[1] > a[1] * 5, JSON.stringify([a, b]));
  assert.ok(Math.abs(area('Bent sheet of steel') / area('A sheet of steel') - 1) < 0.03);
});
it('squashed cardboard is flat, a torn tarp has lost no more than its rip', () => {
  const a = size('A cardboard box'), b = size('Squashed cardboard box'); assert.ok(b[1] < a[1] * 0.45 && b[1] > a[1] * 0.2, JSON.stringify([a, b]));
  const r = area('Torn tarp') / area('A tarp'); assert.ok(r < 0.99 && r > 0.8, `${r}`);
});
it('a snapped shovel is changed, a whole one is not', () => {
  assert.notDeepEqual(size('Snapped shovel').map(v => v.toFixed(3)), size('A shovel').map(v => v.toFixed(3)));
  assert.equal(run(`(() => { const m = buildItemModel3D('A shovel', { label: false }); return m.userData.brokenAs || ''; })()`), '');
});
it('a round of firewood stands, holds the first stroke and splits at the next', () => {
  assert.deepEqual(JSON.parse(run(`(() => { const r = [0, 1, 2].map(splitStroke), n = splitWork.group.children.length; splitDone(); return JSON.stringify([...r, n, splitWork.group]); })()`)), ['stands', 'holds', 'snaps', 1, null]);
});
