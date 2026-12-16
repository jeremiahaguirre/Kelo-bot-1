// Lit shots at deviceScaleFactor 2, UI hidden, camera held (tripCam.userAt, as a user's own camera move does).
const { open } = require('./lib.cjs'); const path = require('path'); const fs = require('fs');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8972, w: 960, h: 540, dsf: 2 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => {
    decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {};
    const cv = (typeof renderer !== 'undefined' && renderer.domElement) || [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; const keep = new Set(); for (let e = cv; e; e = e.parentElement) keep.add(e);
    document.querySelectorAll('body *').forEach(e => { if (!keep.has(e) && !e.contains(cv)) e.style.visibility = 'hidden'; });
    if (!wsGroup) buildWorkshop3D();
  });
  const shot = async (name, c) => {
    await page.evaluate(c => { state.roofCutaway = true; state.cameraMode = 'none'; if (typeof tripCam !== 'undefined') tripCam.userAt = Date.now(); camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); camera.lookAt(c[3], c[4], c[5]); }, c);
    await page.waitForTimeout(5000);
    const cp = await page.evaluate(() => camera.position.toArray().map(v => +v.toFixed(2)));
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    console.log(name, JSON.stringify(cp), JSON.stringify(c.slice(0, 3)));
  };
  const S = { x: 53.5, z: -7.1 };
  await shot('south-doors-inside', [S.x, 4.2, S.z - 2.5, S.x, 2.2, S.z + 7.5]);
  await shot('door4-inside', [S.x + 3.0, 3.6, S.z - 2.0, S.x + 4.5, 2.2, S.z - 7.5]);
  await shot('hangar-rear-door', [33.1 + 8.8, 4.0, -16.5 - 2.0, 33.1 + 8.8, 2.5, -16.5 - 8.5]);
  console.log('hour', await page.evaluate(() => worldNow().hour), 'page errors', errors.length);
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
