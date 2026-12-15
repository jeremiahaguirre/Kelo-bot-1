'use strict';
// No trench along the edges of the ground pieces (AAA criterion 10, seams and edges). The valley's outer
// ground tiles sink well below the island and the north patch where those cover them, but on the far levels
// (vertices 12 and 24 units apart) a vertex sunk 8 units just inside the edge dragged the visible ground
// beside it down too: measured live, a trench up to 6.25 units deep along the north patch's east edge
// (124, -60.5) and 0.93 at the island's edge, with a road floating over it. Measured here on every level
// of the tiles there: how far the drawn outer ground just outside the cover dips below the same level drawn
// with nothing sunk.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

describe('Outer ground tiles at the edges of the island and the north patch', () => {
  it('every level stays within 0.4 units of the ground just outside the covered area', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
            const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      const NP = NORTH_PATCH, worst = [0, 0, 0], where = [null, null, null];
      // lines just outside the north patch's east and south edges and the island's east edge
      const pts = [];
      for (let z = NP.minZ + 2; z < NP.maxZ - 2; z += 1.7) for (const dx of [0.3, 1, 2.5, 5]) pts.push([NP.maxX + dx, z]);
      for (let x = NP.minX + 2; x < NP.maxX - 2; x += 1.7) for (const dz of [0.3, 1, 2.5, 5]) pts.push([x, NP.minZ - dz]);
      for (let z = -ISLAND_HALF_Z + 2; z < ISLAND_HALF_Z - 2; z += 1.7) for (const dx of [0.3, 1, 2.5]) if (!inRectXZ(NORTH_PATCH, ISLAND_MAX_X + dx, z, -1)) pts.push([ISLAND_MAX_X + dx, z]);
      // the tiles these points fall in, laid out as buildOuterLands3D lays them, every level built with its height rule
      const V = SITE.valley, used = new Map();
      for (const [x, z] of pts) {
        const x0 = V.minX + Math.floor((x - V.minX) / SITE_TILE) * SITE_TILE, z0 = V.minZ + Math.floor((z - V.minZ) / SITE_TILE) * SITE_TILE;
        const key = x0 + ',' + z0;
        if (used.has(key)) continue;
        const t = { x0, x1: Math.min(V.maxX, x0 + SITE_TILE), z0, z1: Math.min(V.maxZ, z0 + SITE_TILE), levels: [] };
        [4, 12, 24].forEach((step, k) => { t.levels[k] = new THREE.Mesh(siteValleyTileGeometry(t.x0, t.x1, t.z0, t.z1, step, outerLandsHeightAt, k > 0), new THREE.MeshBasicMaterial()); });
        // (the same level drawn with nothing sunk: the reference, so only the sinking is measured, not the cells' straight lines)
        t.flat = [4, 12, 24].map((step, k) => new THREE.Mesh(siteValleyTileGeometry(t.x0, t.x1, t.z0, t.z1, step, (x, z) => getAnalyticalGroundHeight(x, z), k > 0), new THREE.MeshBasicMaterial()));
        used.set(key, t);
      }
      for (let k = 0; k < 3; k++) {
        const meshes = [...used.values()].map(t => t.levels[k]);
        meshes.forEach(m => m.updateMatrixWorld(true));
        for (const [x, z] of pts) {
          const tile = [...used.values()].find(t => x >= t.x0 && x <= t.x1 && z >= t.z0 && z <= t.z1);
          if (!tile || !tile.levels[k]) continue;
          ray.set(from.set(x, 300, z), down);
          const hit = ray.intersectObject(tile.levels[k], false)[0];
          if (!hit) continue;
          const ref = ray.intersectObject(tile.flat[k], false)[0];
          if (!ref) continue;
          const dip = ref.point.y - hit.point.y;
          if (dip > worst[k]) { worst[k] = dip; where[k] = [x, z]; }
        }
      }
      return JSON.stringify({ n: pts.length, worst, where });
    })()`));
    assert.ok(r.n > 300, `${r.n} points`);
    r.worst.forEach((w, k) => assert.ok(w <= 0.4 + 1e-3, `level ${k}: the ground dips ${w.toFixed(2)} units at ${r.where[k]}`));
  });

  // From 120+ units the 12- and 24-unit levels show: a cell straddling the island's edge drew a straight line over the
  // curve, poking up to 2.48 units (level 2) and 1.71 (level 1) through the island's ground within 25 units of its edge.
  it('no level pokes above the island ground near its edges', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      const V = SITE.valley, tiles = new Map(), worst = [0, 0, 0], where = [null, null, null];
      let n = 0;
      for (let x = ISLAND_MIN_X + 0.37; x < ISLAND_MAX_X; x += 1.1) for (let z = -ISLAND_HALF_Z + 0.41; z < ISLAND_HALF_Z; z += 1.1) {
        if (!islandContains(x, z) || islandContains(x, z, 26)) continue;
        const x0 = V.minX + Math.floor((x - V.minX) / SITE_TILE) * SITE_TILE, z0 = V.minZ + Math.floor((z - V.minZ) / SITE_TILE) * SITE_TILE, key = x0 + ',' + z0;
        if (!tiles.has(key)) tiles.set(key, [4, 12, 24].map((step, k) => { const m = new THREE.Mesh(siteValleyTileGeometry(x0, Math.min(V.maxX, x0 + SITE_TILE), z0, Math.min(V.maxZ, z0 + SITE_TILE), step, outerLandsHeightAt, k > 0), new THREE.MeshBasicMaterial()); m.updateMatrixWorld(true); return m; }));
        const g = getAnalyticalGroundHeight(x, z);   // (the island's 0.6-unit mesh follows this curve)
        n++;
        tiles.get(key).forEach((m, k) => {
          ray.set(from.set(x, 400, z), down);
          const hit = ray.intersectObject(m, false)[0];
          if (hit && hit.point.y - g > worst[k]) { worst[k] = hit.point.y - g; where[k] = [x.toFixed(1), z.toFixed(1)]; }
        });
      }
      return JSON.stringify({ n, worst, where });
    })()`));
    assert.ok(r.n > 5000, `${r.n} points`);
    r.worst.forEach((w, k) => assert.ok(w <= 0.25, `level ${k}: the outer ground pokes ${w.toFixed(2)} units above the island at ${r.where[k]}`));
  });
});
