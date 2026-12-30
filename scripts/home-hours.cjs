// Pictures of home from fixed eyes at several hours, the same on every build (before and after a change of light).
// a view may also be x_up_z_x_up_z (eye and what it looks at, up over the ground).
//   HOURS=13,17,19,22 VIEWS=town,farm SIZE=800x450 PRE=<js run in the page first> WET=1 node scripts/home-hours.cjs <siteDir> <outDir> [level=high]
// view-hour.jpg each; the brightness of each picture (mean, and the share burnt out white) is printed. Kelo stays where the game put him (at home), so a view in the Workshop is the lens in a room and he elsewhere.
const path = require('path'), fs = require('fs'), { serve, boot } = require('./perf-lib.cjs');
const [SITE_DIR, OUT, LEVEL = 'high'] = process.argv.slice(2), E = process.env, [W, H] = (E.SIZE || '800x450').split('x').map(Number);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(path.resolve(SITE_DIR)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, settle: 2500, width: W, height: H, seed: 7 });
  await page.evaluate(pre => { decideNextAction = async () => {}; state.isBusy = true; window.__rw = renderWorld; renderWorld = () => {}; if (pre) (0, eval)(pre); }, E.PRE || '');
  for (const h of (E.HOURS || '13,17,19,22').split(',')) for (const v of (E.VIEWS || 'town,farm,workshop1').split(',')) {
    const r = await page.evaluate(async ({ v, h, wet }) => {
      const c = b => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 }), t = c(SITE.town), F = c(SITE.farmSites[0]), S = SITE.layout.house, g = getIslandGroundHeight, P = WORKSHOP_SITE, y = f => WORKSHOP_PAD_Y + wsFloorY(f), N = NORTH_BUILDING;
      const out = (x, up, z, a, b, d) => [x, g(x, z) + up, z, a, g(a, d) + b, d];
      const Q = { town: out(t.x + 2, 9, t.z + 18, t.x - 10, 1, t.z - 4), road: out(t.x + 14, 3, t.z + 14, t.x - 14, 0, t.z + 4), farm: out(F.x + 26, 11, F.z + 26, F.x - 4, 1, F.z - 4), farmlow: out(F.x + 18, 3, F.z + 20, F.x - 8, 2, F.z - 6), house: out(S.x + 9, 4, S.z + 13, S.x, 2.2, S.z), housein: [S.x + 2.6, 2.9, S.z + 3, S.x - 2.5, 1.2, S.z - 2.5],
        workshop1: [P.x, y(1) + 3, P.z + 2, P.x - 6, y(1) + 1, P.z - 5], workshop2: [P.x - 1, y(2) + 2.8, P.z + 6, P.x - 5, y(2) + .8, P.z - 5], workshop3: [P.x - 1, y(3) + 2.8, P.z + 6, P.x - 5, y(3) + .8, P.z - 5], north1: [N.x + 4.6, WORKSHOP_PAD_Y + N.floors[0] + 3, N.z + 12, N.x - 7, WORKSHOP_PAD_Y + N.floors[0] + .8, N.z], workshopout: out(P.x + 24, 5, P.z + 34, P.x, 4, P.z) }[v] || out(...v.split("_").map(Number));
      const wn = window.__wn || (window.__wn = worldNow); worldNow = function () { return { ...wn.apply(this, arguments), hour: +h, isNight: h < 6 || h > 20 }; };
      const put = () => { camera.position.set(Q[0], Q[1], Q[2]); controls.target.set(Q[3], Q[4], Q[5]); camera.lookAt(Q[3], Q[4], Q[5]); camera.updateMatrixWorld(true); }; exploreCameraUpdate = () => { put(); return true; };
      if (wet && typeof matterWetForce === 'function') matterWetForce(1);
      window.__nodraw = false; put(); applySkyForHour(+h, 200); SKY_STATE.envKey = ''; updateEnvironment(); await new Promise(r => setTimeout(r, 2200));
      put(); applySkyForHour(+h, 200); for (let i = 0; i < 40; i++) { put(); updateRealism(clock.elapsedTime, .05); } for (let i = 0; i < 3; i++) { put(); if (typeof chunkFrame === 'function') chunkFrame(performance.now() + i * 300); __rw(); }
      const q = document.createElement('canvas'); q.width = renderer.domElement.width; q.height = renderer.domElement.height; const x = q.getContext('2d'); x.drawImage(renderer.domElement, 0, 0); window.__nodraw = true;
      const d = x.getImageData(0, 0, q.width, q.height).data; let m = 0, w = 0; for (let i = 0; i < d.length; i += 4) { const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; m += l; if (l > 250) w++; } const n = d.length / 4;
      return { url: q.toDataURL('image/jpeg', .92), mean: +(m / n).toFixed(1), white: +(100 * w / n).toFixed(2), k: sunLight.shadow.intensity, r: sunLight.shadow.radius };
    }, { v, h, wet: E.WET === '1' });
    fs.writeFileSync(path.join(OUT, `${v}-${h}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; console.log(v, h, JSON.stringify(r));
  }
  console.log('page errors', errors.length, errors.slice(0, 3).join(' | ')); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
