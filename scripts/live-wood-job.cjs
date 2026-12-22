// Live check, one job in the north building start to finish in the built game (_site/): his jumps and his hands' distance to
// what they reach for, hold or carry, on every rendered frame.
//   npm run build:site && QUICK=1 node scripts/live-wood-job.cjs [job=woodshop] [options JSON] [shots dir]
// Setup (said in every report): free will paused from the bundle's first moment, noon in July, the job known, its supplies
// given (and an electric forklift he knows how to drive; kept in the Workshop, so heavy stock still has to come up by the forklift), job times shortened (FILL=1: not the
// bench filling; CYCLE_S=8: the machine's cycle). QUICK=1: nothing drawn, a game's frame rate.
// UP=1: heavy stock is on its floor already (no forklift trip; not for sheets, which are loaded from their pallet).
// STORE=1: the supplies start on the Storehouse shelves, not in the Workshop. RELOAD=1: the page is reloaded once the sheet lies on
// the router's bed and he is at it, before the cut, and the same job started again. Sheets owned, wallet and forklift runs are printed.
// WARP=1: QUICK and more: its own clock (scripts/live-clock.cjs), many times faster than a real-time run.
// RETURN=1: an unattended machine is done at once and he comes back for it. MAX_S, PORT, SITE as in live-garage-hall.cjs.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.env.SITE || path.join(__dirname, '..', '_site')), PORT = +(process.env.PORT || 8971), [, , JOB = 'woodshop', OPTS = '{"make":"side table"}', SHOTS = ''] = process.argv;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const PAUSE = () => { decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
  const q = doWhenFree; doWhenFree = (f, o = {}) => /^ws-collect/.test(o.key || '') ? q(f, o) : false; freeQueue.length = 0; };
const server = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p);
  if (p === '/pause.js') { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(`(${PAUSE})();`); }
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  if (/index\.html$/.test(f)) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end(fs.readFileSync(f, 'utf8').replace(/(<script src="\.\/js\/kelo\.[^>]*><\/script>)/, m => `${m}<script src="./pause.js"></script>`)); }
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
server.listen(PORT, async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 480, height: 320 } })).newPage(), errs = [], warns = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'warning' && /north|wood|walk|job|router/i.test(m.text())) warns.push(m.text().slice(0, 300)); });
  // (WARP=1: the page's own clock, 30 even frames a second as fast as the machine gets through them, nothing drawn: a job in minutes)
  if (process.env.WARP === '1') { await p.addInitScript(require('./live-clock.cjs')); await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; document.addEventListener('DOMContentLoaded', () => { setTimeout(() => { window.__warp = true; }, 3000); }); }); }
  await p.goto(`http://localhost:${PORT}/`, { waitUntil: 'load', timeout: 120000 });
  const setup = async again => {
  await p.evaluate(() => { const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay(); });
  await p.waitForTimeout(8000);
  for (let i = 0, ok = 0; i < 120 && ok < 4; i++) { ok = (await p.evaluate(() => keloIsFree() && !indoorTrip.active && !state.isWalking && !state.isBusy && !state.isPracticing && !vehDriveRunning && !state.riding)) ? ok + 1 : 0; await p.waitForTimeout(500); }
  console.log(again ? 'after the reload' : 'start', JSON.stringify(await p.evaluate(([JOB, opts, quick, fill, cyc, up, only, store, again]) => {
    window.__quick = quick;
    const def = WORKSHOP_MACHINES[JOB], w = workshopState();
    [JOB, def.learnAs].filter(Boolean).forEach(k => { w.known[k] = { at: Date.now(), from: [] }; });
    w.kept = w.kept || {};
    for (const k of jobNeeds(def, opts)) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k) && !again) { (s.kind === 'stock' || s.kind === 'consumable' ? state.belongings : state.toolInventory).push(s.kind === 'stock' || s.kind === 'consumable' ? { name: s.ask, category: 'material' } : s.ask); if (!store) w.kept[s.ask.toLowerCase()] = 1; } }
    if (up) wsHeavyForJob(def, opts).forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; });
    if (WS_CYCLES[JOB]) WS_CYCLES[JOB] = { ...WS_CYCLES[JOB], hours: cyc * 1000 / wsWorldHourMs() };
    if (typeof woodFillSpeed !== 'undefined') woodFillSpeed = fill;
    buildWorkshop3D(); const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); renderVehicles3D(); }
    theForklift().charge = 95; readyToOperate = () => true;
    window.__fl = []; for (const n of ['forkliftSupplyDelivery', 'forkliftSheetToBed']) { const f = window[n]; window[n] = (...a) => { window.__fl.push(n); return f(...a); }; }
    window.__stock = () => { const m = typeof workshopModel === 'function' && workshopModel(JOB), q = m && m.userData.sheet; return { sheets: ownedItemNames().filter(n => /4x8 sheet/i.test(n)).length, wallet: state.wallet && (state.wallet.balance ?? state.wallet), forklift: window.__fl.slice(), noted: (workshopState().bedSheets || {})[JOB] || null, up: { ...wsUpstairs() }, drawnAt: q ? q.getWorldPosition(new THREE.Vector3()).toArray().map(v => +v.toFixed(3)) : null }; };
    window.__j = []; window.__h = {}; window.__far = []; window.__res = null; window.__f = 0; window.__t0 = performance.now();
    const R = renderer.render.bind(renderer), W = q => q.getWorldPosition(new THREE.Vector3()); let lk, lt = 0, d0 = 0, lc = null, lco = null;
    renderer.render = (sc, cam) => {
      if (sc === scene) { window.__f++; const k = keloGroup.position.clone(), d1 = Math.max(0.016, (performance.now() - lt) / 1000), dt = Math.max(d1, d0); d0 = d1; lt = performance.now();   // (the longer of two frames: he moves by the frame before's time, and a steady 9 units/s run read as jumps at 12 fps)
        const drv = Boolean(state.riding || workshopTrip.forkliftPose);
        if (lk && k.distanceTo(lk) > Math.max(0.5, (drv ? 14 : 9) * dt)) window.__j.push(['kelo', +k.distanceTo(lk).toFixed(2), +dt.toFixed(3), state.moodTitle, state.riding ? (state.vehicles.find(q => q.id === state.riding) || {}).kind || 'riding' : 'on foot']);
        lk = k;
        // (what he carries: in one frame no further than he could swing it)
        if (carriedObject && carriedObject.parent) { const c = W(carriedObject); if (lco === carriedObject && lc && c.distanceTo(lc) > Math.max(0.6, 9 * dt)) window.__j.push(['carried', +c.distanceTo(lc).toFixed(2), +dt.toFixed(2), state.moodTitle]); lc = c; lco = carriedObject; } else lco = null;
        if (wnJobTrip.active) { const H = [W(keloLeftHand), W(keloRightHand)], ho = keloHandoffReach(), t = keloReachTargets(); let cm = null, how = '';
          if (ho && ho.w > 0.95) { how = 'hand-off: '; cm = Math.max(ho.l ? ho.l.distanceTo(H[0]) : 0, ho.r ? ho.r.distanceTo(H[1]) : 0); }
          else if (t && keloIK.reachW > 0.95 && !(ho && ho.w > 0.05)) { cm = 0; const l = t.l || t.both, r = t.r || t.both; if (l && keloIK.reachWL > 0.95) cm = Math.max(cm, l.distanceTo(H[0])); if (r && keloIK.reachWR > 0.95) cm = Math.max(cm, r.distanceTo(H[1]));   /* (each hand once it is there: one on its way holds nothing yet) */ how = keloReach.held ? 'held: ' : 'control: '; }
          else if (carriedObject && !ho && !(keloHand.up && !keloHand.up.attached)) { const bx = new THREE.Box3().setFromObject(carriedObject), g = keloCarrySize(carriedObject), D = [bx.distanceToPoint(H[0]), bx.distanceToPoint(H[1])]; how = 'carrying: '; cm = Math.max(g.x, g.z) < 0.5 ? Math.min(...D) : Math.max(...D); }
          const key = how + (state.isWalking ? 'walking: ' : '') + String(state.moodTitle).replace(/\[Step[^\]]*\] | ·.*/g, '');
          if (cm !== null) { (window.__h[key] = window.__h[key] || []).push(cm / 1.6 * 100);
            if (cm / 1.6 > 0.2) { const q = ho && ho.w > 0.95 ? ho : t || {}; window.__far.push([key.slice(0, 44), window.__h[key].length, Math.round(cm / 1.6 * 100), ...['l', 'r'].map(s => { const g = q[s] || q.both; return g ? [+(g.y - k.y).toFixed(2), +Math.hypot(g.x - k.x, g.z - k.z).toFixed(2)] : null; }), k.toArray().map(v => +v.toFixed(2)), indoorTrip.pos && [+indoorTrip.pos.x.toFixed(2), +indoorTrip.pos.y.toFixed(2), +indoorTrip.pos.z.toFixed(2)], [+keloIK.reachWL.toFixed(2), +keloIK.reachPosL.distanceTo((ho && ho.l) || (t && (t.l || t.both)) || k).toFixed(2)]]); } } }
      }
      if (window.__quick && sc === scene) { sc.updateMatrixWorld(); return; } return R(sc, cam); };
    // COLLECT=1: the machine has just finished its run by itself; he comes for the part (as after a reload)
    const collect = () => { const pl = def.plan(opts), rec = { id: 'c1', key: JOB, job: { ...opts, product: pl.product }, product: pl.product, title: 'Routing', alone: true, startAt: Date.now() - 2000, durMs: 1000, doneMs: 0, stopIdx: 0, stopKey: JOB, floor: def.floor }; workshopState().cycles.push(rec);
      const s = NORTH_BUILDING, o = { x: s.x + s.doors.south.x, z: s.z + s.d / 2 + 3 }; state.botPos = { ...o }; state.targetPos = { ...o }; keloGroup.position.x = o.x; keloGroup.position.z = o.z; lk = null; return wsCollectCycle(rec); };
    (only ? collect() : runMachineJob(JOB, opts)).then(r => { window.__res = r === undefined ? 'undefined' : r; }, e => { window.__res = 'error ' + e.message; });
    return { needs: jobNeeds(def, opts), missing: missingSupplies(def, opts), stock: __stock(), heavy: wsHeavyForJob(def, opts).map(h => h.name) };
  }, [JOB, JSON.parse(OPTS), process.env.QUICK === '1', +(process.env.FILL || 200), +(process.env.CYCLE_S || 8), process.env.UP === '1', process.env.COLLECT === '1', process.env.STORE === '1', again])));
  };
  await setup(false);
  let last = '', back = false, shot = 0, reloaded = process.env.RELOAD !== '1';
  const report = async () => {
  const o = await p.evaluate(() => ({ h: __h, j: __j, far: __far, res: __res, fps: __f / (performance.now() - __t0) * 1000, made: workshopState().made.slice(0, 1), carried: carriedObject ? `${carriedObject.name || ''} ${JSON.stringify(Object.fromEntries(Object.entries(carriedObject.userData).filter(([, v]) => typeof v !== 'object' && typeof v !== 'function')))} ${new THREE.Box3().setFromObject(carriedObject).getSize(new THREE.Vector3()).toArray().map(x => x.toFixed(2))}`.slice(0, 300) : false }));
  for (const [k, a] of Object.entries(o.h)) { a.sort((x, y) => x - y); console.log(`hands cm | ${k} | frames ${a.length} | median ${a[a.length >> 1].toFixed(1)} | p95 ${a[Math.floor(a.length * 0.95)].toFixed(1)} | max ${a[a.length - 1].toFixed(1)}`); }
  const n = {}; console.log('over 20 cm [step, frame, cm, left [height, out], right, he stands, trip, [weight, reach lag]]', JSON.stringify(o.far.filter(x => (n[x[0]] = (n[x[0]] || 0) + 1) % +(process.env.EVERY || 8) === 1).slice(0, 40)), 'frames', o.far.length);
  console.log('stock', JSON.stringify(await p.evaluate(() => __stock())));
  console.log('fps', o.fps.toFixed(1), '| jumps', o.j.length, JSON.stringify(o.j.slice(0, 10)));
  console.log('result', o.res, '| made', JSON.stringify(o.made), '| carrying at the end', o.carried, '| page errors', errs.length, errs.slice(0, 3).join(' | '), '| warnings', [...new Set(warns)].slice(0, 6).join(' || '));
  };
  for (let t = 0; t < +(process.env.MAX_S || 540); t++) {
    const s = await p.evaluate(() => ({ step: state.moodTitle, fl: wnJobTrip.active ? wnJobTrip.floor : 0, res: window.__res, say: (state.speechBubble || '').slice(0, 70), cy: workshopState().cycles.length }));
    if (s.step !== last) { console.log(`${t}s`, s.fl, s.step, '|', s.say); last = s.step;
      if (SHOTS && s.fl) { await p.waitForTimeout(900); fs.mkdirSync(SHOTS, { recursive: true }); const url = await p.evaluate(() => { window.__quick = false; const k = keloGroup.position, r = camera.clone(), f = keloGroup.rotation.y; r.near = 0.1; r.position.set(k.x + Math.sin(f + 2.3) * 3.6, k.y + 3.2, k.z + Math.cos(f + 2.3) * 3.6); r.lookAt(k.x + Math.sin(f) * 0.7, k.y + 1.2, k.z + Math.cos(f) * 0.7); r.updateMatrixWorld(); renderer.render(scene, r); const u = renderer.domElement.toDataURL('image/jpeg', 0.8); window.__quick = true; return u; });
        fs.writeFileSync(path.join(SHOTS, `${String(++shot).padStart(2, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64')); } }
    if (!reloaded && s.fl && await p.evaluate(() => { const q = __stock(); return Boolean(q.noted && q.drawnAt && /CAM|toolpath|squar|sheet/i.test(state.moodTitle)); })) {
      reloaded = true; await report(); console.log(`--- reload at "${s.step}"`); await p.reload({ waitUntil: 'load', timeout: 120000 }); await setup(true); last = ''; continue; }
    if (s.res === 'running' && process.env.RETURN && !back) { back = true; console.log('the machine is done: he comes back'); await p.evaluate(() => { const c = workshopState().cycles; c.forEach(x => { x.startAt = Date.now() - x.durMs - 1000; }); window.__res = null; const rec = c[0]; const go = () => wsCollectCycle(rec).then(r => { if (r === false && workshopState().cycles.includes(rec)) setTimeout(go, 1000); else window.__res = r; }); go(); }); continue; }
    if (s.res !== null) break;
    await p.waitForTimeout(700);
  }
  await report();
  await b.close(); server.close();
});
