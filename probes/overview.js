const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    await new Promise(r => setTimeout(r, 2500));
    const shots = {};
    const light = new THREE.DirectionalLight(0xffffff, 2.2); light.position.set(LA_ORIGIN.x + 100, 300, LA_ORIGIN.z + 100); light.layers.enableAll(); scene.add(light);
    const amb = new THREE.AmbientLight(0xffffff, 1.0); amb.layers.enableAll(); scene.add(amb);
    const snap = (name, cx, cy, cz, lx, lz, fov = 50) => {
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = new THREE.PerspectiveCamera(fov, 1.6, 1, 3000); cam.layers.mask = camera.layers.mask;
      cam.position.set(LA_ORIGIN.x + cx, cy, LA_ORIGIN.z + cz); cam.up.set(0, 0, -1); cam.lookAt(LA_ORIGIN.x + lx, 0, LA_ORIGIN.z + lz); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false);
    };
    const st = laSheet(1795, 1030), pier = laSheet(150, 760);
    snap('top-station', st.x, 330, st.z + 1, st.x, st.z);
    snap('top-pier', pier.x, 330, pier.z + 1, pier.x, pier.z);
    const fan = laSheet(1840, 1290), nl = laSheet(1704, 940), sb = laSheet(1703, 1141);
    const snap2 = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = new THREE.PerspectiveCamera(50, 1.6, 0.5, 3000); cam.layers.mask = camera.layers.mask; cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    snap2('station-fan', [fan.x - 50, 45, fan.z + 70], [fan.x, -1, fan.z - 10]);
    snap2('staging-north', [nl.x - 40, 22, nl.z - 30], [nl.x, 0, nl.z]);
    snap2('bus-bay', [sb.x - 30, 9, sb.z - 22], [sb.x, 1.5, sb.z]);
    scene.remove(light, amb);
    return shots;
  });
  for (const [k, v] of Object.entries(out)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log('ok', Object.keys(out));
};
