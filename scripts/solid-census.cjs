// Counts drawn solid things between shin and chest that his walking rules (worldObstacles, wsObstacles) know nothing about: outdoors, and Workshop floor 1.
//   npm run build:site && NODE_PATH=$(npm root -g) node scripts/solid-census.cjs _site    (main 54cfb98c: 39 things outdoors, 7 on floor 1; instanced things are not counted yet)
const { serve, boot } = require('./perf-lib.cjs');
(async () => { const srv = await serve(process.argv[2]), { browser, page, errors } = await boot(srv, { level: 'balanced', width: 320, height: 180, seed: 7, settle: 3000, nodraw: true });
  const r = await page.evaluate(async () => { try { decideNextAction = async () => {}; } catch (e) {} try { buildWorkshop3D(); } catch (e) {} await new Promise(q => setTimeout(q, 4000));
    scene.updateMatrixWorld(true);
    const skip = new Set(), addG = o => o && o.traverse(c => skip.add(c)); addG(keloGroup); addG(terrainSwapGroup);
    const air = /sky|cloud|water|lake|sea|surf|snow|rain|bird|gull|fog|star|sun|moon|smoke|steam|spark|grass|road|path|ground|terrain|proxy|beam|light/i;
    const vis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    const B = 4, buckets = new Map(); let n = 0;
    scene.traverse(m => { if (!m.isMesh || m.isInstancedMesh || skip.has(m) || air.test(m.name || '') || !vis(m)) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt || mt.transparent && mt.opacity < 0.9 || mt.depthWrite === false) return;
      const bb = new THREE.Box3().setFromObject(m); if (bb.isEmpty() || bb.max.x - bb.min.x > 120) return; n++;
      for (let i = Math.floor(bb.min.x / B); i <= Math.floor(bb.max.x / B); i++) for (let j = Math.floor(bb.min.z / B); j <= Math.floor(bb.max.z / B); j++) { const k = i + ',' + j; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push(m); } });
    const ray = new THREE.Raycaster(), dn = new THREE.Vector3(0, -1, 0), f = new THREE.Vector3(); ray.camera = camera;
    const nm = o => { const p = []; let q = o; while (q && q !== scene && p.length < 3) { if (q.name) p.push(q.name); q = q.parent; } return p.join('<') || 'unnamed'; };
    const scan = (x0, x1, z0, z1, st, floor, blocked) => { const cl = []; let stand = 0; for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) { const g = floor(x, z); if (g === null || blocked(x, z)) continue; stand++; const L = buckets.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (!L) continue;
      ray.set(f.set(x, g + 1.5, z), dn); ray.far = 1.0; const h = ray.intersectObjects(L, false)[0]; if (!h) continue; let c = cl.find(q => q.o === h.object && Math.abs(q.x - x) < 2.5 && Math.abs(q.z - z) < 2.5); if (!c) cl.push(c = { o: h.object, x, z, n: 0, h: 0 }); c.n++; c.h = Math.max(c.h, h.point.y - g); }
      return { stand, points: cl.reduce((a, c) => a + c.n, 0), things: cl.length, list: cl.sort((a, b) => b.n - a.n).slice(0, 22).map(c => [nm(c.o).slice(0, 60), +c.x.toFixed(1), +c.z.toFixed(1), c.n, +c.h.toFixed(2)]) }; };
    const T = { x: 1e6, z: 1e6 }, out = {};
    out.outdoor = scan(-64, 90, -48, 48, 0.4, (x, z) => { const g = groundDrawnAt0(x, z); return g < WATER_LEVEL + 0.05 ? null : g; }, (x, z) => worldObstacles.some(o => obstacleProbe(o, x, z).d < 0));
    function groundDrawnAt0(x, z) { return typeof keloFloorAt === 'function' ? keloFloorAt(x, z) : getAnalyticalGroundHeight(x, z); }
    try { const s = workshopSite(), o = s.obstacles(), w = s.w, d = s.d; const p0 = siteToWorld(s, 0, 0, s.floorY); out.site = { w, d, circles: o.length, at: [p0.x, p0.y, p0.z] };
      out.workshop1 = scan(p0.x - w / 2 + 0.4, p0.x + w / 2 - 0.4, p0.z - d / 2 + 0.4, p0.z + d / 2 - 0.4, 0.2, () => p0.y, (x, z) => o.some(c => Math.hypot(x - p0.x - c.x, z - p0.z - c.z) < c.r)); } catch (e) { out.workshop1 = String(e); }
    out.meshes = n; return out; });
  console.log(JSON.stringify(r, null, 0).replace(/\],\[/g, '],\n[')); console.log('errors', errors.length); await browser.close(); process.exit(0); })().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
