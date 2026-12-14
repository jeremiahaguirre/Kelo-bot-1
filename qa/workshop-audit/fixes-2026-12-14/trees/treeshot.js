const { open } = require('./lib.js');
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => { const { browser, page, errors } = await open({ dsf: 1, w: 1280, h: 720 }); await page.waitForTimeout(20000);
  await page.evaluate(() => { state.isBusy = true; });
  await page.addStyleTag({ content: FULL }); await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  for (const [name, c] of [['wide', [40, 34, 46, 40, 0, -4]], ['hangar', [34, 18, 26, 36, 1, -4]]]) {
    await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, c);
    await page.waitForTimeout(3500);
    await page.screenshot({ path: `${process.argv[2]}-${name}.png`, timeout: 120000 });
  }
  console.log('done errors', errors.length); await browser.close(); })();
