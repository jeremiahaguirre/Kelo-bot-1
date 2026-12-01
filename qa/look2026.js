// The look2026 showcase: 5 views (street, meadow, shore, workshop interior, golden hour).
// KELO_ROOT=<repo> GFX=high|balanced|fast MODE=shots|perf TAG=before OUT=<dir> [ONLY=a,b] node look2026.js
const { boot } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const gfx = process.env.GFX || 'balanced', mode = process.env.MODE || 'shots', tag = process.env.TAG || 'x';
  const out = process.env.OUT || path.join(__dirname, 'shots-look'); fs.mkdirSync(out, { recursive: true });
  const shots = mode === 'shots';
  const { W, look, shot, wait, done } = await boot({ gfx, seed: 12345, dsf: +process.env.DSF || (shots ? 2 : 1) });
  await W(() => { window.perfCanAutoStep = () => false; if (typeof graphicsChosen !== 'undefined') graphicsChosen = true;
    const st = document.createElement('style'); st.textContent = '.ui-toast, #storyCard, [id*="story"], [class*="toast"] { display: none !important; }'; document.head.appendChild(st); });
  const measure = (secs = 3) => W(secs => new Promise(res => {
    const info = renderer.info; info.autoReset = false;
    const orig = window.animateDiorama;
    let n = 0, calls = 0, tris = 0, js = 0, t0 = 0;
    window.animateDiorama = function () {
      const a = performance.now(); info.reset(); orig(); const b = performance.now();
      if (t0 === 0) { t0 = a; return; }
      n++; js += b - a; calls += info.render.calls; tris += info.render.triangles;
      if (a - t0 > secs * 1000 && n >= 5) { window.animateDiorama = orig; info.autoReset = true;
        res({ calls: Math.round(calls / n), tris: Math.round(tris / n), js: +(js / n).toFixed(1), frame: +((a - t0) / n).toFixed(1), frames: n, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries }); }
    };
  }), secs);
  const setHour = (h, doy = 180) => W(([h, doy]) => { state.lightingMode = 'auto'; state.calendar = { epoch: Date.now(), startDayOfYear: doy, startHour: h }; applyTimeOfDay(); if (typeof applySeasonLook === 'function') applySeasonLook(); }, [h, doy]);
  const placeBot = (x, z, face) => W(([x, z, face]) => { state.botPos = { x, z }; state.targetPos = { x, z }; if (keloGroup) { keloGroup.position.x = x; keloGroup.position.z = z; keloGroup.position.y = getIslandGroundHeight(x, z); if (face !== undefined) keloGroup.rotation.y = face; } }, [x, z, face]);
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const T0 = Date.now(); const log = m => console.log('[' + ((Date.now() - T0) / 1000).toFixed(0) + 's]', m);
  log('booted');
  const take = async (name) => {
    log(name);
    await wait(shots ? 5000 : 2500);
    await W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
    if (shots) await shot(path.join(out, `${tag}-${gfx}-${name}.png`));
    else console.log('PERF', gfx, name, JSON.stringify(await measure()));
  };
  const V = [
    ['street', 11, [3.5, -8.2, -1.2], [12.5, 2.6, -4.2, -6, 1.6, -9.5]],
    ['meadow', 10, [-31, -2, 2.4], [-22, 8, 7, -36, 0.5, -6]],
    ['shore', 9.5, [-7, 6.8, 0.6], [-15, 3, 15, 4, 0.6, 4]],
    ['golden', 20.4, [3.5, -7.4, -1.2], [16, 3.4, -5.5, -14, 2.6, -9.5]]
  ];
  for (const [name, hour, bot, cam] of V) {
    if (only && !only.includes(name)) continue;
    await setHour(hour); await placeBot(...bot); await look(...cam); await take(name);
  }
  if (!only || only.includes('workshop')) {
    await setHour(11);
    await W(() => {
      const site = workshopSite(); const o = siteToWorld(site, site.outside.x, site.outside.z, 0);
      state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; state.cameraMode = 'follow';
      window.__hold = goIntoWorkshop({ stops: [{ stand: { x: 0, z: 1 }, act: () => new Promise(r => { window.__in = r; }) }] });
    });
    await W(() => new Promise(r => { const c = () => (window.__in ? r() : setTimeout(c, 300)); c(); }));
    await wait(3000);
    await W(() => { const k = keloGroup.position; state.cameraMode = 'none'; const r = keloGroup.rotation.y, fx = Math.sin(r), fz = Math.cos(r); camera.position.set(k.x + fx * 4.2 + fz * 1.2, k.y + 2.2, k.z + fz * 4.2 - fx * 1.2); controls.target.set(k.x, k.y + 1.0, k.z); controls.update(); });
    await take('workshop');
    await W(() => { window.__in(true); });
  }
  await done();
})();
