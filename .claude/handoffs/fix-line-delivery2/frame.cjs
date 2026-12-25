// Frame time on Workshop floors 1 and 2, the same walk in each build, 5 frames each in turn (the page of scripts/perf-walk.cjs; nothing else may run): node frame.cjs live,new,live [high|fast]
// (a game with the laser cutter still to come: the riggers' kit stands on floor 1, five machines on floor 2)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs'), PARTS = require('../../../scripts/solid-parts.cjs');
const SITES = process.argv[2].split(','), LEVEL = process.argv[3] || 'high', TRIPS = (process.argv[4] || 'pickup,dump,mixer').split(','), STEP = 1000 / 30, DRIVE = +(process.env.DRIVE || 300), TURN = 5, STAND = +(process.env.STAND || 60);
require('../../../scripts/perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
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



(async () => {
  const S = await Promise.all(SITES.map(open)), { execSync } = require('child_process');
  for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp 2 ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ }
  await Promise.all(S.map(s => s.page.evaluate(async () => { await __free(); state.riding = null; lineNewGame(); LINE_ORDER.forEach(k => { if (k !== 'laser') lineRecord()[k] = { at: 'placed' }; }); buildWorkshop3D(); lineShow(); if (typeof hvyShow === 'function') hvyShow(); 
    state.botPos = { x: WORKSHOP_SITE.x + 0.3, z: WORKSHOP_SITE.z + 11 }; state.targetPos = { ...state.botPos }; await __frames(60, 1000 / 30); await __free(); window.__fl = 0; window.__end = null;
    goIntoWorkshop({ title: 'Walking the floors', stops: [1, 2].map(floor => ({ floor, stand: null, act: async () => { const L = floor === 1 ? [[1.75, 4], [0.8, -5.1], [-6, -5.2], [1.75, 4]] : [[1.4, 4], [0.5, 1], [0.5, -2.6], [1.4, 4]], s = workshopSite(); let at = { x: indoorTrip.pos.x - WORKSHOP_SITE.x, z: indoorTrip.pos.z - WORKSHOP_SITE.z }; window.__fl = floor; for (let i = 0; i < 3; i++) for (const [x, z] of L) { await wsWalkTo(s, at, { x, z }); at = { x, z }; } window.__fl = 0; return true; } })) }).then(r => { window.__end = String(r); }, e => { window.__end = 'error ' + e.message; }); })));
  const got = S.map(() => []), ends = () => Promise.all(S.map(s => s.page.evaluate('window.__end')));
  for (let k = 0; k < 900; k++) { for (let j = 0; j < S.length; j++) { const i = (j + k) % S.length; got[i].push(...await S[i].page.evaluate(async () => { const out = []; for (let i = 0; i < 5; i++) { const f = await __frames(1, 1000 / 30); out.push([f[0][0], __fl, f[0][5], +f[0][1].toFixed(2), +f[0][2].toFixed(2), f[0][6]]); } return out; })); } if (k % 20 === 0 && (await ends()).every(Boolean)) break; }
  console.log('ends', await ends(), 'frames', got.map(g => g.length));
  for (const fl of [1, 2]) { const T = got.map(g => g.filter(q => q[1] === fl)), n = Math.min(...T.map(t => t.length)), same = Array.from({ length: n }, (_, i) => i).filter(i => T.every(t => t[i][3] === T[0][i][3] && t[i][4] === T[0][i][4]));
    // (the same frame of the same walk in each; a frame in which any of them was held up by the computer, over 1.6 x the least, is left out for all)
    const keep = same.filter(i => { const v = T.map(t => t[i][0]); return Math.max(...v) < 1.6 * Math.min(...v) + 1; });
    S.forEach((s, j) => { const m = mean(keep.map(i => T[j][i][0])), b = mean(keep.map(i => T[0][i][0])); console.log(`floor ${fl} ${j} ${SITES[j].slice(-28)}: ${T[j].length} frames, ${same.length} in the same place, ${keep.length} kept; mean ${m.toFixed(3)} ms (${((m / b - 1) * 100).toFixed(2)} % on the first), median ${med(keep.map(i => T[j][i][0])).toFixed(2)}, the game's own ${mean(keep.map(i => T[j][i][2])).toFixed(3)}, draws ${mean(keep.map(i => T[j][i][5])).toFixed(1)}; all frames ${mean(T[j].map(q => q[0])).toFixed(3)}, longest ${Math.max(...T[j].map(q => q[0])).toFixed(0)}`); }); }
  console.log('page errors', S.map(s => s.errors.length).join(), S.map(s => s.errors[0] || '').join('').slice(0, 200)); for (const s of S) { await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
