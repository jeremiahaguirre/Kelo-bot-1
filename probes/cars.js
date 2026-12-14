const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    await new Promise(r => setTimeout(r, 1500));
    const shots = {}, meas = {};
    const g = new THREE.Group(); g.position.set(LA_ORIGIN.x + 30, 0.2, LA_ORIGIN.z + 330); scene.add(g);
    const sed = laCarModel(0xb91c1c), pk = laCarModel(0x1d4ed8, { pickup: true }), kb = laKuberCar();
    sed.position.set(0, 0, 0); pk.position.set(0, 0, 8); kb.position.set(0, 0, -9);
    { const dr = kb.userData.kuber.door; dr.position.z += 0.13; dr.position.x -= LA_KUBER.door.x1 - LA_KUBER.door.x0 + 0.1; }
    [sed, pk, kb].forEach(c => g.add(c));
    laOnLayers(g);
    const light = new THREE.DirectionalLight(0xffffff, 2.5); light.position.set(LA_ORIGIN.x + 60, 80, LA_ORIGIN.z + 380); light.target.position.copy(g.position); light.layers.enableAll(); scene.add(light, light.target);
    const amb = new THREE.AmbientLight(0xffffff, 0.8); amb.layers.enableAll(); scene.add(amb);
    g.updateMatrixWorld(true);
    for (const [n, c] of [['sedan', sed], ['pickup', pk], ['kuber', kb]]) {
      const b = new THREE.Box3().setFromObject(c), sz = b.getSize(new THREE.Vector3());
      // the lowest point of the body (not the wheels): body meshes only
      let bodyMin = 1e9; c.traverse(o => { if (o.isMesh && !(o.parent && o.parent.parent && o.parent.parent.userData.laKeep && o.parent.parent.position.y > 0.3)) { const bb = new THREE.Box3().setFromObject(o); if (o.geometry.type !== 'CylinderGeometry') bodyMin = Math.min(bodyMin, bb.min.y); } });
      meas[n] = { len_m: +(sz.x / 1.6).toFixed(3), width_m: +(sz.z / 1.6).toFixed(3), height_m: +(sz.y / 1.6).toFixed(3), clearance_m: +((bodyMin - g.position.y) / 1.6).toFixed(3) };
    }
    const snap = (name, cx, cy, cz, lx, ly, lz) => {
      const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false);
      const cam = camera.clone(); cam.aspect = 1.6; cam.updateProjectionMatrix();
      cam.position.set(g.position.x + cx, g.position.y + cy, g.position.z + cz); cam.lookAt(g.position.x + lx, g.position.y + ly, g.position.z + lz); cam.updateMatrixWorld(true);
      renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false);
    };
    snap('cars-side', 2, 2.5, 30, 0, 1.2, 0);
    snap('cars-front3q', 16, 5, 22, 0, 1, 0);
    snap('kuber-door', -4, 4, 2, 0, 1.8, -9);
    scene.remove(g, light, light.target, amb);
    return { meas, shots };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log(JSON.stringify(out.meas));
};
