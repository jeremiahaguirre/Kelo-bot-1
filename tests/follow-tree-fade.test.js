'use strict';
// One tree of a wood (hundreds in one mesh) fades before the lens and goes back into its row (BUG-575, js/followcam.js fcamRowKeep)
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('../node_modules/three');
const src = fs.readFileSync(path.join(__dirname, '../js/followcam.js'), 'utf8'), from = src.indexOf('const fcamFades ='), to = src.indexOf('// (the view is not over his shoulder now');
it('the tree between the lens and him fades, crown and trunk together, the rest of the wood stands, and all is as it was after', () => {
  const scene = new THREE.Scene(), n = 40, mk = g => new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(), n);
  const crown = mk(new THREE.ConeGeometry(1.25, 4, 8).translate(0, 3, 0)), trunk = mk(new THREE.CylinderGeometry(0.1, 0.2, 1.4, 5).translate(0, 0.7, 0)), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.makeScale(i === 7 ? 9.6 : 1, i === 7 ? 9.6 : 1, i === 7 ? 9.6 : 1).setPosition(i === 7 ? 0 : 60 + i * 5, i === 7 ? -14 : 0, i === 7 ? 8 : 0);   // (the firs at the gold vein are 27 m tall, the lens inside the crown)
    crown.setMatrixAt(i, m); trunk.setMatrixAt(i, m); crown.setColorAt(i, new THREE.Color(0.5, 0.6, 0.7)); }
  scene.add(crown, trunk); scene.updateMatrixWorld(true);
  const hang = (x, z) => { const g = new THREE.Group(); g.userData.pickOf = { x, z }; for (let i = 0; i < 3; i++) { const q = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05), new THREE.MeshStandardMaterial(), 1); q.position.set(x + i * 0.2, 2, z); g.add(q); } return g; }, fruit = hang(0, 8), far = hang(60, 0);
  const before = [Array.from(crown.instanceMatrix.array), Array.from(trunk.instanceMatrix.array)];
  const ctx = vm.createContext({ THREE, scene, farmPick: { loose: [fruit, far] }, window: { KELO_ROWS: [[crown, trunk]] }, console, Map, WeakMap, performance: { now: () => ctx.t }, t: 1000, fcamOpened: new Map(), fcamMeshes: new Map(), fcamNear: [], fcamAlong: () => [], fcamOwn: null, fcamIsOwn: () => false, fcamRide: () => null, EXPLORE_ARM_AXES: [], fcamLook() {}, fcamCast: () => Infinity,   // (nothing solid ahead of him)
    fcamView: { p: { x: 0, y: 2, z: 0 } }, camera: { fov: 56, aspect: 16 / 9 }, fcamPivot: { x: 0, y: 2, z: 6 }, state: {}, keloGroup: { position: { x: 0, y: 0, z: 6 }, rotation: { y: 0 } } });
  const K = [...src.matchAll(/^const (FCAM_FADE\w+)[^\n]*/gm)].map(q => q[0]).join('\n');
  vm.runInContext('var fcamAtWork = () => false;' + K + '\nfunction fcamMeshHit(c, o, d, a, b) { const x = c.box; for (let t = a; t < b; t += 0.05) { const X = o.x + d.x * t, Y = o.y + d.y * t, Z = o.z + d.z * t; if (X > x[0] && X < x[3] && Y > x[1] && Y < x[4] && Z > x[2] && Z < x[5]) return t; } return Infinity; }\n' + src.slice(from, to) + '\nthis.F = { fcamFades, fcamFadeStep, fcamRowOut };', ctx);
  const look = (k, T) => { for (let i = 0; i < k; i++) { ctx.t += 100; ctx.F.fcamFadeStep(T, 0.05); } }, at = (q, i) => { q.getMatrixAt(i, m); return m.elements[5]; };
  look(30, { x: 0, y: 2, z: 6 });
  const own = scene.children.filter(o => o.userData.fcamRow);
  assert.equal(own.length, 2, 'crown and trunk on their own');
  own.forEach(o => { assert.ok(o.material.opacity < 0.5, 'faded'); assert.equal(o.count, 1); });
  assert.deepEqual([at(crown, 7), at(trunk, 7), at(crown, 8), at(trunk, 6)], [0, 0, 1, 1], 'only this one left its row');
  // (the fruit he has not picked hangs by itself by then, js/farmpick.js: it goes with its tree; one he takes in his hand is whole again)
  assert.ok(fruit.children.every(q => q.material.opacity < 0.5), 'the fruit fades with its tree'); assert.ok(far.children.every(q => q.material.opacity === 1), 'not another tree\'s');
  const taken = fruit.children[0]; new THREE.Group().add(taken); look(30, { x: 0, y: 2, z: 6 }); assert.equal(taken.material.opacity, 1, 'the one he picked'); assert.ok(fruit.children.every(q => q.material.opacity < 0.5));
  ctx.keloGroup.position.x = 40; ctx.fcamView.p.x = 40; ctx.fcamPivot.x = 40;
  look(60, { x: 40, y: 2, z: 6 });
  assert.ok(fruit.children.every(q => q.material.opacity === 1 && !q.userData.fcamRow), 'and the fruit back with it');
  assert.equal(scene.children.length, 2); assert.equal(ctx.F.fcamRowOut.size, 0); assert.equal(ctx.F.fcamFades.size, 0);
  assert.deepEqual([Array.from(crown.instanceMatrix.array), Array.from(trunk.instanceMatrix.array)], before);
});
