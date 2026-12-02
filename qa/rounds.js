// 5 round trips (build LA, look round, dispose, home): renderer.info memory, programs, JS heap vs the home baseline
const { open } = require('./lib');
(async () => {
  const G = await open({ port: 8925, gfx: process.env.GFX || 'fast' }); const { page, errors } = G;
  await page.evaluate(() => { laSetUnlocked(true, 'test'); laLife = async () => {}; });
  const snap = async label => {
    await page.waitForTimeout(2500);
    const r = await page.evaluate(() => { if (window.gc) window.gc(); const m = renderer.info.memory; let n = 0; scene.traverse(() => n++);
      return { geo: m.geometries, tex: m.textures, progs: (renderer.info.programs || []).length, sceneObjs: n, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null, phase: laTripPhase(), laWorld: Boolean(laWorld) }; });
    console.log(label, JSON.stringify(r)); return r;
  };
  // home baseline: look round home first so its own parts are uploaded
  await page.waitForTimeout(8000);
  const base = await snap('home-baseline');
  const views = [[0, -100], [-150, 40], [100, 90], [-30, 60]];
  for (let k = 1; k <= 5; k++) {
    await page.evaluate(() => laTripTeleport());
    for (const [x, z] of views) { await page.evaluate(([x, z]) => { state.cameraMode = 'none'; camera.position.set(LA_ORIGIN.x + x, 30, LA_ORIGIN.z + z + 40); controls.target.set(LA_ORIGIN.x + x, 0, LA_ORIGIN.z + z); controls.update(); }, [x, z]); await page.waitForTimeout(2000); }
    await snap(`trip${k}-in-LA`);
    await page.evaluate(() => { laTripAbortHome(true); state.cameraMode = 'follow'; });
    await page.waitForTimeout(4000);
    const h = await snap(`trip${k}-home`);
    console.log(`  delta vs baseline: geo ${h.geo - base.geo}, tex ${h.tex - base.tex}, progs ${h.progs - base.progs}, sceneObjs ${h.sceneObjs - base.sceneObjs}, heapMB ${h.heapMB - base.heapMB}`);
  }
  console.log('errors', errors.length, errors.slice(0, 5));
  await G.close();
})().catch(e => { console.error(e); process.exit(1); });
