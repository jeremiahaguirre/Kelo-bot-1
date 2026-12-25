// The surf in LA, looked at (js/lasurf.js): stills and clips from fixed places, with the waves' own clock held.
//   npm run build:site && node scripts/la-surf-shots.cjs <siteDir> <outDir> <fast|balanced|high> <hour> <shot,shot> [t0]     (a shot: name, name@seconds or name@seconds@hour)
// SIZE=2560x1440, DAY=<height of the set waves, u>, CLIP=<seconds>: frames at 30 a second in outDir/<shot>/, by t0 + n / 30 (true speed whatever the machine)
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, OUT, LEVEL = 'high', HOUR = '15', SHOTS = 'face', T0 = '1000'] = process.argv.slice(2), [w, h] = (process.env.SIZE || '1280x720').split('x').map(Number), CLIP = +(process.env.CLIP || 0), PART = (process.env.PART || '0/1').split('/').map(Number);
// (s, d, height of the lens over the still sea) -> (s, d, height looked at), lens
// (a name with a ~: from where the biggest wave is breaking at that moment, s and d counted from there)
const VIEWS = { '~lip': [15, -13, 1.9, 0, 0, 1.2, 40], '~near': [7, -9, 1.5, -1, 0, 1.4, 45], '~shoulder': [30, 2, 3.2, -4, -2, 0.8, 34], '~behind': [14, 22, 4, 0, -4, 0.8, 40], '~sand': [6, -42, 3.4, 2, 0, 0.8, 34], '~out': [26, -30, 7, 0, 0, 0.4, 42], face: [92, 26, 2.6, 40, 74, 1.2, 40], sand: [70, -26, 4.2, 45, 70, 0.6, 38], pier: [268, 30, 9, 60, 60, 0, 32], water: [78, 62, 1.5, 36, 84, 1.6, 48], over: [120, -60, 46, 45, 80, 0, 45], back: [30, 150, 5, 60, 40, 0, 45], shore: [60, -16, 3, 52, 14, -0.4, 50], tube: [66, 37, 1.2, 46, 52, 1.5, 45], far: [250, -150, 60, 60, 60, 0, 50], side: [100, 44, 2.6, 40, 57, 0.8, 36] };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, width: w, height: h, settle: 500, nodraw: true, hash: process.env.HASH });
  page.on('console', m => { if (/LA |THREE|surf|WebGL/i.test(m.text())) console.log(m.text().slice(0, 1500)); });
  await page.evaluate(async ({ hour, day }) => {
    const wait = ms => new Promise(r => setTimeout(r, ms));
    decideNextAction = async () => {}; await ensureLaLoaded(); laLife = async () => {}; laSetUnlocked(true, 'test');
    for (let i = 0; i < 900 && !laWorld; i++) { if (!laTrip.inLA) laTripTeleport(); await __frames(30); await wait(20); }
    await wait(2500);
    window.__hour = hour; const wn = worldNow; worldNow = function () { const hour = window.__hour; return { ...wn.apply(this, arguments), hour, isNight: hour < 6 || hour > 20, season: 'Summer', dayOfYear: 200 }; };
    if (day && typeof laSurfDay === 'function') laSurfDay = () => day;
    // (a build from before the surf: the same places on its flat sea)
    if (typeof laSurfPlace === 'undefined') {
      const p = laSheet(0, 1420), th = Math.atan(LA_COAST.slope), P = { x: laBeachEdge(p.z), z: p.z, nx: -Math.cos(th), nz: -Math.sin(th), tx: Math.sin(th), tz: -Math.cos(th) };
      window.laSurfPlace = () => P; window.laSurfNow = { waves: [] }; window.laSurfXZ = (s, d, o) => { o.x = P.x + s * P.tx + d * P.nx; o.z = P.z + s * P.tz + d * P.nz; return o; };
    }
    if (location.hash === '#flat') laSurfFrame = () => { const S = laWorld.surf; S.patch.visible = S.spray.visible = false; S.sea.geometry = S.flat; };
    if (location.hash === '#still') laSurfHeight = () => 0;
    const peel = () => { let b = null; const N = laSurfNow; N.waves.forEach(w => { const s = (w.B0 - w.D) / w.kB; if (s > 4 && s < 85 && (!b || w.H > b.H)) b = { H: w.H, s, d: w.D - laSurfBend(s, w.D) }; }); return b || { s: 40, d: 60 }; };
    window.__look = V => { if (V.near) { const p = peel(); V = V.map((v, i) => v + ([0, 3].includes(i) ? p.s : [1, 4].includes(i) ? p.d : 0)); } const P = laSurfPlace(), a = laSurfXZ(V[0], V[1], {}), b = laSurfXZ(V[3], V[4], {}); camera.position.set(a.x + LA_ORIGIN.x, LA_SEA_Y + V[2], a.z + LA_ORIGIN.z); camera.lookAt(b.x + LA_ORIGIN.x, LA_SEA_Y + V[5], b.z + LA_ORIGIN.z); if (V[6]) { camera.fov = V[6]; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); };
    
    // (his clock for everything that moves; the game's own frames go on, the lens is held where the shot has it)
    renderer.debug.checkShaderErrors = true;
    window.__t = 1000; window.__V = null; laWorld.ticks = [() => { if (window.__V) __look(window.__V); }].concat(laWorld.ticks.map(f => (now, dt) => f(window.__t, dt)));
    const rw = renderWorld; renderWorld = function () { if (window.__V) __look(window.__V); if (window.__V && typeof chunkMap !== 'undefined') for (const c of chunkMap.values()) { c.inView = true; if (Math.hypot(c.box.min.x - camera.position.x, c.box.min.z - camera.position.z) < 300) c.inRange = true; }   /* (what is in view was asked for the game's own lens, before this one was put in its place) */ const r = rw.apply(this, arguments); window.__n = (window.__n || 0) + 1; if (window.__want) { const w = window.__want; window.__want = null; w(renderer.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]); } return r; };
    if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { if (window.__V) __look(window.__V); });
  }, { hour: +HOUR, day: +(process.env.DAY || 0) });
  let near = false;
  const draw = (V, t, skip = 0) => page.evaluate(async ({ V, t, skip, near, drawn }) => {
    if (near) V.near = true;
    window.__V = V; window.__t = t;
    // (the frames that only pass the time are not drawn; two before the picture are: the water mirrors the last one)
    const pass = async k => { for (const n = (window.__n || 0) + k; (window.__n || 0) < n;) await new Promise(r => requestAnimationFrame(r)); };
    if (skip) { window.__nodraw = !drawn; await pass(skip); }
    window.__nodraw = false; if (skip) { if (skip > 20) { const g = envWaits() ? 12 : 1; for (let i = 0; i < g; i++) { SKY_STATE.envKey = SKY_STATE.skyKey = ''; updateEnvironment(); if (SKY_STATE.envKey) break; await new Promise(r => setTimeout(r, 400)); } if (!SKY_STATE.envKey) console.log('LA surf: the sky was not drawn'); } await pass(2); }   // (the sky's light is a picture too: drawn again, or all shade was black)
    return new Promise(r => { window.__want = r; });
  }, { V, t, skip, near, drawn: Boolean(process.env.DRAWN) });   // (DRAWN=1: every frame drawn, for what is only joined once it was seen)
  await draw(VIEWS.face, +T0, 25); await page.waitForTimeout(2500); await draw(VIEWS.face, +T0, 25);   // (the light comes round to the hour)
  await page.waitForFunction(() => { const S = laWorld.surf; return !S || (S.U.surfFoam.value.image && S.U.surfFoam.value.image.complete !== false); }, null, { timeout: 100000 });
  if (process.env.EVAL) console.log(JSON.stringify(await page.evaluate(process.env.EVAL)));
  for (const one of SHOTS.split(',')) {
    const [name, at, hr] = one.split('@'), hour = hr || HOUR, V = VIEWS[name] || name.split(':').map(Number), t = +(at || T0), id = name.replace(/:/g, '_'); near = name[0] === '~';
    if (await page.evaluate(h => { const n = window.__hour !== h; window.__hour = h; return n; }, +hour)) { await draw(V, t, 25); await page.waitForTimeout(2500); await draw(V, t, 25); }   // (the light comes round, its photo of the sky too)
    await draw(V, t - 0.1, 12);
    if (CLIP) { const d = path.join(OUT, id); fs.mkdirSync(d, { recursive: true }); const n = Math.round(CLIP * 30), a = Math.floor(n * PART[0] / PART[1]), b = Math.floor(n * (PART[0] + 1) / PART[1]); for (let i = a - 1; i < b; i++) { const j = await draw(V, t + i / 30); if (i >= a) fs.writeFileSync(path.join(d, String(i).padStart(4, '0') + '.jpg'), Buffer.from(j, 'base64')); } } else fs.writeFileSync(path.join(OUT, `${id}-${LEVEL}-${hour}-${t}.jpg`), Buffer.from(await draw(V, t), 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); process.exit(0);
})();
