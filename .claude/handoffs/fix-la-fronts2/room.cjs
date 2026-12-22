// Going into a shop, frame by frame: the room light and how bright the picture is (BUG-178). node room.cjs <site> <level> <out> <hour> [shops]
const path = require('path'), fs = require('fs'), { serve, boot } = require(path.resolve('scripts/perf-lib.cjs'));
const [,, ROOT, LEVEL = 'high', OUT, HOUR = '21', SHOPS = 'sunsetThreads,brightByte'] = process.argv;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(ROOT)), { browser, page, errors } = await boot(srv, { level: LEVEL, width: 640, height: 360, seed: 7, settle: 500 });
  page.on('console', m => { if (/^LA /.test(m.text())) errors.push(m.text()); });
  await page.evaluate(async h => {
    const wn = worldNow; worldNow = function () { const r = wn.apply(this, arguments); return { ...r, hour: h, isNight: h < 6 || h > 20 }; };
    const sky = applySkyForHour; applySkyForHour = () => sky(h, 300);
    state.isBusy = true; await ensureLaLoaded(); await new Promise(r => setTimeout(r, 300));
    if (!laUnlocked()) laSetUnlocked(true, 'test');
    laLife = () => {}; window.__rw = renderWorld; renderWorld = () => {}; laSceneEnter(); laShowLayers(true); renderWorld = () => {};
  }, Number(HOUR));
  await page.waitForFunction(() => typeof laWorld !== 'undefined' && laWorld && laWorld.shops && laWorld.shops.starLane && !laModelGate.shut, null, { timeout: 60000 });
  await page.waitForTimeout(4000);
  for (const id of SHOPS.split(',')) {
    const r = await page.evaluate(async id => {
      const s = laWorld.shops[id], o = LA_ORIGIN, P = (x, y, z) => { const a = laShopToLocal(s, x, z); return [a.x + o.x, y, a.z + o.z]; };
      const hall = laHallLightFrame, ticks = laWorld.ticks; laWorld.ticks = ticks.filter(f => f !== hall && f !== laRoomShellFrame);   // (the light goes by the steps below)
      const V = [P(3, 3.4, 5), P(-1, 2.4, -14)];
      exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; }; exploreCameraUpdate();
      indoorTrip.pos = new THREE.Vector3(...P(0, 0.2, 3)); await new Promise(r => setTimeout(r, 600));
      for (let i = 0; i < 90; i++) hall(0, 1 / 30);
      const gl = renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4), row = [], pic = [];
      const shot = keep => { applySkyForHour(); exploreCameraUpdate(); window.__rw(); if (keep) pic.push(renderer.domElement.toDataURL('image/jpeg', 0.9)); window.__rw(); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); let t = 0; for (let i = 0; i < px.length; i += 4) t += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; row.push([+laWorld.roomLight.intensity.toFixed(1), +(t / (W * H)).toFixed(1)]); };
      shot(true); laShowRoomOf(s, true);
      const roof = laWorld.roofs.find(x => x.group === s.g); roof.roof.visible = true; if (roof.frontExtra) roof.frontExtra.visible = true;   // (as when he is followed)
      for (let i = 0; i < 24; i++) { hall(0, 1 / 12); if (i < 8 || i % 6 === 5) shot(i === 23); }
      V[0] = P(2, 4.2, -3); V[1] = P(-4, 2, -18); exploreCameraUpdate(); await new Promise(r => setTimeout(r, 300)); shot(true);
      laShowRoomOf(s, false); const out = []; for (let i = 0; i < 24; i++) { hall(0, 1 / 12); out.push(+laWorld.roomLight.intensity.toFixed(1)); }
      laWorld.ticks = ticks; return { row, pic, out };
    }, id);
    r.pic.forEach((p, i) => fs.writeFileSync(`${OUT}/${id}-${i}.jpg`, Buffer.from(p.split(',')[1], 'base64')));
    console.log(id, 'light,brightness a frame:', JSON.stringify(r.row), 'leaving:', r.out.filter((_, i) => i % 4 === 0).join(' '));
  }
  console.log('errors', errors.length, errors.slice(0, 3).join(' | ')); await browser.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
