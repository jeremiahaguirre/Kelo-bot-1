// Live proof on fix/std-animals-farm7.
// Part 2 (item 2): camera at the pen facing west over the road (as when following Kelo there): the delivery completes
//   or is called off with Kelo freed; the rig is never first/last shown in view.
// Part 1 (item 1): camera on the lane's end while the rig leaves: every drawn frame logs truck front, hitch, trailer
//   rear and trailer heading; the hitch/rear may not move more than the truck itself (+1 u), no heading jump.
const path = require('path'), fs = require('fs');
const { boot } = require(path.join(__dirname, '..', '..', 'boot'));
const OUT = __dirname; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, W, wait, done } = await boot({ dsf: 1 });
  const log = (...a) => console.log(...a);
  await W(() => {
    window.farmFastFactor = 2;
    FARM_HAUL_WAIT.in = 8000; FARM_HAUL_WAIT.giveUp = 30000;
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[0] }; F.startedAt = Date.now(); F.surveyed = true;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done' }; });
    const X = farm2State(); X.startedAt = Date.now(); X.laidOut = true; X.pasture.fenced = 1; X.pasture.kg = 3000; X.lastDay = Math.floor(farmDayNow());
    farmInit3D(); farm2Refresh3D(true);
    state.isCollectingMail = true;
    const sp = farm2PenSpot(); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...state.botPos };
    state.cameraMode = 'none'; controls.maxDistance = 1e5; controls.minDistance = 0;
    window.setCam = (px, py, pz, tx, ty, tz) => { camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); camera.lookAt(tx, ty, tz); controls.update(); camera.updateMatrixWorld(); };
    const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), box = new THREE.Box3(), b2 = new THREE.Box3(), rearL = new THREE.Vector3();
    const inView = () => { farmHaulV.truck.updateMatrixWorld(true); farmHaulV.trailer.updateMatrixWorld(true); box.setFromObject(farmHaulV.truck); b2.setFromObject(farmHaulV.trailer); box.union(b2); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); fr.setFromProjectionMatrix(pm); return fr.intersectsBox(box) && box.distanceToPoint(camera.position) <= chunkDrawDistance(); };
    window.__ev = []; window.__fr = []; window.__rec = false;
    let prev = false, prevIn = false, prevPos = null;
    keloEveryFrame(() => {
      if (!farmHaulV.truck) return;
      const vis = farmHaulV.truck.visible, iv = vis ? inView() : false;
      if (vis && !prev) window.__ev.push({ ev: 'first shown', inView: iv, at: [Math.round(farmHaulV.truck.position.x), Math.round(farmHaulV.truck.position.z)] });
      if (!vis && prev) window.__ev.push({ ev: 'last shown', inView: prevIn, at: prevPos });
      prev = vis; prevIn = iv; if (vis) prevPos = [Math.round(farmHaulV.truck.position.x), Math.round(farmHaulV.truck.position.z)];
      if (vis && window.__rec) {
        const t = farmHaulV.trailer, D = FARM_HAUL_DIM, U = FARM_U;
        rearL.set(-(D.neckL + D.trailerL) * U, 0, 0); t.localToWorld(rearL);
        window.__fr.push({ f: [farmHaulV.truck.position.x, farmHaulV.truck.position.z], h: [t.position.x, t.position.z], r: [rearL.x, rearL.z], hd: t.rotation.y, iv });
      }
    });
  });
  await wait(2000);
  const st = () => W(() => ({ vis: farmHaulV.truck && farmHaulV.truck.visible, run: farmHaulV.run ? `${Math.round(farmHaulV.run.s)}/${Math.round(farmHaulV.run.L)}` : null, busy: farmHaulBusy, herd: farm2State().herd.length, incoming: farm2Incoming().length, done: window.__rDone }));

  // ---------- part 2: camera at the pen facing west, over the road ----------
  await W(() => { const p = farmWorld(74, 44), t = farmWorld(-150, 30); setCam(p.x, farmSiteY() + 6, p.z, t.x, farmSiteY(), t.z); });
  const p2 = await W(() => ({ drawDist: Math.round(chunkDrawDistance()), laneStartUnseen: farmHaulRigUnseen(farmHaulLegs().into, 0, false), pick: farmHaulPickSpawn(farmHaulLegs().into) && farmHaulPickSpawn(farmHaulLegs().into).back }));
  log('camera at the pen facing west', JSON.stringify(p2));
  await W(() => { farm2AnimalsArrive('dairy', 3); window.__rDone = undefined; window.__r = farm2ReceiveAnimals().then(r => (window.__rDone = typeof r === 'object' ? JSON.stringify(r) : String(r))); });
  await wait(6000);
  await page.screenshot({ path: path.join(OUT, 'item2-pen-facing-west.png') });
  const t2 = Date.now();
  for (let i = 0; i < 300; i++) { await wait(1000); const s = await st(); if (i % 15 === 0) log('p2', i, JSON.stringify(s)); if (s.done && !s.busy) break; }
  log('PROOF-2', JSON.stringify({ seconds: Math.round((Date.now() - t2) / 1000), result: await W(() => window.__rDone), herd: await W(() => farm2State().herd.length), incoming: await W(() => farm2Incoming().length), kelofree: await W(() => !farmHaulBusy), events: await W(() => window.__ev), log: await W(() => farmState().log.slice(0, 8).map(l => l.text || l).filter(t => /hauler/i.test(t))) }));

  // ---------- part 1: the rig leaving with the camera on the lane's end ----------
  const herd0 = await W(() => farm2State().herd.length);
  await W(() => { window.__ev = []; const P0 = farmHaulLegs().into[0], y = getAnalyticalGroundHeight(P0.x, P0.z); setCam(P0.x + 25, y + 18, P0.z + 30, P0.x, y, P0.z);
    if (!farm2Incoming().length) farm2AnimalsArrive('beef', 1);
    window.__rDone = undefined; window.__r = farm2ReceiveAnimals().then(r => (window.__rDone = typeof r === 'object' ? JSON.stringify(r) : String(r))); });
  // record frames from when it starts to leave (herd grown = unloaded) until hidden
  for (let i = 0; i < 400; i++) { await wait(1000); const s = await st(); if (s.herd > herd0) break; }
  await W(() => { window.__rec = true; });
  for (let i = 0; i < 400; i++) { await wait(1000); const s = await st(); if (i % 15 === 0) log('p1', i, JSON.stringify(s)); if (!s.busy) break; }
  const p1 = await W(() => {
    const F = window.__fr; let maxEx = 0, maxHd = 0, worst = null;
    for (let i = 1; i < F.length; i++) {
      const a = F[i - 1], b = F[i], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      const tr = d(a.f, b.f), ex = Math.max(d(a.h, b.h) - tr, d(a.r, b.r) - tr);
      let dh = Math.abs(b.hd - a.hd); if (dh > Math.PI) dh = 2 * Math.PI - dh;
      // (heading change for the distance it moved: a real trailer turns ~ travel / its length)
      const allowed = (tr / (FARM_HAUL_DIM.trailerL * FARM_U)) + 0.05;
      if (ex > maxEx) { maxEx = ex; worst = { i, tr, ex }; }
      maxHd = Math.max(maxHd, dh - allowed);
    }
    return { frames: F.length, maxExcessMove: Math.round(maxEx * 100) / 100, worst, maxHeadingBeyondTurn: Math.round(maxHd * 1800 / Math.PI) / 10, events: window.__ev, result: window.__rDone };
  });
  log('PROOF-1', JSON.stringify(p1));
  await done();
})();
