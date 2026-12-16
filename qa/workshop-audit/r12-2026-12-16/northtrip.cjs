// Per-frame Kelo moves with frame times on travelTo the north building's south door. Free will paused.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8970, w: 480, h: 270 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 200; i++) { const b = await page.evaluate(() => state.isBusy || state.isBuilding || state.isPracticing || state.isWalking || state.riding || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  const r = await page.evaluate(async () => {
    const g = wnBuilt.north || buildNorthBuilding3D(), site = northBuildingSite();
    const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
    const F = []; let last = null, lt = performance.now();
    keloEveryFrame(() => { const p = keloGroup.position, t = performance.now(); if (last) F.push({ d: Math.hypot(p.x - last.x, p.z - last.z), dt: t - lt, mood: state.moodTitle, riding: state.riding ? (state.vehicles.find(v => v.id === state.riding) || {}).name : null }); last = { x: p.x, z: p.z }; lt = t; });
    const start = { ...state.botPos };
    await travelTo({ x: outside.x, z: outside.z }, 'Heading to the north building');
    const big = F.map((f, i) => ({ ...f, i, v: f.d / (f.dt / 1000) })).sort((a, b) => b.d - a.d).slice(0, 6);
    const fast = F.map((f, i) => ({ ...f, i, v: f.d / (f.dt / 1000) })).sort((a, b) => b.v - a.v).slice(0, 4);
    return { start, end: state.botPos, outside, n: F.length, big, fast, riding: [...new Set(F.map(f => f.riding))] };
  });
  console.log(JSON.stringify(r, null, 0));
  console.log('page errors', errors.length);
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
