// Shared by scripts/perf-areas.cjs and scripts/perf-shots.cjs: serve a built site, start the game, hold the camera on an area.
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2' };
function serve(SITE) {
  const srv = http.createServer((rq, res) => {
    let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}
// opts: browser (one already open), init (a function run in the page before the game), level, nodraw (GL draws only counted), width/height, seed (Math.random seeded)
async function boot(srv, opts = {}) {
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = opts.browser || await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: opts.width || 1280, height: opts.height || 720 } })).newPage();
  if (process.env.CONSOLE) page.on('console', m => { if (m.text().includes(process.env.CONSOLE)) console.log(m.text().slice(0, 200)); });
  const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  if (opts.clock) await page.addInitScript(require('./live-clock.cjs'));   // (its own clock: window.__warp = true for even frames, fast)
  await page.addInitScript(o => {
    try { localStorage.setItem('kelo-graphics', o.level || 'balanced'); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
    if (o.seed) { let s = o.seed >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    window.__nodraw = Boolean(o.nodraw);
    const pr = WebGL2RenderingContext.prototype;
    const count = { drawArrays: a => a[2], drawElements: a => a[1], drawArraysInstanced: a => a[2] * a[3], drawElementsInstanced: a => a[1] * a[4], drawRangeElements: a => a[3] };
    for (const m in count) { const f = pr[m]; pr[m] = function (...a) { if (window.__draw) window.__draw(a[0] === 4 ? count[m](a) / 3 : 0); if (window.__nodraw) return; return f.apply(this, a); }; }
  }, opts);
  if (opts.init) await page.addInitScript(opts.init);
  await page.goto(base + '/index.html', { timeout: 120000, waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 5 && typeof realModelQueue !== 'undefined' && realModelQueue.length === 0 && realModelLoading === 0, null, { timeout: 120000, polling: 250 });
  await page.waitForTimeout(opts.settle || 5000);
  return { browser, page, errors };
}
// The camera stays on the area (the same views as scripts/perf-probe.cjs)
async function holdArea(page, name) {
  return page.evaluate(async name => {
    const C = b => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 });
    let p;
    if (name === 'town') p = { ...C(SITE.town), dist: 26, pitch: 0.45 };
    else if (name === 'workshop') p = { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z, dist: 7, pitch: 0.25 };
    else if (name === 'northyard') p = { ...C(SITE.northYard), dist: 40, pitch: 0.5 };
    else if (name === 'quarry') p = { ...C(SITE.quarry), dist: 40, pitch: 0.5 };
    else if (name === 'la') { await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); laSceneEnter(); p = { x: LA_ORIGIN.x, z: LA_ORIGIN.z, dist: 60, pitch: 0.6 }; }
    window.__hold = { ...p, yaw: 0.7 };
    if (window.__holdInstalled) return p;
    window.__holdInstalled = true;
    const orig = window.exploreCameraUpdate;
    window.exploreCameraUpdate = function (...a) {
      const h = window.__hold;
      if (h) {
        state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now();
        const y = (typeof exploreGroundAt === 'function' ? exploreGroundAt(h.x, h.z) : 0) + 0.4;
        for (const k of ['cur', 'goal']) { if (!exploreCam[k]) exploreCam[k] = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10 }; exploreCam[k].target.set(h.x, y, h.z); exploreCam[k].yaw = h.yaw; exploreCam[k].pitch = h.pitch; exploreCam[k].dist = h.dist; }
        exploreCam.driving = true;
      }
      return orig.apply(this, a);
    };
    return p;
  }, name);
}
module.exports = { serve, boot, holdArea };
