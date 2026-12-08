// District looks views (HUD hidden), GFX level, dsf 2: VIEWS=name,name TAG=before|after
const { open } = require('./lib');
const GFX = process.env.GFX || 'high', TAG = process.env.TAG || 'before', ONLY = (process.env.VIEWS || '').split(',').filter(Boolean);
(async () => {
  const G = await open({ dsf: 2, port: 8936, gfx: GFX }); const { page, shot, errors } = G;
  // (LA's scripts load on demand on newer branches)
  await page.evaluate(() => (typeof ensureLaLoaded === 'function' ? ensureLaLoaded() : null));
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(9000);
  await page.addStyleTag({ content: 'body * { visibility: hidden !important; }' });
  await page.evaluate(() => renderer.domElement.style.setProperty('visibility', 'visible', 'important'));
  const V = await page.evaluate(() => {
    const S = laSheet, z0 = S(0, 395).z;
    return {
      'hollywood-west': [[laLot('sunsetThreads').x1 + 3, 6, laLot('sunsetThreads').z1 + 34], [laLot('sunsetThreads').x1 + 3, 6, laLot('sunsetThreads').z1]],
      'hollywood-east': [[laLot('casaLuz').x1 + 3, 6, laLot('casaLuz').z1 + 34], [laLot('casaLuz').x1 + 3, 6, laLot('casaLuz').z1]],
      'hollywood-row': [[0, 40, z0 + 40], [0, 6, laLot('casaLuz').z1 - 10]],
      'studio-backlot-north': [[-11.5, 3.2, -18], [-11.5, 4.5, -42]],
      'studio-backlot-south': [[-11.5, 3.2, -34], [-11.5, 4.5, -9.7]],
      'studio-overview': [[laLot('studioNorth').cx, 40, laLot('studioNorth').z1 + 45], [laLot('studioNorth').cx, 2, laLot('studioNorth').cz]]
    };
  });
  for (const [name, [p, t]] of Object.entries(V)) {
    if (ONLY.length && !ONLY.includes(name)) continue;
    await page.evaluate(([p, t]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + p[0], p[1], LA_ORIGIN.z + p[2]); controls.target.set(LA_ORIGIN.x + t[0], t[1], LA_ORIGIN.z + t[2]); controls.update(); }, [p, t]);
    await page.waitForTimeout(3500);
    await shot(`looks-${TAG}-${GFX}-${name}`);
  }
  console.log('errors', errors.length, errors.slice(0, 4));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
