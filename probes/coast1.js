const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  const out = await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 60 && !(laWorld && laWorld.beachParking); i++) await new Promise(r => setTimeout(r, 500));
    await new Promise(r => setTimeout(r, 4000));
    const W = laWorld, shots = {};
    const snap = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    const m = W.medians[2], B = W.bikePath, P = W.beachParking;
    snap('1-median', [m.x0 + 4, 16, m.z + 14], [m.x0 + 45, 0, m.z]);
    snap('2-bike-path', [B.x1 + 6, 6, B.z0 + 120], [B.mid, 0.5, B.z0 + 160]);
    snap('3-beach-parking', [P.b.x + 15, 28, P.a.z - 12], [(P.a.x + P.b.x) / 2, 0, (P.a.z + P.b.z) / 2]);
    return { shots, medians: W.medians.length, stalls: P.stalls.length };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  console.log(JSON.stringify({ medians: out.medians, stalls: out.stalls }));
};
