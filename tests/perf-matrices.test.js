'use strict';
// Matrices are worked out only when something moved (js/perf.js perfLazyMatrices). Whatever is moved, turned,
// scaled, put under another parent or brought up to date part-way must end each frame exactly where a full
// recompute puts it, and a still world must not be worked out again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const real = require('three');

const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'perf.js'), 'utf8');
const from = src.indexOf('class KeloMatrixMemo'), to = src.indexOf('const PERF_KEY');
assert.ok(from > 0 && to > from);
const original = { a: real.Object3D.prototype.updateMatrix };
const window = {};
vm.runInNewContext(src.slice(from, to), { THREE: real, window, Object, NaN });
const THREE = real;

// The world matrix worked out from scratch, touching nothing
function fresh(o) {
  const local = o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix.clone();
  return o.parent ? fresh(o.parent).multiply(local) : local;
}
function worst(root) {
  let d = 0;
  root.traverse(o => { const e = fresh(o).elements, w = o.matrixWorld.elements; for (let i = 0; i < 16; i++) d = Math.max(d, Math.abs(e[i] - w[i])); });
  return d;
}
const rng = seed => () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

describe('matrices only when something moved', () => {
  it('replaces the three methods', () => assert.notEqual(THREE.Object3D.prototype.updateMatrix, original.a));

  it('ends every frame where a full recompute would (random moves, new parents, partial and forced updates)', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const r = rng(seed), scene = new THREE.Scene(), all = [scene];
      const pick = () => all[Math.floor(r() * all.length)];
      const under = (a, b) => { for (let o = a; o; o = o.parent) if (o === b) return true; return false; };
      for (let i = 0; i < 80; i++) { const o = i % 7 ? new THREE.Object3D() : new THREE.PerspectiveCamera(); o.position.set(r(), r(), r()); pick().add(o); all.push(o); }
      for (let f = 0; f < 60; f++) {
        for (let k = 0; k < 8; k++) {
          const o = pick(), what = Math.floor(r() * 10);
          if (o === scene) continue;
          if (what === 0) o.position.x += r();
          else if (what === 1) o.rotation.y += r();
          else if (what === 2) o.scale.setScalar(0.5 + r());
          else if (what === 3) { const p = pick(); if (!under(p, o)) p.add(o); }
          else if (what === 4) { const p = pick(); if (!under(p, o)) p.attach(o); }
          else if (what === 5) { o.position.z += r(); o.updateWorldMatrix(true, false); }        // itself but not its children
          else if (what === 6) { const x = o.position.x; o.position.x += 5; o.updateMatrix(); o.position.x = x; } // tried a place, put back
          else if (what === 7) { o.position.y += r(); o.updateMatrixWorld(true); }
          else if (what === 8) o.getWorldPosition(new THREE.Vector3());
          else o.applyMatrix4(new THREE.Matrix4().makeRotationX(r()));
        }
        scene.updateMatrixWorld();
        assert.ok(worst(scene) < 1e-9, `seed ${seed} frame ${f}: ${worst(scene)}`);
      }
    }
  });

  it('a child of a frozen parent follows when the parent is placed by hand', () => {
    const scene = new THREE.Scene(), p = new THREE.Object3D(), c = new THREE.Object3D();
    p.matrixAutoUpdate = false; scene.add(p); p.add(c); c.position.x = 1; scene.updateMatrixWorld();
    p.position.set(4, 0, 0); p.updateMatrix(); scene.updateMatrixWorld();
    assert.equal(c.matrixWorld.elements[12], 5);
  });

  it('a clone starts with its own memory', () => {
    const scene = new THREE.Scene(), a = new THREE.Object3D(); a.position.x = 2; scene.add(a); scene.updateMatrixWorld();
    const g = new THREE.Group(); g.position.x = 10; const b = a.clone(); g.add(b); scene.add(g); scene.updateMatrixWorld();
    assert.equal(b.matrixWorld.elements[12], 12);
  });

  it('works out nothing in a still world, and only the moved branch otherwise', () => {
    const scene = new THREE.Scene();
    for (let i = 0; i < 50; i++) { const g = new THREE.Group(); g.add(new THREE.Object3D(), new THREE.Object3D()); scene.add(g); }
    scene.updateMatrixWorld();
    const M = THREE.Matrix4.prototype, mul = M.multiplyMatrices, com = M.compose; let n = 0;
    M.multiplyMatrices = function (...a) { n++; return mul.apply(this, a); }; M.compose = function (...a) { n++; return com.apply(this, a); };
    try {
      scene.updateMatrixWorld(); assert.equal(n, 0);
      scene.children[7].position.x = 3; scene.updateMatrixWorld(); assert.equal(n, 4); // its own matrix, its world one, and two children
    } finally { M.multiplyMatrices = mul; M.compose = com; }
  });
});
