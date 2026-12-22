// Plays the built game on a clock of its own and measures, every frame, whether his DRAWN body stands in something DRAWN
// (scripts/solid-page.js: triangles, not the game's lists of obstacles). The clock goes on 1/30 s a frame however long the
// frame takes to work out, and nothing is drawn, so a run is quick, the same every time and not hurried or slowed by the machine.
//   npm run build:site && node scripts/solid-check.cjs [part,part|all] [out.json]     (SITE=<_site>, JOBS=3 side by side, TOP=40)
// Every touch deeper than 3 cm: what, where, how deep, how long, how he was moved. Exit 1 when there is one.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const { serve } = require('./perf-lib.cjs'), PARTS = require('./solid-parts.cjs');
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), STEP = 1000 / 30;
const CLOCK = seed => {
  let s = seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('kelo-graphics', 'fast'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
  // (always the same day and hour: the season, the light and what he feels like doing hang on them)
  const RD = Date, real = performance.now.bind(performance), st = window.setTimeout.bind(window), D0 = RD.UTC(2026, 11, 22, 17, 0); let now = 0, last = real(), id = 1; const timers = new Map(); let frames = [];
  const C = window.__clock = { hand: false, get now() { return now; }, real, wait: ms => new Promise(r => st(r, ms)) };
  // (within a frame it goes on by 8 thousandths of a millisecond a look: work that may only take so long of a frame stops as it does live)
  let looks = 0; performance.now = () => now + Math.min(12, looks++ * 0.008);
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(D0 + now); } static now() { return Math.floor(D0 + now); } };
  window.setTimeout = (f, d, ...a) => { timers.set(id, { at: now + Math.max(1, +d || 0), f, a }); return id++; };
  window.setInterval = (f, d, ...a) => { const e = Math.max(4, +d || 0); timers.set(id, { at: now + e, f, a, e }); return id++; };
  window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
  window.requestAnimationFrame = f => { frames.push([id, f]); return id++; }; window.cancelAnimationFrame = i => { frames = frames.filter(q => q[0] !== i); };
  const call = (f, a) => { try { if (typeof f === 'function') f(...a); } catch (e) { st(() => { throw e; }, 0); } };
  const ch = new MessageChannel(); let woke = null; ch.port1.onmessage = () => { const w = woke; woke = null; if (w) w(); }; const breathe = C.breathe = () => new Promise(r => { woke = r; ch.port2.postMessage(0); });
  // (the loading takes as long as it takes: the play begins at the same moment of the clock and with the same dice every time)
  C.begin = async at => { while (now < at) await C.go(Math.min(50, at - now)); s = seed >>> 0; };
  C.go = async ms => {   // on by ms: the timers that are due, in their order, then the frame
    const to = now + ms;
    for (let n = 0; n < 400; n++) { let k = null, b = null; for (const [i, t] of timers) if (t.at <= to && (!b || t.at < b.at)) { k = i; b = t; } if (!b) break; now = Math.max(now, b.at); if (b.e) b.at = now + b.e; else timers.delete(k); call(b.f, b.a); await null; }
    now = to; looks = 0; const fr = frames; frames = []; for (const [, f] of fr) call(f, [now]);
    await breathe();
  };
  (async function pump() { for (;;) { if (!C.hand) { const r = real(); await C.go(Math.min(50, Math.max(4, r - last))); last = r; } await C.wait(C.hand ? 50 : 8); } })();
};
async function run(browser, base, name) {
  const part = PARTS[name], t0 = Date.now(), errors = [];
  const ctx = await browser.newContext({ viewport: { width: 320, height: 180 }, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e.message || e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +process.env.SEED || part.seed || 7);
  await page.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'texSubImage2D', 'texImage2D', 'generateMipmap']) pr[m] = function () {}; });
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 180000, polling: 200 });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page.js'), 'utf8'));
  await page.evaluate('window.__play = ' + part.play.toString() + '; 0');
  const boot = Date.now() - t0;
  const r = await page.evaluate(async ({ STEP, realMax, gameMax, arg }) => {
    const S = window.__solid, C = window.__clock; S.real = C.real; window.alert = () => {};
    window.renderWorld = renderWorld = () => {}; renderer.render = () => {}; renderer.compile = () => new Set(); renderer.compileAsync = async () => {};
    shaderWarmFrame = () => {}; shaderWarmModel = async () => {}; exploreCameraUpdate = () => { const p = keloGroup.position; camera.position.set(p.x + 6, p.y + 7, p.z + 9); controls.target.set(p.x, p.y + 1, p.z); camera.lookAt(p.x, p.y + 1, p.z); return true; };   // (no picture is made: no shaders to get ready, no camera to find a place for)
    keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    if (arg.freeWill !== true) { decideNextAction = async () => {}; getStuckInSnow = () => {}; }   // (nor does deep snow send him off to learn about snowshoes)
    C.hand = true; await C.wait(80); await C.begin(90000);
    const from = C.now, r0 = C.real(), log = []; let done = false, fail = null;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const free = async () => { for (let i = 0; i < 600 && !keloIsFree(); i++) await wait(200); };
    const step = async (what, f, max) => { S.step = what; const a = C.now, e = { what }; log.push(e); try { e.end = await Promise.race([f(), wait(max).then(() => 'time up')]); } catch (x) { e.end = 'error ' + (x && x.message); } if (e.end && typeof e.end === 'object') e.end = JSON.stringify(e.end); e.end = String(e.end).slice(0, +(window.__cut || 1600)); e.s = Math.round((C.now - a) / 1000); };
    window.__play({ wait, free, step, arg, S }).then(() => { done = true; }, e => { done = true; fail = String(e && e.stack || e).slice(0, 400); });
    while (!done && C.real() - r0 < realMax && C.now - from < gameMax) {
      // (a model still coming in: the clock waits for it, as nobody would see him walk through what is not there yet)
      for (let i = 0; i < 300 && (realModelLoading > 0 || realModelQueue.length); i++) { await C.wait(3); await C.go(1); }
      await C.go(STEP); S.frame(STEP);
    }
    return { done: done || C.now - from >= gameMax, whole: done, fail, log, game: Math.round((C.now - from) / 1000), real: Math.round((C.real() - r0) / 1000), ...S.report() };
  }, { STEP, realMax: 1000 * (+process.env.MAX || 400), gameMax: 1000 * (+process.env.GAME || part.game || 700), arg: part.arg || {} });
  await ctx.close();
  return { name, boot: Math.round(boot / 1000), errors, ...r };
}
// The same measure on both sides: totals of different versions or parts are never compared
const version = () => { const h = require('crypto').createHash('sha256'); ['solid-check.cjs', 'solid-page.js', 'solid-parts.cjs'].forEach(f => h.update(fs.readFileSync(path.join(__dirname, f)))); return h.digest('hex').slice(0, 10); };
module.exports = { CLOCK, run, version };
if (require.main === module) (async () => {
  const ask = process.argv[2] || 'all', names = ask === 'all' ? Object.keys(PARTS).filter(n => !PARTS[n].extra) : ask.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a))));
  console.log(`checker ${version()}, parts ${names.join(',')}, seed ${process.env.SEED || 'each its own'}, site ${SITE}`);
  const srv = await serve(SITE), base = `http://127.0.0.1:${srv.address().port}`, out = [], todo = names.slice(), t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 3, todo.length) }, async () => {
    const browser = await chromium.launch();
    while (todo.length) { const n = todo.shift(); let r; try { r = await run(browser, base, n); } catch (e) { r = { name: n, fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; } out.push(r);
      const bad = r.hits.filter(h => !/^(seated|lying|boarding|on stairs)/.test(h.how));
      console.log(`${n}: ${bad.length} touches, ${bad.reduce((a, h) => a + h.s, 0).toFixed(1)} s in things, worst ${Math.max(0, ...bad.map(h => h.cm))} cm; ${r.game} game s in ${r.real} s, ${r.walked} m, machines ${Object.values(r.rolled || {}).reduce((a, b) => a + b, 0)} m, ${r.costMs} ms a frame to check; steps ${r.log.length}${r.done ? '' : ' (cut short)'}; page errors ${r.errors.length}${r.fail ? ' FAIL ' + r.fail : ''}`);
      if (process.env.LOG) r.log.forEach(l => console.log(`   ${l.s} s ${l.what}: ${l.end}`)); }
    await browser.close();
  }));
  const all = out.flatMap(r => r.hits.map(h => ({ part: r.name, ...h }))), bad = all.filter(h => !/^(seated|lying|boarding|on stairs)/.test(h.how)), by = new Map();
  for (const h of bad) { const big = Math.max(h.size[0], h.size[2]) > 4, k = (h.vehicle || '') + h.what + '|' + (big ? h.at.map(v => Math.round(v / 3)) : h.thing.map(v => Math.round(v))).join(); const q = by.get(k) || { ...h, s: 0, n: 0, hows: new Set() }; q.s += h.s; q.n++; q.hows.add(h.how); if (h.cm > q.cm) Object.assign(q, { cm: h.cm, at: h.at, step: h.step, part: h.part }); by.set(k, q); }
  const list = [...by.values()].sort((a, b) => b.cm * b.s - a.cm * a.s);
  const his = list.filter(q => !q.vehicle), veh = list.filter(q => q.vehicle), sec = l => l.reduce((a, h) => a + h.s, 0).toFixed(1);
  console.log(`TOTAL he: ${his.length} things, ${sec(his)} s in them; vehicles: ${veh.length} things, ${sec(veh)} s; ${out.reduce((a, r) => a + (r.walked || 0), 0)} m walked, ${out.reduce((a, r) => a + (r.game || 0), 0)} game s; page errors ${out.reduce((a, r) => a + r.errors.length, 0)}; ${Math.round((Date.now() - t0) / 1000)} s`);
  const ev = out.flatMap(r => (r.events || []).map(e => ({ part: r.name, ...e }))), evs = f => { const l = ev.filter(f); return `${l.length} events, ${l.reduce((a, e) => a + e.s, 0).toFixed(1)} s`; };
  console.log(`EVENTS (one mover, one place, one moment) he: ${evs(e => e.who === 'he')}; vehicles: ${evs(e => e.who !== 'he')}`);
  ev.sort((a, b) => b.s * b.cm - a.s * a.cm).slice(0, 12).forEach(e => console.log(`   ${e.who} at ${e.at}: ${e.s} s, ${e.cm} cm, ${e.part}: ${e.step}`));
  const lost = out.flatMap(r => (r.fail ? [`${r.name}: ${r.fail}`] : []).concat(r.log.filter(l => /NOT REACHED|time up|^error|^false/.test(l.end || '')).map(l => `${r.name}: ${l.what}: ${l.end}`)));
  console.log(`${lost.length} steps not done${lost.length ? ':' : ''}`); lost.slice(0, 40).forEach(l => console.log('   ' + l)); console.log('cut short by the clock: ' + (out.filter(r => !r.done).map(r => r.name).join(', ') || 'none'));
  { const o = {}; all.forEach(h => { if (/^(seated|lying|boarding|on stairs)/.test(h.how)) (o[h.how] = o[h.how] || [0, 0], o[h.how][0]++, o[h.how][1] += h.s); }); console.log('not counted: ' + Object.entries(o).map(([k, v]) => `${k} ${v[0]} touches ${v[1].toFixed(1)} s`).join('; ')); }
  list.slice(0, +process.env.TOP || 40).forEach(q => console.log(`${q.cm} cm ${q.s.toFixed(1)} s  ${q.what} ${q.size.join('x')}  he at ${q.at}  it at ${q.thing}  [${[...q.hows].join(', ')}] ${q.step}`));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  srv.close(); process.exit(list.length || lost.length ? 1 : 0);
})();
