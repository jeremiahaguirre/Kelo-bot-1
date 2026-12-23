// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough)
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,stand,workshop,north,la,lastand] [frames=300] [copies=3]      (LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [A, B, LEVEL = 'high'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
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

(async () => { const fs = require('fs'), OUT = process.env.OUT;
  for (const [mode, site] of [['off', B], ['off', A]]) { const s = await open(site), name = path.basename(site) + '-' + mode;
    if (mode === 'on') await s.page.evaluate('(() => { const p = __pictures; __pictures = () => p(true); __pictures(true); })()');
    console.log('== ' + name, await begin(s.page, 'la'));
    const look = async k => { const r = await s.page.evaluate(async () => { const f = (await __frames(1, 1000 / 60))[0]; window.__nodraw = false; renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); renderer.render(scene, camera); window.__nodraw = true;
      const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const c = cv.getContext('2d'), im = c.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(a.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; c.putImageData(im, 0, 0);
      let shown = 0, hid = 0; const why = {}; scene.traverse(o => { if (o.isMesh && (o.layers.mask & 32)) { let v = true, q = o; for (; q; q = q.parent) if (!q.visible) { v = false; break; } if (v) shown++; else { hid++; const n = q && (q.name || q.type) || ''; why[n] = (why[n] || 0) + 1; } } });
      return { f, shown, hid, why: Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 4), cam: camera.position.toArray().map(v => +v.toFixed(1)), dark: typeof steadyLightsInTheDark === 'function' && steadyLightsInTheDark(), png: cv.toDataURL('image/jpeg', 0.85) }; });
      fs.writeFileSync(`${OUT}/lapic-${name}-${k}.jpg`, Buffer.from(r.png.split(',')[1], 'base64')); delete r.png; console.log(name, k, JSON.stringify(r)); };
    if (mode === 'off') { await s.page.evaluate(st => (async () => { __pictures(false); await __frames(500, st); __pictures(true); await __frames(100, st); })(), STEP); }
    let at = 0; for (const k of [0, 300]) { await s.page.evaluate(([n, st]) => __frames(n, st), [Math.max(1, k - at), STEP]); at = k; await look(k); }
    console.log('errors', s.errors.length); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
