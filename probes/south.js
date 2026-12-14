const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  const out = await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    await new Promise(r => setTimeout(r, 4000));
    const shots = {};
    const snap = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    const e = laBeachEdge(280);
    snap('s1-beach-looking-south', [e + 40, 5, 250], [e + 10, 0, 380]);
    snap('s2-high-south', [e + 60, 70, 180], [e - 10, 0, 360]);
    snap('s3-promenade-end', [-278, 4, 270], [-300, 0, 360]);
    // frame time looking south along the beach (the real camera, 120 frames)
    camera.position.set(LA_ORIGIN.x + e + 40, 5, LA_ORIGIN.z + 250); camera.lookAt(LA_ORIGIN.x + e + 10, 0, LA_ORIGIN.z + 380);
    const t0 = performance.now(); for (let i = 0; i < 60; i++) renderer.render(scene, camera); const ms = (performance.now() - t0) / 60;
    return { shots, ms: +ms.toFixed(2), tris: renderer.info.render.triangles, calls: renderer.info.render.calls };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots; console.log(JSON.stringify(out));
};
