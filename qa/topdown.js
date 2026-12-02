// Orthographic top-down render of LA covering exactly the area of C-102 (2000 x 1493 px) via laSheet, north up
const { open } = require('./lib');
const fs = require('fs');
(async () => {
  const G = await open({ port: 8937, gfx: 'high', vw: 1000, vh: 746 }); const { page, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  await page.evaluate(() => laTripTeleport());
  await page.waitForTimeout(10000);
  const data = await page.evaluate(() => {
    const a = laSheet(0, 0), b = laSheet(2000, 1493);
    const cam = new THREE.OrthographicCamera(a.x, b.x, -a.z, -b.z, 1, 2000);
    cam.layers.set(5); cam.layers.enable(0);
    cam.position.set(LA_ORIGIN.x, 900, LA_ORIGIN.z); cam.up.set(0, 0, -1); cam.lookAt(LA_ORIGIN.x, 0, LA_ORIGIN.z);
    // (the top-down camera's frame is in world units: left/right = x, top/bottom = -z)
    cam.left = a.x; cam.right = b.x; cam.top = -a.z; cam.bottom = -b.z; cam.updateProjectionMatrix();
    const W = 2000, H = 1493, old = new THREE.Vector2(); renderer.getSize(old); const pr = renderer.getPixelRatio();
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    renderer.render(scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    renderer.setSize(old.x, old.y, false); renderer.setPixelRatio(pr);
    return { url, a, b, unitsPerPx: 0.21 };
  });
  fs.writeFileSync(__dirname + '/shots/topdown-la.png', Buffer.from(data.url.split(',')[1], 'base64'));
  console.log('area', JSON.stringify(data.a), JSON.stringify(data.b), 'errors', errors.length);
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
