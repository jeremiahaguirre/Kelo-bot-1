const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8977, w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  const res = [];
  for (let run = 0; run < 2; run++) {
    await page.evaluate(() => {
      renderer.render = () => {};
      window.__S = []; window.__done = null;
      window.__p0 = { x: +state.botPos.x.toFixed(1), z: +state.botPos.z.toFixed(1) };
      window.__iv = setInterval(() => { const p = state.botPos; __S.push([+p.x.toFixed(1), +p.z.toFixed(1), state.moodTitle || '', String(state.currentAction || ''), state.riding ? 'ride' : '', state.targetPos ? [+state.targetPos.x.toFixed(1), +state.targetPos.z.toFixed(1)].join(',') : '']); }, 100);
      goIntoWorkshop({ title: 'probe visit', stops: [{ floor: 1, stand: workshopStationStandLocal('bench'), act: async () => true }] }).then(v => { __done = JSON.stringify(v); }, e => { __done = 'ERR ' + e.message; });
    });
    for (let i = 0; i < 3000; i++) { await page.clock.runFor(100); if (i % 20 === 0 && await page.evaluate(() => __done !== null)) break; }
    res.push(await page.evaluate(() => {
      clearInterval(__iv);
      const far = __S.filter(s => s[0] > 100 || s[1] < -60);
      const titles = []; __S.forEach(s => { const k = s[2] + ' | ' + s[3] + ' ' + s[4]; if (!titles.length || titles[titles.length - 1].k !== k) titles.push({ k, at: [s[0], s[1]], tgt: s[5] }); });
      return { p0: __p0, done: __done, n: __S.length, maxX: Math.max(...__S.map(s => s[0])), minZ: Math.min(...__S.map(s => s[1])), far: far.length, farFirst: far[0] || null, titles: titles.slice(0, 25), end: [state.botPos.x.toFixed(1), state.botPos.z.toFixed(1)] };
    }));
    // walk him back out to town for run 2
    await page.evaluate(() => { const t = typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.home ? MAP_LAYOUT.home : null; window.__t = t; });
  }
  console.log(JSON.stringify(res, null, 1)); console.log('page errors', errors.length, errors.slice(0, 2)); await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
