// The north building's Blender model in the game: loaded and applied (walls, decks, lift, stair), its colliders
// from the model's bounds in place of the drawn ones; screenshots outside, floor 1 and floor 4 from above, the lift
// and stair corner. Page errors counted.  KELO_ROOT=<checkout> node glblook.js <outdir>
const { open } = require('../lib.js');
const OUT = process.argv[2];
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  const { browser, page, errors, consoleErr } = await open({ w: 960, h: 600 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { buildNorthBuilding3D(); });
  await page.waitForFunction(() => wnBuilt.north && wnBuilt.north.userData.glb, null, { timeout: 120000 }).catch(() => {});
  const info = await page.evaluate(() => {
    const g = wnBuilt.north, U = g.userData, obs = worldObstacles.filter(o => o.northShell);
    const cab = U.liftCab, car = new THREE.Box3().setFromObject(cab);
    return { glb: !!U.glb, glbMeshes: U.glb ? U.glb.children.length : 0, structHidden: U.struct.visible === false,
      shellObstacles: obs.length, fromModel: obs.filter(o => o.piece).length, carParts: cab.children.map(c => c.name),
      carSize: [+(car.max.x - car.min.x).toFixed(2), +(car.max.y - car.min.y).toFixed(2), +(car.max.z - car.min.z).toFixed(2)] };
  });
  console.log('info', JSON.stringify(info));
  await page.addStyleTag({ content: FULL });
  const shot = async (name, cam, prep) => {
    await page.evaluate(([c, p]) => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none';
      if (p) { state.roofCutaway = true; wnRoofs.forEach(r => r.visible = false); wnSetDecksFor(p); } else { state.roofCutaway = false; wnRoofs.forEach(r => r.visible = true); wnSetDecksFor(0); }
      camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); window.dispatchEvent(new Event('resize')); }, [cam, prep]);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }).catch(() => console.log('shotfail', name));
  };
  await shot('glb-outside-se', [72, 22, -20, 37, 10, -50], 0);
  await shot('glb-floor1-above', [42, 45, -40, 37, 0, -54], 1);
  // the lift and the stair from inside, looking north-west, floor 2's deck and up cut away
  await shot('glb-lift-stair', [36, 9, -52, 26, 4, -66], 1);
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3)), 'console', consoleErr.filter(e => !/fonts|Failed to load resource/.test(e)).length);
  await browser.close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
