// start.cjs <rounds> <level> <siteA> <siteB>...: from opening the page to playable, real clock, a fresh browser each time, in turns; median s
// playable: the loading screen gone, he is there, 5 pictures drawn; full: every real model in
const S=__dirname; const { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), path = require('path');
const [N, LEVEL, ...T] = process.argv.slice(2);
(async () => { const R = T.map(() => []);
  for (let r = 0; r < +N; r++) for (let j = 0; j < T.length; j++) { const i = r % 2 ? T.length - 1 - j : j;
    const srv = await serve(path.resolve(T[i])), base = 'http://127.0.0.1:' + srv.address().port, b = await chromium.launch(), page = await (await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(); let err = 0; page.on('pageerror', () => err++);
    await page.route('**/*', q => (q.request().url().startsWith(base) ? q.continue() : q.fulfill({ status: 404, body: '' })));
    await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {} const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = function () {}; }, LEVEL);
    const t0 = Date.now(); await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'commit' });
    const play = await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof keloGroup !== 'undefined' && keloGroup, null, { timeout: 180000, polling: 50 }).then(() => Date.now() - t0);
    const full = await page.waitForFunction(() => typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 180000, polling: 100 }).then(() => Date.now() - t0);
    R[i].push([play, full, err]); await b.close(); srv.close(); }
  T.forEach((t, i) => { for (const k of [0, 1]) { const v = R[i].map(q => q[k] / 1000).sort((a, b) => a - b); console.log(LEVEL, path.basename(t), k ? 'all models' : 'playable  ', 'median', v[v.length >> 1].toFixed(2), 's', v.map(q => q.toFixed(1)).join(' '), 'errors', R[i].reduce((a, q) => a + q[2], 0)); } });
})();
