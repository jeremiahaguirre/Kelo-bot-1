// farm-frame.cjs of Farm inside with the pasture as well (the herd put out there). S=<scratch with farm.json> [LEVELS=fast,balanced,high] node herd-frame.cjs <_site>   Alone on the machine, A B B A
// inside), over its fields and in town, on each level, with the built farm and twelve cattle. GL draws only counted. Run one build after the other, nothing else running: A B B A
const path = require('path'), fs = require('fs'), { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')), levels = (process.env.LEVELS || 'fast,balanced,high').split(',');
  const { browser, page, errors } = await boot(srv, { level: levels[0], nodraw: true, width: 960, height: 540, settle: 1000, init: `(() => { const s = ${JSON.stringify(save)}; for (const k in s) if (k !== 'kelo-graphics') localStorage.setItem(k, s[k]); })()` });
  const out = await page.evaluate(async levels => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; const iv = () => { state.isBusy = true; requestAnimationFrame(iv); }; iv();
    const F = farmState(), X = farm2State(); for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; X.hay.round = 12; X.hay.square = 60;
    X.herd = []; for (let i = 0; i < 12; i++) X.herd.push(farm2NewAnimal(i % 2 ? 'beef' : 'dairy')); farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true);
    { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; }
    const at = (x, d) => farmWorld(x, d), b = farmBuildingRect('barn'), T = SITE.town, tx = (T.minX + T.maxX) / 2, tz = (T.minZ + T.maxZ) / 2, E = {};
    const g = (p, h) => [p.x, (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(p.x, p.z) : 0) + h * FARM_U, p.z];
    E.yard = [g(at(38, 16), 5), g(at(50, 40), 1.5)]; E.field = [g(at(130, 60), 8), g(at(100, 130), 0)]; { const R = farm2Areas().pasture, c = { x: (R.x0 + R.x1) / 2, z: (R.z0 + R.z1) / 2 }; E.pasture = [g({ x: c.x - 22, z: c.z + 14 }, 3), g(c, 0.8)]; } E.inside = [g({ x: b.x, z: b.z + 13 * FARM_U }, 1.7), g({ x: b.x, z: b.z - 10 * FARM_U }, 1.7)]; E.town = [[tx + 16, 14, tz + 20], [tx, 0, tz]];
    let V = E.yard; controls.update = () => {}; exploreCameraUpdate = () => { camera.position.set(...V[0]); controls.target.set(...V[1]); camera.lookAt(...V[1]); return true; };
    let cur = null, rows = null, draws = 0, tris = 0; window.__draw = t => { draws++; tris += t; }; const rw = renderWorld, an = animateDiorama;
    renderWorld = function () { const s = performance.now(); draws = tris = 0; try { return rw.apply(this, arguments); } finally { if (cur) { cur.world = performance.now() - s; cur.draws = draws; cur.tris = tris / 1000; } } };
    animateDiorama = function (...a) { cur = {}; const s = performance.now(); try { return an.apply(this, a); } finally { cur.frame = performance.now() - s; if (rows && cur.world !== undefined) rows.push(cur); cur = null; } };
    const med = (l, k) => { const v = l.map(x => x[k]).sort((a, c) => a - c); return +v[v.length >> 1].toFixed(1); }, res = {};
    for (const l of levels) { setGraphicsLevel(l, true); for (const k in E) { V = E[k]; X.herdOut = k === 'pasture'; if (k === 'pasture') { X.herd.forEach(a => { a.x = null; }); farm2V.sprites.clear(); } farm2Place3D(); if (k === 'field') { farm2V.sprites.clear(); X.herd.forEach(a => { a.x = null; }); farm2Place3D(); } rows = null; await wait(k === 'yard' ? 4000 : 2000); rows = []; const t0 = performance.now(); while (rows.length < 90 && performance.now() - t0 < 9000) await wait(30); res[l + ' ' + k] = [med(rows, 'frame'), med(rows, 'world'), med(rows, 'draws'), Math.round(med(rows, 'tris')), rows.length]; } }
    return res;
  }, levels);
  console.log(JSON.stringify(out), 'page errors', errors.length, errors.slice(0, 2)); await browser.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
