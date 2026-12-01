// In LA directly: views of the city and the shops, a purchase, then the train home with it
const { open } = require('./lib');
(async () => {
  const t0 = Date.now();
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  const G = await open({});
  const { page, shot, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); LA_TIME_SCALE = 0.25; state.cameraMode = 'follow'; walletEarn(200, 'test', 'test money'); });
  // keep his own LA wandering out of the way: we drive him
  await page.evaluate(() => { window.__noLife = true; laLife = async () => {}; });
  log('teleport', await page.evaluate(() => laTripTeleport()));
  await page.waitForTimeout(3000);
  const cam = (px, py, pz, tx, ty, tz) => page.evaluate(([px, py, pz, tx, ty, tz]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + px, py, LA_ORIGIN.z + pz); controls.target.set(LA_ORIGIN.x + tx, ty, LA_ORIGIN.z + tz); controls.update(); }, [px, py, pz, tx, ty, tz]);
  // Hollywood Boulevard from the street
  const hb = await page.evaluate(() => { const l = laLot('brightByte'), m = laLot('casaLuz'); return { x: (l.cx + m.cx) / 2, z: l.z1 }; });
  await cam(hb.x - 10, 9, hb.z + 34, hb.x, 5, hb.z); await page.waitForTimeout(2500); await shot('la-hollywood');
  await cam(hb.x - 60, 9, hb.z + 30, hb.x - 45, 5, hb.z); await page.waitForTimeout(2500); await shot('la-hollywood-west');
  await cam(hb.x + 45, 9, hb.z + 30, hb.x + 60, 5, hb.z); await page.waitForTimeout(2500); await shot('la-hollywood-east');
  // the station
  const st = await page.evaluate(() => ({ x: laWorld.station.street.x - LA_ORIGIN.x, z: laWorld.station.street.z - LA_ORIGIN.z }));
  await cam(st.x - 25, 16, st.z + 30, st.x + 12, 0, st.z); await page.waitForTimeout(2500); await shot('la-station');
  // shopping: walk to Star Lane and buy the snow globe
  await page.evaluate(() => { state.cameraMode = 'follow'; });
  log('goto', await page.evaluate(() => laGoTo('starLane')));
  await page.waitForTimeout(1500); await shot('la-at-starlane');
  const buy = page.evaluate(() => laShopVisit('starLane', 'sl-globe'));
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); const c = await page.evaluate(() => Boolean(carriedObject)); if (c) { await shot('la-starlane-carry'); break; } }
  log('bought', await buy, await page.evaluate(() => JSON.stringify({ bag: state.la.bag, bal: walletBalance() })));
  // and a hat from Sunset Threads, worn
  log('goto st', await page.evaluate(() => laGoTo('sunsetThreads')));
  log('bought hat', await page.evaluate(() => laShopVisit('sunsetThreads', 'st-fedora')));
  await page.evaluate(() => { state.cameraMode = 'follow'; });
  await page.waitForTimeout(2000); await shot('la-hat');
  // home
  log('return start');
  const ret = page.evaluate(() => laTripReturn());
  let last = '';
  for (let i = 0; i < 300; i++) { const ph = await page.evaluate(() => laTripPhase()); if (ph !== last) { log('phase', ph); last = ph; if (ph === 'riding-back' || ph === 'arriving') { await page.waitForTimeout(2500); await shot('ret-' + ph); } } if (ph === 'home') break; await page.waitForTimeout(1500); }
  log('return', await ret);
  await page.waitForTimeout(2000); await shot('ret-home');
  log('home', await page.evaluate(() => JSON.stringify({ bag: state.la.bag.length, belongings: state.belongings.slice(0, 3).map(b => b.name), unstored: state.unstoredItems.slice(-3), layers: camera.layers.mask, la: Boolean(laWorld), busy: state.isBusy, pos: state.botPos })));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
