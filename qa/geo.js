const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8923, gfx: 'fast' }); const { page } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(5000);
  const snap = () => page.evaluate(() => { let la = 0; const gs = new Set(); laWorld.group.traverse(o => { if (o.geometry) gs.add(o.geometry); }); let all = new Set(); scene.traverse(o => { if (o.geometry) all.add(o.geometry); }); return { geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures, laGeo: gs.size, sceneGeo: all.size, kids: scene.children.length }; });
  for (let i = 0; i < 6; i++) { console.log('still', i * 5 + 's', JSON.stringify(await snap())); await page.waitForTimeout(5000); }
  // now move the camera across LA as quality.js does
  for (const [x, z] of [[0, -100], [-150, 40], [100, 90], [0, 0]]) {
    await page.evaluate(([x, z]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + x, 30, LA_ORIGIN.z + z + 40); controls.target.set(LA_ORIGIN.x + x, 0, LA_ORIGIN.z + z); controls.update(); }, [x, z]);
    await page.waitForTimeout(4000);
    console.log('view', x, z, JSON.stringify(await snap()));
  }
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
