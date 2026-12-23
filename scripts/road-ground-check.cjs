// Is ground drawn above a road anywhere? Every road and path surface of the built game against every ground surface that can be
// drawn there: the island's mesh, the valley's tiles at all three distances (near, middle, far), the north yard's patch, the far
// lands, the farm's ground. Read from the drawn triangles themselves, on a fine grid, edges and shoulders too.
//   npm run build:site && NODE_PATH=$(npm root -g) node scripts/road-ground-check.cjs _site [fast,balanced,high] [step 0.25]
const { serve, boot } = require('./perf-lib.cjs');
const inPage = async ({ step, la }) => {
  try { decideNextAction = async () => {}; } catch (e) {}
  if (la) { await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); await new Promise(r => setTimeout(r, 4000)); const s = refreshRoadSurfaces3D(); if (s) while (!s.next().done); }
  scene.updateMatrixWorld(true);
  const CELL = 2;
  const index = meshes => { const cells = new Map(), T = []; for (const m of meshes) { const g = m.geometry, p = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : p.count, e = m.matrixWorld.elements;
      const W = i => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
      for (let i = 0; i < n; i += 3) { const a = W(ix ? ix[i] : i), b = W(ix ? ix[i + 1] : i + 1), c = W(ix ? ix[i + 2] : i + 2); if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 1e-6) continue;
        const x0 = Math.min(a[0], b[0], c[0]), x1 = Math.max(a[0], b[0], c[0]), z0 = Math.min(a[2], b[2], c[2]), z1 = Math.max(a[2], b[2], c[2]); if (x1 < -400 || x0 > 460 || z1 < -260 || z0 > 60) continue; const t = T.length; T.push([...a, ...b, ...c]);
        for (let q = Math.floor(Math.max(x0, -400) / CELL); q <= Math.floor(Math.min(x1, 460) / CELL); q++) for (let r = Math.floor(Math.max(z0, -260) / CELL); r <= Math.floor(Math.min(z1, 60) / CELL); r++) { const k = q * 100003 + r; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(t); } } }
    return (x, z) => { const l = cells.get(Math.floor(x / CELL) * 100003 + Math.floor(z / CELL)); if (!l) return null; let top = null; for (const t of l) { const v = T[t], d = (v[5] - v[8]) * (v[0] - v[6]) + (v[6] - v[3]) * (v[2] - v[8]), u = ((v[5] - v[8]) * (x - v[6]) + (v[6] - v[3]) * (z - v[8])) / d, w = ((v[8] - v[2]) * (x - v[6]) + (v[0] - v[6]) * (z - v[8])) / d, s = 1 - u - w; if (u < -1e-6 || w < -1e-6 || s < -1e-6) continue; const y = u * v[1] + w * v[4] + s * v[7]; if (top === null || y > top) top = y; } return top; }; };
  // every tile a road goes over, at every distance
  const R = KELO_ROADS.filter(r => !r.elevated && keloRoadActive(r)), boxes = R.map(r => { const xs = r.pts.map(p => p[0]), zs = r.pts.map(p => p[1]), h = r.w / 2 + 1.2; return { r, x0: Math.min(...xs) - h, x1: Math.max(...xs) + h, z0: Math.min(...zs) - h, z1: Math.max(...zs) + h }; });
  for (const t of siteValleyTiles) if (boxes.some(b => b.x0 < t.x1 && b.x1 > t.x0 && b.z0 < t.z1 && b.z1 > t.z0)) for (let k = 0; k < 3; k++) if (!t.levels[k]) siteValleyBuildLevel(t, k);
  const named = n => { const out = []; scene.traverse(o => { if (o.name === n && o.isMesh) out.push(o); }); return out; };
  const G = { island: index([terrainGroundMesh]), near: index(siteValleyTiles.map(t => t.levels[0]).filter(Boolean)), middle: index(siteValleyTiles.map(t => t.levels[1]).filter(Boolean)), far: index(siteValleyTiles.map(t => t.levels[2]).filter(Boolean)), north: index([northPatchMesh]), farLands: index([farLandsMesh]) };
  const farm = typeof farmGroundMesh !== 'undefined' && farmGroundMesh; if (farm) G.farm = index([farm]);
  const road = index([roadSurfaceMesh]), out = {}, seen = new Set(), places = [];
  let points = 0; const holes = [];
  for (const b of boxes) for (let x = Math.ceil(b.x0 / step) * step + 0.013; x < b.x1; x += step) for (let z = Math.ceil(b.z0 / step) * step + 0.017; z < b.z1; z += step) {
    const reach = b.r.w / 2 + 1.1; if (!roadWithin(b.r, x, z, reach)) continue; const k = Math.round(x / step) * 100003 + Math.round(z / step); if (seen.has(k)) continue; seen.add(k);
    const y = road(x, z); if (y === null) { // (inside a road's width but not covered: a hole; the half circle past a road's end is not road)
      const past = [[0, 1], [b.r.pts.length - 1, b.r.pts.length - 2]].some(([e, i]) => { const E = b.r.pts[e], I = b.r.pts[i]; return Math.hypot(x - E[0], z - E[1]) < b.r.w / 2 + 0.1 && (x - E[0]) * (E[0] - I[0]) + (z - E[1]) * (E[1] - I[1]) > -0.1; });
      if (!past && roadCovers(b.r, x, z, 0.06)) { const c = holes.find(p => Math.hypot(p[0] - x, p[1] - z) < 6); if (c) c[2]++; else holes.push([+x.toFixed(1), +z.toFixed(1), 1, b.r.id]); } continue; } points++;
    for (const n in G) { const g = G[n](x, z); if (g === null) continue; const d = g - y, o = out[n] || (out[n] = { over: 0, above: 0, close: 0, worstCm: -99, at: null, roads: {} }); o.over++; if (d > 0.0005) { o.above++; o.roads[b.r.id] = (o.roads[b.r.id] || 0) + 1; if (n === 'island' || n === 'near' || n === 'north') { const c = places.find(p => p.n === n && Math.hypot(p.x - x, p.z - z) < 5); if (c) { c.c++; c.cm = Math.max(c.cm, d / 1.6 * 100); } else places.push({ n, x, z, c: 1, cm: d / 1.6 * 100 }); } } if (d > -0.008) o.close++; if (d / 1.6 * 100 > o.worstCm) { o.worstCm = d / 1.6 * 100; o.at = [+x.toFixed(1), +z.toFixed(1), b.r.id]; } }
  }
  for (const n in out) out[n].worstCm = +out[n].worstCm.toFixed(1);
  return { level: graphicsLevel, la: Boolean(la), points, holes: holes.sort((a, b) => b[2] - a[2]), ground: out, places: places.sort((a, b) => b.c - a.c).slice(0, 14).map(p => [p.n, +p.x.toFixed(1), +p.z.toFixed(1), p.c, +p.cm.toFixed(1)]), count: places.length };
};
module.exports = { inPage };
if (require.main === module) (async () => {
  const srv = await serve(require('path').resolve(process.argv[2] || '_site')); let bad = 0;
  for (const level of (process.argv[3] || 'balanced').split(',')) for (const la of process.env.LA ? [false, true] : [false]) {
    const { browser, page, errors } = await boot(srv, { level, width: 320, height: 180, seed: 7, settle: 1500, nodraw: true });
    const r = await page.evaluate(inPage, { step: +(process.argv[4] || 0.25), la }); console.log(JSON.stringify(r).replace(/"(island|near|middle|far|north|farLands|farm)":/g, '\n $1: ')); console.log('page errors', errors.length, errors[0] || '');
    for (const n in r.ground) bad += r.ground[n].above; bad += r.holes.reduce((n, q) => n + q[2], 0); await browser.close();
  }
  console.log('ground above a road at', bad, 'points'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('ERR', String(e).slice(0, 900)); process.exit(2); });
