'use strict';
// Home's order of drawing (js/homedraw.js, BUG-795): big things after small ones, roads and ground after them, the sky last; decided on three.js's own
// list for every picture, nothing on the things changed; what comes late loses where it lies exactly level with something.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
async function world() {
  const THREE = await import('three'), ctx = vm.createContext({ THREE, console, Math, window: {}, camera: new THREE.PerspectiveCamera(), renderer: null, LA_ORIGIN: { x: 12000, z: 0 }, keloEveryFrame: () => {} });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js/homedraw.js'), 'utf8'), ctx);
  const run = c => vm.runInContext(c, ctx);
  run(`var log = [], r0 = { sort: null, setOpaqueSort(f) { this.sort = f; }, renderBufferDirect(c, s, g, m, o) { log.push([o.name, m.depthFunc]); } };
    var box = (name, w, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 1), m || new THREE.MeshStandardMaterial()); o.name = name; o.geometry.computeBoundingSphere(); o.updateMatrixWorld(); return o; };
    var item = o => ({ id: o.id, object: o, geometry: o.geometry, material: o.material, materialVariant: 0, groupOrder: 0, renderOrder: o.renderOrder, z: 0, group: null });
    var order = l => l.map(item).sort(r0.sort).map(q => q.object.name); renderer = r0; homeDrawFrame();`);
  return { THREE, run: c => JSON.parse(JSON.stringify(run(c))) };
}
it('small things first, wide ones after them, then roads, then the sky; an order of its own holds', async () => {
  const { run } = await world();
  run(`var ground = box('ground', 900), wall = box('wall', 100), chair = box('chair', 1), road = box('roadSurfaces', 700), sky = box('sky', 1), lens = box('lens', 300); road.renderOrder = -1; sky.renderOrder = 1e6; lens.renderOrder = -20; 0`);
  assert.deepEqual(run('order([sky, ground, road, wall, chair, lens])'), ['lens', 'chair', 'wall', 'ground', 'roadSurfaces', 'sky']);   // (a wide thing that is not the ground)
  assert.deepEqual(run('[ground, wall, chair, road, sky].map(o => o.renderOrder)'), [0, 0, 0, -1, 1e6]);
});
it('off, and in LA, it is the order three.js has', async () => {
  const { run } = await world();
  run(`var ground = box('ground', 900), chair = box('chair', 1); 0`);
  assert.deepEqual(run('order([chair, ground])'), ['chair', 'ground']);
  assert.deepEqual(run('window.KELO_DRAW_ORDER_OFF = true; homeDrawFrame(); order([chair, ground])'), ['ground', 'chair']);
  assert.deepEqual(run('window.KELO_DRAW_ORDER_OFF = false; camera.position.x = 12100; homeDrawFrame(); order([chair, ground])'), ['ground', 'chair']);
});
it('a late thing loses where it lies level, in the picture only, and its material is as before', async () => {
  const { THREE, run } = await world();
  const r = run(`var floor = box('floor', 100), mark = box('mark', 1); order([floor, mark]); const d = (o, s) => r0.renderBufferDirect(null, s, o.geometry, o.material, o, null);
    d(mark, {}); d(floor, {}); d(floor, null); floor.material.transparent = true; d(floor, {}); [log, floor.material.depthFunc]`);
  assert.deepEqual(r, [[['mark', THREE.LessEqualDepth], ['floor', THREE.LessDepth], ['floor', THREE.LessEqualDepth], ['floor', THREE.LessEqualDepth]], THREE.LessEqualDepth]);
});
it('a thing that grows wide is late after some pictures', async () => {
  const { run } = await world();
  run(`var grown = box('grown', 10), tree = box('tree', 1); 0`);
  assert.deepEqual(run('order([tree, grown])'), ['grown', 'tree']);
  assert.deepEqual(run('grown.scale.set(9, 9, 9); grown.updateMatrixWorld(); for (let i = 0; i < 181; i++) homeDrawFrame(); order([tree, grown])'), ['tree', 'grown']);
});
it('the ground after the roads, near to far, whatever its size; what leaves no depth after it', async () => {
  const { run } = await world();
  run(`var earth = new THREE.MeshStandardMaterial(); earth.userData.keloTerrain = true; var glow = new THREE.MeshBasicMaterial({ depthWrite: false });
    var near = box('near', 300, earth), mid = box('mid', 5, earth), far = box('far', 900, earth), road = box('roadSurfaces', 700), bare = box('bare', 1, glow), wall = box('wall', 100), chair = box('chair', 1); road.renderOrder = -1;
    var zs = new Map([[near, 0.2], [mid, 0.5], [far, 0.9]]); 0`);
  assert.deepEqual(run('[bare, far, near, road, wall, mid, chair].map(o => Object.assign(item(o), { z: zs.get(o) || 0 })).sort(r0.sort).map(q => q.object.name)'), ['chair', 'wall', 'roadSurfaces', 'near', 'mid', 'far', 'bare']);
});
it('of two wide things lying level, the one three.js drew last is seen, as before', async () => {
  const { run } = await world();
  run(`var first = box('first', 100), last = box('last', 60); 0`);   // (materials in the order they were made)
  assert.deepEqual(run('homeDraw.on = false; order([last, first])'), ['first', 'last']);
  assert.deepEqual(run('homeDraw.on = true; order([first, last])'), ['last', 'first']);
});
