// Map 2026 renders. MODE=rail: the rail corridor with the LA expansion off, then on (same views).
// MODE=save SAVE=file TAG=early|late: an old save on the new map (runway and farm views). OUT=dir
const { boot } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
  const seedSave = process.env.SAVE ? JSON.parse(fs.readFileSync(process.env.SAVE, 'utf8')) : null;
  const { page, W, shot, wait, done } = await boot({ gfx: 'high', seed: 7, dsf: 1, w: 1280, h: 760, init: seedSave });
  await W(() => { state.calendar = { epoch: Date.now(), startDayOfYear: 180, startHour: 11 }; applyTimeOfDay(); });
  const hide = () => W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
  const view = async (name, p, t, ms = 4000) => {
    await W(([p, t]) => { state.cameraMode = 'none'; controls.maxDistance = Infinity; controls.minDistance = 0; camera.far = Math.max(camera.far, 4000); camera.updateProjectionMatrix(); camera.position.set(...p); controls.target.set(...t); controls.update(); }, [p, t]);
    await hide(); await wait(ms);
    await shot(path.join(out, `${name}.png`));
  };
  if (process.env.MODE === 'rail') {
    const views = [['station', [150, 30, -95], [116, 2, -130]], ['crossing', [140, 18, 12], [116, 1, -14]], ['portal', [150, 40, -1380], [176, 8, -1462]], ['corridor-high', [260, 260, 60], [116, 0, -300]]];
    for (const [n, p, t] of views) await view(`rail-off-${n}`, p, t);
    console.log('RAIL', JSON.stringify(await W(() => ({ shown: typeof railShown !== 'undefined' && railShown, ground: +getAnalyticalGroundHeight(176, -1430).toFixed(2) }))));
    await W(() => { state.unlockedFeatures.laExpansion = { at: Date.now(), test: true }; railSync(); });
    await wait(3000);
    console.log('RAIL', JSON.stringify(await W(() => ({ shown: railShown, ground: +getAnalyticalGroundHeight(176, -1430).toFixed(2), blocked: offLimits(116, -60) }))));
    for (const [n, p, t] of views) await view(`rail-on-${n}`, p, t);
    // and off again: everything gone, the ground as it was
    await W(() => { delete state.unlockedFeatures.laExpansion; railSync(); });
    await wait(2000);
    console.log('RAIL', JSON.stringify(await W(() => ({ shown: railShown, ground: +getAnalyticalGroundHeight(176, -1430).toFixed(2), railMesh: Boolean(scene.getObjectByName('railway')) }))));
  } else {
    const tag = process.env.TAG || 'save';
    const info = await W(() => ({ farm: state.farm && state.farm.site && state.farm.site.id, runway: (state.agenda.tasks.find(t => t.data && t.data.runway) || {}).step }));
    console.log('SAVE', tag, JSON.stringify(info));
    await view(`${tag}-runway`, [80, 70, -150], [10, 0, -420], 6000);
    await view(`${tag}-farm`, [300, 90, 60], [470, 0, -150], 6000);
    await view(`${tag}-valley`, [80, 260, 160], [60, 0, -260], 5000);
  }
  await done();
})();
