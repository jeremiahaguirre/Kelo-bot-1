'use strict';
// BUG-819: north of z -48 and west of it the ground is other meshes than the home ground's, and what moved earth there raised what he stood on, not what one saw
// (a heap 0.32 u). Here a heap, a hole and a strip are made on each of them, and the drawn faces are laid beside the counted ground.
const { it } = require('node:test'), assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
runInCtx(ctx, `(() => { const ce = document.createElement.bind(document); document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`);
['js/siteterrain.js', 'js/scene.js', 'js/groundfine.js'].forEach(f => loadScript(ctx, f));
runInCtx(ctx, `scene = new THREE.Scene(); renderAllUI = () => {}; buildRoadSurfaces3D(); buildRoadSurfaces3D = () => {}; buildValleyStreetLights3D = () => {};
  { const w = ISLAND_MAX_X - ISLAND_MIN_X, g = new THREE.PlaneGeometry(w, ISLAND_HALF_Z * 2, Math.round(w / 0.598), 160); g.rotateX(-Math.PI / 2); g.translate((ISLAND_MIN_X + ISLAND_MAX_X) / 2, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, getAnalyticalGroundHeight(p.getX(i), p.getZ(i))); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); terrainGroundMesh = new THREE.Mesh(g); }
  buildNorthPatch3D(new THREE.MeshBasicMaterial());
  { const t = { x0: -120, x1: 0, z0: -180, z1: -60, steps: [3, 12, 24], levels: [], shown: 0 }; [3, 12].forEach((s, k) => { t.levels[k] = new THREE.Mesh(siteValleyTileGeometry(t.x0, t.x1, t.z0, t.z1, s, siteTileGround, k > 0)); }); siteValleyTiles = [t]; }
  var moved = null; gradeRaiseAt = (x, z) => { if (!moved) return 0; const d = Math.hypot(x - moved.x, z - moved.z); return d >= 2.2 ? 0 : moved.h * (d < 1.1 ? 1 : 2 - d / 1.1); };
  var ray = new THREE.Raycaster(), drawn = (x, z) => { ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObjects([northPatchMesh, siteValleyTiles[0].levels[0]], false)[0]; return h ? h.point.y : null; };
  // the most the drawn ground is off the counted one round the place, and the most it changed past it
  var off = (at, r = 2.6) => { let w = 0; for (let i = -r; i <= r; i += 0.2) for (let j = -r; j <= r; j += 0.2) w = Math.max(w, Math.abs(drawn(at.x + i + 0.013, at.z + j + 0.017) - getAnalyticalGroundHeight(at.x + i + 0.013, at.z + j + 0.017))); return w; };
  var ring = at => { const o = []; for (let a = 0; a < 40; a++) for (const r of [6, 9, 14]) o.push(drawn(at.x + Math.cos(a) * r, at.z + Math.sin(a) * r)); return o; };`);
const J = s => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${s} })())`));
for (const [name, at] of [['the north patch', { x: 40, z: -75 }], ['a tile of the valley', { x: -50, z: -100 }]]) for (const h of [0.32, -0.5]) it(`${name}: ${h > 0 ? 'a heap' : 'a hole'} is drawn where it is counted`, () => {
  const r = J(`const at = ${JSON.stringify(at)}; const flat = off(at), was = ring(at); moved = { ...at, h: ${h} }; const before = off(at); refreshTerrainAround(at.x, at.z, 4); const after = off(at), now = ring(at);
    moved = null; refreshTerrainAround(at.x, at.z, 4); const again = off(at); return { flat, before, after, again, ring: Math.max(...now.map((y, i) => Math.abs(y - was[i]))), nan: [...northPatchMesh.geometry.attributes.normal.array, ...siteValleyTiles[0].levels[0].geometry.attributes.normal.array].some(v => !Number.isFinite(v)) };`);
  assert.ok(r.before > Math.abs(h) * 0.7, 'the fault is seen: ' + r.before); assert.ok(r.after < (h > 0 ? 0.07 : 0.1), 'drawn and counted apart by ' + r.after); assert.ok(r.again < 0.07, 'and gone again: ' + r.again);
  assert.ok(r.ring < 0.015, 'the ground round it stays as it was: ' + r.ring); assert.equal(r.nan, false);
});
it('the height read from a tile is its drawn face, with the closer lines too', () => {
  const w = J(`let w = 0; for (let i = 0; i < 400; i++) { const x = -60 + (i % 20) + 0.31, z = -110 + Math.floor(i / 20) + 0.27; ray.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0)); w = Math.max(w, Math.abs(siteTileHeightAt(x, z) - ray.intersectObject(siteValleyTiles[0].levels[0])[0].point.y)); } return w;`);
  assert.ok(w < 1e-3, 'off by ' + w);
});
it('a heap in a save: the patch is made with it', () => {
  const w = J(`const at = { x: 40, z: -75 }; moved = { ...at, h: 0.32 }; state.worldEdits = [{ type: 'earth', x: 42, z: -78, d: [0, 32] }]; buildNorthPatch3D(new THREE.MeshBasicMaterial()); const w = off(at); moved = null; state.worldEdits = []; return w;`);
  assert.ok(w < 0.07, 'off by ' + w);
});
