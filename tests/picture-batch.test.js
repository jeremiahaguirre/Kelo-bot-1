'use strict';
// Joined picture shapes (js/picturebatch.js): the picture must get exactly the triangles the objects draw themselves,
// each with its own material, normals and texture coordinates, whatever moved, was hidden, removed or changed since
// they were joined, on the very same draw.
const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');

function world(from = 1e5) {
  let clock = from, drift = 0;
  const ctx = vm.createContext({ THREE: { ...THREE }, console, performance: { now: () => (clock += drift) }, Float32Array, Uint32Array, Uint16Array, setTimeout: () => 0 });
  ctx.window = { addEventListener() {} };
  // (chunks.js replaces Object3D.prototype.remove; put the original back afterwards so each world starts clean)
  const remove = THREE.Object3D.prototype.remove;
  vm.runInContext(`const keloEveryFrame = () => {}; let scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { shadowMap: { enabled: true, render() {} } };\n` +
    read('chunks.js') + '\n' + read('shadowbatch.js') + '\n' + read('picturebatch.js') + `\nthis.api = { scene, camera, chunkMap, chunkInit, chunkFrame, pictureBatchFrame, shadowBatch: pictureBatch, shadowOnly: shadowBatch };`, ctx);
  const w = ctx.api;
  w.window = ctx.window; w.tick = ms => { clock += ms; }; w.now = () => clock; w.drift = ms => { drift = ms; }; w.done = () => { THREE.Object3D.prototype.remove = remove; };
  w.camera.position.set(0, 10, 30); w.camera.lookAt(0, 0, 0); w.camera.updateMatrixWorld();
  return w;
}
// The same walk as three's WebGLRenderer projectObject; what is drawn, as sorted world triangles
function drawn(w) {
  w.scene.updateMatrixWorld();
  const tris = []; let draws = 0; const v = new THREE.Vector3();
  const walk = o => {
    if (o.visible === false) return;
    if (o.layers.test(w.camera.layers) && o.isMesh && o.material.visible) {
      draws++;
      const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, side = (m => [m.roughness, m.metalness, m.side, m.emissive.getHex(), m.map ? m.map.id : 0, o.receiveShadow].join('/'))(o.material), textured = Boolean(o.material.map), col = o.material.color, vc = o.material.vertexColors ? g.attributes.color : null, N = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), nv = new THREE.Vector3(), flip = o.matrixWorld.determinant() < 0;
      for (let i = 0; i < n; i += 3) {
        let q = [0, 1, 2].map(k => { v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(o.matrixWorld); const at = ix ? ix.getX(i + k) : i + k; nv.fromBufferAttribute(g.attributes.normal, at).applyMatrix3(N).normalize(); return [v.x, v.y, v.z, nv.x, nv.y, nv.z, textured && g.attributes.uv ? g.attributes.uv.getX(at) : 0, textured && g.attributes.uv ? g.attributes.uv.getY(at) : 0, col.r * (vc ? vc.getX(at) : 1), col.g * (vc ? vc.getY(at) : 1), col.b * (vc ? vc.getZ(at) : 1)].map(c => (Math.round(c * 1000) + 0) / 1000).join(','); });
        if (q[0] === q[1] && q[1] === q[2]) continue; // an emptied triangle draws nothing
        if (flip) q = [q[0], q[2], q[1]];
        while (q[0] > q[1] || q[0] > q[2]) q.push(q.shift()); // the same triangle whichever corner comes first
        tris.push(side + ':' + q.join(';'));
      }
    }
    for (const c of o.children) walk(c);
  };
  walk(w.scene);
  return { tris: tris.sort(), draws };
}
const same = (w, what) => {
  const joined = drawn(w);
  w.window.KELO_PICTURE_BATCH_OFF = true;
  const off = [...w.chunkMap.values()].map(c => { const j = c.pictureJoined; c.pictureJoined = null; return j; });
  w.shadowBatch.root.visible = false;
  const alone = drawn(w);
  w.window.KELO_PICTURE_BATCH_OFF = false; w.shadowBatch.root.visible = true;
  [...w.chunkMap.values()].forEach((c, i) => { c.pictureJoined = off[i]; });
  assert.deepEqual(joined.tris, alone.tris, what);
  return { joined: joined.draws, alone: alone.draws };
};

describe('joined pictures', () => {
  let w, boxes, door, group;
  beforeEach(t => {
    w = world();
    boxes = [];
    const tex = new THREE.Texture(), textured = new THREE.MeshStandardMaterial({ map: tex });
    // plain ones each with a material of their own (own colour); every fourth shares a textured one
    const mat = i => i % 4 === 0 ? textured : new THREE.MeshStandardMaterial({ color: 0x204060 + i * 0x050301, side: i % 7 === 6 ? THREE.DoubleSide : THREE.FrontSide });
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(i % 5 ? box : new THREE.SphereGeometry(0.5, 6, 4).toNonIndexed(), mat(i));
      m.position.set(2 + i, 0.5, 5 + (i % 4) * 2); m.rotation.y = i; m.castShadow = true;
      if (i === 3) m.scale.x = -1; // mirrored
      w.scene.add(m); boxes.push(m);
    }
    group = new THREE.Group(); group.position.set(6, 0, 12);
    door = new THREE.Mesh(box, mat(1)); door.castShadow = true; group.add(door); w.scene.add(group);
    w.scene.updateMatrixWorld();
    w.chunkInit(); w.tick(60000); w.chunkFrame(w.tick(0) || 160000); w.tick(60000);
    for (let i = 0; i < 40; i++) { w.tick(100); w.pictureBatchFrame(300000 + i * 100); }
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
    'no longer taking shadows': () => { boxes[5].receiveShadow = true; },
    'whose material turns see-through': () => { boxes[1].material.transparent = true; },
    'whose own colour changes': () => { boxes[1].material.color.set(0xff0000); },
    'that starts to glow': () => { boxes[2].material.emissive.set(0x331100); },
    'whose material gets a picture': () => { boxes[3].material.map = new THREE.Texture(); },
    'whose finish changes': () => { boxes[5].material.roughness = 0.2; },
    'drawn in another order': () => { boxes[1].renderOrder = 2; },
    'given its own drawing hook': () => { boxes[1].onBeforeRender = () => {}; },
    'given another shape': () => { boxes[7].geometry = new THREE.BoxGeometry(1, 3, 1); },
    'reshaped in place': () => { const p = boxes[0].geometry.attributes.position; p.setX(0, 9); p.needsUpdate = true; },
    'given a two-sided material': () => { boxes[8].material = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }); },
    'given an invisible material': () => { boxes[9].material.visible = false; }
  };
  for (const [name, change] of Object.entries(cases)) it(`an object ${name} is right on the same pass, and the next`, () => {
    same(w, 'before'); change(); same(w, 'first pass'); same(w, 'second pass');
    w.tick(5000); same(w, 'later');
  });
  // Parts that share a plain material: it is looked over once a picture (js/picturebatch.js picturePlainHolds)
  const shared = () => {
    const mats = [0x884422, 0x226688].map(color => new THREE.MeshStandardMaterial({ color })), parts = [];
    for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats[i % 2]); m.position.set(2 + i, 3, 8); w.scene.add(m); parts.push(m); }
    w.scene.updateMatrixWorld();
    return { mats, parts };
  };
  const join = () => { w.chunkFrame(1e6); w.tick(60000); for (let i = 0; i < 60; i++) { w.tick(100); w.pictureBatchFrame(1.1e6 + i * 100); } };
  const isJoined = o => Boolean(o.layers.picturePart && o.layers.picturePart.on);
  it('a shared material that changes between two pictures of one frame is right in the second, and back in the third', () => {
    const { mats, parts } = shared(); join(); same(w, 'joined');
    assert.ok(parts.every(isJoined), 'the parts are joined');
    mats[0].color.set(0x00ff00); same(w, 'the very next picture');   // (no frame in between: no pictureBatchFrame, the clock stands still)
    assert.deepEqual(parts.map(isJoined), parts.map((o, i) => i % 2 === 1), 'only the changed material leaves');
    mats[1].emissive.set(0x112233); same(w, 'the other one, a picture later');
    mats[0].color.set(0x884422); mats[1].emissive.set(0); w.tick(5000); same(w, 'both as they were');
    assert.ok(parts.every(isJoined), 'and joined again');
  });
  // BUG-262, "A per-frame update failed: RangeError: offset is out of bounds": a chunk is joined over many frames, and models go on
  // arriving meanwhile. A part whose shape or material is another one by the time it is its turn stays out, and joins later.
  const arrives = {
    'a bigger shape': o => { o.geometry = new THREE.SphereGeometry(0.5, 40, 30); },
    'a smaller shape': o => { o.geometry = new THREE.PlaneGeometry(1, 1); },
    'a shape without texture coordinates': o => { const g = new THREE.BoxGeometry(1, 2, 1); g.deleteAttribute('uv'); o.geometry = g; },
    'more corners in the same shape': o => { const g = o.geometry, b = new THREE.SphereGeometry(0.5, 40, 30); for (const n in b.attributes) g.setAttribute(n, b.attributes[n]); g.setIndex(b.index); },
    'another material': o => { o.material = new THREE.MeshStandardMaterial({ color: 0x00ffff, roughness: 0.1 }); },
    'another way to take shadows': o => { o.receiveShadow = !o.receiveShadow; }
  };
  for (const [what, change] of Object.entries(arrives)) it(`${what} arriving at any step of the joining is drawn right, and nothing fails`, () => {
    for (const which of [0, 1, 5, 11]) for (let at = 0; at < 34; at += 3) {
      const tex = new THREE.Texture(), one = new THREE.MeshStandardMaterial({ map: tex }), two = new THREE.MeshStandardMaterial({ color: 0x884422 }), parts = [];
      for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), i % 2 ? one : two); m.position.set(2 + i, 3, 8); w.scene.add(m); parts.push(m); }
      w.scene.updateMatrixWorld(); w.tick(60000); w.chunkFrame(w.now()); w.tick(60000);
      let steps = 0; w.drift(3);
      for (let i = 0; i < 400; i++) { w.tick(20); if (w.shadowBatch.job && steps++ === at) change(parts[which]); w.pictureBatchFrame(w.now()); }
      w.drift(0); assert.ok(steps > at, 'it was being joined then: ' + steps);
      same(w, `${what}, part ${which}, step ${at}`);
      // (left out: it counts as waiting, so that it goes in when the chunk is joined again)
      assert.ok(isJoined(parts[which]) || parts[which].layers.pictureLone === 0 || what !== 'a bigger shape', `part ${which}, step ${at}: waits`);
      parts.forEach(m => w.scene.remove(m));
    }
  });
  for (const at of [1, 4, 8, 11, 13]) it(`a shared material that changes while its parts are being joined (step ${at}): each part is compared with the colour it was joined in`, () => {
    const { mats } = shared(); w.chunkFrame(1e6); w.tick(60000);
    let t = 1.1e6, steps = 0;
    w.drift(3);   // (3 ms go by at every look at the clock: one part a frame)
    for (let i = 0; i < 400; i++) { w.pictureBatchFrame(t += 100); if (w.shadowBatch.job && ++steps === at) mats[0].color.set(0x0000ff); }
    w.drift(0);
    assert.ok(steps > at, `${steps} steps`); same(w, 'joined'); same(w, 'the next picture');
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
      for (let i = 0; i < 300; i++) { w.tick(100); w.chunkFrame(w.now()); w.pictureBatchFrame(w.now()); } same(w, 'joined again');
    }
  });
  it('every finish a joined plain material is known by is looked at: none may change unseen', () => {
    const src = read('picturebatch.js'), list = src.slice(src.indexOf('const PICTURE_PLAIN_KEYS = ['), src.indexOf('];', src.indexOf('const PICTURE_PLAIN_KEYS = ['))).match(/'(\w+)'/g).map(k => k.slice(1, -1));
    const ctx = vm.createContext({ THREE, chunkDefaultBeforeRender: THREE.Material.prototype.onBeforeRender, chunkDefaultBeforeCompile: THREE.Material.prototype.onBeforeCompile, pictureProgramKey: THREE.Material.prototype.customProgramCacheKey });
    const part = n => { const i = src.indexOf('function ' + n + '('); return src.slice(i, src.indexOf('\nfunction ', i + 10)); };
    vm.runInContext(part('picturePlainNote').split('\n')[0] + '\n' + part('picturePlainSame').split('\n    }\n')[0] + '\n}', ctx);
    assert.ok(list.length > 20);
    for (const k of list) { const m = new THREE.MeshStandardMaterial(), n = ctx.picturePlainNote(m); assert.ok(k in n, k + ' is noted'); const was = n[k]; n[k] = was === 'x' ? 'y' : 'x'; assert.equal(ctx.picturePlainSame(m, n), false, k); n[k] = was; assert.equal(ctx.picturePlainSame(m, n), true, 'and as it was, ' + k); }
  });
  it('a door that closes again goes back into the joined shape', () => {
    const base = same(w).joined;
    group.rotation.y = 1; same(w, 'open'); w.tick(200); group.rotation.y = 0; same(w, 'just closed');
    w.tick(2000); same(w, 'back');
    assert.equal(same(w).joined, base);
  });
  // BUG-167: a floor he is not on is hidden; its machines are joined all the same, so it costs few draws from the first picture
  const floor = (hide, show) => {
    const g = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 30; i++) { const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x102030 + i * 0x030201 })); m.position.set(3 + i % 6, 4, 6 + i / 6); g.add(m); }
    group.add(g); hide(g);
    const run = n => { for (let i = 0; i < n; i++) { w.tick(100); w.scene.updateMatrixWorld(); w.chunkFrame(w.now()); w.pictureBatchFrame(w.now()); } };
    w.tick(100000); run(400);
    const away = same(w, 'hidden').joined;
    show(g);
    const at = same(w, 'he comes in, the very first picture');
    assert.ok(at.alone >= 50, `${at.alone} alone`); assert.ok(at.joined <= away + 2, `${at.joined} draws, ${away} before`);
    hide(g); same(w, 'he leaves'); run(20); show(g); w.tick(2000); same(w, 'back'); assert.ok(same(w, 'again').joined <= away + 2);
    g.children[3].position.x += 1; same(w, 'one of them moved');
  };
  it('what is hidden with its group is joined before it shows', () => floor(g => { g.visible = false; }, g => { g.visible = true; }));
  it('what is on the layer nothing draws is joined before it shows', () => floor(g => g.traverse(o => o.layers.set(1)), g => g.traverse(o => o.layers.set(0))));
  it('on a page just opened what never changed is joined at once, not after 15 s; what changed once soon, what goes on moving not', () => {
    const y = world(1000), box = new THREE.BoxGeometry(1, 1, 1), all = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: 0x336699 + i })); m.position.set(2 + i, 0.5, 5); m.castShadow = true; y.scene.add(m); return m; });
    y.scene.updateMatrixWorld(); y.chunkInit(); let move = true; const run = n => { for (let i = 0; i < n; i++) { y.tick(100); if (move) all[3].position.x += 0.001; y.scene.updateMatrixWorld(); y.chunkFrame(y.now()); y.pictureBatchFrame(y.now()); } };
    run(10); all[5].material = new THREE.MeshStandardMaterial({ color: 0x884422 }); run(50); const part = o => Boolean(o.layers.picturePart && o.layers.picturePart.on);   // (its real surface came in)
    assert.ok(y.now() < 9000); assert.ok(all.filter((_, i) => i !== 3).every(part), 'joined after ' + y.now() + ' ms: ' + all.map(part)); assert.ok(!part(all[3]), 'the one that moves'); y.done();
  });
  it('something added after the joined shapes in the scene still casts', () => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardMaterial()); m.castShadow = true; w.scene.add(m); same(w, 'new object');
  });
  it('frees a joined shape once its objects are gone', () => {
    let freed = 0; for (const b of w.shadowBatch.live) b.mesh.geometry.addEventListener('dispose', () => freed++);
    const n = w.shadowBatch.live.size; assert.ok(n > 0);
    [...boxes, group].forEach(o => w.scene.remove(o)); same(w, 'all gone');
    for (let i = 0; i < 30; i++) w.pictureBatchFrame(310000 + i * 100);
    assert.equal(freed, n); assert.equal(w.shadowBatch.live.size, 0);
  });
  it('is never drawn for another camera (mirrors, thumbnails) or in the shadow pass by itself', () => {
    const other = new THREE.PerspectiveCamera();
    for (const b of w.shadowBatch.live) assert.equal(b.mesh.layers.test(other.layers), false);
    assert.ok([...w.shadowBatch.live].every(b => !b.mesh.castShadow));
  });
});
