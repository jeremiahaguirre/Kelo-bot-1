// Live check, the oil change in the garage hall (js/oilchange.js; the clock: scripts/live-clock.cjs) in the built game (_site/), from the vehicle standing in its bay to
// the last step. Every frame: his jump, the things' jumps (pan, dolly, wrenches, filters, jug), what shows up or goes away, hands to
// what they go for.   node scripts/live-oil.cjs [vehicle=A pickup truck] [shots dir]
//   TO=<step pattern> (stops there: stages run side by side), SITE, FAST=8 (job minutes / 8), DONE='{"drained":1}' or PIT=1 (an old save's v.hallWork.oil step), MAX_S=240, DRAW=1 (drawn)
//   SERVICE=hydraulics|tires (another job than the oil change, js/trackservice.js), DRIVE=1: driven in from the yard and out again, not standing in its bay
//   SKIP=1|2: only a stage of it, for working on it (see below); no proof of the whole
//   PICS=<step pattern>: pictures at those steps only (a software-drawn picture takes several seconds)
// Setup (said in every report): free will paused, noon in July, supplies said to be had, the vehicle put on its spot in the hall as left there
// by a job (v.hallStay), him outside the door; nothing drawn but the pictures.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('./perf-lib.cjs'), liveClock = require('./live-clock.cjs');
const [, , NAME = 'A pickup truck', SHOTS = ''] = process.argv, FAST = +(process.env.FAST || 8), MAX = +(process.env.MAX_S || 240);
(async () => {
  const srv = await serve(path.resolve(process.env.SITE || path.join(__dirname, '..', '_site'))), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 560, height: 400 } })).newPage(), errs = [], warns = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'warning' && /garage|hall|walk|oil|way/i.test(m.text())) warns.push(m.text().slice(0, 300)); });
  // (the draw calls themselves off but for a picture: a software-drawn frame takes a second)
  await p.addInitScript(liveClock);
  if (SHOTS) await p.addInitScript(() => { window.__draw = true; });   // (for pictures the light's own maps are drawn at the start)
  await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = pr[m]; pr[m] = function (...a) { if (window.__draw) return f.apply(this, a); }; } });
  const quiet = () => document.addEventListener('DOMContentLoaded', () => { decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; doWhenFree = () => false; freeQueue.length = 0; });
  await p.addInitScript(quiet);
  // OLD=<site dir>: first an oil change on that older build (its pit), saved once a step of it is done (OLDSTEP=1, or OLDAT=<step pattern>), then this build with that save
  if (process.env.OLD && process.env.STORE && fs.existsSync(process.env.STORE)) { const store = JSON.parse(fs.readFileSync(process.env.STORE)); await p.addInitScript(st => { for (const k in st) localStorage.setItem(k, st[k]); }, store); }   // (STORE=<file>: the save kept there, used again)
  else if (process.env.OLD) {
    const s0 = await serve(path.resolve(process.env.OLD)), q = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage(); q.on('pageerror', e => errs.push('old: ' + e.message));
    await q.addInitScript(liveClock); await q.addInitScript(quiet); await q.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; });
    await q.goto(`http://127.0.0.1:${s0.address().port}/`, { waitUntil: 'load', timeout: 120000 });
    await q.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 10, null, { timeout: 120000 }); await q.waitForTimeout(500);
    await q.evaluate(async ([name, fast, service]) => {
      state.isBusy = state.isPracticing = state.isBuilding = false; missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => []; const J0 = jobMinutesMs; jobMinutesMs = m => J0(m) / fast;
      state.belongings.push({ name, category: 'vehicle' }); const v = registerVehicle(name); v.charge = v.fuel = 90; window.__v = v.id; const f = garageHallBays().find(z => z.key === 'g2').front; Object.assign(v, { x: f.x, z: f.z + 6, rotY: Math.PI / 2 }); renderVehicles3D(); await new Promise(r => setTimeout(r, 3000)); renderVehicles3D();
      let s = boardingSpot(v); if (service !== 'oil') { const sp = hallLiftSpot(garageLiftFor(v, service)), at = hallToWorld(sp.x, sp.z); Object.assign(v, { x: at.x, z: at.z, hallStay: { x: 104, z: -80, rotY: Math.PI / 2 } }); renderVehicles3D(); s = { x: GARAGE_HALL.x + 12, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 2.5 }; } state.botPos = { ...s }; state.targetPos = { ...s }; window.__warp = true; runMachineJob('garage', { vehicle: v, service, supplied: true });
    }, [NAME, FAST, process.env.SERVICE || 'oil']);
    const step = +(process.env.OLDSTEP || 1); let o = null;
    for (let i = 0; i < 1600; i++) { o = await q.evaluate(() => { const v = state.vehicles.find(z => z.id === __v); return { step: state.moodTitle, work: v.hallWork || null, at: [v.x, v.z], oil: v.maint && v.maint.oilLevel }; }); if (process.env.LOG && i % 20 === 0) console.log('old', JSON.stringify(o)); if (o.work && o.work[process.env.SERVICE || 'oil'] >= step || process.env.OLDAT && new RegExp(process.env.OLDAT).test(o.step)) break; await q.waitForTimeout(250); }
    console.log('old build, saved at', JSON.stringify(o)); await q.evaluate(() => savePersistentBrainStateNow());
    const store = await q.evaluate(() => ({ ...localStorage })); await q.close(); s0.close(); if (process.env.STORE) fs.writeFileSync(process.env.STORE, JSON.stringify(store));
    await p.addInitScript(st => { for (const k in st) localStorage.setItem(k, st[k]); }, store);
  }
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load', timeout: 120000 });
  await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 10, null, { timeout: 120000 });
  await p.waitForTimeout(500);
  const start = await p.evaluate(async ([name, fast, done, pit, draw, skip, shots, old, service, drive]) => {
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    const R = renderer.render.bind(renderer); window.__R = R; window.__quick = !draw; window.__draw = draw || shots;
    state.isBusy = state.isPracticing = state.isBuilding = false; missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => [];
    const J0 = jobMinutesMs; jobMinutesMs = m => J0(m) / fast;
    if (!old) state.belongings.push({ name, category: 'vehicle' }); const v = old ? state.vehicles.find(q => q.name === name && (q.hallWork || q.hallStay)) : registerVehicle(name); v.charge = v.fuel = 90; window.__v = v.id; renderVehicles3D(); const loaded = old ? { at: [v.x, v.z], work: { ...v.hallWork }, oil: v.maint && v.maint.oilLevel } : null;
    await new Promise(r => setTimeout(r, 4000)); renderVehicles3D();
    if (done) v[service === 'oil' ? 'oilDone' : service === 'tires' ? 'trackDone' : 'hydDone'] = JSON.parse(done); if (pit) v.hallWork = { oil: +pit };
    const lift = garageLiftFor(v, service), sp = hallLiftSpot(lift), at = hallToWorld(sp.x, sp.z); if (!old) Object.assign(v, { x: at.x, z: at.z, rotY: Math.PI / 2, hallStay: { x: 104, z: -80, rotY: Math.PI / 2 } }); if (drive) { const f = garageHallBays().find(z => z.key === 'g2').front; Object.assign(v, { x: f.x, z: f.z + 8, rotY: Math.PI / 2 }); delete v.hallStay; readyToOperate = () => true; } renderVehicles3D();
    buildGarageHall3D(); await oilKitBuild();
    const o = old || drive ? { ...boardingSpot(v) } : { x: GARAGE_HALL.x + GARAGE_HALL_BAYS[3].x, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 2.5 }; state.botPos = { ...o }; state.targetPos = { ...o }; keloGroup.position.set(o.x, getIslandGroundHeight(o.x, o.z), o.z); keloSimSnap();
    Object.assign(window, { __j: [], __h: {}, __far: [], __res: null, __f: 0, __t0: performance.now(), __pop: [] });
    const W = q => q.getWorldPosition(new THREE.Vector3()); let last = {}, seen = {}, lt = performance.now();
    const palm = h => h.localToWorld(new THREE.Vector3(0, -KELO_PALM, 0));
    renderer.render = (sc, cam) => {
      if (sc === scene) { __f++; const now = performance.now(), dt = Math.max(0.016, (now - lt) / 1000); lt = now; const T = { kelo: keloGroup }, K = oilKit, J = oilJob;
        if (K) Object.assign(T, { pan: K.pan.g, dolly: K.dolly.g, wrench: K.tools.wrench.g, filterWrench: K.tools.filterWrench.g, nozzle: K.nozzle, jug: K.jug, funnel: K.funnel }); if (K && K.hyd) Object.assign(T, { hyd: K.hyd.g, hydNozzle: K.hyd.nozzle.g }); if (J && J.ring) Object.assign(T, { ring: J.ring, nut: J.nut }); if (typeof trackKit !== 'undefined' && trackKit) T.gun = trackKit.gun; { const m = vehicleMeshes[v.id], u = m && m.userData; if (m && wnTrip.active) { if (u.boom && u.stick) T.stick = u.stick; if (u.blade) T.blade = u.blade; } } if (J && J.can) T.can = J.can; if (J && J.plug) T.plug = J.plug;
        for (const [n, o] of Object.entries(T)) { let vis = true; for (let q = o; q; q = q.parent) { if (!q.visible) vis = false; if (!q.parent && q !== scene) vis = false; } const c = W(o), d = last[n] && vis && seen[n] ? c.distanceTo(last[n]) : 0; if (d > Math.max(n === 'kelo' && state.riding ? 0.5 : 0.25, 6 * dt)) __j.push([n, +d.toFixed(2), +dt.toFixed(3), state.moodTitle.slice(0, 44), Math.round((now - __t0) / 100) / 10, state.riding ? 'riding' : 'on foot', +c.x.toFixed(1), +c.z.toFixed(1)]); last[n] = c; seen[n] = vis; }
        // (parts that change hands: how many there are to see, on the grate, the shelf, the machine, in his hands)
        if (K) { const n = [K.filterNew, K.filterOld, K.airNew, K.airOld, K.shelfFilter, K.shelfAir, K.jug].map(q => +q.visible).join('') + (J && J.can && J.can.parent ? +J.can.visible : '-') + (carriedObject ? 'C' : '.') + (keloHand.down ? 'd' : '') + (keloHand.up ? 'u' : ''); if (n !== window.__n) { __pop.push([Math.round((now - __t0) / 100) / 10, n, state.moodTitle.slice(0, 40)]); window.__n = n; } }
        const ho = keloHandoffReach(), t = keloReachTargets(), H = [palm(keloLeftHand), palm(keloRightHand)]; let cm = null, how = '';
        if (ho && ho.w > 0.95) { how = 'take/set: '; cm = Math.max(ho.l ? ho.l.distanceTo(H[0]) : 0, ho.r ? ho.r.distanceTo(H[1]) : 0); }
        else if (t && keloIK.reachW > 0.95 && !(ho && ho.w > 0.05)) { how = 'on: '; cm = 0; const l = t.l || t.both, r = t.r || t.both; if (l && keloIK.reachWL > 0.95) cm = Math.max(cm, l.distanceTo(H[0])); if (r && keloIK.reachWR > 0.95) cm = Math.max(cm, r.distanceTo(H[1])); }   /* (each hand once it is there: one on its way holds nothing yet) */
        if (cm !== null && hallTrip.active) { const key = how + state.moodTitle.replace(/\[Step[^\]]*\] | ·.*/g, '').slice(0, 52); window.__dbg = key; (__h[key] = __h[key] || []).push(cm / 1.6 * 100); if (cm / 1.6 > 0.2) { const q = ho && ho.w > 0.95 ? ho.r || ho.l : t.r || t.l || t.both, k = keloGroup.position; __far.push([key.slice(0, 40), Math.round(cm / 1.6 * 100), +(q.y - k.y).toFixed(2), +Math.hypot(q.x - k.x, q.z - k.z).toFixed(2), +(indoorTrip.crouch || 0).toFixed(2)]); } } }
      if (window.__quick) { if (sc === scene) [keloGroup, wnBuilt.hall, vehicleMeshes[v.id]].forEach(q => q && q.updateMatrixWorld()); return; } return R(sc, cam); };
    if (skip) {   // (SKIP=1: gloves off, the pan stands under the machine already; SKIP=2: gloves off)
      nitrileOn = nitrileOff = async () => true;
      if (skip === '1') oilBringPan = async () => { const K = oilKit, s = oilJob.S.heavy ? [1, 1, 1] : [0.68, 0.42, 0.68]; [K.filterNew, K.filterOld].forEach(f => f.scale.set(...s)); K.filterNew.visible = K.airNew.visible = true; K.shelfFilter.visible = K.shelfAir.visible = false; oilPut(K.pan, oilJob.S.pan); return true; };
    }
    window.__warp = true;
    runMachineJob('garage', { vehicle: v, service, supplied: true }).then(r => { __res = JSON.stringify(r) || 'undefined'; }, e => { __res = 'error ' + e.message; });
    return { v: v.kind, lift, loaded };
  }, [NAME, FAST, process.env.DONE || '', process.env.PIT || '', process.env.DRAW === '1', process.env.SKIP || '', Boolean(SHOTS), Boolean(process.env.OLD), process.env.SERVICE || 'oil', process.env.DRIVE === '1']);
  console.log('start', JSON.stringify(start));
  let last = '', n = 0; const t0 = Date.now();
  while ((Date.now() - t0) / 1000 < MAX) {
    const s = await p.evaluate(() => ({ step: state.moodTitle, k: keloGroup.position.toArray().map((x, i) => +(x - [GARAGE_HALL.x, 0, GARAGE_HALL.z][i]).toFixed(1)), pan: oilKit && [oilKit.pan.x, oilKit.pan.z, oilKit.pan.h].map(x => +x.toFixed(1)), lift: +(wnTrip.liftH || 0).toFixed(2), gl: nitrileWorn(), oil: (state.vehicles.find(q => q.id === __v).maint || {}).oilLevel, res: __res }));
    if (s.step !== last) { console.log(`${Math.round((Date.now() - t0) / 1000)}s`, JSON.stringify(s)); last = s.step;
      if (SHOTS && new RegExp(process.env.PICS || '.').test(s.step)) { await p.waitForTimeout(250); fs.mkdirSync(SHOTS, { recursive: true }); const url = await p.evaluate(() => { const k = keloGroup.position, r = camera.clone(), f = keloGroup.rotation.y, a = f + 2.0; r.near = 0.1; const low = (wnTrip.liftH || 0) > 0.3; if (low) { r.position.set(k.x + Math.sin(f - 0.95) * 1.75, k.y + 1.25, k.z + Math.cos(f - 0.95) * 1.75); r.lookAt(k.x + Math.sin(f) * 0.25, k.y + 1.55, k.z + Math.cos(f) * 0.25); } else { r.position.set(k.x + Math.sin(a) * 3.6, k.y + 2.2, k.z + Math.cos(a) * 3.6); r.lookAt(k.x + Math.sin(f) * 0.5, k.y + 1.2, k.z + Math.cos(f) * 0.5); } r.updateMatrixWorld(); __R(scene, r); return renderer.domElement.toDataURL('image/jpeg', 0.8); }); fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${s.step.replace(/\[[^\]]*\]/, '').replace(/[^a-z]+/gi, '-').slice(0, 40)}.jpg`), Buffer.from(url.split(',')[1], 'base64')); } }
    // (a machine of the job runs by itself, the parts washer: its time passes and he comes back for it, to the job's end)
    if (s.res === '"running"') { await p.evaluate(() => { const c = workshopState().cycles.find(q => q.alone); if (!c || state.isPracticing) return; c.startAt -= c.durMs; __res = null; wsCollectCycle(c).then(r => { __res = JSON.stringify(r) || 'undefined'; }, e => { __res = 'error ' + e.message; }); }); await p.waitForTimeout(250); continue; }
    if (s.res !== null || process.env.TO && new RegExp(process.env.TO).test(s.step)) break; await p.waitForTimeout(250);
  }
  await p.evaluate(() => { window.__warp = false; });
  const o = await p.evaluate(() => { const v = state.vehicles.find(q => q.id === __v); return { h: __h, j: __j, far: __far, pop: __pop, res: __res, fps: __f / (performance.now() - __t0) * 1000, done: v.oilDone || v.hydDone || null, work: v.hallWork || null, oil: v.maint && v.maint.oilLevel, carry: Boolean(carriedObject), gloves: nitrileWorn(), pan: oilKit && [oilKit.pan.x, oilKit.pan.z, oilKit.pan.h, oilKit.pan.level], dolly: oilKit && [oilKit.dolly.x, oilKit.dolly.z] }; });
  let worst = 0; for (const [k, a] of Object.entries(o.h)) { const top = Math.max(...a), i = a.indexOf(top), by = top > 18 ? ` | frame ${i}: ${a.slice(Math.max(0, i - 3), i + 6).map(q => q.toFixed(0)).join(' ')}` : ''; a.sort((x, y) => x - y); worst = Math.max(worst, a[a.length - 1]); console.log(`hands cm | ${k} | ${a.length} | median ${a[a.length >> 1].toFixed(1)} | max ${a[a.length - 1].toFixed(1)}${by}`); }
  console.log('worst hand', worst.toFixed(1), '| over 20 [step, cm, height, out, crouch]', JSON.stringify(o.far.filter((x, i) => i % Math.ceil(o.far.length / 14 || 1) === 0)));
  console.log('seen [s, new filter old filter new air old air shelf filter shelf air jug | on machine | in hands]', JSON.stringify(o.pop));
  delete o.h; delete o.far; delete o.pop; o.jumps = o.j.length; const every = Math.ceil(o.j.length / 24) || 1; o.j = o.j.filter((x, i) => i % every === 0 || i === o.jumps - 1); console.log(JSON.stringify(o)); console.log('page errors', errs.length, errs.slice(0, 3).join(' | '), '| warnings', warns.slice(0, 5).join(' || '));
  await b.close(); srv.close(); process.exit(errs.length || o.res === null && !process.env.TO ? 1 : 0);
})();
