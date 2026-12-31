'use strict';
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// js/homerest.js: what is out of the picture, out of the sun's box and not near him is not asked in every frame whether it moved. Whatever moves, comes, goes or is looked at meanwhile:
// all that is in the picture or casts into it, and all that is near him, stands where it stands (1500 random frames)
it('at home, what nobody sees rests, and nothing that is seen stands where it was', async () => {
  const THREE = await import('three'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1.6, 0.1, 900), P = THREE.Object3D.prototype, was = { up: P.updateMatrixWorld, whole: P.updateWorldMatrix, local: P.updateMatrix, add: P.add, attach: P.attach };
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, M = new THREE.Matrix4(), fr = c => new THREE.Frustum().setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), c.coordinateSystem, c.reversedDepth);
  const sun = new THREE.DirectionalLight(); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  const kelo = new THREE.Group(), him = kelo.position, vehicleMeshes = {};
  const ctx = { THREE, scene, camera: cam, renderer: { shadowMap: { enabled: true } }, console, sunLight: sun, keloGroup: kelo, vehicleMeshes, indoorTrip: { active: false }, WeakMap, Math }; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['matrixfast.js', 'homerest.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8'), ctx);
  const geo = new THREE.BoxGeometry(2, 3, 2), put = (o, x, z) => (o.position.set(x, 0, z), o), mesh = () => new THREE.Mesh(geo);
  const machine = (n, w) => { const g = new THREE.Group(), arm = new THREE.Group(); for (let i = 0; i < n; i++) g.add(put(mesh(), rnd() * w - w / 2, rnd() * w - w / 2)); arm.add(put(mesh(), 2, 0), mesh()); g.add(arm); g.arm = arm; return g; };
  const all = [], halls = Array.from({ length: 6 }, () => { const h = put(new THREE.Group(), rnd() * 400 - 200, rnd() * 400 - 200); h.add(new THREE.PointLight()); for (let i = 0; i < 8; i++) { const m = put(machine(7, 8), rnd() * 60 - 30, rnd() * 60 - 30); all.push(m); h.add(m); } return h; });
  const cars = Array.from({ length: 10 }, (_, i) => { const g = put(machine(8, 6), rnd() * 300 - 150, rnd() * 300 - 150); g.add(new THREE.SpotLight()); all.push(g); return vehicleMeshes['v' + i] = g; });
  const own = machine(7, 6); own.matrixAutoUpdate = false; all.push(own); scene.add(...halls, ...cars, own, kelo, sun, sun.target);
  const far = (a, b) => Math.max(...a.elements.map((v, i) => Math.abs(v - b.elements[i]))), wrong = () => { let bad = 0, seen = 0; const eye = fr(cam), low = fr(sun.shadow.camera), ball = new THREE.Sphere();
    const go = (o, up) => { const m = (o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix.clone()).premultiply(up); if (o.isMesh) { ball.copy(geo.boundingSphere || (geo.computeBoundingSphere(), geo.boundingSphere)).applyMatrix4(m); if (eye.intersectsSphere(ball) || low.intersectsSphere(ball) || ball.distanceToPoint(him) < 12) { seen++; if (far(m, o.matrixWorld) > 1e-6) bad++; } } o.children.forEach(c => go(c, m)); };
    scene.children.forEach(o => go(o, new THREE.Matrix4())); return [bad, seen]; };
  const there = o => { while (o && o !== scene) o = o.parent; return Boolean(o); };
  let a = 0, seen = 0, rests = 0, stale = 0;
  try {
    const step = f => {
      a += rnd() < 0.02 ? rnd() * 6 : 0.01; him.set(Math.cos(f / 300) * 100, 0, Math.sin(f / 200) * 100); cam.position.set(him.x - Math.cos(a) * 9, 5, him.z - Math.sin(a) * 9); cam.lookAt(him.x, 1.5, him.z); cam.updateMatrixWorld();
      sun.position.set(him.x + 40, 90, him.z + 20); sun.target.position.set(him.x, 0, him.z); all.forEach((m, i) => { m.arm.rotation.y = Math.sin(f / 9 + i); });
      cars.forEach((c, i) => { c.position.x += Math.cos(i) * 0.3; c.position.z += Math.sin(i) * 0.3; if (Math.hypot(c.position.x, c.position.z) > 200) c.position.set(-c.position.x * 0.9, 0, -c.position.z * 0.9); });
      own.matrix.makeTranslation(Math.cos(f / 150) * 120, 0, Math.sin(f / 170) * 120);
      const h = halls[(rnd() * halls.length) | 0], m = all[(rnd() * 48) | 0];
      if (rnd() < 0.05) m.add(put(mesh(), rnd() * 60 - 30, rnd() * 60 - 30));                                     // (something put down, far outside of it too)
      if (rnd() < 0.05 && m.children.length > 4) m.remove(m.children.find(o => o.isMesh));
      if (rnd() < 0.02) (m.parent === scene ? h : scene).add(m);                                                    // (a machine taken out, or to another hall)
      if (rnd() < 0.02) { const q = cars[(rnd() * 10) | 0]; if (q.parent) scene.remove(q); else { const box = put(new THREE.Group(), 0, 0); box.add(q); scene.add(rnd() < 0.5 ? q : box); } }   // (a vehicle taken away while it rests, and put back in something new)
      scene.updateMatrixWorld();
    };
    for (let f = 0; f < 1500; f++) { step(f); const [bad, n] = wrong(); assert.equal(bad, 0, 'frame ' + f); seen += n; if (f > 300) all.filter(there).forEach(o => { const m = o.arm.matrix; stale += Math.abs(Math.atan2(-m.elements[2], m.elements[0]) - o.arm.rotation.y) > 1e-6 ? 1 : 0; rests++; }); }
    assert.ok(seen > 1500, 'seen ' + seen); assert.ok(stale > rests * 0.4, `at rest: ${stale} of ${rests}`);
    // switched off: every place is worked out again
    ctx.window.KELO_HOME_REST_OFF = true; step(1501); all.filter(there).forEach(o => assert.ok(Math.abs(Math.atan2(-o.arm.matrix.elements[2], o.arm.matrix.elements[0]) - o.arm.rotation.y) < 1e-6));
    // the check itself sees a thing that rests in the picture
    ctx.window.KELO_HOME_REST_OFF = false; vm.runInContext('HOME_REST.him = -1e9; homeRest.eyeWas = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = () => false', ctx); let bad = 0;
    for (let f = 1502; f < 1560; f++) { step(f); THREE.Frustum.prototype.intersectsSphere = vm.runInContext('homeRest.eyeWas', ctx); bad += wrong()[0]; THREE.Frustum.prototype.intersectsSphere = () => false; }
    THREE.Frustum.prototype.intersectsSphere = vm.runInContext('homeRest.eyeWas', ctx); assert.ok(bad > 0, 'broken on purpose and not seen');
  } finally { P.updateMatrixWorld = was.up; P.updateWorldMatrix = was.whole; P.updateMatrix = was.local; P.add = was.add; P.attach = was.attach; }
});
