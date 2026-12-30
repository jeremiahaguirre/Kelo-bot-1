// What each part of Pacific Motors costs: the picture's ms with one of them hidden, drawn in turns with nothing hidden. node scripts/la-motors-parts-perf.cjs <site> <level> <view> [turns]   (STUB: js run before its files come in)
const { serve, boot } = require('./perf-lib.cjs'), path = require('path'), [, , A, level, view, turns = '10'] = process.argv, U = 1.6;
const V = { ocean: [30, 1.7, -9, 17, 2, 6], oceanWest: [-12, 1.7, -9, 14, 2, 6], studioWay: [-9, 1.7, 34, 16, 1.5, 30], lot: [24.6, 1.7, 60, 32, 1, 46], lotNorth: [28.6, 1.7, 88, 28, 1.5, 40], stationSt: [87, 1.7, 22, 60, 1.5, 34] };
(async () => {
  const srv = await serve(path.resolve(A)), { page } = await boot(srv, { level, width: 480, height: 270, seed: 7, settle: 1500, nodraw: true });
  if (process.env.STUB) { await page.evaluate(() => ensureLaLoaded()); await page.evaluate(process.env.STUB); }
  const out = await page.evaluate(async ({ v, U, turns }) => {
    decideNextAction = async () => {}; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 13, isNight: false }; }; const rw = renderWorld; renderWorld = () => {};
    await ensureLaLoaded(); if (!laUnlocked()) laSetUnlocked(true, 'test'); laLife = () => {}; laSceneEnter(); laShowLayers(true); renderWorld = () => {}; await laMotorsReady(laWorld); await new Promise(r => setTimeout(r, 3000));
    const F = laMotorsFrame(laWorld), x = F.x0 + LA_ORIGIN.x, z = F.z0 + LA_ORIGIN.z, D = laWorld.motors, g = D.g; exploreCameraUpdate = () => { camera.position.set(x + v[0] * U, v[1] * U + 0.15, z + v[2] * U); controls.target.set(x + v[3] * U, v[4] * U, z + v[5] * U); camera.lookAt(controls.target); return true; };
    const one = () => { window.__nodraw = false; const gl = renderer.getContext(), px = new Uint8Array(4), t = performance.now(); if (renderer.shadowMap) renderer.shadowMap.needsUpdate = true; rw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const d = performance.now() - t; window.__nodraw = true; return d; };
    D.at = 0; for (let i = 0; i < 6; i++) { await new Promise(r => setTimeout(r, 400)); one(); } const tick = laMotorsTick; laMotorsTick = () => {};
    const rows = D.parked.rows.flatMap(R => [...R.near, ...R.mid, ...R.far, ...R.off]), left = g.children.filter(o => ![D.building, D.site, D.roof, D.wroof].includes(o) && !rows.includes(o) && !D.cars.includes(o) && !D.bays.includes(o) && !Object.values(D.parts).includes(o));
    const panes = []; g.traverse(o => { if (o.isMesh && (o.material === D.own.pane || o.material.transparent)) panes.push(o); }); const site = D.site.children, T = { panes, all: [g], cars: rows, 'cars\' shadows': rows, shell: [D.building], roofs: [D.roof, D.wroof], 'site, no shrubs or fence': [site[0]], shrubs: [...D.shrubs.near, ...D.shrubs.far], fence: [D.fence], show: [D.parts.Show, ...D.cars], rooms: [D.parts.Rooms, D.parts.Work, D.parts.Parts, ...D.bays], 'ground, carrier, the rest': left }, R = {};
    const base = []; for (let i = 0; i < turns; i++) { base.push(one()); for (const k in T) { const was = T[k].map(o => [o.visible, o.castShadow]); T[k].forEach(o => { if (/shadow/.test(k)) o.castShadow = false; else o.visible = false; }); (R[k] = R[k] || []).push(one()); T[k].forEach((o, i) => { [o.visible, o.castShadow] = was[i]; }); } }
    const med = l => l.sort((a, b) => a - b)[l.length >> 1], b = med(base); return ['nothing hidden ' + b.toFixed(0) + ' ms'].concat(Object.entries(R).map(([k, l]) => k + ' ' + (b - med(l)).toFixed(0)));
  }, { v: V[view], U, turns: +turns });
  console.log(level, view, out.join(' | ')); process.exit(0);
})().catch(e => { console.log('ERR', String(e).slice(0, 500)); process.exit(1); });
