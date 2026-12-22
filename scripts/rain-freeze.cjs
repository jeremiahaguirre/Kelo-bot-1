// When does the picture stand still, and what was new in that frame? Long frames with the time, the new shaders and the
// new textures, while rain (or snow, or dusk) starts at 8 s. Run it alone: anything else busy moves the ms.
//   node scripts/rain-freeze.cjs <siteDir> [rain|none] [level]
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const [SITE, WHAT = 'rain', LEVEL = 'high'] = process.argv.slice(2), srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 100 });
  const r = await page.evaluate(async what => {
    const out = [], t0 = performance.now(), info = () => [renderer.info.programs.length, renderer.info.memory.textures]; let l = t0, p = info(), n = 0, held = typeof shaderWarmFirst !== 'undefined' && Boolean(shaderWarmFirst.hold);
    if (what === 'rain') setTimeout(() => { rainOverride = true; }, 8000);
    while (performance.now() < t0 + 20000) { await new Promise(r => requestAnimationFrame(r)); const now = performance.now(), q = info(); n++; if (now - l > 100) out.push(`${((now - t0) / 1000).toFixed(1)} s: ${Math.round(now - l)} ms, shaders +${q[0] - p[0]}, textures +${q[1] - p[1]}${held ? ', world not shown yet' : ''}`); l = now; p = q; held = typeof shaderWarmFirst !== 'undefined' && Boolean(shaderWarmFirst.hold); }
    return { frames: n, long: out };
  }, WHAT);
  console.log(WHAT, 'frames', r.frames, 'over 100 ms', r.long.length, '\n' + r.long.join('\n'), '\npage errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
