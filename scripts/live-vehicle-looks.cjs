// The new vehicles seen at work, one part a run: he mows, blows snow, rides his e-scooter, drives the combine, rows the boat, LA's cars drive and a Kuber takes him along. Pictures and distances.
//   NODE_PATH=$(npm root -g) node scripts/live-vehicle-looks.cjs <siteDir> <outDir> mower|blower|scooter|traffic|kuber|combine|rowboat [...]
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), fs = require('fs'); const [SITE, OUT, ...PARTS] = process.argv.slice(2);
const tools = () => {
  window.wait = ms => new Promise(r => setTimeout(r, ms)); window.W3 = o => o.getWorldPosition(new THREE.Vector3());
  window.palm = (h, e) => { const w = W3(h); return w.add(w.clone().sub(W3(e)).normalize().multiplyScalar(KELO_PALM)); };
  // a picture from behind his shoulder or wherever: eye and target in the world
  window.snap = (eye, at, w = 1000, h = 640) => {
    const c = new THREE.PerspectiveCamera(38, w / h, .1, 900); c.position.set(...eye); c.lookAt(...at); c.layers.mask = camera.layers.mask; scene.updateMatrixWorld(true);
    window.__nodraw = false; try { SKY_STATE.envKey = ''; updateEnvironment(); } catch (e) {} const pr = renderer.getPixelRatio(), s = renderer.getSize(new THREE.Vector2()); renderer.setPixelRatio(1); renderer.setSize(w, h, false); renderer.setRenderTarget(null); renderer.shadowMap.needsUpdate = true; renderer.render(scene, c); renderer.render(scene, c);
    const u = renderer.domElement.toDataURL('image/jpeg', .9); renderer.setPixelRatio(pr); renderer.setSize(s.x, s.y, false); window.__nodraw = true; return u;
  };
  window.round = (p, r, yaw, up) => [p.x + Math.cos(yaw) * r, p.y + up, p.z + Math.sin(yaw) * r]; window.near = p => [p.x, p.y + 1.1, p.z];
  window.most = a => +Math.max(...a).toFixed(1); window.mid = a => +a.slice().sort((x, y) => x - y)[a.length >> 1].toFixed(1);
  if (typeof noticeNewPlaces === 'function') noticeNewPlaces = async () => {};   // (a found place calls him away)
  decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; isBrainPaused = true;
  { const cal = ensureCalendar(); cal.epoch -= ((11.5 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); }
};
const chore = async key => {
  if (key === 'blower') currentSeason = () => 'Winter'; else currentSeason = () => 'Summer'; isRaining = () => false;
  const T = CHORE_TOOLS[key], own = ownedItemNames; ownedItemNames = () => [...own(), T.name]; choreState().tools[key] = { at: 'shelter', ...choreBayPose(key) }; choreMachineSync(key);
  for (let i = 0; i < 200 && !(choreMachines[key] && choreBatteryMesh); i++) await wait(100); for (let i = 0; i < 100 && !keloIsFree(); i++) await wait(100);
  if (!choreMachines[key]) return { err: 'no machine' }; const M = choreMachines[key];
  if (!(await choreGrab(M))) return { err: 'could not take hold of it' };
  const L = [], R = [], pics = [], lead = [0, 1]; M.on = true; let stop = false;
  const see = () => { if (stop) return; if (M.held) { const g = choreGrips(M); L.push(palm(keloLeftHand, keloLeftElbow).distanceTo(g.l) / 1.6 * 100); R.push(palm(keloRightHand, keloRightElbow).distanceTo(g.r) / 1.6 * 100); } requestAnimationFrame(see); }; await wait(900); see();
  const p0 = { x: M.x, z: M.z }, go = choreGo(M.x, M.z - 11, .5); for (let i = 0; i < 400 && Math.hypot(M.x - p0.x, M.z - p0.z) < 5.5; i++) await wait(50); const p = W3(keloGroup), y = keloGroup.rotation.y; pics.push(snap(round(p, 5.2, -y + .5, 2.4), near(p)), snap(round(p, 4.4, -y + 2.6, 2.0), near(p))); await go; stop = true;
  const moved = Math.hypot(M.x - p0.x, M.z - p0.z) / 1.6; M.on = false; choreRelease(M); return { frames: L.length, movedM: +moved.toFixed(1), handsCmMid: [mid(L), mid(R)], handsCmMost: [most(L), most(R)], framesOver20cm: L.filter((l, i) => Math.max(l, R[i]) > 20).length, firstOver: L.findIndex((l, i) => Math.max(l, R[i]) > 20), pics };
};
const scooter = async () => {
  currentSeason = () => 'Summer';   // (no errand about the snow on the way)
  for (let i = 0; i < 100 && !keloIsFree(); i++) await wait(100); const v = findScooter() || registerVehicle('Stand-up electric scooter') || findScooter(); if (!v) return { err: 'no scooter' }; v.charge = 100; const m = () => vehicleMeshes[v.id]; for (let i = 0; i < 300 && !(m() && m().userData.gripL); i++) await wait(100);
  let glb = false; for (let i = 0; i < 200 && !glb; i++) { m().traverse(o => { if (o.name === 'vglb:steerPivot') glb = true; }); await wait(50); }
  const L = [], R = [], F = [], pics = []; let stop = false, steer = 0, rate = 0, stand = 0, yaw0 = null, turnedBy = 0;
  const see = () => { if (stop) return; const c = keloClip.cur; if (state.riding === v.id && c && c.A.name === 'scoot' && c.phase === 'loop') { const g = m(); scene.updateMatrixWorld(); L.push(Math.min(palm(keloLeftHand, keloLeftElbow).distanceTo(W3(g.userData.gripL)), palm(keloLeftHand, keloLeftElbow).distanceTo(W3(g.userData.gripR))) / 1.6 * 100); R.push(Math.min(palm(keloRightHand, keloRightElbow).distanceTo(W3(g.userData.gripR)), palm(keloRightHand, keloRightElbow).distanceTo(W3(g.userData.gripL))) / 1.6 * 100);
    F.push(Math.abs(Math.min(W3(keloLeftFoot).y, W3(keloRightFoot).y) - KELO_IK.ankle - g.userData.mini.localToWorld(new THREE.Vector3(-.06, .215, 0)).y) / 1.6 * 100); steer = Math.max(steer, Math.abs(g.userData.steerPivot.rotation.y)); stand = Math.min(stand, g.userData.kickstand.rotation.z); rate = Math.max(rate, Math.abs(keloMotion.yawRate)); if (yaw0 === null) yaw0 = g.rotation.y; turnedBy = Math.max(turnedBy, Math.abs(g.rotation.y - yaw0)); } requestAnimationFrame(see); }; see();
  let to = null; for (const [x, z] of [[-30, 6], [30, 6], [6, -30], [-18, -18], [18, -18], [0, -14], [-14, 0], [14, 0]]) { const q = { x: v.x + x, z: v.z + z }; try { if (await canDriveThere(v, q)) { to = q; break; } } catch (e) {} } if (!to) return { err: 'nowhere to ride' };
  const drive = driveVehicle(v, to, 'live check'); const o = { x: v.x, z: v.z }; for (let i = 0; i < 900 && !(L.length > 40 && Math.hypot(m().position.x - o.x, m().position.z - o.z) > 9); i++) await wait(50);
  if (L.length) { const p = W3(m()), y = m().rotation.y; pics.push(snap(round(p, 4.6, -y + .6, 2.0), near(p)), snap(round(p, 4.2, -y + 2.5, 1.7), near(p))); } const d = await Promise.race([drive, wait(60000)]), why = { d, fail: state.lastDriveFail, say: state.speechBubble, wentU: +Math.hypot(m().position.x - o.x, m().position.z - o.z).toFixed(1) }; stop = true;
  if (!L.length) return { err: 'never rode', glb, why }; return { glb, why, frames: L.length, handsCmMid: [mid(L), mid(R)], handsCmMost: [most(L), most(R)], solesCmMost: most(F), steerDeg: +(steer * 57.3).toFixed(1), turnedDeg: +(turnedBy * 57.3).toFixed(0), rateMost: +rate.toFixed(2), standDeg: +(stand * 57.3).toFixed(0), pics };
};
// (the combine on the open meadow, the rowboat from the dock: he walks up, gets in, drives, gets out; hands and hip against the marks, jumps on the way in and out)
const ride = async part => {
  currentSeason = () => 'Summer'; if (typeof lakeFrozen === 'function') lakeFrozen = () => false; readyToOperate = () => true; scheduleReturnHome = () => {}; if (typeof practiseSkill === 'function') practiseSkill = async () => false;
  for (let i = 0; i < 100 && !keloIsFree(); i++) await wait(100); const boat = part === 'rowboat', name = boat ? 'A rowboat' : 'Combine Harvester'; state.toolInventory.push(name); const v = registerVehicle(name); if (!v) return { err: 'no ' + name }; v.fuel = 100; const k = typeof knowHowRule === 'function' && knowHowRule(name); if (k) (state.knowHow = state.knowHow || {})[k.key] = { at: 1 }; renderVehicles3D();
  const m = () => vehicleMeshes[v.id]; let glb = false; for (let i = 0; i < 400 && !glb; i++) { if (m()) m().traverse(o => { if (o.userData.vglb || /^vglb/.test(o.name)) glb = true; }); await wait(100); } let to = null; console.log('LIVE model in ' + glb);
  if (!boat) { for (const [x, z] of [[120, -40], [140, -80], [110, 10], [150, -140], [130, -200], [90, 40]]) { for (const [dx, dz] of [[0, 45], [45, 0], [0, -45], [-45, 0]]) { const y = Math.atan2(-dz, dx); Object.assign(v, { x, z, rotY: y }); renderVehicles3D(); const q = { x: x + dx, z: z + dz }; try { if (await canDriveThere(v, q)) { to = q; break; } } catch (e) {} } if (to) break; } if (!to) return { err: 'nowhere to drive' };
    const b = boardingSpot(v); state.botPos = { x: b.x + 6, z: b.z + 3 }; state.targetPos = { ...state.botPos }; await wait(1500); }
  console.log('LIVE from ' + v.x + ',' + v.z + ' to ' + JSON.stringify(to));
  const from = { x: v.x, z: v.z }, H = { l: [], r: [] }, hip = [], pics = [], jump = { d: 0 }; let stop = false, last = null, lastT = 0;
  const see = t => { if (stop) return; scene.updateMatrixWorld(); const g = m(), on = state.riding === v.id, c = keloClip.cur, C = boat ? null : keloCabOf(g), loop = c && c.phase === 'loop', P = keloGroup.position.clone();
    if (on && loop && /^(row|drive)$/.test(c.A.name)) { const G = boat ? [_kcRide.l, _kcRide.r] : [C.hand.l && W3(C.hand.l), C.hand.r && W3(C.hand.r)]; if (G[0]) H.l.push(palm(keloLeftHand, keloLeftElbow).distanceTo(G[0]) / 1.6 * 100); if (G[1]) H.r.push(palm(keloRightHand, keloRightElbow).distanceTo(G[1]) / 1.6 * 100); if (C) hip.push(W3(keloLeftLeg).add(W3(keloRightLeg)).multiplyScalar(.5).distanceTo(W3(C.hp)) / 1.6 * 100); }
    const veh = g.position.clone(); if (last && t - lastT < 200) { const d = P.clone().sub(last.P).sub(veh.clone().sub(last.veh)).length() / 1.6 * 100; if (d > jump.d) Object.assign(jump, { d: +d.toFixed(1), ms: Math.round(t - lastT), clip: c && c.A.name + ':' + c.phase, on }); } last = { P, veh }; lastT = t; requestAnimationFrame(see); }; requestAnimationFrame(see);
  const drive = boat ? goBoating() : driveVehicle(v, to, 'live check'), trip = () => Math.hypot(m().position.x - from.x, m().position.z - from.z), shot = (a, r, up) => { const p = W3(m()); return snap(round(p, r, -m().rotation.y + a, up), [p.x, p.y + (boat ? .8 : 2.6), p.z]); };
  for (let i = 0; i < 2400 && !(state.riding === v.id && H.l.length > 30 && trip() > (boat ? 4 : 12)); i++) await wait(50);
  console.log('LIVE riding ' + (state.riding === v.id) + ' frames ' + H.l.length + ' gone ' + trip().toFixed(1) + ' ' + state.speechBubble);
  if (state.riding === v.id) boat ? pics.push(shot(.7, 6.5, 2.6), shot(2.5, 6.5, 2.4)) : pics.push(shot(.6, 14, 4.4), shot(.18, 7.2, 3.6)); const far = trip();
  const d = await Promise.race([drive, wait(part === 'rowboat' ? 200000 : 90000).then(() => 'still under way')]); for (let i = 0; i < 100 && keloClip.cur && /^(row|drive)$/.test(keloClip.cur.A.name); i++) await wait(100); await wait(800); stop = true; pics.push(snap(round(W3(keloGroup), 7, 1.2, 3), near(W3(keloGroup))));
  if (!H.l.length) return { err: 'never drove', glb, d, fail: state.lastDriveFail, say: state.speechBubble, pics }; const ground = keloFloorAt(state.botPos.x, state.botPos.z);
  return { glb, result: d, from, to, wentM: +(Math.max(far, trip()) / 1.6).toFixed(0), frames: H.l.length, handsCmMid: [mid(H.l), mid(H.r)], handsCmMost: [most(H.l), most(H.r)], hipCmMost: hip.length ? most(hip) : null, biggestStepCm: jump, out: state.riding === null || state.riding === undefined, he: [state.botPos.x, state.botPos.z].map(q => +q.toFixed(1)), offGroundCm: +((keloGroup.position.y - ground) / 1.6 * 100).toFixed(1), fail: state.lastDriveFail, say: state.speechBubble, pics };
};
const toLA = async () => {
  await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test'); const cal = ensureCalendar(); cal.epoch -= ((12 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay(); let ok = false; for (let i = 0; i < 720 && !ok; i++) { ok = laTripTeleport(); if (!ok) await wait(250); } await wait(6000); return ok;
};
const traffic = async () => {
  const cars = laWorld.traffic.cars, pics = [], off = [], slip = []; let blinks = 0, brakes = 0, dark = 0, frames = 0, stop = false; const M = new THREE.Matrix4(), last = new Map();
  // (each wheel as it is drawn against the axle it hangs on; how far it rolled against how far the car went)
  const see = () => { if (stop) return; frames++; for (const d of cars) { const w = d.car.children.find(o => o.isInstancedMesh && o.name !== 'shadow'); if (!w) continue; d.rig.wheels.forEach((s, i) => { w.getMatrixAt(i, M); const p = new THREE.Vector3().setFromMatrixPosition(M), q = d.car.worldToLocal(W3(s)); off.push(p.distanceTo(q) / 1.6 * 100); });
    const now = { s: d.s, r: d.rig.wheels[0].rotation.z }, was = last.get(d); if (was && now.s > was.s) slip.push(Math.abs((was.r - now.r) * d.rig.wheelR - (now.s - was.s)) / 1.6 * 100); last.set(d, now); if ([...d.rig.sigL, ...d.rig.sigR].some(o => o.visible)) blinks++; if (d.braking) brakes++; } requestAnimationFrame(see); }; see();
  let turned = null; for (let i = 0; i < 400 && !(turned = cars.find(d => d.signal && [...d.rig.sigL, ...d.rig.sigR].some(o => o.visible))); i++) await wait(50);
  const shot = (d, a, r = 9, up = 3) => { const p = W3(d.car); return snap(round(p, r, -d.car.rotation.y + a, up), [p.x, p.y + .8, p.z]); }; if (turned) pics.push(shot(turned, .6), shot(turned, 2.6)); else { pics.push(shot(cars[0], .6)); } const b = cars.find(d => d.braking); if (b) pics.push(shot(b, 2.7)); await wait(8000); stop = true;
  return { cars: cars.length, joined: cars.filter(d => d.car.userData.blenderModel).length, frames, wheelOffAxleCmMost: most(off), rollAgainstRoadCmMost: most(slip), blinks, brakes, pics };
};
const kuber = async () => {
  const at = laHere(), far = Object.keys(laWorld.places).map(id => ({ id, d: laWorld.places[id].door ? Math.hypot(laWorld.places[id].door.x - at.x, laWorld.places[id].door.z - at.z) : 0 })).filter(q => q.d > 120).sort((a, b) => a.d - b.d), pics = []; let car = null, ride = null, went = null;
  const find = () => { let c = null; scene.traverse(o => { if (o.name === 'la-kuber') c = o; }); return c; }; for (const q of far) { ride = laKuberRide(q.id); await wait(700); if ((car = find())) { went = q; break; } } if (!car) return { err: 'no Kuber came', far: far.length, here: at };
  const shot = (a, r = 6, up = 2.6) => { const p = W3(car); return snap(round(p, r, -car.rotation.y + a, up), [p.x, p.y + .9, p.z]); }; let open = false, sat = false; const lid = [];
  for (let i = 0; i < 1500 && !(open && sat); i++) { await wait(60); if (!open && car.userData.kuber.door.rotation.y > .9) { open = true; pics.push(shot(1.2)); } if (!sat && laTrip.kuber) { await wait(2500); sat = true; pics.push(shot(.75), shot(2.3)); } }
  if (sat) { const h = new THREE.Box3().setFromObject(keloHead); lid.push(h.max.y - W3(car).y); } const sign = () => { const o = []; car.traverse(m => { const n = /^Sign_(\w+)/.exec(m.name || ''); if (n && !/_rest$/.test(n[1]) && m.visible) o.push(n[1]); }); return car.userData.kuber.hired + ' ' + o; }, riding = sign(); return { to: went.id, m: Math.round(went.d / 1.6), glb: car.userData.blenderModel, open, sat, headTopU: lid.map(v => +v.toFixed(2)), rodeOk: await Promise.race([ride, wait(45000).then(() => 'still riding')]), sign: [riding, sign()], pics };
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); await Promise.all(PARTS.map(async part => {
    const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, settle: 1500, seed: 7 }); await page.evaluate(tools); page.on('console', m => { if (/^LIVE/.test(m.text())) console.log(part, m.text()); });
    let r; try { if (part === 'traffic' || part === 'kuber') await page.evaluate(toLA); r = await page.evaluate({ mower: chore, blower: chore, scooter, traffic, kuber, combine: ride, rowboat: ride }[part], part); } catch (e) { r = { err: String(e.message || e).slice(0, 400) }; }
    (r.pics || []).forEach((u, i) => fs.writeFileSync(path.join(OUT, `${part}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); delete r.pics; console.log(part, JSON.stringify(r), 'page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
  }));
})().catch(e => { console.error(e); process.exit(1); });
