// S=<scratch with farm.json> [LEVEL=high] [HOUR=11] [W=960] [VIEWS=yard,south,...] [DOOR=1: the south door held open] [EVAL=js said at each view] node look.cjs <_site> <out prefix>   Pictures of the big barn from fixed spots, for before and after side by side (the checker's clock: drawn only at the pictures). PIX=1: per view, milliseconds of the frames as the inside comes in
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
  for (const v of (process.env.VIEWS || all.join()).split(',')) {
    const d = await p.evaluate(async v => { const C = window.__clock; __V = __E[v]; for (let i = 0; i < 30; i++) await C.go(50); const go = async () => { await C.go(1); exploreCameraUpdate(); camera.updateMatrixWorld(); keloGroup.visible = true; window.__rw(); }; for (let i = 0; i < 4; i++) { await go(); await C.idle(); } await go(); return renderer.domElement.toDataURL('image/jpeg', 0.88); }, v);
    if (process.env.EVAL) console.log(v, JSON.stringify(await p.evaluate(process.env.EVAL)));
    fs.writeFileSync(`${process.argv[3]}-${v}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
  }
  console.log('page errors', errors.length, errors.slice(0, 2)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
