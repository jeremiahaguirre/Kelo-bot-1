// S=<scratch with farm.json> [SITEID=west] [LEGS=porch,range,...] node house-walk.cjs <_site>   He walks by himself from the yard over the porch into every room and out again: where he ends, his floor, how far his body got into anything drawn, what is drawn for a camera outside
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 640, height: 400 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('#')) console.log(m.text()); });   // (each line as it happens)
  const save = JSON.parse(fs.readFileSync(process.env.SAVE || process.env.S + '/farm.json')); await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'low'); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 60000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && farmSite(), null, { timeout: 60000 });
  const r = await p.evaluate(async ([site, legs]) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), F = farmState(); decideNextAction = async () => {}; renderWorld = () => {}; state.isBusy = true; if (site) { const c = FARM_SITE_CANDIDATES.find(s => s.id === site); F.site = { ...c, y: farmSurveySite(c).y }; }
    for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; farm2State().laidOut = true; farmInit3D(); farmRenderBuildings();
    const at = (x, z) => farmInAt('farmhouse', x, z), q0 = at(0, 11); state.riding = null; keloGroup.position.x = q0.x; keloGroup.position.z = q0.z; Object.assign(state.botPos, q0); state.targetPos = { ...q0 }; let inside = false;
    exploreCameraUpdate = () => { const q = inside ? at(0, 1) : at(6, 16), y = farmBuildingMeshes.farmhouse.position.y; camera.position.set(q.x, y + (inside ? 3 : 5), q.z); const t = at(0, 2); controls.target.set(t.x, y + 2, t.z); camera.lookAt(controls.target); return true; };
    farmGlbLoad('farmhouse'); for (let i = 0; i < 80 && !(farmHouse.group && farmHouseOpen()); i++) await wait(250);
    const out = [['open', farmHouseOpen(), 'pieces', farmObstacleList.filter(o => o.house).length, 'rooms drawn, door shut', farmHouse.group && farmHouse.group.visible]]; console.log('# ' + out[0].join(' '));
    const put = () => { state.riding = null; state.botPos = { ...q0 }; state.targetPos = { ...q0 }; keloGroup.position.x = q0.x; keloGroup.position.z = q0.z; }; put(); await wait(600); put();
    for (const [n, x, z] of [['porch', 0, 6.2], ['mudroom sink', 0.7, 3.8], ['kitchen sink', -5.2, 2.2], ['range', -5.2, 0.1], ['bath tub', -5.1, -3.9], ['pantry', -2.35, 3], ['stove', 4.25, 1.1], ['bed', 2.65, -3.5], ['desk', -1.5, -3.6], ['yard', 0, 10]].filter(q => !legs || legs.split(',').includes(q[0]))) {
      const t0 = performance.now(), way = findPath({ ...state.botPos }, at(x, z)), A = farmInLocal('farmhouse', state.botPos, {}); console.log('#   from ' + A.x.toFixed(1) + ',' + A.z.toFixed(1) + ' way ' + (way || []).map(q => { const w = farmInLocal('farmhouse', q, {}); return w.x.toFixed(1) + ',' + w.z.toFixed(1); }).join(' ')); const ok = await farmGo(at(x, z), 14000); await wait(250); inside = n !== 'porch' && n !== 'yard'; const l = farmInLocal('farmhouse', state.botPos, {});
      out.push([n, ok, +Math.hypot(l.x - x, l.z - z).toFixed(2) + ' m off at ' + l.x.toFixed(1) + ',' + l.z.toFixed(1), ((performance.now() - t0) / 1000).toFixed(1) + ' s', 'floor', +((keloFloorAt(state.botPos.x, state.botPos.z) - farmBuildingMeshes.farmhouse.position.y - 0.25) / FARM_U).toFixed(2), 'drawn', farmHouse.group.visible]); console.log('# ' + out[out.length - 1].join(' '));
    }
    return out;
  }, [process.env.SITEID || '', process.env.LEGS || '']);
  console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
