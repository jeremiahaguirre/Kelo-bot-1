// A busy session for scripts/perf-probe.cjs (PLAY_SCRIPT=scripts/perf-busy-session.js): in the page, his own decisions off,
// one after the other: drives in a pickup, a gravel road, earth moved while he drives, a shed built from its parts, and
// walks through the Workshop. What was done and how it ended is kept in window.__busy.
(() => {
  const B = window.__busy = [], wait = ms => new Promise(r => setTimeout(r, ms));
  decideNextAction = async () => {};
  if (typeof groundworkReady === 'function') groundworkReady = () => true;
  if (typeof readyToOperate === 'function') readyToOperate = () => true;
  if (typeof subReadiness === 'function') subReadiness = () => ({ ok: true });
  if (typeof foundationNeedsPour === 'function') foundationNeedsPour = () => false;   // (no ready-mix here: the slab is taken as poured)
  if (typeof foundationCuring === 'function') foundationCuring = () => null;
  if (typeof hasItem === 'function') { const had = hasItem; hasItem = re => had(re) || (/gravel/.test(String(re)) ? 'A load of gravel' : /shovel/.test(String(re)) ? 'A sturdy shovel' : null); }
  const step = async (what, f, max) => {
    for (let i = 0; i < 300 && !(typeof keloIsFree === 'function' ? keloIsFree() : true); i++) await wait(200);
    const e = { what, from: Math.round(performance.now()) }; B.push(e);
    try { e.end = String(await Promise.race([f(), wait(max).then(() => 'time up')])); } catch (x) { e.end = 'error ' + (x && x.message); }
    e.to = Math.round(performance.now());
  };
  const walk = async p => { state.isBusy = true; state.currentLocKey = 'custom'; state.customPlaceName = 'a walk'; state.targetPos = p; try { await waitForArrival(60000); } finally { state.isBusy = false; } return 'at ' + [state.botPos.x, state.botPos.z].map(Math.round); };
  (async () => {
    const v = state.vehicles.find(x => /pickup/i.test(x.name)) || registerVehicle('A pickup truck');
    for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100);
    const key = Object.keys(BOM_TEMPLATES).includes('shed') ? 'shed' : Object.keys(BOM_TEMPLATES)[0], bom = bomFromTemplate(key);
    const p = { id: 'build-perf', target: key, why: '', status: 'gathering', startedAt: Date.now(), fromAI: false, bom, readings: [], tests: {}, parcels: 0, site: null };
    // the first open strip for a road, 14 long, in the meadows west of town
    const strip = () => { for (let z = -30; z > -120; z -= 6) for (let x = -52; x < 40; x += 6) { let ok = true; for (let d = -2; d <= 16 && ok; d += 2) if (offLimits(x + d, z, 1) || pointBlocked(x + d, z, { x: x + d, z })) ok = false; if (ok) return { x, z }; } return null; };
    const S = strip(), stops = [{ x: 60, z: -20 }, { x: 72, z: -100 }, { x: 60, z: -20 }, { x: 30, z: -8 }];
    // one station on each floor of the Workshop
    const floors = [1, 2, 3].map(f => Object.keys(WORKSHOP_STATIONS).find(k => WORKSHOP_STATIONS[k].floor === f && WORKSHOP_STATIONS[k].local && !WORKSHOP_STATIONS[k].building)).filter(Boolean)
      .map(k => ({ stand: workshopStationStandLocal(k), floor: WORKSHOP_STATIONS[k].floor, act: async () => { await wait(1500); return true; } }));
    for (let round = 0; round < 20; round++) {
      await step('Workshop, floor by floor', () => goIntoWorkshop({ title: 'A look round the Workshop', stops: floors }), 240000);
      await step('drive', () => (v.fuel = 100, driveVehicle(v, stops[round * 2 % 4], 'a drive')), 90000);
      const dig = S && setInterval(() => { const a = performance.now() / 3000; for (let i = 0; i < 40; i++) earthAdd(S.x + 7 + Math.cos(a) * 6, S.z - 12 + Math.sin(a) * 6, 1.5, i % 2 ? 0.02 : -0.03); }, 400);
      await step('drive while earth is moved', () => (v.fuel = 100, driveVehicle(v, stops[(round * 2 + 1) % 4], 'a drive')), 90000);
      clearInterval(dig);
      if (S) await step('gravel road', () => buildRoad(S.x, S.z + round % 3 * 3, S.x + 14, S.z + round % 3 * 3, 'to try it'), 300000);
      if (!round) { (state.buildProjects || (state.buildProjects = [])).forEach(q => { if (q.status === 'gathering') q.status = 'paused'; }); state.buildProjects.unshift(p); siteFor(p); }
      await step('build: ' + key, () => buildNextSubAssembly(p.id), 120000);
      await step('walk across town', () => walk({ x: -10, z: 2 }), 70000);
    }
  })();
  return 'busy session started';
})()
