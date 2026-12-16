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
    const recs = wsSkidRecs(); const key = Object.keys(WORKSHOP_SUPPLIES).find(k => WORKSHOP_SUPPLIES[k].skid);
    recs.push({ name: 'A large bronze propeller casting', key, where: 'bay', at: Date.now() }); wsSkidDraw();
  });
  const shot = async (name, c) => {
    await page.evaluate(c => { state.roofCutaway = true; state.cameraMode = 'none'; if (typeof tripCam !== 'undefined') tripCam.userAt = Date.now(); camera.position.set(c[0], c[1], c[2]); controls.target.set(c[3], c[4], c[5]); camera.lookAt(c[3], c[4], c[5]); }, c);
    await page.waitForTimeout(5000);
    const cp = await page.evaluate(() => camera.position.toArray().map(v => +v.toFixed(2)));
    await page.screenshot({ path: path.join(OUT, name + '.png') });
    console.log(name, JSON.stringify(cp), JSON.stringify(c.slice(0, 3)));
  };
  const S = { x: 53.5, z: -7.1 };
  await shot('weld-studio', [S.x - 2.8 + 1.5, 3.2, S.z - 13.2, S.x - 2.8, 0.9, S.z - 17.8]);
  await shot('work-bench', [S.x + 2.8 - 1.2, 3.0, S.z - 13.4, S.x + 2.8, 1.0, S.z - 17.6]);
  await shot('skid-bay', [24.5, 4.2, 6.5, 18.2, 0.3, 0.6]);
  console.log('hour', await page.evaluate(() => worldNow().hour), 'page errors', errors.length);
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
