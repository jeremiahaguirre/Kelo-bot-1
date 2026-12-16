// Fixed-step run: Playwright's clock drives rAF at 16 ms game frames; drawing stubbed so it runs fast.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8972, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 200; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  await page.evaluate(() => {
    renderer.render = () => {};
    window.__s = { in: [], out: [] };
    const f = keloApplyIK; keloApplyIK = function (t, dt) { const y0 = keloGroup.position.y; const r = f.apply(this, arguments);
      if (state.isWalking) { const p = state.botPos, l = window.__lp || p; (indoorTrip.active ? __s.in : __s.out).push([y0 - keloGroup.position.y, dt, keloAnim.speed || 0, Math.hypot(p.x - l.x, p.z - l.z) / Math.max(dt, 1e-4), indoorTrip.speed, keloAnim.mode]); } window.__lp = { x: state.botPos.x, z: state.botPos.z }; return r; };
    const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0);
    { const w = siteToWorld(site, 0, 6, 0); state.botPos.x = w.x; state.botPos.z = w.z; state.targetPos = { x: w.x, z: w.z }; } window.__p0 = { x: state.botPos.x, z: state.botPos.z, area: workshopAreaAt(state.botPos.x, state.botPos.z) };
    window.__done = null;
    goIntoWorkshop({ title: 'probe', stops: [{ floor: 1, stand: workshopStationStandLocal('bench'), act: async () => true }] }).then(v => { __done = v; }, e => { __done = 'ERR ' + e.message; });
  });
  for (let i = 0; i < 900; i++) { await page.clock.runFor(100); if (i % 10 === 0 && await page.evaluate(() => __done !== null)) break; }
  const r = await page.evaluate(() => { const sum = a => { const d = a.map(x => x[0]); return { n: a.length, avg: d.length ? +(d.reduce((p, c) => p + c, 0) / d.length).toFixed(4) : 0, max: d.length ? +Math.max(...d).toFixed(3) : 0, dt: a.length ? +a[Math.floor(a.length / 2)][1].toFixed(4) : 0, speed: a.length ? +Math.max(...a.map(x => x[2])).toFixed(2) : 0 }; };
    return { sampleIn: __s.in.filter((x, i) => i % 150 === 0).map(x => x.map(v => typeof v === 'number' ? +v.toFixed(3) : v)), p0: __p0, p1: { x: state.botPos.x, z: state.botPos.z }, done: __done, inside: sum(__s.in), outside: sum(__s.out) }; });
  console.log(JSON.stringify(r)); console.log('page errors', errors.length); await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
