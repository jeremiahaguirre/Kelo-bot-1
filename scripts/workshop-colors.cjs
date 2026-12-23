// Pictures of the workshops' rooms with their models, on a visit (js/shopvisit.js), the same places and light on every build (before/after).
//   node scripts/workshop-colors.cjs <siteDir> <outDir> [level fast|high] [hour] [views]     W, H: size
// Also prints for each picture its mean brightness and the share of white (all three over 250) and near-black (under 8) pixels.
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', HOUR = '12.5', NAMES = 'hall,lifts,elec,elecbench,wood,woodb,metal'] = process.argv.slice(2);
// name: [area to start in, x, z (null: the area's own start), yaw, pitch]
const VIEWS = { hall: ['hall', 94, -131, Math.PI, 0.12], lifts: ['hall', 94, -127, 2.0, 0.12], elec: ['f2', 52, -5, 2.4, 0.2], elecbench: ['f2', 53.5, -9.5, 0.9, 0.2], wood: ['n3', 39, -46, -2.2, 0.25], woodb: ['n3', 40, -52, -1.9, 0.25], metal: ['wing', 57, -23.5, 0.8, 0.2], wing: ['wing'], north1: ['n1'], north4: ['n4'],
  // (a crane: the area, then what it is called in the game, and where he stands from it: x, z, pitch)
  njib: ['n1', 'njib', 3.6, 4.4, -0.2], wjib: ['wing', 'wjib', 3.4, 2.6, -0.2] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 1500, width: +(process.env.W || 800), height: +(process.env.H || 450), seed: 7 });
  await page.evaluate(async hour => {
    window.__rw = renderWorld; renderWorld = () => {}; decideNextAction = async () => {}; state.isBusy = true;
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, season: 'Summer', dayOfYear: 200, isNight: hour < 6 || hour > 20 }; };
    applySeasonLook('Summer'); applySkyForHour(hour, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0);
    window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); window.__nodraw = true;
  }, +HOUR);
  for (const name of NAMES.split(',')) {
    const r = await page.evaluate(async ([area, x, z, yaw, pitch]) => {
      if (typeof x === 'string') { const c = x === 'njib' ? { x: NORTH_BUILDING.x + NORTH_JIB.x, z: NORTH_BUILDING.z + NORTH_JIB.z } : { x: WELD_STUDIO.x + WELD_CRANE.x, z: WELD_STUDIO.z + WELD_CRANE.z }, dx = z, dz = yaw; x = c.x + dx; z = c.z + dz; yaw = Math.atan2(-dx, -dz); }
      const starts = svGeo().starts, key = starts[area] ? area : Object.keys(starts).find(k => k.endsWith(area.slice(-1)) && /^n/.test(k)); if (!key) return { none: Object.keys(starts) };
      if (shopVisit.on) shopVisitExit(false); shopVisitStart(key); if (area === 'hall') { hallMachinesBuild(); wnShowInsides(true); }
      const v = shopVisit; if (x !== undefined) Object.assign(v, { x, z, yaw, pitch });
      await new Promise(q => setTimeout(q, 5000)); if (x !== undefined) Object.assign(v, { x, z, yaw, pitch });
      await new Promise(q => setTimeout(q, 700)); window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment(); for (let i = 0; i < 2; i++) __rw();
      const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; k.drawImage(renderer.domElement, 0, 0); window.__nodraw = true;
      const d = k.getImageData(0, 0, c.width, c.height).data; let sum = 0, white = 0, black = 0; const n = d.length / 4;
      for (let i = 0; i < d.length; i += 4) { sum += (d[i] * 2 + d[i + 1] * 5 + d[i + 2]) / 8; if (Math.min(d[i], d[i + 1], d[i + 2]) > 250) white++; if (Math.max(d[i], d[i + 1], d[i + 2]) < 8) black++; }
      return { url: c.toDataURL('image/jpeg', 0.92), key, at: [v.x, v.z, v.yaw].map(q => +q.toFixed(2)), mean: +(sum / n).toFixed(1), white: +(white / n * 100).toFixed(2), black: +(black / n * 100).toFixed(2) };
    }, VIEWS[name]);
    if (r.url) fs.writeFileSync(path.join(OUT, `${name}-${LEVEL}-${HOUR}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log(name, JSON.stringify(r));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
