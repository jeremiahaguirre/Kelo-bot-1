const { open } = require('./lib.cjs'); const path = require('path');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8961 });
  await page.waitForTimeout(15000);
  const info = await page.evaluate(() => { decideNextAction = async () => {}; buildNorthBuilding3D(); state.roofCutaway = true;
    const g = wnBuilt.north, pd = northBuildingPD().find(p => p.key === 'A1'); wnLampAt(1, { x: pd.x, z: pd.z }); wnSetDecksFor(1);
    return { hour: worldNow().hour, g: g.position.toArray(), pd, lamp: g.userData.lamp.intensity }; });
  console.log(JSON.stringify(info));
  for (const [n, c] of [['a', [43.0, 5.2, -35.0, 35.8, 1.0, -40.8]], ['b', [40, 3.5, -36, 33, 1.0, -42]]]) {
    await page.evaluate(c => { state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); camera.lookAt(c[3], c[4], c[5]); if (typeof updateCameraButtonsUI === 'function') updateCameraButtonsUI(); }, c);
    await page.waitForTimeout(2500);
    const cam = await page.evaluate(() => [camera.position.toArray().map(v => +v.toFixed(2)), state.cameraMode]);
    await page.screenshot({ path: path.join(__dirname, `probe-${n}.png`) });
    console.log(n, JSON.stringify(cam), JSON.stringify(await page.evaluate(() => [camera.position.toArray().map(v => +v.toFixed(2)), state.cameraMode])));
  }
  console.log('page errors', errors.length, errors.slice(0, 2));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
