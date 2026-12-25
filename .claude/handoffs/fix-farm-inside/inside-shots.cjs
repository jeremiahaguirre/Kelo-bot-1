// S=<scratch with farm.json> node inside-shots.cjs <_site> <out folder> [building,...] [day,evening]   Every farm building inside, on High: from its door, and from his eyes at work (W=1280, SHOTS=door,work,...)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
const [,, SITE, OUT, ONLY = '', TIMES = 'day,evening'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const W = +process.env.W || 1280, H = Math.round(W * 0.625);
// each: [from x, height over the floor, z, to x, height, z], metres from the building's middle (+z is the farm's south, its front)
const V = {
  farmhouse: { door: [0, 1.5, 4.7, -1, 1.2, -4], work: [-3, 1.5, 0, 5, 1, -3] },
  barn: { hay: [-5.2, 5.2, -5.5, -5.4, 4.3, -13], straw: [-1.2, 1.7, -7.2, -7, 1.1, -12.6], ladder: [-1.2, 1.7, 14.2, 3.6, 1.9, 10.8], cows: [-1.4, 1.7, 2.2, -6.3, 0.9, 9.2], lie: [-4.6, 1.5, 5.4, -7.6, 0.7, 9.4], door: [0.6, 1.7, 16.2, 0, 2.2, 0], in: [0.9, 1.7, 13.2, -0.6, 1.9, 0], work: [0, 1.5, 6, -6, 0.7, 1.5], stall: [-2.6, 1.5, 9, -6.5, 0.9, 1], up: [0, 1.6, 9, 0, 6.5, -5], loft: [-5.6, 5.0, 10.6, -3.5, 4.4, -6], out: [16, 3, 34, 0, 3.6, 8], pen: [-1.2, 1.7, 1.5, -6.5, 0.8, -4], tools: [-3.2, 1.7, 9.8, -6.2, 1.2, 15] },
  shed: { door: [7.5, 1.7, 9.5, 5, 1.6, -4], work: [6, 1.5, 2, 9, 1.1, -7] },
  packshed: { door: [0, 1.6, 4.6, 0, 1.3, -3], work: [-1, 1.5, 1.5, 3, 1, -3] },
  hayshed: { door: [6, 1.6, 6.5, -3, 1.4, 0], work: [-9.5, 1.5, 0, 4, 1.5, 0] },
  coop: { door: [0, 1.4, 2.4, 0, 0.9, -2], work: [-1.8, 1.3, 1, 2, 0.8, -1.5] },
  milkhouse: { door: [0, 1.6, 4.6, 0, 1.3, -3], work: [2.6, 1.5, 2.5, -2, 1, -2] },
  well: { door: [0, 1.5, 2.2, 0, 1, -1], work: [1, 1.5, 1, -0.8, 0.7, -0.8] }
};
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H } }), errs = []; p.on('pageerror', e => errs.push(e.message));
  const save = JSON.parse(fs.readFileSync(process.env.SAVE || process.env.S + '/farm.json')); await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high'); const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 });
  await p.evaluate(async ([NIGHT, process_SQ]) => {
    decideNextAction = async () => {}; window.__h = 11; { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: window.__h, isNight: window.__h > 20 || window.__h < 6 }; }; } window.__rw = renderWorld; renderWorld = () => {};
    const F = farmState(), X = farm2State(), wait = ms => new Promise(r => setTimeout(r, ms));
    if (NIGHT) window.__h = 21; for (const k in FARM_IMPLEMENTS) F.owned[k] = true; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.startedAt = X.startedAt || Date.now(); X.pasture.fenced = 1; X.hay.round = 12; if (process_SQ) X.hay.square = process_SQ;
    if (!X.herd.length) for (const k of ['dairy', 'beef']) for (let i = 0; i < 3; i++) X.herd.push(farm2NewAnimal(k)); if (X.flock && !X.flock.n) X.flock.n = 24;
    ensureCalendar().startDayOfYear = 195; currentSeason = () => 'Summer'; if (typeof weatherState !== 'undefined') try { weatherState.kind = 'clear'; } catch (e) {} applySeasonLook('Summer'); for (let i = 0; i < 12; i++) if (typeof seasonSnowStep === 'function') seasonSnowStep(2);
    farmInit3D(); farmRenderBuildings(); farmBuildingObstacles(); farm2Place3D(); if (NIGHT) farm2V.sprites.clear(); farm2Refresh3D(true); renderVehicles3D(); await wait(3000);
  }, [TIMES === 'evening', +process.env.SQ || 0]);
  for (const t of TIMES.split(',')) for (const k of (ONLY ? ONLY.split(',') : Object.keys(V))) {
    // (he stands by the wall behind the view, not in it: what loads and lights by him being there does)
    const list = Object.entries(V[k]).filter(([n]) => !process.env.SHOTS || process.env.SHOTS.split(',').includes(n));
    for (const [n, v] of list) { const d = await p.evaluate(async ({ k, v, t, W8 }) => { const wait = ms => new Promise(r => setTimeout(r, ms)); window.__h = t === 'day' ? 11 : 21; Object.assign(ensureCalendar(), { epoch: Date.now(), startHour: window.__h });
      const r = farmBuildingRect(k), g = farmBuildingMeshes[k], U = FARM_U, y = g ? g.position.y + 0.25 : getAnalyticalGroundHeight(r.x, r.z) + 0.25;
      const q = { x: r.x + v[0] * U, z: r.z + v[2] * U }; Object.assign(state.botPos, q); state.targetPos = { ...q }; keloGroup.position.x = q.x; keloGroup.position.z = q.z;
      exploreCameraUpdate = () => { camera.position.set(q.x, y + v[1] * U, q.z); controls.target.set(r.x + v[3] * U, y + v[4] * U, r.z + v[5] * U); camera.lookAt(controls.target); return true; };
      exploreCameraUpdate(); if (k !== window.__k || t !== window.__t) { window.__k = k; window.__t = t; await wait(W8); } else await wait(700); if (typeof farmIn !== 'undefined' && k === 'barn') for (let i = 0; i < 60 && !farmIn.group; i++) await wait(250); if (typeof farmIn !== 'undefined') await wait(1200);
      for (let i = 0; i < 4; i++) { exploreCameraUpdate(); keloGroup.visible = false; camera.updateMatrixWorld(); if (typeof lookRoof !== 'undefined') lookRoof.hidden.forEach(o => { o.visible = true; }); window.__rw(); } return renderer.domElement.toDataURL('image/jpeg', 0.92); }, { k, v, t, W8: +process.env.WAIT || 4000 }); fs.writeFileSync(`${OUT}/${k}-${t}-${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  }
  console.log(await p.evaluate(() => JSON.stringify({ night: worldNow().isNight, stalls: farm2Done('stalls'), out: farm2Rects().herdOut, draw: renderer.info.render.calls, cows: farm2V.big.slice(0, 14).map(s => { const l = typeof farmInLocal === 'function' ? farmInLocal('barn', s, {}) : s; return [s.area, s.ref && s.ref.inPen, s.mode, +l.x.toFixed(1), +l.z.toFixed(1), s.h.toFixed(1), s.path.length]; }) })).catch(e => e.message));
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
