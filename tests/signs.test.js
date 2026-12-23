'use strict';
// Every sign and section name of the Workshop's buildings hangs on something, with nothing in front of its words (Jeremiah, 2026-12-22:
// "improve all the workshop sign and section words, some of them are floating some sink into their background"; BUG-235). Before, of 144
// signs and words: 30 held by nothing, 25 with something in front of the words, 44 too coarse to read near, 116 as bright at night as by day.
// The real buildings are built (js/signs.js hangs the signs while they are put together) and measured with rays on their faces.
// scripts/sign-census.cjs does the same in the game itself, with the shops' real models, and takes a picture of each.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const U = 1.6;   // units a metre

describe('signs (BUG-235)', () => {
  const { run } = loadReal();
  run(`buildGarageHall3D(); buildNorthHangar3D(); for (const g of [wsGroup, wsHangar, wnBuilt.north, wnBuilt.hall, wnBuilt.hangar]) signsMount(g);`);
  const list = JSON.parse(run(`JSON.stringify((() => {
    const V = (x, y, z) => new THREE.Vector3(x, y, z), ray = new THREE.Raycaster(), out = [], tops = new Map();
    const cut = new Set([...wsDeckMeshes, ...wsDeck3Meshes, ...cutawayRoofMeshes]);
    const solidsOf = top => { if (tops.has(top)) return tops.get(top); const L = []; top.updateMatrixWorld(true); top.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry.attributes.position) return; const m = Array.isArray(o.material) ? o.material[0] : o.material; if (/^(signs|floorPaint)$/.test(m.name) || !cut.has(o) && m.transparent && m.opacity < 0.5) return; m.side = THREE.DoubleSide; L.push([o, new THREE.Box3().setFromObject(o)]); }); tops.set(top, L); return L; };
    const first = (L, p, d, far) => { const b = new THREE.Box3().setFromPoints([p, p.clone().addScaledVector(d, far)]).expandByScalar(0.01); ray.set(p, d); ray.far = far; const h = ray.intersectObjects(L.filter(q => q[1].intersectsBox(b)).map(q => q[0]), false)[0]; return h ? h.distance : null; };
    for (const s of signList) {
      if (!s.root) { out.push({ text: s.text, mounted: s.mounted, loose: Boolean(s.loose), placed: false }); continue; }
      const L = solidsOf(s.root), M = new THREE.Matrix4().multiplyMatrices(s.root.matrixWorld, s.at), at = (x, y, z) => V(x, y, z).applyMatrix4(M), n = V(0, 0, 1).transformDirection(M), up = V(0, 1, 0).transformDirection(M);
      let by = null, covered = 0, close = 9; for (const u of [-0.9, -0.5, 0, 0.5, 0.9]) for (const v of [-0.6, 0, 0.6]) { const p = at(u * s.w / 2, v * s.h / 2, 0); if (first(L, p.clone().addScaledVector(n, 0.301), n.clone().negate(), 0.3005) !== null) { covered++; by = L.length; for (const [o] of L) if (ray.intersectObject(o, false).length) by = [o.name, o.parent && o.parent.name, new THREE.Box3().setFromObject(o)]; } const b = first(L, p.clone().addScaledVector(n, 0.0002), n.clone().negate(), 0.05); if (b !== null) close = Math.min(close, b); }
      const q = { text: s.text, placed: true, mounted: s.mounted, loose: Boolean(s.loose), floor: !s.make, covered, by, close, dots: s.cell.dots * ${U} };
      if (s.make) { const ends = signEndsOf(s.w), arms = signEnds(s.make.arms, ends), rods = signEnds(s.make.rods, ends); q.carried = arms.length || rods.length ? 'steel' : 'wall'; q.off = 0;
        const signsUp = signList.filter(o => o !== s && o.make && o.root === s.root).map(o => { const g = new THREE.Mesh(o.mesh.geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); g.matrixWorld.multiplyMatrices(o.root.matrixWorld, o.at); return [g, new THREE.Box3().copy(g.geometry.boundingBox || (g.geometry.computeBoundingBox(), g.geometry.boundingBox)).applyMatrix4(g.matrixWorld)]; });
        const miss = (d, want) => { q.off = Math.max(q.off, d === null ? 9 : Math.max(0, d - want)); };
        for (const [x, len] of arms) miss(first(L, at(x, 0, -0.0005), n.clone().negate(), 2), s.make.thick + len);
        for (const [x, len] of rods) miss(first([...L, ...signsUp], at(x, s.h / 2, -0.007).addScaledVector(up, 0.002), up, 9), len);
        if (!arms.length && !rods.length) { let best = 9; for (const x of [...ends, 0]) { const d = first(L, at(x, 0, -0.0005), n.clone().negate(), 1); if (d !== null) best = Math.min(best, Math.max(0, d - s.make.thick)); } q.off = best; } }
      out.push(q); }
    return out; })())`));
  const up = list.filter(q => !q.floor), names = l => JSON.stringify(l.slice(0, 40).map(q => [q.text, q.covered, +(q.close || 0).toFixed(4), q.carried, +(q.off || 0).toFixed(3), q.loose, q.by]));
  it('they are all there: the section names, the doors, the machines, the floors', () => {
    assert.ok(list.length > 90, 'signs ' + list.length);
    for (const t of ['WELDING  •  PLASMA CUTTING', 'WORK BENCH', '3D PRINTING', 'ELECTRONICS', 'HIGH BAY  •  TAURUS', 'CNC MACHINING', 'HANGAR & ASSEMBLY', "KELO-1'S WORKSHOP", 'ASSEMBLY BAY']) assert.ok(list.some(q => q.text === t), t);
    assert.deepEqual(list.filter(q => !q.placed), []);
  });
  it('each one is carried: its board, arms or rods end on a wall, a beam, a ceiling or the sign over it (within 1 cm)', () => {
    const bad = up.filter(q => q.loose || !(q.off <= 0.01 * U)); assert.equal(bad.length, 0, names(bad));
  });
  it('nothing stands in front of any words, and they lie at least 2 mm before what is behind them', () => {
    const bad = list.filter(q => q.covered > 0 || q.close < 0.002 * U); assert.equal(bad.length, 0, names(bad));
  });
  it('sharp from near: at least 200 dots a metre; from far and at a slant: mipmaps and anisotropy', () => {
    const bad = list.filter(q => q.dots < 200); assert.equal(bad.length, 0, names(bad));
    assert.ok(run(`signSheets.board.concat(signSheets.paint).every(s => s.tex.generateMipmaps && s.tex.anisotropy >= 4)`));
  });
  it('one picture for all (one material a sheet, at most two sheets), lit by the room and readable at night; paint on floors is see-through between its letters', () => {
    const r = JSON.parse(run(`JSON.stringify({ n: signSheets.board.length, lit: signSheets.board.every(s => s.mat.isMeshStandardMaterial && s.mat.emissiveIntensity > 0.2), paint: signSheets.paint.map(s => s.mat.transparent && s.mat.polygonOffset) })`));
    assert.ok(r.n <= 2, 'sheets ' + r.n); assert.ok(r.lit); assert.deepEqual(r.paint, [true]);
  });
  it('no words lie over the board they stand on: the rim is beside them, never behind them (nothing to flicker at any distance)', () => {
    const r = JSON.parse(run(`(() => { const s = signList.find(q => q.text === '3D PRINTING'), p = s.mesh.geometry.attributes.position, nz = s.mesh.geometry.attributes.normal, ix = s.mesh.geometry.index, F = []; for (let i = 0; i < ix.count; i += 6) { const k = [0, 1, 2, 5].map(j => ix.getX(i + j)); if (nz.getZ(k[0]) < 0.99) continue; const X = k.map(q => p.getX(q)), Y = k.map(q => p.getY(q)), Z = p.getZ(k[0]); if (Math.max(...Y) > s.h / 2 + 0.001) continue; F.push([Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y), Z]); }
      const W = F.find(f => f[4] === 0); return JSON.stringify({ faces: F.length, behind: F.filter(f => f !== W && f[0] < W[1] - 0.05 && f[1] > W[0] + 0.05 && f[2] < -0.01 && f[3] > 0.01).length }); })()`));
    assert.equal(r.faces, 5); assert.equal(r.behind, 0);
  });
  it('signs are made in one place: no other file draws its own words on a plate for a wall or a floor of the Workshop', () => {
    const src = f => fs.readFileSync(path.join(__dirname, '..', 'js', f), 'utf8');
    for (const f of ['workshopbuilding.js', 'workshopnorth.js', 'forklift.js', 'glassstudio.js']) assert.ok(!/mmLabel\([^;]*\)\.rotation\.x/.test(src(f)), f + ': words on a floor are floorWords');
    assert.ok(!/function (makeSignMesh|mmLabel)\(/.test(src('scene.js') + src('machinemodels.js')));
  });
});

describe('a sign added while he plays', () => {
  const src = fs.readFileSync(path.join(__dirname, '../js/signs.js'), 'utf8'), body = src.match(/const signSent = [\s\S]*?\n    }\n/)[0];
  const make = (seen, version = 3) => {
    const THREE = require('three'), sent = [], drawn = [], s = { canvas: {}, tex: { version, whole: 0, set needsUpdate(v) { this.whole++; this.version++; } } };
    const renderer = { properties: { get: () => ({ __version: seen }) }, copyTextureToTexture: (from, to, region, at) => sent.push([from.image.width, from.image.height, at.x, at.y, to === s.tex]) };
    const document = { createElement: () => ({ getContext: () => ({ drawImage: (...a) => drawn.push(a.slice(1)) }) }) };
    return { s, sent, drawn, send: new Function('THREE', 'renderer', 'document', 'performance', 'SIGN', body + '\nreturn signSend;')(THREE, renderer, document, { now: () => 1000 }, { sheet: 2048 }) };
  };
  it('sends only its own piece of the sheet, to its own place (the sheet stands on its head on the card)', () => {
    const w = make(3); w.send(w.s, 100, 40, 260, 72);
    assert.deepEqual(w.sent, [[260, 72, 100, 2048 - 40 - 72, true]]); assert.deepEqual(w.drawn, [[100, 40, 260, 72, 0, 0, 260, 72]]); assert.equal(w.s.tex.whole, 0);
  });
  it('the whole sheet when the card has not got it as it was, and once for many signs together', () => {
    const w = make(2); w.send(w.s, 0, 0, 40, 40); assert.equal(w.sent.length, 0); assert.equal(w.s.tex.whole, 1);
    const m = make(3); for (let i = 0; i < 9; i++) m.send(m.s, i * 50, 40, 40, 40); assert.equal(m.sent.length, 4); assert.ok(m.s.tex.whole >= 1);
  });
});
