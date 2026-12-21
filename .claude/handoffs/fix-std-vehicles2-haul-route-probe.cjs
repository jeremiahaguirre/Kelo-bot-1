const { boot } = require(process.env.BOOT);
(async () => {
  const B = await boot({ root: process.env.ROOT, port: 8971 });
  const { page, errors } = B;
  await page.evaluate(() => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; railSync(); });
  await page.waitForTimeout(20000);
  const r = await page.evaluate(() => {
    const R = farmHaulWestLA(), P = R.into.map(([x, z]) => ({ x, z })), nConn = FARM_HAUL_WEST_LA.link.length;
    const connStart = P.length - nConn;
    const out = { len: 0, hits: [], minClear: Infinity, maxGrade: 0, deck: null, n: 0 };
    let prev = null, acc = 0;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let d = 0; d < L; d += 1) {
        const x = a.x + (b.x - a.x) * d / L, z = a.z + (b.z - a.z) * d / L, y = farmHaulGroundY(x, z);
        out.n++;
        // (nearest static obstacle edge, minus the rig's half width 1.3 m = 2.1 u)
        let m = Infinity, who = null;
        for (const o of worldObstacles) { if (o.overhead) continue; const q = obstacleProbe(o, x, z); if (q.d < m) { m = q.d; who = o.id || o.name || o.kind || o.tag || '?'; } }
        const conn = i > connStart;
        if (conn) out.minClear = Math.min(out.minClear, m);
        if (m < 2.1) out.hits.push({ x: +x.toFixed(1), z: +z.toFixed(1), d: +m.toFixed(2), who: String(who), conn });
        if (prev) out.maxGrade = Math.max(out.maxGrade, Math.abs(y - prev.y) / 1);
        prev = { y };
      }
      acc += L;
    }
    out.len = +acc.toFixed(1);
    out.hits = out.hits.slice(0, 40);
    out.deck = farmHaulGroundY(116, -94);
    return out;
  });
  console.log(JSON.stringify(r));
  console.log('errors', errors.length, errors.slice(0, 3));
  await B.close();
})().catch(e => { console.error(e); process.exit(1); });
