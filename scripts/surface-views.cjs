// Pictures of places from fixed eyes at midday, the same on every build (before/after of a look change).
//   node scripts/surface-views.cjs <siteDir> <outDir> <level> "house,workshop1,..." (views below)
const path = require('path'), fs = require('fs');
const { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high', VIEWS = 'house,workshop1,north1,town'] = process.argv.slice(2);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR));
  const { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: Number(process.env.SETTLE || 3000), width: 960, height: 600, seed: 7 });
  if (/la/.test(VIEWS)) { await page.evaluate(async () => { await ensureLaLoaded(); laSetUnlocked(true, 'test'); laSceneEnter(); }); await page.waitForTimeout(8000); }
  await page.evaluate(() => { window.__rw = renderWorld; renderWorld = () => {}; });
  await page.waitForTimeout(500);
  for (const v of VIEWS.split(',')) {
    const url = await page.evaluate(async v => {
      const LA = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN : { x: 0, z: 0 }, H = SITE.layout.house, W = WORKSHOP_SITE, N = NORTH_BUILDING, py = WORKSHOP_PAD_Y, w = (f, x, y, z, a, b, c) => [W.x + x, py + wsFloorY(f) + y, W.z + z, W.x + a, py + wsFloorY(f) + b, W.z + c], n = (f, x, y, z, a, b, c) => [N.x + x, py + N.floors[f - 1] + y, N.z + z, N.x + a, py + N.floors[f - 1] + b, N.z + c];
      const E = { house: [H.x + 2.6, 2.9, H.z + 3, H.x - 2.5, 1.2, H.z - 2.5], house2: [H.x - 3, 2.9, H.z + 3, H.x + 3, 1.2, H.z - 2.5], houseout: [H.x + 9, 4, H.z + 13, H.x, 2.2, H.z], workshop1: w(1, 0, 3, 2, -6, 1, -6), workshop2: w(2, -1, 2.8, 6, -5, 0.8, -5), workshop3: w(3, -1, 2.8, 6, -5, 0.8, -5),
        north1: n(1, 4.6, 3, 12, -7, 0.8, 0), north2: n(2, 4.6, 3, 12, -7, 0.8, 0), north3: n(3, 4.6, 3, 12, -7, 0.8, 0), north4: n(4, 4.6, 3, 12, -7, 0.8, 0),
        town: [2, 9, 10, -12, 1, -10], town2: [-8, 3, 2, 8, 2, -12], garden: [-5, 3, 5, -11, 0.5, 0], yard: [40, 8, -100, 60, 1, -125], counter: [22, 4, 12, 17.6, 1, 6], store: [9.6, 2.6, -11.5, 9.6, 1.4, -19], la: [LA.x - 6, 3.5, LA.z + 14, LA.x + 20, 3, LA.z - 10] }[v];
      const g = getIslandGroundHeight, dy = /^(house|town|garden|yard)/.test(v) ? g(E[3], E[5]) : 0;
      applySkyForHour(12.5, 200); for (let i = 0; i < 40; i++) updateRealism(clock.elapsedTime, 0);
      window.__nodraw = false; SKY_STATE.envKey = ''; updateEnvironment();
      for (let k = 0; k < 40 && (k < 3 || (typeof surfacePhotos !== 'undefined' && Object.values(surfacePhotos).some(p => !p.ready && !p.failed))); k++) await new Promise(r => setTimeout(r, 150));
      const old = exploreCameraUpdate, put = () => { camera.position.set(E[0], E[1] + dy, E[2]); camera.lookAt(E[3], E[4] + dy, E[5]); camera.updateMatrixWorld(true); };
      put(); for (let i = 0; i < 3; i++) { put(); if (typeof chunkFrame === 'function') chunkFrame(performance.now() + i * 300); __rw(); }
      const c = document.createElement('canvas'); c.width = renderer.domElement.width; c.height = renderer.domElement.height; c.getContext('2d').drawImage(renderer.domElement, 0, 0);
      window.__nodraw = true; return c.toDataURL('image/jpeg', 0.92);
    }, v);
    fs.writeFileSync(path.join(OUT, `${v}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | '));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
