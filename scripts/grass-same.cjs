// Is the grass laid from what is remembered of its spots (js/scatter.js scatCellsOf) tuft for tuft the grass laid afresh, and what does each take?
//   node scripts/grass-same.cjs <_site> [town|farm] [level=high] [patches=60]: patches a few steps apart along a walk, each laid both ways in one go
const { serve, boot } = require('./perf-lib.cjs'), path = require('path');
const [SITE = '_site', WHERE = 'farm', LEVEL = 'high', N = '60'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { page, browser, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: 640, height: 400 }); await page.evaluate(() => { const C = ensureCalendar(); C.startDayOfYear = (C.startDayOfYear + 180 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; }); await page.waitForTimeout(9000);   // (midsummer: under the snow no tuft grows)
  console.log(WHERE, LEVEL, JSON.stringify(await page.evaluate(async ([where, N]) => {
    const real = updateGrassTufts; exploreCameraUpdate = () => true; controls.update = () => {}; const R = graphics().grassRadius, out = { season: worldNow().season, R, patches: 0, tufts: 0, differ: 0, again: 0, afresh: 0 }, base = where === 'farm' ? [300, -60] : [10, 10];
    const take = () => { const t = performance.now(); grassState.x = 1e9; scatGrassJob.steps = null; const J = scatGrassJob; J.x = 1e9; updateGrassTufts = () => {}; real(); while (J.steps) scatGrassRun(Infinity); const ms = performance.now() - t, k = grassTufts.count, f = scatFlowers.count; return { ms, k, f, a: [grassTufts.instanceMatrix.array.slice(0, k * 16), grassTufts.instanceColor.array.slice(0, k * 3), scatFlowers.instanceMatrix.array.slice(0, f * 16), scatFlowers.instanceColor.array.slice(0, f * 3)] }; };
    for (let i = 0; i < N; i++) { const a = i * 0.11, x = base[0] + Math.sin(a) * 45, z = base[1] + Math.cos(a * 0.7) * 45, y = getAnalyticalGroundHeight(x, z); camera.position.set(x, y + 4, z + 7); controls.target.set(x, y + 1, z);
      const m = take(); scatCellsNow.sign = ''; const keep = scatCells.slice(); scatCells.length = 0; const q = take(); scatCells.length = 0; keep.forEach((c, j) => { scatCells[j] = c; });
      scatCellsNow.sign = scatCellsSign(); keep.forEach(c => { for (let j = 0; j < c.id.length; j++) if (c.id[j]) c.id[j] = scatCellsNow.id; });
      if (i) { out.again += m.ms / (N - 1); out.afresh += q.ms / (N - 1); } out.patches++; out.tufts += q.k + q.f; if (m.k !== q.k || m.f !== q.f || m.a.some((l, j) => l.some((v, n) => v !== q.a[j][n]))) out.differ++; if (i % 10 === 9) await new Promise(r => setTimeout(r, 0)); }
    return out; }, [WHERE, +N])), 'page errors', errors.length);
  await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
