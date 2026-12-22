// Plan only (no driving): seated in the rig at the load place, the route the drive planner gives to an off-grid
// goal (the quarry run-in), with the drive log. Diagnosis of the loaded leg that never started.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const AT = (process.env.AT || '92.3,-100.1,0.15').split(',').map(Number), DEST = (process.env.DEST || '-203.5,-226').split(',').map(Number);
(async () => {
  const g = await boot({ port: +process.env.PORT || 8969, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; });
  const r = await P.evaluate(async ([AT, DEST]) => {
    const R = n => Math.round(n * 10) / 10;
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.isBusy = true; freeWillPaused = true;
    const ll = state.vehicles.find(v => v.kind === 'lowloader') || (state.toolInventory.push(LOWLOADER_ASK), registerVehicle(LOWLOADER_ASK));
    const ex = state.vehicles.find(v => v.kind === 'excavator') || (state.toolInventory.push('A KX308 excavator'), registerVehicle('A KX308 excavator'));
    const out = {};
    for (const [nm, v] of [['ll', ll], ['ex', ex]]) {
      v.x = AT[0]; v.z = AT[1]; v.rotY = AT[2];
      state.riding = v.id; state.ridingMode = 'land'; state.botPos = { x: AT[0], z: AT[1] }; state.botRotY = AT[2] + Math.PI / 2;
      drvLog.length = 0; if (typeof drvState !== 'undefined') drvState.blockedFor = null;
      out[nm + "Dbg"] = { me: !!drvRiding(), forK: drvForKelo(state.botPos), farm: !!(typeof farmSite === "function" && farmSite()), og: pathOffGrid({ x: DEST[0], z: DEST[1] }), B: [PATH_MIN_X, PATH_MAX_X, PATH_MIN_Z, PATH_MAX_Z].join(), chain: JSON.stringify(drvChainRoute({ ...state.botPos }, { x: DEST[0], z: DEST[1] }, drvRiding())), ex: JSON.stringify(drvGridExitRoute({ ...state.botPos }, { x: DEST[0], z: DEST[1] })).slice(0, 300), exits: JSON.stringify(drvGridExits({ ...state.botPos }, { x: DEST[0], z: DEST[1] }).slice(0, 4)), pass: typeof pathPassRoute === "function" ? JSON.stringify(pathPassRoute({ ...state.botPos }, { x: DEST[0], z: DEST[1] })) : "-" };
      out[nm + 'All'] = []; drvLog.length = 0; const xr = drvGridExitRoute({ ...state.botPos }, { x: DEST[0], z: DEST[1] }); out[nm + 'XR'] = { n: xr && xr.length, partial: currentPathPartial, log: drvLog.map(e => JSON.stringify(e).slice(0, 150)) };
      if (0) 
      for (const fr of [{ x: state.botPos.x, z: state.botPos.z }, { x: 24, z: -10 }, { x: -40, z: -60 }]) for (const e of drvGridExits(fr, { x: DEST[0], z: DEST[1] })) { state.botPos = { ...fr }; drvState.blockedFor = null; currentPathPartial = false; const a = drvFindPath(fr, e); if (!currentPathPartial) out[nm + 'All'].push([fr.x, fr.z, R(e.x), R(e.z)]); }
      state.botPos = { x: AT[0], z: AT[1] };
      const t0 = performance.now(); const path = findPath({ ...state.botPos }, { x: DEST[0], z: DEST[1] });
      out[nm] = { ms: Math.round(performance.now() - t0), partial: currentPathPartial, n: path.length, first: path.slice(0, 4).map(p => [R(p.x), R(p.z)]), last: path.slice(-3).map(p => [R(p.x), R(p.z)]), drv: drvLog.map(e => JSON.stringify(e).slice(0, 180)) };
      state.riding = null;
    }
    return out;
  }, [AT, DEST]);
  console.log(JSON.stringify(r, null, 1));
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
