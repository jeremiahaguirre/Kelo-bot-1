// Map 2026 boot check: page errors, ground mesh sizes, renderer stats and overview shots. OUT=dir GFX=high
const { boot } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
  const { W, shot, wait, done, errors } = await boot({ gfx: process.env.GFX || 'high', seed: 7, dsf: 1 });
  await W(() => { state.calendar = { epoch: Date.now(), startDayOfYear: 180, startHour: 11 }; applyTimeOfDay(); });
  const hide = () => W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
  const info = await W(() => {
    const m = n => { const o = scene.getObjectByName(n); return o ? o.geometry.attributes.position.count : null; };
    const g = (x, z) => +getAnalyticalGroundHeight(x, z).toFixed(2);
    return { outerVerts: m('outerLands'), farVerts: m('farLands'), north: m('northPatch'),
      h: { town: g(0, -8), house: g(-9.5, -15.2), ws: g(53.5, -7.1), hangar: g(34, -128), plants: g(200, -60), quarryYard: g(-200, -190), balloon: g(-100, -62), farmE: g(450, -180), runwayMid: g(10, -800), west: g(-330, -100), north: g(-200, -500), approachGap: g(10, -1600) } };
  });
  console.log('INFO', JSON.stringify(info));
  const views = [['town-north', [0, 60, 70], [0, 0, -160]], ['valley-high', [60, 420, 260], [40, 0, -260]], ['west-quarry', [-60, 70, 0], [-220, 0, -230]], ['east-plants', [80, 80, 40], [200, 0, -70]], ['runway-gap', [10, 90, -120], [10, 0, -900]], ['plants-site', [150, 55, 25], [215, 4, -62]], ['plants-batch', [158, 14, -36], [172, 9, -62]], ['plants-asphalt', [262, 16, -34], [236, 10, -70]]];
  for (const [n, p, t] of views) {
    await W(([p, t]) => { state.cameraMode = 'none'; controls.maxDistance = Infinity; controls.minDistance = 0; if ('maxPolarAngle' in controls) controls.maxPolarAngle = Math.PI; camera.far = Math.max(camera.far, 4000); camera.updateProjectionMatrix(); camera.position.set(...p); controls.target.set(...t); controls.update(); }, [p, t]);
    await hide(); await wait(n.startsWith('plants') ? 9000 : 2500);
    await shot(path.join(out, `map-${n}.png`));
    console.log('shot', n, JSON.stringify(await W(() => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles }))));
  }
  console.log('page errors:', errors.length ? errors.slice(0, 5).join(' | ') : 'none');
  await done();
})();
