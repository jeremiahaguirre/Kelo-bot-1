// A game that stays open for looking at things: one boot, many pictures.
//   node scripts/looks-rig.cjs <siteDir> <port> [level]     then POST JavaScript to http://127.0.0.1:<port>/ (its value comes back;
//   /shot?out=<file.jpg> draws first what the script sets with look([x,y,z],[lx,ly,lz],{hour,season}) and writes the picture)
// Kelo's own decisions are off and the loop's drawing is off: only the pictures asked for are drawn (say so in a proof).
const http = require('http'), fs = require('fs'), path = require('path');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE, PORT, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 3000, width: Number(process.env.W || 800), height: Number(process.env.H || 500), seed: 7 });
  await page.evaluate(() => {
    decideNextAction = async () => {};
    window.__rw = renderWorld; renderWorld = () => { if (window.__cam) exploreCameraUpdate(); };   // (between frames too: the ground near it is built by its place)
    window.__cam = null; const was = exploreCameraUpdate;
    exploreCameraUpdate = function (...a) { if (!window.__cam) return was.apply(this, a); camera.position.set(...__cam.p); controls.target.set(...__cam.l); camera.lookAt(...__cam.l); camera.updateMatrixWorld(true); return true; };
    const wn = worldNow; window.__when = {};
    worldNow = function () { const r = wn.apply(this, arguments), w = __when; return w.hour === undefined ? r : { ...r, hour: w.hour, season: w.season, dayOfYear: w.season === 'Winter' ? 20 : 200, isNight: w.hour < 6 || w.hour > 20 }; };
    window.g = (x, z) => getIslandGroundHeight(x, z);
    window.look = (p, l, o = {}) => {
      state.cameraMode = 'explore'; if (typeof exploreCam !== 'undefined') { exploreCam.fly = null; exploreCam.lastInput = Date.now() + 1e9; }
      window.__cam = { p, l }; const hour = o.hour === undefined ? 12.5 : o.hour, season = o.season || 'Summer';
      if (__when.hour !== hour || __when.season !== season) { window.__when = { hour, season }; applySeasonLook(season); if (typeof SEASON_SNOW !== 'undefined') SEASON_SNOW.value = season === 'Winter' ? 1 : 0;
        if (snowSheet) snowSheet.visible = season === 'Winter'; if (snowfall) snowfall.visible = false;
        applySkyForHour(hour, season === 'Winter' ? 20 : 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0); SKY_STATE.envKey = ''; updateEnvironment(); }
    };
    window.shoot = async (wait = 1500) => {
      window.__nodraw = false; exploreCameraUpdate(); siteValleyLodTick(); for (let i = 0; i < 400 && (siteValleyJob || siteValleyQueue.size); i++) siteValleyBuildTick();   // (the ground round this camera, at once)
      await new Promise(r => setTimeout(r, wait));
      for (let i = 0; i < 3; i++) { exploreCameraUpdate(); if (typeof skyMesh !== 'undefined' && skyMesh) skyMesh.position.copy(camera.position); if (typeof chunkFrame === 'function') chunkFrame(performance.now() + i * 300); __rw(); }
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      window.__nodraw = true; return c.toDataURL('image/jpeg', 0.9);
    };
  });
  let last = Promise.resolve();
  http.createServer((q, s) => {
    let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { last = last.then(async () => {
      try {
        let v = await page.evaluate(new Function(`return (async () => { ${b} })()`));
        const u = new URL(q.url, 'http://x');
        if (u.pathname === '/shot') { const url = await page.evaluate(w => shoot(w), Number(u.searchParams.get('wait') || 1500)); fs.writeFileSync(u.searchParams.get('out'), Buffer.from(url.split(',')[1], 'base64')); }
        s.end((v === undefined ? 'ok' : typeof v === 'string' ? v : JSON.stringify(v)) + (errors.length ? ` [page errors ${errors.length}: ${errors.slice(-1)}]` : '') + '\n');
      } catch (e) { s.end('ERR ' + String(e.message).slice(0, 400) + '\n'); }
    }); });
  }).listen(Number(PORT), '127.0.0.1', () => console.log('ready'));
  process.on('SIGTERM', async () => { await browser.close(); process.exit(0); });
})().catch(e => { console.error(e); process.exit(1); });
