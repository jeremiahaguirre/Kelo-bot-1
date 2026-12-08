// Live proof on origin/fix/std-animals 6787c75 (no code changes):
// (1) a haul visit completes while the tab is hidden (frames stopped: rAF count logged);
// (2) seen vs unseen: farm drawn and the lane's end in frame at > 450 u -> the rig does not appear; camera turned away -> it does.
const path = require('path');
const { boot } = require(path.join(__dirname, '..', '..', 'boot'));
const OUT = __dirname;
(async () => {
  const { page, W, wait, done } = await boot({ dsf: 1 });
  const log = (...a) => console.log(...a);
  await W(() => {
    // count frames actually drawn by the browser (rAF callbacks that run)
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => { window.__raf++; cb(t); });
    window.__rafCounted = window.requestAnimationFrame;
    window.farmFastFactor = 6;
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[0] }; F.startedAt = Date.now(); F.surveyed = true;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done' }; });
    const X = farm2State(); X.startedAt = Date.now(); X.laidOut = true; X.pasture.fenced = 1; X.pasture.kg = 3000; X.lastDay = Math.floor(farmDayNow());
    farmInit3D(); farm2Refresh3D(true);
    state.isCollectingMail = true;
    const sp = farm2PenSpot(); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...state.botPos };
    window.lookNorth = () => { const p = farmWorld(66, 20), t = farmWorld(66, 120); state.cameraMode = 'none'; camera.position.set(p.x, farmSiteY() + 35, p.z); controls.target.set(t.x, farmSiteY(), t.z); controls.update(); };
    window.lookNorth();
  });
  await wait(3000);
  const rig = () => W(() => ({ vis: !!(farmHaulV.truck && farmHaulV.truck.visible), x: farmHaulV.truck ? Math.round(farmHaulV.truck.position.x * 10) / 10 : null, z: farmHaulV.truck ? Math.round(farmHaulV.truck.position.z * 10) / 10 : null, run: farmHaulV.run ? `${Math.round(farmHaulV.run.s)}/${Math.round(farmHaulV.run.L)}${farmHaulV.run.rev ? ' rev' : ''}` : null, busy: farmHaulBusy, herd: farm2State().herd.length, raf: window.__raf, vis2: document.visibilityState }));

  // ---------- (1) hidden tab ----------
  await W(() => { farm2AnimalsArrive('dairy', 3); window.__r1 = farm2ReceiveAnimals().then(r => (window.__r1Done = r === true ? 'true' : JSON.stringify(r))); });
  for (let i = 0; i < 60; i++) { await wait(1000); const r = await rig(); if (r.vis && r.run) { log('visible, driving', JSON.stringify(r)); break; } }
  // hide it: another tab in front (and, since headless Chromium keeps drawing background tabs, also the page's
  // own hidden state as a real browser sets it, with rAF stopped)
  const page2 = await page.context().browser().newPage(); await page2.goto('about:blank'); await page2.bringToFront();
  const a0 = await W(() => window.__raf); await wait(3000); const a1 = await W(() => window.__raf);
  log('after second tab in front: visibilityState', await W(() => document.visibilityState), 'rAF in 3 s:', a1 - a0);
  let stoppedBy = 'background tab';
  if (a1 - a0 > 0) {
    stoppedBy = 'page hidden + rAF stopped (headless keeps drawing background tabs)';
    await W(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      window.__heldRaf = [];
      window.requestAnimationFrame = cb => { window.__heldRaf.push(cb); return 0; };
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const b0 = await W(() => window.__raf); await wait(3000); const b1 = await W(() => window.__raf);
    log('after hiding: visibilityState', await W(() => document.visibilityState), 'rAF in 3 s:', b1 - b0);
  }
  const tH = Date.now(), track = [];
  for (let i = 0; i < 300; i++) {
    await wait(2000);
    const r = await rig(); r.t = Math.round((Date.now() - tH) / 1000); track.push(r);
    if (i % 3 === 0) log('hidden', JSON.stringify(r));
    if (!r.busy && r.herd >= 3 && await W(() => window.__r1Done !== undefined)) break;
  }
  const end1 = await rig();
  log('PROOF1', JSON.stringify({ stoppedBy, rafWhileHidden: end1.raf - (track[0] ? track[0].raf : end1.raf), seconds: Math.round((Date.now() - tH) / 1000), busyCleared: !end1.busy, herd: end1.herd, receive: await W(() => window.__r1Done), rigMoved: track.filter((r, i) => i && (r.x !== track[i - 1].x || r.z !== track[i - 1].z)).length + ' of ' + (track.length - 1) + ' samples' }));
  // back to visible: the page in front again, its rAF restored (and the held callbacks run)
  await page.bringToFront();
  await W(() => {
    delete document.hidden; delete document.visibilityState;
    window.requestAnimationFrame = window.__rafCounted;
    (window.__heldRaf || []).forEach(cb => window.requestAnimationFrame(cb)); window.__heldRaf = [];
    document.dispatchEvent(new Event('visibilitychange'));
    window.lookNorth();
    const p = farmWorld(66, 22), t = farmWorld(66, 46); camera.position.set(p.x, farmSiteY() + 22, p.z); controls.target.set(t.x, farmSiteY(), t.z); controls.update();
  });
  await wait(3000);
  log('visible again: rAF in 2 s', await (async () => { const a = await W(() => window.__raf); await wait(2000); return (await W(() => window.__raf)) - a; })());
  await page.screenshot({ path: path.join(OUT, '1-after-hidden-visit.png') });

  // ---------- (2) seen vs unseen ----------
  const p2 = await W(() => {
    const legs = farmHaulLegs(), P0 = legs.into[0], y = farmSiteY();
    state.cameraMode = 'none';
    let found = null;
    for (let a = 0; a < 360 && !found; a += 5) {
      for (const r of [470, 520, 600]) {
        camera.position.set(P0.x + Math.cos(a * Math.PI / 180) * r, y + 60, P0.z + Math.sin(a * Math.PI / 180) * r);
        controls.target.set(P0.x, y, P0.z); controls.update(); camera.updateMatrixWorld();
        if (farmHaulDrawnNow() && !farmHaulRigUnseen(legs.into, 0, false)) { found = { a, r }; break; }
      }
    }
    window.__cam2 = { pos: camera.position.clone(), P0 };
    return { found, dist: Math.round(Math.hypot(camera.position.x - P0.x, camera.position.z - P0.z)), drawn: farmHaulDrawnNow(), rigUnseen: farmHaulRigUnseen(legs.into, 0, false), boxUnseen: farmHaulBoxUnseen([P0]) };
  });
  log('camera on the lane end', JSON.stringify(p2));
  await W(() => { farm2AnimalsArrive('beef', 3); window.__r2 = farm2ReceiveAnimals(); });
  const w0 = Date.now(); let spawnedInView = 0, samples = 0;
  for (let i = 0; i < 12; i++) { await wait(2000); const r = await rig(); samples++; if (r.vis || r.run) spawnedInView++; if (i % 3 === 0) log('in view, waiting', JSON.stringify(r)); }
  log('PROOF2a', JSON.stringify({ seconds: Math.round((Date.now() - w0) / 1000), samples, rigShownOrDrivingWhileInView: spawnedInView, stillUnseen: await W(() => farmHaulRigUnseen(farmHaulLegs().into, 0, false)) }));
  await page.screenshot({ path: path.join(OUT, '2-lane-end-in-view-no-rig.png') });
  // turn the camera away (same spot, looking the opposite way)
  const t0 = Date.now();
  await W(() => { const c = window.__cam2; controls.target.set(c.pos.x + (c.pos.x - c.P0.x), farmSiteY(), c.pos.z + (c.pos.z - c.P0.z)); controls.update(); camera.updateMatrixWorld(); });
  let spawn = null;
  for (let i = 0; i < 40; i++) { await wait(1000); const r = await rig(); if (r.vis || r.run) { spawn = { afterS: Math.round((Date.now() - t0) / 1000), ...r, rigUnseenAtSpawn: await W(() => farmHaulRigUnseen(farmHaulLegs().into, 0, false)) }; break; } }
  log('PROOF2b', JSON.stringify({ turnedAway: true, spawn }));
  await done();
})();
