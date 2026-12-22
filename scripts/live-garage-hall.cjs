// Live check, a garage job in the north yard's garage hall (js/garagehall.js) in the built game (_site/): the vehicle
// driven in through the bay door, lifted, worked on with his hands on the parts, backed out. Every rendered frame:
// his and the vehicle's jump since the last frame, hands to what they reach for.
// RETURN=1, RELOAD=<step>, TOW=1 (it stands broken down 45 out on the yard with a tow truck by the hall): see below.
//   npm run build:site && node scripts/live-garage-hall.cjs [service=tires] [vehicle name=A pickup truck] [shots dir]
// Setup (said in every report): free will paused, noon in July, supplies said to be had, the vehicle given and put in front of the
// hall with him beside it, job times shortened (WS_CYCLES garage hours / 600).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), PORT = +(process.env.PORT || 8961), [, , SVC = 'tires', NAME = 'A pickup truck', SHOTS = ''] = process.argv;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
// (free will paused: no new activity, no queued errand but the job's own; from the bundle's own first moment on, see the server, BUG-107: a
// practice drive under way looked free, and the hall drive was refused while it went on; a visit indoors put him back at its own door)
const PAUSE = () => { decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; const q = doWhenFree; doWhenFree = (f, o = {}) => /^ws-collect/.test(o.key || '') ? q(f, o) : false; freeQueue.length = 0; };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (p === '/pause.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(`(${PAUSE})();`); }   // (the page's CSP takes no inline script)
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } if (/index\.html$/.test(f)) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(fs.readFileSync(f, 'utf8').replace(/(<script src="\.\/js\/kelo\.[^>]*><\/script>)/, m => `${m}<script src="./pause.js"></script>`)); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage(), errs = [], warns = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'warning' && /garage|hall|walk/i.test(m.text())) warns.push(m.text().slice(0, 420)); });
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load' });
  // (a drive that is refused says why, and who drives: the caller of the drive under way)
  await p.evaluate(() => { const D = driveVehicle; let by = ''; driveVehicle = async (x, ...q) => { const was = { id: x.id, name: x.name, running: vehDriveRunning, riding: state.riding, by, at: keloAtVehicle(x) };
    if (!vehDriveRunning) by = `${x.name} ${q[1] || ''} ${new Error().stack.split('\n').slice(2, 6).map(l => l.trim().split(' ')[l.includes('async') ? 2 : 1]).join('<')}`; const r = await D(x, ...q); if (r === false) console.warn('garage drive refused', JSON.stringify(was)); return r; }; });
  await p.evaluate(() => { const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay(); });
  await p.evaluate(q => { window.__quick = q; }, process.env.QUICK === '1');   // (QUICK=1: nothing drawn, a game's frame rate)
  await p.waitForTimeout(12000);
  for (let i = 0, ok = 0; i < 180 && ok < 5; i++) { ok = (await p.evaluate(() => keloIsFree() && !indoorTrip.active && !state.isWalking && !state.isBusy && !state.isPracticing && !vehDriveRunning && !state.riding)) ? ok + 1 : 0; if (i % 20 === 19) console.log('waiting', await p.evaluate(() => [state.moodTitle, state.isWalking, state.isBusy, state.isPracticing, vehDriveRunning, state.riding, state.isSleeping, choreRunning].join(' | '))); await p.waitForTimeout(1000); }
  if (!(await p.evaluate(() => keloIsFree() && !state.isPracticing && !vehDriveRunning && !state.riding))) { console.log('he never came free: no run', await p.evaluate(() => state.moodTitle)); process.exit(1); }
  console.log('start', JSON.stringify(await p.evaluate(([svc, name, tow]) => {
    state.isBusy = state.isPracticing = state.isBuilding = false;
    WS_CYCLES.garage.steps.forEach(s => { s[1] /= 600; });
    state.belongings.push({ name, category: 'vehicle' });
    const v = registerVehicle(name); v.charge = 90; v.fuel = 90; window.__v = v.id;
    const f = garageHallBays().find(q => q.key === 'g4').front;
    Object.assign(v, { x: f.x + 2, z: f.z + 25, rotY: Math.PI / 2 }); renderVehicles3D();
    if (tow) {   // (broken down away from the hall, a tow truck by the hall: towed in first, js/maintenance.js maintTowIn)
      const t = registerVehicle('A heavy wrecker tow truck'); t.charge = t.fuel = 90; Object.assign(t, { x: f.x - 12, z: f.z + 14, rotY: Math.PI / 2 }); readyToOperate = () => true;
      const at = f.z + 45; Object.assign(v, { z: at, broken: { at: Date.now(), why: 'test', part: svc === 'hydraulics' ? 'hydraulics' : svc, x: v.x, z: at } }); renderVehicles3D();
    }
    const s = boardingSpot(v); state.botPos = { ...s }; state.targetPos = { ...s }; keloGroup.position.x = s.x; keloGroup.position.z = s.z;
    missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => [];
    window.__j = []; window.__h = {}; window.__res = null; window.__lift = 0; window.__f = 0; window.__t0 = performance.now();
    const R = renderer.render.bind(renderer), W = o => o.getWorldPosition(new THREE.Vector3()); let lk, lv, lt = 0;
    renderer.render = (sc, cam) => {
      if (sc === scene) { window.__f++; const k = keloGroup.position.clone(), m = vehicleMeshes[v.id], q = m && m.position.clone(), dt = Math.max(0.016, (performance.now() - lt) / 1000); lt = performance.now();
        if (lk && k.distanceTo(lk) > Math.max(0.5, (state.riding ? 14 : 9) * dt)) window.__j.push(['kelo', +k.distanceTo(lk).toFixed(2), +dt.toFixed(2), state.moodTitle]);
        if (lv && q && q.distanceTo(lv) > Math.max(0.4, 14 * dt)) window.__j.push(['vehicle', +q.distanceTo(lv).toFixed(2), +dt.toFixed(2), state.moodTitle]);
        lk = k; lv = q; window.__lift = Math.max(window.__lift, wnTrip.liftH || 0); if (wnTrip.lift && wnTrip.active && m && state.riding !== v.id) window.__off = Math.max(window.__off || 0, Math.abs(m.position.y - (WORKSHOP_PAD_Y + HALL_FLOOR_Y + (wnTrip.liftH || 0))));
        // (hands to what they go for: the hand-off's points while he takes or sets down a thing, else the thing he holds, else
        // the points his hands are held on)
        if (hallTrip.active) { const H = [W(keloLeftHand), W(keloRightHand)], ho = keloHandoffReach(), t = keloReachTargets(); let cm = null, how = '';
          if (ho && ho.w > 0.95) { how = 'hand-off: '; cm = Math.max(ho.l ? ho.l.distanceTo(H[0]) : 0, ho.r ? ho.r.distanceTo(H[1]) : 0); }
          else if (t && keloIK.reachW > 0.95 && !(ho && ho.w > 0.05)) { cm = 0; const l = t.l || t.both, r = t.r || t.both; if (l) cm = Math.max(cm, l.distanceTo(H[0])); if (r) cm = Math.max(cm, r.distanceTo(H[1])); how = (keloReach.held ? 'held: ' : 'control: '); }
          else if (carriedObject && !ho && !(keloHand.up && !keloHand.up.attached)) { const bx = new THREE.Box3().setFromObject(carriedObject); how = 'carrying: '; { const g = keloCarrySize(carriedObject), D = [bx.distanceToPoint(H[0]), bx.distanceToPoint(H[1])]; cm = Math.max(g.x, g.z) < 0.5 ? Math.min(...D) : Math.max(...D); }   /* (a small thing is in his right fist) */ }
          const key = how + (state.isWalking ? 'walking: ' : '') + state.moodTitle.replace(/\[Step[^\]]*\] | ·.*/g, '');
          // (every tenth frame over 20 cm: how far off, the target's height over his feet and its distance out)
          if (cm / 1.6 > 0.2) { const T = ho && ho.w > 0.95 ? ho.l : t && (t.l || t.both) || (carriedObject ? W(carriedObject) : H[0]); (window.__far = window.__far || []).push([key.slice(0, 48), window.__h[key] ? window.__h[key].length : 0, Math.round(cm / 1.6 * 100), +(T.y - k.y).toFixed(2), +Math.hypot(T.x - k.x, T.z - k.z).toFixed(2), +(indoorTrip.crouch || 0).toFixed(2)]); }
          if (cm !== null) (window.__h[key] = window.__h[key] || []).push(cm / 1.6 * 100); else window.__none = (window.__none || 0) + 1; } }
      if (window.__quick && sc === scene) { sc.updateMatrixWorld(); return; } return R(sc, cam); };
    runMachineJob('garage', { vehicle: v, service: svc, supplied: true }).then(r => { window.__res = r === undefined ? 'undefined' : r; }, e => { window.__res = 'error ' + e.message; });
    return { v: v.name, size: vehicleSizeOf(v), lift: garageLiftFor(v, svc) };
  }, [SVC, NAME, process.env.TOW === '1'])));
  let last = '', n = 0, reloaded = false, back = false;
  for (let t = 0; t < +(process.env.MAX_S || 420); t++) {
    const s = await p.evaluate(() => { const v = state.vehicles.find(x => x.id === __v), m = vehicleMeshes[__v]; return { step: state.moodTitle, say: (state.speechBubble || '').slice(0, 60), k: keloGroup.position.toArray().map(x => +x.toFixed(1)), v: m.position.toArray().map(x => +x.toFixed(1)), lift: +(wnTrip.liftH || 0).toFixed(1), carry: Boolean(carriedObject), res: __res }; });
    if (s.step !== last) { console.log(`${t}s`, JSON.stringify(s)); last = s.step;
      if (SHOTS) { await p.waitForTimeout(500); fs.mkdirSync(SHOTS, { recursive: true }); const url = await p.evaluate(() => { const k = keloGroup.position, r = camera.clone(); r.near = 0.1; const f = keloGroup.rotation.y, a = f + 2.2; r.position.set(k.x + Math.sin(a) * 4.2, k.y + 3.1, k.z + Math.cos(a) * 4.2); r.lookAt(k.x + Math.sin(f) * 0.8, k.y + 1.3, k.z + Math.cos(f) * 0.8); r.updateMatrixWorld(); const q0 = window.__quick; window.__quick = false; renderer.render(scene, r); window.__quick = q0; return renderer.domElement.toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(path.join(SHOTS, `${String(++n).padStart(2, '0')}-${s.step.replace(/[^a-z]+/gi, '-').slice(0, 40)}.jpg`), Buffer.from(url.split(',')[1], 'base64')); } }
    // RELOAD=<step pattern>: the page is loaded again in the middle of that step (hands are not measured after it)
    if (process.env.RELOAD && !reloaded && new RegExp(process.env.RELOAD).test(s.step)) {
      reloaded = true; await p.waitForTimeout(1500); await p.evaluate(() => savePersistentBrainState());
      const id = await p.evaluate(() => __v), ver = await p.evaluate(() => JSON.stringify({ cyc: workshopState().cycles.map(c => [c.stopKey, c.title, Math.round(c.doneMs || 0)]) }));
      console.log('RELOAD at', s.step, ver); await p.reload({ waitUntil: 'load' });
      await p.evaluate(([id]) => { window.__v = id; window.__j = []; window.__h = {}; window.__res = null; window.__f = 0; window.__t0 = performance.now(); window.__lift = 0; missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => [];
        WS_CYCLES.garage.steps.forEach(s => { s[1] /= 600; }); const R = renderer.render.bind(renderer); renderer.render = (sc, cam) => { window.__f++; if (sc === scene && window.__quick !== false) { sc.updateMatrixWorld(); return; } return R(sc, cam); }; }, [id]);
      await p.waitForFunction(() => vehicleMeshes[__v], null, { timeout: 60000 }); back = true;
      console.log('after', JSON.stringify(await p.evaluate(() => { const v = state.vehicles.find(x => x.id === __v), h = hallModels.hoist; return { v: [v.x, v.z], stay: v.hallStay || null, engineOut: v.engineOut || null, engine: h ? h.userData.engine.visible : null, cyc: workshopState().cycles.map(c => [c.stopKey, c.title]) }; }))); continue;
    }
    // RETURN=1: the unattended machine is done at once, and he comes back for the rest
    if (s.res === 'running' && process.env.RETURN && !back) { back = true; console.log('the machine is done: he comes back'); await p.evaluate(() => { workshopState().cycles.forEach(c => { c.startAt = Date.now() - c.durMs - 1000; }); window.__res = null; }); continue; }
    if (back && s.res === null && !(await p.evaluate(() => workshopState().cycles.length || workshopTrip.active || hallTrip.active || wnTrip.active || state.isBusy || state.riding))) { await p.evaluate(() => { window.__res = 'back and finished'; }); }
    if (s.res !== null) break;
    await p.waitForTimeout(700);
  }
  const o = await p.evaluate(() => ({ h: __h, j: __j, lift: __lift, off: window.__off, res: __res, v: state.vehicles.find(x => x.id === __v), fps: __f / (performance.now() - __t0) * 1000, cyc: workshopState().cycles.map(c => [c.key, c.stopKey, c.title]) }));
  for (const [k, a] of Object.entries(o.h)) { a.sort((x, y) => x - y); console.log(`hands cm | ${k} | frames ${a.length} | median ${a[a.length >> 1].toFixed(1)} | p95 ${a[Math.floor(a.length * 0.95)].toFixed(1)} | max ${a[a.length - 1].toFixed(1)}`); }
  console.log('over 20 cm [step, frame, cm, height, out, crouch]', JSON.stringify(((await p.evaluate(() => window.__far)) || []).filter((x, i) => i % 10 === 0).slice(0, 40)));
  console.log('fps', o.fps.toFixed(1), 'jumps', o.j.length, JSON.stringify(o.j.slice(0, 8)), '| highest lift', o.lift.toFixed(2), 'vehicle off its lift at most', (o.off || 0).toFixed(3), '| vehicle', o.v.x, o.v.z, 'stay', JSON.stringify(o.v.hallStay || null), 'cycles', JSON.stringify(o.cyc));
  console.log('result', o.res, '| page errors', errs.length, errs.slice(0, 3).join(' | '), '| warnings', warns.slice(0, 5).join(' || '));
  await b.close(); server.close();
});
