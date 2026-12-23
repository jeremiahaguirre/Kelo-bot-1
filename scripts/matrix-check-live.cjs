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


// node scripts/matrix-check-live.cjs <site> <site> [level]: in every picture, at home, in LA and home again, everything that is drawn stands where its own numbers say, worked out from
// scratch; meanwhile vehicles come and go, what he carries, things hung into the scene and into a part of it for a moment, all to be right in the very next picture
(async () => { const s = await open(B); await s.page.evaluate('__pictures(true)');
  await s.page.evaluate(async () => { await ensureLaLoaded(); });
  await s.page.evaluate(() => { const R = window.__m = { pictures: 0, things: 0, wrong: 0, late: 0, turns: 0, who: {} }, a = new THREE.Matrix4(), M = new Map(); let expect = null;
    const note = (o, w) => { let r = o; while (r.parent && r.parent !== scene) r = r.parent; const k = w + ' ' + (o.name || o.type) + ' < ' + (r.name || Object.keys(r.userData)[0] || r.type); R.who[k] = (R.who[k] || 0) + 1; };
    const look = (o, up) => { if (!o.visible) return; const own = o.matrixWorldAutoUpdate === false || Object.prototype.hasOwnProperty.call(o, 'updateMatrixWorld') || o.updateMatrixWorld !== THREE.Object3D.prototype.updateMatrixWorld || o.isCamera || o.isLight; if (own) return;
      const m = o.matrixAutoUpdate ? new THREE.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix, w = up ? new THREE.Matrix4().multiplyMatrices(up, m) : m; R.things++; const x = w.elements, y = o.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(x[i] - y[i]) > 1e-4) { R.wrong++; note(o, 'wrong'); return; }
      for (const c of o.children) look(c, w); };
    // right after three.js has brought everything up to date and before a picture's own hooks move on: at the end of the scene's own round
    const was = THREE.Object3D.prototype.updateMatrixWorld; let n = 0;
    const outer = renderer.render; let full = null; R.missing = 0; R.first = {}; renderer.render = function (sc, cam) { if (sc === scene) full = scene.children.slice(); return outer.apply(this, arguments); };
    let phase = '';
    scene.updateMatrixWorld = function (f) { was.call(this, f); R.all = (R.all || 0) + 1;
      // (nothing that belongs into this picture left out: at home the whole scene, in LA whatever has something to do with it)
      if (full && this.children !== full) { const on = new Set(this.children), la = camera.layers.mask === 1 << LA_LAYER; for (const o of full) if (!on.has(o) && o.parent === scene && (!la || homeAwayNeeded(o))) { R.missing++; note(o, 'missing ' + laTrip.phase); } }
      if (laTrip.phase !== phase) { phase = laTrip.phase; R.first[phase] = (R.first[phase] || 0) + 1; } else if (++n % (laTrip.phase === 'la' || laTrip.phase === 'home' ? 6 : 2) && !expect) return; R.pictures++; this.children.forEach(c => look(c, this.matrixWorld)); if (expect) { const e = expect; expect = null; if (!e()) { R.late++; } } };
    const far = o => o.matrixWorld.elements[12]; let k = 0; const extra = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()); if (typeof LA_LAYER !== 'undefined') extra.layers.enable(LA_LAYER);
    window.__stir = () => { const v = ++k, hosts = [scene, keloGroup, scene.children.find(o => o.isGroup && o.children.length > 40 && (laTrip.phase !== 'la' || o.layers.mask & 32 || homeAwayNeeded(o)))].filter(Boolean), h = hosts[v % hosts.length]; R.turns++;
      if (v % 2) { extra.position.set(v, 1, 2); h.add(extra); h.updateWorldMatrix(true, false); const want = extra.position.clone().applyMatrix4(h.matrixWorld).x; expect = () => Math.abs(far(extra) - extra.position.clone().applyMatrix4(h.matrixWorld).x) < 1e-3; } else if (extra.parent) extra.parent.remove(extra); };
  });
  const run = async (what, n) => { for (let i = 0; i < n; i++) await s.page.evaluate(async i => { __stir(); if (i % 8 === 3 && laTrip.phase !== 'la') { const v = registerVehicle('A pickup truck'); renderVehicles3D(); window.__pv = v; } if (i % 8 === 6 && window.__pv) { state.vehicles = state.vehicles.filter(q => q !== window.__pv); renderVehicles3D(); } await __frames(12, 1000 / 30); }, i); console.log(what, JSON.stringify(await s.page.evaluate('__m')).slice(0, 700)); };
  const tell = async what => console.log(what, JSON.stringify(await s.page.evaluate('({ ...__m, carries: Boolean(carriedObject && carriedObject.visible), phase: laTrip.phase })')).slice(0, 900));
  const until = async (phase, most) => { for (let i = 0; i < most && await s.page.evaluate('laTrip.phase') !== phase; i++) await s.page.evaluate(() => __frames(30, 1000 / 30)); await tell('till ' + phase); };
  await run('home', 60);
  // there by train as he does it, a shop's doors in LA, and home again by train
  await s.page.evaluate(() => { window.__hold1 = () => {}; clearInterval(window.__iv); state.isPracticing = state.isBusy = false; laSetUnlocked(true, 'test'); laLife = async () => {}; window.__trip = 'none'; (async () => { for (let i = 0; i < 200 && laTrip.phase === 'home'; i++) { state.isPracticing = state.isBusy = false; const r = await laTripStart('check'); __trip = 'there ' + r; if (!r) await new Promise(q => setTimeout(q, 500)); } })().catch(e => { __trip = 'error ' + e.message; }); });
  await until('la', 900); console.log('   ', await s.page.evaluate('__trip'));
  await s.page.evaluate(() => { const ids = ['casaLuz', 'starLane'].filter(k => laWorld.places[k]); window.__walk = 0; (async () => { for (let i = 0; i < 6; i++) { await laGoTo(ids[i % 2], laWorld, {}); __walk++; } })().catch(e => { __walk = 'error ' + e.message; }); });
  // (a door that swings: the parts of LA that turned; what he carries: the game's own carrying, js/animations.js)
  await s.page.evaluate(() => { window.__doors = new Set(); window.__carried = 0; const see = () => { (laWorld && laWorld.polDoors || []).forEach((D, i) => { const o = D.getOpen(); if (o > 0 && o < 1) __doors.add(i); }); if (typeof carriedObject !== 'undefined' && carriedObject && carriedObject.visible && carriedObject.children.length) __carried++; }; let k = 0; keloFrameHooks.push({ fn: () => { if (++k % 5 === 0) see(); } }); });
  await s.page.evaluate(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), new THREE.MeshStandardMaterial({ color: 0xaa7744 })), g = new THREE.Group(); g.add(m); g.traverse(o => o.layers.enable(LA_LAYER)); setCarriedObject(g, 600000); });
  for (let i = 0; i < 12 && await s.page.evaluate('typeof __walk === "number" && __walk < 4'); i++) { await run('LA', 60); console.log('    shops', await s.page.evaluate('__walk'), 'doors that moved', await s.page.evaluate('__doors.size'), 'pictures with something carried', await s.page.evaluate('__carried')); }
  await s.page.evaluate(() => { __trip = 'none'; laTripReturn().then(r => { __trip = 'back ' + r; }, e => { __trip = 'error ' + e.message; }); });
  await until('home', 900); console.log('   ', await s.page.evaluate('__trip')); await run('home again', 60);
  console.log('page errors', s.errors.length, s.errors[0] || ''); await s.browser.close(); s.srv.close(); })().catch(e => { console.error(e); process.exit(1); });
