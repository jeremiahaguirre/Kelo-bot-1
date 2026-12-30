// Two built sites against each other at Pacific Motors: the same views drawn in turns, first one, then the other first (software GL here: compare, do not read as a
// player's). ms to the end of a picture, GL draws, triangles, shadows and all. node scripts/la-motors-perf.cjs <siteA> <siteB> <fast|balanced|high> [turns] [hour]   (VIEWS=ocean,lot: only those)
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), [, , A, B, level, turns = '12', hour = '13'] = process.argv, U = 1.6;
const V = { ocean: [30, 1.7, -9, 17, 2, 6], oceanWest: [-12, 1.7, -9, 14, 2, 6], studioWay: [-9, 1.7, 34, 16, 1.5, 30], lot: [24.6, 1.7, 60, 32, 1, 46], lotNorth: [28.6, 1.7, 88, 28, 1.5, 40], showroom: [22, 1.8, 9.2, 12, 1, 5.5, 1], showroomEast: [12.2, 1.8, 7.6, 24, 1.5, 6, 1], stationSt: [87, 1.7, 22, 60, 1.5, 34] };
(async () => {
  const P = []; for (const d of [A, B]) { const srv = await serve(path.resolve(d)); P.push(await boot(srv, { level, width: 480, height: 270, seed: 7, settle: 1500, nodraw: true })); }
  for (const { page } of P) await page.evaluate(async hour => {
    decideNextAction = async () => {}; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour, isNight: hour > 20 }; }; const rw = renderWorld; renderWorld = () => {};
    await ensureLaLoaded(); if (!laUnlocked()) laSetUnlocked(true, 'test'); laLife = () => {}; laSceneEnter(); laShowLayers(true); renderWorld = () => {}; if (typeof laMotorsReady === 'function') await laMotorsReady(laWorld); await new Promise(r => setTimeout(r, 3000));
    let n = 0, t3 = 0; window.__draw = t => { n++; t3 += t; };
    window.__see = (v, U) => { const F = laMotorsFrame(laWorld), x = F.x0 + LA_ORIGIN.x, z = F.z0 + LA_ORIGIN.z; exploreCameraUpdate = () => { camera.position.set(x + v[0] * U, v[1] * U + 0.15, z + v[2] * U); controls.target.set(x + v[3] * U, v[4] * U, z + v[5] * U); camera.lookAt(controls.target); return true; }; laInteriorLight(v[6] ? laWorld.shops.motors : null); if (laWorld.motors) laWorld.motors.at = 0; };
    window.__one = () => { window.__nodraw = false; n = t3 = 0; const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; rw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t; window.__nodraw = true; return [d, n, t3]; };
  }, +hour);
  const med = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
  for (const k in V) { if (process.env.VIEWS && !process.env.VIEWS.split(',').includes(k)) continue;
    for (const { page } of P) await page.evaluate(async ([v, U]) => { __see(v, U); for (let i = 0; i < 4; i++) { await new Promise(r => setTimeout(r, 400)); __one(); } }, [V[k], U]);
    const R = [[], []]; for (let i = 0; i < +turns; i++) for (const w of i % 2 ? [1, 0] : [0, 1]) R[w].push(await P[w].page.evaluate(() => __one()));
    const m = R.map(l => med(l.map(q => q[0]))); console.log(level, k.padEnd(13), R.map((l, i) => `${'AB'[i]} ${m[i].toFixed(0)} ms ${med(l.map(q => q[1]))} draws ${Math.round(med(l.map(q => q[2])) / 1000)}k`).join(' | '), `| B/A ${(m[1] / m[0]).toFixed(2)}`);
  }
  console.log('page errors', P.map(p => p.errors.length)); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 400)); process.exit(1); });
