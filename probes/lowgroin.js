module.exports = async (page) => {
  const out = await page.evaluate(async () => {
    setGraphicsLevel('fast');
    { const cal = ensureCalendar(), h = worldNow().hour; cal.epoch -= (((13 - h) % 24 + 24) % 24) / 24 * WORLD_DAY_MS; }
    await ensureLaLoaded(); laSetUnlocked(true, 'test'); await laSceneEnter();
    for (let i = 0; i < 80 && !(laWorld && laWorld.nav && laWorld.pierEnd); i++) await new Promise(r => setTimeout(r, 500));
    await new Promise(r => setTimeout(r, 3000));
    const e = laBeachEdge(280), g = laWorld.group.getObjectByName('la-south-groin');
    camera.position.set(LA_ORIGIN.x + e + 40, 5, LA_ORIGIN.z + 250); camera.lookAt(LA_ORIGIN.x + e + 10, 0, LA_ORIGIN.z + 380);
    renderer.info.autoReset = false; renderer.info.reset(); renderer.render(scene, camera);
    const one = { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    renderer.info.autoReset = true;
    const t0 = performance.now(); for (let i = 0; i < 60; i++) renderer.render(scene, camera); const ms = (performance.now() - t0) / 60;
    return { level: graphicsLevel, shadowsOn: renderer.shadowMap.enabled, groinCasts: g ? g.castShadow : null, rocks: g ? g.count : 0, ...one, ms: +ms.toFixed(2) };
  });
  console.log(JSON.stringify(out));
};
