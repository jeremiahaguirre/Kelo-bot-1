// b) live: every vehClimbIn/vehClimbOut caller, per-frame jumps of state.botPos and the drawn body
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const ONLY = (process.env.ONLY || 'farm,gate,ditch,lowloader,boat').split(',');
(async () => {
  const g = await boot({ port: +process.env.PORT || 8961, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; if (!window.RENDER) renderer.render = function () { scene.updateMatrixWorld(); }; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0;
    const R = n => Math.round(n * 100) / 100;
    window.REG = n => state.vehicles.find(v => v.name === n) || (state.toolInventory.push(n), registerVehicle(n));
    window.REC = { on: false, f: [] }; let lb = null, ld = null, lt = 0;
    keloFrameHooks.push({ fn: () => { const t = performance.now(), p = state.botPos, k = keloGroup.position;
      if (REC.on && lb) REC.f.push({ dt: t - lt, db: Math.hypot(p.x - lb.x, p.z - lb.z), dd: Math.hypot(k.x - ld.x, k.z - ld.z), rd: state.riding || '', cl: vehClimb ? vehClimb.dir : '', p: [R(p.x), R(p.z)], k: [R(k.x), R(k.z)], ph: keloClip && keloClip.cur && keloClip.cur.A ? keloClip.cur.A.name + ':' + keloClip.cur.phase : '', cab: state.riding && typeof keloCabOf === 'function' && vehicleMeshes[state.riding] && keloCabOf(vehicleMeshes[state.riding]) ? 1 : 0, wb: state.walkBlocked ? state.walkBlocked.why : '', tag: REC.tag });
      lb = { x: p.x, z: p.z }; ld = { x: k.x, z: k.z }; lt = t; } });
    window.SUM = tag => { const F = REC.f.filter(e => e.tag === tag), W = F.filter(e => !e.rd || e.cl);
      const sp = e => e.dt > 0 ? Math.max(e.db, e.dd) / e.dt * 1000 : 0, top = A => A.slice().sort((a, b) => sp(b) - sp(a))[0];
      const tw = top(W), ta = top(F);
      return { tag, frames: F.length, climbFrames: F.filter(e => e.cl).length, notRiding: W.length, maxStepNotRiding: W.length ? R(Math.max(...W.map(e => Math.max(e.db, e.dd)))) : 0, maxSpeedNotRiding: tw ? R(sp(tw)) : 0, at: tw && { ...tw, dt: R(tw.dt), db: R(tw.db), dd: R(tw.dd) }, top: W.map((e, i) => ({ i, s: R(Math.max(e.db, e.dd)), db: R(e.db), dd: R(e.dd), dt: R(e.dt), cl: e.cl, ph: e.ph, cab: e.cab, p: e.p, k: e.k, rd: e.rd ? 1 : 0 })).sort((a, b) => b.s - a.s).slice(0, 3), maxStepAll: F.length ? R(Math.max(...F.map(e => Math.max(e.db, e.dd)))) : 0, medDt: F.length ? R(F.map(e => e.dt).sort((a, b) => a - b)[F.length >> 1]) : 0 }; };
  });
  const run = async (tag, fn) => { const r = await P.evaluate(async ([tag, src]) => { REC.tag = tag; REC.on = true; state.isBusy = true; for (let i = 0; i < 600 && (vehDriveRunning || state.riding); i++) await new Promise(r => setTimeout(r, 100)); state.isBusy = tag !== 'boat'; REC.pre = { drv: vehDriveRunning, rid: state.riding }; let res; try { res = await (0, eval)(src)(); } catch (e) { res = 'ERR ' + e.message; } REC.on = false; return { res, ...SUM(tag), pre: REC.pre, note: state.speechBubble && state.speechBubble.slice(0, 100) }; }, [tag, fn.toString()]); console.log(JSON.stringify(r)); };
  const wait = 'async ms => new Promise(r => setTimeout(r, ms))';
  await P.evaluate(async () => { for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100)); state.isBusy = true; state.targetPos = { x: 12, z: -14 }; await waitForArrival(60000); });
  if (ONLY.includes('farm')) await run('farm', async () => {
    REC.tag = 'setup'; const v = REG('A 180 hp row-crop tractor with 3-point hitch and PTO'); renderVehicles3D(); const b = boardingSpot(v);
    state.botPos = { x: b.x + 4, z: b.z + 3 }; state.targetPos = { ...state.botPos }; keloSimSnap(); await new Promise(r => setTimeout(r, 500)); REC.tag = 'farm';
    const ok = await farmBoard(v); const seat = { ...state.botPos }; await farmUnboard(v);
    return { ok, v: [v.x, v.z], seat, off: [state.botPos.x, state.botPos.z], riding: state.riding };
  });
  if (ONLY.includes('gate')) await run('gate', async () => {
    const v = state.vehicles.find(x => x.kind === 'farmtractor') || REG('A 180 hp row-crop tractor with 3-point hitch and PTO'); renderVehicles3D();
    const ok = await farmGateBoard(v); const seat = { ...state.botPos }; await farmUnboard(v);
    return { ok, seat, off: [state.botPos.x, state.botPos.z] };
  });
  if (ONLY.includes('ditch')) await run('ditch', async () => {
    // (the earthworks drain's own sequence, js/earthworks.js:228-252, on a placed excavator: a roadworks task is not set up)
    const ex = REG('A KX308 excavator'); ex.fuel = 100; renderVehicles3D();
    state.knowHow = Object.assign(state.knowHow || {}, { excavator: { at: 1 } });
    const to = { x: ex.x + 12, z: ex.z + 3 }; REC.tag = 'setup'; { const b = boardingSpot(ex), L0 = Math.hypot(b.x - ex.x, b.z - ex.z) || 1; state.botPos = { x: b.x + (b.x - ex.x) / L0 * 3, z: b.z + (b.z - ex.z) / L0 * 3 }; state.targetPos = { ...state.botPos }; keloSimSnap(); await new Promise(r => setTimeout(r, 500)); } REC.tag = 'ditch';
    const d = await driveVehicle(ex, to, 'probe'); if (d === false || !keloAtVehicle(ex)) return { d, at: keloAtVehicle(ex), run: vehDriveRunning, rid: state.riding, bp: [state.botPos.x, state.botPos.z], ex: [ex.x, ex.z], why: state.walkBlocked };
    const T = vehicleTypeFor(ex.name); state.riding = ex.id; state.ridingMode = 'land'; state.ridingSpeed = T.speed;
    state.botRotY = (ex.rotY || 0) + Math.PI / 2; await vehClimbIn(ex);
    state.targetPos = { x: ex.x + 4, z: ex.z }; await waitForArrival(30000); ex.x = state.botPos.x; ex.z = state.botPos.z; ex.rotY = state.botRotY - Math.PI / 2;
    ex.x = Math.round(state.botPos.x * 10) / 10; ex.z = Math.round(state.botPos.z * 10) / 10;
    state.riding = null; state.ridingMode = null; state.ridingSpeed = 1; renderVehicles3D(); await vehClimbOut(ex); state.targetPos = { ...state.botPos };
    return { d, ex: [ex.x, ex.z], off: [state.botPos.x, state.botPos.z] };
  });
  if (ONLY.includes('lowloader')) await run('lowloader', async () => {
    const ex = state.vehicles.find(x => x.kind === 'excavator') || REG('A KX308 excavator'); ex.fuel = 100;
    const ll = REG('A low-loader: a heavy-haul tractor unit with a detachable-gooseneck lowboy trailer'); ll.fuel = 100; renderVehicles3D();
    state.knowHow = Object.assign(state.knowHow || {}, { lowloader: { at: 1 }, excavator: { at: 1 } });
    for (let i = 0; i < 100 && !(vehicleMeshes[ll.id] && vehicleMeshes[ll.id].userData.trailer); i++) await new Promise(r => setTimeout(r, 100));
    ex.broken = { part: 'battery', at: Date.now() }; REC.tag = 'setup'; { const b = boardingSpot(ll); state.botPos = { x: b.x + 2, z: b.z + 2 }; state.targetPos = { ...state.botPos }; keloSimSnap(); await new Promise(r => setTimeout(r, 500)); } REC.tag = 'lowloader';
    const notes = []; const bn = maintNote; maintNote = (k, d) => { notes.push(k + ' ' + JSON.stringify(d).slice(0, 120)); return bn(k, d); };
    drvLog.length = 0; const t0 = Date.now(); const r = await lowloaderRecover(ex); maintNote = bn;
    return { r, s: Math.round((Date.now() - t0) / 1000), ex: [ex.x, ex.z], ll: [ll.x, ll.z, ll.rotY], notes: notes.slice(-12), drv: drvLog.slice(-14).map(e => e.what + (e.why ? ':' + e.why : '') + (e.at ? ':' + e.at : '')), wb: state.walkBlocked };
  });
  if (ONLY.includes('boat')) await run('boat', async () => {
    let b = findVehicle('boat') || REG('A wooden rowboat'); renderVehicles3D();
    if (typeof lakeFrozen === 'function' && lakeFrozen()) lakeFrozen = () => false;
    state.knowHow = Object.assign(state.knowHow || {}, { boat: { at: 1 } });
    state.isBusy = false; state.isPracticing = false;
    const r = await goBoating(); return { r, b: [b.x, b.z], at: [state.botPos.x, state.botPos.z], riding: state.riding };
  });
  console.log('page errors', g.errors.length, g.errors.slice(0, 3)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
