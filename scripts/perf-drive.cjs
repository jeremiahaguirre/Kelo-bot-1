// What a drive costs a frame, several built sites in turns: on the checker's clock (scripts/solid-check.cjs CLOCK), one page at work at a time,
// each drives the same trips from the same spots with the whole fleet parked. Per trip: standing before it, the start (asked for until he
// has rolled 2 u), and driving (the same places in both, cells of 4 u). The whole frame counts: timers, what waits on them, and the picture's own work.
//   node scripts/perf-drive.cjs <siteA,siteB[,siteC]> [high|balanced|fast] [pickup,dump,mixer]      (nothing else may run; DRIVE=300 frames of driving, LOG=1 the worst frames by function, PROF=1 what the two longest frames of the start went into)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), PARTS = require('./solid-parts.cjs');
const SITES = process.argv[2].split(','), LEVEL = process.argv[3] || 'high', TRIPS = (process.argv[4] || 'pickup,dump,mixer').split(','), STEP = 1000 / 30, DRIVE = +(process.env.DRIVE || 300), TURN = 5;
const WAY = { pickup: ['A pickup truck', [72, -100], [63.5, -44, 1.776]], dump: ['A dump truck', [102, -98]], mixer: ['A concrete mixer truck', [60, -20]], dozer: ['A crawler bulldozer with a six-way blade', [72, -140]], grader: ['A motor grader with a 14 ft moldboard', [72, -100]], tractor: ['A 180 hp row-crop tractor with 3-point hitch and PTO', [72, -100]] };
const mean = v => v.reduce((a, q) => a + q, 0) / (v.length || 1), med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1] || 0; };
const src = PARTS.v1.play.toString(), SETUP = src.slice(0, src.indexOf('// what held it on the way')) + '\nwindow.__REG = REG; window.__at = at; window.__D = D; return "ready"; }';
async function open(site) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc'] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7);
  await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {}   // (the card draws nothing: the work of the page alone)
    const pr = WebGL2RenderingContext.prototype; window.__draws = 0; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) pr[m] = function () { window.__draws++; }; const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n) && !x.kept) { x.kept = true; for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) x[m] = () => { window.__draws++; }; } return x; }; }, LEVEL);
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate('window.__setup = ' + SETUP + '; 0');
  await page.evaluate(async ({ fleet }) => {
    const C = window.__clock; window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; let R = null, was = null; await C.idle();
    window.__hold1 = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    while (C.now < 60000) { window.__hold1(); await C.go(50); if (typeof renderer !== 'undefined' && renderer && renderer !== R) { R = renderer; was = R.render; R.render = () => { R.info.render.frame++; }; } }
    if (!R) throw new Error('no game after the loading');
    const wait = ms => new Promise(r => setTimeout(r, ms)), others = () => { const m = state.isPracticing; state.isPracticing = false; const f = keloIsFree(); state.isPracticing = m; return !f; };
    const free = async () => { state.isBusy = false; for (let i = 0; i < 600 && others(); i++) await wait(200); }; window.__free = free;
    exploreCameraUpdate = () => { const p = keloGroup.position; camera.position.set(p.x + 8, p.y + 7, p.z + 12); controls.target.set(p.x, p.y + 1, p.z); camera.lookAt(p.x, p.y + 1, p.z); return true; };
    let r = null, bad = null; window.__setup({ step: async (w, f) => f(), arg: { fleet }, wait, free, own: async f => f() }).then(v => { r = v; }, e => { bad = e; });
    while (!r && !bad && C.now < 400000) { window.__hold1(); await C.go(50); } if (bad) throw bad; if (!r) throw new Error('fleet not there');
    for (let i = 0; i < 200; i++) { window.__hold1(); await C.go(50); }
    R.render = was; { const f = renderWorld; window.__pic = 0; renderWorld = function (...a) { const t = C.real(); try { return f.apply(this, a); } finally { window.__pic += C.real() - t; } }; } let f0 = C.real(); performance.now = () => C.now + C.real() - f0;
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); f0 = C.real(); const F = window.__F; if (F) for (const k in F) delete F[k]; window.__pic = window.__draws = 0; await C.go(step); const d = C.real() - f0; out.push([d, keloGroup.position.x, keloGroup.position.z, state.riding ? 1 : 0, F && d > 20 ? Object.entries(F).filter(q => q[1] > 1.5).sort((a, b) => b[1] - a[1]).slice(0, 12).map(q => q[0] + ' ' + q[1].toFixed(1)).join(', ') : '', d - window.__pic, window.__draws]); } return out; };
    window.__go = async (n, from) => { const v = await __REG(n); window.__v = v; if (from) { Object.assign(v, { x: from[0], z: from[1], rotY: from[2] }); renderVehicles3D(); } await __free(); __at(v); };
    window.__set = (n, to) => { window.__done = null; __D(window.__v, ...to).then(r => { window.__done = String(r); }, e => { window.__done = 'error ' + e.message; }); };
  }, { fleet: PARTS.v1.arg.fleet });
  if (process.env.LOG) await page.evaluate('window.__F = {}; ' + 'animateDiorama,updateVehicles,keloLocomote,updateKelo,solidFrame,solidScanFrame,vsReadyFrame,vsMapFrame,vsNearGrid,vsLookAt,vsTile,vsTry,vsPoseHits,vsPlanBoxes,vsBoxes,vsMeasure,vsAheadCap,findPath,drvFindPath,drvDilate,drvTerrainWide,drvTerrain,drvOtherVehicles,drvTurnSpot,drvRoom,manStart,manLoop,manHardGrid,manPose,manHalfway,manCrawl,drvStep,renderWorld,rigGround,pathBlockedGrid,parkBody,boardingSpot,renderVehicles3D'.split(',').map(n => `if (typeof ${n} === 'function') { const f = ${n}, w = function (...a) { const t = __clock.real(); try { return f.apply(this, a); } finally { __F.${n} = (__F.${n} || 0) + __clock.real() - t; } }; ${n} = w; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }`).join(' ') + ' 0');
  return { srv, browser, page, errors, name: path.basename(site) };
}
// The longest frames of a profile, and what they went into: [with what it calls, by itself] in ms
function longFrames(name, p) {
  const N = new Map(p.nodes.map(n => [n.id, n])), up = new Map(); p.nodes.forEach(n => (n.children || []).forEach(c => up.set(c, n.id))); const nm = id => { const f = N.get(id).callFrame; return f.functionName || `(${f.lineNumber}:${f.columnNumber})`; }, line = new Map(); const stack = id => { let l = line.get(id); if (!l) { l = []; for (let k = id; k; k = up.get(k)) l.push(nm(k)); line.set(id, l); } return l; };
  const runs = []; let r = null; p.samples.forEach((id, i) => { const l = stack(id), on = l.some(f => /^animateDiorama/.test(f)) || (r && l[0] === '(garbage collector)'); if (!on) { r = null; return; } if (!r) runs.push(r = { ms: 0, all: new Map(), self: new Map() }); const d = p.timeDeltas[i] / 1000; r.ms += d; new Set(l).forEach(f => r.all.set(f, (r.all.get(f) || 0) + d)); r.self.set(l[0], (r.self.get(l[0]) || 0) + d); });
  const top = m => [...m].sort((a, b) => b[1] - a[1]).slice(0, 26).map(q => `${q[0]} ${q[1].toFixed(1)}`).join(', ');
  runs.sort((a, b) => b.ms - a.ms).slice(0, 2).forEach(q => console.log(`   ${name} frame of ${q.ms.toFixed(0)} ms: ${top(q.all)}\n      by themselves: ${top(q.self).slice(0, 300)}`));
}
(async () => {
  const t0 = Date.now(), S = await Promise.all(SITES.map(open)), all = S.map(() => ({ stand: [], start: [], drive: new Map(), own: [[], []] }));
  const { execSync } = require('child_process'), pin = () => { for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp ${process.env.CORE || 2} ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ } }; pin();
  console.log(`${LEVEL}: ready after ${Math.round((Date.now() - t0) / 1000)} s`); let turn = 0;
  const inTurns = async f => { for (let j = 0; j < S.length; j++) { const i = (j + turn) % S.length; await f(S[i], i); } turn++; };
  for (const w of TRIPS) {
    const [n, to, from] = WAY[w], got = S.map(() => ({ stand: [], start: [], drive: [], from: null, over: false }));
    await Promise.all(S.map(s => s.page.evaluate(async ([n, from]) => { let d = 0; __go(n, from).then(() => { d = 1; }); for (let i = 0; i < 6000 && !d; i++) await __frames(1, 1000 / 30); await __frames(90, 1000 / 30); }, [n, from])));
    for (let k = 0; k < 60; k += TURN) await inTurns(async (s, i) => { got[i].stand.push(...await s.page.evaluate(([n, st]) => __frames(n, st), [TURN, STEP])); });
    const P = process.env.PROF ? await Promise.all(S.map(async s => { const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 250 }); await c.send('Profiler.start'); return c; })) : [];
    await Promise.all(S.map(s => s.page.evaluate(([n, to]) => { gc(); __set(n, [to[0], to[1]]); }, [n, to])));
    for (let k = 0; k < 400 && got.some(g => !g.over && g.drive.length < DRIVE); k++) await inTurns(async (s, i) => { const g = got[i]; if (g.over || g.drive.length >= DRIVE) return;
      const r = await s.page.evaluate(([n, st]) => __frames(n, st).then(f => ({ f, done: window.__done })), [TURN, STEP]);
      for (const q of r.f) { if (!q[3]) { g.start.push(q); continue; } if (!g.from) g.from = q; if (!g.drive.length && Math.hypot(q[1] - g.from[1], q[2] - g.from[2]) < 2) g.start.push(q); else g.drive.push(q); } if (r.done) { g.over = true; g.end = r.done; } });
    for (const [i, c] of P.entries()) longFrames(S[i].name, (await c.send('Profiler.stop')).profile);
    for (const [i, g] of got.entries()) { const top = (l, j = 0) => l.map(q => q[j]).sort((a, b) => b - a).slice(0, 4).map(v => v.toFixed(0)).join(' ');
      console.log(`  ${w} ${S[i].name}: standing median ${med(g.stand.map(q => q[0])).toFixed(1)} ms; start ${g.start.length} frames, mean ${mean(g.start.map(q => q[0])).toFixed(1)}, longest ${top(g.start)}, the game's own ${top(g.start, 5)}; driving ${g.drive.length} frames, median ${med(g.drive.map(q => q[0])).toFixed(1)}, mean ${mean(g.drive.map(q => q[0])).toFixed(1)}, longest ${top(g.drive)}, the game's own mean ${mean(g.drive.map(q => q[5])).toFixed(1)}, longest ${top(g.drive, 5)}; draws ${med(g.drive.map(q => q[6]))}${g.end ? ' (' + g.end + ')' : ''}`);
      if (process.env.LOG) [...g.start.map(q => ['start', q]), ...g.drive.map(q => ['drive', q])].sort((a, b) => b[1][0] - a[1][0]).slice(0, 5).forEach(([k, q]) => console.log(`      ${k} ${q[0].toFixed(0)} ms at ${q[1].toFixed(0)}, ${q[2].toFixed(0)}: ${q[4]}`));
      const cell = new Map(); g.drive.forEach(q => { const k = Math.round(q[1] / 4) + ',' + Math.round(q[2] / 4); (cell.get(k) || cell.set(k, []).get(k)).push(q[0]); }); cell.forEach((v, k) => all[i].drive.set(w + k, med(v))); all[i].own[0].push(mean(g.start.map(q => q[5]))); all[i].own[1].push(mean(g.drive.map(q => q[5]))); all[i].stand.push(med(g.stand.map(q => q[0]))); all[i].start.push(mean(g.start.map(q => q[0]))); }
    if (Date.now() - t0 > 1000 * (+process.env.MAX || 1500)) break;
  }
  for (const [i, a] of all.entries()) console.log(`${LEVEL} ${S[i].name}: the game's own work, mean of the trips: start ${mean(a.own[0]).toFixed(2)} ms, driving ${mean(a.own[1]).toFixed(2)} ms`);
  const last = S.length - 1; for (let i = 0; i < last; i++) { const same = [...all[last].drive.keys()].filter(k => all[i].drive.has(k)), r = (a, b) => ((Math.exp(mean(b.map((v, j) => Math.log(v / a[j])))) - 1) * 100).toFixed(1);
    console.log(`${LEVEL} ${S[last].name} against ${S[i].name}: standing ${r(all[i].stand, all[last].stand)} %, start ${r(all[i].start, all[last].start)} %, driving ${r(same.map(k => all[i].drive.get(k)), same.map(k => all[last].drive.get(k)))} % (${same.length} places both pass)`); }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${Math.round((Date.now() - t0) / 1000)} s`);
  for (const s of S) { if (s.errors.length) console.log(s.name, s.errors[0].slice(0, 200)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
