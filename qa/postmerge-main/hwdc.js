// Hollywood Blvd draw calls per frame at one graphics level (GFX), two views of the row; the level the game reports
const { open } = require('../lib');
const GFX = process.env.GFX || 'balanced', TAG = process.env.TAG || 'x';
(async () => {
  const G = await open({ port: +(process.env.PORT || 8957), gfx: GFX, dsf: 1 }); const { page, errors, shot } = G;
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(9000);
  const lvl = await page.evaluate(() => ({ graphicsLevel, shadows: renderer.shadowMap.enabled, pixelRatio: renderer.getPixelRatio() }));
  const views = await page.evaluate(() => { const S = laSheet, z0 = S(0, 395).z, a = laLot('sunsetThreads'), b = laLot('starLane'); return { row: [[(a.x0 + b.x1) / 2, 40, z0 + 40], [(a.x0 + b.x1) / 2, 6, laLot('casaLuz').z1 - 10]], street: [[a.x0 - 10, 3, z0 - 6], [b.x1, 6, laLot('casaLuz').z1 + 2]] }; });
  const out = { level: lvl };
  for (const [name, [p, t]] of Object.entries(views)) {
    await page.evaluate(([p, t]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); }, [p, t]);
    await page.waitForTimeout(3500);
    out[name] = await page.evaluate(() => new Promise(res => { const f0 = renderer.info.render.frame; renderer.info.autoReset = false; renderer.info.reset(); let n = 0; const go = () => { if (++n < 4) return requestAnimationFrame(go); const fr = Math.max(1, renderer.info.render.frame - f0); const r = { callsPerFrame: Math.round(renderer.info.render.calls / 3), renderCallsPerFrame: +(fr / 3).toFixed(1), trisPerFrame: Math.round(renderer.info.render.triangles / 3) }; renderer.info.autoReset = true; res(r); }; requestAnimationFrame(go); }));
    await shot(`hwdc-${TAG}-${GFX}-${name}`);
  }
  // the Hollywood row's own meshes (four shop groups + the promenade)
  out.rowMeshes = await page.evaluate(() => { let n = 0; laWorld.group.children.forEach(c => { if (/la-shop-(sunsetThreads|brightByte|casaLuz|starLane)|la-promenade/.test(c.name)) c.traverseVisible(o => { if (o.isMesh) n++; }); }); return n; });
  console.log(TAG, GFX, JSON.stringify(out));
  console.log('errors', errors.length, errors.slice(0, 4));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
