// The four Hollywood shop fronts, by day and night, in one start of the game: pictures, draw calls, triangles and frame time.
// npm run build:site && node scripts/la-fronts.cjs <site dir> <fast|balanced|high> <outdir> [hours=12,22] [shops=all|key,key] [views=front,near] [frames=3] [scale=1]
// (frame time: the CPU and the software GL of this machine, gl.finish after every frame; compare only runs made side by side)
const { serve, boot } = require('./perf-lib.cjs'), fs = require('fs');
const [,, ROOT, LEVEL = 'high', OUT, HOURS = '12,22', SHOPS = 'all', VIEWS = 'front', FRAMES = '3', SCALE = '1'] = process.argv;
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(require('path').resolve(ROOT)), { browser, page, errors } = await boot(srv, { level: LEVEL, width: 960, height: 540, seed: 7, settle: 500 });
  page.on('console', m => { if (/^LA (shop|promenade|build)/.test(m.text())) errors.push(m.text()); });
  const t0 = Date.now();
  await page.evaluate(async h => {
    window.__hour = h;
    const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments); return { ...r, hour: window.__hour, isNight: window.__hour < 6 || window.__hour > 20 }; };
    // (the sun follows the asked hour at once and the date is fixed: the same light in every run)
    const sky = applySkyForHour; applySkyForHour = () => sky(window.__hour, 300); window.__sky = () => applySkyForHour();
    try { state.isBusy = true; } catch (e) {}
    await ensureLaLoaded(); await new Promise(r => setTimeout(r, 300));
    if (!laUnlocked()) laSetUnlocked(true, 'test');
    laLife = () => {};
    window.__rw = renderWorld; renderWorld = () => {}; laSceneEnter(); laShowLayers(true); renderWorld = () => {};
  }, Number(HOURS.split(',')[0]));
  await page.waitForFunction(() => typeof laWorld !== 'undefined' && laWorld && laWorld.shops && laWorld.shops.starLane && !(typeof laModelGate !== 'undefined' && laModelGate.shut), null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  // (VISITS=2: LA is thrown away and built again before the pictures, as on his second trip)
  for (let i = 1; i < (Number(process.env.VISITS) || 1); i++) {
    await page.evaluate(async () => { laSceneExit(); await new Promise(r => setTimeout(r, 3000)); laSceneEnter(); laShowLayers(true); });
    await page.waitForFunction(() => typeof laWorld !== 'undefined' && laWorld && laWorld.shops && laWorld.shops.starLane && !(typeof laModelGate !== 'undefined' && laModelGate.shut), null, { timeout: 60000 });
    await page.waitForTimeout(4000);
  }
  for (const h of HOURS.split(',').map(Number)) {
    await page.evaluate(h => { window.__hour = h; window.__sky(); }, h); await page.waitForTimeout(2500);
    for (const id of SHOPS === 'all' ? ['sunsetThreads', 'brightByte', 'casaLuz', 'starLane'] : SHOPS.split(',')) for (const v of VIEWS.split(',')) {
      const r = await page.evaluate(async ([id, v, n, scale]) => {
        const s = laWorld.shops[id], o = LA_ORIGIN, P = (dx, y, dz) => { const a = laShopToLocal(s, s.door.x + dx, s.door.z + dz); return [a.x + o.x, y, a.z + o.z]; };
        const V = { front: [P(6, 6, 34), P(0, 6, 0)], near: [P(4, 4, 15), P(-1, 8, 0)], left: [P(-26, 3.2, 18), P(-20, 7, 0)], right: [P(26, 3.2, 18), P(20, 7, 0)], street: [P(-46, 3.2, 20), P(10, 6, 0)] }[v];
        exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
        await new Promise(r => setTimeout(r, 700));
        const gl = renderer.getContext(), px = new Uint8Array(4), ts = []; let d = 0, tri = 0;
        window.__sky(); for (let i = 0; i < (n ? 3 : 1); i++) window.__rw();   // (0 frames: pictures only, fewer renders)
        window.__draw = t => { d++; tri += t; }; window.__rw(); window.__draw = null;
        for (let i = 0; i < n; i++) { const t = performance.now(); window.__rw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t); }
        ts.sort((a, b) => a - b);
        if (scale > 1) { renderer.setPixelRatio(scale); if (typeof composer !== 'undefined' && composer) composer.setPixelRatio(scale); window.__rw(); }
        window.__rw();
        return { d, tri: Math.round(tri), ms: ts.length ? +ts[ts.length >> 1].toFixed(1) : 0, img: renderer.domElement.toDataURL('image/jpeg', 0.92) };
      }, [id, v, Number(FRAMES), Number(SCALE)]);
      if (OUT) fs.writeFileSync(`${OUT}/${id}-${v}-${h}.jpg`, Buffer.from(r.img.split(',')[1], 'base64'));
      console.log(`${LEVEL} ${h}:00 ${id} ${v}: ${r.d} draws, ${r.tri} triangles, ${r.ms} ms`);
    }
  }
  console.log(`errors ${errors.length} ${errors.slice(0, 3).join(' | ')} (${Math.round((Date.now() - t0) / 1000)} s)`);
  await browser.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
