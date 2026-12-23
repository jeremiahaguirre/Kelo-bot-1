// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough)
// SAVEA, SAVEB: a save (farm-saves.cjs) loaded in A or B; areas then: yard (from above the yard, he walks), field (the tractor works a strip, from above it: OP=spray)
//   node perf-same-farm.cjs <siteA> <siteB> [high|balanced|fast] [town,workshop,north] [frames=300] [copies=3]      (LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs'), { farmMade } = require('../../../scripts/solid-parts-out.cjs');
const [A, B, LEVEL = 'high', AREAS = 'farm', FRAMES = '300', COPIES = '3'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, mid = v => { v = v.slice().sort((a, b) => a - b); return mean(v.slice(v.length >> 2, v.length - (v.length >> 2))); }, mean = v => v.reduce((a, q) => a + q, 0) / v.length, pc = q => ((q - 1) * 100).toFixed(1) + ' %';
async function open(site, first, save) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc ' + (process.env.JSFLAGS ?? '')] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: true }); await page.addInitScript(CLOCK, 7);
  if (save) await page.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); }, JSON.parse(require('fs').readFileSync(save, 'utf8')));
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
    let row = null; const an = animateDiorama; animateDiorama = function (...a) { draws = tris = solid = 0; const t = C.real(); f0 = t; try { return an.apply(this, a); } finally { row = [C.real() - t, solid, draws, tris, keloGroup.position.x, keloGroup.position.z, window.__see ? window.__see() : 0]; } };
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); f0 = C.real(); row = null; await C.go(step); if (row) out.push(row); else out.push([0, 0, 0, 0, 0, 0]); } return out; };
  });
  return { srv, browser, page, errors };
}
// He walks: in the town to and fro between two spots, in a building from machine to machine; the camera is a visitor's there
async function begin(page, area) {
  // the east farm finished, at the level the build's own survey gives it (2.9 on main), its animals and machines; he walks the field road to and fro, the camera over the yard
  if (area === 'farm') { await holdArea(page, 'farm'); return page.evaluate(made => {
    new Function('arg', 'wait', 'return (async () => { ' + made + ' })()')({ site: 'east' }, ms => new Promise(r => setTimeout(r, ms))).then(() => {
      const E = [farmWorld(74, 16), farmWorld(74, 70)], e = farmWorld(84, 0), c = farmWorld(40, 60); let i = 0; window.__hold = { ...window.__hold, eye: [e.x, farmSiteY() + 22, e.z + 14], at: [c.x, farmSiteY(), c.z] };
      state.isBusy = true; state.currentLocKey = 'custom'; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); });
    return 'farm'; }, farmMade.replace(/F\.site = \{[^;]*;/, 'F.site = null; F.site = { ...site, y: farmSurveySite(site).y };')); }
  if (area === 'yard' || area === 'field') { await holdArea(page, 'farm'); return page.evaluate(([area, op]) => {
    ensureCalendar().startDayOfYear = 190; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; };   // (summer, by day)
    const F = farmState(), e = area === 'yard' ? farmWorld(84, 0) : farmWorld(70, 120), c = area === 'yard' ? farmWorld(40, 60) : farmWorld(40, 170); clearInterval(window.__iv);
    window.__hold = { ...window.__hold, eye: [e.x, farmSiteY() + 22, e.z + (area === 'yard' ? 14 : 0)], at: [c.x, farmSiteY(), c.z] }; state.isBusy = true; state.currentLocKey = 'custom'; state.health = state.fullness = 100;
    if (area === 'yard') { const E = [farmWorld(74, 16), farmWorld(74, 70)]; let i = 0; state.riding = null; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); return 'yard ' + F.site.id; }
    // (he sits in it at a strip in the middle of the field, the tool on, and works to and fro, strip after strip)
    const f = F.fields[0], v = farmMachineOf('tractor'), n = farmStrips(f, op), i0 = n >> 1, z = i => Math.max(f.z0 + 2, Math.min(f.z1 - 2, farmStripZ(f, n, i))), O = FARM_OPS[op];
    for (const k in FARM_IMPLEMENTS) F.owned[k] = true; for (const k in FARM_SUPPLIES) F.stock[k] = Math.max(5000, F.stock[k] || 0); v.fuel = 95; v.wear = 0; farmWeatherWait = () => null;
    f.op = { key: op, at: Date.now(), n, done: Array.from({ length: n }, (_, i) => (i < i0 ? 1 : 0)) }; F.hitch = { vid: v.id, impl: O.impl }; farmRenderImplements();
    v.x = f.x0 + 34; v.z = z(i0); v.rotY = 0; state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.botRotY = Math.PI / 2; state.riding = null; renderVehicles3D();
    farmImplState.working = O.impl; const a = { x: v.x, z: v.z }, b = { x: f.x1 - 34, z: v.z }, watch = setInterval(() => farmStripWatch(f, op, i0, { x: f.x0 }, { x: f.x1 }), 600);
    keloGroup.position.x = v.x; keloGroup.position.z = v.z; keloSimSnap(); { const m = vehicleMeshes[v.id]; m.position.x = v.x; m.position.z = v.z; m.rotation.y = 0; }   // (the picture of him is there at once; seen from the north: the combine has another bay in the trial, by the field road, and is in no picture so)
    Object.assign(window.__hold, { eye: [v.x + 25, farmSiteY() + 18, v.z - 38], at: [v.x + 25, farmSiteY(), v.z] });
    window.__see = () => [state.botPos.x, state.botPos.z, state.targetPos.x, state.targetPos.z].map(q => q.toFixed(1)).join(',') + ' ' + (state.riding === v.id) + ' ' + (manState.traj ? manState.traj.length : '-') + ' ' + state.ridingSpeed.toFixed(2);
    window.__ways = 0; (async () => { await new Promise(r => setTimeout(r, 1500)); state.botPos = { x: v.x, z: v.z }; state.targetPos = { ...state.botPos }; state.botRotY = Math.PI / 2; state.riding = v.id; state.ridingMode = 'land'; for (;;) { farmImplState.strip = { end: b, vehicle: v.id }; farmImplState.working = O.impl; await farmDrive(v, b, farmPassSpeed({ x0: f.x0, x1: f.x1 }, farmPassMs(f, op), vehicleTypeFor(v.name).speed), 300000); window.__ways++; await new Promise(r => setTimeout(r, 5000)); } })();
    return 'field ' + F.site.id + ' ' + op + ' ' + (b.x - a.x).toFixed(0) + ' u, winter ' + (typeof isWinter === 'function' ? isWinter() : '?'); }, [area, process.env.OP || 'spray']); }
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
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000), N = +COPIES;
  // (several browsers of each build: one and the same build takes 1 to 2 % more or less in one browser than in the next)
  const S = await Promise.all(Array.from({ length: N * 2 }, (_, i) => open(i % 2 ? B : A, i % 2 ? process.env.PREB : process.env.PREA, i % 2 ? process.env.SAVEB : process.env.SAVEA).then(async s => { const js = i % 2 ? process.env.INB : process.env.INA; if (js) await s.page.evaluate(js + '; 0'); return s; })));
  for (const area of AREAS.split(',')) {
    const said = await Promise.all(S.map(s => begin(s.page, area)));
    await Promise.all(S.map(s => s.page.evaluate(([n, st]) => (async () => { __pictures(false); window.__warm = await __frames(n, st); __pictures(true); await __frames(100, st); })(), [area === 'town' ? 100 : area === 'field' ? 300 : 500, STEP])));   // (he sets off; then the first pictures of a place, its shaders and shadows)
    pin(); if (process.env.LOG) console.log(area, String(said[0]), 'ready', at(), 's');
    const P = process.env.PROF ? await Promise.all(S.map(async s => { const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); return c; })) : [];
    const got = S.map(() => []);
    for (let k = 0, turn = 0; k < +FRAMES; k += TURN, turn++) for (let j = 0; j < S.length; j++) { const i = (turn % 2 ? S.length - 1 - j : j) + (turn >> 1); got[i % S.length].push(...await S[i % S.length].page.evaluate(([n, st]) => window.__frames(n, st), [TURN, STEP])); }
    if (P.length) profile(await Promise.all(P.map(async c => { const r = (await c.send('Profiler.stop')).profile; await c.detach(); return r; })), +FRAMES);
    // (frame k in all of them: how much each is off their mean, then the middle half of that over all frames)
    const all = got[0].map((_, k) => mean(got.map(g => Math.log(g[k][0] || 1)))), each = got.map(g => mid(g.map((q, k) => Math.log(q[0] || 1) - all[k]))), side = i => each.filter((_, j) => j % 2 === i), sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const d = mean(side(1)) - mean(side(0)), err = Math.sqrt((sd(side(0)) ** 2 + sd(side(1)) ** 2) / N), g = [0, 1].map(i => got.filter((_, j) => j % 2 === i).flat()), c = (i, j) => med(g[i].map(q => q[j])), off = Math.max(...got.map(v => Math.max(...v.map((q, k) => Math.hypot(q[4] - got[0][k][4], q[5] - got[0][k][5])))));
    if (process.env.WAY) for (const j of [0, 1]) { console.log('  way ' + 'AB'[j], await S[j].page.evaluate(() => __warm.filter((_, k) => k % 60 === 0).map(q => q[4].toFixed(1) + ',' + q[5].toFixed(1)).join(' | ') + ' ways ' + window.__ways + ' speed ' + state.ridingSpeed + ' log ' + JSON.stringify(drvLog.slice(-4))), '|', got[j].filter((_, k) => k % 20 === 0).map(q => q[4].toFixed(0) + ',' + q[5].toFixed(0)).join(' ')); fs.writeFileSync(`${process.env.WAY}-${area}-${'AB'[j]}.png`, Buffer.from((await S[j].page.evaluate(() => { __nodraw = false; renderer.render(scene, camera); return renderer.domElement.toDataURL('image/png'); })).split(',')[1], 'base64')); }
    if (process.env.DRAWN) { const L = await Promise.all([0, 1].map(j => S[j].page.evaluate(async st => { const n = {}, f = renderer.renderBufferDirect; renderer.renderBufferDirect = function (cam, sc, g, m, o) { let q = o, c = []; while (q && q !== scene) { if (q.name || !q.parent || q.parent === scene) c.push(q.name || q.type); q = q.parent; } const k = (cam === camera ? '' : 'shadow ') + c.slice(-3).join('<').replace(/[0-9]+/g, '#'); n[k] = (n[k] || 0) + 1; return f.apply(this, arguments); }; await __frames(4, st); renderer.renderBufferDirect = f; return n; }, STEP)));   // (what is drawn more or less often, a frame)
      const d = [...new Set([...Object.keys(L[0]), ...Object.keys(L[1])])].map(k => [k, (L[0][k] || 0) / 4, (L[1][k] || 0) / 4]).filter(q => Math.abs(q[2] - q[1]) > 0.9).sort((p, q) => q[2] - q[1] - p[2] + p[1]); console.log(d.map(q => `${q[1]}>${q[2]} ${q[0]}`).join('\n')); }
    if (process.env.LOG) console.log('  each copy: A', side(0).map(v => pc(Math.exp(v))).join(', '), '| B', side(1).map(v => pc(Math.exp(v))).join(', '));
    console.log(`${LEVEL} ${area}: B against A ${pc(Math.exp(d))} (+/- ${(err * 100).toFixed(1)}); median ${c(0, 0).toFixed(2)} / ${c(1, 0).toFixed(2)} ms, mean ${mean(g[0].map(q => q[0])).toFixed(2)} / ${mean(g[1].map(q => q[0])).toFixed(2)}, worst ${g.map(v => Math.max(...v.map(q => q[0])).toFixed(0)).join(' / ')}; solid.js mean ${g.map(v => mean(v.map(q => q[1])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[1])).toFixed(1)).join(' / ')}; draws ${c(0, 2)} / ${c(1, 2)}, triangles ${Math.round(c(0, 3) / 1000)}k / ${Math.round(c(1, 3) / 1000)}k; he at most ${off.toFixed(2)} u apart, went ${Math.hypot(got[0].at(-1)[4] - got[0][0][4], got[0].at(-1)[5] - got[0][0][5]).toFixed(1)} / ${Math.hypot(got[1].at(-1)[4] - got[1][0][4], got[1].at(-1)[5] - got[1][0][5]).toFixed(1)}`);
  }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${at()} s`);
  for (const s of S) { if (s.errors.length) console.log('page error:', s.errors[0].slice(0, 160)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
