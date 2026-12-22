// Roofs: Auto, following him over his shoulder: the roof his visit took off (or thinned out) stays on while the lens is
// under it, and is off again as the visit had it once the view is from above; Off and Explore are as before
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
let THREE; try { THREE = require('three'); } catch (e) { THREE = null; }
const look = fs.readFileSync(path.join(__dirname, '..', 'js/look.js'), 'utf8');

function world() {
  const scene = new THREE.Scene(), site = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.95 });
  scene.add(site);
  const box = (y, h, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(10, h, 10), m); o.position.y = y; site.add(o); return o; };
  box(2, 4, new THREE.MeshBasicMaterial());
  const roof = box(4.2, 0.4, mat), deckBelow = box(0.05, 0.1, mat.clone());
  scene.updateMatrixWorld(true);
  const ctx = {
    THREE, scene, camera: { position: new THREE.Vector3(3, 2.5, 3) }, keloGroup: { position: new THREE.Vector3(0, 0, 0) }, cutawayRoofMeshes: [roof, deckBelow],
    indoorTrip: { active: true, site: { group: site } }, interiorVisitNow: null, interiorRooms: {}, follow: true, clock: 1000,
    localStorage: { getItem: () => null, setItem() {} }, document: { querySelector: () => null, querySelectorAll: () => [] }
  };
  ctx.fcamViewOn = () => ctx.follow; ctx.performance = { now: () => (ctx.clock += 300) }; ctx.graphics = () => ({});
  vm.createContext(ctx);
  vm.runInContext(look.slice(look.indexOf('const LOOK_ROOF_KEY'), look.indexOf("window.addEventListener('keydown', e => {\n  if (e.code !== 'KeyT'")), ctx);
  return { ctx, roof, deckBelow, mat };
}
const skip = !THREE;

test('the lens in the room with him: the roof is on, solid; from above it is off, as the visit had it', { skip }, () => {
  const { ctx, roof, mat } = world();
  mat.opacity = 0.1; roof.visible = false;   // (his visit)
  ctx.lookRoofApply();
  assert.equal(roof.visible, true); assert.ok(mat.opacity > 0.9);
  ctx.camera.position.y = 12; ctx.lookRoofApply();
  assert.equal(roof.visible, false); assert.equal(mat.opacity, 0.1);
  ctx.camera.position.y = 2.5; ctx.lookRoofApply();
  assert.equal(roof.visible, true); assert.ok(mat.opacity > 0.9);
});

test('Explore and the Off setting open it, also with the camera low', { skip }, () => {
  const a = world(); a.ctx.follow = false; a.ctx.lookRoofApply(); assert.equal(a.roof.visible, false);
  const b = world(); b.ctx.lookRoofSet('off'); b.ctx.lookRoofApply(); assert.equal(b.roof.visible, false);
  assert.equal(b.deckBelow.visible, true, 'the floor he stands on stays');
});

test('his visit ends while it is kept on: closed and solid, as the visit leaves it', { skip }, () => {
  const { ctx, roof, mat } = world();
  mat.opacity = 0.1; roof.visible = false; ctx.lookRoofApply();
  mat.opacity = 0.95; roof.visible = true; ctx.indoorTrip.active = false; ctx.keloGroup.position.set(40, 0, 0); ctx.camera.position.set(40, 3, 5);
  ctx.lookRoofApply();
  assert.equal(roof.visible, true); assert.equal(mat.opacity, 0.95);
});

test('a thing of the building lying outside it does not count as the building (BUG-95)', { skip }, () => {
  const { ctx, roof } = world();
  const loose = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  loose.position.set(40, 0, 0); roof.parent.add(loose); ctx.scene.updateMatrixWorld(true);
  ctx.follow = false; ctx.indoorTrip.active = false; ctx.keloGroup.position.set(25, 0, 0); ctx.camera.position.set(25, 3, 0);
  ctx.lookRoofApply();
  assert.equal(roof.visible, true, 'he is 20 beside it');
  ctx.keloGroup.position.set(0, 0, 0); ctx.lookRoofApply();
  assert.equal(roof.visible, false, 'he is in it');
});
