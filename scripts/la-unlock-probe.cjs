// LA is unlocked while he plays: the frames of the next 20 s, and what the ground and the roads look like after it (one number
// for each: the same on two builds = the same land). GL draws are left out.   node scripts/la-unlock-probe.cjs <siteDir> [high|balanced|fast]
const path = require('path'), { serve, boot } = require('./perf-lib.cjs');
const [SITE, LEVEL = 'high'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), { browser, page, errors } = await boot(srv, { level: LEVEL, nodraw: true, seed: 7, settle: 8000 });
  const r = await page.evaluate(async () => {
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    const wait = ms => new Promise(q => setTimeout(q, ms)), log = [], st = window.setTimeout, t0 = () => performance.now();
    await ensureLaLoaded(); await wait(4000);
    window.setTimeout = (f, ms, ...a) => st(() => { const s = t0(); f(...a); const d = t0() - s; if (d > 8) log.push([Math.round(s - from), Math.round(d), String(f).replace(/\s+/g, ' ').slice(0, 50)]); }, ms);
    // (which piece of it takes how long: the longest single step of each)
    const parts = {}, note = (n, ms) => { if (!(parts[n] >= ms)) parts[n] = +ms.toFixed(1); };
    for (const n of ['railBuildProfile', 'railRefreshGround', 'railBuild3D', 'railBridgePreload', 'railBridgeBuild3D', 'refreshRoadSurfaces3D', 'roadSurfaceSteps', 'meadowLaSync', 'siteMeadowTreesLaSync', 'siteRefreshValley', 'siteRefreshMeshSteps', 'roadsGroundMovedSteps', 'roadsCutSteps', 'roadUnderRoad']) {
      const f = window[n]; if (typeof f !== 'function') continue;
      window[n] = function (...a) {
        const s = t0(), r = f.apply(this, a); note(n, t0() - s);
        if (!r || typeof r.next !== 'function') return r;
        const nx = r.next.bind(r); r.next = v => { const q = t0(); try { return nx(v); } finally { note(n, t0() - q); } }; return r;
      };
    }
    const gaps = []; let last = t0(), on = true; const tick = () => { const n = t0(); gaps.push([Math.round(last - from), n - last]); last = n; if (on) requestAnimationFrame(tick); };
    const from = t0(); requestAnimationFrame(tick);
    let shown = null; laSetUnlocked(true, 'test'); railSync(true);
    while (t0() - from < 20000) { await wait(100); if (!shown && railBridgeGroup) shown = Math.round(t0() - from); }
    on = false; window.setTimeout = st;
    const sum = a => { let h = 0; for (let i = 0; i < a.length; i++) h = (Math.imul(h, 31) + Math.round(a[i] * 1000)) | 0; return h; };
    const land = siteValleyMeshes().map(m => m.geometry).map(g => [...['position', 'color', 'normal'].map(k => sum(g.attributes[k].array.subarray(0, g.userData.siteGrid.n * 3))), sum(g.attributes.position.array)].join('/'));
    const road = roadSurfaceMesh.geometry;
    return { parts, shown, frames: gaps.length, long: gaps.filter(g => g[1] >= 50).map(g => g[0] + ':' + Math.round(g[1])), over100: gaps.filter(g => g[1] >= 100).length, worst: Math.round(Math.max(...gaps.map(g => g[1]))), timers: log.sort((a, b) => b[1] - a[1]).slice(0, 8), tiles: land.length, land: sum(land.map(s => s.split('/').reduce((a, b) => a ^ +b, 0))), each: land, road: road.attributes.position.count + ' ' + sum(road.attributes.position.array) };
  });
  if (process.env.OUT) require('fs').writeFileSync(process.env.OUT, JSON.stringify(r.each));
  console.log(path.basename(SITE), LEVEL, 'bridge after', r.shown, 'ms; frames', r.frames, 'worst', r.worst, 'ms, 100 or more', r.over100, '| 50 or more:', r.long.join(' '), '\ntimers', JSON.stringify(r.timers), '\nlongest step', JSON.stringify(r.parts), '\nland', r.tiles, r.land, 'road', r.road, 'errors', errors.length);
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
