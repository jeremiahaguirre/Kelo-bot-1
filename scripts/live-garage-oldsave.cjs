// A save from a build where the car garage was still on Workshop floor 2, made in the middle of a tire job there with the
// vehicle on the lift, loaded on this build: the vehicle comes out on the north yard and he finishes the job in the hall.
//   node scripts/live-garage-oldsave.cjs <oldSiteDir> <newSiteDir> [step pattern=Demounting] [service=tires] [vehicle=A mountain bike]
// Setup: free will paused, noon in July, supplies said to be had, job times / 600, nothing drawn.
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const [, , A, B, STEP = 'Demounting', SVC = 'tires', NAME = 'A mountain bike'] = process.argv;
(async () => {
  const [a, b] = await Promise.all([A, B].map(d => serve(path.resolve(d)))), br = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, p = await (await br.newContext({ viewport: { width: 480, height: 320 } })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(s => {
      if (s) for (const k in s) localStorage.setItem(k, s[k]);
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {};
      document.addEventListener('DOMContentLoaded', () => {
        decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false;
        const q = doWhenFree; doWhenFree = (f, o = {}) => /^ws-collect/.test(o.key || '') ? q(f, o) : false; freeQueue.length = 0;
        missingFor = () => ({ materials: [], tools: [] }); machineReady = () => true; maintPartsMissing = () => []; WS_CYCLES.garage.steps.forEach(x => { x[1] /= 600; });
      });
    }, store || null);
    await p.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && renderer.info.render.frame > 20, null, { timeout: 120000 });
    return p;
  };
  const look = p => p.evaluate(name => { const v = state.vehicles.find(x => x.name === name); return { step: state.moodTitle, k: [state.botPos.x, state.botPos.z].map(x => +x.toFixed(1)), v: v && [v.x, v.z], stay: v && v.hallStay || null, cyc: ((state.workshop || {}).cycles || []).map(c => [c.key, c.stopKey, c.floor, c.title]), busy: Boolean(workshopJobRunning), jobs: (state.workshop || {}).jobs || 0 }; }, NAME);
  const p1 = await open(a);
  for (let i = 0; i < 90 && !(await p1.evaluate(() => keloIsFree() && !state.isWalking && !indoorTrip.active && !vehDriveRunning)); i++) await p1.waitForTimeout(700);
  await p1.evaluate(([svc, name]) => {
    const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; cal.epoch -= ((190 - worldNow().dayOfYear + 365) % 365) * WORLD_DAY_MS; applyTimeOfDay();
    state.belongings.push({ name, category: 'vehicle' }); const v = registerVehicle(name); v.charge = v.fuel = 90;
    const d = siteToWorld(workshopSite(), WS_DOORS.vehicle.x, WORKSHOP_SITE.d / 2 + 9, 0); Object.assign(v, { x: d.x, z: d.z, rotY: Math.PI / 2 }); renderVehicles3D();
    const s = boardingSpot(v); state.botPos = { ...s }; state.targetPos = { ...s };
    runMachineJob('garage', { vehicle: v, service: svc, supplied: true });
  }, [SVC, NAME]);
  let last = '', s = null;
  for (let i = 0; i < 300; i++) { s = await look(p1); if (s.step !== last) { console.log('old', JSON.stringify(s)); last = s.step; } if (new RegExp(STEP).test(s.step)) break; await p1.waitForTimeout(500); }
  // (saved with it where it stands in the Workshop)
  await p1.evaluate(() => savePersistentBrainStateNow());
  const store = await p1.evaluate(() => ({ ...localStorage })); await p1.close();
  const p2 = await open(b, store); console.log('LOADED on the new build', JSON.stringify(await look(p2))); last = '';
  let ok = false;
  for (let i = 0; i < 700; i++) { s = await look(p2); if (s.step !== last) { console.log('new', JSON.stringify(s)); last = s.step; } if (!s.cyc.length && !s.busy) { ok = true; break; } await p2.waitForTimeout(500); }
  console.log('end', JSON.stringify(s), '| job done', ok, '| page errors', errs.length, errs.slice(0, 3).join(' | '));
  await br.close(); a.close(); b.close(); process.exit(ok && !errs.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
