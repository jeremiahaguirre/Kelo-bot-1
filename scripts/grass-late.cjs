// Does the grass round the camera come late? The same scripted views (walking, running, turning round quickly, driving) on one build after the other:
//   node scripts/grass-late.cjs --sites before=<site>,after=_site [--level high|balanced|fast] [--fps 60] [--at x,z] [--pics dir] [--size 640x360]
// Prints for each: how far the view got from the middle of the grass that lies there (stale), and how far one patch lay from the one before it (step: a
// tuft can appear no deeper inside the patch's edge than that), both in units and in parts of the patch's radius. --pics: a picture at the worst moment of each and just after.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), { serve, levelOf } = require('./perf-lib.cjs'), { CLOCK } = require('./clock-honest.cjs');
const A = { level: 'high', fps: '60', size: '640x360' }; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].slice(2)] = process.argv[i + 1]; levelOf(A.level);
const [W, H] = A.size.split('x').map(Number);
const run = async (b, name, site) => {
  const srv = await serve(path.resolve(site)), base = `http://127.0.0.1:${srv.address().port}`, page = await (await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' })).newPage(); page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' }))); await page.addInitScript(CLOCK, 7); await page.addInitScript(l => localStorage.setItem('kelo-graphics', l), A.level); await page.goto(base + '/index.html', { timeout: 180000, waitUntil: 'load' });
  const out = await page.evaluate(async ({ fps, at, level }) => {
    const C = window.__clock; window.alert = () => {}; const RW = renderWorld; renderWorld = () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; await C.idle(); decideNextAction = async () => {}; runAutonomousLifeTick = () => {};
    ensureCalendar().startDayOfYear = (ensureCalendar().startDayOfYear + 200 - worldNow().dayOfYear + DAYS_PER_YEAR) % DAYS_PER_YEAR; ensureCalendar().epoch -= ((10 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS;
    while (C.now < 30000) await C.go(50);
    const real = updateGrassTufts, job = () => (typeof scatGrassJob !== 'undefined' && scatGrassJob.x < 1e8 ? scatGrassJob : grassState), view = window.__view = { x: 0, z: 0, a: 0, d: 7, h: 3.2 };
    const set = () => { const y = getAnalyticalGroundHeight(view.x, view.z); camera.position.set(view.x - Math.sin(view.a) * view.d, y + view.h, view.z - Math.cos(view.a) * view.d); camera.position.y = Math.max(camera.position.y, getAnalyticalGroundHeight(camera.position.x, camera.position.z) + 1.2); controls.target.set(view.x, y + 1.2, view.z); camera.lookAt(controls.target); camera.updateMatrixWorld(true); };
    updateGrassTufts = () => { const p = camera.position.clone(), q = camera.quaternion.clone(), t = controls.target.clone(); set(); real(); camera.position.copy(p); camera.quaternion.copy(q); controls.target.copy(t); camera.updateMatrixWorld(true); };
    window.__shot = () => { const kelo = keloGroup.visible; keloGroup.visible = false; set(); RW(); keloGroup.visible = kelo; return renderer.domElement.toDataURL('image/jpeg', 0.9); };
    // the thickest grass of the valley with room for a straight run of 60
    const R = graphics().grassRadius; let best = null; if (at) best = { x: at[0], z: at[1], n: 0 }; else for (let x = -60; x <= 200; x += 13) for (let z = -160; z <= 60; z += 13) { let n = 0; for (const o of [0, 15, 30, 45]) { Object.assign(view, { x: x + o, z, a: Math.PI / 2 }); grassState.x = 1e9; if (typeof scatGrassJob !== 'undefined') Object.assign(scatGrassJob, { steps: null, x: 1e9 }); set(); real(); n += Math.min(grassTufts.count, 1e5); } if (!best || n > best.n) best = { x, z, n }; }
    const MOVES = { walk: { v: 2.4 }, run: { v: 6 }, turn: { v: 2.4, turn: 6 }, 'stand and turn': { v: 0, turn: 6 }, drive: { v: 14, d: 12, h: 5 }, 'drive fast': { v: 25, d: 14, h: 5.5 } }, res = {}; const dt = 1 / fps;
    window.__play = async (m, stop) => {   // (stop: the frame to stop at, for a picture)
      const M = MOVES[m]; Object.assign(view, { x: best.x, z: best.z, a: Math.PI / 2, d: M.d || 7, h: M.h || 3.2 }); grassState.x = 1e9; if (typeof scatGrassJob !== 'undefined') Object.assign(scatGrassJob, { steps: null, x: 1e9, z: 1e9 }); C.honest = true; C.base = C.real();
      for (let i = 0; i < 30; i++) await C.go(1000 * dt); const secs = Math.min(8, 60 / Math.max(M.v, 0.1)), o = { stale: 0, step: 0, n: 0, tufts: 0, frames: 0, longest: 0 }; let was = [job().x, job().z], began = 0;
      for (let f = 0; f < secs / dt; f++) { view.x += M.v * dt; if (M.turn) view.a = Math.PI / 2 + Math.PI * 0.5 * (1 - Math.cos(f * dt * M.turn / 1.5)); await C.go(1000 * dt); const tx = view.x - Math.sin(view.a) * view.d * 0.4, tz = view.z - Math.cos(view.a) * view.d * 0.4, s = Math.hypot(tx - job().x, tz - job().z), now = [job().x, job().z];
        if (typeof scatGrassJob !== 'undefined' && scatGrassJob.steps) began++; else { o.longest = Math.max(o.longest, began); began = 0; }
        if (s > o.stale) { o.stale = s; o.at = f; } if (now[0] !== was[0] || now[1] !== was[1]) { const p = Math.hypot(now[0] - was[0], now[1] - was[1]); if (p > o.step) { o.step = p; o.stepAt = f; } o.n++; was = now; } o.tufts = Math.max(o.tufts, grassTufts.count); o.frames++; if (f === stop) break; }
      C.honest = false; return o; };
    for (const m in MOVES) res[m] = await __play(m); return { R, best, res };
  }, { fps: +A.fps, at: A.at && A.at.split(',').map(Number) });
  console.log(`== ${name} ${A.level}, ${A.fps} fps, radius ${out.R}, at ${out.best.x},${out.best.z}`);
  for (const [m, o] of Object.entries(out.res)) console.log(`  ${m}: stale ${o.stale.toFixed(1)} (${(o.stale / out.R).toFixed(2)} R) at frame ${o.at}, step ${o.step.toFixed(1)} (${(o.step / out.R).toFixed(2)} R), ${o.n} patches, ${o.longest} frames the longest, tufts ${o.tufts}`);
  if (A.pics) { fs.mkdirSync(A.pics, { recursive: true }); for (const [m, o] of Object.entries(out.res)) for (const [k, f] of [['worst', A.frames ? +A.frames : o.at], ['later', o.stepAt || o.at]]) { const u = await page.evaluate(async ([m, f]) => { await __play(m, f); return __shot(); }, [m, f]); fs.writeFileSync(path.join(A.pics, `${m.replace(/ /g, '-')}-${k}-${name}-${A.level}.jpg`), Buffer.from(u.split(',')[1], 'base64')); } }
  await page.context().close(); srv.close(); return out;
};
(async () => { const b = await chromium.launch(); let at = A.at; for (const s of A.sites.split(',')) { const [n, d] = s.split('='), o = await run(b, n, d); if (!at) A.at = at = `${o.best.x},${o.best.z}`; } await b.close(); })().catch(e => { console.error(String(e.stack || e).slice(0, 1200)); process.exit(3); });
