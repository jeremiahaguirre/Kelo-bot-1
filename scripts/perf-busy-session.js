// A busy session for scripts/perf-probe.cjs (PLAY_SCRIPT=scripts/perf-busy-session.js): in the page, his own decisions off,
// one after the other: drives in a pickup, a gravel road, earth moved while he drives, a shed built from its parts, and
// walks through the Workshop. What was done and how it ended is kept in window.__busy.
(() => {
  const B = window.__busy = [], wait = ms => new Promise(r => setTimeout(r, ms));
  decideNextAction = async () => {};
  if (typeof groundworkReady === 'function') groundworkReady = () => true;
  if (typeof readyToOperate === 'function') readyToOperate = () => true;
  if (typeof subReadiness === 'function') subReadiness = () => ({ ok: true });
  if (typeof foundationCuring === 'function') foundationCuring = () => null;
  if (typeof hasItem === 'function') { const had = hasItem; hasItem = re => had(re) || (/gravel/.test(String(re)) ? 'A load of gravel' : /shovel/.test(String(re)) ? 'A sturdy shovel' : null); }
  const step = async (what, f, max) => {
    for (let i = 0; i < 300 && !(typeof keloIsFree === 'function' ? keloIsFree() : true); i++) await wait(200);
    const e = { what, from: Math.round(performance.now()) }; B.push(e);
    try { e.end = String(await Promise.race([f(), wait(max).then(() => 'time up')])); } catch (x) { e.end = 'error ' + (x && x.message); }
    e.to = Math.round(performance.now());
  };
  const walk = async p => { state.isBusy = true; state.currentLocKey = 'custom'; state.customPlaceName = 'a walk'; state.targetPos = p; try { await waitForArrival(60000); } finally { state.isBusy = false; } return 'at ' + [state.botPos.x, state.botPos.z].map(Math.round); };
  const W = WORKSHOP_SITE;
  (async () => {
    const v = state.vehicles.find(x => /pickup/i.test(x.name)) || registerVehicle('A pickup truck');
    for (let i = 0; i < 100 && !vehicleMeshes[v.id]; i++) await wait(100);
    const key = Object.keys(BOM_TEMPLATES).includes('shed') ? 'shed' : Object.keys(BOM_TEMPLATES)[0], bom = bomFromTemplate(key);
    const p = { id: 'build-perf', target: key, why: '', status: 'gathering', startedAt: Date.now(), fromAI: false, bom, readings: [], tests: {}, parcels: 0, site: null };
    for (let round = 0; round < 20; round++) {
      await step('drive west', () => driveVehicle(v, { x: -44, z: -24 }, 'a drive'), 90000);
      if (!round) await step('gravel road', () => buildRoad(-40, -30, -26, -30, 'to try it'), 90000);
      const dig = setInterval(() => { const a = performance.now() / 3000; for (let i = 0; i < 40; i++) earthAdd(-30 + Math.cos(a) * 6, -36 + Math.sin(a) * 6, 1.5, i % 2 ? 0.02 : -0.03); }, 400);
      await step('drive back while earth is moved', () => driveVehicle(v, { x: 30, z: -8 }, 'a drive'), 90000);
      clearInterval(dig);
      if (!round) { (state.buildProjects || (state.buildProjects = [])).forEach(q => { if (q.status === 'gathering') q.status = 'paused'; }); state.buildProjects.unshift(p); siteFor(p); }
      await step('build: ' + key, () => buildNextSubAssembly(p.id), 120000);
      await step('walk into the Workshop', () => walk({ x: W.x, z: W.z }), 70000);
      await step('walk across town', () => walk({ x: -10, z: 2 }), 70000);
    }
  })();
  return 'busy session started';
})()
