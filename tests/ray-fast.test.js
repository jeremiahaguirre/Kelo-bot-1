'use strict';
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/rayfast.js: the same hits as three.js itself, in the same order, from fewer triangles
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'rayfast.js'), 'utf8');
let THREE, win, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, span = (a, b) => a + rnd() * (b - a);
before(async () => { THREE = await import('three'); win = {}; vm.runInNewContext(src, { THREE, window: win, Math, WeakMap, Float64Array, Object }); });

function ray(R, far) {
  const o = new THREE.Vector3(span(-R, R), span(-R, R), span(-R, R)), t = new THREE.Vector3(span(-R, R) / 2, span(-R, R) / 2, span(-R, R) / 2), d = t.sub(o).normalize();
  if (rnd() < 0.3) { d.set(0, 0, 0); d.setComponent(Math.floor(rnd() * 3), rnd() < 0.5 ? 1 : -1); }   // (straight along an axis, as the camera's are)
  return new THREE.Raycaster(o, d, rnd() < 0.5 ? 0 : span(0, 2), far);
}
const tell = l => JSON.stringify(l.map(h => [h.distance, h.point, h.faceIndex, h.instanceId, h.face, h.uv, h.normal, h.object.name]));
function same(o, rays, R) {
  o.updateMatrixWorld(true);
  let met = 0;
  for (let i = 0; i < rays; i++) {
    const c = ray(R, rnd() < 0.3 ? Infinity : span(0.3, 2 * R));
    win.KELO_RAY_PLAIN = true; const plain = []; o.raycast(c, plain);
    win.KELO_RAY_PLAIN = false; const fast = []; o.raycast(c, fast);
    assert.equal(tell(fast), tell(plain));
    met += plain.length;
  }
  return met;
}
const place = o => { o.position.set(1, -2, 0.5); o.rotation.set(0.4, 1.1, -0.3); return o; };

describe('rays against big shapes', () => {
  it('one material, both index and no index, any side', () => {
    const g = new THREE.TorusKnotGeometry(3, 1, 90, 14), mat = new THREE.MeshBasicMaterial();
    for (const side of [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide]) for (const geo of [g, g.toNonIndexed()]) {
      const o = place(new THREE.Mesh(geo, mat.clone())); o.material.side = side; o.scale.set(1, 2, 0.5);
      assert.ok(same(o, 150, 8) > 20);
    }
  });
  it('a box of flat walls, looked at along its own planes', () => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4, 8, 8, 8), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    o.updateMatrixWorld(true);
    for (const y of [2, -2, 0, 0.5, 1]) for (const x of [2, 0, -1]) { const c = new THREE.Raycaster(new THREE.Vector3(x, y, 9), new THREE.Vector3(0, 0, -1)); win.KELO_RAY_PLAIN = true; const a = []; o.raycast(c, a); win.KELO_RAY_PLAIN = false; for (let k = 0; k < 2; k++) { const b = []; o.raycast(c, b); assert.equal(tell(b), tell(a)); } }
  });
  it('groups of materials and a drawn part of the shape', () => {
    const g = new THREE.BoxGeometry(4, 5, 6, 9, 9, 9), o = place(new THREE.Mesh(g, [0, 1, 2, 3, 4, 5].map(() => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))));
    assert.ok(same(o, 200, 8) > 20);
    g.setDrawRange(300, 900); const was = g.drawRange;
    assert.ok(same(o, 200, 8) > 10);
    assert.equal(g.drawRange, was); assert.deepEqual({ ...was }, { start: 300, count: 900 });
  });
  it('a shape that changes is measured anew', () => {
    const g = new THREE.SphereGeometry(3, 30, 20), o = place(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
    same(o, 40, 8);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * 2 + 3); p.needsUpdate = true; g.computeBoundingSphere();
    assert.ok(same(o, 200, 12) > 10);
  });
  it('instanced copies, moved and stretched', () => {
    const g = new THREE.SphereGeometry(0.5, 12, 8), o = place(new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial(), 60)), m = new THREE.Matrix4();
    const lay = () => { for (let i = 0; i < 60; i++) o.setMatrixAt(i, m.compose(new THREE.Vector3(span(-6, 6), span(-6, 6), span(-6, 6)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(), rnd(), rnd())), new THREE.Vector3(span(0.5, 3), span(0.5, 3), span(0.5, 3)))); o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere(); };
    lay(); assert.ok(same(o, 200, 9) > 40);
    lay(); assert.ok(same(o, 200, 9) > 40);
    o.scale.setScalar(1.7); assert.ok(same(o, 200, 9) > 40);
    o.scale.set(1, 2, 1); same(o, 60, 9);
  });
  it('a thing that moves, turns and grows between its rays', () => {
    const o = place(new THREE.Mesh(new THREE.TorusKnotGeometry(2, 0.7, 60, 10), new THREE.MeshBasicMaterial())), root = new THREE.Group(); root.add(o);
    let met = 0;
    for (let k = 0; k < 40; k++) { root.position.set(span(-3, 3), span(-3, 3), 0); root.rotation.y = rnd() * 6; o.rotation.x = rnd() * 6; o.scale.set(span(0.4, 2), span(0.4, 2), span(-2, -0.4)); root.updateMatrixWorld(true); met += same(o, 12, 8); }
    assert.ok(met > 40);
  });
  it('a skinned body as its bones move, and a shape that morphs', () => {
    const g = new THREE.CylinderGeometry(1, 1, 6, 16, 12), n = g.attributes.position.count, at = new Uint16Array(n * 4), w = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const t = (g.attributes.position.getY(i) + 3) / 6; at[i * 4 + 1] = 1; w[i * 4] = 1 - t; w[i * 4 + 1] = t; }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(at, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w, 4));
    const o = new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()), a = new THREE.Bone(), b = new THREE.Bone(); a.add(b); o.add(a); o.updateMatrixWorld(true); o.bind(new THREE.Skeleton([a, b]));
    let met = 0;
    for (let k = 0; k < 15; k++) { b.rotation.z = rnd() * 2; b.position.x = span(-2, 2); o.updateMatrixWorld(true); o.computeBoundingSphere(); met += same(o, 15, 7); }
    assert.ok(met > 20);
    const m = new THREE.SphereGeometry(2, 20, 14), big = m.attributes.position.clone(); for (let i = 0; i < big.count; i++) big.setX(i, big.getX(i) * 2); m.morphAttributes.position = [big];
    const q = new THREE.Mesh(m, new THREE.MeshBasicMaterial()); met = 0;
    for (let k = 0; k < 10; k++) { q.morphTargetInfluences[0] = rnd(); met += same(q, 20, 7); }
    assert.ok(met > 20);
  });
  it('a shape changed after its rays: moved points, other points, another index, interleaved points, a moved copy', () => {
    const g = new THREE.SphereGeometry(3, 30, 20), o = place(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })));
    const change = f => { f(); g.computeBoundingSphere(); assert.ok(same(o, 80, 10) > 10); };
    assert.ok(same(o, 80, 10) > 10);
    for (let k = 0; k < 6; k++) change(() => { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) p.setY(i, p.getY(i) + rnd()); p.needsUpdate = true; });
    change(() => g.setAttribute('position', new THREE.SphereGeometry(4, 30, 20).attributes.position));
    change(() => { const x = g.index; for (let i = 0; i < 600; i++) x.setX(i, x.getX(i + 900)); x.needsUpdate = true; });
    change(() => g.setIndex(new THREE.SphereGeometry(4, 30, 20).index));
    const src = g.attributes.position, buf = new THREE.InterleavedBuffer(new Float32Array(src.count * 5), 5); for (let i = 0; i < src.count; i++) buf.array.set([src.getX(i), src.getY(i), src.getZ(i)], i * 5);
    change(() => g.setAttribute('position', new THREE.InterleavedBufferAttribute(buf, 3, 0)));
    change(() => { for (let i = 0; i < src.count; i++) buf.array[i * 5] *= 1.5; buf.needsUpdate = true; });
    const c = place(new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial(), 12)), m = new THREE.Matrix4();
    for (let k = 0; k < 12; k++) c.setMatrixAt(k, m.makeTranslation(span(-5, 5), span(-5, 5), span(-5, 5)));
    c.computeBoundingSphere(); assert.ok(same(c, 80, 9) > 10);
    for (let k = 0; k < 10; k++) { c.setMatrixAt(k, m.makeTranslation(span(-5, 5), span(-5, 5), span(-5, 5))); c.instanceMatrix.needsUpdate = true; c.count = 12 - (k % 4); c.computeBoundingSphere(); same(c, 30, 9); }
  });
  it('takes about 3 bytes a triangle, once a shape', () => {
    const g = new THREE.SphereGeometry(3, 200, 100), o = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); o.updateMatrixWorld();
    const Real = Float64Array; let bytes = 0; const box = { THREE, window: {}, Math, WeakMap, Object, Float64Array: function (n) { bytes += n * 8; return new Real(n); } };
    const was = THREE.Mesh.prototype._computeIntersections, inst = THREE.InstancedMesh.prototype.raycast; vm.runInNewContext(src, box);
    try { const c = new THREE.Raycaster(new THREE.Vector3(9, 0, 0), new THREE.Vector3(-1, 0, 0)); for (let k = 0; k < 5; k++) o.raycast(c, []); } finally { THREE.Mesh.prototype._computeIntersections = was; THREE.InstancedMesh.prototype.raycast = inst; }
    const each = bytes / (g.index.count / 3); assert.ok(each > 2 && each < 3.5, String(each));
  });
});
