const fs = require('fs'), path = require('path');
module.exports = async (page) => {
  await page.setViewportSize({ width: 800, height: 500 });
  await page.evaluate(async () => {
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    window._S = { shots: {} };
    // (for the picture only: him stood on the sand near the south end of the beach walk, facing south; the chase camera follows)
    LA_ACTIVITIES.push({ key: 'test:south', weight: () => 0, run: async W => {
      const z = 285, x = laBeachEdge(z) + 60;
      laLifeNow.stop = true;
      indoorTrip.pos.x = LA_ORIGIN.x + x; indoorTrip.pos.y = laGroundLocal(x, z); indoorTrip.pos.z = LA_ORIGIN.z + z; indoorTrip.rotY = 0;
      window._S.ready = true;
      await laWait(600000);
    } });
    window._laWantActivity = 'test:south'; laTripTeleport();
  });
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(2000); if (await page.evaluate(() => window._S.ready)) break; }
  await page.waitForTimeout(8000);
  const out = await page.evaluate(async () => {
    const S = window._S;
    // frame time with the game's own camera, 4 s of frames
    const ft = await new Promise(res => { const ts = []; const f = t => { ts.push(t); if (ts.length < 240) requestAnimationFrame(f); else res(ts); }; requestAnimationFrame(f); });
    const d = ft.slice(1).map((t, i) => t - ft[i]).sort((a, b) => a - b);
    S.shots['c1-chase-camera'] = (renderer.render(scene, camera), renderer.domElement.toDataURL('image/png'));
    const snap = (name, c, l) => { const sz = renderer.getSize(new THREE.Vector2()); renderer.setSize(1280, 800, false); const cam = camera.clone(); cam.aspect = 1.6; cam.fov = 50; cam.updateProjectionMatrix(); cam.position.set(LA_ORIGIN.x + c[0], c[1], LA_ORIGIN.z + c[2]); cam.lookAt(LA_ORIGIN.x + l[0], l[1], LA_ORIGIN.z + l[2]); cam.updateMatrixWorld(true); renderer.render(scene, cam); S.shots[name] = renderer.domElement.toDataURL('image/png'); renderer.setSize(sz.x, sz.y, false); };
    const E = laWorld.pierEnd, fp = laPierPt({ x: E.deck.x0 + 2, z: E.deck.z1 - 1 });
    snap('c2-from-pier-end', [fp.x, 4.5, fp.z], [laBeachEdge(330) + 20, 0, 330]);
    const e = laBeachEdge(270); snap('c3-low-south-along-beach', [e + 25, 1.8, 240], [e + 5, 0.5, 400]);
    const G = laWorld.southGroin, north = G ? Math.min(...G.rocks.map(r => r.z - r.r * 1.1)) : null, sandEnd = laSheet(LA_PLAN.sandEnd, 0).x;
    const past = G ? laWorld.nav.nodes.filter(n => n.x < sandEnd && n.z > north - 0.5).length : null;
    return { shots: S.shots, frameMs: { median: +d[d.length >> 1].toFixed(2), p95: +d[Math.floor(d.length * 0.95)].toFixed(2) }, tris: renderer.info.render.triangles, groin: G ? { north: +north.toFixed(2), navPast: past, navNodes: laWorld.nav.nodes.length } : 'none' };
  });
  for (const [k, v] of Object.entries(out.shots)) fs.writeFileSync(path.join(process.env.OUT, k + '.png'), Buffer.from(v.split(',')[1], 'base64'));
  delete out.shots; console.log(JSON.stringify(out));
};
