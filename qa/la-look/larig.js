// Home vs LA look rig: the same seven views in each world at one graphics level (GFX env), real 2x per frame
// (SCALE=2), with userData.fx counts and draw calls for every view.
// run: GFX=high|balanced|fast SCALE=2 OUT=... node ../vehicles/dev.js larig.js     (ONLY=home|la, VIEWS=street,park)
const path = require('path');
module.exports = async (page, h) => {
  const OUTD = process.env.OUT, SCALE = +process.env.SCALE || 1, VW = +process.env.VW || 1280, VH = +process.env.VH || 800;
  const only = process.env.ONLY || '', views = (process.env.VIEWS || '').split(',').filter(Boolean);
  const cdp = await page.context().newCDPSession(page);
  const setScale = async k => { await cdp.send('Emulation.setDeviceMetricsOverride', { width: VW, height: VH, deviceScaleFactor: k, mobile: false });
    await h.ev(k => { if (typeof perfRendererOriginal !== 'undefined' && perfRendererOriginal) perfRendererOriginal.ratio = k; renderer.setPixelRatio(k); const vp = renderer.domElement.parentElement; renderer.setSize(vp.clientWidth, vp.clientHeight); if (typeof resizePostProcessing === 'function') resizePostProcessing(); }, k); };
  await h.wait(6000);
  await h.ev(() => {
    if (typeof NEW_PLACES_TO_NOTICE !== 'undefined') { state.placesNoticed = state.placesNoticed || {}; NEW_PLACES_TO_NOTICE.forEach(p => { state.placesNoticed[p.key] = Date.now(); }); }
    renderer.domElement.dataset.main = '1';
    const st = document.createElement('style'); st.textContent = 'body *{visibility:hidden !important} canvas[data-main]{visibility:visible !important}'; document.head.appendChild(st);
    // what is drawn: userData.fx counts (visible, on the camera's layers; instanced = instance count) and draw calls
    window.__measure = () => new Promise(res => {
      const fx = {};
      scene.traverse(o => { const k = o.userData && o.userData.fx; if (!k) return; let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis || !o.layers.test(camera.layers)) return; let n = 0; o.traverse(c => { if (c.isInstancedMesh) n += c.count; else if (c.isMesh || c.isPoints || c.isLine) n += 1; }); fx[k] = (fx[k] || 0) + n; });
      renderer.info.autoReset = false; renderer.info.reset();
      requestAnimationFrame(() => requestAnimationFrame(() => { const calls = renderer.info.render.calls, tris = renderer.info.render.triangles; renderer.info.autoReset = true; res({ calls, tris, fx }); }));
    });
  });
  for (let i = 0; i < 90 && await h.ev(() => state.isBusy); i++) await h.wait(1000);
  // (test aid: nextgen-ui.js's start-up fps check drops a chosen High to Medium under 22 fps, which SwiftShader always
  // is; put the chosen level back, as the player's Settings pick would, and log what is in use)
  if (process.env.GFX) await h.ev(g => { if (graphicsLevel !== g) setGraphicsLevel(g, true); }, process.env.GFX);
  console.log('LEVEL', JSON.stringify(await h.ev(() => ({ level: graphicsLevel, shafts: !!graphics().shafts, grass: graphics().grassRadius }))));
  const shoot = async name => {
    if (SCALE > 1) { await setScale(SCALE); await h.wait(2500); }
    const m = await h.ev(() => window.__measure());
    const info = await h.ev(() => { const c = renderer.domElement, r = c.getBoundingClientRect(); return { box: { x: r.left, y: r.top, width: r.width, height: r.height }, buf: [renderer.getContext().drawingBufferWidth, renderer.getContext().drawingBufferHeight] }; });
    { const _c = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { ...(info.box), scale: 1 } }); require('fs').writeFileSync(path.join(OUTD, name + '.png'), Buffer.from(_c.data, 'base64')); }
    if (SCALE > 1) await setScale(1);
    console.log('VIEW', name, JSON.stringify({ buf: info.buf.join('x'), calls: m.calls, tris: m.tris, fx: m.fx }));
  };
  const NAMES = ['street', 'facade', 'park', 'beach', 'wide', 'night', 'rain'];
  const HOUR = { night: 22 }, RAIN = { rain: true };
  // every camera is worked out in the page (one function: the CSP forbids building code from text)
  const place = (world, name) => h.ev(([world, name]) => {
    let v;
    if (world === 'home') {
      const st = { pos: [-34, 1.7, 13], target: [20, 2.2, 4] };
      v = { street: st, night: st, rain: st, facade: { pos: [11.1, 2.2, 14.5], target: [11.1, 3.2, 1.2] }, park: { pos: [-60, 2.2, 40], target: [-20, 2.0, 15] },
        beach: { pos: [-40, 2.0, 5], target: [-80, -0.2, 30] }, wide: { pos: [-80, 60, 120], target: [40, 0, -60] } }[name];
    } else {
      const W = laWorld, s = W.station.street, O = LA_ORIGIN;
      const st = { pos: [s.x - 6, 1.7, s.z + 30], target: [s.x - 6, 2.2, s.z - 30] };
      const T = laLot('towerB'), tcx = O.x + (T.x0 + T.x1) / 2, tz1 = O.z + Math.max(T.z0, T.z1);
      const P = W.park.lot, bx = O.x + LA_BEACH_EDGE;
      v = { street: st, night: st, rain: st, facade: { pos: [tcx + 10, 2.0, tz1 + 46], target: [tcx, 14, tz1] },
        park: { pos: [O.x + P.x0 + 30, 1.6, O.z + P.z0 + 70], target: [O.x + P.x0 + 90, 2.5, O.z + P.z0 + 30] },
        beach: { pos: [bx + 18, 2.0, O.z - 150], target: [bx - 40, -0.5, O.z - 110] }, wide: { pos: [O.x - 220, 170, O.z + 330], target: [O.x + 40, 0, O.z - 40] } }[name];
    }
    state.cameraMode = 'none'; camera.position.set(...v.pos); controls.target.set(...v.target); controls.update(); return v;
  }, [world, name]);
  const run = async world => {
    for (const name of NAMES) {
      if (views.length && !views.includes(name)) continue;
      // (test aid: each dry view starts dry; after the rain view the ground would otherwise stay wet for minutes)
      await h.ev(([hour, rain]) => { trySetHour(hour); rainOverride = rain ? true : false; if (!rain) { rainShown = 0; wetShown = 0; } }, [HOUR[name] || 11.5, !!RAIN[name]]);
      await place(world, name);
      await h.wait(2500);
      // rain: until the ground has really got wet (weather.js wetShown, eased in game time; slow at a few frames a second)
      if (RAIN[name]) { for (let i = 0; i < 120 && (await h.ev(() => wetShown)) < 0.8; i++) await h.wait(1000); console.log('wet', await h.ev(() => wetShown.toFixed(2))); }
      await shoot(world + '-' + name);
    }
  };
  if (only !== 'la') await run('home');
  if (only !== 'home') {
    console.log('LA load', JSON.stringify(await h.ev(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; const t0 = performance.now(); await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); await new Promise(r => setTimeout(r, 6000)); return { ms: Math.round(performance.now() - t0), teleport: typeof laTripTeleport }; })));
    console.log('LA', JSON.stringify(await h.ev(() => { state.isBusy = false; state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; const st0 = !!laHomeStation(); const ok = laTripTeleport(); return { st0, ok, buildMs: laTrip.buildMs, inLA: laTrip.inLA }; })));
    await h.wait(8000);
    await run('la');
  }
};
