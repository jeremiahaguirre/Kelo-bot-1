// Which of two built sites takes longer for a frame, to about 1 %: both on the checker's clock (scripts/solid-check.cjs CLOCK), he does the same walk, the camera
// stands still, frame k of one against frame k of the other, several browsers of each, 2 frames in turn, one working at a time (nothing else may run). Give it a build against itself first.
// PROF=1: which functions take more of a frame in B than in A, with all they call and by themselves, ms a frame (copies 1 is enough); PROF_ONLY='fcam|exploreArm': only those names, one a line
// by_<building>: he goes on a rail (his own walking step runs, then he is put where frame k has him), so frame k is the same place in both builds; NORAIL=1: he walks freely
// REPL=<folder>: after the first area both stay open; <name>.js put there is run on each page ({A, B} of what it says in <name>.out), time.js: {"a": js, "b": js, "on": "A"|"B", "n": 60, "off": js}: the same page with a and with b in turn; end.js ends it
//   node scripts/perf-same.cjs <siteA> <siteB> [high|balanced|fast] [town,townrail,yard,workshop,workshop2,north,north3,farm,quarry,house,barnyard,barnside,barnin,by_<building>,in_<building>,meadow,wild,houseyard,housefield,kitchen,mudroom,living,bathroom,desk,bedroom,farmfield,street,beach,station,spot,studio,backlot,drive,seat1..seat4] [frames=300] [copies=3]      (REST=3600: frames without a picture before he sets off, the land's map is still being made in the first 45 s; LOG=1: each copy by itself; INA='js', INB='js': run in the page of A or B first, to switch something off; PREA, PREB: before the game loads)
const path = require('path'), { chromium } = require('playwright'), { serve, glCounts, holdArea } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [A, B, LEVEL = 'high', AREAS = 'town,workshop,north', FRAMES = '300', COPIES = '3'] = process.argv.slice(2), TURN = +(process.env.TURN || 2), STEP = 1000 / 60;
require('./perf-lib.cjs').levelOf(LEVEL);   // (an unknown name is refused, not played as balanced)
const med = v => { v = v.slice().sort((a, b) => a - b); return v[v.length >> 1]; }, mid = v => { v = v.slice().sort((a, b) => a - b); return mean(v.slice(v.length >> 2, v.length - (v.length >> 2))); }, mean = v => v.reduce((a, q) => a + q, 0) / v.length, pc = q => ((q - 1) * 100).toFixed(1) + ' %';
const LA_EYES = { street: [[0, 14, 3], [-60, 12, 2]], beach: [[-250, 40, 4], [-200, 0, 3]], station: [[222, 152, 8], [280, 128, 5]] };
// EYE='x,y,z,tx,ty,tz' (LA's own numbers, y over its ground): area spot is LA seen from there. TELL=1: where the lens and he are, in those numbers
if (process.env.EYE) { const e = process.env.EYE.split(',').map(Number); LA_EYES.spot = [[e[0], e[2], e[1]], [e[3], e[5], e[4]]]; }
// HOUR=22: that hour of the day all along
const DOY = process.env.DOY && `if (typeof ensureCalendar === 'function') ensureCalendar().startDayOfYear = ${+process.env.DOY}`;   // DOY=180: that day of the year (180 summer, 20 winter); without it the day of the clock, 22 December, snow
const HOUR = process.env.HOUR && `{ window.__hourSet = true; const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments), h = ${+process.env.HOUR}; return { ...r, hour: h, isNight: h < 6 || h > 20.5 }; }; }`;
async function open(site, first) {
  const srv = await serve(path.resolve(site), { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch({ args: ['--js-flags=--expose-gc ' + (process.env.JSFLAGS ?? '')] }), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: true }); await page.addInitScript(CLOCK, 7);
  await page.addInitScript(l => { try { localStorage.setItem('kelo-graphics', l); localStorage.setItem('kelo1_perf_level', 'high'); } catch (e) {} }, LEVEL);
  if (first) await page.addInitScript(first);
  if (process.env.SAVE) await page.addInitScript(s => { for (const k in s) if (k !== 'kelo-graphics') localStorage.setItem(k, s[k]); }, JSON.parse(require('fs').readFileSync(process.env.SAVE)));   // (SAVE=<a game's localStorage as json>: played on from there)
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
    // (__lens: the near edge of the camera's picture; it is 45 degrees wide out of doors. The follow camera makes it 56 in a room and lets it back slowly: taken over in the middle of that, one build
    // was measured at 45 and the other at 56, a fifth more of the world in the picture, 2026-12-25)
    let draws = 0, tris = 0, solid = 0, cam = 0; { const f = exploreCameraUpdate; exploreCameraUpdate = function (...q) { const t = C.real(); try { return f.apply(this, q); } finally { cam += C.real() - t; } }; }   // (cam: the follow camera's own part, on play_ only)
    window.__draw = n => { draws++; tris += n || 0; };
    for (const n of ['solidFrame', 'solidPlanFrame', 'solidYardFrame']) if (typeof window[n] === 'function') { const f = window[n], w = window[n] = function (...q) { const t = C.real(); try { return f.apply(this, q); } finally { solid += C.real() - t; } }; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = w; }); }
    let row = null; const an = animateDiorama; animateDiorama = function (...a) { draws = tris = solid = cam = 0; const t = C.real(); f0 = t; try { return an.apply(this, a); } finally { if (window.__drawn) { const g = renderer.getContext(), p = new Uint8Array(4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); } row = [C.real() - t, solid, draws, tris, keloGroup.position.x, keloGroup.position.z, cam]; } };
    window.__frames = async (n, step) => { const out = []; for (let i = 0; i < n; i++) { window.__hold1(); if (window.__lens && (camera.fov !== 45 || camera.near !== __lens)) { camera.fov = 45; camera.near = __lens; camera.updateProjectionMatrix(); } f0 = C.real(); row = null; await C.go(step); if (row) out.push(row); else out.push([0, 0, 0, 0, 0, 0, 0]); } return out; };
  });
  return { srv, browser, page, errors };
}
// He walks: in the town to and fro between two spots, in a building from machine to machine; the camera is a visitor's there
// play_weld, play_lathe, play_cell (the robot cell), play_garage (the pickup's frame), play_farm, play_la: the real thing with the game's own follow camera (each build its own view): the floor weld at its arc, the lathe at the bowl,
// AT=240: both go on to that second of the game's clock first. (a build in which he gets there later is else measured later)
// play_train (the train home from LA), to and fro in the farm's yard, along an LA street. The place is played up to without pictures; each wants a run of its own (one area a call)
const PLAYS = {
  weld: { prep: '', run: () => makerWeldRun({ make: 'stool', product: 'A welded steel stool', metal: 'steel' }), there: () => weldRig.arc && indoorTrip.active },
  lathe: { prep: '', run: () => runMachineJob('woodturning', {}), there: () => /Turning the bowl/.test(state.moodTitle || '') && !state.isWalking },
  garage: { prep: '', run: () => { const v = state.vehicles.find(q => /pickup/i.test(q.name)); vehicleService(v); Object.keys(v.service).forEach(k => { v.service[k] = 95; }); maintServiceLines(v, 'body').forEach(l => { const L = maintLedgerOf(l.key); L.owned = Math.max(L.owned, l.qty); }); return runMachineJob('garage', { vehicle: v, service: 'body' }); }, there: () => /^MIG welding/.test(state.moodTitle || '') && !state.isWalking },   // (the pickup on the four-post lift)
  cell: { prep: '', run: () => runMachineJob('ded', {}), there: () => /Depositing/.test(state.moodTitle || '') && !state.isWalking },   // (he watches the first bead 12 s: 300 frames at the most)
  town: { prep: '', walk: () => [{ x: 17, z: 5 }, { x: -14, z: 4 }] },   // (the other areas hold the lens still: they say nothing about what the follow camera costs)
  cab: { prep: '', run: async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), n = 'A dump truck'; state.toolInventory.push(n); const v = registerVehicle(n), k = knowHowRule(n); if (k) (state.knowHow = state.knowHow || {})[k.key] = { at: 1 }; v.fuel = 100; renderVehicles3D(); await wait(5000); for (;;) { const b = boardingSpot(v); state.isPracticing = true; if (!window.__cabOn) { state.botPos = { ...b }; state.targetPos = { ...b }; keloGroup.position.x = b.x; keloGroup.position.z = b.z; await wait(3000); } window.__cabOn = true; state.riding = v.id; state.ridingMode = 'land'; await vehClimbIn(v); state.targetPos = { ...state.botPos }; await wait(1500); await wnPark(v); await wait(1000); } }, there: () => window.__cabOn && vehClimb },   // (into the dump truck and out of it, again and again: the search for the lens's place)
  farm: { prep: 'farm', walk: () => [farmWorld(40, 50), farmWorld(40, 72)] },
  train: { prep: 'la', run: async () => { const n = laWorld.places.station.node || laWorld.places.station.door; Object.assign(indoorTrip.pos, { x: n.x + LA_ORIGIN.x, z: n.z + LA_ORIGIN.z, y: n.y ?? LA_CURB }); laLifeNow.at = 'station'; return laTripReturn(); }, there: () => laTrip.phase === 'arriving' },   // (the train home, out of the tunnel and through the fields: 600 frames at the most)
  la: { prep: 'la', walk: () => [{ x: state.botPos.x, z: state.botPos.z }, { x: state.botPos.x + 24, z: state.botPos.z }] }
};
async function beginPlay(page, name) {
  const P = PLAYS[name], s = f => (f ? '(' + f.toString() + ')' : 'null');
  await page.evaluate('window.__prepare = ' + require('./all-jobs-list.cjs').prepare.toString() + `; window.__P = { prep: '${P.prep}', run: ${s(P.run)}, there: ${s(P.there)}, walk: ${s(P.walk)}, at: ${+process.env.AT || 0} }; 0`);
  return page.evaluate(async () => {
    const P = window.__P, wait = ms => new Promise(r => setTimeout(r, ms)), put = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; keloGroup.position.x = x; keloGroup.position.z = z; };
    __pictures(false); window.__hold = null; clearInterval(window.__iv); window.__hold1 = () => { if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    state.isPracticing = state.isBusy = false; let ready = 0, end = null;
    (async () => { await __prepare(P.prep, wait, put, {}); if (P.prep === 'la') { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; await laTripTeleport(); } ready = 1; })().catch(e => { end = 'prepare: ' + (e && e.stack); });
    let i = 0; for (; i < 3000 && !ready && !end; i++) await __frames(5, 50);
    state.cameraMode = 'follow'; state.followCam = true; if (typeof updateCameraButtonsUI === 'function') updateCameraButtonsUI();
    if (P.walk) { const E = P.walk(); let k = 1; state.targetPos = { ...E[1] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { k = 1 - k; state.targetPos = { ...E[k] }; } }, 200); await __frames(100, 50); }
    else if (!end) { P.run().then(r => { end = 'over: ' + r; }, e => { end = 'error ' + e; }); for (i = 0; i < 3000 && !end && !P.there(); i++) await __frames(5, 50); }
    while (P.at && __clock.now < P.at * 1000 && !end) await __frames(2, 50);
    __pictures(true); return `${end || 'there'} after ${i} rounds, ${state.moodTitle}, ${state.cameraMode}, ${keloGroup.position.x.toFixed(1)},${keloGroup.position.z.toFixed(1)}`;
  });
}
async function begin(page, area) {
  if (area.startsWith('play_')) return beginPlay(page, area.slice(5));
  // (Workshop floor 2 from its four seats, seat1 to seat4: the camera stands still, he stays where he is)
  if (/^seat[1-4]$/.test(area)) return page.evaluate(([X, Z, yaw]) => {
    window.__hold = null; clearInterval(window.__iv); const W = WORKSHOP_SITE, on = shopVisit.on && shopVisit.floor === 2, put = () => Object.assign(shopVisit, { x: W.x + X, z: W.z + Z, yaw, pitch: 0.12, trans: null });
    if (on) { put(); return 'floor 2'; }
    buildWorkshop3D(); shopVisitStart('f1'); setTimeout(() => svTravel({ floor: 2, x: W.x + X, z: W.z + Z, yaw }, 300), 1200); setTimeout(put, 6000); return 'floor 2';
  }, [[0, 8, Math.PI], [0, -8, 0], [0, 0, -Math.PI / 2], [0, 0, Math.PI / 2]][area[4] - 1]);
  // townrail: the town's walk on a rail as by_<building> below (free, one build's walk was once up to 31 u from the other's: another picture)
  if (area === 'townrail') { await holdArea(page, 'town'); return page.evaluate(() => {
    const E = [{ x: 17, z: 5 }, { x: -14, z: 4 }], L = Math.hypot(E[1].x - E[0].x, E[1].z - E[0].z), n = Math.round(L / 0.1), ux = (E[1].x - E[0].x) / L, uz = (E[1].z - E[0].z) / L; let k = 0; state.isBusy = true; state.currentLocKey = 'custom'; clearInterval(window.__iv);
    const put = () => { const j = k % (2 * n), back = j >= n, m = back ? 2 * n - j : j; state.botPos.x = E[0].x + ux * L * m / n; state.botPos.z = E[0].z + uz * L * m / n; state.botRotY = back ? Math.atan2(-ux, -uz) : Math.atan2(ux, uz); const to = E[back ? 0 : 1], far = back ? -1.5 : 1.5; if (state.targetPos.x !== to.x + ux * far) state.targetPos = { x: to.x + ux * far, z: to.z + uz * far }; };
    if (!window.__walk0) window.__walk0 = keloWalkStep; window.__rail = q => { k = q; state.botPos = { x: 0, z: 0 }; put(); }; __rail(0);
    keloWalkStep = function (h, st) { state.isBusy = true; __walk0(h, st); k++; put(); }; return 'townrail'; }); }
  if (area === 'town') { await holdArea(page, 'town'); return page.evaluate(() => { const E = [{ x: -14, z: 4 }, { x: 17, z: 5 }]; let i = 0; state.isBusy = true; state.currentLocKey = 'custom'; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); }); }
  // (rail1 to rail5: he sits at the wheel of WHAT and is put, frame by frame, where RAILFILE has him (scripts/drive-setoff.cjs), 1.5 s to and fro at a tenth, three, five, seven and nine tenths of the
  // whole way; one lens behind and over him: the same spot, heading and picture in both builds)
  if (/^rail[1-5]$/.test(area)) { if (!page.__railed) { page.__railed = true; await holdArea(page, 'town'); } return page.evaluate(async ([area, what, P]) => {
    const n = +area[4] - 1, W = P.filter(q => q[4]), i0 = Math.floor(W.length * (0.1 + 0.2 * n)), S = W.slice(i0, i0 + 90); let v = window.__railCar;
    if (!v) { state.belongings.push({ name: what, category: 'vehicle' }); v = window.__railCar = registerVehicle(what); renderVehicles3D(); for (let i = 0; i < 40 && (i < 12 || vglbPending.length); i++) await __frames(10, 50); }
    let k = 0; clearInterval(window.__iv); window.__hold = null; state.riding = v.id; state.ridingMode = vehicleTypeFor(v.name).mode; state.isBusy = true; if (!window.__walk0) window.__walk0 = keloWalkStep;
    const put = () => { const m = Math.floor(k / 2) % (2 * S.length - 2), q = S[m < S.length ? m : 2 * S.length - 2 - m]; state.botPos.x = q[0]; state.botPos.z = q[1]; state.botRotY = q[2]; state.targetPos = { x: q[0], z: q[1] }; state.isBusy = true; };
    window.__rail = q => { k = q; put(); }; __rail(0); keloWalkStep = () => { k++; put(); };
    window.__lens = 0.25; controls.update = () => {}; exploreCameraUpdate = () => { const h = state.botRotY, x = state.botPos.x, z = state.botPos.z, y = getAnalyticalGroundHeight(x, z); camera.position.set(x - Math.sin(h) * 14, y + 6, z - Math.cos(h) * 14); controls.target.set(x, y + 1.5, z); camera.lookAt(x, y + 1.5, z); return true; };
    return area + ' at ' + S[0].slice(0, 2).join(',');
  }, [area, process.env.WHAT || 'A pickup truck', JSON.parse(require('fs').readFileSync(process.env.RAILFILE)).path]); }
  // (he drives his pickup round by the north and the south road, the camera behind and over it)
  if (area === 'drive') { await holdArea(page, 'town'); return page.evaluate(async () => {
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }); const v = registerVehicle('A pickup truck'); renderVehicles3D(); for (let i = 0; i < 40 && (i < 12 || vglbPending.length); i++) await __frames(10, 50);
    Object.assign(v, { x: 40, z: -106, rotY: Math.PI }); renderVehicles3D(); state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos };
    window.__hold1 = () => { if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };   // (held as practising or busy he does not drive off: the drive holds him itself)
    clearInterval(window.__iv); window.__iv = setInterval(() => { const c = keloClip.cur; if (c && c.A.name === 'drive' && c.phase === 'in') c.t = 99;   // (his climb in runs by real time here: it would last minutes)
      if (window.__hold) Object.assign(window.__hold, { x: state.botPos.x, z: state.botPos.z, dist: 16, pitch: .4 }); }, 16);
    const E = [[-20, -106], [60, -150]]; window.__legs = []; state.isPracticing = state.isBusy = false; (async () => { for (let i = 0; ; i++) { window.__legs.push(String(await driveVehicle(v, { x: E[i % 2][0], z: E[i % 2][1] }, 'A drive'))); await new Promise(r => setTimeout(r, 200)); } })();
    return 'pickup';
  }); }
  if (area === 'yard') {   // (his parked vehicles in the picture: HIS, names by `;`)
    await holdArea(page, 'town');
    return page.evaluate(async names => {
      const got = []; for (const n of names) { state.belongings.push({ name: n, category: 'vehicle' }); const v = registerVehicle(n); if (v) got.push(v.id); } renderVehicles3D();
      for (let i = 0; i < 40 && (i < 12 || vglbPending.length); i++) await __frames(10, 50);
      const P = got.map(id => vehicleMeshes[id]).filter(Boolean).map(m => m.position), c = P[0]; Object.assign(window.__hold, { x: c.x, z: c.z, dist: 20, pitch: .35 }); state.isBusy = true; state.targetPos = { ...state.botPos };
      return P.length + ' vehicles, waiting ' + vglbPending.length + ', in the picture ' + P.filter(q => Math.hypot(q.x - c.x, q.z - c.z) < 20).length;
    }, (process.env.HIS || 'A pickup truck;A dump truck;A combine harvester;A row-crop tractor;An excavator;A grain truck;A soil compactor;A concrete mixer truck;A snowmobile;A helicopter').split(';'));
  }
  // (the farm of a SAVE, built, twelve cattle: barnyard: he walks to and fro before the big barn's south wall, its doors shut; barnin: he and the camera in it)
  if (/^barn(yard|side|in)$/.test(area)) return page.evaluate(async area => {
    const F = farmState(), X = farm2State(), b = farmBuildingRect('barn'), U = FARM_U, at = (x, z, h) => { const q = { x: b.x + x * U, z: b.z + z * U }; return [q.x, getAnalyticalGroundHeight(q.x, q.z) + h * U, q.z]; };
    if (!window.__farmBuilt) { window.__farmBuilt = true; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60; X.herd = []; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); X.herdOut = false; farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true); const wn = worldNow; if (!window.__hourSet) worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }   // (HOUR: that one for all; the yard first in the list made every place after it 11 o'clock)

    const V = { barnyard: [at(12, 34, 4), at(0, 12, 2)], barnside: [at(24, 12, 2.5), at(4, 0, 2)], barnin: [at(0, 13, 1.7), at(0, -10, 1.5)] }[area], E = { barnyard: [at(-14, 22, 0), at(10, 22, 0)], barnside: [at(12, 22, 0), at(12, 19, 0)], barnin: [at(0, 9, 0), at(0, -9, 0)] }[area].map(q => ({ x: q[0], z: q[2] }));
    window.__lens = 0.25; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    const step = async () => { farmRenderBuildings(); await __frames(10, 50); }; for (let i = 0; i < 12; i++) await step();
    let i = 0; state.isBusy = true; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; clearInterval(window.__iv); window.__iv = setInterval(() => { state.isBusy = true; if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); return area;
  }, area);
  // (the same farm: by_<building>: he walks to and fro before its door; in_<building>: he and the camera in it, or before it in a build that has no inside; meadow: the herd out on it;
  // wild: the land as it was bought, its trees standing. Coordinates in metres from the building's middle, its door side to +z)
  if (/^(by|in)_|^(meadow|wild)$/.test(area)) return page.evaluate(async ([area, norail]) => {
    const F = farmState(), X = farm2State(), U = FARM_U, wild = area === 'wild';
    if (!window.__farmBuilt) { window.__farmBuilt = true; X.herd = [];
      if (wild) { Object.assign(F.land, { cleared: 0, graded: 0, drained: 0, fenced: 0, lane: 0, stones: 0, lie: undefined, deck: undefined, leafy: undefined, deckFrom: 0 }); F.fields = []; for (const k in F.buildings) F.buildings[k].stage = 'none'; if (typeof farmTorn !== 'undefined') { farmTorn.set.clear(); farmTorn.from = 0; } farmInit3D(); farmRefreshGround(); }
      else { for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); }
      X.herdOut = area === 'meadow'; farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true); if (wild && typeof farmBuildWild === 'function') farmBuildWild(); }
    const [how, key] = area.split('_'), inside = how === 'in' && typeof farmInFlip === 'function', b = key ? farmBuildingRect(key) : null, f = key && typeof farmTurned === 'function' && farmTurned(key) ? -1 : 1, B = key && FARM_BUILDINGS[key], h = B && B.d / 2;
    const at = (x, z, y) => { const q = { x: b.x + f * x * U, z: b.z + f * z * U }; return [q.x, getAnalyticalGroundHeight(b.x, b.z) + y * U, q.z]; }, W = (xm, dm, y) => { const q = farmWorld(xm, dm); return [q.x, getAnalyticalGroundHeight(q.x, q.z) + y * U, q.z]; };
    const V = area === 'meadow' ? [W(56, 108, 3), W(56, 150, 0)] : wild ? [W(50, 20, 3), W(60, 80, 3)] : inside ? [at(B.w * 0.3, h * 0.7, 1.9), at(-B.w * 0.25, -h * 0.6, 1)] : key === 'coop' ? [at(3.2, 8.8, 3), at(0, 0, 1.6)] : key === 'well' ? [at(8.1, 4.7, 3), at(0, 0, 1.6)] : key === 'packshed' ? [at(5, 10, 3), at(0, 0, 1.6)] : [at(4, h + 13, 3), at(0, 0, 1.6)];   // (4 m aside and 13 m before the hen house or the pump house is the inside of a grain bin: till 2026-12-25 both were measured from in there, the picture black)
    const E = (area === 'meadow' ? [W(46, 109, 0), W(60, 109, 0)] : wild ? [W(48, 26, 0), W(56, 26, 0)] : inside ? [at(0, h * 0.5, 0), at(0, h * 0.35, 0)] : key === 'coop' ? [at(-1.2, 4.9, 0), at(4.1, 4.9, 0)] : key === 'well' ? [at(0, 3.25, 0), at(4.4, 3.25, 0)] : key === 'packshed' ? [at(-5, 7, 0), at(3, 7, 0)] : [at(-5, h + 5, 0), at(5, h + 5, 0)]).map(q => ({ x: q[0], z: q[2] }));
    window.__lens = 0.25; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    const step = async () => { farmRenderBuildings(); await __frames(10, 50); }; for (let i = 0; i < 12; i++) await step();
    // (a lens inside of something sees nothing: said, not measured)
    if (how === 'by') { const R = new THREE.Raycaster(new THREE.Vector3(...V[0]), new THREE.Vector3(...V[1]).sub(new THREE.Vector3(...V[0])).normalize(), 0, 1e4), far = new THREE.Vector3(...V[0]).distanceTo(new THREE.Vector3(...V[1])); const hit = R.intersectObject(farmGroup, true)[0]; let on = ''; for (let q = hit && hit.object; q; q = q.parent) if (/^farmBuilding:/.test(q.name || '')) on = q.name.slice(13); if (hit && hit.distance < far * 0.4 && on !== key) throw new Error(area + ': ' + (on || 'something') + ' stands before the lens, ' + hit.distance.toFixed(1) + ' u'); }
    clearInterval(window.__iv); state.isBusy = true;
    // (the rail: up and down between E[0] and E[1] at 6 u/s, 0.1 u a step; __rail(0) puts him at its start, turned along it)
    if (how === 'by' && !norail) {
      const L = Math.hypot(E[1].x - E[0].x, E[1].z - E[0].z), n = Math.round(L / 0.1), ux = (E[1].x - E[0].x) / L, uz = (E[1].z - E[0].z) / L; let k = 0;
      const put = () => { const j = k % (2 * n), back = j >= n, m = back ? 2 * n - j : j; state.botPos.x = E[0].x + ux * L * m / n; state.botPos.z = E[0].z + uz * L * m / n; state.botRotY = back ? Math.atan2(-ux, -uz) : Math.atan2(ux, uz); const to = E[back ? 0 : 1], far = back ? -1.5 : 1.5; if (state.targetPos.x !== to.x + ux * far) state.targetPos = { x: to.x + ux * far, z: to.z + uz * far }; };
      if (!window.__walk0) window.__walk0 = keloWalkStep; window.__rail = q => { k = q; state.botPos = { x: 0, z: 0 }; put(); }; __rail(0);
      keloWalkStep = function (h, st) { state.isBusy = true; __walk0(h, st); k++; put(); }; return area;
    }
    if (window.__walk0) keloWalkStep = window.__walk0; window.__rail = null;
    let i = 0; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; window.__iv = setInterval(() => { state.isBusy = true; if (Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); return area + (inside ? ' inside' : '');
  }, [area, Boolean(process.env.NORAIL)]);
  // (the same farm, the big tractor at work in the first field with the disc harrow, IMPL='spray' and so on; the camera over the field's edge)
  if (area === 'farmfield') return page.evaluate(async op => {
    const F = farmState(), X = farm2State(), f = F.fields[0], U = FARM_U; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; ensureCalendar().startDayOfYear = 140;
    for (const k in F.owned) F.owned[k] = true; Object.assign(f, { disc: { soil: 'ploughed' }, plough: { soil: 'stubble' }, seed: { soil: 'harrowed', crop: 'wheat' }, spray: { soil: 'seeded', crop: 'wheat', g: 0.4, w: 0.6 } }[op]); farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true);
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; farmFieldWorkable = () => ({ ok: true });
    const n = farmStrips(f, op); f.op = { key: op, at: Date.now(), n, done: Array.from({ length: Math.max(0, n - 8) }, (_, i) => i) };
    const c = { x: (f.x0 + f.x1) / 2, z: f.z1 }, y = getAnalyticalGroundHeight(c.x, c.z), V = [[c.x, y + 9, c.z + 14], [c.x, y, c.z - 12]]; window.__lens = 0.25; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    __pictures(false); let end = null; state.isPracticing = true; farmWorkField(f, op).then(r => { end = r; }, e => { end = String(e); });
    let i = 0; for (; i < 1500 && end === null && !(farmImplState.working && farmImplState.strip); i++) await __frames(20, 1000 / 30); __pictures(true);
    return `${op}: at work after ${i} rounds, ${JSON.stringify(end)}`;
  }, process.env.OP || 'disc');
  // (LA's studio: he rehearses his scene on Sound Stage 2, or with area backlot in the street set, the camera where the game puts it; both builds shoot the same role; studiotake, backlottake: the take itself; studio:take, backlot:take: A at the take, B rehearsing)
  // (lot: the rehearsal in the street set seen by one lens in both builds; lotafter: that shoot played to its end, he is out at the gate, then the street's lens)
  if (/^(studio|backlot|lot|lotafter)(take)?$/.test(area)) return page.evaluate(async ([area, a, b]) => {
    let bad = null; const wait = ms => new Promise(r => setTimeout(r, ms)), out = /^(backlot|lot)/.test(area);
    const lens = (a, b) => { const p = q => new THREE.Vector3(LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]), e = p(a), t = p(b); exploreCameraUpdate = () => { camera.position.copy(e); controls.target.copy(t); camera.lookAt(t); camera.updateMatrixWorld(); return true; }; };
    window.__hold = null; clearInterval(window.__iv); window.__hold1 = () => { if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; }; decideNextAction = async () => {}; runAutonomousLifeTick = () => {}; state.isPracticing = state.isBusy = false;
    (async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 400 && !laTripTeleport(); i++) await wait(500); for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(1500);
      const role = JSON.parse(JSON.stringify(LA_ROLES.find(r => (r.location === 'backlot') === out))), d = laWorld.places[out ? 'backlot' : 'stage2'].door; Object.assign(indoorTrip.pos, { x: d.x + LA_ORIGIN.x, z: d.z, y: d.y ?? indoorTrip.pos.y }); await wait(500); await laShoot(laWorld, role); bad = 'the shoot was over'; })().catch(e => { bad = String(e && e.stack || e); });
    __pictures(false); for (let i = 0; i < 3000 && state.moodTitle !== 'Rehearsing the scene'; i++) { if (bad) throw new Error(bad); await __frames(10, 1000 / 30); }
    if (state.moodTitle !== 'Rehearsing the scene') throw new Error('no rehearsal: ' + state.moodTitle);
    if (area === 'lot') lens([-31, -61, 4], [-41, -82, 2]);
    if (area === 'lotafter') { for (let i = 0; i < 20000 && !bad; i++) await __frames(5, 1000 / 30); if (bad !== 'the shoot was over') throw new Error(bad || 'the shoot does not end'); const W = laWorld, k = indoorTrip.pos; lens(a, b); return `${area}: shoot over, people ${W.crowd.people.length}, he at ${(k.x - LA_ORIGIN.x).toFixed(1)},${k.z.toFixed(1)}`; }
    if (/take$/.test(area)) { for (let i = 0; i < 6000 && !laTrip.stillShot; i++) { if (bad) throw new Error(bad); await __frames(5, 1000 / 30); } if (!laTrip.stillShot) throw new Error('no take'); }
    return area + ' ' + state.moodTitle;
  }, [area, ...LA_EYES.street]);
  // (LA by its beach or its boulevard, the eyes of scripts/sky-same.cjs; he stays at home. The clock has to go on while it loads)
  if (LA_EYES[area]) return page.evaluate(async ([area, a, b]) => {
    let done = 0, bad = null; const run = (async () => { await ensureLaLoaded(); if (typeof laScrubLoad === 'function') await Promise.all([laRoofKitLoad(), laScrubLoad()]);   /* (as the trip does, js/latrip.js: without them LA stood there without its plants and roof units, and none of them was measured, 2026-12-30) */ laSetUnlocked(true, 'test'); laSceneEnter(); laShowLayers(true); laTrip.phase = 'la';   /* (what only runs at home rests, as in play: his yard's plan and the vehicle map were counted in LA, 0.22 ms a frame, 2026-12-30) */ })().then(() => { done = 1; }, e => { done = 1; bad = e; });
    __pictures(false); for (let i = 0; i < 400 && !done; i++) await __frames(10, 50); if (bad) throw bad; if (!done) throw new Error('LA not there'); await run;
    for (let i = 0; i < 60; i++) await __frames(10, 50);
    const p = q => new THREE.Vector3(LA_ORIGIN.x + q[0], laGroundLocal(q[0], q[1]) + q[2], LA_ORIGIN.z + q[1]), e = p(a), t = p(b);
    clearInterval(window.__iv); state.isBusy = true; state.targetPos = { ...state.botPos };
    exploreCameraUpdate = () => { camera.position.copy(e); controls.target.copy(t); camera.lookAt(t); camera.updateMatrixWorld(); return true; };
    return area + ' ' + laWorld.group.children.length;
  }, [area, ...LA_EYES[area]]);
  // (he stands in his house by the bed, the camera in the room; or out in the north yard or on the farm, the camera over it)
  if (/^(house|northyard|farm|quarry)$/.test(area)) { if (area !== 'house') await holdArea(page, area); return page.evaluate(area => { const L = area === 'house' ? TOWN_LOCATIONS.bed : area === 'farm' ? { x: SITE.farmSites[0].minX, z: SITE.farmSites[0].minZ } : area === 'quarry' ? { x: (SITE.quarry.minX + SITE.quarry.maxX) / 2, z: SITE.quarry.maxZ } : { x: (SITE.northYard.minX + SITE.northYard.maxX) / 2, z: SITE.northYard.maxZ };
    const h1 = window.__hold1; window.__hold1 = () => { h1(); state.isBusy = true; state.botPos = { x: L.x, z: L.z }; state.targetPos = { ...state.botPos }; };
    if (area === 'house') exploreCameraUpdate = () => { const q = keloGroup.position; camera.position.set(q.x + 2.2, q.y + 3, q.z + 3); controls.target.set(q.x, q.y + 1.2, q.z); camera.lookAt(q.x, q.y + 1.2, q.z); return true; };
    return area + ' ' + L.x.toFixed(1) + ',' + L.z.toFixed(1); }, area); }
  // held: he stands still with nothing in his hands and works (ws3: Workshop floor 3, weld: floor 1 at the welding table, hall: the garage hall), the camera at one place
  if (/^(ws2|ws3|weld|hall)$/.test(area)) return page.evaluate(async area => {
    buildWorkshop3D(); if (area === 'hall') { buildGarageHall3D(); hallMachinesBuild(); }
    state.isPracticing = true; state.isBusy = true; const S = area === 'hall' ? garageHallSite() : workshopSite(), f = /^ws/.test(area) ? +area[2] : 1, y = area === 'hall' ? HALL_FLOOR_Y : [WS_F1, WS_F2, WS_F3][f - 1];
    const d = area === 'weld' && WORKSHOP_MACHINES.migtig, w = d && machineStand(d), at = area === 'ws3' ? [-2.5, 0] : area === 'ws2' ? [.3, 2.5] : d ? [w.x, w.z] : [12, -10.0], p = siteToWorld(S, at[0], at[1], y), G = S.group;
    state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos };
    const sit = () => { state.isBusy = true; Object.assign(indoorTrip, { active: true, site: S, pos: { ...p }, rotY: Math.PI, path: null, pose: null, cutLevel: f - 1 }); if (area === 'hall') hallTrip.active = true; else { workshopTrip.active = true; workshopTrip.floor = f; } };
    sit(); const h1 = window.__hold1; window.__hold1 = () => { h1(); sit(); };
    const E = area === 'ws2' ? [[.3, y + 2.6, 7], [.3, y + 1.1, 0]] : area === 'ws3' ? [[0, y + 2.6, 4.5], [-4, y + 1.1, -4.5]] : area === 'hall' ? [[4, y + 4, 2], [8, y + 1.2, -11]] : [[at[0] + 4.5, y + 3, at[1] + 5], [at[0], y + 1.2, at[1]]];
    const a = G.localToWorld(new THREE.Vector3(...E[0])), b = G.localToWorld(new THREE.Vector3(...E[1]));
    exploreCameraUpdate = () => { camera.position.copy(a); controls.target.copy(b); camera.lookAt(b); return true; };
    return area + ' at ' + at.map(v => v.toFixed(1));
  }, area);
  // (the farmhouse of a SAVE: houseyard: he walks to and fro in the yard before it, its door shut; housefield: the same from the field with the whole yard behind; a room's name: he and the camera in that room)
  if (/^(house(yard|field)|kitchen|mudroom|living|bathroom|desk|bedroom)$/.test(area)) return page.evaluate(async area => {
    const F = farmState(), X = farm2State(), b = farmBuildingRect('farmhouse'), U = FARM_U, f = farmInFlip('farmhouse'), at = (x, z, h) => { const q = { x: b.x + f * x * U, z: b.z + f * z * U }; return [q.x, getAnalyticalGroundHeight(b.x, b.z) + h * U, q.z]; };
    if (!window.__farmBuilt) { window.__farmBuilt = true; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true); const wn = worldNow; if (!window.__hourSet) worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }   // (HOUR: that one for all; the yard first in the list made every place after it 11 o'clock)

    const V = { houseyard: [at(7, 19, 2.4), at(0, 0, 1.8)], housefield: [at(30, 40, 3), at(0, 0, 2)], kitchen: [at(-2.1, -0.2, 1.95), at(-5.2, 3, 1.15)], mudroom: [at(0.9, 2.7, 1.95), at(-0.9, 4.8, 1.3)], living: [at(2.1, 4.6, 1.95), at(4.7, 0.2, 1.1)], bathroom: [at(-3.8, -0.95, 2), at(-5.6, -4.2, 1)], desk: [at(-1.6, -1, 1.95), at(-0.4, -4.6, 1.25)], bedroom: [at(1.5, -1.2, 2), at(4.3, -4.2, 0.9)] }[area];
    const E = (/^house/.test(area) ? [at(-7, 15, 0), at(7, 15, 0)] : [at(0, 1, 0), at(0, 1.5, 0)]).map(q => ({ x: q[0], z: q[2] }));
    window.__lens = 0.25; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    const step = async () => { farmRenderBuildings(); await __frames(10, 50); }; for (let i = 0; i < 12; i++) await step();
    let i = 0; state.isBusy = true; state.botPos = { ...E[1] }; state.targetPos = { ...E[0] }; clearInterval(window.__iv); window.__iv = setInterval(() => { state.isBusy = true; if (/^house/.test(area) && Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z) < 1.5) { i = 1 - i; state.targetPos = { ...E[i] }; } }, 200); return area;
  }, area);
  return page.evaluate(([north, F]) => {
    window.__hold = null; clearInterval(window.__iv); buildWorkshop3D(); shopVisitStart('f' + (north ? 1 : F));
    if (north) setTimeout(() => svTravel({ floor: north === 3 ? 13 : 11, x: NORTH_BUILDING.x + 4, z: NORTH_BUILDING.z + 18, yaw: Math.PI }, 300), 1200);
    const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
    // (machines both builds have, by name: the list is the same in both or the draws say so)
    const keys = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === (north ? 'north' : 'shop') && (d.floor || 1) === F).map(d => d.key).sort().slice(0, 6);
    const round = () => goIntoWorkshop({ title: 'A look round', stops: keys.map(key => ({ key, floor: WORKSHOP_MACHINES[key].floor || 1, act: async () => { await new Promise(r => setTimeout(r, 300)); return true; } })) }).then(round, round); round();
    return keys.join(',');
  }, [area === 'north3' ? 3 : area === 'north', /3$/.test(area) ? 3 : area === 'workshop2' ? 2 : 1]);
}
// Both pages' main threads on one and the same core: a core with a busy neighbour made a build 5 % slower than itself
function pin() {
  const { execSync } = require('child_process');
  for (const p of execSync("pgrep -f 'type=renderer' || true").toString().split('\n').filter(Boolean)) try { execSync(`taskset -cp ${process.env.CORE || 2} ${p}`, { stdio: 'ignore' }); } catch (e) { /* gone */ }
}
// (a function without a name, or with the packer's: where it stands in the sources)
const packed = {};
function said(f, site) {
  if (f.functionName.length > 3 && !/[<.]/.test(f.functionName) || !f.url) return f.functionName || '(program)';
  const file = path.join(site, 'js', f.url.split('/').pop().split('?')[0] + '.map'), fs = require('fs'); if (!(file in packed)) packed[file] = fs.existsSync(file) ? new (require('source-map-js').SourceMapConsumer)(JSON.parse(fs.readFileSync(file, 'utf8'))) : null;
  const o = packed[file] && packed[file].originalPositionFor({ line: f.lineNumber + 1, column: f.columnNumber }); return (f.functionName ? f.functionName + ' ' : '') + (o && o.source ? o.source.split('/').pop() + ':' + (o.name || '') : f.lineNumber + ':' + f.columnNumber);
}
function profile(L, frames) {
  const T = L.map((p, j) => {   // name -> [with what it calls, by itself], in ms a frame, only what a frame does
    const N = new Map(p.nodes.map(n => [n.id, { ...n, ms: 0 }])), out = new Map(); p.samples.forEach((id, i) => { N.get(id).ms += (p.timeDeltas[i] || 0) / 1000; });
    const go = (n, on, in_) => { const f = said(n.callFrame, j % 2 ? B : A); on = on || /^animateDiorama/.test(f); const first = on && !in_.has(f); if (first) in_.add(f); let sum = on ? n.ms : 0; for (const c of n.children || []) sum += go(N.get(c), on, in_); if (first) in_.delete(f); if (on) { const o = out.get(f) || out.set(f, [0, 0]).get(f); if (first) o[0] += sum; o[1] += n.ms; } return sum; };
    go(N.get(p.nodes[0].id), false, new Set()); return out; });
  const side = i => { const m = new Map(), l = T.filter((_, j) => j % 2 === i); l.forEach(t => t.forEach((v, k) => { const o = m.get(k) || m.set(k, [0, 0]).get(k); o[0] += v[0] / l.length / frames; o[1] += v[1] / l.length / frames; })); return m; }, a = side(0), b = side(1), Z = [0, 0];
  if (process.env.PROF_ONLY) { const R = new RegExp(process.env.PROF_ONLY); [...new Set([...a.keys(), ...b.keys()])].filter(k => R.test(k)).map(k => [k, a.get(k) || Z, b.get(k) || Z]).sort((p, q) => q[2][1] - p[2][1]).slice(0, 30).forEach(([k, p, q]) => console.log(`  ${k}: by itself ${p[1].toFixed(3)} > ${q[1].toFixed(3)}, with what it calls ${p[0].toFixed(3)} > ${q[0].toFixed(3)}`)); return; }
  for (const j of [0, 1]) { const d = [...new Set([...a.keys(), ...b.keys()])].map(k => [k, (a.get(k) || Z)[j], (b.get(k) || Z)[j]]).sort((p, q) => (q[2] - q[1]) - (p[2] - p[1])), row = q => `${q[0]} ${q[1].toFixed(2)}>${q[2].toFixed(2)}`; console.log(j ? '  by themselves, more:' : '  with what they call, more:', d.slice(0, 45).map(row).join(', ')); console.log('    less:', d.slice(-15).reverse().map(row).join(', ')); console.log('    most in B:', d.sort((p, q) => q[2] - p[2]).slice(0, 40).map(row).join(', ')); }
}
async function repl(S, D) {
  const fs = require('fs'); fs.mkdirSync(D, { recursive: true }); console.log('open');
  for (;;) {
    const f = fs.readdirSync(D).find(q => q.endsWith('.js')); if (!f) { await new Promise(r => setTimeout(r, 200)); continue; }
    const js = fs.readFileSync(D + '/' + f, 'utf8'); fs.unlinkSync(D + '/' + f); if (f === 'end.js') return; let o;
    try {
      if (f.startsWith('time')) {   // (one page, a and b in turn, 2 frames each, the two first after a change thrown away)
        const q = JSON.parse(js), pg = S[q.on === 'A' ? 0 : 1].page; o = {};
        for (const c of q.cases || [q]) o[c.name || 'b'] = await pg.evaluate(`(${async (F, G, n) => {   // (written into the page as they are: its rules let no string become a function)
          const r = [[], []], d = [[], []]; for (let k = 0; k < n; k++) for (const j of k % 2 ? [1, 0] : [0, 1]) { (j ? G : F)(); await __frames(1, 1000 / 60); const v = await __frames(3, 1000 / 60); r[j].push(Math.min(v[0][0], v[1][0], v[2][0])); d[j] = [v[0][2], Math.round(v[0][3] / 1000)]; } F();
          const L = r[0].map((v, k) => Math.log(r[1][k] / v)).sort((x, y) => x - y), m = v => { v = v.slice().sort((x, y) => x - y); return v[v.length >> 1]; }, q1 = L.slice(n >> 2, n - (n >> 2)), mu = q1.reduce((x, y) => x + y, 0) / q1.length;
          return `${(100 * (Math.exp(mu) - 1)).toFixed(1)} % (+/- ${(100 * (L[Math.floor(n * .84)] - L[Math.floor(n * .16)]) / 2 / Math.sqrt(n)).toFixed(1)}) ${m(r[0]).toFixed(2)} > ${m(r[1]).toFixed(2)} ms, draws ${d[0][0]} > ${d[1][0]}, ${d[0][1]}k > ${d[1][1]}k`; }})(() => { ${c.a || ''} }, () => { ${c.b || ''} }, ${c.n || q.n || 60})`);
      } else if (f.startsWith('prof')) {   // (prof.js: a number of frames; the profile of both comes on the screen, 4 frames in turn)
        pin(); const n = +js || 200, cs = []; for (const s of S.slice(0, 2)) { await s.page.evaluate(() => { if (window.__rail) window.__rail(0); }); const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); cs.push(c); }
        for (let k = 0; k < n; k += 4) for (const s of S.slice(0, 2)) await s.page.evaluate(() => __frames(4, 1000 / 60));
        const L = []; for (const c of cs) { L.push((await c.send('Profiler.stop')).profile); await c.detach(); } console.log('PROFILE'); profile(L, n); o = 'on the screen';
      } else { o = {}; for (const [k, i] of [['A', 0], ['B', 1]]) try { o[k] = await S[i].page.evaluate(js); } catch (e) { o[k] = String(e).slice(0, 500); } }
    } catch (e) { o = String(e).slice(0, 800); }
    fs.writeFileSync(D + '/tmp', JSON.stringify(o, null, 1)); fs.renameSync(D + '/tmp', D + '/' + f.replace(/js$/, 'out'));
  }
}
(async () => {
  const t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000), N = +COPIES;
  // (several browsers of each build: one and the same build takes 1 to 2 % more or less in one browser than in the next)
  const S = await Promise.all(Array.from({ length: N * 2 }, (_, i) => open(i % 2 ? B : A, i % 2 ? process.env.PREB : process.env.PREA).then(async s => { if (DOY) await s.page.evaluate(DOY + '; 0'); if (HOUR) await s.page.evaluate(HOUR + '; 0'); const js = i % 2 ? process.env.INB : process.env.INA; if (js) await s.page.evaluate(js + '; 0'); return s; })));
  if (process.env.REST) await Promise.all(S.map(s => s.page.evaluate(([n, st]) => (async () => { __pictures(false); await __frames(n, st); })(), [+process.env.REST, STEP])));
  for (const area of AREAS.split(',')) {
    const said = await Promise.all(S.map((s, i) => begin(s.page, area.endsWith(':take') ? area.slice(0, -5) + (i % 2 ? '' : 'take') : area)));
    await Promise.all(S.map(s => s.page.evaluate(([n, st, m]) => (async () => { __pictures(false); await __frames(n, st); __pictures(true); await __frames(m, st); })(), [area === 'town' || /^(studio|backlot|lot)/.test(area) ? 100 : area === 'farmfield' || area.startsWith('play_') ? 1 : 500, STEP, +(process.env.SETTLE || (/^seat/.test(area) ? 2500 : /^(by|in)_/.test(area) ? 1500 : 100))])));   // (he sets off; then the first pictures of a place, its shaders and shadows)
    if (process.env.TELL) for (const s of S) console.log(area, await s.page.evaluate(() => { const v = new THREE.Vector3(); camera.getWorldDirection(v); const c = camera.position, h = keloGroup.position, r = q => q.toFixed(1); return `lens ${r(c.x - LA_ORIGIN.x)},${r(c.y)},${r(c.z - LA_ORIGIN.z)} to ${v.toArray().map(q => q.toFixed(2))}, fov ${r(camera.fov)}, he ${r(h.x - LA_ORIGIN.x)},${r(h.y)},${r(h.z - LA_ORIGIN.z)}, ${state.moodTitle}, ${laTrip.phase}, now ${worldNow().hour}`; }));
    // (SNAP=<path's beginning>: no timing, a real picture of each from where it would be timed: <beginning><area>-A.png, -B.png)
    if (process.env.SNAP) { for (const [i, s] of S.slice(0, 2).entries()) { const u = await s.page.evaluate(async n => { window.__nodraw = false; await __frames(n, 1000 / 60); const R = renderer.render; let u = null; renderer.render = function (...a) { const r = R.apply(this, a); if (!renderer.getRenderTarget()) u = renderer.domElement.toDataURL('image/png'); return r; }; await __frames(1, 1000 / 60); renderer.render = R; window.__nodraw = true; return u; }, +(process.env.SNAPN || 12)); if (u) require('fs').writeFileSync(`${process.env.SNAP}${area}-${'AB'[i]}.png`, Buffer.from(u.split(',')[1], 'base64')); else console.log('no picture', area, i); } continue; }
    if (process.env.SEE) { pin(); const r = []; for (const s of S) r.push(await s.page.evaluate(process.env.SEE)); console.log(JSON.stringify(r)); continue; }   // (SEE='js': only what this says on each, once settled)
    if (process.env.DRAWN) for (const s of S) await s.page.evaluate(async n => { window.__nodraw = false; window.__drawn = true; await __frames(n, 1000 / 60); }, +(process.env.WARM || 4));
    pin(); if (process.env.LOG) console.log(area, String(said[0]), 'ready', at(), 's');
    const P = process.env.PROF ? await Promise.all(S.map(async s => { const c = await s.page.context().newCDPSession(s.page); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 200 }); await c.send('Profiler.start'); return c; })) : [];
    if (process.env.REPL) { await repl(S, process.env.REPL); break; }
    for (const s of S) await s.page.evaluate(() => { if (window.__rail) window.__rail(0); });
    const got = S.map(() => []);
    for (let k = 0, turn = 0; k < +FRAMES; k += TURN, turn++) for (let j = 0; j < S.length; j++) { const i = (turn % 2 ? S.length - 1 - j : j) + (turn >> 1); got[i % S.length].push(...await S[i % S.length].page.evaluate(([n, st]) => window.__frames(n, st), [TURN, STEP])); }
    if (process.env.DUMP) require('fs').writeFileSync(process.env.DUMP, JSON.stringify(got));   // (DUMP=<file>: every frame of every copy, [ms, solid, draws, triangles, x, z, camera])
    if (P.length) profile(await Promise.all(P.map(async c => { const r = (await c.send('Profiler.stop')).profile; await c.detach(); return r; })), +FRAMES);
    // (frame k in all of them: how much each is off their mean, then the middle half of that over all frames)
    if (process.env.DRAWN) for (const s of S) await s.page.evaluate(() => { window.__nodraw = true; window.__drawn = false; });
    const all = got[0].map((_, k) => mean(got.map(g => Math.log(g[k][0] || 1)))), each = got.map(g => mid(g.map((q, k) => Math.log(q[0] || 1) - all[k]))), side = i => each.filter((_, j) => j % 2 === i), sd = v => { const m = mean(v); return Math.sqrt(v.reduce((a, q) => a + (q - m) ** 2, 0) / Math.max(1, v.length - 1)); };
    const d = mean(side(1)) - mean(side(0)), err = Math.sqrt((sd(side(0)) ** 2 + sd(side(1)) ** 2) / N), g = [0, 1].map(i => got.filter((_, j) => j % 2 === i).flat()), c = (i, j) => med(g[i].map(q => q[j])), off = Math.max(...got.map(v => Math.max(...v.map((q, k) => Math.hypot(q[4] - got[0][k][4], q[5] - got[0][k][5])))));
    if (process.env.LOG) console.log('  each copy: A', side(0).map(v => pc(Math.exp(v))).join(', '), '| B', side(1).map(v => pc(Math.exp(v))).join(', '));
    console.log(`${LEVEL} ${area}: B against A ${pc(Math.exp(d))} (+/- ${(err * 100).toFixed(1)}); median ${c(0, 0).toFixed(2)} / ${c(1, 0).toFixed(2)} ms, mean ${mean(g[0].map(q => q[0])).toFixed(2)} / ${mean(g[1].map(q => q[0])).toFixed(2)}, worst ${g.map(v => Math.max(...v.map(q => q[0])).toFixed(0)).join(' / ')}; solid.js mean ${g.map(v => mean(v.map(q => q[1])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[1])).toFixed(1)).join(' / ')}; camera mean ${g.map(v => mean(v.map(q => q[6])).toFixed(3)).join(' / ')}, worst ${g.map(v => Math.max(...v.map(q => q[6])).toFixed(1)).join(' / ')}; draws ${c(0, 2)} / ${c(1, 2)}, triangles ${Math.round(c(0, 3) / 1000)}k / ${Math.round(c(1, 3) / 1000)}k; he at most ${off.toFixed(2)} u apart`);
  }
  console.log(`page errors ${S.reduce((a, s) => a + s.errors.length, 0)}; ${at()} s`);
  for (const s of S) { if (s.errors.length) console.log('page error:', s.errors[0].slice(0, 160)); await s.browser.close(); s.srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
