const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    await new Promise(r => setTimeout(r, 4000));
    const shots = {};
    for (const id of ['pacificSurf', 'beachGear']) {
      const s = laWorld.shops[id], g = s.g || s.frame; g.updateMatrixWorld(true);
      const c = new THREE.Vector3(0, 4.5, 20).applyMatrix4(g.matrixWorld), l = new THREE.Vector3(0, 3.6, 0).applyMatrix4(g.matrixWorld);
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 55; cam.updateProjectionMatrix(); cam.position.copy(c); cam.lookAt(l); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); shots[id] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false);
    }
    return shots;
  });
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(process.env.OUT, 'front-' + k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log('ok', Object.keys(out));
};
