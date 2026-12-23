// BUG-256: how far his hands (and feet: only the most, in cm) go in one frame, seen from his own body (turned and set where he is), while he walks from machine to machine in the Workshop and stops.
// The checker's clock (scripts/solid-check.cjs), 1/60 s a frame, no picture: every build gets the same walk.   node scripts/arm-jumps.cjs <site> [least cm=6] [building=shop] [stops=10]
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs');
const [SITE, LEAST = '6', BUILDING = 'shop', STOPS = '10'] = process.argv.slice(2);
(async () => {
  const srv = await serve(path.resolve(SITE)), base = `http://127.0.0.1:${srv.address().port}`, browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 320, height: 180 }, serviceWorkers: 'block' })).newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await page.addInitScript(CLOCK, 7); await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  const out = await page.evaluate(async ([least, building, stops]) => {
    const C = window.__clock; window.alert = () => {}; decideNextAction = async () => {}; getStuckInSnow = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    window.renderWorld = renderWorld = () => {}; const hold = () => { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; };
    await C.idle(); let R = null; while (C.now < 60000) { hold(); await C.go(50); if (typeof renderer !== 'undefined' && renderer && renderer !== R) { R = renderer; R.render = () => { R.info.render.frame++; }; R.compile = () => new Set(); R.compileAsync = async () => {}; } }
    buildWorkshop3D(); const s = workshopSite(), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos };
    const keys = Object.values(WORKSHOP_MACHINES).filter(d => d.at && (d.building || 'shop') === building && (d.floor || 1) === 1).map(d => d.key).sort().slice(0, stops); let at = 'on the way', done = false;
    (async () => { for (let i = 0; i < keys.length; i += 5) await goIntoWorkshop({ title: 'A look round', stops: keys.slice(i, i + 5).map(key => ({ key, floor: 1, act: async () => { at = 'at ' + key; await new Promise(r => setTimeout(r, 1500)); at = 'from ' + key; return true; } })) }); })().then(() => { done = true; }, e => { done = String(e && e.message || e); });
    const v = new THREE.Vector3(), row = [], was = {}; let n = 0, wasWalk = false, since = 0, frames = 0; const max = { walking: 0, stopping: 0, standing: 0 }, feet = { walking: 0, stopping: 0, standing: 0 };
    while (!done && frames < 24000) { hold(); await C.go(1000 / 60); frames++; keloGroup.updateWorldMatrix(true, true);
      const T = indoorTrip, walk = Boolean(T.active ? T.path && T.path.length : keloSim.walking); since = walk === wasWalk ? since + 1 : 0; wasWalk = walk; const what = walk ? 'walking' : since < 60 ? 'stopping' : 'standing';
      for (const [k, h] of [['left', keloLeftHand], ['right', keloRightHand], ['footL', keloLeftFoot], ['footR', keloRightFoot]]) { h.getWorldPosition(v); keloGroup.worldToLocal(v); const p = was[k]; if (p) { const cm = Math.hypot(v.x - p.x, v.y - p.y, v.z - p.z) * keloGroup.scale.x * 100; const foot = k[0] === 'f', M = foot ? feet : max; M[what] = Math.max(M[what], cm); if (cm > least && !foot) { n++; if (row.length < 40) row.push(`${(frames / 60).toFixed(2)} s ${k} ${cm.toFixed(1)} cm, ${what} ${since} fr, ${at}, ${keloAnim.mode}${T.active && T.pose ? '/' + T.pose : ''}, step ${keloSim && keloSim.speed ? keloSim.speed.toFixed(2) : ''}`); } } was[k] = v.clone(); } }
    return { done, keys: keys.length, seconds: Math.round(frames / 60), jumps: n, max: Object.fromEntries(Object.entries(max).map(([k, q]) => [k, +q.toFixed(1)])), feet: Object.fromEntries(Object.entries(feet).map(([k, q]) => [k, +q.toFixed(1)])), row };
  }, [+LEAST, BUILDING, +STOPS]);
  console.log(SITE, JSON.stringify({ ...out, row: undefined }), 'page errors', errors.length, errors[0] || ''); out.row.forEach(r => console.log('  ' + r));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
