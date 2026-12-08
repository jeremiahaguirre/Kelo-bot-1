// Look proof (M15 weathering, M17 bay lights): the same cameras on this branch and on main (KELO_ROOT), and
// his house for comparison. Roofs off with the game's own roof setting; the UI panels covered by the canvas.
const { open } = require('./lib.js');
const fs = require('fs');
const TAG = process.argv[2] || 'branch';
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/look';
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const info = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    state.isPracticing = true; state.isCollectingMail = true;
    if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; }
    const w = typeof worldNow === 'function' ? worldNow() : {};
    return { hour: w.hour, night: w.isNight, lamps: (wsGroup.userData.lamps || []).length, house: typeof HOUSE !== 'undefined' ? [HOUSE.x, HOUSE.z] : null };
  });
  fs.appendFileSync(OUT + '/log.txt', `${TAG} ${JSON.stringify(info)}\n`);
  await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  const S = { x: 53.5, z: -7.1 };
  const cams = {
    'shop-floor1': [S.x + 3, 22, S.z + 7, S.x, 0.5, S.z - 0.5],
    'wing': [S.x + 2, 15, S.z - 5, S.x, 0.5, S.z - 14],
    'hangar': [S.x - 10, 9, S.z + 4, S.x - 19, 0.5, S.z - 8],
    'outside-front': [S.x + 9, 4, S.z + 14, S.x, 2.5, S.z + 6]
  };
  if (info.house) cams.home = [info.house[0] + 7, 6, info.house[1] + 8, info.house[0], 1.2, info.house[1]];
  for (const [name, c] of Object.entries(cams)) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
    await page.evaluate(c => { if (typeof wsUpdateLighting === 'function') wsUpdateLighting(); state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, c);
    await page.waitForTimeout(3000);
    await page.evaluate(() => { if (typeof wsUpdateLighting === 'function') wsUpdateLighting(); });
    await page.waitForTimeout(1500);
    try { await page.screenshot({ path: `${OUT}/${TAG}-${name}.png`, timeout: 180000 }); } catch (e) { fs.appendFileSync(OUT + '/log.txt', `${TAG} shotfail ${name}\n`); }
  }
  fs.appendFileSync(OUT + '/log.txt', `${TAG} page errors ${errors.length} ${JSON.stringify(errors.slice(0, 2))}\n`);
  await browser.close();
})().catch(e => { fs.appendFileSync(OUT + '/log.txt', `${TAG} FATAL ${e.stack}\n`); process.exit(1); });
