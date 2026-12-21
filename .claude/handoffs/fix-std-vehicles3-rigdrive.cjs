// The loaded leg alone: an empty rig at the load place driven to the quarry run-in (as llCarryRun's step 5 asks),
// with the full drive log (drvLog) and where it ended.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const AT = (process.env.AT || '92.3,-100.1,0.15').split(',').map(Number), DEST = (process.env.DEST || '-203.5,-226').split(',').map(Number), VIA = (process.env.VIA || '-239.5,-226').split(',').map(Number);
(async () => {
  const g = await boot({ port: +process.env.PORT || 8968, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; renderer.render = function () { scene.updateMatrixWorld(); }; });
  const r = await P.evaluate(async ([AT, DEST, VIA, ROT, IV]) => {
    const R = n => Math.round(n * 10) / 10;
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    state.isBusy = true;
    for (let i = 0; i < 1800 && (vehDriveRunning || state.riding); i++) await new Promise(r => setTimeout(r, 100));
    const ll = state.vehicles.find(v => v.kind === 'lowloader') || (state.toolInventory.push(LOWLOADER_ASK), registerVehicle(LOWLOADER_ASK));
    ll.fuel = 100; ll.x = AT[0]; ll.z = AT[1]; ll.rotY = AT[2]; renderVehicles3D();
    state.knowHow = Object.assign(state.knowHow || {}, { lowloader: { at: 1 } });
    for (let i = 0; i < 50 && !(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.trailer); i++) await new Promise(r => setTimeout(r, 100));
    ll.x = AT[0]; ll.z = AT[1]; ll.rotY = AT[2]; renderVehicles3D();
    state.targetPos = boardingSpot(ll); await waitForArrival(120000);
    const walked = [Math.round(state.botPos.x), Math.round(state.botPos.z)];
    for (let i = 0; i < 50 && !(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.trailer); i++) await new Promise(r => setTimeout(r, 100));
    const track = []; const t0 = performance.now(); const iv = setInterval(() => track.push([R((performance.now() - t0) / 1000), R(state.botPos.x), R(state.botPos.z), state.riding ? 1 : 0, R(state.targetPos.x), R(state.targetPos.z), R(state.botRotY), R(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.llAxle ? Math.atan2(vehicleMeshes[ll.id].userData.llAxle.x - ll.x, vehicleMeshes[ll.id].userData.llAxle.z - ll.z) : 0), drvState && drvState.clipSince ? 'clip' : '', drvState && drvState.holdSince ? 'hold' : '', R(drvState && drvState.speed || 0)]), IV);
    const FR = []; const fh = { fn: () => { const t = (performance.now() - t0) / 1000; if (t > +(window.__FRS || 20) || !state.riding) return; const w = currentPath[0]; FR.push([R(t), R(state.botPos.x), R(state.botPos.z), Math.round(state.botRotY * 100) / 100, w ? R(w.x) + ',' + R(w.z) : '-', currentPath.length, walkStuck.fails, R(walkStuck.secs), R(walkStuck.bestD), R(drvState.speed || 0), drvState.clipSince ? 'C' : '', drvState.holdSince ? 'H' : '', drvState.articNoted ? 'W' : '']); } }; keloFrameHooks.push(fh);
    const notes = []; const bn = maintNote; maintNote = (k, d) => { notes.push(R((performance.now() - t0) / 1000) + ' ' + k + ' ' + JSON.stringify(d).slice(0, 140)); return bn(k, d); };
    drvLog.length = 0;
    const pre = { walked, vdr: vehDriveRunning, rid: state.riding, ll: ll.id, free: keloIsFree(), snow: typeof keloSnowStuck !== 'undefined' ? keloSnowStuck : null, wb: state.walkBlocked };
    let res; try { res = await driveVehicle(ll, { x: DEST[0], z: DEST[1] }, 'Hauling test', { rotY: ROT, via: { x: VIA[0], z: VIA[1] } }); } catch (e) { res = 'ERR ' + e.message; }
    clearInterval(iv); maintNote = bn;
    return { pre, res, s: R((performance.now() - t0) / 1000), ll: [R(ll.x), R(ll.z)], off: R(Math.hypot(ll.x - DEST[0], ll.z - DEST[1])), wb: state.walkBlocked, say: state.speechBubble, notes, track, FR: FR.filter((f, i) => i % +(window.__FRN || 6) === 0), drv: drvLog.slice(0, 40).map(e => JSON.stringify(e).slice(0, 200)) };
  }, [AT, DEST, VIA, +(process.env.ROT || 0), +(process.env.IV || 5000)]);
  console.log(JSON.stringify(r, null, 1));
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
