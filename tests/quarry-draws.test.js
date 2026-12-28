// What the open quarry costs to draw: the ramp from further off has no face that lies against another block, the fill or the ground, and keeps those that
// show (js/quarryramp.js); only the tiles a face stands in stay fine far off (js/scene.js siteTileSheer)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), THREE = require('three');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), cut = (src, name) => { const a = src.indexOf('function ' + name + '('); return src.slice(a, src.indexOf('\n    }\n', a) + 7); };

test('the ramp: hidden faces are gone, seen ones stay', () => {
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets/models/vehicles/quarryramp.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.slice(20, 20 + n)), bin = b.slice(28 + n), U = 1.6, pos = [], ix = [];
  const src = read('js/quarryramp.js'), seen = new Function('THREE', 'QUARRY_RAMP', 'QP_U', cut(src, 'quarryRampBlocks') + cut(src, 'quarryRampSeen') + 'return quarryRampSeen;')(THREE, { top: 2.75, level: 7, grade: 0.15, half: 2, wall: 0.8 }, U);
  for (const m of j.meshes.filter(q => /concrete/.test(q.name))) {
    const p = m.primitives[0], a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], o = (v.byteOffset || 0) + (a.byteOffset || 0), base = pos.length / 3, q = j.accessors[p.indices], w = j.bufferViews[q.bufferView], oo = (w.byteOffset || 0) + (q.byteOffset || 0);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < 3; c++) pos.push(bin.readFloatLE(o + i * (v.byteStride || 12) + c * 4) * U);
    for (let i = 0; i < q.count; i++) ix.push(base + (q.componentType === 5125 ? bin.readUInt32LE(oo + i * 4) : bin.readUInt16LE(oo + i * 2)));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
  const left = seen(g), mesh = I => { const q = g.clone(); q.setIndex(I); return new THREE.Mesh(q, new THREE.MeshBasicMaterial()); }, whole = mesh(ix), lean = mesh(left), ray = new THREE.Raycaster();
  assert.ok(left.length < ix.length * 0.7, left.length + ' of ' + ix.length);
  // from outside and from above on to the fill's height, both look the same
  let hits = 0; for (let i = 0; i < 900; i++) {
    const a = i * 2.39996, r = 40, eye = new THREE.Vector3(-20 + Math.cos(a) * r, 4 + (i % 30), Math.sin(a) * r), to = new THREE.Vector3(-((i * 7.3) % 41), 2.5 + (i % 9) * 0.3, i % 2 ? 3.8 : -3.8);
    ray.set(eye, to.sub(eye).normalize()); const p = ray.intersectObject(whole)[0]; if (!p) continue;
    const { x, y, z } = p.point; if (Math.abs(z) < 3.25 && x < -1.27 && y < 4.4 - Math.max(0, -x - 11.2) * 0.15) continue;   // (it lies in the fill)
    const q = ray.intersectObject(lean)[0]; hits++; assert.ok(q && Math.abs(q.distance - p.distance) < 0.15, `ray ${i}: ${[x, y, z].map(v => v.toFixed(2))} n ${Object.values(p.face.normal).map(v => v.toFixed(2))} ${q && q.distance}`);
  }
  assert.ok(hits > 300, String(hits));
});

test('tiles: fine far off where a face stands, not beyond the pit', () => {
  const state = { quarry: { stage: 5, face: 4 } }, SITE = { quarry: { minX: -310, maxX: -150, minZ: -330, maxZ: -170 } };
  let asked = 0; const dug = (Q, x, z) => { asked++; return Math.hypot(x + 212, z + 212) < 26 + Q.face * 7 ? 9 : 0; };
  const f = new Function('SITE', 'state', 'quarryDugAt', 'quarryNaturalNoCut', cut(read('js/scene.js'), 'siteTileSheer') + 'return siteTileSheer;')(SITE, state, dug, () => 12), tile = (x0, z0) => ({ x0, x1: x0 + 120, z0, z1: z0 + 120 });
  const a = tile(-240, -300), b = tile(-240, -420), c = tile(0, 0);
  assert.equal(f(a), true); assert.equal(f(b), false); assert.equal(f(c), false);
  const n = asked; f(a); f(b); assert.equal(asked, n, 'looked up once a pit');
  state.quarry.face = 11; assert.equal(f(b), true, 'the pit has grown into it'); state.quarry.stage = 3; assert.equal(f(a), false);
});
