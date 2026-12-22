// The same painting on two builds, pixel for pixel, and the longest time each held the game up between two breaths.
//   node scripts/paint-same.cjs <siteA> <siteB> [quality 0..1]
const path = require('path'); const { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const [A, B, Q = '0.7'] = process.argv.slice(2);
  const one = async site => {
    const srv = await serve(path.resolve(site)), { browser, page, errors } = await boot(srv, { level: 'low', nodraw: true, settle: 12000, width: 320, height: 200 });
    const out = await page.evaluate(async q => {
      const r = {}, longest = [];
      new PerformanceObserver(l => l.getEntries().forEach(e => longest.push([e.startTime, e.duration]))).observe({ entryTypes: ['longtask'] });
      decideNextAction = async () => {};
      // (nothing painted for 5 s first: what the game itself does then is not the painting's)
      const i0 = performance.now(); await new Promise(r => setTimeout(r, 5000));
      r.idle = { hash: '', px: 0, longest: Math.round(Math.max(0, ...longest.filter(e => e[0] >= i0).map(e => e[1]))), tookMs: 5000 };
      for (const medium of Object.keys(PAINT_MEDIA)) for (const subject of ['lake']) {
        const spec = { medium, subject, season: 'Summer', weather: 'clear', time: 'day', q, seed: 'same-' + medium, items: [], friend: { self: true, name: 'Kelo-1' }, deer: false };
        const t0 = performance.now(), c = await renderPaintingInMedium(spec, { progress: async () => { await new Promise(r => setTimeout(r, 30)); } });
        const t1 = performance.now(); await new Promise(r => setTimeout(r, 100));
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0x811c9dc5; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 0x01000193) >>> 0;
        r[medium] = { hash: h.toString(16), px: d.length / 4, longest: Math.round(Math.max(0, ...longest.filter(e => e[0] >= t0 - 1 && e[0] < t1).map(e => e[1]))), tookMs: Math.round(t1 - t0) };
      }
      return r;
    }, Number(Q));
    await browser.close(); srv.close(); return { out, errors };
  };
  const a = await one(A), b = await one(B); let bad = 0;
  for (const m in a.out) { const same = a.out[m].hash === b.out[m].hash; if (!same) bad++; console.log(m, same ? 'same' : 'DIFFERENT', 'pixels', a.out[m].px, 'longest task', a.out[m].longest, '->', b.out[m].longest, 'ms, took', a.out[m].tookMs, '->', b.out[m].tookMs); }
  console.log('page errors', a.errors.length, b.errors.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
