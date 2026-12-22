// Workshop floor 2 from its four seats, each build ALONE in a browser of its own, turn about (A B B A ...), nothing else running. JS ms a frame
// (GL calls counted, not drawn), the middle of the frames (10 to 75 %). About a minute a build and turn.
//   node scripts/perf-seats-alone.cjs <siteA> <siteB> [high|fast]   env: TURNS (4: A B B A), FRAMES (240 a seat), SETTLE (4000 ms), SEATS=4 or 1,2,3,4
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const LEVEL = process.argv[4] || 'high', FRAMES = +(process.env.FRAMES || 240), SETTLE = +(process.env.SETTLE || 4000), TURNS = +(process.env.TURNS || 4);
const S = [[0, 8, Math.PI], [0, -8, 0], [0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]], SEATS = (process.env.SEATS || '1,2,3,4').split(',').map(n => n - 1);
const mid = v => { v = [...v].sort((a, b) => a - b); v = v.slice(v.length * 0.1 | 0, v.length * 0.75 | 0); return v.reduce((a, b) => a + b, 0) / v.length; };
async function turn(site) {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, br = await chromium.launch(), page = await (await br.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.route('**/*', r => r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }));
  await page.addInitScript(l => {
    try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
    let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    window.__n = 0; const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = () => { window.__n++; };
  }, LEVEL);
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 90000, polling: 250 });
  await page.evaluate(() => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    window.__rows = null; const an = animateDiorama; animateDiorama = function (...a) { const n = __n, s = performance.now(); try { return an.apply(this, a); } finally { if (__rows) __rows.push([performance.now() - s, __n - n]); } };
    shopVisitStart('f1'); setTimeout(() => svTravel({ floor: 2, x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z + 8, yaw: Math.PI }, 1500), 1500);
  });
  await page.waitForTimeout(9000);
  const out = {};
  for (const s of SEATS) {
    await page.evaluate(([X, Z, y]) => Object.assign(shopVisit, { x: WORKSHOP_SITE.x + X, z: WORKSHOP_SITE.z + Z, yaw: y, pitch: 0.12, trans: null }), S[s]);
    await page.waitForTimeout(SETTLE);
    const v = await page.evaluate(async n => { __rows = []; while (__rows.length < n) await new Promise(r => setTimeout(r, 50)); const v = __rows; __rows = null; return { v, floor: shopVisit.floor, on: shopVisit.on, built: Boolean(wsUpperBuilt[2]) }; }, FRAMES);
    if (!v.on || v.floor !== 2 || !v.built) throw new Error('not on floor 2');
    out[s] = { ms: mid(v.v.map(q => q[0])), draws: v.v.map(q => q[1]).sort((a, b) => a - b)[v.v.length >> 1] };
  }
  await br.close(); srv.close();
  return { out, errs };
}
(async () => {
  const T = [[], []], t0 = Date.now(); let errs = 0;
  for (let i = 0; i < TURNS; i++) {
    const k = [0, 1, 1, 0][i % 4], r = await turn(process.argv[2 + k]); T[k].push(r.out); errs += r.errs.length;
    console.log(((Date.now() - t0) / 1000 | 0) + 's', LEVEL, 'AB'[k], SEATS.map(s => `seat ${s + 1} ${r.out[s].ms.toFixed(2)} ms ${r.out[s].draws}`).join(' | '), r.errs[0] || '');
  }
  const av = (k, s) => T[k].reduce((a, o) => a + o[s].ms, 0) / T[k].length;
  SEATS.forEach(s => { if (T[1].length) console.log(LEVEL, 'seat', s + 1, 'A', av(0, s).toFixed(2), 'B', av(1, s).toFixed(2), ((av(1, s) / av(0, s) - 1) * 100).toFixed(1) + '%'); });
  console.log('page errors', errs); process.exit();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
