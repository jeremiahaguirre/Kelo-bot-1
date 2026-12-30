'use strict';
// Things that are alike drawn as copies of one, and one batch for a material (js/twins.js): on every single draw the picture
// must get exactly the triangles the things draw themselves, in their own colours, whatever moved, was painted, hidden or removed.
const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

function world() {
  let clock = 1e5;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, performance: { now: () => (clock += 0.01) }, Float32Array, Uint32Array, Uint16Array, Int32Array, Uint8Array, setTimeout: () => 0 });
  ctx.window = { addEventListener() {} };
  const remove = THREE.Object3D.prototype.remove;   // (js/chunks.js replaces it)
  vm.runInContext(`const keloEveryFrame = () => {}, laTrip = { warming: false }; let dark = false; const steadyLightsInTheDark = () => dark;
    let scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 500), renderer = { shadowMap: { enabled: true, render() {} }, extensions: { has: () => true } }, laWorld = null;\n` +
    ['chunks.js', 'shadowbatch.js', 'picturebatch.js', 'twins.js'].map(read).join('\n') +
    `\nthis.api = { scene, camera, twins, twinFrame, twinScan, chunkInit, chunkFrame, chunkShadow: on => { chunkShadowPhase = on; }, setWorld: W => { laWorld = W; }, setDark: on => { dark = on; } };`, ctx);
  const w = ctx.api;
  w.window = ctx.window; w.tick = ms => { clock += ms; }; w.done = () => { THREE.Object3D.prototype.remove = remove; };
  w.camera.layers.set(5); w.camera.position.set(12000, 12, 40); w.camera.lookAt(12000, 0, 0); w.camera.updateMatrixWorld();
  return w;
}
const lin = c => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
// The walk of three.js projectObject (or of its shadows); what is drawn, as sorted triangles in light, with the material's shine
function drawn(w, shadow = false) {
  w.scene.updateMatrixWorld(); w.camera.updateMatrixWorld();
  w.scene.onBeforeRender(null, w.scene, w.camera, null);
  w.chunkShadow(shadow);
  const F = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(w.camera.projectionMatrix, w.camera.matrixWorldInverse));
  const tris = [], v = new THREE.Vector3(), nv = new THREE.Vector3(), N = new THREE.Matrix3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), list = []; let draws = 0;
  const put = (o, g, from, count, m, colour) => {
    const p = g.attributes.position, ix = g.index, flip = m.determinant() < 0; N.getNormalMatrix(m);
    const look = shadow ? '' : [[].concat(o.material)[0].roughness, o.receiveShadow, colour.map(c => c.toFixed(4))].join('/');
    for (let i = from; i < from + count; i += 3) {
      const q = [0, 1, 2].map(k => { const at = ix ? ix.getX(i + k) : i + k; v.fromBufferAttribute(p, at).applyMatrix4(m); nv.fromBufferAttribute(g.attributes.normal, at).applyMatrix3(N).normalize(); return [v.x, v.y, v.z, nv.x, nv.y, nv.z].map(n => (Math.round(n * 200) / 200 + 0).toFixed(2)).join(); });
      if (flip) q.reverse();
      while (q[0] > q[1] || q[0] > q[2]) q.push(q.shift());
      tris.push(look + ':' + q.join(';'));
    }
  };
  const walk = o => {
    if (!o.visible) return;
    if (o.layers.test(w.camera.layers) && o.isMesh && (!shadow || o.castShadow) && (!o.frustumCulled || F.intersectsObject(o))) list.push(o);
    for (const c of o.children) walk(c);
  };
  walk(w.scene);
  for (const o of list) {
    draws++;
    const g = o.geometry, all = g.index ? g.index.count : g.attributes.position.count, base = [].concat(o.material)[0].color.toArray().map(lin);
    if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); const c = o.instanceColor ? Array.from(o.instanceColor.array.slice(i * 3, i * 3 + 3)).map(lin) : [1, 1, 1]; put(o, g, 0, all, M.multiplyMatrices(o.matrixWorld, I), base.map((b, k) => b * c[k])); }
    else if (o.isBatchedMesh) { const c = new THREE.Color(); for (let i = 0; i < o.instanceCount; i++) if (o.getVisibleAt(i)) { o.getMatrixAt(i, I); o.getColorAt(i, c); const r = o.getGeometryRangeAt(o.getGeometryIdAt(i)); put(o, g, r.start, r.count, M.multiplyMatrices(o.matrixWorld, I), base.map((b, k) => b * c.toArray()[k])); } }
    else put(o, g, 0, all, o.matrixWorld, base);
  }
  w.chunkShadow(false);
  return { tris: tris.sort(), draws };
}
const same = (w, what, shadow) => {
  const a = drawn(w, shadow); w.window.KELO_TWINS_OFF = true; const b = drawn(w, shadow); w.window.KELO_TWINS_OFF = false;
  assert.ok(b.tris.length > 0); assert.deepEqual(a.tris, b.tris, what);
  return [a.draws, b.draws];
};

describe('things that are alike', () => {
  let w, cars, walls, W;
  beforeEach(() => {
    w = world(); cars = []; walls = [];
    const g = new THREE.Group(); g.position.set(12000, 0, 0);
    W = { group: g };
    const paint = i => new THREE.MeshStandardMaterial({ color: 0x204060 + i * 0x050301, roughness: 0.28 });
    for (let i = 0; i < 9; i++) {
      const c = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(4, 1, 2), paint(i)); body.castShadow = true; c.add(body);   // (each its own shape and its own paint)
      c.position.set(-16 + i * 4.3, 0.5, 0); c.rotation.y = i; g.add(c); cars.push(c);
    }
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(i % 3 ? new THREE.BoxGeometry(1 + i, 2, 0.3) : new THREE.SphereGeometry(0.5 + i / 10, 7, 5).toNonIndexed(), new THREE.MeshStandardMaterial({ color: 0x907060 + i * 0x020304, roughness: 0.9 })); m.position.set(-12 + i * 2, 3, -6); g.add(m); walls.push(m); }
    walls[4].scale.x = -1;   // mirrored
    g.traverse(o => o.layers.enable(5)); w.scene.add(g); w.scene.updateMatrixWorld();
    w.chunkInit(); w.setWorld(W);
    for (let i = 0; i < 400; i++) { w.tick(30); w.twinFrame(); }
  });
  afterEach(() => w.done());
  it('nine cars and twelve walls: a few draws, the same triangles in the same colours', () => {
    const [few, many] = same(w, 'at rest');
    assert.equal(many, 21); assert.ok(few <= 4, few + ' draws');
  });
  it('one that drives, turns, is painted over, hidden or taken away is right in that very picture', () => {
    cars[2].position.x += 1.7; cars[3].rotation.y += 0.4; same(w, 'moved');
    cars[4].children[0].material.color.set(0xff0000); walls[1].material.color.set(0x00ff00); same(w, 'painted');
    walls[2].material.roughness = 0.1; cars[5].children[0].material.emissive.set(0x222222); same(w, 'another shine');
    cars[6].visible = false; W.group.remove(cars[7]); walls[5].geometry = new THREE.BoxGeometry(1, 1, 1); same(w, 'hidden, gone, another shape');
    W.group.attach(cars[8]); w.camera.position.x += 14; w.camera.rotation.y += 0.5; same(w, 'the camera turned');
  });
  it('their shadows too', () => { const [few, many] = same(w, 'shadows', true); assert.equal(many, 9); assert.ok(few <= 2, few + ' draws'); });
  // BUG-516, "null center": a thing given another shape between the look round and its turn; that shape had never been measured
  it('given another shape while the scan is still busy: drawn as it then is, no picture breaks', () => {
    const late = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(1 + i, 3, 1), new THREE.MeshStandardMaterial({ color: 0x336699, roughness: 0.55 })); m.position.set(-8 + i * 4, 2, -3); m.layers.enable(5); W.group.add(m); return m; });
    // (measured twice: among those of like count, then with their material; each time they are swapped right after it, before their turn)
    const job = w.twinScan(W); let n = 0;
    while (!job.next().done) if (n < 2 && late.every(m => m.geometry.boundingSphere)) { n++; late.forEach((m, i) => { m.geometry = new THREE.BoxGeometry(1 + i, 2 + n, 1); }); }
    assert.equal(n, 2);
    for (let i = 0; i < 5; i++) w.twinFrame();
    assert.ok(late.every(m => m.layers.twin && m.layers.twin.batch && m.layers.twin.geo === m.geometry), 'all in a batch in their new shape');
    same(w, 'another shape during the scan');
    // (and one whose measure is let go of later: three.js measures it again by itself, so does the batch)
    walls[3].geometry.boundingSphere = null; same(w, 'measure gone');
  });
  // The way home from LA at night, 2026-12-30: what stood before the lens had faded (js/fadelots.js: a list of materials; js/followcam.js: a see-through one) between the look round and
  // its turn, and was put down with what it wore then: "reading 'r'" of undefined, a page error
  for (const [how, wear] of [['a list of materials', own => [own, own.clone()]], ['a see-through copy', own => { const c = own.clone(); c.transparent = true; c.opacity = 0.16; return c; }]]) {
    it('faded (' + how + ') at any moment of the scan: no picture breaks, it draws itself; whole again it is one of them', () => {
      const steps = () => { let n = 0; for (const _ of w.twinScan(W)) n++; return n; }, things = [...walls.filter((m, i) => i !== 4), ...cars.map(c => c.children[0])], N = steps(); assert.ok(N > 20);
      for (let at = 0; at <= N; at += 3) {
        for (const m of things) if (m.layers.twin) m.layers.twin = null;   // (all of them new to it)
        const own = things.map(m => m.material), job = w.twinScan(W); let n = 0, r; do { r = job.next(); if (n++ === at) things.forEach(m => { m.material = wear(m.material); }); } while (!r.done);
        for (let i = 0; i < 3; i++) w.twinFrame(); same(w, 'faded at step ' + at);
        things.forEach((m, i) => { assert.ok(!m.layers.twin || m.layers.twin.mat === own[i], 'put down with its own, step ' + at); m.material = own[i]; });
        same(w, 'whole again, step ' + at);
      }
    });
  }
  it('behind the black each still draws itself; when LA is gone nothing of it is kept', () => {
    w.setDark(true); assert.equal(drawn(w).draws, 21); w.setDark(false);
    w.scene.remove(W.group); w.setWorld(null); w.twinFrame();
    for (let i = 0; i < 200; i++) w.twinFrame();
    assert.deepEqual([w.twins.sets.size, w.twins.batches.size, w.twins.root.children.length, w.twins.trash.length], [0, 0, 0, 0]);
  });
});
