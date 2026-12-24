// node scripts/skin-start.cjs <siteDir> [skin] [rounds]: from opening the page to the first picture, wearing a skin with a file, against no file (the drawn body), in turns
const path = require('path'); const { serve } = require('./perf-lib.cjs'); const { chromium } = require('playwright');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), id = process.argv[3] || 'classic', base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), T = { file: [], drawn: [] }, asked = [];
  for (let r = 0; r < (Number(process.argv[4]) || 4); r++) for (const way of r & 1 ? ['drawn', 'file'] : ['file', 'drawn']) {
    const page = await (await browser.newContext({ viewport: { width: 320, height: 240 } })).newPage();
    await page.route('**/*', q => (!q.request().url().startsWith(base) || way === 'drawn' && /kelo\/skins\//.test(q.request().url()) ? q.fulfill({ status: 404, body: '' }) : q.continue()));
    await page.addInitScript(() => { try { localStorage.setItem('kelo-graphics', 'fast'); } catch (e) {} });
    await page.goto(base + '/index.html', { waitUntil: 'commit' });
    const t = await page.evaluate(() => new Promise(ok => { const look = () => { try { if (shaderWarmFirst.t0 && !shaderWarmFirst.hold) return ok({ t: performance.now(), hold: shaderWarmFirst.t0, skin: window.__skinAt, warm: window.__warmAt, file: performance.getEntriesByType('resource').filter(e => /kelo\/skins\//.test(e.name)).map(e => [e.startTime, e.responseEnd]) }); } catch (e) {} try { if (!window.__skinAt && shaderWarmFirst.t0 && !keloSkinWait.id) window.__skinAt = performance.now(); if (!window.__warmAt && shaderWarmFirst.frames < 0) window.__warmAt = performance.now(); } catch (e) {} setTimeout(look, 10); }; look(); }));
    T[way].push(Math.round(t.t)); console.log(way, ['hold', 'skin', 'warm', 't'].map(k => k + ' ' + Math.round(t[k])).join(', '), 'waited', Math.round(t.t - t.hold)); if (way === 'file') asked.push(t.file.map(x => x.map(Math.round).join('-')).join()); await page.context().close();
  }
  const mid = a => a.slice().sort((x, y) => x - y)[a.length >> 1]; console.log(`${id}: first picture with the file ${mid(T.file)} ms (${T.file}), without ${mid(T.drawn)} ms (${T.drawn}); file asked for and there at ${asked}`); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
