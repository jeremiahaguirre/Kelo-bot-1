// The new vehicles seen at work, one part a run: he mows, blows snow, rides his e-scooter, LA's cars drive and a Kuber takes him along. Pictures and distances.
//   NODE_PATH=$(npm root -g) node scripts/live-vehicle-looks.cjs <siteDir> <outDir> mower|blower|scooter|traffic|kuber [...]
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
    const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: 'balanced', nodraw: true, settle: 1500, seed: 7 }); await page.evaluate(tools);
    let r; try { if (part === 'traffic' || part === 'kuber') await page.evaluate(toLA); r = await page.evaluate({ mower: chore, blower: chore, scooter, traffic, kuber }[part], part); } catch (e) { r = { err: String(e.message || e).slice(0, 400) }; }
    (r.pics || []).forEach((u, i) => fs.writeFileSync(path.join(OUT, `${part}-${i}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); delete r.pics; console.log(part, JSON.stringify(r), 'page errors', errors.length, errors.slice(0, 2).join(' | ')); await browser.close(); srv.close();
  }));
})().catch(e => { console.error(e); process.exit(1); });
