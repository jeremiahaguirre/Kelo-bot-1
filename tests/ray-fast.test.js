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
});
