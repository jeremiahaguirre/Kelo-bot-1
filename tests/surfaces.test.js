'use strict';
// What things are made of (js/surfaces.js) and how soft things bend (js/softness.js), on the real item models.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const ROOT = path.join(__dirname, '..');
const { run } = loadReal();
const json = c => JSON.parse(run(`JSON.stringify(${c})`));

it('every surface has a real size, and its pictures are in the repo, credited', () => {
  const S = json('SURFACES'), lic = fs.readFileSync(path.join(ROOT, 'assets/LICENSES.md'), 'utf8'), cred = fs.readFileSync(path.join(ROOT, 'CREDITS.md'), 'utf8');
  for (const [k, s] of Object.entries(S)) {
    assert.ok(s.tile > 0 && s.tile <= 3 && s.rough > 0 && s.rough <= 1 && s.drawn, k);
    if (!s.set) continue;
    if (s.pic) { assert.ok(fs.existsSync(path.join(ROOT, s.pic)) && lic.includes(path.basename(s.pic)), `${k}: ${s.pic}`); continue; }
    for (const n of ['diff', ...(s.nor === false ? [] : ['nor_gl']), ...(s.roughMap ? ['rough'] : [])]) assert.ok(fs.existsSync(path.join(ROOT, `assets/textures/${s.dir || 'cc0'}/${s.set}_${n}_${(n === 'nor_gl' && s.nor) || s.px || '1k'}.webp`)), `${k}: ${s.set}_${n}`);
    assert.ok(lic.includes(s.set) || cred.includes(s.set), `${s.set} is credited`);
  }
  assert.ok(json('Object.values(SURFACE_OF_MATERIAL)').every(k => S[k]) && json('SURFACE_THINGS.map(x => x[1])').every(k => S[k]) && json('SURFACE_PART_NAMES.map(x => x[1])').every(k => k === null || S[k]));
});

it('things show what they are made of', () => {
  const of = n => json(`(() => { const s = new Set(); buildItemModel3D(${JSON.stringify(n)}, { label: false }).traverse(o => { if (o.isMesh && o.material.userData.surfaceKey) s.add(o.material.userData.surfaceKey); }); return [...s]; })()`);
  for (const [n, k] of [['Leather work gloves', 'leather'], ['Jeans', 'denim'], ['Wool socks', 'knit'], ['A leather apron', 'leather'], ['A canvas apron', 'canvas'], ['A tarp', 'canvas'], ['A cotton shirt', 'cotton'],
    ['A cardboard box', 'cardboard'], ['A sheet of plywood', 'plywood'], ['A sheet of steel', 'steel'], ['A garden hose', 'hose'], ['A rag', 'cotton'], ['A rubber mat', 'rubber'], ['A concrete block', 'concrete']]) assert.ok(of(n).includes(k), `${n}: ${of(n)}`);
  assert.deepEqual(json(`namedMaterials('leather gloves')`), ['leather']);
  assert.equal(json(`applyForce('A canvas tarp', 5000).outcome`), 'tears');
  assert.equal(json(`applyForce('Leather work gloves', 300).broken`), false);
});

it('the pattern is at its real size on a big and on a small thing, the grain along the length', () => {
  const r = json(`(() => { const out = []; for (const [w, h, d] of [[2, 0.02, 0.1], [0.3, 0.02, 0.1], [0.1, 0.02, 2]]) { const g = surfaceUVs(new THREE.BoxGeometry(w, h, d), 'pine', { x: 1, y: 1, z: 1 }); g.computeBoundingBox();
    const u = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; let lo = 1e9, hi = -1e9; for (let i = 0; i < u.count; i++) if (n.getY(i) > 0.9) { lo = Math.min(lo, u.getX(i)); hi = Math.max(hi, u.getX(i)); } out.push((hi - lo) * SURFACES.pine.tile / Math.max(w, d)); } return out; })()`);
  r.forEach(x => assert.ok(Math.abs(x - 1) < 1e-4, r.join()));
  // a cylinder scaled to twice its length shows twice the repeats, a whole number of times round
  const c = json(`[1, 2].map(s => { const g = surfaceUVs(new THREE.CylinderGeometry(0.02, 0.02, 1, 16, 1, true), 'steel', { x: 1, y: s, z: 1 }), u = g.attributes.uv; let a = 0, b = 0; for (let i = 0; i < u.count; i++) { a = Math.max(a, u.getX(i)); b = Math.max(b, u.getY(i)); } let lo = 1e9; for (let i = 0; i < u.count; i++) lo = Math.min(lo, u.getX(i)); return [a - lo, b]; })`);
  assert.ok(Math.abs(c[1][0] / c[0][0] - 2) < 1e-3 && Number.isInteger(c[0][1]), JSON.stringify(c));
});

it('materials are shared by surface and colour', () => {
  assert.equal(run(`surfaceMaterial('leather', 0x884422) === surfaceMaterial('leather', '#884422')`), true);
  assert.equal(run(`surfaceMaterial('leather', 0x884422) === surfaceMaterial('leather', 0x884423)`), false);
});

it('the new soft things have real sizes', () => {
  const size = n => json(`(() => { const s = new THREE.Box3().setFromObject(buildItemModel3D(${JSON.stringify(n)}, { label: false })).getSize(new THREE.Vector3()); return [s.x, s.y, s.z]; })()`);
  for (const [n, x, y, z] of [['A leather wallet', 0.115, 0.018, 0.09], ['A tarp', 0.44, 0.075, 0.34], ['A cardboard box', 0.402, 0.305, 0.302], ['A sheet of steel', 0.6, 0.003, 0.4], ['A newspaper', 0.29, 0.013, 0.36], ['Leather work gloves', 0.29, 0.036, 0.24]]) {
    const s = size(n); [x, y, z].forEach((v, i) => assert.ok(Math.abs(s[i] - v) < Math.max(0.004, v * 0.08), `${n}: ${s.map(q => q.toFixed(3))}`));
  }
});

// Held in both hands 0.3 m apart, as js/softness.js does it in his hands
const bend = (n, extra = '') => json(`(() => { const m = buildItemModel3D(${JSON.stringify(n)}, { label: false }); m.scale.setScalar(1.6); const first = []; m.traverse(o => { if (o.isMesh) first.push([o, o.geometry, Array.from(o.geometry.attributes.position.array)]); });
  const S = softPrepare(m); if (!S) return null; softBend(S, -0.15, 0.15, 0, 1); let lo = 1e9, long = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  for (const t of S.parts) { const P = t.geo.attributes.position, I = t.geo.index, at = i => I ? I.getX(i) : i, k = I ? I.count : P.count; for (let i = 0; i < k; i++) { a.fromBufferAttribute(P, at(i)).applyMatrix4(t.M); lo = Math.min(lo, a.y); if (i % 3 === 2 || i + 1 >= k) continue;
    b.fromBufferAttribute(P, at(i + 1)).applyMatrix4(t.M); p.fromArray(t.p, at(i) * 3); q.fromArray(t.p, at(i + 1) * 3); const L = p.distanceTo(q); if (L > 0.008 && (Math.abs(p.x - q.x) > L * 0.998 || Math.abs(p.z - q.z) > L * 0.998)) long = Math.max(long, a.distanceTo(b) / L - 1); } }
  const drop = S.box.min.y - lo; softRelease(S); return { drop, long, back: first.every(([o, g, arr]) => o.geometry === g && arr.every((v, i) => v === g.attributes.position.array[i])) }; })()`);

it('cloth and leather bend over his hands without stretching, and are themselves again afterwards', () => {
  const shirt = bend('A cotton shirt'), apron = bend('A leather apron'), gloves = bend('Leather work gloves'), blanket = bend('A wool blanket');
  assert.ok(shirt.drop > 0.12 && shirt.drop < 0.75, JSON.stringify(shirt)); assert.ok(apron.drop > 0.1); assert.ok(gloves.drop > 0.05, 'empty gloves are soft leather, not a board: ' + gloves.drop); assert.ok(shirt.drop > blanket.drop, 'one layer hangs more than a folded stack');
  for (const r of [shirt, apron, blanket, gloves]) if (r) { assert.ok(r.long < 0.12, JSON.stringify(r)); assert.equal(r.back, true); }
});

it('rigid things stay rigid', () => {
  for (const n of ['A hammer', 'An axe', 'A ceramic mug', 'A cardboard box', 'A sheet of steel', 'Cedar boards', 'A rubber duck', 'Winter boots', 'A toolbox']) assert.equal(bend(n), null, n);
});

it('a longer or a softer strip droops more, never past straight down', () => {
  const d = json(`[softDroop(0.05, 0.05), softDroop(0.1, 0.05), softDroop(1, 0.05), softDroop(0.1, 0.085)]`);
  assert.ok(d[0] < d[1] && d[1] < d[2] && d[2] <= Math.PI / 2 && d[3] < d[1]);
  assert.ok(Math.abs(json('softDroop(0.1, 0.05)') - 1.05) < 0.35, 'twice the bending length: tip slope about 8 / 6 rad before it levels off');
});
it('glove and wallet hide has a finer grain than furniture leather, from the same photo', () => {
  assert.deepEqual(json(`['Baseball glove', 'Leather wallet', "Catcher's mitt", 'A leather apron', 'Leather work gloves'].map(n => surfaceOfThing(n.toLowerCase()))`), ['fineleather', 'fineleather', 'fineleather', 'leather', 'leather']);
  assert.equal(run(`surfaceOfPart(Object.assign(new THREE.MeshStandardMaterial(), { name: 'leather_tan' }), 'baseball glove', true)`), 'fineleather');
  assert.ok(run('SURFACES.fineleather.set === SURFACES.leather.set && SURFACES.fineleather.tile < SURFACES.leather.tile / 2.5'));
});

it('what is measured before the first picture has its size all the same: the stone of his house, in metres under a scale of 1.6 (BUG-748)', () => {
  const r = json(`[false, true].map(seen => { const top = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(5, 5, 5), new THREE.MeshStandardMaterial()); top.scale.setScalar(1.6); top.add(m); surfaceDress(m.material, 'masonry');
    if (seen) top.updateMatrixWorld(true); surfaceFitQueue.length = 0; surfaceFitTree(top); for (let i = 0; i < 50 && surfaceFitWaits(); i++) surfaceFitFrame();
    const u = m.geometry.attributes.uv; let lo = 1e9, hi = -1e9; for (let i = 0; i < u.count; i++) { lo = Math.min(lo, u.getX(i)); hi = Math.max(hi, u.getX(i)); } return hi - lo; })`);
  assert.ok(Math.abs(r[0] - 4) < 0.01 && Math.abs(r[1] - 4) < 0.01, r.join());   // (5 m of it, 1.25 m a picture)
});
