// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough)
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,stand,workshop,north,la,lastand] [frames=300] [copies=3]      (LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [A, LEVEL = 'high', AREAS = 'f1,n1'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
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

// node scripts/paint-pair.cjs <site> [high|fast] [f1,n1]: the words painted on a floor, drawn joined (js/picturebatch.js) and each by itself, in one page, the same picture: from
// above, aslant and low over the floor at each of them. How many pixels differ; OUT=folder: the worst pair as a picture
(async () => { const s = await open(A), fs = require('fs'); for (const area of AREAS.split(',')) { console.log(area, await begin(s.page, area));
  await s.page.evaluate(async st => { __pictures(true); await __frames(900, st); }, 1000 / 30);
  const r = await s.page.evaluate(async () => { const keep = exploreCameraUpdate, words = []; scene.traverse(o => { if (o.isMesh && o.material && o.material.name === 'floorPaint') { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) words.push(o); } });
    const pix = () => { const g = renderer.getContext(), w = g.drawingBufferWidth, h = g.drawingBufferHeight, a = new Uint8Array(w * h * 4); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return { a, w, h }; }, shot = off => { window.KELO_PICTURE_BATCH_OFF = off; const root = pictureBatch.root, was = root.visible; root.visible = !off; __nodraw = false; renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); const p = pix(); __nodraw = true; root.visible = was; window.KELO_PICTURE_BATCH_OFF = false; return p; };
    const url = p => { const cv = document.createElement('canvas'); cv.width = p.w; cv.height = p.h; const c = cv.getContext('2d'), im = c.createImageData(p.w, p.h); for (let y = 0; y < p.h; y++) im.data.set(p.a.subarray((p.h - 1 - y) * p.w * 4, (p.h - y) * p.w * 4), y * p.w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; c.putImageData(im, 0, 0); return cv.toDataURL('image/jpeg', 0.9); };
    const out = { words: words.length, joined: 0, views: 0, worst: { n: -1 }, all: [] }; for (const o of words.filter((_, i) => i % Math.ceil(words.length / 8) === 0)) { const at = o.getWorldPosition(new THREE.Vector3());
      for (const [dx, dy, dz] of [[0.3, 3, 0.8], [1.5, 1.6, 2.5], [-3.5, 0.5, 3]]) { exploreCameraUpdate = () => { camera.position.set(at.x + dx, at.y + dy, at.z + dz); controls.target.copy(at); camera.lookAt(at); camera.updateMatrixWorld(); return true; }; await __frames(3, 1000 / 30);
        const b = shot(false), r0 = o.layers.picturePart, on = Boolean(r0 && r0.on && r0.batch.ready); const a = shot(true); let n = 0, n8 = 0, max = 0; for (let i = 0; i < a.a.length; i += 4) { const d = Math.max(Math.abs(a.a[i] - b.a[i]), Math.abs(a.a[i + 1] - b.a[i + 1]), Math.abs(a.a[i + 2] - b.a[i + 2])); if (d) n++; if (d > 8) n8++; if (d > max) max = d; }
        out.views++; if (on) out.joined++; out.all.push(n8); if (n8 > out.worst.n) out.worst = { n: n8, any: n, max, text: o.userData.signText, view: [dx, dy, dz], a: url(a), b: url(b) }; } }
    exploreCameraUpdate = keep; return out; });
  if (process.env.OUT && r.worst.a) { fs.writeFileSync(`${process.env.OUT}/paint-${LEVEL}-${area}-each.jpg`, Buffer.from(r.worst.a.split(',')[1], 'base64')); fs.writeFileSync(`${process.env.OUT}/paint-${LEVEL}-${area}-joined.jpg`, Buffer.from(r.worst.b.split(',')[1], 'base64')); } delete r.worst.a; delete r.worst.b;
  console.log(`${LEVEL} ${area}: ${r.words} words, ${r.views} views, joined in ${r.joined}; pixels off by more than 8 of 255: ${r.all.join(' ')}; worst ${JSON.stringify(r.worst)}`); if (r.words && !r.joined) console.log('   NOTHING WAS JOINED: this says nothing'); }
  console.log('page errors', s.errors.length, s.errors[0] || ''); await s.browser.close(); s.srv.close(); })().catch(e => { console.error(e); process.exit(1); });
