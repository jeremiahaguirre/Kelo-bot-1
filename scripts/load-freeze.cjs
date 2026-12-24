// Frames over 100 ms in the first seconds after the world is shown (its canvas starts to fade in), over several loads.
//   node scripts/load-freeze.cjs <siteDir> [runs] [high|balanced|fast]      SECONDS=12     (GL draws skipped; one browser at a time)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const [SITE, RUNS = '5', LEVEL = 'high'] = process.argv.slice(2), SECONDS = Number(process.env.SECONDS || 12);
require('./perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`;
  for (let r = 0; r < Number(RUNS); r++) {
    const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); let errors = 0; page.on('pageerror', () => errors++);
    await page.route('**/*', q => (q.request().url().startsWith(base) ? q.continue() : q.fulfill({ status: 404, body: '' })));
    await page.addInitScript(level => {
      localStorage.setItem('kelo-graphics', level); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0');
      const F = window.__f = { frames: [], shown: 0, cost: {} }, now = () => performance.now(), pr = WebGL2RenderingContext.prototype;
      for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = function () {};
      const time = (o, k, as) => { const f = o[k]; if (f) o[k] = function () { const s = now(); try { return f.apply(this, arguments); } finally { F.cost[as] = (F.cost[as] || 0) + now() - s; } }; };
      for (const m of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'generateMipmap']) time(pr, m, 'pictures'); for (const m of ['bufferData', 'bufferSubData']) time(pr, m, 'shapes'); for (const m of ['getProgramParameter', 'linkProgram', 'getProgramInfoLog', 'compileShader']) time(pr, m, 'shaders');
      let last = now(); const tick = () => { const t = now(); const cv = window.renderer0 || (window.renderer0 = (() => { try { return renderer.domElement; } catch (e) { return null; } })());
        if (cv && !F.shown && cv.style.opacity === '1') F.shown = last;
        if (cv && !F.hooked) { F.hooked = true; time(window, 'renderWorld', 'world'); time(window, 'runKeloFrameHooks', 'hooks'); }
        if (t - last > 100) F.frames.push({ at: last, ms: Math.round(t - last), hold: typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold, ...Object.fromEntries(Object.entries(F.cost).filter(e => e[1] > 10).map(([k, v]) => [k, Math.round(v)])) });
        F.cost = {}; last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    }, LEVEL);
    await page.goto(base + '/index.html', { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__f.shown, null, { timeout: 60000, polling: 200 }); await page.waitForTimeout(SECONDS * 1000);
    const F = await page.evaluate(() => ({ ...window.__f, warm: keloShaderWarmup.ms }));
    const say = f => { const { at, ms, ...x } = f; return `${ms} ms at ${((at - F.shown) / 1000).toFixed(1)} s ${JSON.stringify(x)}`; };
    console.log(`run ${r + 1}: shown at ${(F.shown / 1000).toFixed(1)} s, shaders ${F.warm} ms | after: ${F.frames.filter(f => f.at >= F.shown - 1).map(say).join('; ') || 'none'} | last before: ${F.frames.filter(f => f.at < F.shown - 1).slice(-2).map(say).join('; ')} | errors ${errors}`);
    await browser.close();
  }
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
