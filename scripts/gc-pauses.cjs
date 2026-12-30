// Which garbage collections stop the game, and which numbers are sent to the graphics card most often: Chrome's own trace over a stretch of the same walk as garbage.cjs.
//   node scripts/gc-pauses.cjs <_site> [seconds=40] [where=town|farm] [level=high] [over=8: ms, each longer pause is printed]
const { serve, boot } = require('./perf-lib.cjs'), path = require('path');
const [SITE = '_site', SEC = '40', WHERE = 'town', LEVEL = 'high', OVER = '8'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE));
  const { page, browser, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, width: 640, height: 400 });
  await page.evaluate(w => { decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; state.isBusy = false; const put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    const way = w === 'farm' ? [[300, -24], [330, -30], [310, -50]] : [[20, 20], [30, -5], [5, -8], [-25, 5], [11, 12]]; put(...way[0]); state.cameraMode = 'follow'; state.followCam = true; let i = 1; setInterval(() => { const [x, z] = way[i++ % way.length]; state.targetPos = { x, z }; }, 6000); }, WHERE);
  await page.waitForTimeout(6000);
  await page.evaluate(() => { const gl = renderer.getContext(), C = window.__U = { n: 0, by: {} }, names = new WeakMap(), P = renderer.info.programs; for (const p of P) { const m = p.getUniforms().map; const put = (u, n) => { if (u.addr) names.set(u.addr, n); if (u.map) for (const k in u.map) put(u.map[k], n + '.' + (/^\d+$/.test(k) ? 'N' : k)); }; for (const k in m) put(m[k], k); }
    for (const f of ['uniform1f', 'uniform1i', 'uniform2f', 'uniform3f', 'uniform4f', 'uniformMatrix3fv', 'uniformMatrix4fv']) { const was = gl[f]; gl[f] = function (a, ...r) { const k = f + ' ' + (names.get(a) || '?'); C.by[k] = (C.by[k] || 0) + 1; return was.call(gl, a, ...r); }; } (function q() { C.n++; requestAnimationFrame(q); })(); });
  await page.waitForTimeout(6000); const U = await page.evaluate(() => ({ n: __U.n, by: Object.entries(__U.by).sort((a, b) => b[1] - a[1]).slice(0, 16), lamps: (() => { let a = 0, dark = 0; scene.traverseVisible(o => { if (o.isPointLight || o.isSpotLight) { a++; if (!o.intensity) dark++; } }); return [a, dark]; })(), programs: renderer.info.programs.length }));
  console.log(`${U.programs} programs, lamps in the scene [all, dark] ${U.lamps}; sent a frame:`); U.by.forEach(([k, v]) => console.log((v / U.n).toFixed(0).padStart(6), k));
  // (the trace: every collection on the page's own thread, with what V8 says of it)
  const cdp = await browser.newBrowserCDPSession(), ev = []; cdp.on('Tracing.dataCollected', d => { for (const e of d.value) if (/^(V8\.GC|MinorGC|MajorGC|BlinkGC|V8\.GCScavenger)/.test(e.name) || e.name === 'thread_name') ev.push(e); });
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc', '__metadata'] } }); const f0 = await page.evaluate(() => __U.n);
  await page.waitForTimeout(+SEC * 1000); const f1 = await page.evaluate(() => __U.n), done = new Promise(r => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done;
  const main = new Set(ev.filter(e => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map(e => e.pid + ':' + e.tid)), M = ev.filter(e => e.dur && main.has(e.pid + ':' + e.tid)), by = {};
  M.forEach(e => { const c = by[e.name] = by[e.name] || { n: 0, sum: 0, max: 0 }; c.n++; c.sum += e.dur / 1000; c.max = Math.max(c.max, e.dur / 1000); });
  console.log(`${f1 - f0} frames in ${SEC} s; collections on the page's thread (one inside the other):`); Object.entries(by).sort((a, b) => b[1].sum - a[1].sum).slice(0, 26).forEach(([k, c]) => console.log(`${c.sum.toFixed(0).padStart(6)} ms ${String(c.n).padStart(5)} x, longest ${c.max.toFixed(1)} ${k}`));
  const t0 = Math.min(...M.map(e => e.ts)); M.filter(e => /^(MinorGC|MajorGC)$/.test(e.name) && e.dur / 1000 > +OVER).slice(0, 25).forEach(e => console.log(`  at ${((e.ts - t0) / 1e6).toFixed(1)} s ${e.name} ${(e.dur / 1000).toFixed(1)} ms ${JSON.stringify(e.args).slice(0, 160)}`));
  await browser.close(); srv.close(); if (errors.length) console.log('page errors', errors.length);
})().catch(e => { console.error(String(e.stack || e).slice(0, 900)); process.exit(1); });
