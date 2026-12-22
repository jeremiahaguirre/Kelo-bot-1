// The Follow camera's rays look at the things in the scene, not at the copies joined from them for drawing
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let THREE; try { THREE = require('three'); } catch (e) { THREE = null; }
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

test('the joined shapes of js/chunks.js, picturebatch.js, shadowbatch.js and twins.js are not in the list of solid meshes', { skip: !THREE }, () => {
  const src = read('explore.js'), code = src.slice(src.indexOf('const exploreArmList'), src.indexOf('// The arm against the drawn meshes'));
  const names = ['chunks.js', 'picturebatch.js', 'shadowbatch.js', 'twins.js'].map(f => read(f).match(/[rR]oot\.name = '(\w+)'/)[1]);
  const scene = new THREE.Scene(), box = () => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
  const door = box(); scene.add(door);
  for (const n of names) { const g = new THREE.Group(); g.name = n; g.add(box()); scene.add(g); }
  scene.updateMatrixWorld(true);
  const ctx = { THREE, scene, keloGroup: null, terrainGroundMesh: null, performance, perfBallOf: o => { o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere; } };
  vm.createContext(ctx);
  vm.runInContext(code + '\nthis.list = exploreArmMeshes(new THREE.Vector3(), 5);', ctx);
  assert.equal(ctx.list.length, 1); assert.equal(ctx.list[0], door);
});
