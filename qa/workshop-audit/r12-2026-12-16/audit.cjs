const { open } = require('./lib.cjs'); const path = require('path'); const fs = require('fs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8962 });
  await page.waitForTimeout(12000);
  const info = await page.evaluate(() => {
    decideNextAction = async () => {};
    const S = WORKSHOP_SITE, U = 1.6, r2 = v => Math.round(v * 100) / 100;
    const floorY = WORKSHOP_PAD_Y + WS_F1;
    const kb = new THREE.Box3().setFromObject(keloGroup);
    // footprints of the real models, Workshop-local
    const boxes = [];
    const addKids = (grp, tag) => grp && grp.children.forEach((c, i) => {
      const b = new THREE.Box3().setFromObject(c); if (!isFinite(b.min.x)) return;
      if (b.max.y - floorY < 0.15) return;            // floor mats, stripes
      if (b.min.y - floorY > 1.9) return;             // overhead hood, signs
      boxes.push({ tag: tag + i + ':' + (c.geometry ? c.geometry.type : c.type), x0: r2(b.min.x - S.x), x1: r2(b.max.x - S.x), z0: r2(b.min.z - S.z), z1: r2(b.max.z - S.z), y1: r2(b.max.y - floorY) });
    });
    addKids(weldStudio && weldStudio.group, 'weld');
    addKids(workBenchGroup, 'bench');
    const weldTop = (() => { let m = 0; weldStudio.group.children.forEach(c => { if (c.geometry && c.geometry.type === 'BoxGeometry' && c.geometry.parameters.width === 2.4) m = new THREE.Box3().setFromObject(c).max.y; }); return m - floorY; })();
    const benchTop = new THREE.Box3().setFromObject(workBenchGroup).max.y - floorY;
    const site = workshopSite(); workshopTrip.floor = 1;
    const wi = site.walkIn[site.walkIn.length - 1];
    const stands = { weldStand: weldStandLocal(), benchStationStand: workshopStationStandLocal('bench'), benchWORK_BENCH: { x: WORK_BENCH.x - S.x, z: WORK_BENCH.z - S.z }, townWeldLoc: { x: TOWN_LOCATIONS.weld.x - S.x, z: TOWN_LOCATIONS.weld.z - S.z } };
    const inBox = (p, b, pad) => p.x > b.x0 - pad && p.x < b.x1 + pad && p.z > b.z0 - pad && p.z < b.z1 + pad;
    const res = {};
    for (const [k, p] of Object.entries(stands)) {
      const route = routeInsideOrNull(site, { x: wi.x, z: wi.z }, p);
      const path = route ? [{ x: wi.x, z: wi.z }, ...route] : null;
      const hits = new Set(); let samples = 0;
      if (path) for (let s = 0; s < path.length - 1; s++) { const a = path[s], b = path[s + 1], L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 0.05);
        for (let i = 0; i <= n; i++) { const q = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }; samples++; boxes.forEach(bx => { if (inBox(q, bx, 0.3)) hits.add(bx.tag); }); } }
      res[k] = { stand: { x: r2(p.x), z: r2(p.z) }, standInside: boxes.filter(b => inBox(p, b, 0.3)).map(b => b.tag), route: path && path.map(q => [r2(q.x), r2(q.z)]), hits: [...hits] };
    }
    return { kelo: { h: r2(kb.max.y - kb.min.y), w: r2(kb.max.x - kb.min.x) }, weldTop: r2(weldTop), weldTopM: r2(weldTop / U), benchTop: r2(benchTop), benchTopM: r2(benchTop / U),
      weldGy: weldStudio.gy, floorY, wing: wsWingBounds(), boxes, res, obstacles: wsObstacles(1).filter(c => Math.abs(c.z + 17.6) < 3).map(c => [r2(c.x), r2(c.z), r2(c.r)]) };
  });
  fs.writeFileSync(path.join(__dirname, 'audit.json'), JSON.stringify(info, null, 1));
  console.log(JSON.stringify({ kelo: info.kelo, weldTop: info.weldTop, weldTopM: info.weldTopM, benchTop: info.benchTop, benchTopM: info.benchTopM, res: info.res }, null, 0));
  console.log('page errors', errors.length, errors.slice(0, 2));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
