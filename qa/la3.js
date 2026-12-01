const { open } = require('./lib');
(async () => {
  const t0 = Date.now();
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  const G = await open({ dsf: 2, port: 8912 });
  const { page, shot, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.3; state.cameraMode = 'follow'; walletEarn(300, 'test', 'test money'); laLife = async () => {}; });
  log('teleport', await page.evaluate(() => laTripTeleport()));
  log('build ms', await page.evaluate(() => laTrip.buildMs));
  await page.waitForTimeout(3000);
  const cam = (px, py, pz, tx, ty, tz) => page.evaluate(([px, py, pz, tx, ty, tz]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + px, py, LA_ORIGIN.z + pz); controls.target.set(LA_ORIGIN.x + tx, ty, LA_ORIGIN.z + tz); controls.update(); }, [px, py, pz, tx, ty, tz]);
  const P = await page.evaluate(() => { const s = laSheet; return { wheel: laWorld.wheel.c, pier: s(260, 745), beach: s(430, 1030), motors: laLot('motors'), studioN: laLot('studioNorth'), studioS: laLot('studioSouth'), hb: laLot('casaLuz') }; });
  await cam(P.pier.x + 40, 30, P.pier.z + 55, P.pier.x - 30, 4, P.pier.z); await page.waitForTimeout(3000); await shot('v-pier');
  await cam(P.beach.x - 30, 14, P.beach.z + 20, P.beach.x + 2, 3, P.beach.z); await page.waitForTimeout(3000); await shot('v-beach-shops');
  await cam(P.motors.cx - 10, 30, P.motors.z0 - 30, P.motors.cx, 0, P.motors.cz); await page.waitForTimeout(3000); await shot('v-motors');
  await cam(P.studioN.cx, 45, P.studioN.z1 + 40, P.studioN.cx, 0, P.studioN.cz + 10); await page.waitForTimeout(3000); await shot('v-studio');
  await cam(0, 170, 250, 0, 0, 0); await page.waitForTimeout(3000); await shot('v-overview');
  // one acting job, watched
  await page.evaluate(() => { state.cameraMode = 'follow'; });
  const W = 'laWorld';
  page.evaluate(async () => { const role = await laAudition(laWorld); await laMakeup(laWorld, role); await laShoot(laWorld, role); window.__acted = role.id; }).catch(e => log('act err', e.message));
  const seen = {};
  for (let i = 0; i < 400; i++) {
    const s = await page.evaluate(() => ({ cap: (document.getElementById('laCaption') || {}).textContent || '', done: window.__acted || null, mood: state.moodTitle }));
    const key = s.cap.slice(0, 18);
    if (/Casting board/.test(s.cap) && !seen.board) { seen.board = 1; await shot('act-1-board'); }
    if (/Whenever you/.test(s.cap) && !seen.aud) { seen.aud = 1; await page.waitForTimeout(1500); await shot('act-2-audition'); }
    if (/Make-up/.test(s.cap) && !seen.mk) { seen.mk = 1; await shot('act-3-makeup'); }
    if (/Slate/.test(s.cap) && !seen.slate) { seen.slate = 1; await shot('act-4-slate'); }
    if (/Kelo-1:/.test(s.cap) && !seen.line) { seen.line = 1; await page.waitForTimeout(500); await shot('act-5-take1'); }
    if (/take 3/.test(s.cap) && !seen.t3) { seen.t3 = 1; }
    if (seen.t3 && /Kelo-1:/.test(s.cap) && !seen.line3) { seen.line3 = 1; await shot('act-6-take3'); }
    if (/wrap/.test(s.cap) && !seen.wrap) { seen.wrap = 1; await shot('act-7-wrap'); }
    if (s.done) { log('acted', s.done); break; }
    await page.waitForTimeout(700);
  }
  log('roles', await page.evaluate(() => JSON.stringify({ roles: state.la.roles.map(r => ({ id: r.id, fee: r.fee, takes: r.takes, still: r.still ? r.still.length : 0 })), bal: walletBalance(), poster: state.murals.filter(m => m.kind === 'laPoster').length })));
  // the Ferris wheel
  page.evaluate(async () => { await laRideWheel(laWorld); window.__wheel = true; }).catch(e => log('wheel err', e.message));
  let top = false;
  for (let i = 0; i < 300; i++) {
    const r = await page.evaluate(() => ({ rider: Boolean(laWorld.wheel.rider), y: indoorTrip.pos.y, done: window.__wheel || false }));
    if (r.rider && r.y > 12 && !top) { top = true; await page.evaluate(() => { state.cameraMode = 'none'; const p = indoorTrip.pos; camera.position.set(p.x + 6, p.y + 2, p.z + 14); controls.target.set(p.x, p.y + 1, p.z); controls.update(); }); await page.waitForTimeout(1200); await shot('wheel-top'); await page.evaluate(() => { state.cameraMode = 'follow'; }); }
    if (r.done) break;
    await page.waitForTimeout(700);
  }
  log('wheel done');
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
