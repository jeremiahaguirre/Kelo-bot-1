// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,workshop,north] [frames=300] [copies=3]      (LOG=1: each copy by itself)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [A, B, LEVEL = 'high', AREAS = 'town,workshop,north', FRAMES = '300', COPIES = '3'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, mid = v => { v = v.slice().sort((a, b) => a - b); return mean(v.slice(v.length >> 2, v.length - (v.length >> 2))); }, mean = v => v.reduce((a, q) => a + q, 0) / v.length, pc = q => ((q - 1) * 100).toFixed(1) + ' %';
async function open(site) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc ' + (process.env.JSFLAGS ?? '')] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: true }); await page.addInitScript(CLOCK, 7);
  await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {} }, LEVEL);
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
  return { srv, browser, page, errors };
}
// He walks: in the town to and fro between two spots, in a building from machine to machine; the camera is a visitor's there
async function begin(page, area) {
  if (area === 'town') { await holdArea(page, 'town'); return page.evaluate(() => { const E = [{ x: -14, z: 4 }, { x: 17, z: 5 }]; let i = 0; state.isBusy = true; state.currentLocKey = 'custom'; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); }); }
  if (area === 'la') return page.evaluate(async () => {
    const C = window.__clock; window.__hold = null; clearInterval(window.__iv); let ready = false, bad = null; const laTrip_in = () => typeof laTrip !== "undefined" && laTrip.phase === "la";
    
    (async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 200 && laTripTeleport() === false; i++) await new Promise(r => setTimeout(r, 100)); for (let i = 0; i < 300 && laTrip.phase !== "la"; i++) await new Promise(r => setTimeout(r, 100)); if (laTrip.phase !== "la" || !laWorld) throw new Error('no way into LA'); for (let i = 0; i < 300 && !(laWorld.crowd && laWorld.crowd.people && laWorld.crowd.people.length); i++) await new Promise(r => setTimeout(r, 100)); ready = true; })().catch(e => { bad = String(e); ready = true; });
    window.__pictures(false); state.isPracticing = state.isBusy = false; for (let i = 0; i < 4000 && !ready; i++) { if (laTrip_in()) window.__hold1(); else state.isPracticing = false; await C.go(50); } window.__pictures(true);
    if (bad || !laWorld) throw new Error(bad || 'LA not there');
    const ids = Object.keys(laWorld.places).filter(k => /^(sunsetThreads|brightByte|cafe|bank)$/.test(k)); let i = 0;
    const put = id => { const p = laWorld.places[id]; indoorTrip.pos.x = LA_ORIGIN.x + p.door.x; indoorTrip.pos.z = LA_ORIGIN.z + p.door.z; indoorTrip.pos.y = p.door.y !== undefined ? p.door.y : LA_CURB; laLifeNow.at = id; }; put(ids[0]);
    const round = () => { i = (i + 1) % ids.length; laGoTo(ids[i], laWorld, { walkOnly: true }).then(round, round); }; round();
    return ids.join(',') + ' people ' + laWorld.crowd.people.length;
  });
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
(async () => {
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000), N = +COPIES;
  // (several browsers of each build: one and the same build takes 1 to 2 % more or less in one browser than in the next)
  const S = await Promise.all(Array.from({ length: N * 2 }, (_, i) => open(i % 2 ? B : A)));
  for (const area of AREAS.split(',')) {
    const said = await Promise.all(S.map(s => begin(s.page, area)));
    await Promise.all(S.map(s => s.page.evaluate(([n, st]) => (async () => { __pictures(false); await __frames(n, st); __pictures(true); await __frames(100, st); })(), [area === 'town' ? 100 : 500, STEP])));   // (he sets off; then the first pictures of a place, its shaders and shadows)
    pin(); if (process.env.LOG) console.log(area, String(said[0]), 'ready', at(), 's');
    const got = S.map(() => []);
    for (let k = 0, turn = 0; k < +FRAMES; k += TURN, turn++) for (let j = 0; j < S.length; j++) { const i = (turn % 2 ? S.length - 1 - j : j) + (turn >> 1); got[i % S.length].push(...await S[i % S.length].page.evaluate(([n, st]) => window.__frames(n, st), [TURN, STEP])); }
    // (frame k in all of them: how much each is off their mean, then the middle half of that over all frames)
    const all = got[0].map((_, k) => mean(got.map(g => Math.log(g[k][0] || 1)))), each = got.map(g => mid(g.map((q, k) => Math.log(q[0] || 1) - all[k]))), side = i => each.filter((_, j) => j % 2 === i), sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const d = mean(side(1)) - mean(side(0)), err = Math.sqrt((sd(side(0)) ** 2 + sd(side(1)) ** 2) / N), g = [0, 1].map(i => got.filter((_, j) => j % 2 === i).flat()), c = (i, j) => med(g[i].map(q => q[j])), off = Math.max(...got.map(v => Math.max(...v.map((q, k) => Math.hypot(q[4] - got[0][k][4], q[5] - got[0][k][5])))));
    if (process.env.LOG) console.log('  each copy: A', side(0).map(v => pc(Math.exp(v))).join(', '), '| B', side(1).map(v => pc(Math.exp(v))).join(', '));
    console.log(`${LEVEL} ${area}: B against A ${pc(Math.exp(d))} (+/- ${(err * 100).toFixed(1)}); median ${c(0, 0).toFixed(2)} / ${c(1, 0).toFixed(2)} ms, mean ${mean(g[0].map(q => q[0])).toFixed(2)} / ${mean(g[1].map(q => q[0])).toFixed(2)}, worst ${g.map(v => Math.max(...v.map(q => q[0])).toFixed(0)).join(' / ')}; solid.js mean ${g.map(v => mean(v.map(q => q[1])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[1])).toFixed(1)).join(' / ')}; draws ${c(0, 2)} / ${c(1, 2)}, triangles ${Math.round(c(0, 3) / 1000)}k / ${Math.round(c(1, 3) / 1000)}k; he at most ${off.toFixed(2)} u apart`);
  }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${at()} s`);
  for (const s of S) { if (s.errors.length) console.log('page error:', s.errors[0].slice(0, 160)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
