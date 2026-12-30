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
  return { scene, town, kelo, geo, mat, clock, ctx, all: T => { const out = []; town.traverse(o => { if (o.isMesh) { const s = new THREE.Sphere().copy(geo.boundingSphere).applyMatrix4(o.matrixWorld); if (s.center.distanceTo(T) <= s.radius + 8) out.push(o); } }); return out; } };
}
const T = new THREE.Vector3(200, 0, 100), ids = l => Array.from(l, o => o.id).sort((a, b) => a - b);
describe('What is solid near him in a big world', () => {
  it('is the same as a walk of the whole world finds, also for what moved since', () => {
    const c = make(); assert.deepEqual(ids(c.ctx.look(T, 6)), ids(c.all(T))); assert.ok(c.ctx.kept());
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
  it('a small world is walked as before, and a world that is gone is let go of', () => {
    const s = make(200); assert.deepEqual(ids(s.ctx.look(T, 6)), ids(s.all(T))); assert.equal(s.ctx.kept(), null);
    const c = make(); c.ctx.look(T, 6); c.scene.remove(c.town); c.clock.t += 600; assert.equal(c.ctx.look(T, 6).length, 0); assert.equal(c.ctx.kept(), null);
  });
});
