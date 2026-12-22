'use strict';
// No dirt through a road, ever (Jeremiah, 2026-12-22: "some of the roads show dirt through it too"; BUG-236). Before: the ground
// was drawn above the roads at 853 points of the island (up to 3 cm), at 775 to 1,432 of the near tiles (up to 7 cm) and at
// 12,942 and 18,106 of the middle and far ones (up to 47 cm). Here the game's own ground and roads are built, every level of
// detail of every graphics level, and read from their drawn faces on a 0.5 grid; then the ground is dug, raised and moved.
// scripts/road-ground-check.cjs does the same on the built site in a browser, on a finer grid, also with the LA expansion.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function world() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `
    scene = new THREE.Scene();
    var grid = (a, W, H) => { const xs = [], zs = []; for (let q = 0; q < W; q++) xs.push(a[q * 3]); for (let r = 0; r < H; r++) zs.push(a[r * W * 3 + 2]);
      const f = (l, v) => { let lo = 0, hi = l.length - 2; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (l[m] <= v) lo = m; else hi = m - 1; } return lo; };
      return (x, z) => { if (x < xs[0] || x > xs[W - 1] || z < zs[0] || z > zs[H - 1]) return null; const q = f(xs, x), r = f(zs, z), u = (x - xs[q]) / (xs[q + 1] - xs[q]), v = (z - zs[r]) / (zs[r + 1] - zs[r]), k = r * W + q, y = i => a[i * 3 + 1];
        return u + v <= 1 ? y(k) + (y(k + 1) - y(k)) * u + (y(k + W) - y(k)) * v : y(k + W + 1) + (y(k + W) - y(k + W + 1)) * (1 - u) + (y(k + 1) - y(k + W + 1)) * (1 - v); }; };
    // the road's drawn top against a ground's drawn top, over every road's whole width: { n, above, worst, at }
    var over = (g, step = 0.5, only = () => true) => { const R = { n: 0, above: 0, worst: -9 }, seen = new Set();
      for (const b of KELO_ROAD_BOXES) { if (b.r.elevated || !keloRoadActive(b.r)) continue;
        for (let x = Math.floor(b.minX - 1) + 0.013; x < b.maxX + 1; x += step) for (let z = Math.floor(b.minZ - 1) + 0.017; z < b.maxZ + 1; z += step) { const k = x.toFixed(2) + ',' + z.toFixed(2); if (!only(x, z) || !roadWithin(b.r, x, z, b.r.w / 2 + 0.8) || seen.has(k)) continue; seen.add(k); const t = roadSurfaceTopAt(x, z), y = g(x, z); if (t === null || y === null) continue; R.n++; if (y > t) R.above++; if (y - t > R.worst) { R.worst = y - t; R.at = [x, z]; } } }
      return R; };
    var island = () => { const w = ISLAND_MAX_X - ISLAND_MIN_X, g = new THREE.PlaneGeometry(w, ISLAND_HALF_Z * 2, Math.round(w / 0.598), 160); g.rotateX(-Math.PI / 2); g.translate((ISLAND_MIN_X + ISLAND_MAX_X) / 2, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, getAnalyticalGroundHeight(p.getX(i), p.getZ(i))); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3), 3)); return g; };`);
  return ctx;
}

describe('the ground stays under every road (BUG-236)', () => {
  const ctx = world(), J = s => JSON.parse(runInCtx(ctx, `JSON.stringify(${s})`));
  it('the test can see the fault: a ground left as it was comes up through the roads', () => {
    const r = J(`(() => { buildRoadSurfaces3D(); const g = island(); return over(grid(g.attributes.position.array, g.parameters.widthSegments + 1, 161)); })()`);
    assert.ok(r.n > 5000 && r.above > 10, JSON.stringify(r));
  });
  it('the island: no point of the ground above a road', () => {
    const r = J(`(() => { const g = island(); terrainGroundMesh = new THREE.Mesh(g); roadsCutGround(g.attributes.position.array, g.parameters.widthSegments + 1, 161); return over(grid(g.attributes.position.array, g.parameters.widthSegments + 1, 161)); })()`);
    assert.ok(r.n > 5000); assert.equal(r.above, 0, JSON.stringify(r));
  });
  for (const step of [3, 4, 6, 12, 24]) it(`the valley's tiles with cells of ${step}: no point of the ground above a road`, () => {
    const r = J(`(() => { const V = SITE.valley, h = (x, z) => getAnalyticalGroundHeight(x, z), all = { n: 0, above: 0, worst: -9 };
      for (let x0 = V.minX; x0 < V.maxX; x0 += SITE_TILE) for (let z0 = V.minZ; z0 < V.maxZ; z0 += SITE_TILE) { const x1 = Math.min(V.maxX, x0 + SITE_TILE), z1 = Math.min(V.maxZ, z0 + SITE_TILE); if (!KELO_ROAD_BOXES.some(b => b.minX < x1 && b.maxX > x0 && b.minZ < z1 && b.maxZ > z0)) continue;
        const g = siteValleyTileGeometry(x0, x1, z0, z1, ${step}, h, ${step > 6}), G = g.userData.siteGrid, r = over(grid(g.attributes.position.array, G.W, G.H), 0.5, (x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1); all.n += r.n; all.above += r.above; if (r.worst > all.worst) { all.worst = r.worst; all.at = r.at; } }
      return all; })()`);
    assert.ok(r.n > 40000, 'points ' + r.n); assert.equal(r.above, 0, JSON.stringify(r));
  });
  it('dug, raised and lowered round and across a road: the road lies on the new ground, the ground under it', () => {
    const r = J(`(() => { const was = digDepressionAt = typeof digDepressionAt === 'function' ? digDepressionAt : () => 0, out = [];
      for (const h of [0.5, -0.4, 0.06, 0]) { digDepressionAt = (x, z) => h * Math.exp(-((x + 5) ** 2 + (z + 7) ** 2) / 9); refreshTerrainAround(-5, -7, 14); if (roadRelay) { clearTimeout(roadRelay.timer); roadRelay = null; for (const _ of roadsRelaySteps()); } const g = terrainGroundMesh.geometry, a = over(grid(g.attributes.position.array, g.parameters.widthSegments + 1, 161), 0.25, (x, z) => Math.hypot(x + 5, z + 7) < 16); let gap = 0; for (let x = -9; x < -1; x += 0.31) for (let z = -8.8; z < -6; z += 0.27) gap = Math.max(gap, Math.abs(roadSurfaceTopAt(x, z) - getAnalyticalGroundHeight(x, z))); out.push({ h, ...a, gap }); }
      digDepressionAt = was; return out; })()`);
    r.forEach(q => { assert.ok(q.n > 1500); assert.equal(q.above, 0, JSON.stringify(q)); assert.ok(q.gap < 0.08, 'the road follows the ground: ' + JSON.stringify(q)); });
  });
  it('something else laid on the ground (his own road, a footpath) keeps the ground under it too', () => {
    const r = J(`(() => { digDepressionAt = (x, z) => z < -20 && z > -26 && x > -22 && x < 2 ? 0.12 * Math.sin(x * 2.1) * Math.cos(z * 1.7) : 0; refreshTerrainAround(-10, -23, 14); const pos = [], idx = []; for (let i = 0; i <= 40; i++) for (const s of [-1, 1]) { const x = -20 + i * 0.5, z = -23 + s * 1.5; pos.push(x, getAnalyticalGroundHeight(x, z) + 0.01, z); if (s > 0 && i) { const b = i * 2; idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); }
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), ray = new THREE.Raycaster(), d = new THREE.Vector3(0, -1, 0), count = () => { let above = 0, n = 0; for (let x = -19.9; x < -0.1; x += 0.17) for (let z = -24.4; z < -21.6; z += 0.19) { ray.set(new THREE.Vector3(x, 50, z), d); const t = ray.intersectObject(m)[0]; if (!t) continue; n++; if (terrainMeshHeightAt(x, z) > t.point.y) above++; } return { n, above }; };
      const before = count(); groundStaysUnder('test', g); const out = { before, after: count(), once: groundStaysUnder('test', g) }; digDepressionAt = () => 0; refreshTerrainAround(-10, -23, 14); return out; })()`);
    assert.ok(r.before.n > 1000 && r.before.above > 0, JSON.stringify(r)); assert.equal(r.after.above, 0, JSON.stringify(r)); assert.equal(r.once, false);
  });
  it('a road is one closed surface: no hole in it, and no step over 2 cm on or off it (but for its kerbs)', () => {
    const r = J(`(() => { let holes = 0, n = 0, step = 0, at = null; for (const b of KELO_ROAD_BOXES) { const r = b.r; if (r.elevated || !keloRoadActive(r)) continue; for (let x = b.minX; x < b.maxX; x += 0.43) for (let z = b.minZ; z < b.maxZ; z += 0.41) if (roadCovers(r, x, z, 0.08)) { const past = [[0, 1], [r.pts.length - 1, r.pts.length - 2]].some(([e, i]) => (x - r.pts[e][0]) * (r.pts[e][0] - r.pts[i][0]) + (z - r.pts[e][1]) * (r.pts[e][1] - r.pts[i][1]) > 0); if (past) continue; n++; if (roadSurfaceTopAt(x, z) === null) holes++; }
        roadSamples(r, 0.7).forEach(p => [-1, 1].forEach(s => { let last = null; for (let o = r.w / 2 - 0.4; o < r.w / 2 + 1.4; o += 0.05) { const x = p.x + p.nx * o * s, z = p.z + p.nz * o * s, t = roadSurfaceTopAt(x, z), y = keloFloorAt(x, z) - getAnalyticalGroundHeight(x, z); if (last !== null && (t === null) !== (last.t === null) && Math.abs(y - last.y) > step) { step = Math.abs(y - last.y); at = [r.id, o, x, z, y, last.y]; } last = { t, y }; } })); }
      return { n, holes, step, at }; })()`);
    assert.ok(r.n > 50000, 'points ' + r.n); assert.equal(r.holes, 0); assert.ok(r.step <= 0.032, `step ${(r.step / 1.6 * 100).toFixed(1)} cm ${JSON.stringify(r.at)}`);
  });
});
