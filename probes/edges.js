const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 560, height: 350 });
  const out = await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    await new Promise(r => setTimeout(r, 3000));
    const shots = {}, T = LA_PIER_TURN, info = {};
    const snap = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); shots[name] = renderer.domElement.toDataURL('image/png'); info[name] = [renderer.info.render.triangles, renderer.info.render.calls]; renderer.setSize(sz.x, sz.y, false); };
    const e = laBeachEdge(280), n0 = laSheet(270, 0);
    snap('e1-waterline-high', [e + 60, 70, 180], [e - 10, 0, 360]);
    snap('e2-waterline-low', [laBeachEdge(150) + 12, 2.2, 150], [laBeachEdge(230), -0.5, 230]);
    snap('e3-overview-sea', [T.px + 60, 150, T.pz + 220], [T.px - 120, 0, T.pz - 10]);
    snap('e4-north-edge-high', [n0.x + 80, 90, -200], [n0.x - 40, 0, -400]);
    snap('e5-north-from-promenade', [-278, 3, -140], [-300, 8, -400]);
    snap('e6-north-from-vista', [-200, 2.5, -170], [-260, 10, -500]);
    let tris = 0; laWorld.group.traverse(o => { if (o.isMesh && o.name && o.name.indexOf('la-ground') === 0) tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
    return { shots, info, groundTris: tris, groundMeshes: (() => { const a = []; laWorld.group.traverse(o => { if (o.isMesh && o.name && o.name.indexOf('la-ground') === 0) a.push(o.name); }); return a; })() };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots; console.log(JSON.stringify(out));
};
