// Roof setting check: Storehouse and Workshop with Kelo-1 inside, roofs Off and Auto, plus On for contrast.
// KELO_ROOT=.. OUT=dir node roofs.js
const { boot } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
  const { W, look, shot, wait, done } = await boot({ gfx: process.env.GFX || 'high', seed: 99, dsf: +process.env.DSF || 2 });
  const hide = () => W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
  const setMode = m => W(m => { lookRoof.mode = m; lookRoof.at = 0; }, m);
  const report = {};
  await W(() => { runAutonomousLifeTick = () => {}; state.isCollectingMail = true; state.calendar = { epoch: Date.now(), startDayOfYear: 180, startHour: 11 }; applyTimeOfDay(); });
  if (!process.env.WS_ONLY) {
  // Storehouse: he carries a new tool in and puts it on a shelf (a real indoor trip)
  await W(() => { state.isCollectingMail = false; state.isBusy = false; state.isPracticing = false; state.botPos = { x: 9.6, z: -9.5 }; state.targetPos = { ...state.botPos }; state.toolInventory.unshift('claw hammer'); state.unstoredItems.push('claw hammer'); window.__pa = putAwayItems(); });
  console.log('trip started', await W(() => Promise.resolve(window.__pa === false ? 'refused' : 'ok')));
  await W(() => new Promise(r => { const t0 = Date.now(); const c = () => ((indoorTrip.active && indoorTrip.pos && Date.now() - t0 > 20000) || Date.now() - t0 > 900000 ? r() : setTimeout(c, 500)); c(); }));
  console.log('inside', await W(() => JSON.stringify({ active: indoorTrip.active, k: keloGroup.position.toArray().map(v => +v.toFixed(2)) })));
  for (const m of ['on', 'off', 'auto']) {
    await setMode(m);
    await W(() => { const k = keloGroup.position; state.cameraMode = 'none'; camera.position.set(k.x + 5.5, k.y + 9.5, k.z + 8.5); controls.target.set(k.x, k.y + 0.8, k.z); controls.update(); });
    await hide(); await wait(3000);
    report['storehouse-' + m] = await W(() => ({ hidden: lookRoof.hidden.size }));
    await shot(path.join(out, `roofs-storehouse-${m}.png`));
  }
  // Workshop: he walks in and waits on the shop floor
  await W(() => new Promise(r => { const c = () => (!indoorTrip.active && !state.isPracticing ? r() : setTimeout(c, 500)); c(); }));
  }
  await W(() => {
    const site = workshopSite(); const o = siteToWorld(site, site.outside.x, site.outside.z, 0);
    state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; state.isCollectingMail = false;
    window.__hold = goIntoWorkshop({ stops: [{ stand: { x: 0, z: 1 }, act: () => new Promise(r => { window.__in = r; }) }] });
  });
  await W(() => new Promise(r => { const c = () => (window.__in ? r() : setTimeout(c, 300)); c(); }));
  for (const m of ['on', 'off', 'auto']) {
    await setMode(m);
    await W(CAM => { const k = keloGroup.position; state.cameraMode = 'none'; camera.position.set(k.x + (+CAM[0]), k.y + (+CAM[1]), k.z + (+CAM[2])); controls.target.set(k.x, k.y + 1, k.z); controls.update(); }, (process.env.CAM || '9,17,13').split(',').map(Number));
    await hide(); await wait(4000);
    report['workshop-' + m] = await W(() => ({ hidden: lookRoof.hidden.size }));
    await shot(path.join(out, `roofs-workshop-${m}.png`));
  }
  await W(() => { window.__in(true); });
  console.log('REPORT', JSON.stringify(report));
  await done();
})();
