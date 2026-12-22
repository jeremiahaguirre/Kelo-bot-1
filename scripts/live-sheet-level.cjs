// How a sheet lies once the forklift run has put it on a router's bed (js/forklift.js forkliftSheetToBed): its underside
// against the bed's top, centimetres. About a minute: the drives are cut to their last step (the creep up to the bed is whole) and the lift and mast run 8x fast,
// so this proves heights only, not the driving (scripts/live-wood-job.cjs altmill does that at the game's own pace).
//   node scripts/live-sheet-level.cjs <siteDir> [router=altmill]
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), { browser, page, errors } = await boot(srv, { level: 'fast', nodraw: true, seed: 7, settle: 500, width: 480, height: 300 });
  const r = await page.evaluate(async key => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; freeQueue.length = 0;
    const wait = ms => new Promise(q => setTimeout(q, ms)); buildWorkshop3D();
    for (let i = 0, ok = 0; i < 60 && ok < 3; i++) { ok = keloIsFree() && !state.isWalking && !vehDriveRunning && !state.riding ? ok + 1 : 0; await wait(400); }
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); registerVehicle('An electric forklift'); renderVehicles3D(); theForklift().charge = 95; readyToOperate = () => true;
    const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    const D = forkliftDrivePoses, A = wsAnimate, C = wnCabTo; forkliftDrivePoses = (v, p, ...a) => D(v, p.length < 12 ? p : p.slice(-2), ...a); wsAnimate = (ms, ...a) => A(ms / 8, ...a); wnCabTo = C;
    const m = workshopModel(key), u = m.userData, F = u.frame || m, trace = [];
    const bed = () => { F.updateWorldMatrix(true, true); return F.localToWorld(new THREE.Vector3(0, u.bedTop, 0)).y; };
   
    const S = flSlideSheet; flSlideSheet = async (v, plan, pal, say) => { const c = vehicleMeshes[v.id]; c.updateMatrixWorld(true); trace.push(['deck over the bed as he slides it, cm', +((pal.localToWorld(new THREE.Vector3(0, FL_PALLET_DECK, 0)).y - bed()) / 0.016).toFixed(1), 'truck y', +c.position.y.toFixed(3), 'carriage', +c.userData.carriage.position.y.toFixed(3), 'tilt', c.userData.mast.rotation.z, 'floor', plan.floorY]); return S(v, plan, pal, say); };
    let sheet = null; const sup = WORKSHOP_SUPPLIES[key === 'altmill' ? 'mdf' : 'plywood'], pd = wsHeavyPD(key);
    const ok = await forkliftSheetToBed(pd.key, u.bedTop, { what: 'test sheet', sheet: sup.sheet, onBed: s => { sheet = s; s.updateWorldMatrix(true, false); const b = new THREE.Box3().setFromObject(s); trace.push(['underside over the bed, cm', +((b.min.y - bed()) / 0.016).toFixed(1)]); return routerSheetFromForklift(m, s); } });
    return { ok, trace, say: state.speechBubble.slice(0, 120) };
  }, process.argv[3] || 'altmill');
  console.log(JSON.stringify(r), 'page errors', errors.length); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
