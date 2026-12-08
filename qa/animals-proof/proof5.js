// Live proof (H) on fix/std-animals-farm5: camera parked ~400 u from the barn (farm still "near", animal frame
// running but not stepping): a sold cow walks to the trailer in small steps, no long wait and snap.
const path = require('path'), fs = require('fs');
const { boot } = require(path.join(__dirname, '..', '..', 'boot'));
const OUT = __dirname; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, W, wait, done } = await boot({ dsf: 1 });
  const log = (...a) => console.log(...a);
  await W(() => {
    window.farmFastFactor = 6;
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[0] }; F.startedAt = Date.now(); F.surveyed = true;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done' }; });
    const X = farm2State(); X.startedAt = Date.now(); X.laidOut = true; X.pasture.fenced = 1; X.pasture.kg = 3000; X.lastDay = Math.floor(farmDayNow());
    X.herd.push(farm2NewAnimal('dairy', { name: 'Clover' }));
    farmInit3D(); farm2Refresh3D(true);
    state.isCollectingMail = true;
    const sp = farm2PenSpot(); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...state.botPos };
    state.cameraMode = 'none'; controls.maxDistance = 1e5; controls.minDistance = 0;
    window.setCam = (px, py, pz, tx, ty, tz) => { camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); camera.lookAt(tx, ty, tz); controls.update(); camera.updateMatrixWorld(); };
  });
  await wait(3000);
  // ~400 u from the barn, looking at it, at an angle where the lane's start is out of frame (so the rig can come)
  const cam = await W(() => {
    const b = farmBuildingRect('barn'), legs = farmHaulLegs();
    for (let a = 0; a < 360; a += 10) {
      const x = b.x + Math.cos(a * Math.PI / 180) * 400, z = b.z + Math.sin(a * Math.PI / 180) * 400;
      // looking at the barn if the lane's start is out of frame from there, else looking out away from the farm
      for (const look of ['barn', 'away']) {
        const tx = look === 'barn' ? b.x : x + (x - b.x), tz = look === 'barn' ? b.z : z + (z - b.z);
        setCam(x, farmSiteY() + 80, z, tx, farmSiteY(), tz);
        if (farmHaulRigUnseen(legs.into, 0, false) && farmHaulRigUnseen(legs.out, farmHaulLen(legs.out), false)) return { a, look, d0: Math.round(Math.hypot(x - b.x, z - b.z)) };
      }
    }
    return null;
  });
  await wait(2000);
  log('camera', JSON.stringify(cam), JSON.stringify(await W(() => ({ near: farmGroup.userData.near, steppedAgoMs: Math.round(performance.now() - (farm2V.steppedAt || 0)) }))));
  // the sale: the cow off the books, the hauler comes, she walks up into the trailer
  await W(() => {
    const X = farm2State(), a = X.herd[0], s = farm2V.sprites.get(a.id);
    window.__smp = []; window.__last = { x: s.x, z: s.z }; window.__maxStep = 0;
    window.__si = setInterval(() => {
      const t = farm2V.sprites.get(a.id); if (!t) return;
      const st = Math.hypot(t.x - window.__last.x, t.z - window.__last.z);
      if (!t.boarded) window.__maxStep = Math.max(window.__maxStep, st);
      window.__last = { x: t.x, z: t.z };
      window.__smp.push({ t: Math.round(performance.now()), x: Math.round(t.x * 10) / 10, z: Math.round(t.z * 10) / 10, walking: t.path.length > t.pi, boarded: t.boarded, step: Math.round(st * 100) / 100 });
    }, 250);
    window.__id = a.id;
    window.__steps = { n: 0, max: 0, first: 0, last: 0 };
    const orig = farm2StepSprite;
    farm2StepSprite = (t, ...rest) => { const x = t.x, z = t.z, m = orig(t, ...rest); if (t.id === a.id) { const d = Math.hypot(t.x - x, t.z - z); if (d > 0) { const now = Math.round(performance.now()); window.__steps.n++; window.__steps.max = Math.max(window.__steps.max, d); if (!window.__steps.first) window.__steps.first = now; window.__steps.last = now; } } return m; };
    farm2Remove([a.id], 'sold', 'a neighbour');
    window.__ship = farm2ShipDepartures().then(r => (window.__shipDone = String(r)));
  });
  const t0 = Date.now(); let boardedAt = null, walkStart = null;
  for (let i = 0; i < 400; i++) {
    await wait(1000);
    const st = await W(() => { const s = farm2V.sprites.get(window.__id); return { rig: farmHaulV.run ? `${Math.round(farmHaulV.run.s)}/${Math.round(farmHaulV.run.L)}` : null, walking: s ? s.path.length > s.pi : null, boarded: s ? s.boarded : null, gone: !s, departures: farm2State().departures.length, near: farmGroup.userData.near, steppedAgoMs: Math.round(performance.now() - (farm2V.steppedAt || 0)) }; });
    if (st.walking && walkStart == null) walkStart = Math.round((Date.now() - t0) / 1000);
    if ((st.boarded || st.gone) && boardedAt == null) { boardedAt = Math.round((Date.now() - t0) / 1000); await page.screenshot({ path: path.join(OUT, 'H-camera-400u-cow-aboard.png') }); }
    if (i % 10 === 0) log('t', i, JSON.stringify(st));
    if (boardedAt != null && await W(() => window.__shipDone !== undefined)) break;
  }
  const res = await W(() => { clearInterval(window.__si); const w = window.__smp.filter(p => p.walking); return { steps: window.__steps, stepsWalkMs: window.__steps.last - window.__steps.first, samples: window.__smp.length, walkingSamples: w.length, maxStep: Math.round(window.__maxStep * 100) / 100, firstWalk: w[0], lastWalk: w[w.length - 1], ship: window.__shipDone }; });
  log('PROOF-H', JSON.stringify({ ...res, walkStartS: walkStart, boardedAtS: boardedAt }));
  await done();
})();
