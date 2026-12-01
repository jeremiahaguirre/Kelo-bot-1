const { open } = require('./lib');
(async () => {
  const t0 = Date.now();
  const G = await open({});
  const { page, shot, errors } = G;
  const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a);
  log('loaded; errors so far', errors.length, errors.slice(0, 3));
  const off = await page.evaluate(() => {
    let n = 0; scene.traverse(o => { if (/^la-/.test(o.name || '')) n++; });
    return { unlocked: laUnlocked(), laObjects: n, wallet: state.wallet, phase: laTripPhase() };
  });
  log('locked state', JSON.stringify(off));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); state.cameraMode = 'follow'; LA_TIME_SCALE = 0.25; });
  const st = await page.evaluate(() => { const s = laHomeStation(); return { entrance: s.entrance, stop: s.stop, py: s.platformY, bot: state.botPos }; });
  log('station', JSON.stringify(st));
  // teleport him near the station entrance to save time
  await page.evaluate(() => { const s = laHomeStation(); state.botPos = { x: s.entrance.x - 3, z: s.entrance.z + 3 }; state.targetPos = { ...state.botPos }; });
  await page.waitForTimeout(1500);
  page.evaluate(() => { window.__trip = laTripStart('test'); window.__trip.then(v => { window.__tripDone = v; }); });
  let last = '', shots = {};
  const want = { ticket: 1, waiting: 1, boarding: 1, 'riding-out': 1, 'tunnel-out': 1, 'arriving-la': 1, la: 1 };
  for (let i = 0; i < 400; i++) {
    const ph = await page.evaluate(() => laTripPhase());
    if (ph !== last) { log('phase', ph); last = ph; }
    if (want[ph] && !shots[ph]) { shots[ph] = 1; await page.waitForTimeout(ph === 'boarding' ? 4000 : 1500); await shot('trip-' + ph); }
    const done = await page.evaluate(() => window.__tripDone);
    if (done !== undefined) { log('trip done', done); break; }
    await page.waitForTimeout(1000);
  }
  await page.waitForTimeout(2000);
  await shot('trip-la-end');
  await page.evaluate(() => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + 40, 140, LA_ORIGIN.z + 260); controls.target.set(LA_ORIGIN.x, 0, LA_ORIGIN.z); controls.update(); });
  await page.waitForTimeout(3000);
  await shot('la-overview');
  const info = await page.evaluate(() => ({ pos: state.botPos, y: indoorTrip.pos && indoorTrip.pos.y, layers: camera.layers.mask, build: laTrip.buildMs, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }));
  log('in LA', JSON.stringify(info));
  log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
