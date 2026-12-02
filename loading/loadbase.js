// Loading baseline: the built site (_site) behind a gzip server like GitHub Pages. For each run:
// bytes on the wire by type, requests, DOMContentLoaded, first frame drawn, playable (Kelo drawn and
// the world's first frames rendered), JS heap, GPU objects, draw calls and triangles.
// SITE=dir GFX=high|fast FORM=desktop|phone NET=none|4g RUNS=n
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const SITE = process.env.SITE, PORT = +process.env.PORT || 8970;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const GZ = new Set(['.html', '.js', '.mjs', '.css', '.json', '.svg', '.hdr', '.md']);
const cache = new Map();
const srv = http.createServer((req, res) => {
  const p = path.join(SITE, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(SITE)) { res.writeHead(403); return res.end(); }
  fs.readFile(p, (err, data) => {
    if (err) { res.writeHead(404); return res.end(); }
    const ext = path.extname(p), h = { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': 'max-age=600' };
    if (GZ.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      if (!cache.has(p)) cache.set(p, zlib.gzipSync(data, { level: 6 }));
      h['Content-Encoding'] = 'gzip'; res.writeHead(200, h); return res.end(cache.get(p));
    }
    res.writeHead(200, h); res.end(data);
  });
});
(async () => {
  await new Promise(r => srv.listen(PORT, r));
  const gfx = process.env.GFX || 'fast', phone = process.env.FORM === 'phone', net = process.env.NET || 'none';
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
  const ctx = await browser.newContext(phone ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(900000);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  // "Fast 4G" (Chrome DevTools preset): 9 Mbit/s down, 1.5 Mbit/s up, 60 ms; a phone also gets a 4x slower CPU
  if (net === '4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 9e6 / 8, uploadThroughput: 1.5e6 / 8 });
  if (phone) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const reqs = new Map(), done = [];
  cdp.on('Network.responseReceived', e => reqs.set(e.requestId, { url: e.response.url, type: e.type, mime: e.response.mimeType }));
  cdp.on('Network.loadingFinished', e => { const r = reqs.get(e.requestId); if (r) done.push({ ...r, bytes: e.encodedDataLength, t: e.timestamp }); });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(g => {
    try { localStorage.setItem('kelo-graphics', g); } catch (e) {}
    // first frame: the first animation frame after three.js has drawn; playable: 30 animation frames later
    // with Kelo and his state in place (the game loop running); worst: the longest frame in the first 20 s
    window.__lb = { firstFrame: null, playable: null, n: 0, last: 0, worst: 0, worstAt: 0, long: [] };
    try { new PerformanceObserver(l => l.getEntries().forEach(e => window.__lb.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => {
      cb(t);
      const L = window.__lb, now = performance.now();
      try {
        if (L.firstFrame === null && typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 0) { L.firstFrame = now; L.last = now; }
        else if (L.firstFrame !== null) {
          L.n++;
          if (now - L.firstFrame < 20000 && now - L.last > L.worst) { L.worst = now - L.last; L.worstAt = now; }
          L.last = now;
          if (L.playable === null && L.n >= 30 && typeof keloGroup !== 'undefined' && keloGroup && typeof state !== 'undefined' && state) L.playable = now;
        }
      } catch (e) {}
    });
  }, gfx);
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u.includes('generativelanguage') || u.includes('anthropic.com')) return route.fulfill({ status: 500, body: '{}' });
    if (u.startsWith(`http://localhost:${PORT}`)) return route.continue();
    return route.fulfill({ status: 404, body: '' });
  });
  if (process.env.PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  const t0 = Date.now();
  await page.goto(`http://localhost:${PORT}/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__lb && window.__lb.playable !== null, null, { timeout: 900000 });
  await page.waitForTimeout(8000);
  let prof = null;
  if (process.env.PROFILE) {
    const { profile } = await cdp.send('Profiler.stop');
    // self time per function (and per script file), top 25
    const dt = profile.timeDeltas, self = new Map(), byFile = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n]));
    const count = new Map(); profile.samples.forEach((id, i) => count.set(id, (count.get(id) || 0) + (dt[i] || 0)));
    count.forEach((us, id) => { const n = byId.get(id), cf = n.callFrame; const k = `${cf.functionName || '(anon)'} ${cf.url.split('/').pop()}:${cf.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + us); const f = cf.url.split('/').pop() || cf.functionName; byFile.set(f, (byFile.get(f) || 0) + us); });
    const top = m => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [k, Math.round(v / 1000)]);
    prof = { functions: top(self), files: top(byFile).slice(0, 10) };
  }
  const m = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] || {};
    const i = renderer.info;
    return { dcl: Math.round(nav.domContentLoadedEventEnd || 0), load: Math.round(nav.loadEventEnd || 0), firstFrame: Math.round(__lb.firstFrame), playable: Math.round(__lb.playable), worstFrame: Math.round(__lb.worst), worstAt: Math.round(__lb.worstAt),
      heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null,
      gpu: { geometries: i.memory.geometries, textures: i.memory.textures, programs: (i.programs || []).length },
      calls: i.render.calls, tris: i.render.triangles, longBeforeFirst: __lb.long.filter(l => l[0] < __lb.firstFrame).reduce((a, l) => a + l[1], 0), longAfter: __lb.long.filter(l => l[0] >= __lb.firstFrame).reduce((a, l) => a + l[1], 0), longTop: __lb.long.slice().sort((a, b) => b[1] - a[1]).slice(0, 6) };
  });
  const byType = {};
  let total = 0;
  done.forEach(d => { const k = d.type || d.mime; byType[k] = byType[k] || { n: 0, kB: 0 }; byType[k].n++; byType[k].kB += d.bytes / 1024; total += d.bytes; });
  Object.values(byType).forEach(v => { v.kB = Math.round(v.kB); });
  const big = done.slice().sort((a, b) => b.bytes - a.bytes).slice(0, 8).map(d => [d.url.replace(`http://localhost:${PORT}/`, ''), Math.round(d.bytes / 1024)]);
  console.log('LB', JSON.stringify({ gfx, form: phone ? 'phone' : 'desktop', net, requests: done.length, totalMB: +(total / 1048576).toFixed(2), wallMs: Date.now() - t0, ...m, byType, big, errors: errors.length }));
  if (prof) fs.writeFileSync(process.env.PROFOUT || '/dev/null', JSON.stringify(prof, null, 1));
  await browser.close(); srv.close();
})();
