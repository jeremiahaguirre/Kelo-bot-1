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

// The Workshop as the roofs' list has it: two decks and a roof; the lens is in it, he is outside (or on a floor)
function workshop() {
  const w = world(), { ctx, roof } = w, site = roof.parent;
  const deck = y => { const o = new THREE.Mesh(new THREE.BoxGeometry(10, 0.2, 10), new THREE.MeshBasicMaterial()); o.position.y = y; site.add(o); return o; };
  roof.position.y = 12.2;
  const deck2 = deck(4), deck3 = deck(8);
  ctx.cutawayRoofMeshes = [roof, deck2, deck3]; ctx.wsDeckMeshes = [deck2]; ctx.wsDeck3Meshes = [deck3];
  ctx.follow = false; ctx.indoorTrip.active = false; ctx.keloGroup.position.set(60, 0, 0); ctx.shopVisit = { on: true, floor: 1 };
  ctx.scene.updateMatrixWorld(true);
  return { ctx, roof, deck2, deck3 };
}
const HEIGHT = { 1: 1.6, 2: 5.7, 3: 9.7 };

test('a visitor sees the floor under him and nothing over it, wherever Kelo is (BUG-226)', { skip }, () => {
  for (const mode of ['auto', 'off']) for (const kelo of [[60, 0], [0, 0], [0, 4.1], [0, 8.1]]) for (const floor of [1, 2, 3]) {
    const { ctx, roof, deck2, deck3 } = workshop(), at = `${mode}, Kelo at ${kelo}, visitor on floor ${floor}`;
    ctx.lookRoofSet(mode); ctx.keloGroup.position.set(kelo[0], kelo[1], 0);
    ctx.shopVisit.floor = floor; ctx.camera.position.y = HEIGHT[floor];
    ctx.lookRoofApply(); ctx.lookRoofApply();
    assert.equal(deck2.visible, floor >= 2, at); assert.equal(deck3.visible, floor >= 3, at);
    // (the roof over a visitor is js/shopvisit.js's own, each frame; here only when he is not up there under it)
    if (kelo[0] === 60) assert.equal(roof.visible, false, at);
  }
});

test('On hides no floor of the visitor, and Explore keeps the floor under the lens (BUG-226)', { skip }, () => {
  const a = workshop(); a.ctx.shopVisit.floor = 2; a.ctx.camera.position.y = HEIGHT[2]; a.ctx.lookRoofSet('on'); a.ctx.lookRoofApply();
  assert.equal(a.deck2.visible, true);
  const b = workshop(); b.ctx.shopVisit.on = false; b.ctx.camera.position.y = HEIGHT[2]; b.ctx.lookRoofApply();
  assert.deepEqual([b.deck2.visible, b.deck3.visible, b.roof.visible], [true, false, false]);
  const c = workshop(); c.ctx.shopVisit.on = false; c.ctx.camera.position.y = HEIGHT[2]; c.ctx.keloGroup.position.set(0, 0, 0); c.ctx.lookRoofApply();
  assert.deepEqual([c.deck2.visible, c.deck3.visible], [false, false], 'he is on floor 1: his floor decides');
});
