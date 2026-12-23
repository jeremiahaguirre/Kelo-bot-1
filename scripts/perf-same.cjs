// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough)
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,stand,workshop,north,la,lastand] [frames=300] [copies=3]      (LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [A, B, LEVEL = 'high', AREAS = 'town,workshop,north', FRAMES = '300', COPIES = '3'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, mid = v => { v = v.slice().sort((a, b) => a - b); return mean(v.slice(v.length >> 2, v.length - (v.length >> 2))); }, mean = v => v.reduce((a, q) => a + q, 0) / v.length, pc = q => ((q - 1) * 100).toFixed(1) + ' %';
async function open(site, first) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc ' + (process.env.JSFLAGS ?? '')] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: true }); await page.addInitScript(CLOCK, 7);
  await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {} }, LEVEL);
  if (first) await page.addInitScript(first);
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.evaluate(async () => {
    const C = window.__clock; window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    let R = null, was = null; await C.idle();
    window.__hold1 = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    while (C.now < 60000) { window.__hold1(); await C.go(50); if (typeof renderer !== 'undefined' && renderer && renderer !== R) { R = renderer; was = R.render; R.render = () => { R.info.render.frame++; }; } }   // (no picture while it loads)
    if (!R) throw new Error('no game after the loading');
    window.__pictures = on => { R.render = on ? was : () => { R.info.render.frame++; }; };
    // (the clock stands between frames; within one it goes on as it really does: work that may take a part of a frame takes that part)
    let f0 = C.real(); performance.now = () => C.now + C.real() - f0;
    let draws = 0, tris = 0, solid = 0; window.__draw = n => { draws++; tris += n || 0; };
    for (const n of ['solidFrame', 'solidPlanFrame', 'solidYardFrame']) if (typeof window[n] === 'function') { const f = window[n], w = window[n] = function (...q) { const t = C.real(); try { return f.apply(this, q); } finally { solid += C.real() - t; } }; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }
    let row = null; const an = animateDiorama; animateDiorama = function (...a) { draws = tris = solid = 0; const t = C.real(); f0 = t; try { return an.apply(this, a); } finally { row = [C.real() - t, solid, draws, tris, keloGroup.position.x, keloGroup.position.z]; } };
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); f0 = C.real(); row = null; await C.go(step); if (row) out.push(row); else out.push([0, 0, 0, 0, 0, 0]); } return out; };
  });
  // (his rounds over the snow, js/scene.js pathSnowLook: 0.4 ms in every frame of ten seconds, then nothing for thirty. One build was in the middle of a
  // round for a whole measurement and the other was not: 2.6 % that nobody had made. Off in both; SNOW=1 leaves it on)
  if (!process.env.SNOW) await page.evaluate(() => { if (typeof pathSnowLook === 'function') keloFrameHooks.forEach(h => { if (h.fn === pathSnowLook) h.fn = () => {}; }); });
  return { srv, browser, page, errors };
}
// He walks: in the town to and fro between two spots, in a building from machine to machine; the camera is a visitor's there
async function begin(page, area) {
  // LA: he walks to and fro on the street between two shops, the camera stands over it
  // (lastand: the same place, and he stands)
  if (area === 'la' || area === 'lastand') {
    await page.evaluate(() => { window.__hold = null; clearInterval(window.__iv); window.__hold1 = () => {}; state.isPracticing = state.isBusy = false; (async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; while (!laTripTeleport()) await new Promise(r => setTimeout(r, 250)); })().catch(e => console.warn('la', e)); });
    for (let i = 0; i < 120 && await page.evaluate(() => typeof laTrip === 'undefined' || laTrip.phase !== 'la' || !laWorld); i++) await page.evaluate(() => { __pictures(false); return __frames(30, 50); });
    return page.evaluate(walk => { const ids = ['casaLuz', 'starLane'].filter(k => laWorld.places[k]); let i = 0; if (walk) (async () => { for (;;) { await laGoTo(ids[i = 1 - i], laWorld, { walkOnly: true }); await new Promise(r => setTimeout(r, 300)); } })().catch(e => console.warn('la walk', e)); window.__hold = { x: 12273, z: 40, dist: 30, pitch: 0.2, yaw: 0.7 }; const h = window.__hold, y0 = getAnalyticalGroundHeight(h.x, h.z);
      // (the camera really stands there: without this it flew after him, another way in each run, and the draws went from 200 to 900)
      if (!walk) { state.botPos = { x: h.x, z: h.z }; state.targetPos = { x: h.x, z: h.z }; }
      exploreCameraUpdate = () => { camera.position.set(h.x + Math.sin(h.yaw) * Math.cos(h.pitch) * h.dist, y0 + 2 + Math.sin(h.pitch) * h.dist, h.z + Math.cos(h.yaw) * Math.cos(h.pitch) * h.dist); controls.target.set(h.x, y0 + 2, h.z); camera.lookAt(h.x, y0 + 2, h.z); camera.updateMatrixWorld(); return true; }; return laTrip.phase + ' ' + ids; }, area === 'la');
  }
  // the town, and he stands at one and the same spot (with a walk of his own he took other stretches in one build than in the other)
  if (area === 'stand') { await holdArea(page, 'town'); return page.evaluate(() => { clearInterval(window.__iv); const P = { x: 17, z: 5 }; state.isBusy = true; state.riding = null; state.currentLocKey = 'custom'; state.botPos = { ...P }; state.targetPos = { ...P }; window.__iv = setInterval(() => { state.targetPos = { ...P }; }, 200); }); }
  // (f1, f2, f3, n1...: a visitor stands on that floor of the Workshop, he waits outside)
  if (/^(f|n)\d$/.test(area)) return page.evaluate(f => { window.__hold = null; clearInterval(window.__iv); buildWorkshop3D(); shopVisitStart(f); const w = workshopSite(), o = siteToWorld(w, w.outside.x, w.outside.z, 0), P = { x: o.x, z: o.z }; state.isBusy = true; state.riding = null; state.currentLocKey = 'custom'; state.botPos = { ...P }; state.targetPos = { ...P }; window.__iv = setInterval(() => { state.targetPos = { ...P }; }, 200); return f + ' ' + camera.position.toArray().map(v => v.toFixed(1)); }, area);
  if (area === 'town') { await holdArea(page, 'town'); return page.evaluate(() => { const E = [{ x: -14, z: 4 }, { x: 17, z: 5 }]; let i = 0; state.isBusy = true; state.currentLocKey = 'custom'; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); }); }
  return page.evaluate(north => {
    window.__hold = null; clearInterval(window.__iv); buildWorkshop3D(); shopVisitStart('f1');
    if (north) setTimeout(() => svTravel({ floor: 11, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 300), 1200);
    const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
    // (machines both builds have, by name: the list is the same in both or the draws say so)
    const keys = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === (north ? 'north' : 'shop') && (d.floor || 1) === 1).map(d => d.key).sort().slice(0, 6);
    const round = () => goIntoWorkshop({ title: 'A look round', stops: keys.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async () => { await new Promise(r => setTimeout(r, 300)); return true; } })) }).then(round, round); round();
    return keys.join(',');
  }, area === 'north');
}
// Both pages' main threads on one and the same core: a core with a busy neighbour made a build 5 % slower than itself
function pin() {
  const { execSync } = require('child_process');
  for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp ${process.env.CORE || 2} ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ }
}
function profile(L, frames) {
  const T = L.map(p => {   // name -> [with what it calls, by itself], in ms a frame, only what a frame does
    const N = new Map(p.nodes.map(n => [n.id, { ...n, ms: 0 }])), out = new Map(); p.samples.forEach((id, i) => { N.get(id).ms += (p.timeDeltas[i] || 0) / 1000; });
    const go = (n, on, in_) => { const f = n.callFrame.functionName || '(' + n.callFrame.lineNumber + ':' + n.callFrame.columnNumber + ')'; on = on || /^animateDiorama/.test(f); const first = on && !in_.has(f); if (first) in_.add(f); let sum = on ? n.ms : 0; for (const c of n.children || []) sum += go(N.get(c), on, in_); if (first) in_.delete(f); if (on) { const o = out.get(f) || out.set(f, [0, 0]).get(f); if (first) o[0] += sum; o[1] += n.ms; } return sum; };
    go(N.get(p.nodes[0].id), false, new Set()); return out; });
  const side = i => { const m = new Map(), l = T.filter((_, j) => j % 2 === i); l.forEach(t => t.forEach((v, k) => { const o = m.get(k) || m.set(k, [0, 0]).get(k); o[0] += v[0] / l.length / frames; o[1] += v[1] / l.length / frames; })); return m; }, a = side(0), b = side(1), Z = [0, 0];
  for (const j of [0, 1]) { const d = [...new Set([...a.keys(), ...b.keys()])].map(k => [k, (a.get(k) || Z)[j], (b.get(k) || Z)[j]]).sort((p, q) => (q[2] - q[1]) - (p[2] - p[1])), row = q => `${q[0]} ${q[1].toFixed(2)}>${q[2].toFixed(2)}`; console.log(j ? '  by themselves, more:' : '  with what they call, more:', d.slice(0, 45).map(row).join(', ')); console.log('    less:', d.slice(-15).reverse().map(row).join(', ')); }
}
(async () => {
  // (a build that broke off leaves the loose scripts and no bundle: it runs, and is slower than what anybody plays. So: one kelo.*.js and one
  // kelo-la.*.js in each, as many script files in the one as in the other, and the bundles' names on top of every result)
  const js = [A, B].map(d => require('fs').readdirSync(path.join(d, 'js')).filter(f => f.endsWith('.js'))), own = js.map(l => l.filter(f => /^kelo(-la)?\.[0-9a-f]+\.js$/.test(f)));
  [A, B].forEach((d, i) => console.log(`${'AB'[i]}: ${path.basename(path.resolve(d))}, ${own[i].join(' ')}, ${js[i].length} script files`));
  if (own.some(l => l.length !== 2) || js[0].length !== js[1].length) { console.error('NOT TWO FINISHED BUILDS: each needs its two bundles, and both the same number of script files'); process.exit(2); }
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000), N = +COPIES;
  // (several browsers of each build: one and the same build takes 1 to 2 % more or less in one browser than in the next)
  const S = await Promise.all(Array.from({ length: N * 2 }, (_, i) => open(i % 2 ? B : A, i % 2 ? process.env.PREB : process.env.PREA).then(async s => { const js = i % 2 ? process.env.INB : process.env.INA; if (js) await s.page.evaluate(js + '; 0'); return s; })));
  for (const area of AREAS.split(',')) {
    const said = await Promise.all(S.map(s => begin(s.page, area)));
    // (the town 15 s: for the first eight the Explore camera measures the roofs, js/explore.js, up to 2 ms a frame, and one build is done with it before the other)
    await Promise.all(S.map(s => s.page.evaluate(([n, st]) => (async () => { __pictures(false); await __frames(n, st); __pictures(true); await __frames(100, st); })(), [area === 'town' || area === 'stand' ? 900 : 500, STEP])));   // (he sets off; then the first pictures of a place, its shaders and shadows)
    if (process.env.LATER) await Promise.all(S.map(s => s.page.evaluate(([n, st]) => (async () => { for (let i = 0; i < n; i += 30) await __frames(30, st); })(), [+process.env.LATER, 1000 / 30])));   // (LATER=1200: 40 s more, pictures on, before it is measured)
    pin(); if (process.env.LOG) console.log(area, String(said[0]), 'ready', at(), 's');
    const P = process.env.PROF ? await Promise.all(S.map(async s => { const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); return c; })) : [];
    const got = S.map(() => []);
    for (let k = 0, turn = 0; k < +FRAMES; k += TURN, turn++) for (let j = 0; j < S.length; j++) { const i = (turn % 2 ? S.length - 1 - j : j) + (turn >> 1); got[i % S.length].push(...await S[i % S.length].page.evaluate(([n, st]) => window.__frames(n, st), [TURN, STEP])); }
    if (P.length) profile(await Promise.all(P.map(async c => { const r = (await c.send('Profiler.stop')).profile; await c.detach(); return r; })), +FRAMES);
    if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP + '-' + area + '.json', JSON.stringify(got.map((g, i) => ({ site: 'AB'[i % 2], rows: g.map(q => q.map(v => +v.toFixed(2))) }))));   // (each frame: ms, solid.js, draws, triangles, where he is)
    // (frame k in all of them: how much each is off their mean, then the middle half of that over all frames)
    const all = got[0].map((_, k) => mean(got.map(g => Math.log(g[k][0] || 1)))), each = got.map(g => mid(g.map((q, k) => Math.log(q[0] || 1) - all[k]))), side = i => each.filter((_, j) => j % 2 === i), sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const d = mean(side(1)) - mean(side(0)), err = Math.sqrt((sd(side(0)) ** 2 + sd(side(1)) ** 2) / N), g = [0, 1].map(i => got.filter((_, j) => j % 2 === i).flat()), c = (i, j) => med(g[i].map(q => q[j])), off = Math.max(...got.map(v => Math.max(...v.map((q, k) => Math.hypot(q[4] - got[0][k][4], q[5] - got[0][k][5])))));
    if (process.env.LOG) console.log('  each copy: A', side(0).map(v => pc(Math.exp(v))).join(', '), '| B', side(1).map(v => pc(Math.exp(v))).join(', '));
    if (Math.max(c(0, 3), c(1, 3)) > 2 * Math.min(c(0, 3), c(1, 3))) console.log(`${LEVEL} ${area}: NOT THE SAME PICTURE in both (triangles below), the numbers of this line say nothing`);
    console.log(`${LEVEL} ${area}: B against A ${pc(Math.exp(d))} (+/- ${(err * 100).toFixed(1)}); median ${c(0, 0).toFixed(2)} / ${c(1, 0).toFixed(2)} ms, mean ${mean(g[0].map(q => q[0])).toFixed(2)} / ${mean(g[1].map(q => q[0])).toFixed(2)}, worst ${g.map(v => Math.max(...v.map(q => q[0])).toFixed(0)).join(' / ')}; solid.js mean ${g.map(v => mean(v.map(q => q[1])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[1])).toFixed(1)).join(' / ')}; draws ${c(0, 2)} / ${c(1, 2)}, triangles ${Math.round(c(0, 3) / 1000)}k / ${Math.round(c(1, 3) / 1000)}k; he at most ${off.toFixed(2)} u apart`);
  }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${at()} s`);
  for (const s of S) { if (s.errors.length) console.log('page error:', s.errors[0].slice(0, 160)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
