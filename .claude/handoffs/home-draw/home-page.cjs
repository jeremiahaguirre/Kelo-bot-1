// Home in a real browser for the two tools beside it: opens a build, puts the lens to a place, lets the game settle (its joining of things takes some 12 s), then stands still
const path = require('path'), ROOT = path.resolve(__dirname, '../../..'), { chromium } = require('playwright'), { serve, levelOf, glCounts } = require(ROOT + '/scripts/perf-lib.cjs');
// (js in the page: the lens [x,y,z, to x,y,z], y over the ground there; or a floor of a building, seen by a visitor)
const PLACES = {
  town: 'eye(16,9,22, -4,2,-8)', street: 'eye(-30,4,-6, 10,2,-12)', above: 'eye(0,32,62, 0,0,-6)', yard: 'eye(76,9,18, 53,3,-8)', shop: "floor('f1')", shop2: "floor('f2')", shop3: "floor('f3')", hangar: "floor('hangar')",
  north: "floor('n1')", north2: "floor('n2')", north3: "floor('n3')", north4: "floor('n4')", hall: "floor('hall')", northyard: 'eye(98,16,-92, 50,2,-130)', farmyard: "(() => { const B = scene.getObjectByName('farmBuilding:barn') || (() => { let q; scene.traverse(o => { if (!q && /^farmBuilding:/.test(o.name)) q = o; }); return q; })(), v = B.getWorldPosition(new THREE.Vector3()); eye(v.x + 34, 10, v.z + 38, v.x - 6, 3, v.z - 8); })()",
  plaza: 'eye(5,3,7, -2,0,-3)', road: 'eye(-14,2.2,-4, 4,0.2,-10)', shore: 'eye(-6,2.5,14, 12,0,24)', farm: 'eye(SITE.farmSites[0].minX+40,10,SITE.farmSites[0].maxZ-30, SITE.farmSites[0].minX+150,2,SITE.farmSites[0].maxZ-170)',
  quarry: 'eye(-150,14,-172, -240,4,-260)', beach: 'eye(-22,5,20, 30,1,4)', woods: 'eye(-222,4,-20, -300,5,-90)', airfield: 'eye(10,6,-168, 0,3,-400)', plants: 'eye(128,10,-14, 200,6,-60)', high: 'eye(-60,140,120, 40,0,-60)' };
const wait = ms => new Promise(r => setTimeout(r, ms));
async function open(site, LEVEL) {
  levelOf(LEVEL);
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: +(process.env.W || 960), height: +(process.env.H || 540) } }), errors = [];
  page.on('pageerror', e => errors.push(e.message)); await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(glCounts, { nodraw: false }); await page.addInitScript(g => {
    localStorage.setItem('kelo-graphics', g); localStorage.setItem('kelo1_perf_level', 'high'); let s = 7; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const raf = window.requestAnimationFrame.bind(window); let kept = []; window.__still = false;
    window.requestAnimationFrame = f => { if (!window.__still) return raf(f); kept.push(f); return 0; }; window.__stand = on => { window.__still = on; if (!on) kept.splice(0).forEach(f => raf(f)); };
  }, LEVEL);
  await page.goto(base + '/'); await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5, null, { timeout: 120000, polling: 250 });
  await page.evaluate(([h, doy, rain]) => {
    window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false; state.isBusy = state.isPracticing = true;
    window.__h = h; ensureCalendar().startDayOfYear = doy; const wn = worldNow; worldNow = function () { return { ...wn.apply(this, arguments), hour: window.__h, isNight: window.__h < 6 || window.__h > 20.5 }; }; rainOverride = rain;
    window.__rw = renderWorld; renderWorld = () => { window.__nodraw = window.__settling; try { window.__rw(); } finally { window.__nodraw = false; } }; window.__ecu = exploreCameraUpdate; window.__eye = null;
    exploreCameraUpdate = function () { const e = window.__eye; if (!e) return window.__ecu.apply(this, arguments); camera.fov = 50; camera.position.set(e[0], e[1], e[2]); controls.target.set(e[3], e[4], e[5]); camera.lookAt(controls.target); camera.updateProjectionMatrix(); return true; };
    window.eye = (x, y, z, a, b, c) => { if (shopVisit.on) shopVisitExit(); state.cameraMode = 'explore'; const g = (u, v) => getAnalyticalGroundHeight(u, v); window.__eye = [x, g(x, z) + y, z, a, g(a, c) + b, c]; };
    window.floor = k => { window.__eye = null; shopVisitStart(k); };
    window.__shoot = () => { camera.updateMatrixWorld(true); const g = renderer.getContext(), b = new Uint8Array(4), t = performance.now(); __rw(); renderer.setRenderTarget(null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return performance.now() - t; };
  }, [+(process.env.HOUR || 11), +(process.env.DOY || 180), process.env.RAIN ? true : false]);
  await wait(9000);
  // GROWN=1: the farm all built and sown, the quarry at work (scripts/all-jobs-list.cjs). SETUP: a line of the page's own language, run once
  if (process.env.GROWN) { const L = require(ROOT + '/scripts/all-jobs-list.cjs'); await page.evaluate('window.__prepare = ' + L.prepare.toString() + '; 0'); await page.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), go = (x, z) => { state.botPos = { x, z }; state.targetPos = { x, z }; }; window.__settling = true; for (const k of ['farm', 'quarry']) await __prepare(k, wait, go, {}); await wait(3000); }); }
  if (process.env.SETUP) await page.evaluate(process.env.SETUP);
  return { site, srv, browser, page, errors };
}
async function to(p, js) {
  await p.page.evaluate(s => { __stand(false); window.__settling = true; (0, eval)(s); }, js);
  await p.page.waitForFunction(f => renderer.info.render.frame > f, await p.page.evaluate(() => renderer.info.render.frame) + 20, { timeout: 60000 }); await wait(+(process.env.SETTLE || 15000)); return p.page.evaluate(() => { __stand(true); window.__settling = false; renderer.shadowMap.needsUpdate = true; renderer.info.autoReset = false; for (let i = 0; i < 3; i++) { renderer.info.reset(); __shoot(); } const r = renderer.info.render, o = [r.calls, r.triangles, camera.position.toArray().map(v => v.toFixed(1)).join()]; renderer.info.autoReset = true; return o; });
}
module.exports = { open, to, wait, PLACES, ROOT };
