'use strict';
// A mesh is left out of the picture when its bounding ball is out of view, so the ball has to hold everything it draws
// (BUG-148: the aggregate plant's gravel heaps were 700 u from theirs, their copies' places counted twice).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const THREE = require('three');

const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
// (the helpers themselves on the real three.js: the bundle's sandbox has only a stand-in for it)
const part = (src, name) => { const i = src.indexOf(`function ${name}(`); assert.ok(i >= 0, name); return src.slice(i, src.indexOf('\n    }\n', i) + 7); };
const src = read('perf.js');
const ctx = vm.createContext({ THREE, perfMatrix: new THREE.Matrix4(), perfTmpVec: new THREE.Vector3(), perfTmpPos: new THREE.Vector3(), perfTmpScale: new THREE.Vector3(), perfTmpColor: new THREE.Color() });
vm.runInContext(['perfStandIns', 'perfInstanceBounds', 'perfBallOf', 'perfDriftBall', 'perfInstances'].map(n => part(src, n)).join('\n'), ctx);

// how far the furthest corner drawn sticks out of the ball and the box
function out(mesh) {
  const p = mesh.geometry.attributes.position, m = new THREE.Matrix4(), v = new THREE.Vector3(); let ball = 0, box = 0;
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    for (let j = 0; j < p.count; j++) {
      v.fromBufferAttribute(p, j).applyMatrix4(m);
      ball = Math.max(ball, v.distanceTo(mesh.boundingSphere.center) - mesh.boundingSphere.radius); box = Math.max(box, mesh.boundingBox.distanceToPoint(v));
    }
  }
  return Math.max(ball, box);
}
const place = (x, y, z, s = 1) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.scale.setScalar(s); return o; };

describe('Bounding balls', () => {
  it('of many copies hold every copy, and are no bigger than they need to be', () => {
    const heaps = ctx.perfInstances(new THREE.ConeGeometry(2, 3, 12), null, [place(190, 1, -60, 2), place(197, 1, -66), place(185, 1, -70, 1.5)]);
    assert.ok(out(heaps) < 0.01, `copies ${out(heaps)} u outside`);
    assert.ok(heaps.boundingSphere.radius < 15, `radius ${heaps.boundingSphere.radius}`);
    const boxes = ctx.perfStandIns([{ x: 120, y: 0, z: 40, w: 9, h: 2, d: 5, rotY: 0.6 }, { x: 140, y: 3, z: 44, w: 1, h: 1, d: 12 }]);
    assert.ok(out(boxes) < 0.01, `stand-ins ${out(boxes)} u outside`);
    assert.ok(boxes.boundingSphere.radius < 25);
  });

  it('stay right when three works them out again, when copies move and when one is put away', () => {
    const im = ctx.perfInstances(new THREE.BoxGeometry(1, 1, 1), null, [place(100, 0, 100), place(104, 0, 100)]);
    im.computeBoundingSphere(); im.computeBoundingBox();
    assert.ok(out(im) < 0.01 && im.boundingSphere.radius < 4, 'worked out again');
    im.setMatrixAt(1, new THREE.Matrix4().makeTranslation(160, 0, 100)); ctx.perfInstanceBounds(im);
    assert.ok(out(im) < 0.01, 'moved');
    im.setMatrixAt(1, new THREE.Matrix4().makeScale(0, 0, 0)); ctx.perfInstanceBounds(im);
    assert.ok(im.boundingSphere.radius < 1, 'a copy put away does not count');
    assert.equal(ctx.perfBallOf(im), im.boundingSphere);
  });

  it('of drifting points hold their way too', () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 6, 0, 10, 6, 0], 3));
    const p = ctx.perfDriftBall(new THREE.Points(g), 6.3);
    assert.ok(new THREE.Vector3(10, 0, 1).distanceTo(g.boundingSphere.center) < g.boundingSphere.radius && p.isPoints);
  });

  it('no copy set keeps the ball of all its copies on its geometry without one of its own', () => {
    for (const f of fs.readdirSync(path.join(__dirname, '..', 'js')).filter(f => f.endsWith('.js'))) {
      const s = read(f), at = [...s.matchAll(/^.*\b(\w+)\.geometry\.boundingSphere = new THREE\.Sphere\(.*$/gm)];
      at.forEach(m => assert.match(s.slice(m.index, m.index + 400), new RegExp(`${m[1]}\\.boundingSphere\\b`), `js/${f}: ${m[0].trim().slice(0, 90)}`));
    }
  });
});
