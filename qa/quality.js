// District views at one graphics level (GFX=fast|balanced|high), dsf 2; draw calls/tris per view; build times
const { open } = require('./lib');
const GFX = process.env.GFX || 'balanced', TAG = process.env.TAG || 'after';
(async () => {
  const G = await open({ dsf: 2, port: 8920, gfx: GFX });
  const { page, shot, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(8000);
  console.log('build', JSON.stringify(await page.evaluate(() => ({ total: laTrip.buildMs, parts: laWorld.buildTimes }))));
  const V = await page.evaluate(() => {
    const S = laSheet, l = k => laLot(k);
    return {
      hollywood: [[S(1000, 470).x, 14, S(0, 470).z], [S(1000, 230).x, 4, S(0, 230).z]],
      studio: [[l('studioNorth').cx, 40, l('studioNorth').z1 + 45], [l('studioNorth').cx, 2, l('studioNorth').cz]],
      downtown: [[S(1430, 845).x - 20, 28, S(0, 845).z], [S(1430, 0).x, 4, S(0, 640).z]],
      station: [[S(1600, 1060).x - 25, 18, S(0, 1060).z + 30], [S(1760, 0).x, 0, S(0, 1050).z]],
      pier: [[S(330, 760).x + 30, 22, S(0, 760).z + 45], [S(180, 0).x, 3, S(0, 740).z]],
      beachShops: [[S(330, 1030).x - 6, 9, S(0, 1030).z + 30], [S(425, 0).x, 3, S(0, 1000).z]],
      motors: [[l('motors').cx - 20, 30, l('motors').z0 - 32], [l('motors').cx, 0, l('motors').cz]],
      park: [[l('park').cx, 35, l('park').z0 - 30], [l('park').cx, 0, l('park').cz + 10]]
    };
  });
  for (const [name, [p, t]] of Object.entries(V)) {
    await page.evaluate(([p, t]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); }, [p, t]);
    await page.waitForTimeout(3500);
    const info = await page.evaluate(() => new Promise(res => { const f0 = renderer.info.render.frame; renderer.info.autoReset = false; renderer.info.reset(); requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { const n = Math.max(1, renderer.info.render.frame - f0); const r = { callsPerFrame: Math.round(renderer.info.render.calls / n), trisPerFrame: Math.round(renderer.info.render.triangles / n), renders: n, mem: { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures } }; renderer.info.autoReset = true; res(r); }))); }));
    await shot(`q-${TAG}-${GFX}-${name}`);
    console.log('view', name, JSON.stringify(info));
  }
  console.log('errors', errors.length, errors.slice(0, 4));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
