// LA's roofs and land (BUG-732): js/laroofs.js, js/laland.js and their Blender kits
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const glb = f => { const b = fs.readFileSync(path.join(ROOT, f)); return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()); };

function land() {
  const map = read('js/lamap.js'), src = read('js/laland.js');
  const ctx = vm.createContext({ Math, Float32Array, Map, THREE: require('three'), LA_BUILDERS: [], performance });
  // (the plan and the ground of js/lamap.js, up to its materials)
  vm.runInContext(map.slice(0, map.indexOf('// --- Materials')).replace(/^const |^let /gm, 'var '), ctx);
  vm.runInContext(src.replace(/^const /gm, 'var '), ctx);
  return ctx;
}

test('the town, the beach and the line keep their ground; the land only rises beyond them', () => {
  const c = land();
  for (let x = -416; x <= 440; x += 12) for (let z = -300; z <= 330; z += 12) assert.equal(c.laLandRise(x, z), 0, `${x},${z}`);
  for (let z = 330; z < 650; z += 20) assert.equal(c.laLandRise(-300, z), 0, 'the beach stays a beach at z ' + z);
  for (const [x, z] of [[700, 0], [900, 300], [200, 900], [1200, -300]]) assert.ok(c.laLandRise(x, z) > 3, `hills at ${x},${z}`);
});

test('the land is one piece with the map: no step at its edge', () => {
  const c = land();
  for (let z = -600; z <= 600; z += 7) assert.ok(Math.abs(c.laGroundLocal(475.9, z) - c.laGroundLocal(476.1, z)) < 0.12, 'east edge at z ' + z);
  for (let x = -250; x <= 476; x += 7) assert.ok(Math.abs(c.laGroundLocal(x, 610.4) - c.laGroundLocal(x, 610.6)) < 0.12, 'south edge at x ' + x);
});

test('hills close the view: from the street behind the station nothing looks out past the edge of the land', () => {
  const c = land(), eye = [400, 4, 60];
  for (let a = -80; a <= 60; a += 4) {
    let best = -1;
    for (let d = 60; d < 1500; d += 15) best = Math.max(best, (c.laGroundLocal(eye[0] + Math.cos(a * Math.PI / 180) * d, eye[2] + Math.sin(a * Math.PI / 180) * d) - eye[1]) / d);
    assert.ok(best > 0.01, `a hill stands over eye height at ${a} degrees (${best.toFixed(3)})`);
  }
});

test('the far land has no holes and no broken numbers', () => {
  const c = land(), ext = { minX: -416, maxX: 416, minZ: -310.336, maxZ: 310.752 };
  const steps = c.laLandGeometry(ext); let r; do r = steps.next(); while (!r.done);
  const g = r.value, p = g.attributes.position;
  for (let i = 0; i < p.count * 3; i++) assert.ok(Number.isFinite(p.array[i]));
  assert.ok(g.index.count / 3 < 40000, 'triangles ' + g.index.count / 3);
  const n = g.attributes.normal; let up = 0; for (let i = 0; i < g.index.count; i++) if (n.getY(g.index.getX(i)) > 0) up++;
  assert.equal(up, g.index.count, 'it all faces up');
});

test('the roof kit has every piece the roofs ask for, at real size', () => {
  const j = glb('assets/models/la-kit/roof.glb'), names = j.nodes.filter(n => n.children).map(n => n.name), src = read('js/laroofs.js') + read('js/lacity.js');
  for (const m of src.matchAll(/laRoofPiece\(\w+, '(\w+)'/g)) assert.ok(names.includes(m[1]), m[1]);
  const box = name => { const lo = [9, 9, 9], hi = [-9, -9, -9]; j.nodes.find(n => n.name === name).children.forEach(k => j.meshes[j.nodes[k].mesh].primitives.forEach(q => { const a = j.accessors[q.attributes.POSITION]; a.min.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], a.max[i]); }); })); return { lo, size: hi.map((v, i) => v - lo[i]) }; };
  const u = box('rtu'); assert.ok(u.size[0] > 1.9 && u.size[0] < 2.4 && u.size[1] > 1.3 && u.size[1] < 1.6, 'a 5 ton unit on its curb ' + u.size);
  names.forEach(n => assert.ok(Math.abs(box(n).lo[1]) < 0.005, n + ' stands on the roof'));
});

test('the plants of the land are in their kit', () => {
  const names = glb('assets/models/la-kit/scrub.glb').nodes.map(n => n.name);
  ['sage', 'buck', 'grass', 'oak', 'rock'].forEach(k => assert.ok(names.includes(k), k));
});

test("no roof, wall or kerb of LA wears the stained wall's photo any more", () => {
  for (const f of fs.readdirSync(path.join(ROOT, 'js')).filter(f => /^la/.test(f))) assert.ok(!/concrete_wall_003/.test(read('js/' + f)), f);
});

test('the joined mesh holds what its parts hold, turned, mirrored and stretched as they stand', () => {
  const THREE = require('three'), src = read('js/latrain.js'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  const ctx = vm.createContext({ THREE, Math, Float32Array, Uint16Array, Uint32Array, Set, Map, Object, Array, graphicsLevel: 'high' });
  vm.runInContext(cut("// A box's shape", '// A box in a group').replace('let laBoxOne', 'var laBoxOne') + cut('const laMatCanon', '// While LA is being built').replace(/^const /gm, 'var ') + cut('function laRunAll', '// A canvas sign texture'), ctx);
  const box = ctx.laBoxShape(2, 3, 4), real = new THREE.BoxGeometry(2, 3, 4);
  ['position', 'normal', 'uv'].forEach(n => assert.deepEqual([...box.attributes[n].array], [...real.attributes[n].array], n));
  assert.deepEqual([...box.index.array], [...real.index.array]); assert.deepEqual(JSON.stringify(box.groups), JSON.stringify(real.groups));
  for (const tile of [0, 3]) {
    const root = new THREE.Group(), mat = new THREE.MeshStandardMaterial(); if (tile) mat.userData.laTile = tile;
    const shapes = [ctx.laBoxShape(1, 2, 3), new THREE.CylinderGeometry(1, 2, 3, 7), new THREE.PlaneGeometry(2, 2).toNonIndexed(), new THREE.SphereGeometry(1, 6, 5)], parts = [];
    shapes.forEach((g, i) => { const h = new THREE.Group(), m = new THREE.Mesh(g, mat); h.position.set(i * 3, 1, -i); h.rotation.set(0.3 * i, 0.7, 0.1); m.rotation.set(0.2, i, 0.4); m.scale.set(i === 1 ? -1 : 1.5, 1 + i, 0.7); h.add(m); root.add(h); parts.push(m); });
    root.position.set(5, 0, 7); root.updateWorldMatrix(true, true);
    const want = { position: [], normal: [], uv: [] }, inv = root.matrixWorld.clone().invert();
    parts.forEach(m => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(), M = inv.clone().multiply(m.matrixWorld); g.applyMatrix4(M);
      for (const n in want) { const A = g.attributes[n], S = A.itemSize; for (let i = 0; i < A.count; i++) { const k = M.determinant() < 0 && i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i; for (let s = 0; s < S; s++) want[n].push(A.array[k * S + s]); } }
    });
    const list = root.children; ctx.laMergeStatic(root); assert.equal(root.children, list, 'the same list, js/matrixfast.js keeps it');
    assert.equal(root.children.length, 1); const got = root.children[0].geometry;
    if (tile) want.uv = want.uv.map((_, i) => { const k = (i >> 1) * 3, [x, y, z] = want.normal.slice(k, k + 3).map(Math.abs), P = want.position.slice(k, k + 3), up = y >= x && y >= z; return (i % 2 ? (up ? P[2] : P[1]) : up ? P[0] : x >= z ? P[2] : P[0]) / tile; });
    for (const n in want) { assert.equal(got.attributes[n].array.length, want[n].length, n); want[n].forEach((v, i) => assert.ok(Math.abs(v - got.attributes[n].array[i]) < 1e-4, `${n} ${i}: ${v} ${got.attributes[n].array[i]}`)); }
    assert.equal(got.type, 'BufferGeometry'); assert.equal(root.children[0].userData.lotAt.length, 5);
  }
});

test('the bark goes once round a palm trunk, not back again on its last side', () => {
  const { createGameContext, runInCtx } = require('./harness'), ctx = createGameContext([]); ctx.T3 = require('three');
  runInCtx(ctx, 'THREE = T3;' + require('fs').readFileSync(require('path').join(__dirname, '..', 'js', 'naturemodels.js'), 'utf8').match(/function natureRoundUV[\s\S]*?\n {4}\}\n/)[0]);
  const wide = JSON.parse(runInCtx(ctx, `(() => { const g = new THREE.CylinderGeometry(1, 1, 4, 9, 1, true).toNonIndexed(), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, (U.getX(i) + 1 / 18) % 1);
    const w = () => { let m = 0; for (let t = 0; t < U.count; t += 3) { const u = [0, 1, 2].map(k => U.getX(t + k)); m = Math.max(m, Math.max(...u) - Math.min(...u)); } return m; }; const a = w(); natureRoundUV(g); return JSON.stringify([a, w()]); })()`));
  assert.ok(wide[0] > 0.8 && wide[1] < 0.12, wide.join());
});
