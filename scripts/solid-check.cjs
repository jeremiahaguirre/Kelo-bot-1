// Plays the built game on a clock of its own and measures, every frame, whether his DRAWN body stands in something DRAWN
// (scripts/solid-page.js: triangles, not the game's lists of obstacles). The clock goes on 1/30 s a frame however long the
// frame takes to work out, and nothing is drawn, so a run is quick, the same every time and not hurried or slowed by the machine.
//   npm run build:site && node scripts/solid-check.cjs [part,part|all] [out.json]     (SITE=<_site>, JOBS=3 side by side, TOP=40, LA=1: with LA unlocked, its station and railway)
// COST=1 (JOBS=1, nothing else running): also the longest frames, how much of each js/solid.js took, and at which step.
// Every touch deeper than 3 cm: what, where, how deep, how long, how he was moved. Exit 1 when there is one.
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const { serve, levelOf } = require('./perf-lib.cjs'), PARTS = { ...require('./solid-parts.cjs'), ...require('./solid-parts-out.cjs') };
const SITE = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), STEP = 1000 / 30;
const CLOCK = seed => {
  // (every frame has dice of its own: one number more or less drawn in a frame, a new shape's id for one, changes nothing after it)
  let s = seed >>> 0, turn = 0, drawn = 0; Math.random = () => { drawn++; s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { localStorage.setItem('kelo-graphics', 'fast'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
  // (always the same day and hour: the season, the light and what he feels like doing hang on them)
  const RD = Date, real = performance.now.bind(performance), st = window.setTimeout.bind(window), D0 = RD.UTC(2026, 11, 22, 17, 0); let now = 0, id = 1; const timers = new Map(); let frames = [];
  const C = window.__clock = { get now() { return now; }, get drawn() { return drawn; }, real, late: [], trace: [], get asked() { return asked; }, wait: ms => new Promise(r => st(r, ms)) };
  // (within a frame it goes on by 8 thousandths of a millisecond a look: work that may only take so long of a frame stops as it does live. Up to 40 ms: with 12, the length of one slice of a turn's search, "more than 12" never came and the whole search ran in one frame, 2026-12-23)
  let looks = 0; performance.now = () => (C.honest ? now + real() - C.base : now + Math.min(40, looks++ * 0.008));   // (C.honest, scripts/hitches.cjs: the real time within a frame, and a frame that takes long is long in the game too)
  window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(D0 + now); } static now() { return Math.floor(D0 + now); } };
  window.setTimeout = (f, d, ...a) => { timers.set(id, { at: now + Math.max(1, +d || 0), f, a }); return id++; };
  window.setInterval = (f, d, ...a) => { const e = Math.max(4, +d || 0); timers.set(id, { at: now + e, f, a, e }); return id++; };
  window.clearTimeout = window.clearInterval = i => { timers.delete(i); };
  window.requestIdleCallback = f => window.setTimeout(() => f({ didTimeout: false, timeRemaining: () => 8 }), 1); window.cancelIdleCallback = window.clearTimeout;
  window.requestAnimationFrame = f => { frames.push([id, f]); return id++; }; window.cancelAnimationFrame = i => { frames = frames.filter(q => q[0] !== i); };
  const call = (f, a) => { try { if (typeof f === 'function') f(...a); } catch (e) { st(() => { throw e; }, 0); } };
  const ch = new MessageChannel(); const woke = []; ch.port1.onmessage = () => { const w = woke.shift(); if (w) w(); }; const breathe = () => new Promise(r => { woke.push(r); ch.port2.postMessage(0); });
  // What comes from outside (files, pictures, scripts) takes no time on this clock: it stands still until all that was asked for is
  // there, and hands it over in the order it was asked for
  let out = 0, open = 0, asked = 0, line = Promise.resolve(); const names = new Map();
  const under = (what, p) => { const k = ++asked; out++; names.set(k, what); const end = () => { if (names.delete(k)) out--; }; p.then(end, end); return p; };
  // (one at a time: what the page does with the one, unpacking it, is over before it gets the next)
  const over = async () => { do { await breathe(); await breathe(); while (open) await C.wait(1); await breathe(); } while (open); };
  const inLine = (what, p) => { const before = line; const q = under(what, (async () => { let v, bad = null; try { v = await p; } catch (e) { bad = { e }; } await before; if (bad) throw bad.e; return v; })()); line = q.then(over, over); return q; };
  const wf = window.fetch.bind(window); window.fetch = (u, o) => inLine(String(u && u.url || u), (async () => { const r = await wf(u, o), body = [101, 204, 205, 304].includes(r.status) ? null : await ab.call(r), q = new Response(body, { status: r.status || 200, statusText: r.statusText, headers: r.headers }); Object.defineProperty(q, 'url', { value: r.url }); return q; })());
  const RP = Response.prototype, ab = RP.arrayBuffer; for (const m of ['arrayBuffer', 'blob', 'json', 'text']) { const f = RP[m]; RP[m] = function () { open++; const p = f.call(this), end = () => { open--; }; p.then(end, end); return under(m, p); }; }
  if (window.createImageBitmap) { const f = window.createImageBitmap.bind(window); window.createImageBitmap = (...a) => inLine('bitmap', f(...a)); }
  const there = e => new Promise(r => { e.addEventListener('load', r, { once: true }); e.addEventListener('error', r, { once: true }); });
  { const d = Object.getOwnPropertyDescriptor(HTMLScriptElement.prototype, 'src'); Object.defineProperty(HTMLScriptElement.prototype, 'src', { ...d, set(v) { if (v) under(String(v), there(this)); d.set.call(this, v); } }); }
  // (a picture tells the page itself when it is there: so one is only asked for when the one before it has come)
  { const d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { ...d, set(v) { if (!v) return d.set.call(this, v); const before = line, q = under(String(v).slice(0, 80), before.then(() => { const p = there(this); d.set.call(this, v); return p; })); line = q.then(over, over); } }); }
  { const X = XMLHttpRequest.prototype, f = X.send; X.send = function (...a) { under('xhr', new Promise(r => this.addEventListener('loadend', r, { once: true }))); return f.apply(this, a); }; }
  // (what the browser tells the page when it pleases: the size of a panel once, on this clock; the rest never)
  window.ResizeObserver = class { constructor(f) { this.f = f; } observe(e) { window.setTimeout(() => this.f([{ target: e, contentRect: e.getBoundingClientRect() }], this), 1); } unobserve() {} disconnect() {} };
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
  if (window.speechSynthesis) window.speechSynthesis.addEventListener = () => {};
  { const pr = WebGL2RenderingContext.prototype, f = pr.getExtension; pr.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? null : f.call(this, n); }; }   // (how soon a shader is ready is the machine's affair)
  C.idle = async () => { for (;;) { await breathe(); if (!out) { await breathe(); if (!out) return; } const t = real(); while (out) { await C.wait(1); if (real() - t > 30000) { C.late.push(...names.values()); names.clear(); out = 0; } } } };
  // (honest: as in the browser. Four slices of timers and then the frame, each with all that hangs on it done before the next; C.frame gets when they began and ended, in real ms)
  C.honest = false; C.base = 0; C.frame = null;
  const slice = async f => { const a = C.base = real(); f(); await breathe(); const b = real(); now += b - a; C.base = b; return [a, b]; };
  C.goHonest = async ms => {
    const v0 = now, T = []; C.base = real(); s = Math.imul(++turn, 0x9E3779B1) + seed >>> 0;
    for (let i = 1; i <= 4; i++) { now = Math.max(now, v0 + ms * i / 4); const due = [...timers].filter(([, t]) => t.at <= now).sort((x, y) => x[1].at - y[1].at || x[0] - y[0]); if (due.length) T.push(await slice(() => { for (const [k, t] of due) { if (!timers.has(k)) continue; if (t.e) t.at = Math.max(now, t.at + t.e); else timers.delete(k); call(t.f, t.a); } })); if (out) { await C.idle(); C.base = real(); } }
    T.push(await slice(() => { const fr = frames, at = now; frames = []; for (const [, f] of fr) call(f, [at]); })); if (C.frame) C.frame(T); if (out) await C.idle(); C.base = real();
  };
  C.go = async ms => {   // on by ms: the timers that are due, in their order, then the frame
    if (C.honest) return C.goHonest(ms);
    const to = now + ms; s = Math.imul(++turn, 0x9E3779B1) + seed >>> 0;
    for (let n = 0; n < 400; n++) { let k = null, b = null; for (const [i, t] of timers) if (t.at <= to && (!b || t.at < b.at)) { k = i; b = t; } if (!b) break; now = Math.max(now, b.at); if (b.e) b.at = now + b.e; else timers.delete(k); call(b.f, b.a); await null; if (out) await C.idle(); looks = 0; }
    now = to; looks = 0; const fr = frames; frames = []; for (const [, f] of fr) call(f, [now]);
    await C.idle();
  };
};
async function run(browser, base, name) {
  const part = PARTS[name], t0 = Date.now(), errors = [];
  const ctx = await browser.newContext({ viewport: { width: 320, height: 180 }, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', e => { errors.push(String(e.message || e).slice(0, 200)); console.log(`PAGE ERROR in ${name}: ${e.stack || e}`); });
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, +process.env.SEED || part.seed || 7);
  if (process.env.TOL) await page.addInitScript(t => { window.__solidTol = t; }, +process.env.TOL);   // (how deep a touch must be to count, in cm)
  if (process.env.LEVEL) await page.addInitScript(l => localStorage.setItem('kelo-graphics', l), levelOf(process.env.LEVEL));   // (LEVEL=high: played on that graphics level instead of Low)
  await page.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'texSubImage2D', 'texImage2D', 'generateMipmap']) pr[m] = function () {}; });
  if (process.env.LEVEL) await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); } catch (e) {} }, process.env.LEVEL);   // (LEVEL=high, balanced or fast, which it is without: what is built only on the higher levels stands there too)
  if (process.env.SAVE) await page.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); }, JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8')));   // (SAVE=file.json: a stored game, its localStorage as one object, is loaded instead of a new one)
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  // The loading, on the same clock: nothing of the game has gone on yet. No picture is made, so no shaders to get ready and no camera to find a place for
  await page.evaluate(async ({ arg, BEGIN, la }) => {
    const C = window.__clock; window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; window.renderWorld = renderWorld = () => {};
    if (arg.freeWill !== true) { decideNextAction = async () => {}; getStuckInSnow = () => {}; }   // (nor does deep snow send him off to learn about snowshoes)
    if (arg.freeWill !== true) state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });   // (he knows them: he left a drive to go and look at what he had just found)
    if (arg.freeWill !== true && state.workshop) delete state.workshop.line;   // (floor 2's board line stands, as in a save from before it was brought in: js/electronicsmove.js. A part that plays its delivery calls lineNewGame itself)
    if (arg.day) ensureCalendar().startDayOfYear = arg.day;   // (the season it is played in)
    let still = null; await C.idle();   // (what the page asked for before its first frame)
    // (at work from the first frame on: he had set off to look at the concrete plant during the loading, and that walk went on right through the play)
    while (C.now < BEGIN) { if (la && typeof state !== 'undefined' && !(state.unlockedFeatures || {}).laExpansion) state.unlockedFeatures = { ...(state.unlockedFeatures || {}), laExpansion: { at: Date.now(), via: 'test' } }; if (arg.freeWill !== true && typeof state !== 'undefined') { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; } await C.go(50); C.trace.push([(C.now - BEGIN) / 1000, state.botPos ? +state.botPos.x.toFixed(4) : 0, state.botPos ? +state.botPos.z.toFixed(4) : 0, C.drawn, 'loading', C.asked + ' asked']); if (typeof renderer !== 'undefined' && renderer && still !== renderer) { still = renderer; renderer.render = () => { renderer.info.render.frame++; }; renderer.compile = () => new Set(); renderer.compileAsync = async () => {}; } }
    if (!still) throw new Error('no game after the loading');
  }, { arg: part.arg || {}, BEGIN: 60000, la: Boolean(process.env.LA || (part.arg || {}).la) });
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page.js'), 'utf8'));
  await page.evaluate(fs.readFileSync(path.join(__dirname, 'solid-page-out.js'), 'utf8'));
  if (process.env.EVAL) { page.on('console', m => { if (/^SAY /.test(m.text())) console.log(m.text().slice(4)); }); await page.evaluate(process.env.EVAL + '; 0'); }   // (EVAL='js': run in the page before the part begins; what it logs as 'SAY ...' is printed)
  if (process.env.TOL) await page.evaluate(cm => { window.__solid.tol = cm * 0.016; }, +process.env.TOL);   // (TOL=2: touches from 2 cm on)
  await page.evaluate('window.__play = ' + part.play.toString() + '; 0');
  const boot = Date.now() - t0;
  const r = await page.evaluate(async ({ STEP, realMax, gameMax, arg, costs }) => {
    const S = window.__solid, C = window.__clock; S.real = C.real;
    exploreCameraUpdate = () => { const p = keloGroup.position; camera.position.set(p.x + 6, p.y + 7, p.z + 9); controls.target.set(p.x, p.y + 1, p.z); camera.lookAt(p.x, p.y + 1, p.z); return true; };
    keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    const from = C.now, r0 = C.real(), log = [], trace = C.trace; let done = false, fail = null, n = 0;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    // state.isPracticing, the mark of being at work, as on a real job: no snowman, no errand of his own on the way. It is on from the
    // loading to the end, but for what he does by a routine of the game's own (own): that begins the moment the mark is taken off,
    // sets its own marks, and has it on again after it
    let held = arg.freeWill !== true, lost = 0; const others = () => { const m = state.isPracticing; state.isPracticing = false; const f = keloIsFree(); state.isPracticing = m; return !f; };
    const free = async () => { state.isBusy = false; for (let i = 0; i < 600 && others(); i++) await wait(200); };
    const own = async f => { await free(); held = false; state.isPracticing = false; try { return await f(); } finally { for (let i = 0; i < 300 && state.isPracticing; i++) await wait(33); if (state.isPracticing) lost++; held = state.isPracticing = true; } };
    const step = async (what, f, max) => { S.step = what; const a = C.now, e = { what }; log.push(e); try { e.end = await Promise.race([f(), wait(max).then(() => 'time up')]); } catch (x) { e.end = 'error ' + (x && x.message); } if (e.end && typeof e.end === 'object') e.end = JSON.stringify(e.end); e.end = String(e.end).slice(0, +(window.__cut || 1600)); e.s = Math.round((C.now - a) / 1000); if (lost) { e.end += ', MARK ' + lost + ' x WRONG'; lost = 0; } };
    window.__play({ wait, free, step, own, arg, S }).then(() => { done = true; held = state.isPracticing = false; }, e => { done = true; held = state.isPracticing = false; fail = String(e && e.stack || e).slice(0, 400); });
    const cost = []; let took = 0, whole = 0;
    if (costs) {
      for (const n of ['solidFrame', 'solidPlanFrame', 'solidYardFrame']) if (typeof window[n] === 'function') { const f = window[n], w = window[n] = function (...q) { const t = C.real(); try { return f.apply(this, q); } finally { took += C.real() - t; } }; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }
      const an = animateDiorama; animateDiorama = function (...a) { const t = C.real(); try { return an.apply(this, a); } finally { whole = C.real() - t; } };
      let f0 = C.real(); const go = C.go; C.go = ms => { f0 = C.real(); return go(ms); }; performance.now = () => C.now + C.real() - f0;   // (within a frame the clock goes on as it really does)
    }
    while (!done && C.real() - r0 < realMax && C.now - from < gameMax) {
      if (held) _busyStuckSince = 0;   // (the game's own watchdog takes a mark off that stands 45 s without a job it knows: not this one, nor from its time)
      took = whole = 0; await C.go(STEP); if (costs && (whole > 40 || took > 8)) cost.push([+took.toFixed(1), Math.round(whole), Math.round((C.now - from) / 1000), S.step.slice(0, 40)]); if (held && !state.isPracticing) { lost++; state.isPracticing = true; } S.frame(STEP); if (++n % 15 === 0) trace.push([Math.round((C.now - from) / 100) / 10, +keloGroup.position.x.toFixed(4), +keloGroup.position.z.toFixed(4), C.drawn, S.step.slice(0, 30), String(state.moodTitle || '').slice(0, 30)]);
    }
    return { done: done || C.now - from >= gameMax, whole: done, fail, log, trace, cost, late: C.late.slice(0, 5), game: Math.round((C.now - from) / 1000), real: Math.round((C.real() - r0) / 1000), level: graphicsLevel, ...S.report() };
  }, { STEP, realMax: 1000 * (+process.env.MAX || 900), gameMax: 1000 * (+process.env.GAME || part.game || 700), arg: part.arg || {}, costs: Boolean(process.env.COST) });
  await ctx.close();
  return { name, boot: Math.round(boot / 1000), errors, ...r };
}
// The same measure on both sides: totals of different versions or parts are never compared
const version = () => { const h = require('crypto').createHash('sha256'); ['solid-check.cjs', 'solid-page.js', 'solid-page-out.js', 'solid-parts.cjs', 'solid-parts-out.cjs'].forEach(f => h.update(fs.readFileSync(path.join(__dirname, f)))); return h.digest('hex').slice(0, 10); };
module.exports = { CLOCK, run, version };
// node scripts/solid-check.cjs --compare a.json b.json: what the one build finishes and the other does not, the seconds in things side by side, and where two runs part
function compare(a, b) {
  const L = f => new Map(JSON.parse(fs.readFileSync(f, 'utf8')).map(r => [r.name, r])), A = L(a), B = L(b), ok = l => l && l.end !== undefined && !/NOT REACHED|MARK \d+ x WRONG|time up|^error|^false|^waiting|^not-ready|^no visit|^\{|^undefined/.test(l.end), sec = r => (r.hits || []).filter(h => !/^(seated|lying|boarding)/.test(h.how)).reduce((q, h) => { q[h.vehicle ? 1 : 0] += h.s; return q; }, [0, 0]), T = [0, 0, 0, 0, 0, 0];
  for (const [n, p] of A) { const q = B.get(n); if (!q) { console.log(n + ': only in the first'); continue; }
    const s = sec(p), u = sec(q), d = [p, q].map(r => r.log.filter(ok).length); [s[0], u[0], s[1], u[1], d[0], d[1]].forEach((v, i) => { T[i] += v; });
    const P = p.trace || [], Q = q.trace || []; let i = 0; while (i < P.length && i < Q.length && P[i][0] === Q[i][0] && P[i][1] === Q[i][1] && P[i][2] === Q[i][2]) i++;
    console.log(`${n}: he ${s[0].toFixed(1)} / ${u[0].toFixed(1)} s, vehicles ${s[1].toFixed(1)} / ${u[1].toFixed(1)} s, steps finished ${d[0]} / ${d[1]} of ${p.log.length} / ${q.log.length}, ${p.walked} / ${q.walked} m; ${i >= P.length && i >= Q.length ? 'the same way to the end' : 'part at ' + JSON.stringify(P[i]) + ' / ' + JSON.stringify(Q[i])}`);
    const by = r => { const m = new Map(); r.log.forEach(l => { const k = l.what; m.set(k, m.get(k) || ok(l)); }); return m; }, x = by(p), y = by(q);
    for (const [k, v] of x) if (v && !y.get(k)) console.log(`   only the first finishes: ${k} (second: ${(q.log.find(l => l.what === k) || { end: 'not come to' }).end})`);
    for (const [k, v] of y) if (v && !x.get(k)) console.log(`   only the second finishes: ${k} (first: ${(p.log.find(l => l.what === k) || { end: 'not come to' }).end})`); }
  console.log(`TOTAL he ${T[0].toFixed(1)} / ${T[1].toFixed(1)} s, vehicles ${T[2].toFixed(1)} / ${T[3].toFixed(1)} s, steps finished ${T[4]} / ${T[5]}`);
}
if (require.main === module && process.argv[2] === '--compare') compare(process.argv[3], process.argv[4]);
else if (require.main === module) (async () => {
  const ask = process.argv[2] || 'all', names = ask === 'all' ? Object.keys(PARTS).filter(n => !PARTS[n].extra) : ask.split(',').flatMap(a => (PARTS[a] ? [a] : Object.keys(PARTS).filter(n => n.startsWith(a))));
  console.log(`checker ${version()}, parts ${names.join(',')}, seed ${process.env.SEED || 'each its own'}${process.env.LA ? ', LA on' : ''}, level ${process.env.LEVEL || 'fast'}, site ${SITE}`);
  const srv = await serve(SITE), base = `http://127.0.0.1:${srv.address().port}`, out = [], todo = names.slice(), t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(+process.env.JOBS || 3, todo.length) }, async () => {
    const browser = await chromium.launch();
    while (todo.length) { const n = todo.shift(); let r; try { r = await run(browser, base, n); } catch (e) { r = { name: n, fail: String(e.message || e).slice(0, 300), hits: [], errors: [], log: [] }; } out.push(r);
      const bad = r.hits.filter(h => !/^(seated|lying|boarding)/.test(h.how));
      console.log(`${n}: ${bad.length} touches, ${bad.reduce((a, h) => a + h.s, 0).toFixed(1)} s in things, worst ${Math.max(0, ...bad.map(h => h.cm))} cm; ${r.game} game s in ${r.real} s, ${r.walked} m, machines ${Object.values(r.rolled || {}).reduce((a, b) => a + b, 0)} m, ${r.costMs} ms a frame to check; steps ${r.log.length}${r.done ? '' : ' (cut short)'}; page errors ${r.errors.length}${r.fail ? ' FAIL ' + r.fail : ''}`);
      if (r.cost && process.env.COST) { const c = r.cost.sort((a, b) => b[0] - a[0]); console.log(`   js/solid.js over 8 ms in ${c.filter(q => q[0] > 8).length} frames, longest (its ms, the frame's, at s, step): ${c.slice(0, 6).map(q => q.join(' ')).join('; ')}; longest frame ${Math.max(0, ...c.map(q => q[1]))} ms`); }
      if (process.env.LOG) r.log.forEach(l => console.log(`   ${l.s} s ${l.what}: ${l.end}`)); }
    await browser.close();
  }));
  const all = out.flatMap(r => r.hits.map(h => ({ part: r.name, ...h }))), bad = all.filter(h => !/^(seated|lying|boarding)/.test(h.how)), by = new Map();
  for (const h of bad) { const big = Math.max(h.size[0], h.size[2]) > 4, k = (h.vehicle || '') + h.what + '|' + (big ? h.at.map(v => Math.round(v / 3)) : h.thing.map(v => Math.round(v))).join(); const q = by.get(k) || { ...h, s: 0, n: 0, hows: new Set() }; q.s += h.s; q.n++; q.hows.add(h.how); if (h.cm > q.cm) Object.assign(q, { cm: h.cm, at: h.at, step: h.step, part: h.part }); by.set(k, q); }
  const list = [...by.values()].sort((a, b) => b.cm * b.s - a.cm * a.s);
  const his = list.filter(q => !q.vehicle), veh = list.filter(q => q.vehicle), sec = l => l.reduce((a, h) => a + h.s, 0).toFixed(1);
  console.log(`TOTAL he: ${his.length} things, ${sec(his)} s in them; vehicles: ${veh.length} things, ${sec(veh)} s; ${out.reduce((a, r) => a + (r.walked || 0), 0)} m walked, ${out.reduce((a, r) => a + (r.game || 0), 0)} game s; page errors ${out.reduce((a, r) => a + r.errors.length, 0)}; ${Math.round((Date.now() - t0) / 1000)} s`);
  const ev = out.flatMap(r => (r.events || []).map(e => ({ part: r.name, ...e }))), evs = f => { const l = ev.filter(f); return `${l.length} events, ${l.reduce((a, e) => a + e.s, 0).toFixed(1)} s`; };
  console.log(`EVENTS (one mover, one place, one moment) he: ${evs(e => e.who === 'he')}; vehicles: ${evs(e => e.who !== 'he')}`);
  ev.sort((a, b) => b.s * b.cm - a.s * a.cm).slice(0, 12).forEach(e => console.log(`   ${e.who} at ${e.at}: ${e.s} s, ${e.cm} cm, ${e.part}: ${e.step}`));
  { const w = out.reduce((a, r) => a + (r.arms ? r.arms.walking : 0), 0), l = out.flatMap(r => (r.arms ? r.arms.things.map(t => ({ part: r.name, ...t })) : [])).sort((a, b) => b.s - a.s); console.log(`ARMS while he walks (not in the numbers above): a forearm or hand in a thing ${out.reduce((a, r) => a + (r.arms ? r.arms.s : 0), 0).toFixed(1)} s of ${w.toFixed(0)}`); l.slice(0, 12).forEach(t => console.log(`   ${t.s} s, ${t.cm} cm, ${t.what}, he at ${t.at}, ${t.part}: ${t.step}`)); }
  const lost = out.flatMap(r => (r.fail ? [`${r.name}: ${r.fail}`] : []).concat(r.log.filter(l => /NOT REACHED|MARK \d+ x WRONG|time up|^error|^false|^waiting|^not-ready|^no visit|^\{/.test(l.end || '')).map(l => `${r.name}: ${l.what}: ${l.end}`)));
  console.log(`${lost.length} steps not done${lost.length ? ':' : ''}`); lost.slice(0, 40).forEach(l => console.log('   ' + l)); { const w = out.filter(r => r.level && r.level !== (process.env.LEVEL || 'fast')); if (w.length) console.log('ENDED ON ANOTHER LEVEL: ' + w.map(r => r.name + ' ' + r.level).join(', ')); }
  console.log('cut short by the clock: ' + (out.filter(r => !r.done).map(r => r.name).join(', ') || 'none'));
  { const o = {}; all.forEach(h => { if (/^(seated|lying|boarding)/.test(h.how)) (o[h.how] = o[h.how] || [0, 0], o[h.how][0]++, o[h.how][1] += h.s); }); console.log('not counted: ' + Object.entries(o).map(([k, v]) => `${k} ${v[0]} touches ${v[1].toFixed(1)} s`).join('; ')); }
  list.slice(0, +process.env.TOP || 40).forEach(q => console.log(`${q.cm} cm ${q.s.toFixed(1)} s  ${q.what} ${q.size.join('x')}  he at ${q.at}  it at ${q.thing}  [${[...q.hows].join(', ')}] ${q.step}`));
  if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out));
  srv.close(); process.exit(list.length || lost.length ? 1 : 0);
})();
