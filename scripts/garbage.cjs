// Who makes the garbage: bytes asked for by each of the game's functions over a stretch of ordinary play (V8's own sampling, what was thrown away since counted too).
//   node scripts/garbage.cjs <_site> [seconds=40] [where=town|farm|la] [level=high] [top=25] [old]
// old: only what outlived the small collections and was thrown away by a big one (that is what brings the next big one, 35 to 73 ms in one frame; the small ones are 1 to 6 ms)
// The draws are left out. own: asked for in the function itself, three.js's and the browser's own functions counted to the game's function that called them (with: which).
const { serve, boot } = require('./perf-lib.cjs'), path = require('path');
const [SITE = '_site', SEC = '40', WHERE = 'town', LEVEL = 'high', TOP = '25', OLD = ''] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { page, browser, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: 640, height: 400 });
  // (his own ideas left out, the same walk every time)
  await page.evaluate(w => { decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; state.isBusy = false; const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    const way = w === 'farm' ? [[300, -24], [330, -30], [310, -50]] : [[20, 20], [30, -5], [5, -8], [-25, 5], [11, 12]]; put(...way[0]); state.cameraMode = 'follow'; state.followCam = true; let i = 1; setInterval(() => { const [x, z] = way[i++ % way.length]; state.targetPos = { x, z }; }, 6000); }, WHERE);
  await page.waitForTimeout(8000); const c = await page.context().newCDPSession(page); await c.send('HeapProfiler.enable');
  const f0 = await page.evaluate(() => renderer.info.render.frame && (window.__n = 0, (function f() { __n++; requestAnimationFrame(f); })(), 0));
  await c.send('HeapProfiler.startSampling', { samplingInterval: 16384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: OLD !== 'old' }); await page.waitForTimeout(+SEC * 1000);
  if (OLD === 'old') await c.send('HeapProfiler.collectGarbage').catch(() => {});
  const { profile } = await c.send('HeapProfiler.stopSampling'), n = await page.evaluate(() => __n), own = {}, withs = {}, chain = {}; let all = 0;
  const walk = (q, up) => { const f = q.callFrame, game = /kelo/.test(f.url) && !/three|vendor/.test(f.url), name = f.functionName || '(anonymous ' + f.lineNumber + ':' + f.columnNumber + ')', at = game ? [...up, name] : up, k = at[at.length - 1] || '(browser)'; const b = q.selfSize; if (b) { all += b; own[k] = (own[k] || 0) + b; const w = withs[k] = withs[k] || {}; w[game ? 'itself' : name] = (w[game ? 'itself' : name] || 0) + b; const h = chain[k] = chain[k] || {}, t = at.slice(-4, -1).reverse().join(' < '); h[t] = (h[t] || 0) + b; } q.children.forEach(x => walk(x, at)); };
  walk(profile.head, []); const kb = b => (b / 1024 / n).toFixed(1), best = (o, m) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, m);
  console.log(`${WHERE} ${LEVEL}: ${n} frames, ${kb(all)} kB a frame, page errors ${errors.length}`); best(own, +TOP).forEach(([k, v]) => console.log(`${kb(v).padStart(7)} kB ${k} | ${best(withs[k], 3).map(q => q[0] + ' ' + kb(q[1])).join(', ')} | ${best(chain[k], 1)[0][0]}`));
  await browser.close(); srv.close();
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
