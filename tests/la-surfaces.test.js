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
