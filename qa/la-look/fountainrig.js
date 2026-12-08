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
  // fountains: the plaza (tiered, 7.5) and the park (tiered, 4.6), from 3 views each at four times
  const FV = [['day', 11.5, false], ['evening', 21, false], ['latenight', 0.5, false], ['rain', 11.5, true]];
  const place = (which, view) => h.ev(([which, view]) => {
    const O = LA_ORIGIN, S = laSheet;
    const c = which === 'plaza' ? (() => { const p = S(1430, 632); return { x: O.x + p.x, z: O.z + p.z, r: 7.5 }; })() : (() => { const L = laLot('park'); return { x: O.x + L.x0 + 84, z: O.z + L.z0 + 42, r: 4.6 }; })();
    const d = view === 'close' ? c.r * 1.15 : c.r * 3.2, up = view === 'close' ? 4.6 : 3.2;   // (close: from the edge, looking down into the pool)
    state.cameraMode = 'none'; camera.position.set(c.x + d * 0.8, up, c.z + d * 0.6); controls.target.set(c.x, view === 'close' ? 0.8 : 2.6, c.z); controls.update();
    return c;
  }, [which, view]);
  console.log('LA load', JSON.stringify(await h.ev(async () => { state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = true; await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); await new Promise(r => setTimeout(r, 6000)); return { teleport: typeof laTripTeleport }; })));
  console.log('LA', JSON.stringify(await h.ev(() => { state.isBusy = false; const ok = laTripTeleport(); return { ok, inLA: laTrip.inLA }; })));
  await h.wait(8000);
  console.log('FX-ALL', JSON.stringify(await h.ev(() => { const out = []; scene.traverse(o => { const k = o.userData && o.userData.fx; if (k && /fountain|overflow/.test(k)) { let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) vis = false; out.push([k, vis, o.layers.mask, +o.getWorldPosition(new THREE.Vector3()).x.toFixed(1)]); } }); return out; })));
  for (const which of ['plaza', 'park']) {
    for (const [tname, hour, rain] of FV) {
      await h.ev(([hour, rain]) => { trySetHour(hour); rainOverride = rain ? true : false; if (!rain) { rainShown = 0; wetShown = 0; } }, [hour, rain]);
      if (rain) { for (let i = 0; i < 120 && (await h.ev(() => rainShown)) < 0.8; i++) await h.wait(1000); }
      await place(which, 'wide'); await h.wait(4000);
      // the pump: wait (up to 40 s) until it has settled for this hour, then log it with the frame
      for (let i = 0; i < 40; i++) { const settled = await h.ev(() => { const P = laLookPumpOn() ? 1 : 0; return laWorld.laLook.fountains.every(F => Math.abs(F.on - P) < 0.02); }); if (settled) break; await h.wait(1000); }
      console.log('FON', which, tname, JSON.stringify(await h.ev(() => ({ hour: +SKY_STATE.hour.toFixed(2), pumpOn: laLookPumpOn(), on: laWorld.laLook.fountains.map(F => +F.on.toFixed(3)), jetsVisible: laWorld.laLook.fountains.map(F => F.jets.visible) }))));
      await shoot(`fountain-${which}-${tname}`);
      if (tname === 'day' || tname === 'evening') { await place(which, 'close'); await h.wait(2500); await shoot(`fountain-${which}-${tname}-close`); }
    }
  }
  console.log('PUMP', JSON.stringify(await h.ev(() => ({ on: typeof laLookPumpOn === 'function' ? laLookPumpOn() : null, fountains: laWorld && laWorld.laLook && laWorld.laLook.fountains ? laWorld.laLook.fountains.map(F => ({ drops: F.jets.geometry.attributes.position.count, on: +F.on.toFixed(2) })) : null }))));
};
