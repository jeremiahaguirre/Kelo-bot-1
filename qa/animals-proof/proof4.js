// Live proof on fix/std-animals-farm4: A (rig never shows while its entry is in frame, even with the farm not drawn),
// item 1 (the visit finishes with the tab hidden and no frames drawn), B (a near flip after it is hidden doesn't bring it back).
const path = require('path');
const { boot } = require(path.join(__dirname, '..', '..', 'boot'));
const OUT = __dirname;
(async () => {
  const { page, W, wait, done } = await boot({ dsf: 1 });
  const log = (...a) => console.log(...a);
  await W(() => {
    window.__raf = 0; const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => { window.__raf++; cb(t); });
    window.__rafCounted = window.requestAnimationFrame;
    window.farmFastFactor = 6;
    const F = farmState();
    F.site = { ...FARM_SITE_CANDIDATES[1] }; F.startedAt = Date.now(); F.surveyed = true;
    Object.keys(F.land).forEach(k => F.land[k] = 1);
    Object.keys(FARM_BUILDINGS).forEach(k => { F.buildings[k] = { stage: 'done' }; });
    const X = farm2State(); X.startedAt = Date.now(); X.laidOut = true; X.pasture.fenced = 1; X.pasture.kg = 3000; X.lastDay = Math.floor(farmDayNow());
    farmInit3D(); farm2Refresh3D(true);
    state.isCollectingMail = true;
    const sp = farm2PenSpot(); state.botPos = { x: sp.x, z: sp.z }; state.targetPos = { ...state.botPos };
    state.cameraMode = 'none'; controls.maxDistance = 1e5; controls.minDistance = 0;
    window.setCam = (px, py, pz, tx, ty, tz) => { camera.position.set(px, py, pz); controls.target.set(tx, ty, tz); camera.lookAt(tx, ty, tz); controls.update(); camera.updateMatrixWorld(); };
  });
  await wait(3000);
  const rig = () => W(() => ({ vis: !!(farmHaulV.truck && farmHaulV.truck.visible), run: farmHaulV.run ? `${Math.round(farmHaulV.run.s)}/${Math.round(farmHaulV.run.L)}${farmHaulV.run.rev ? ' rev' : ''}` : null, busy: farmHaulBusy, herd: farm2State().herd.length, raf: window.__raf, near: farmGroup.userData.near, cam: [Math.round(camera.position.x), Math.round(camera.position.z)] }));
  // ---------- A ----------
  await W(() => setCam(20, 40, 20, 182, 0, -170));
  await wait(1500);
  const a0 = await W(() => { const legs = farmHaulLegs(); return { site: farmSite().id, P0: [Math.round(legs.into[0].x), Math.round(legs.into[0].z)], drawn: farmHaulDrawnNow(), rigUnseen: farmHaulRigUnseen(legs.into, 0, false) }; });
  log('A camera (20,40,20) on (182,-170)', JSON.stringify(a0));
  await W(() => { farm2AnimalsArrive('dairy', 3); window.__r = farm2ReceiveAnimals().then(r => (window.__rDone = String(r))); });
  let shownInView = 0, n = 0;
  for (let i = 0; i < 25; i++) { await wait(1000); const r = await rig(); n++; if (r.vis || r.run) shownInView++; if (i % 6 === 0) log('A in view', JSON.stringify(r)); }
  log('PROOF-A in view', JSON.stringify({ seconds: n, samplesWithRigShownOrDriving: shownInView }));
  await page.screenshot({ path: path.join(OUT, 'A-lane-start-in-view-no-rig.png') });
  // turn away: same spot, looking the other way
  const t0 = Date.now();
  await W(() => setCam(20, 40, 20, 20 - 162, 0, 20 + 190));
  let spawn = null;
  for (let i = 0; i < 40; i++) { await wait(500); const r = await rig(); if (r.vis || r.run) { spawn = { afterMs: Date.now() - t0, ...r }; break; } }
  log('PROOF-A turned away', JSON.stringify(spawn));
  // ---------- item 1: hide the tab while the rig drives ----------
  await W(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    window.__heldRaf = []; window.requestAnimationFrame = cb => { window.__heldRaf.push(cb); return 0; };
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const h0 = await W(() => window.__raf), th = Date.now(), track = [];
  for (let i = 0; i < 200; i++) {
    await wait(2000);
    const r = await rig(); r.t = Math.round((Date.now() - th) / 1000); track.push(r);
    if (i % 4 === 0) log('hidden', JSON.stringify(r));
    if (!r.busy && r.herd >= 3 && await W(() => window.__rDone !== undefined)) break;
  }
  const h1 = await rig();
  log('PROOF-1 hidden tab', JSON.stringify({ rafWhileHidden: h1.raf - h0, seconds: Math.round((Date.now() - th) / 1000), busyCleared: !h1.busy, herd: h1.herd, receive: await W(() => window.__rDone), rigHiddenAtEnd: !h1.vis, distinctRigStates: new Set(track.map(r => r.run)).size }));
  await W(() => {
    delete document.hidden; delete document.visibilityState;
    window.requestAnimationFrame = window.__rafCounted; (window.__heldRaf || []).forEach(cb => window.requestAnimationFrame(cb)); window.__heldRaf = [];
    document.dispatchEvent(new Event('visibilitychange'));
  });
  // ---------- B: far, then near again: the hidden rig stays hidden ----------
  const b = [];
  await W(() => { const S = farmSite(); setCam(S.minX - 2500, 80, S.maxZ, S.minX, 0, S.maxZ); }); await wait(2500); b.push(await rig());
  await W(() => { const p = farmWorld(66, 22), t = farmWorld(66, 46); setCam(p.x, farmSiteY() + 22, p.z, t.x, farmSiteY(), t.z); }); await wait(2500); b.push(await rig());
  log('PROOF-B', JSON.stringify(b.map(r => ({ near: r.near, rigVisible: r.vis }))));
  await page.screenshot({ path: path.join(OUT, 'B-near-again-no-rig.png') });
  await done();
})();
