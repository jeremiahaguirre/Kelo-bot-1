// S=<scratch with farm.json> node yard-shots.cjs <_site> <out folder> [east,west] [Summer,Winter]   The farmyard with everything he can own standing in its place, on High: from above, from the south-west in the air, and at eye level (VIEWS=top,air,...; W=1600). Also says what lies under each tool
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
const [,, SITE, OUT, SITES = 'east,west', SEASONS = 'Summer,Winter'] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const W = +process.env.W || 1280, H = Math.round(W * 0.625);
// [from xm, dm, height, to xm, dm, height] in the farm's own metres
const V = { over: [80, -8, 44, 34, 47, 0], top: [37, 52, 150, 37, 53, 0], air: [20, 3, 30, 38, 52, 0], south: [47, 9, 2.6, 52, 30, 1.2], front: [40, 36, 4, 14, 43, 0.6], row: [40.5, 80.5, 3.4, 12, 75, 0.6], road: [79, 8, 7, 45, 24, 0], house: [40, 8, 2.6, 24, 20, 1.2], corner: [78, 90, 12, 62, 103, 0], cornertop: [62, 100, 50, 62, 100.5, 0] };
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 }), errs = []; p.on('pageerror', e => errs.push(e.message));
  const save = JSON.parse(fs.readFileSync(process.env.SAVE || process.env.S + '/farm.json')); await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'high'); const iv = () => { try { state.isBusy = true; } catch (e) {} requestAnimationFrame(iv); }; requestAnimationFrame(iv); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 }); await p.waitForTimeout(4000);
  for (const site of SITES.split(',')) {
    await p.evaluate(async site => {
      decideNextAction = async () => {}; if (!window.__rw) { const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: 11, isNight: false }; }; window.__rw = renderWorld; renderWorld = () => {}; }
      const F = farmState(), X = farm2State(), wait = ms => new Promise(r => setTimeout(r, ms));
      for (const k of ['compact', 'bigtractor']) if (!farmMachineOf(k)) { const c = FARM_MACHINES[k]; state.belongings.push({ name: c.ask, category: 'vehicle', at: Date.now() }); registerVehicle(c.ask); }
      for (const k in FARM_IMPLEMENTS) F.owned[k] = true; for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.startedAt = X.startedAt || Date.now(); X.pasture.fenced = 1; Object.assign(X.orchard.planted, { apple: 220, cherry: 27 }); X.orchard.trellisRows = 14; X.hay.round = 12; F.hitch = null; F.headerOn = false;
      if (!X.herd.length) for (const k of ['dairy', 'beef']) for (let i = 0; i < 3; i++) X.herd.push(farm2NewAnimal(k));
      if (site === 'west') { const fl = F.fields.concat(X.plots).map(f => [f, farmLocalOf(f.x0, f.z0), farmLocalOf(f.x1, f.z1)]), Q = FARM_SITE_CANDIDATES.find(q => q.id === 'west'); F.site = null; F.site = { ...Q, y: farmSurveySite(Q).y };
        for (const [f, a, d] of fl) { const u = farmWorld(a.xm, a.dm), q = farmWorld(d.xm, d.dm); Object.assign(f, { x0: Math.min(u.x, q.x), x1: Math.max(u.x, q.x), z0: Math.min(u.z, q.z), z1: Math.max(u.z, q.z) }); } for (const k in farmBuildingMeshes) { farmGroup.remove(farmBuildingMeshes[k]); delete farmBuildingMeshes[k]; } }
      for (const v of state.vehicles) if (farmMachineSpec(v)) { const s = parkingSlotsFor(vehicleTypeFor(v.name), v.name)[0]; if (s) Object.assign(v, { x: s[0], z: s[1], rotY: s[2] || 0 }); }
      farmInit3D(); if (site === 'west') farmBuildLand3D(); farmRenderBuildings(); farmBuildingObstacles(); farmRenderImplements(); farm2Place3D(); farm2Refresh3D(true); renderVehicles3D();
      const q = farmWorld(30, 40); Object.assign(state.botPos, q); state.targetPos = { ...q }; keloGroup.position.x = q.x; keloGroup.position.z = q.z; await wait(6000);
    }, site);
    console.log(site, await p.evaluate(() => Object.keys(farmImplMeshes).filter(k => !/mill/.test(k)).map(k => { const q = farmImplParkSpot(k), l = farmLocalOf(q.x, q.z); return k + ' ' + l.xm.toFixed(1) + ',' + l.dm.toFixed(1); }).join('; ')));
    for (const season of SEASONS.split(',')) {
      await p.evaluate(async s => { ensureCalendar().startDayOfYear = s === 'Winter' ? 20 : 195; currentSeason = () => s; if (typeof weatherState !== 'undefined') try { weatherState.kind = 'clear'; } catch (e) {} applySeasonLook(s); for (let i = 0; i < 12; i++) { if (typeof seasonSnowStep === 'function') seasonSnowStep(2); } await new Promise(r => setTimeout(r, 1500)); }, season);
      for (const n of (process.env.VIEWS ? process.env.VIEWS.split(',') : Object.keys(V))) { const d = await p.evaluate(async v => { Object.assign(ensureCalendar(), { epoch: Date.now(), startHour: 11 }); const a = farmWorld(v[0], v[1]), t = farmWorld(v[3], v[4]), G = getAnalyticalGroundHeight; exploreCameraUpdate = () => { camera.position.set(a.x, G(a.x, a.z) + v[2], a.z); controls.target.set(t.x, G(t.x, t.z) + v[5], t.z); camera.lookAt(controls.target); return true; };
          exploreCameraUpdate(); keloGroup.visible = false; await new Promise(r => setTimeout(r, 1200)); for (let i = 0; i < 3; i++) { exploreCameraUpdate(); camera.updateMatrixWorld(); if (typeof lookRoof !== 'undefined') lookRoof.hidden.forEach(o => { o.visible = true; }); window.__rw(); } return renderer.domElement.toDataURL('image/jpeg', 0.9); }, V[n]); fs.writeFileSync(`${OUT}/${site}-${season}-${n}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
    }
  }
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(0);
})();
