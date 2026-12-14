const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  const out = await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    await new Promise(r => setTimeout(r, 3000));
    const shots = {}, T = LA_PIER_TURN;
    const snap = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    const g = laWorld.group.getObjectByName('la-ground'), b = new THREE.Box3().setFromObject(g);
    snap('l1-normal', [T.px + 60, 150, T.pz + 220], [T.px - 120, 0, T.pz - 10]);
    g.visible = false; const sk = laWorld.group.getObjectByName('la-ground-skirt'); if (sk) sk.visible = false;
    snap('l2-no-ground', [T.px + 60, 150, T.pz + 220], [T.px - 120, 0, T.pz - 10]);
    g.visible = true; if (sk) sk.visible = true;
    return { shots, groundX0: +(b.min.x - LA_ORIGIN.x).toFixed(1) };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots; console.log(JSON.stringify(out));
};
