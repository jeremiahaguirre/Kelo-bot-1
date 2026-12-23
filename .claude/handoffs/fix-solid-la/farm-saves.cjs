// node farm-saves.cjs <_site of main> <out folder> [name,...]   Saves made on the old build, one json of its localStorage each: no farm, the east farm half built and
// finished, the west (mountain) farm surveyed only, half built, finished (fields, animals, parked vehicles), with him standing in it, and saved on the way (he drives the farm truck there).
// The pickup is left on the meadow in 'none'. Nothing is played: the state is put as the game would have it and saved by the game.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../../scripts/'), { serve } = require(R + 'perf-lib.cjs'), { farmMade } = require(R + 'solid-parts-out.cjs');
const [,, SITE, OUT, ONLY] = process.argv; fs.mkdirSync(OUT, { recursive: true });
const made = farmMade.replace(/F\.site = \{[^;]*;/, 'F.site = null; F.site = { ...site, y: farmSurveySite(site).y };');
const half = "F.fields = []; F.crop = null; Object.assign(F.land, { cleared: 1, graded: 1, drained: 0.5, fenced: 0, lane: 0 }); Object.keys(FARM_BUILDINGS).forEach((k, i) => { F.buildings[k] = i === 0 ? { stage: 'done', prog: 1 } : i === 1 ? { stage: 'walls', prog: 0.4 } : { stage: 'planned', prog: 0 }; }); farmBuildLand3D(); farmRenderBuildings();";
// (three fields growing, one of them half sprayed)
const grown = "farmMakeFields(); F.fields.forEach((f, i) => { f.crop = f.planned || 'corn'; f.soil = 'seeded'; f.g = 0.3 + 0.2 * i; }); { const f = F.fields[0], n = farmStrips(f, 'spray'); f.op = { key: 'spray', at: Date.now(), n, done: Array.from({ length: Math.floor(n / 2) }, (_, i) => i) }; }";
const CASES = { none: ['', "state.belongings.push({ name: 'A pickup truck', category: 'vehicle' }); { const v = registerVehicle('A pickup truck'); v.x = 420; v.z = -90; v.rotY = 0.6; }"],
  easthalf: ['east', half], east: ['east', grown], westsurvey: ['west', "F.fields = []; Object.keys(F.land).forEach(k => { F.land[k] = 0; }); F.buildings = {};"], westhalf: ['west', half], west: ['west', grown],
  westhe: ['west', grown + "{ const c = farmWorld(60, 90); state.botPos = { ...c }; state.targetPos = { ...c }; }"], westtrip: ['west', grown + "{ const v = state.vehicles.find(q => vehicleTypeFor(q.name).mode === 'land'), P = farmLanePoints()[1]; v.x = P[0]; v.z = P[1]; state.botPos = { x: v.x, z: v.z }; state.riding = v.id; state.ridingMode = 'land'; state.targetPos = farmWorld(30, 14); state.isBusy = true; }"] };
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), errs = [];
  for (const n of (ONLY ? ONLY.split(',') : Object.keys(CASES))) { const [site, more] = CASES[n], p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.on('pageerror', e => errs.push(n + ' ' + e.message));
    await p.addInitScript(() => { localStorage.setItem('kelo-graphics', 'fast'); const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; });
    await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000 }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 10, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    const store = await p.evaluate(async ([site, made, more]) => { decideNextAction = async () => {}; const wait = ms => new Promise(r => setTimeout(r, ms)); await new Function('arg', 'wait', 'return (async () => { ' + (site ? made : '') + more + ' })()')({ site }, wait);
      savePersistentBrainStateNow(); const s = { ...localStorage }; savePersistentBrainStateNow = savePersistentBrainState = () => {}; return s; }, [site, made, more]);
    fs.writeFileSync(`${OUT}/${n}.json`, JSON.stringify(store)); console.log(n, Object.keys(store).length, 'keys', JSON.stringify(store).length, 'bytes'); await p.context().close(); }
  console.log('page errors', errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
})();
