// What stands still is joined a material a frame, and the old parts' shapes are looked for in the world once (js/perf.js mergeStaticSteps):
// the same joined meshes to the last bit, and the same shapes let go of, as by the plain way it was written first, which stands here as the measure.
const { it } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three');
const src = fs.readFileSync(path.join(__dirname, '../js/perf.js'), 'utf8'), a = src.indexOf('const MERGE_MAP_SLOTS'), b = src.indexOf("// Join a building's static parts once");
const ctx = vm.createContext({ THREE, console, scene: null });
vm.runInContext(src.slice(a, b) + `
function refMerge(root, skip = []) {
      if (!root) return 0;
      // First let the Graphics level decide who casts shadows, so the joined meshes keep that choice
      if (typeof updateShadowCasters === 'function') updateShadowCasters(root);
      root.updateMatrixWorld(true);
      const keep = new Set();
      const keepTree = o => o && o.isObject3D && o.traverse(c => keep.add(c));
      skip.forEach(keepTree);
      Object.values(root.userData || {}).forEach(v => [].concat(v).forEach(x => { if (x && x.isObject3D) keepTree(x); else if (x && typeof x === 'object') Object.values(x).forEach(keepTree); }));
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const m = new THREE.Matrix4();
      const sets = new Map(), casts = new Map();
      // How many meshes in the world use each material (only a material used once may be shared)
      const users = new Map();
      (typeof scene !== 'undefined' && scene && root.parent ? scene : root).traverse(o => {
        if (o.isMesh && o.material && !Array.isArray(o.material)) users.set(o.material, (users.get(o.material) || 0) + 1);
      });
      root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || keep.has(o) || Array.isArray(o.material) || !o.visible) return;
        if (Object.keys(o.userData).length || o.morphTargetInfluences || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
        for (let a = o.parent; a && a !== root; a = a.parent) if (!a.visible || Object.keys(a.userData).length) return;
        const g = o.geometry;
        if (!g || !g.isBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length) return;
        if (o.matrixWorld.determinant() < 0) return; // mirrored: its faces would turn inside out
        const names = Object.keys(g.attributes).sort();
        // A small part that is out of shadow range right now still means to cast (js/realism.js)
        const cast = o.castShadow || (typeof smallCasters !== 'undefined' && smallCasters.has(o));
        const key = \`\${mergeMaterialKey(o.material, users)}|\${cast}|\${o.receiveShadow}|\${o.renderOrder}|\${names.map(n => n + g.attributes[n].itemSize).join(',')}\`;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
        casts.set(o, cast);
      });
      let joined = 0;
      sets.forEach(list => {
        if (list.length < 2) return;
        const parts = list.map((o, i) => {
          const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
          // (its surface at real size: js/surfaces.js; a printed page keeps its own layout)
          return typeof mmSurfaceUVs === 'function' && !(o.material.userData && o.material.userData.ownUVs) ? mmSurfaceUVs(geo, o.material, root, i) : geo;
        });
        const names = Object.keys(parts[0].attributes);
        const out = new THREE.BufferGeometry();
        names.forEach(n => {
          const size = parts[0].attributes[n].itemSize;
          const arr = new Float32Array(parts.reduce((s, p) => s + p.attributes[n].count * size, 0));
          let off = 0;
          parts.forEach(p => { const a = p.attributes[n], whole = a.array && !a.normalized && !a.isInterleavedBufferAttribute && a.array.length === a.count * size; if (whole) { arr.set(a.array, off); off += a.array.length; return; } for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) arr[off++] = a.getComponent ? a.getComponent(i, k) : a.array[i * size + k]; });
          out.setAttribute(n, new THREE.BufferAttribute(arr, size, parts[0].attributes[n].normalized));
        });
        parts.forEach(p => p.dispose());
        const first = list[0];
        const mesh = new THREE.Mesh(out, first.material);
        mesh.castShadow = casts.get(first);
        mesh.receiveShadow = first.receiveShadow;
        mesh.renderOrder = first.renderOrder;
        mesh.matrixAutoUpdate = false;
        // Its shadow choice is made: js/realism.js mustn't turn a joined non-caster into a big caster
        mesh.userData.noShadow = !mesh.castShadow;
        mesh.userData.joinedParts = list.length;
        mesh.userData.still = true;   // (in the root's own frame for good: js/matrixfast.js)
        root.add(mesh);
        mesh.updateMatrix();
        const gone = new Set(list.map(o => o.geometry));
        list.forEach(o => o.parent.remove(o));
        // Free the old parts' buffers unless something still draws them
        if (typeof scene !== 'undefined' && scene) scene.traverse(o => { if (o.geometry) gone.delete(o.geometry); });
        gone.forEach(g => g.dispose());
        // Stand-in materials that only that part used are done with too
        list.forEach(o => { if (o.material !== first.material && users.get(o.material) === 1) o.material.dispose(); });
        joined += list.length - 1;
      });
      return joined;
    }
globalThis.merge = mergeStaticMeshes; globalThis.steps = mergeStaticSteps; globalThis.ref = refMerge;`, ctx);
// A room of 60 parts: five materials, shapes shared between them and with a thing outside the room, a mirrored one, one that is held by name
function room(n) {
  let s = n; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, scene = new THREE.Scene(), root = new THREE.Group(), log = [], boxes = Array.from({ length: 6 }, (_, i) => new THREE.BoxGeometry(0.2 + i * 0.1, 1, 0.5)).concat(new THREE.SphereGeometry(0.3, 8, 6), new THREE.BoxGeometry(1, 1, 1).toNonIndexed());
  boxes.forEach((g, i) => g.addEventListener('dispose', () => log.push(i)));
  const mats = [0x112233, 0x445566, 0x778899].map(color => new THREE.MeshStandardMaterial({ color })); scene.add(root, new THREE.Mesh(boxes[2], mats[0])); root.position.set(R() * 9, 1, R() * 9); root.rotation.y = R() * 6;
  for (let i = 0; i < 60; i++) { const o = new THREE.Mesh(boxes[Math.floor(R() * boxes.length)], R() < 0.3 ? new THREE.MeshStandardMaterial({ color: R() < 0.5 ? 0xff0000 : 0x00ff00 }) : mats[Math.floor(R() * 3)]); o.position.set(R() * 4, R() * 2, R() * 4); o.rotation.set(R(), R(), R()); if (R() < 0.05) o.scale.x = -1; o.castShadow = R() < 0.5; const g = R() < 0.3 ? new THREE.Group() : null; if (g) { g.position.y = R(); g.add(o); root.add(g); } else root.add(o); if (i === 7) root.userData.door = o; }
  return { scene, root, log };
}
const told = r => { const out = []; r.root.updateMatrixWorld(true); r.root.traverse(o => { if (o.isMesh) out.push([o.castShadow, o.receiveShadow, o.renderOrder, JSON.stringify(o.userData), o.material.color.getHex(), o.matrixWorld.elements.join(), ...Object.entries(o.geometry.attributes).map(([n, q]) => n + Buffer.from(q.array.buffer, q.array.byteOffset, q.array.byteLength).toString('base64'))].join('|')); }); return out; };
for (const way of ['at once', 'a piece at a time']) it('joined ' + way + ': the same as before', () => {
  for (let n = 1; n <= 12; n++) {
    const x = room(n), y = room(n); ctx.scene = x.scene; const jx = ctx.ref(x.root); ctx.scene = y.scene; let jy, pieces = 0;
    if (way === 'at once') jy = ctx.merge(y.root); else { const run = ctx.steps(y.root); for (let r; !(r = run.next()).done || (jy = r.value, false);) pieces++; assert.ok(pieces >= 4, 'pieces ' + pieces); }
    assert.equal(jy, jx); assert.ok(jx > 20); assert.deepEqual(told(y), told(x));
    assert.deepEqual([...new Set(y.log)].sort(), [...new Set(x.log)].sort(), 'the same shapes let go of'); assert.ok(!y.log.includes(2), 'one still drawn outside stays');
  }
});
it('joining waits for room only in the first seconds; after them it gets on in every frame', () => {
  const s = fs.readFileSync(path.join(__dirname, '../js/scene.js'), 'utf8'), i = s.indexOf('const FRAME_JOIN_MS'), c = vm.createContext({ performance: { now: () => c.now }, frameFull: () => true, now: 5000 });
  vm.runInContext(s.slice(i, s.indexOf('function animateDiorama()', i)), c); const ask = t => { c.now = t; return vm.runInContext("frameJoinWaits('chunks')", c); };
  assert.equal(ask(5000), true); assert.equal(ask(30000), true); assert.equal(ask(51000), false);
  for (const f of ['chunks', 'picturebatch', 'shadowbatch']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../js/' + f + '.js'), 'utf8'), /frameFull\(/);
});
