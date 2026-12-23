'use strict';
// Joined shadow shapes (js/shadowbatch.js): the shadow map must get exactly the triangles the objects cast themselves,
// whatever moved, was hidden, removed or changed since they were joined, on the very same shadow pass.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

function world() {
  let clock = 1e5, drift = 0;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, performance: { now: () => (clock += drift) }, Float32Array, Uint32Array, Uint16Array, setTimeout: () => 0 });
  ctx.window = { addEventListener() {} };
  // (chunks.js replaces Object3D.prototype.remove; put the original back afterwards so each world starts clean)
  const remove = THREE.Object3D.prototype.remove;
  vm.runInContext(`const keloEveryFrame = () => {}; const smallCasters = new Set(); let scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { shadowMap: { enabled: true, render() {} } };\n` +
    read('chunks.js') + '\n' + read('shadowbatch.js') + `\nthis.api = { smallCasters, scene, camera, chunkMap, chunkInit, chunkFrame, shadowBatchFrame, shadowBatchBuild, shadowBatch, pass(fn) { chunkShadowPhase = true; try { fn(); } finally { chunkShadowPhase = false; } } };`, ctx);
  const w = ctx.api;
  w.window = ctx.window; w.tick = ms => { clock += ms; }; w.now = () => clock; w.drift = ms => { drift = ms; }; w.done = () => { THREE.Object3D.prototype.remove = remove; };
  w.camera.position.set(0, 10, 30); w.camera.lookAt(0, 0, 0); w.camera.updateMatrixWorld();
  return w;
}
// The same walk as three's WebGLShadowMap renderObject; what is drawn, as sorted world triangles
function drawn(w) {
  w.scene.updateMatrixWorld();
  const tris = []; let draws = 0; const v = new THREE.Vector3();
  const walk = o => {
    if (o.visible === false) return;
    if (o.layers.test(w.camera.layers) && o.isMesh && o.castShadow && o.material.visible) {
      draws++;
      const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, side = o.material.shadowSide ?? { 0: 1, 1: 0, 2: 2 }[o.material.side], flip = o.matrixWorld.determinant() < 0;
      for (let i = 0; i < n; i += 3) {
        let q = [0, 1, 2].map(k => { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); return [v.x, v.y, v.z].map(c => (Math.round(c * 1000) + 0) / 1000).join(','); });
        if (q[0] === q[1] && q[1] === q[2]) continue; // an emptied triangle draws nothing
        if (flip) q = [q[0], q[2], q[1]];
        while (q[0] > q[1] || q[0] > q[2]) q.push(q.shift()); // the same triangle whichever corner comes first
        tris.push(side + ':' + q.join(';'));
      }
    }
    for (const c of o.children) walk(c);
  };
  w.pass(() => walk(w.scene));
  return { tris: tris.sort(), draws };
}
const same = (w, what) => {
  const joined = drawn(w);
  w.window.KELO_SHADOW_BATCH_OFF = true;
  const off = [...w.chunkMap.values()].map(c => { const j = c.shadowJoined; c.shadowJoined = null; return j; });
  w.shadowBatch.root.visible = false;
  const alone = drawn(w);
  w.window.KELO_SHADOW_BATCH_OFF = false; w.shadowBatch.root.visible = true;
  [...w.chunkMap.values()].forEach((c, i) => { c.shadowJoined = off[i]; });
  assert.deepEqual(joined.tris, alone.tris, what);
  return { joined: joined.draws, alone: alone.draws };
};

describe('joined shadows', () => {
  let w, boxes, door, group;
  beforeEach(t => {
    w = world();
    boxes = [];
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(i % 5 ? box : new THREE.SphereGeometry(0.5, 6, 4).toNonIndexed(), new THREE.MeshStandardMaterial({ side: i % 7 === 6 ? THREE.DoubleSide : THREE.FrontSide }));
      m.position.set(2 + i, 0.5, 5 + (i % 4) * 2); m.rotation.y = i; m.castShadow = true;
      if (i === 3) m.scale.x = -1; // mirrored
      w.scene.add(m); boxes.push(m);
    }
    group = new THREE.Group(); group.position.set(6, 0, 12);
    door = new THREE.Mesh(box, new THREE.MeshStandardMaterial()); door.castShadow = true; group.add(door); w.scene.add(group);
    w.scene.updateMatrixWorld();
    w.chunkInit(); w.tick(60000); w.chunkFrame(w.tick(0) || 160000); w.tick(60000);
    for (let i = 0; i < 40; i++) { w.tick(100); w.shadowBatchFrame(300000 + i * 100); }
    w.done();
  });

  it('joins still objects: the same triangles in far fewer draws', () => {
    const d = same(w, 'still');
    assert.equal(d.alone, 21);
    assert.ok(d.joined <= 4, `${d.joined} draws`);
  });
  const cases = {
    'moved': () => { boxes[1].position.x += 0.01; },
    'turned with its parent': () => { group.rotation.y = 0.7; },
    'hidden': () => { boxes[2].visible = false; },
    'hidden by its parent': () => { group.visible = false; },
    'taken out of the world': () => { w.scene.remove(boxes[4]); },
    'carried by something else': () => { const h = new THREE.Group(); h.position.set(1, 2, 3); w.scene.add(h); h.add(boxes[5]); },
    'no longer casting': () => { boxes[6].castShadow = false; },
    'given another shape': () => { boxes[7].geometry = new THREE.BoxGeometry(1, 3, 1); },
    'reshaped in place': () => { const p = boxes[0].geometry.attributes.position; p.setX(0, 9); p.needsUpdate = true; },
    'given a two-sided material': () => { boxes[8].material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); },
    'given an invisible material': () => { boxes[9].material.visible = false; }
  };
  for (const [name, change] of Object.entries(cases)) it(`an object ${name} is right on the same pass, and the next`, () => {
    same(w, 'before'); change(); same(w, 'first pass'); same(w, 'second pass');
    w.tick(5000); same(w, 'later');
  });
  // (also run with js/matrixfast.js, which passes hidden things by: tests/joined-matrix-fast.test.js)
  it('hidden, moved while nobody sees it, shown again: right in the very first picture; picked up, carried about and set down too', () => {
    const root = new THREE.Group(), hand = new THREE.Group(); w.scene.add(root, hand); root.add(group);
    for (const turn of [1, 2, 3]) {
      same(w, 'before'); group.visible = false; same(w, 'hidden');
      group.position.x += 3; root.position.z += turn; door.position.y += 0.5; same(w, 'moved while hidden'); same(w, 'and once more');
      group.visible = true; same(w, 'shown'); same(w, 'the next one');
      hand.position.set(turn, 1, 2); hand.add(boxes[turn]); same(w, 'picked up');
      hand.position.x += 4; hand.rotation.y += 1; same(w, 'carried');
      hand.visible = false; hand.position.x += 2; same(w, 'carried out of sight'); hand.visible = true; same(w, 'in sight again');
      w.scene.add(boxes[turn]); boxes[turn].position.set(4 + turn, 0.5, 6); same(w, 'set down'); w.tick(3000); same(w, 'left there');
      for (let i = 0; i < 300; i++) { w.tick(100); w.chunkFrame(w.now()); w.shadowBatchFrame(w.now()); } same(w, 'joined again');
    }
  });
  it('a door that closes again goes back into the joined shape', () => {
    const base = same(w).joined;
    group.rotation.y = 1; same(w, 'open'); w.tick(200); group.rotation.y = 0; same(w, 'just closed');
    w.tick(2000); same(w, 'back');
    assert.equal(same(w).joined, base);
  });
  // BUG-167: a floor he is not on, and the small things whose shadow comes on when he is near, are joined before they are seen
  const floor = (off, on) => {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial()); m.castShadow = true; m.position.set(3 + i % 6, 4, 6 + i / 6); g.add(m); }
    group.add(g); off(g);
    const run = n => { for (let i = 0; i < n; i++) { w.tick(100); w.scene.updateMatrixWorld(); w.chunkFrame(w.now()); w.shadowBatchFrame(w.now()); } };
    w.tick(100000); run(400);
    const away = same(w, 'off').joined;
    on(g);
    const at = same(w, 'on, the very first picture');
    assert.ok(at.alone >= 50, `${at.alone} alone`); assert.ok(at.joined <= away + 2, `${at.joined} draws, ${away} before`);
    off(g); same(w, 'off again'); run(20); on(g); w.tick(2000); same(w, 'back'); assert.ok(same(w, 'again').joined <= away + 2);
    g.children[3].position.x += 1; same(w, 'one of them moved');
  };
  it('what is hidden with its group is joined before it shows', () => floor(g => { g.visible = false; }, g => { g.visible = true; }));
  it('small things are joined before their shadow comes on', () => floor(g => g.children.forEach(m => { w.smallCasters.add(m); m.castShadow = false; }), g => g.children.forEach(m => { m.castShadow = true; })));
  it('something added after the joined shapes in the scene still casts', () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial()); m.castShadow = true; w.scene.add(m); same(w, 'new object');
  });
  it('frees a joined shape once its objects are gone', () => {
    let freed = 0; for (const b of w.shadowBatch.live) b.mesh.geometry.addEventListener('dispose', () => freed++);
    const n = w.shadowBatch.live.size; assert.ok(n > 0);
    [...boxes, group].forEach(o => w.scene.remove(o)); same(w, 'all gone');
    for (let i = 0; i < 30; i++) w.shadowBatchFrame(310000 + i * 100);
    assert.equal(freed, n); assert.equal(w.shadowBatch.live.size, 0);
  });
  // BUG-262: frames go by between counting the parts and putting them in, and models arrive meanwhile (tests/picture-batch.test.js)
  const arrives = {
    'a bigger shape': o => { o.geometry = new THREE.SphereGeometry(0.5, 40, 30); },
    'a smaller shape': o => { o.geometry = new THREE.PlaneGeometry(1, 1); },
    'more corners in the same shape': o => { const g = o.geometry, b = new THREE.SphereGeometry(0.5, 40, 30); for (const n in b.attributes) g.setAttribute(n, b.attributes[n]); g.setIndex(b.index); },
    'a two-sided material': o => { o.material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); }
  };
  for (const [what, change] of Object.entries(arrives)) it(`${what} arriving at any step of the joining casts the right shadow`, () => {
    for (const which of [0, 5, 11]) for (let at = 0; at < 24; at += 2) {
      const parts = [];
      for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); m.castShadow = true; m.position.set(2 + i, 3, 8); w.scene.add(m); parts.push(m); }
      w.scene.updateMatrixWorld(); w.tick(60000); w.chunkFrame(w.now()); w.tick(60000);
      let steps = 0; w.drift(3);
      for (let i = 0; i < 400; i++) { w.tick(20); if (w.shadowBatch.job && steps++ === at) change(parts[which]); w.shadowBatchFrame(w.now()); }
      w.drift(0); assert.ok(steps > at, 'it was being joined then: ' + steps);
      same(w, `${what}, part ${which}, step ${at}`);
      parts.forEach(m => w.scene.remove(m));
    }
  });
  it('is never in the picture itself, only in the shadow pass', () => {
    for (const b of w.shadowBatch.live) assert.equal(b.mesh.layers.test(w.camera.layers), false);
  });
});
