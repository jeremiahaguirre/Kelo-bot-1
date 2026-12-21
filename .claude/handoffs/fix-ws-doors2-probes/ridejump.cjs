// A ride to the north building at a low frame rate (each frame made SPIN ms longer): largest per-frame move vs the ride's speed.
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8987, w: 240, h: 160 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => state.isBusy || state.isWalking || (indoorTrip && indoorTrip.active)); if (!b) break; await page.waitForTimeout(1000); }
  console.log(JSON.stringify(await page.evaluate(spin => {
    renderer.render = () => {};
    state.botPos = { x: -6.6, z: -8.3 }; state.targetPos = { ...state.botPos };
    state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }); const v = registerVehicle('A pickup truck'); v.x = -3.6; v.z = -8.3; renderVehicles3D();
    window.__F = []; window.__done = null;
    const k = keloGroup; let lb = null, lk = null, lt = null;
    keloEveryFrame(now => { const t = Date.now() + spin; while (Date.now() < t); });
    keloEveryFrame(now => {
      if (__done) return;
      const b = { x: state.botPos.x, z: state.botPos.z }, kp = { x: k.position.x, z: k.position.z };
      if (lb) __F.push([now - lt, Math.hypot(b.x - lb.x, b.z - lb.z), Math.hypot(kp.x - lk.x, kp.z - lk.z), state.riding ? 1 : 0, state.ridingSpeed || 0]);
      lb = b; lk = kp; lt = now;
    });
    const site = northBuildingSite(), out = siteToWorld(site, site.outside.x, site.outside.z, 0);
    travelTo({ x: out.x, z: out.z }, 'probe ride').then(() => { __done = 'ok'; }, e => { __done = 'ERR ' + e.message; });
    return { from: state.botPos, to: out };
  }, +(process.env.SPIN || 100))));
  for (let i = 0; i < 400; i++) { await page.waitForTimeout(1000); if (await page.evaluate(() => __done)) break; }
  console.log(JSON.stringify(await page.evaluate(() => {
    const ride = __F.filter(f => f[3]);
    const top = __F.slice().sort((a, b) => b[1] - a[1]).slice(0, 5).map(f => f.map(x => +x.toFixed(3)));
    // speed over the frame (the step is clamped to 10 sim steps = 0.167 s)
    const sp = ride.map(f => f[1] / Math.min(f[0], 1000 / 6) * 1000);
    const dts = __F.map(f => f[0]).sort((a, b) => a - b);
    return { done: __done, frames: __F.length, rideFrames: ride.length, medianDt: +dts[dts.length >> 1].toFixed(1), top, maxRideSpeed: +Math.max(...sp).toFixed(2), p99RideSpeed: +sp.sort((a, b) => a - b)[Math.floor(sp.length * 0.99)].toFixed(2), maxShownStep: +Math.max(...__F.map(f => f[2])).toFixed(3), end: state.botPos };
  })));
  console.log('page errors', errors.length, errors.slice(0, 2)); await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
