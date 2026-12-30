'use strict';
// LA's houses drawn together (js/latrain.js laTownJoin): what is of one material is one drawing, and a house's own piece is drawn
// again, and only then, while it is hidden with its roof, faded, moved or gone. Whoever asks for it by a ray finds it all the time.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx } = require('./harness');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'latrain.js'), 'utf8');

function world() {
  const ctx = createGameContext([]); ctx.T3 = require('three'); const run = c => runInCtx(ctx, c);
  run(`THREE = T3; var camera = new THREE.PerspectiveCamera(); camera.layers.set(5); var M = { concrete: new THREE.MeshStandardMaterial() }, laMaterials = () => M;`);
  run(src.match(/function laPlainShape[\s\S]*?\n {4}\}\n/)[0] + src.match(/function laWriteShape[\s\S]*?\n {4}\}\n/)[0] + src.match(/const LA_TOWN_JOIN[\s\S]*?function laTownJoinFrame[\s\S]*?\n {4}\}\n/)[0]);
  run(`var laWorld = { group: new THREE.Group() }, roofs = []; laWorld.group.position.set(12000, 0, 0);
    for (let i = 0; i < 4; i++) { const r = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 4), M.concrete); r.position.set(i * 10 - 20, 6, 0); r.rotation.y = i; m.castShadow = m.receiveShadow = true; r.add(m); laWorld.group.add(r); roofs.push(r); }
    for (const _ of laTownJoin(laWorld)); laWorld.group.traverse(o => o.layers.enable(5));   // (LA's own layer, told to all of it on arrival)
    var J = laWorld.townJoin, frame = () => { laWorld.group.updateMatrixWorld(true); laTownJoinFrame(); }, drawn = i => roofs[i].children[0].layers.test(camera.layers),
      shown = i => { const p = J.parts[i], I = p.mesh.geometry.index.array; let n = 0; for (let k = p.a; k < p.a + p.n; k += 3) if (I[k] !== I[k + 1]) n++; return n; };`);
  return run;
}
it('four houses, one drawing, each corner where the house has it', () => {
  const run = world(); run('frame()');
  assert.equal(run('J.meshes.length'), 1); assert.equal(run('J.parts.length'), 4);
  assert.deepEqual(JSON.parse(run('JSON.stringify([0, 1, 2, 3].map(i => [drawn(i), shown(i)]))')), Array(4).fill([false, 12]));
  const off = run(`(() => { let w = 0; const v = new THREE.Vector3(), q = new THREE.Vector3(); for (const p of J.parts) { const G = p.o.geometry; for (let i = 0; i < p.n; i++) {
    v.fromBufferAttribute(G.attributes.position, G.index.getX(i)).applyMatrix4(p.o.matrixWorld); q.fromBufferAttribute(p.mesh.geometry.attributes.position, p.a + i).applyMatrix4(p.mesh.matrixWorld); w = Math.max(w, v.distanceTo(q)); } } return w; })()`);
  assert.ok(off < 2e-3, String(off));
  assert.equal(run(`new THREE.Raycaster(new THREE.Vector3(12000 - 20, 50, 0), new THREE.Vector3(0, -1, 0)).intersectObject(laWorld.group, true).length`), 2, 'a ray finds the roof itself, top and bottom, and nothing twice');
});
it('a piece hidden, faded or moved is out of the drawing in that frame and draws itself; it comes back', () => {
  const run = world(), all = () => JSON.parse(run('frame(); JSON.stringify([0, 1, 2, 3].map(i => [drawn(i), shown(i)]))'));
  const only = k => [0, 1, 2, 3].map(i => (i === k ? [true, 0] : [false, 12]));
  all(); run('roofs[1].visible = false'); assert.deepEqual(all(), only(1));
  run('roofs[1].visible = true'); assert.deepEqual(all(), only(-1));
  run('roofs[2].children[0].material = [M.concrete, M.concrete.clone()]'); assert.deepEqual(all(), only(2));   // (js/fadelots.js)
  run('roofs[2].children[0].material = M.concrete'); assert.deepEqual(all(), only(-1));
  run('var was = roofs[3].children[0].geometry; roofs[3].children[0].geometry = was.clone(); roofs[3].children[0].geometry.attributes.uv.array.fill(0.25)'); assert.deepEqual(all(), only(-1));
  assert.equal(run('J.parts[3].mesh.geometry.attributes.uv.getX(J.parts[3].a + 5)'), 0.25, 'its picture laid out anew is taken over');
  run('roofs[0].position.x += 1'); assert.deepEqual(all(), only(0));
  run('laWorld.group.remove(roofs[2])'); const r = all(); assert.equal(r[2][1], 0);
});
