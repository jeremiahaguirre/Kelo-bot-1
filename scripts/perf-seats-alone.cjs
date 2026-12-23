// Workshop floor 2 from its four seats, two builds, each in a browser of its own, both open: one stands still while the other runs, swapped
// every BLOCK frames, so a slow spell of the machine hits both alike. JS ms a frame (GL calls counted, not drawn), the middle of the frames
// (10 to 75 %) of each block; the change is the median of the swaps' own changes. About a minute a seat, nothing else running.
//   node scripts/perf-seats-alone.cjs <siteA> <siteB> [high|fast]   env: SWAPS (24), BLOCK (30 frames), SEATS=4 or 1,2,3,4,
//   SETTLE (24000 ms: the parts are joined in steps over some 20 s at a seat, 1000 draws to 280)
const path = require('path'), { chromium } = require('playwright'), { serve, levelOf } = require('./perf-lib.cjs');
const LEVEL = process.argv[4] || 'high', BLOCK = +(process.env.BLOCK || 30), SETTLE = +(process.env.SETTLE || 24000), SWAPS = +(process.env.SWAPS || 24);
const S = [[0, 8, Math.PI], [0, -8, 0], [0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]], SEATS = (process.env.SEATS || '1,2,3,4').split(',').map(n => n - 1);
const mid = v => { v = [...v].sort((a, b) => a - b); v = v.slice(v.length * 0.1 | 0, v.length * 0.75 | 0); return v.reduce((a, b) => a + b, 0) / v.length; }, med = v => [...v].sort((a, b) => a - b)[v.length >> 1];
async function open(site) {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, br = await chromium.launch(), page = await (await br.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(l => {
    try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.__hold = false; const raf = window.requestAnimationFrame.bind(window), si = window.setInterval.bind(window); let q = [];
    window.requestAnimationFrame = f => window.__hold ? (q.push(f), 0) : raf(f); window.__go = () => { window.__hold = false; const w = q; q = []; w.forEach(f => raf(f)); };
    window.setInterval = (f, ms, ...a) => si(() => { if (!window.__hold) f(...a); }, ms);
    window.__n = 0; const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => { window.__n++; };
  }, levelOf(LEVEL));
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 90000, polling: 250 });
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    window.__rows = null; const an = animateDiorama; animateDiorama = function (...a) { const n = __n, s = performance.now(); try { return an.apply(this, a); } finally { if (__rows) __rows.push([performance.now() - s, __n - n]); } };
    shopVisitStart('f1'); setTimeout(() => svTravel({ floor: 2, x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z + 8, yaw: Math.PI }, 1500), 1500);
  });
  return { page, errs, br, srv };
}
(async () => {
  const P = [await open(process.argv[2]), await open(process.argv[3])], t0 = Date.now(); await new Promise(r => setTimeout(r, 9000));
  for (const s of SEATS) {
    for (const p of P) await p.page.evaluate(([X, Z, y]) => { __go(); Object.assign(shopVisit, { x: WORKSHOP_SITE.x + X, z: WORKSHOP_SITE.z + Z, yaw: y, pitch: 0.12, trans: null }); }, S[s]);
    await new Promise(r => setTimeout(r, SETTLE));
    const ms = [[], []], draws = [[], []];
    for (let i = 0; i < SWAPS; i++) for (const k of i % 2 ? [1, 0] : [0, 1]) {
      await P[1 - k].page.evaluate(() => { __hold = true; });
      const v = await P[k].page.evaluate(async n => { __go(); await new Promise(r => setTimeout(r, 150)); __rows = []; while (__rows.length < n) await new Promise(r => setTimeout(r, 10)); const v = __rows; __rows = null; return { v, ok: shopVisit.on && shopVisit.floor === 2 && Boolean(wsUpperBuilt[2]) }; }, BLOCK);
      if (!v.ok) throw new Error('not on floor 2');
      ms[k].push(mid(v.v.map(q => q[0]))); draws[k].push(med(v.v.map(q => q[1])));
    }
    const ch = ms[0].map((a, i) => (ms[1][i] / a - 1) * 100), q = [...ch].sort((a, b) => a - b);
    console.log(LEVEL, 'seat', s + 1, 'A', med(ms[0]).toFixed(2), 'B', med(ms[1]).toFixed(2), 'ms; B against A', med(ch).toFixed(1) + '% (middle half', q[SWAPS >> 2].toFixed(1), 'to', q[SWAPS * 3 >> 2].toFixed(1) + '%), draws', med(draws[0]), med(draws[1]), ((Date.now() - t0) / 1000 | 0) + 's');
  }
  console.log('page errors', P[0].errs.length + P[1].errs.length); for (const p of P) await p.br.close(); process.exit();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
