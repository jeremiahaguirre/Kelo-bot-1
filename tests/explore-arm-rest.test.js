'use strict';
// The Explore camera's arm at rest (js/explore.js exploreArm): the same lens as when it looks every frame, with a third of the
// rays; anything that moves (the view, him) is answered in the same frame, a thing that comes in the way two frames later at most
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'explore.js'), 'utf8');
const world = () => {
  const code = src.slice(src.indexOf('const EXPLORE_ARM_HARD'), src.indexOf('// Is the camera\'s work near the Workshop'));
  const scene = new THREE.Scene(), ctx = vm.createContext({ THREE: { ...THREE }, scene, camera: new THREE.PerspectiveCamera(), window: {}, keloGroup: null, terrainGroundMesh: null, performance, perfBallOf: o => { o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere; } });
  vm.runInContext(code + '\nthis.arm = exploreArm;', ctx);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(40, 20, 0.4), new THREE.MeshBasicMaterial()); wall.position.set(0, 0, 7); scene.add(wall); scene.updateMatrixWorld(true);
  return { ctx, wall, scene };
};
test('at rest the lens is where it was, with a third of the looks, and it wakes at once', () => {
  const a = world(), b = world(); b.ctx.window.KELO_ARM_REST_OFF = true;
  const run = w => { const arm = {}, T = new THREE.Vector3(0, 1, 0), want = new THREE.Vector3(0, 3, 10), at = []; let looks = 0; const f = THREE.Raycaster.prototype.set; THREE.Raycaster.prototype.set = function (...q) { looks++; return f.apply(this, q); };
    const go = n => { const l0 = looks; for (let i = 0; i < n; i++) { const o = new THREE.Vector3(); w.ctx.arm(arm, T, want, 1 / 60, o); at.push(o); } return looks - l0; };
    try { go(300); const still = go(60); want.x = 3; go(1); go(200); w.wall.position.z = 5; w.scene.updateMatrixWorld(true); go(300); return { at, still }; } finally { THREE.Raycaster.prototype.set = f; } };
  const r = run(a), s = run(b);
  assert.ok(r.still * 2.5 < s.still, `${r.still} rays, ${s.still} every frame`);
  for (const i of [100, 299, 359, 360, 361, 400, 560, 860]) assert.ok(r.at[i].distanceTo(s.at[i]) < 0.02, `frame ${i}: ${r.at[i].distanceTo(s.at[i])}`);
  assert.ok(Math.max(...r.at.map((p, i) => p.distanceTo(s.at[i]))) < 0.7, 'never far off while something comes into the way');
});
