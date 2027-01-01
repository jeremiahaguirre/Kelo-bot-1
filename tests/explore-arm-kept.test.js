// BUG-165: what is solid near him is found in a list that is kept for a world as big as LA, not by walking all of it
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/explore.js'), 'utf8');
const code = src.slice(src.indexOf('const exploreArmList ='), src.indexOf('// The arm against the drawn meshes'));
function make(n = 4000) {
  const scene = new THREE.Scene(), town = new THREE.Group(), kelo = new THREE.Group(), geo = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshStandardMaterial();
  scene.add(town, kelo);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.position.set((i % 100) * 5, 0, Math.floor(i / 100) * 5); if (i % 3 === 0) m.scale.set(1, 6, 1); town.add(m); }
  scene.updateMatrixWorld(true);
  const clock = { t: 1000, walked: 0 };
  const ctx = vm.createContext({ THREE, Math, Set, WeakMap, Infinity, scene, keloGroup: kelo, terrainGroundMesh: null, performance: { now: () => (clock.t += clock.step || 0) }, perfBallOf: o => { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere; } });
  vm.runInContext(code + '\nthis.look = exploreArmMeshes; this.kept = () => exploreArmKept;', ctx);
  return { scene, town, kelo, geo, mat, clock, ctx, all: (T, more = 2) => { const out = []; town.traverse(o => { if (o.isMesh) { const s = new THREE.Sphere().copy(geo.boundingSphere).applyMatrix4(o.matrixWorld); if (s.center.distanceTo(T) <= s.radius + 6 + more) out.push(o); } }); return out; } };
}
const T = new THREE.Vector3(200, 0, 100), ids = l => Array.from(l, o => o.id).sort((a, b) => a - b);
describe('What is solid near him in a big world', () => {
  it('is the same as a walk of the whole world finds, also for what moved since', () => {
    const c = make(); assert.deepEqual(ids(c.ctx.look(T, 6)), ids(c.all(T, 3.2))); assert.ok(c.ctx.kept());   // (the first look, before it is known as a big one: as at home, a step further)
    // (driven up from 60 u off: in the very next look)
    const far = c.town.children.find(o => { const d = o.position.distanceTo(T); return d > 55 && d < 65; }); far.position.copy(T); c.scene.updateMatrixWorld(true); c.clock.t += 600;
    const now = c.ctx.look(T, 6); assert.ok(Array.from(now).includes(far)); assert.deepEqual(ids(now), ids(c.all(T)));
    // (set down here from the other end of the world: once the walk has come by, as what is put there new)
    const gone = c.town.children[0]; gone.position.copy(T); c.scene.updateMatrixWorld(true); let seen = 0;
    for (let i = 1; i < 8 && !seen; i++) { c.clock.t += 600; if (Array.from(c.ctx.look(T, 6)).includes(gone)) seen = i; } assert.ok(seen && seen <= 3, String(seen));
  });
  it('drops what he picked up at once, and finds what was put there within a few looks', () => {
    const c = make(), near = c.ctx.look(T, 6)[0];
    c.kelo.add(near); c.clock.t += 600; assert.ok(!Array.from(c.ctx.look(T, 6)).includes(near));
    const box = new THREE.Mesh(c.geo, c.mat); box.position.copy(T); c.town.add(box); c.scene.updateMatrixWorld(true);
    let seen = 0; for (let i = 1; i < 8 && !seen; i++) { c.clock.t += 600; if (Array.from(c.ctx.look(T, 6)).includes(box)) seen = i; }
    assert.ok(seen && seen <= 3, String(seen));
  });
  it('the walk stops after its millisecond and goes on in the next frame', () => {
    const c = make(); c.ctx.look(T, 6); c.ctx.look(T, 6); c.clock.t += 900; c.clock.step = 0.3; c.ctx.look(T, 6); assert.ok(!c.ctx.kept().walk, "not in the frame of a look"); c.ctx.look(T, 6);
    const w = c.ctx.kept().walk; assert.ok(w && w.stack.length > 0 && w.out.length < 400, 'one step only');
    for (let i = 0; i < 100 && c.ctx.kept().walk; i++) c.ctx.look(T, 6);
    assert.equal(c.ctx.kept().items.length, 4000);
  });
  it('a wall 190 long in one of LA\'s joined meshes is met; the ground of a lot, a street, and what is as big as the town are not', () => {
    const c = make(), long = (h, u, L = 190) => { const m = new THREE.Mesh(new THREE.BoxGeometry(L, h, 1), c.mat); m.position.copy(T); Object.assign(m.userData, u); c.town.add(m); return m; }, met = [long(4, { lotAt: [0, 36] }), long(4, { lotWall: true })], not = [long(0.1, { lotWall: true }), long(4, {}), long(4, { lotAt: [0, 36] }, 700)]; c.scene.updateMatrixWorld(true);
    const l = Array.from(c.ctx.look(T, 6)); for (const m of met) assert.ok(l.includes(m)); for (const m of not) assert.ok(!l.includes(m));
  });
  it('a small world is walked as before, and a world that is gone is let go of', () => {
    const s = make(200); assert.deepEqual(ids(s.ctx.look(T, 6)), ids(s.all(T, 3.2))); assert.equal(s.ctx.kept(), null);
    const c = make(); c.ctx.look(T, 6); c.scene.remove(c.town); c.clock.t += 600; assert.equal(c.ctx.look(T, 6).length, 0); assert.equal(c.ctx.kept(), null);
  });
  it('a group of many things is walked by its parts: what is near him, what drove up and what was put there are found, what is far is left alone', () => {
    const c = make(1000), parts = []; c.geo.computeBoundingSphere(); c.scene.remove(c.town); const farm = new THREE.Group(); c.scene.add(farm);
    for (const m of [...c.town.children]) { const k = Math.floor(m.position.x / 50); (parts[k] = parts[k] || new THREE.Group()).add(m); } farm.add(...parts); c.scene.updateMatrixWorld(true);
    const all = () => { const o = []; farm.traverse(m => { if (m.isMesh && new THREE.Sphere().copy(c.geo.boundingSphere).applyMatrix4(m.matrixWorld).intersectsSphere(new THREE.Sphere(P, 9.2))) o.push(m); }); return o; }, P = new THREE.Vector3(100, 0, 20);
    assert.ok(all().length > 5); assert.deepEqual(ids(c.ctx.look(P, 6)), ids(all())); assert.equal(c.ctx.kept(), null);
    // (one of its groups drives up to him, a second apart)
    const car = parts[9], x = P.x - 470; for (let i = 1; i <= 47; i++) { car.position.x = x * i / 47; c.scene.updateMatrixWorld(true); c.clock.t += 1100; c.ctx.look(P, 6); }
    assert.deepEqual(ids(c.ctx.look(P, 6)), ids(all())); assert.ok(all().some(m => m.parent === car));
    const box = new THREE.Mesh(c.geo, c.mat); box.position.copy(P); farm.add(box); c.scene.updateMatrixWorld(true); c.clock.t += 1100; assert.ok(Array.from(c.ctx.look(P, 6)).includes(box));
    farm.remove(box); c.clock.t += 1100; assert.ok(!Array.from(c.ctx.look(P, 6)).includes(box));
  });
  it('a machine whose model comes after the first look is found, however slow each look is, and so is what grew out of his reach', () => {
    const c = make(200), hall = new THREE.Group(), K = []; c.town.children.forEach(m => { m.position.y = 900; }); c.scene.add(hall);
    for (let i = 0; i < 160; i++) { const m = new THREE.Group(); m.position.set(T.x + 100 + i, 0, T.z); hall.add(m); K.push(m); const s = new THREE.Mesh(c.geo, c.mat); if (i % 2) m.add(s); }
    K[158].position.copy(T); K[159].position.set(T.x + 40, 0, T.z); c.scene.updateMatrixWorld(true); c.clock.step = 0.05; c.ctx.look(T, 6);
    const board = new THREE.Mesh(c.geo, c.mat); K[158].add(board); c.scene.updateMatrixWorld(true);   // (it stood empty where he works)
    let seen = 0; for (let i = 1; i < 8 && !seen; i++) { c.clock.t += 1100; if (Array.from(c.ctx.look(T, 6)).includes(board)) seen = i; } assert.ok(seen && seen <= 4, 'board ' + seen);
    const arm = new THREE.Mesh(c.geo, c.mat); arm.position.x = -40; K[159].add(arm); c.scene.updateMatrixWorld(true);   // (out of his reach at first, and it grew to him: each part has its turn)
    seen = 0; for (let i = 1; i < 160 && !seen; i++) { c.clock.t += 1100; if (Array.from(c.ctx.look(T, 6)).includes(arm)) seen = i; } assert.ok(seen && seen <= 110, 'arm ' + seen);
  });
});
it('the rail bridge\'s ramp walls are marked for the lens, its road is not (seven seconds of their far side as he got out of the tow truck)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'railbridge.js'), 'utf8');
  assert.match(src, /if \(name !== 'road'\) m\.userData\.lotWall = true;/);
  const arm = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js', 'explore.js'), 'utf8'); assert.match(arm, /r > 200 \|\| !u\.lotWall && !u\.lotAt/);
});
