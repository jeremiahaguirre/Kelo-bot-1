// The surf in LA, looked at (js/lasurf.js): stills and clips from fixed places, with the waves' own clock held.
//   npm run build:site && node scripts/la-surf-shots.cjs <siteDir> <outDir> <fast|balanced|high> <hour> <shot,shot> [t0]     (a shot: name or name@seconds)
// SIZE=2560x1440, DAY=<height of the set waves, u>, CLIP=<seconds>: frames at 30 a second in outDir/<shot>/, by t0 + n / 30 (true speed whatever the machine)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', HOUR = '15', SHOTS = 'face', T0 = '1000'] = process.argv.slice(2), [w, h] = (process.env.SIZE || '1280x720').split('x').map(Number), CLIP = +(process.env.CLIP || 0), PART = (process.env.PART || '0/1').split('/').map(Number);
// (s, d, height of the lens over the still sea) -> (s, d, height looked at), lens
const VIEWS = { face: [92, 26, 2.6, 40, 74, 1.2, 40], sand: [70, -26, 4.2, 45, 70, 0.6, 38], pier: [268, 30, 9, 60, 60, 0, 32], water: [78, 62, 1.5, 36, 84, 1.6, 48], over: [120, -60, 46, 45, 80, 0, 45], back: [30, 150, 5, 60, 40, 0, 45], shore: [60, -16, 3, 52, 14, -0.4, 50], tube: [64, 40, 1.1, 48, 62, 1.6, 42], far: [250, -150, 60, 60, 60, 0, 50], side: [130, 50, 3.4, 40, 70, 0.6, 30] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, width: w, height: h, settle: 500, nodraw: true });
  page.on('console', m => { if (/LA |THREE|surf|WebGL/i.test(m.text())) console.log(m.text().slice(0, 1500)); });
  await page.evaluate(async ({ hour, day }) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 480 && !laTripTeleport(); i++) await wait(100);
    await wait(2500);
    const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20, season: 'Summer', dayOfYear: 200 }; };
    if (day && typeof laSurfDay === 'function') laSurfDay = () => day;
    window.__look = V => { const P = laSurfPlace(), a = laSurfXZ(V[0], V[1], {}), b = laSurfXZ(V[3], V[4], {}); camera.position.set(a.x + LA_ORIGIN.x, LA_SEA_Y + V[2], a.z + LA_ORIGIN.z); camera.lookAt(b.x + LA_ORIGIN.x, LA_SEA_Y + V[5], b.z + LA_ORIGIN.z); if (V[6]) { camera.fov = V[6]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); };
    
    // (his clock for everything that moves; the game's own frames go on, the lens is held where the shot has it)
    renderer.debug.checkShaderErrors = true;
    window.__t = 1000; window.__V = null; laWorld.ticks = [() => { if (window.__V) __look(window.__V); }].concat(laWorld.ticks.map(f => (now, dt) => f(window.__t, dt)));
    const rw = renderWorld; renderWorld = function () { if (window.__V) __look(window.__V); const r = rw.apply(this, arguments); window.__n = (window.__n || 0) + 1; if (window.__want) { const w = window.__want; window.__want = null; w(renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]); } return r; };
    if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { if (window.__V) __look(window.__V); });
  }, { hour: +HOUR, day: +(process.env.DAY || 0) });
  const draw = (V, t, skip = 0) => page.evaluate(async ({ V, t, skip }) => {
    window.__V = V; window.__t = t;
    for (const n = (window.__n || 0) + skip; (window.__n || 0) < n;) await new Promise(r => requestAnimationFrame(r));
    window.__nodraw = false;
    return new Promise(r => { window.__want = r; });
  }, { V, t, skip });
  await draw(VIEWS.face, +T0, 60);   // (the light comes round to the hour)
  if (process.env.EVAL) console.log(JSON.stringify(await page.evaluate(process.env.EVAL)));
  for (const one of SHOTS.split(',')) {
    const [name, at] = one.split('@'), V = VIEWS[name] || name.split(':').map(Number), t = +(at || T0), id = name.replace(/:/g, '_');
    await draw(V, t - 0.1, 12);
    if (CLIP) { const d = path.join(OUT, id); fs.mkdirSync(d, { recursive: true }); const n = Math.round(CLIP * 30), a = Math.floor(n * PART[0] / PART[1]), b = Math.floor(n * (PART[0] + 1) / PART[1]); for (let i = a - 1; i < b; i++) { const j = await draw(V, t + i / 30); if (i >= a) fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(j, 'base64')); } } else fs.writeFileSync(path.join(OUT, `${id}-${LEVEL}-${HOUR}-${t}.jpg`), Buffer.from(await draw(V, t), 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
})();
