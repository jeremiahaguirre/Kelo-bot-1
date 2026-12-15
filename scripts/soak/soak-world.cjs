// Long-play soak test (world integrity): the BUILT game (npm run build:site, or KELO_SITE_DIR=<dir>) in headless
// Chromium, HTTP cache off, service worker blocked, Math.random seeded. Time runs WARP times faster for everything
// the page sees (Date, performance.now, timers, frames; scripts/soak/boot.cjs); drawing is skipped, so at WARP=10
// the fixed 60 Hz simulation keeps up exactly (10 steps a frame, KELO_SIM_MAX_STEPS) and a game day takes 72 real
// minutes. Free will stays on; he is given the FLEET of vehicles. Every frame and every 5 s the rules in
// scripts/soak/world-page.js are checked (teleports with the call stack that moved him, vehicles or Kelo inside a
// building, the no-vehicles town zone, stuck Kelo/vehicles with the routine's name, trees moved/duplicated/NaN,
// NaN anywhere in the scene, object/geometry/texture/heap counts). HIDE_EVERY_MIN pauses frames for HIDE_MIN
// (a hidden tab or minimised window) while timers keep running.
//   npm run build:site && ROOT=_site REAL_MIN=60 HIDE_EVERY_MIN=12 HIDE_MIN=3 SEED=42 OUT=soak.json node scripts/soak/soak-world.cjs
// Prints counts per rule at the end; OUT holds the first 12 cases of each rule and a sampled count series.
const { boot } = require('./boot.cjs');
const fs = require('fs');
const ROOT = process.env.ROOT, PORT = +process.env.PORT || 8970, REAL_MIN = +process.env.REAL_MIN || 30, WARP = +process.env.WARP || 10;
const HIDE_EVERY = +process.env.HIDE_EVERY_MIN || 0, HIDE_MIN = +process.env.HIDE_MIN || 2, SEED = +process.env.SEED || 42, OUT = process.env.OUT || 'soak-wi.json';
const FLEET = (process.env.FLEET || 'Pickup truck,Dump truck,Excavator,Concrete mixer truck,Mountain bike,Rowboat,Snowmobile,Helicopter').split(',').filter(Boolean);
(async () => {
  const g = await boot({ root: ROOT, port: PORT, seed: SEED });
  const page = g.page;
  await page.evaluate(fleet => {
    window.alert = () => {};
    window.__fleet = [];
    for (const n of fleet) { state.toolInventory.push(n); const v = registerVehicle(n); if (v) { v.fuel = 100; window.__fleet.push(n); } }
    state.knowHow = Object.assign(state.knowHow || {}, { dig: { at: 1 }, truck: { at: 1 }, excavator: { at: 1 }, pickup: { at: 1 }, mixer: { at: 1 } });
    state.knowsDigging = true;
    if (typeof renderVehicles3D === 'function') renderVehicles3D();
    const o = window.renderWorld; window.renderWorld = function () { if (window.__noRender) return; return o(); }; window.__noRender = true;
  }, FLEET);
  await page.evaluate(fs.readFileSync(__dirname + '/world-page.js', 'utf8'));
  await page.evaluate(k => __warp(k), WARP);
  const t0 = Date.now(); let lastHide = Date.now(), i = 0;
  console.log('fleet', await page.evaluate(() => __fleet.join(',')));
  while (Date.now() - t0 < REAL_MIN * 60000) {
    await page.waitForTimeout(5000);
    if (HIDE_EVERY && Date.now() - lastHide > HIDE_EVERY * 60000) {
      await page.evaluate(() => __hide(true)); await page.waitForTimeout(HIDE_MIN * 60000); await page.evaluate(() => __hide(false)); lastHide = Date.now();
    }
    const s = await page.evaluate(() => __wi.sample()).catch(e => ({ err: e.message.slice(0, 200) }));
    if (i++ % 24 === 0) console.log(((Date.now() - t0) / 60000).toFixed(1) + 'm', JSON.stringify(s).slice(0, 600));
  }
  const res = await page.evaluate(() => ({ drawnMax: __wi.drawnMax, counts: __wi.counts, first: Object.fromEntries(Object.entries(__wi.first).filter(([k]) => k !== 'treePos')), frames: __wi.frames, samples: __wi.samples,
    series: __wi.series.filter((x, i, a) => i % Math.max(1, Math.floor(a.length / 40)) === 0 || i === a.length - 1), treeChanges: __wi.treeBase && __wi.treeBase.changes, treeToggles: __wi.treeBase && __wi.treeBase.toggles,
    vehicles: state.vehicles.map(v => [v.name, +v.x.toFixed(1), +v.z.toFixed(1)]), days: worldNow().day, drv: typeof drvLog !== 'undefined' ? drvLog.slice(-10) : null }));
  res.errors = [...new Set(g.errors)]; res.cfg = { REAL_MIN, WARP, HIDE_EVERY, HIDE_MIN, SEED, ROOT };
  fs.writeFileSync(OUT, JSON.stringify(res, null, 1));
  console.log("DONE", JSON.stringify({ drawnMaxU: res.drawnMax, counts: res.counts, frames: res.frames, samples: res.samples, days: res.days, errors: res.errors.length }));
  await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
