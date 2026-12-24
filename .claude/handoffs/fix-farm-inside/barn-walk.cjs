// S=<scratch with farm.json> [SITEID=west] [LEGS=0,1,2: those only] node barn-walk.cjs <_site>   He walks into the big barn, by the game's own walking: to the feed alley, a cow alley, a stall,
// the calving pen, the north bay and out by the north door; where he got to, how long, the floor under him; and a machine's way from door to door stays outside
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(path.resolve(process.argv[2])), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 960, height: 540 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.text().startsWith('LEG ')) console.log(m.text()); });
  const save = JSON.parse(fs.readFileSync(process.env.S + '/farm.json')); await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'low'); }, save);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof farmSite === 'function' && farmSite(), null, { timeout: 120000 });
  const out = await p.evaluate(async ({ west, legs }) => {
    const wait = ms => new Promise(r => setTimeout(r, ms)); decideNextAction = async () => {}; renderWorld = () => {}; state.isBusy = true; const F = farmState(), X = farm2State();
    if (west) { const c = FARM_SITE_CANDIDATES.find(q => q.id === 'west'); F.site = { ...c, y: farmSurveySite(c).y }; }
    for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.herdOut = true; farmInit3D(); farmRenderBuildings(); farmBuildingObstacles();
    const put = (x, z) => { const q = farmInAt('barn', x, z); state.riding = null; state.botPos = { ...q }; state.targetPos = { ...q }; keloGroup.position.x = q.x; keloGroup.position.z = q.z; }; put(0, 21);
    for (let i = 0; i < 100 && !(farmIn.group && farmBuildingMeshes.stalls && farmBuildingMeshes.stalls.userData.glb); i++) { await wait(200); farmRenderBuildings(); } await wait(1500);
    const T1 = performance.now();
    console.log('LEG ready after ' + (T1 / 1000).toFixed(1) + ' s, inside ' + Boolean(farmIn.group)); const F0 = solid.frames, res = [], L = { x: 0, z: 0 };
    for (const [name, x, z] of [['feed alley', 0, 4], ['cow alley', 4.45, 6.5], ['stall', 6.9, 5.625], ['calving pen', -5.5, -4], ['north bay', 3.5, -11], ['out by the north door', 0, -19]].filter((_, i) => !legs || legs.includes(i))) {
      const g = farmInAt('barn', x, z), t0 = performance.now(), ok = await farmGo(g, 14000); farmInLocal('barn', state.botPos, L);
      console.log('LEG ' + [name, ok, 'at ' + L.x.toFixed(2) + ',' + L.z.toFixed(2), ((performance.now() - t0) / 1000).toFixed(1) + ' s', 'floor ' + (keloFloorAt(state.botPos.x, state.botPos.z) - farmBuildingMeshes.barn.position.y - 0.25).toFixed(2), 'frames ' + (solid.frames - F0), 'body ' + (keloGroup.position.y - farmBuildingMeshes.barn.position.y - 0.25).toFixed(2)].join(' | '));
    }
    const a = farmInAt('barn', 0, 20), c = farmInAt('barn', 0, -20), keep = worldObstacles; let way; worldObstacles = drvGrown(worldObstacles, a, c, 1.2); try { way = findPath(a, c); } finally { worldObstacles = keep; }
    let through = 0; [a, ...way].forEach((q, i, A) => { if (!i) return; const o = A[i - 1]; for (let k = 0; k <= 20; k++) { farmInLocal('barn', { x: o.x + (q.x - o.x) * k / 20, z: o.z + (q.z - o.z) * k / 20 }, L); if (Math.abs(L.x) < 9 && Math.abs(L.z) < 15) through++; } });
    return { res, open: typeof farmBarnOpen === 'function' && farmBarnOpen(), pieces: worldObstacles.filter(o => o.barn).length, machineInside: through };
  }, { west: process.env.SITEID === 'west', legs: process.env.LEGS ? process.env.LEGS.split(',').map(Number) : null });
  console.log('open', out.open, 'pieces', out.pieces, 'machine way inside', out.machineInside, 'errors', errs.length, errs.slice(0, 2));
  await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
