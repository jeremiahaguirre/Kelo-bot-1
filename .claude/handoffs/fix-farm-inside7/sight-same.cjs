// S=<scratch with farm.json> [LEVEL=high] [HOUR=11] [SITEID=west] [N=24] node sight-same.cjs <_site> <out>   The barn from N spots inside, doors shut, half open and open: the picture with js/roomsight.js on and off must be the same
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), W = +(process.env.W || 960), b = await chromium.launch(), errors = [];
  const p = await (await b.newContext({ viewport: { width: W, height: Math.round(W * 0.5625) }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errors.push(e.message)); await p.addInitScript(CLOCK, 7);
  await p.addInitScript(([s, l]) => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', l); }, [save, process.env.LEVEL || 'high']); await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'load' });
  const all = await p.evaluate(async ([HOUR, DOOR]) => {
    const C = window.__clock; window.alert = () => {}; window.__rw = renderWorld; renderWorld = () => {}; shaderWarmFrame = () => {}; decideNextAction = async () => {}; await C.idle(); while (C.now < 20000) { if (typeof state !== 'undefined') state.isPracticing = true; await C.go(50); }
    const F = farmState(), X = farm2State(); for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60; farmState().stock && (farmState().stock.bedding = 12);
    X.herd = []; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true);
    { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: Math.floor(HOUR), minute: Math.round(HOUR % 1 * 60), isNight: HOUR > 20.5 }; }; }
    const b = farmBuildingRect('barn'), U = FARM_U, g = (p, h) => [p.x, getAnalyticalGroundHeight(p.x, p.z) + h * U, p.z], B = (x, z, h) => g({ x: b.x + x * U, z: b.z + z * U }, h), at = (x, d) => farmWorld(x, d);
    window.__E = { yard: [g(at(38, 16), 5), g(at(50, 40), 1.5)], south: [B(7, 26, 2), B(0, 5, 3)], side: [B(15, 4, 1.8), B(8, 0, 2)], far: [B(20, 55, 4), B(0, 0, 3)], win: [B(12.5, 1.9, 1.9), B(9, 1.9, 2)], door: [B(1.5, 23, 1.8), B(0, 0, 1.5)], leaf: [B(-1, 18.5, 1.8), B(-1, 15, 1.8)], inside: [B(0, 13, 1.7), B(0, -10, 1.7)], stalls: [B(4.4, 13, 1.7), B(6, 4, .6)], track: [B(5, 19, 2.4), B(3, 15, 4.2)] };
    window.__V = __E.inside; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...__V[0]); controls.target.set(...__V[1]); camera.lookAt(...__V[1]); return true; };
    for (let i = 0; i < 60 && !(farmIn.group && farmBuildingMeshes.stalls.userData.glb); i++) { await C.go(100); await C.idle(); farmRenderBuildings(); }
    if (DOOR) { const f = farmInsideFrame; keloFrameHooks.forEach(h => { if (h.fn === f) h.fn = t => { f(t); farmIn.doors.s = 1; }; }); }
    return Object.keys(__E);
  }, [+(process.env.HOUR || 11), +(process.env.DOOR || 0)]);
  if (process.env.SITEID === 'west') await p.evaluate(async () => { const C = window.__clock, F = farmState(), c = FARM_SITE_CANDIDATES.find(q => q.id === 'west'); F.site = { ...c, y: farmSurveySite(c).y }; for (const k in farmBuildingMeshes) { farmGroup.remove(farmBuildingMeshes[k]); delete farmBuildingMeshes[k]; } farmGroup.remove(farmIn.group); farmIn.group = null; const g = farmInAt('barn', 0, 5); __V = [[g.x, F.site.y + 3, g.z], [g.x + 1, F.site.y + 3, g.z]]; for (let i = 0; i < 60; i++) { await C.go(100); await C.idle(); farmRenderBuildings(); } });
  let worst = 0, draws = [0, 0, 0]; const N = +(process.env.N || 24);
  for (let i = 0; i < N; i++) {
    const r = await p.evaluate(async i => {
      const C = window.__clock; let s = 97 + i * 7919; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; R(); const up = i % 4 === 3, c = farmInAt('barn', up ? 5.5 : (R() - .5) * 16, (R() - .5) * 27), y = farmBuildingMeshes.barn.position.y, h = up ? 4.6 : 1 + R() * 2, a = R() * 6.283, open = [0, 0.4, 1][i % 3];
      const L = farmInLocal('barn', c, { x: 0, z: 0 }), k = i % 2; const V = [[c.x, y + h * FARM_U, c.z], k ? (q => [q.x, y + 1.6 * FARM_U, q.z])(farmInAt('barn', L.x > 0 ? 9 : -9, L.z + (R() - .5) * 8)) : [c.x + Math.sin(a) * 9, y + (h - .5 + R()) * FARM_U, c.z + Math.cos(a) * 9]]; __V = V;
      if (!window.__open) { window.__open = [0]; const f = farmInsideFrame; keloFrameHooks.forEach(H => { if (H.fn === f) H.fn = t => { f(t); for (const d of ['n', 's']) { farmIn.doors[d] = __open[0]; const m = farmBuildingMeshes.barn.userData.doors[d]; m.position.x = __open[0] * FARM_IN.leaf * FARM_U; } }; }); }
      __open[0] = open; for (let q = 0; q < 12; q++) await C.go(50);
      const shot = async off => { window.KELO_SIGHT_OFF = off; await C.go(1); exploreCameraUpdate(); camera.updateMatrixWorld(); renderer.info.autoReset = false; renderer.info.reset(); window.__rw(); await C.go(1); exploreCameraUpdate(); renderer.info.reset(); window.__rw(); const n = renderer.info.render.calls, c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'); x.drawImage(renderer.domElement, 0, 0, 480, 270); return { n, on: sight.on, d: x.getImageData(0, 0, 480, 270).data, u: i < 60 ? renderer.domElement.toDataURL('image/jpeg', .85) : '' }; };
      const o = await shot(true), w = await shot(false); let d = 0, x = 0, y2 = 0; for (let q = 0; q < o.d.length; q += 4) { const e = Math.max(Math.abs(o.d[q] - w.d[q]), Math.abs(o.d[q + 1] - w.d[q + 1]), Math.abs(o.d[q + 2] - w.d[q + 2])); if (e > 24) { d++; x = (q / 4) % 480; y2 = (q / 1920) | 0; } }
      return { d, x, y: y2, on: w.on, n: [o.n, w.n], open, up, u: d > 30 ? [o.u, w.u] : null, any: i < 2 ? w.u : null };
    }, i);
    worst = Math.max(worst, r.d); draws[0] += r.n[0]; draws[1] += r.n[1]; draws[2] += r.on ? 1 : 0; console.log(i, 'door', r.open, r.up ? 'loft' : '', 'on', r.on, 'draws', r.n.join(' > '), 'pixels unlike', r.d, r.d ? r.x + ',' + r.y : '');
    if (r.u) r.u.forEach((u, k) => fs.writeFileSync(`${process.argv[3]}-${i}-${k ? 'on' : 'off'}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  }
  console.log('worst', worst, 'of 129600; draws in all', draws[0], '>', draws[1], 'on in', draws[2], 'of', N, 'page errors', errors.length, errors.slice(0, 2)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
