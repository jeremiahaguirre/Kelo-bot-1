// (the page as scripts/perf-drive.cjs opens it: the checker's clock, the whole fleet, one page at work at a time)
// each drives the same trips from the same spots with the whole fleet parked. Per trip: standing before it, the start (asked for until he
// has rolled 2 u), and driving (the same places in both, cells of 4 u). The whole frame counts: timers, what waits on them, and the picture's own work.
//   node scripts/perf-drive.cjs <siteA,siteB[,siteC]> [high|balanced|fast] [pickup,dump,mixer]      (nothing else may run; DRIVE=300 frames of driving, LOG=1 the worst frames by function, PROF=1 what the two longest frames of the start went into)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), PARTS = require('./solid-parts.cjs');
const SITES = process.argv[2].split(','), LEVEL = process.argv[3] || 'high', TRIPS = (process.argv[4] || 'pickup,dump,mixer').split(','), STEP = 1000 / 30, DRIVE = +(process.env.DRIVE || 300), TURN = 5, STAND = +(process.env.STAND || 60);
require('./perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
const WAY = { pickup: ['A pickup truck', [72, -100], [63.5, -44, 1.776]], dump: ['A dump truck', [72, -100], [63.5, -44, 1.776]], mixer: ['A concrete mixer truck', [60, -20]], dozer: ['A crawler bulldozer with a six-way blade', [72, -140]], grader: ['A motor grader with a 14 ft moldboard', [72, -100]], tractor: ['A 180 hp row-crop tractor with 3-point hitch and PTO', [72, -100]] };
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
    R.render = was; window.__pictures = on => { R.render = on ? was : () => { R.info.render.frame++; }; }; { const f = renderWorld; window.__pic = 0; renderWorld = function (...a) { const t = C.real(); try { return f.apply(this, a); } finally { window.__pic += C.real() - t; } }; } let f0 = C.real(); performance.now = () => C.now + C.real() - f0;
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); f0 = C.real(); const F = window.__F; if (F) for (const k in F) delete F[k]; window.__pic = window.__draws = 0; await C.go(step); const d = C.real() - f0; out.push([d, keloGroup.position.x, keloGroup.position.z, state.riding ? 1 : 0, F && d > 20 ? Object.entries(F).filter(q => q[1] > 1.5).sort((a, b) => b[1] - a[1]).slice(0, 12).map(q => q[0] + ' ' + q[1].toFixed(1)).join(', ') : '', d - window.__pic, window.__draws]); } return out; };
    window.__go = async (n, from) => { const v = await __REG(n); window.__v = v; if (from) { Object.assign(v, { x: from[0], z: from[1], rotY: from[2] }); renderVehicles3D(); } await __free(); __at(v); };
    window.__set = (n, to) => { window.__done = null; __D(window.__v, ...to).then(r => { window.__done = String(r); }, e => { window.__done = 'error ' + e.message; }); };
  }, { fleet: PARTS.v1.arg.fleet });
  if (process.env.LOG) await page.evaluate('window.__F = {}; ' + 'animateDiorama,updateVehicles,keloLocomote,updateKelo,solidFrame,solidScanFrame,vsReadyFrame,vsMapFrame,vsNearGrid,vsLookAt,vsTile,vsTry,vsPoseHits,vsPlanBoxes,vsBoxes,vsMeasure,vsAheadCap,findPath,drvFindPath,drvDilate,drvTerrainWide,drvTerrain,drvOtherVehicles,drvTurnSpot,drvRoom,manStart,manLoop,manHardGrid,manPose,manHalfway,manCrawl,drvStep,renderWorld,rigGround,pathBlockedGrid,parkBody,boardingSpot,renderVehicles3D'.split(',').map(n => `if (typeof ${n} === 'function') { const f = ${n}, w = function (...a) { const t = __clock.real(); try { return f.apply(this, a); } finally { __F.${n} = (__F.${n} || 0) + __clock.real() - t; } }; ${n} = w; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }`).join(' ') + ' 0');
  await page.evaluate(() => { if (typeof pathSnowLook === 'function') keloFrameHooks.forEach(h => { if (h.fn === pathSnowLook) h.fn = () => {}; }); });
  return { srv, browser, page, errors, name: path.basename(site) };
}


// He walks, with the whole fleet there: ms a frame, and of that the doors (js/boarding.js boardFrame). SITES may name one twice: copies
(async () => {
  const S = await Promise.all(SITES.map(open)), WALKS = { yard: [[95, -148], [20, -148]], town: [[17, 5], [-14, 4]] };
  const { execSync } = require('child_process'); for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp 2 ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ }
  { const list = await S[0].page.evaluate(() => state.vehicles.map(v => [v.name, v.x, v.z, v.rotY])); console.log(list.length + ' vehicles'); for (const s of S) await s.page.evaluate(list => { for (const [n, x, z, r] of list) { const v = state.vehicles.find(q => q.name === n); if (v) Object.assign(v, { x, z, rotY: r }); } renderVehicles3D(); }, list); }
  for (const s of S) await s.page.evaluate(`(() => { const C = window.__clock; window.__bd = 0; keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'boardFrame') { const f = h.fn; window.__found = 1; h.fn = function (...a) { const t = C.real(); try { return f.apply(this, a); } finally { window.__bd += C.real() - t; } }; } }); if (!window.__found) throw new Error('no boardFrame'); })()`);
  for (const w of (process.argv[4] || 'yard,town').split(',')) {
    const [a, b] = WALKS[w], got = S.map(() => []);
    await Promise.all(S.map(s => s.page.evaluate(async ([a, b]) => { await __free(); state.riding = null; state.botPos = { x: a[0], z: a[1] }; state.targetPos = { x: a[0], z: a[1] }; state.currentLocKey = 'custom'; await __frames(120, 1000 / 30); state.targetPos = { x: b[0], z: b[1] }; await __frames(30, 1000 / 30); gc(); }, [a, b])));
    for (let k = 0; k < +(process.env.N || 240); k += 5) for (let j = 0; j < S.length; j++) { const i = (j + k / 5) % S.length;
      got[i].push(...await S[i].page.evaluate(async b => { const out = []; for (let i = 0; i < 5; i++) { if (Math.hypot(state.targetPos.x - b[0], state.targetPos.z - b[1]) > 0.5) state.targetPos = { x: b[0], z: b[1] }; window.__bd = 0; const f = await __frames(1, 1000 / 30); out.push([f[0][0], window.__bd, state.isWalking ? 1 : 0, f[0][5], f[0][1], f[0][2]]); } return out; }, b)); }
    S.forEach((s, i) => { const g = got[i].filter(q => q[2]); console.log(`${LEVEL} ${w} ${s.name}: ${g.length} frames walked, to ${got[i][got[i].length - 1].slice(4).map(Math.round)}; whole mean ${mean(g.map(q => q[0])).toFixed(2)}, median ${med(g.map(q => q[0])).toFixed(1)}; the game's own mean ${mean(g.map(q => q[3])).toFixed(2)}; the doors mean ${mean(g.map(q => q[1])).toFixed(2)}, longest ${Math.max(...g.map(q => q[1])).toFixed(1)}`); });
  }
  console.log('page errors', S.map(s => s.errors.length).join(), S.map(s => s.errors[0] || '').join('').slice(0, 200)); for (const s of S) { await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
