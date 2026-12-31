// LA Station's way up as he sees it: he goes from the street through the hall to platform 1 (laTripReturn, the real way), pictures every so many metres and his place in numbers.
//   SITE=_site node scripts/la-station-walk.cjs <out dir> [follow|eyes] [high|balanced|fast] [hour]     (EVERY=2.4: units between two pictures, FROM=-6: from this z of the hall on; LENS=x,y,z,tx,ty,tz,fov in the hall's measures: one picture from there, on his way up; free will paused, he starts at the station's street side; DOWN=1: from platform 1 down through the hall to the street instead)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [OUT, MODE = 'follow', LEVEL = 'high', HOUR = '11'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const srv = await serve(path.resolve(process.env.SITE || '_site'));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, seed: 5, settle: 1000, clock: true, width: +(process.env.VW || 640), height: +(process.env.VH || 360), nodraw: true });
  await page.evaluate(async ([MODE, HOUR, EVERY, DOWN]) => {
    window.__stepMs = 1000 / 30; window.__warp = true; const wait = ms => new Promise(q => setTimeout(q, ms));
    decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false;
    const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments); return { ...r, hour: +HOUR, isNight: +HOUR < 6 || +HOUR > 20 }; };
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); laLife = async () => {}; for (let i = 0; i < 400 && !laTripTeleport(); i++) await wait(500); for (let i = 0; i < 300 && !(laWorld && laTrip.phase === 'la'); i++) await wait(200); await wait(1500);
    state.cameraMode = MODE; const q = laWorld.station.street; Object.assign(indoorTrip.pos, { x: q.x, z: q.z, y: q.y }); laLifeNow.at = 'station';
    window.__at = () => { const h = laHallAt(), O = LA_ORIGIN, p = indoorTrip.pos; return p ? { x: p.x - O.x - h.x0, y: p.y, z: p.z - O.z - h.cz } : null; };
    let last = null; window.__cond = () => { const p = __at(); if (!p || laTrip.phase === 'riding-back' || window.__home) return true; if (last && Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < EVERY) return false; last = p; return true; };
    if (DOWN) { const W = laWorld.station, a = W.toPlaza[0]; Object.assign(indoorTrip.pos, { x: a.x, z: a.z, y: a.y }); laWalk(W.toPlaza.slice(1)).then(() => { window.__home = true; }, e => { window.__home = 'stopped: ' + e.message; }); } else laTripReturn();
  }, [MODE, HOUR, +(process.env.EVERY || 2.4), !!process.env.DOWN]);
  let on = false, n = 0;
  for (let i = 0; i < 300; i++) {
    const s = await page.evaluate(() => new Promise(done => { window.__stopWhen = () => { if (!__cond()) return false; done(null); return true; }; window.__frames(1e6); setTimeout(() => done('late'), 9e8); }).then(() => { const p = __at(), W = laWorld, h = laHallAt(), O = LA_ORIGIN, c = camera.position; return { p, home: window.__home, phase: laTrip.phase, doors: W.stationDoors.map(q => +q.open.toFixed(2)), esc: +W.stationEsc.v.toFixed(2), lens: [c.x - O.x - h.x0, c.y, c.z - O.z - h.cz].map(v => +v.toFixed(1)) }; }));
    if (!s.p || s.phase === 'riding-back') break; if (s.home) { console.log('down:', s.home); break; }
    if (!on && (s.p.z > 8 || process.env.DOWN)) on = true; if (!on) continue;
    if (process.env.LENS && (s.p.y < +(process.env.HIGH || 3.4) || s.p.y > 8)) continue;
    const u = await page.evaluate(L => { __nodraw = false; if (L) { const h = laHallAt(), O = LA_ORIGIN, w = (x, y, z) => [x + O.x + h.x0, y, z + O.z + h.cz]; camera.position.set(...w(L[0], L[1], L[2])); camera.fov = L[6] || 60; camera.updateProjectionMatrix(); camera.lookAt(...w(L[3], L[4], L[5])); camera.updateMatrixWorld(true); } const R = laWorld.stationRoom; if (R && !window.__lit) { window.__lit = true; R.mixed = ''; laStationInHour(R); R.env = R.env.map(t => { if (!t) return t; const c = t.clone(); c.needsUpdate = true; return c; }); R.now = -1; laStationInHour(R); SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); }   /* (what is drawn only once beforehand, the baked light's mixture and the round pictures, was drawn while nothing is) */ for (let j = 0; j < 2; j++) { if (typeof postComposer !== 'undefined' && postComposer) postComposer.render(); else renderer.render(scene, camera); } const u = renderer.domElement.toDataURL('image/jpeg', 0.85); __nodraw = true; return u; }, process.env.LENS ? process.env.LENS.split(',').map(Number) : null);
    fs.writeFileSync(`${OUT}/${String(n).padStart(2, '0')}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(n++, s.phase, [s.p.x, s.p.y, s.p.z].map(v => v.toFixed(1)).join(' '), 'doors', s.doors.join('/'), 'escalator', s.esc, 'lens', s.lens.join(' '));
    if (process.env.LENS || (!process.env.DOWN && s.p.x > 38 && s.p.z > 2)) break;
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | ')); await browser.close(); process.exit(0);
})();
