const { open } = require('./lib.js');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/probe';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(20000);
  const a = await page.evaluate(() => {
    const ws = (typeof weldStudio !== 'undefined' && weldStudio) || null;
    let g = null; scene.traverse(o => { if (!g && o.position && Math.abs(o.position.x - WELD_STUDIO.x) < 0.01 && Math.abs(o.position.z - WELD_STUDIO.z) < 0.01 && o.isGroup) g = o; });
    return {
      walletEarn: typeof walletEarn, walletState: typeof walletState, walletWatch: typeof walletWatch, vorderBook: typeof vorderBook, laLoaded: typeof LA_ORIGIN !== 'undefined',
      weld: WELD_STUDIO, studioY: g && g.position.y, gy: ws && ws.gy,
      ground: getAnalyticalGroundHeight(WELD_STUDIO.x, WELD_STUDIO.z), groundNear: [[-1.5, 0], [1.5, 0], [0, -1], [0, 1]].map(([dx, dz]) => +getAnalyticalGroundHeight(WELD_STUDIO.x + dx, WELD_STUDIO.z + dz).toFixed(3)),
      inSite: typeof inWorkshopSite === 'function' ? inWorkshopSite(WELD_STUDIO.x, WELD_STUDIO.z) : null,
      site: WORKSHOP_SITE, wing: typeof WS_WING !== 'undefined' ? WS_WING : null
    };
  });
  console.log(JSON.stringify(a));
  // Look at the Workshop through the player's own "visit" camera button
  await page.evaluate(() => { const b = document.querySelector('[data-cam="visit"]'); if (b) b.click(); });
  await page.waitForTimeout(15000);
  await page.screenshot({ path: OUT + '/visit-1.png', timeout: 120000 });
  await page.waitForTimeout(12000);
  await page.screenshot({ path: OUT + '/visit-2.png', timeout: 120000 });
  const info = await page.evaluate(() => ({ cam: camera.position.toArray().map(v => +v.toFixed(1)), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, hour: typeof realWorldNow === 'function' ? realWorldNow().hour : null }));
  console.log(JSON.stringify(info), 'errors', JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})();
