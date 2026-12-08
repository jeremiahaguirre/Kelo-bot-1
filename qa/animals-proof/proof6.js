// Live proof on fix/std-animals-farm6: the camera stays on the lane's start the whole visit (wait shortened to 5 s).
// Every frame the rig's real bounds (truck + trailer) are tested against the camera: on the frame it first shows and
// the last frame it shows, it must be out of view. It comes in up the road and leaves along it.
const path = require('path'), fs = require('fs');
const { boot } = require(path.join(__dirname, '..', '..', 'boot'));
const OUT = __dirname; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, W, wait, done } = await boot({ dsf: 1 });
  const log = (...a) => console.log(...a);
  await W(() => {
    window.farmFastFactor = 4;
    FARM_HAUL_WAIT.in = 5000;
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[0] }; F.startedAt = Date.now(); F.surveyed = true;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done' }; });
    const X = farm2State(); X.startedAt = Date.now(); X.laidOut = true; X.pasture.fenced = 1; X.pasture.kg = 3000; X.lastDay = Math.floor(farmDayNow());
    farmInit3D(); farm2Refresh3D(true);
    state.isCollectingMail = true;
    const sp = farm2PenSpot(); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...state.botPos };
    state.cameraMode = 'none'; controls.maxDistance = 1e5; controls.minDistance = 0;
    const P0 = farmHaulLegs().into[0], y = getAnalyticalGroundHeight(P0.x, P0.z);
    camera.position.set(P0.x + 25, y + 18, P0.z + 30); controls.target.set(P0.x, y, P0.z); camera.lookAt(P0.x, y, P0.z); controls.update(); camera.updateMatrixWorld();
    window.__P0 = P0;
    // every drawn frame: is the rig shown, and is any of it in the camera's view (its real bounds)?
    const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3(), b2 = new THREE.Box3();
    const inView = () => { farmHaulV.truck.updateMatrixWorld(true); farmHaulV.trailer.updateMatrixWorld(true); box.setFromObject(farmHaulV.truck); b2.setFromObject(farmHaulV.trailer); box.union(b2); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); return fr.intersectsBox(box); };
    window.__ev = []; window.__frames = 0; window.__visFrames = 0; window.__visInView = 0;
    let prev = false, prevInView = false, prevPos = null;
    keloEveryFrame(() => {
      if (!farmHaulV.truck) return;
      window.__frames++;
      const vis = farmHaulV.truck.visible, iv = vis ? inView() : false;
      if (vis) { window.__visFrames++; if (iv) window.__visInView++; }
      if (vis && !prev) window.__ev.push({ ev: 'first shown', inView: iv, x: Math.round(farmHaulV.truck.position.x), z: Math.round(farmHaulV.truck.position.z), t: Math.round(performance.now()) });
      if (!vis && prev) window.__ev.push({ ev: 'last shown', inView: prevInView, x: prevPos[0], z: prevPos[1], t: Math.round(performance.now()) });
      prev = vis; prevInView = iv; if (vis) prevPos = [Math.round(farmHaulV.truck.position.x), Math.round(farmHaulV.truck.position.z)];
    });
  });
  await wait(2000);
  log('camera on the lane start', JSON.stringify(await W(() => ({ P0: [Math.round(__P0.x), Math.round(__P0.z)], laneStartUnseen: farmHaulRigUnseen(farmHaulLegs().into, 0, false), wait: FARM_HAUL_WAIT.in }))));
  await W(() => { farm2AnimalsArrive('dairy', 3); window.__r = farm2ReceiveAnimals().then(r => (window.__rDone = String(r))); });
  let shot = false;
  const t0 = Date.now();
  for (let i = 0; i < 600; i++) {
    await wait(1000);
    const st = await W(() => ({ vis: farmHaulV.truck && farmHaulV.truck.visible, run: farmHaulV.run ? `${Math.round(farmHaulV.run.s)}/${Math.round(farmHaulV.run.L)}` : null, busy: farmHaulBusy, herd: farm2State().herd.length, events: window.__ev.length, done: window.__rDone }));
    if (i % 15 === 0) log('t', i, JSON.stringify(st));
    if (!shot && i === 8) { await page.screenshot({ path: path.join(OUT, 'lane-start-in-view-rig-coming-up-the-road.png') }); shot = true; }
    if (st.done && !st.busy) break;
  }
  const res = await W(() => ({ events: window.__ev, frames: window.__frames, framesShown: window.__visFrames, framesShownInView: window.__visInView, herd: farm2State().herd.length, log: farmState().log.slice(0, 12).map(l => l.text || l).filter(t => /hauler/i.test(t)) }));
  log('PROOF6', JSON.stringify({ seconds: Math.round((Date.now() - t0) / 1000), ...res }));
  await done();
})();
