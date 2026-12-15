// Floor-4 layout look: the building from the south-east and the dock; floor 4 and floor 1 from above
// with the roof and decks cut away. Page errors counted.
const { open } = require('../lib.js');
const OUT = process.argv[2];
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  const { browser, page, errors } = await open({ w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const info = await page.evaluate(() => { const g = buildNorthBuilding3D() || wnBuilt.north; northMachinesOn().forEach(d => northMachineModel(d.key));
    const b = new THREE.Box3().setFromObject(g); return { top: +b.max.y.toFixed(2), models: Object.keys(wnModels).length }; });
  console.log('info', JSON.stringify(info));
  await page.addStyleTag({ content: FULL });
  const shot = async (name, cam, prep) => {
    await page.evaluate(([c, p]) => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none';
      if (p) { state.roofCutaway = true; wnRoofs.forEach(r => r.visible = false); wnSetDecksFor(p); } else { state.roofCutaway = false; wnRoofs.forEach(r => r.visible = true); wnSetDecksFor(0); }
      camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); window.dispatchEvent(new Event('resize')); }, [cam, prep]);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }).catch(() => console.log('shotfail', name));
  };
  await shot('ne-outside', [72, 22, -20, 37, 10, -50], 0);
  await shot('floor4-above', [42, 60, -40, 37, 20, -54], 4);
  await shot('floor1-above', [42, 45, -40, 37, 0, -54], 1);
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
