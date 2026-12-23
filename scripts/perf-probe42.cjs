// Freeze probe: load timings + long frames during free-will play, matched to CPU-profile samples.
//   Usage: npm run build:site, then node scripts/perf-probe.cjs _site <outDir> [playMs] [graphics|-] [chunkMs]. MODE=nodraw (default) skips GL draws (headless draws on the CPU); TINY=0 keeps the real drawing buffer. JS ms are a lower bound; GPU time is not measured.
// PLAY_SCRIPT=file runs it in the page as play starts (scripts/perf-busy-session.js; scripts/play-events.js with PLAY_SET); SETTLE_MS caps the wait after loading.
//   node freeze-probe.cjs <siteDir> <outDir> [playMs] [graphics|-] [chunkMs]
const path = require('path'), fs = require('fs'), http = require('http');
const { createRequire } = require('module');
const MODE = process.env.MODE || 'nodraw';
const ONLY = process.env.ONLY || '';   // load: stop 45 s after the world appears; play: no areas, no hidden-tab check
const req = createRequire(path.join(__dirname, '../package.json'));
let playwright; try { playwright = req('playwright'); } catch (e) { playwright = require(require.resolve('playwright', { paths: ['/usr/lib/node_modules', '/usr/local/lib/node_modules'] })); }
const { SourceMapConsumer } = req('source-map-js');

const SITE = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
const PLAY_MS = Number(process.argv[4] || 660000), GRAPHICS = process.argv[5] && process.argv[5] !== '-' ? process.argv[5] : null;
const CHUNK_MS = Number(process.argv[6] || 60000), LONG = 100;
fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.hdr': 'application/octet-stream', '.map': 'application/json' };
function serve() {
  const srv = http.createServer((rq, res) => {
    let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(SITE, p);
    if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// ---------- in-page probe (before any game script) ----------
function initProbe(cfg) {
  try { localStorage.setItem('kelo-graphics', cfg.graphics); localStorage.setItem('kelo1_perf_level', 'high'); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
  const P = window.__fp = { frames: 0, long: [], lt: [], ev: [], calib: [], marks: [], firstRaf: null, sumDt: 0, dts: [], mode: cfg.mode };
  const pnow = () => performance.now();
  window.__keloCalib = function __keloCalib() { const s = pnow(); while (pnow() - s < 25) {} P.calib.push(s); P.marks.push(s); };
  window.__keloCalib();
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) P.lt.push({ s: +e.startTime.toFixed(1), d: +e.duration.toFixed(1) }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  P.rc = { n: 0, ms: 0, frameN: 0, frameMs: 0, maxN: 0, maxMs: 0, by: {}, hist: {} };
  P.steps = {}; P.lamps = [];
  P.renders = 0;
  // --- GL: draws become no-ops (SwiftShader can't draw a frame in under ~2 s); everything else runs; time the blocking calls
  P.nodraw = cfg.mode === 'nodraw';
  P.gl = {}; P.glFrame = {};
  const DRAW = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'];
  const TIMED = ['linkProgram', 'compileShader', 'getProgramInfoLog', 'getShaderInfoLog', 'getProgramParameter', 'getShaderParameter', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'generateMipmap', 'bufferData', 'bufferSubData', 'readPixels', 'getError', 'clientWaitSync', 'finish'];
  const glNote = (k, d) => { const g = P.gl[k] || (P.gl[k] = { n: 0, ms: 0, max: 0 }); g.n++; g.ms += d; if (d > g.max) g.max = d; P.glFrame[k] = (P.glFrame[k] || 0) + d; };
  [window.WebGL2RenderingContext, window.WebGLRenderingContext].forEach(C => {
    if (!C) return; const pr = C.prototype;
    DRAW.forEach(m => { const f = pr[m]; if (!f) return; pr[m] = function (...a) { if (P.nodraw && !P.allowDraw) { P.drawsSkipped = (P.drawsSkipped || 0) + 1; return; } return f.apply(this, a); }; });
    TIMED.forEach(m => { const f = pr[m]; if (!f) return; pr[m] = function (...a) { const s = pnow(); try { return f.apply(this, a); } finally { glNote(m, pnow() - s); } }; });
    const ge = pr.getExtension; pr.getExtension = function (name) { const x = ge.call(this, name); if (x && /multi_draw/i.test(name) && !x.__p) { Object.keys(Object.getPrototypeOf(x)).concat(Object.keys(x)).forEach(m => { if (/^multiDraw/.test(m) && typeof x[m] === 'function') { const f = x[m].bind(x); x[m] = (...a) => (P.nodraw && !P.allowDraw ? undefined : f(...a)); } }); x.__p = true; } return x; };
  });
  // --- hidden tab emulation: rAF held back and document.hidden true while P.hidden
  P.hidden = false; P.rafQ = [];
  const raf0 = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (P.hidden) { P.rafQ.push(cb); return 0; } return raf0(cb); };
  try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => P.hidden }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (P.hidden ? 'hidden' : 'visible') }); } catch (e) {}
  P.setHidden = (h) => { P.hidden = h; document.dispatchEvent(new Event('visibilitychange')); if (!h) { const q = P.rafQ; P.rafQ = []; q.forEach(cb => raf0(cb)); } };
  // --- timers: label by where they were registered; time every callback; per-frame totals
  P.tm = {}; P.tmFrame = { n: 0, ms: 0 }; P.tmRecent = []; P.tmHist = {};
  let stackCaps = 0;
  const labelOf = (fn, kind) => {
    let where = '';
    if (kind === 'interval' || stackCaps < 30000) { stackCaps++; const L = (new Error().stack || '').split('\n').slice(2, 6).map(x => x.trim().replace(/^at /, '')); where = L.find(x => !/perfEvery|<anonymous>|__fp/.test(x)) || L[0] || ''; }
    return kind + ':' + (fn.name || 'anon') + ' @' + where;
  };
  const wrapT = (orig, kind) => function (fn, ms, ...rest) {
    if (typeof fn !== 'function') return orig.call(this, fn, ms, ...rest);
    const label = labelOf(fn, kind) + (kind === 'interval' ? ' every ' + ms : '');
    return orig.call(this, function (...a) {
      const s = pnow(); try { return fn.apply(this, a); } finally {
        const d = pnow() - s; const t = P.tm[label] || (P.tm[label] = { n: 0, ms: 0, max: 0 }); t.n++; t.ms += d; if (d > t.max) t.max = d;
        P.tmFrame.n++; P.tmFrame.ms += d; if (d >= 2) { P.tmRecent.push({ l: label, s, d }); if (P.tmRecent.length > 400) P.tmRecent.splice(0, 200); }
      }
    }, ms, ...rest);
  };
  window.setTimeout = wrapT(window.setTimeout, 'timeout');
  window.setInterval = wrapT(window.setInterval, 'interval');
  const patch = setInterval(() => {
    try {
      if (typeof renderer === 'undefined' || !renderer || renderer.__patched) return;
      const orig = renderer.render.bind(renderer);
      renderer.render = function (sc, cam) { P.renders++; return orig(sc, cam); };
      renderer.__patched = true;
      const R = THREE.Raycaster.prototype;
      ['intersectObject', 'intersectObjects'].forEach(m => { const f = R[m]; R[m] = function (...a) { const s = pnow(); try { return f.apply(this, a); } finally { const d = pnow() - s; const rc = P.rc; rc.n++; rc.ms += d; rc.frameN++; rc.frameMs += d; const st = (new Error().stack || '').split('\n')[2] || ''; const k = st.trim().replace(/^at /, ''); const b = rc.by[k] || (rc.by[k] = { n: 0, ms: 0, max: 0, rec: 0, objs: 0 }); b.n++; b.ms += d; b.max = Math.max(b.max, d); b.rec += a[1] !== false ? 1 : 0; b.objs = Array.isArray(a[0]) ? a[0].length : 1; } }; });
      clearInterval(patch);
    } catch (e) {}
  }, 5);
  let last = null, info0 = null;
  P.snap = () => {
    const o = {};
    try { o.mood = state.moodTitle; o.tag = state.autonomyTag; o.place = typeof currentPlaceLabel === 'function' ? String(currentPlaceLabel()).slice(0, 60) : ''; o.sleep = !!state.isSleeping; o.busy = !!state.isBusy; o.walk = !!state.isWalking; o.ride = state.riding ? String(state.riding.name || state.riding.type || state.riding).slice(0, 30) : ''; } catch (e) {}
    return o;
  };
  const r2 = m => renderer.properties.get(m).currentProgram;
  P.areaInfo = null;   // when set: per-frame deltas of renderer.info (autoReset off)
  const tick = ts => {
    let r = null; try { r = renderer.info; } catch (e) {}
    // (every lamp more than the shaders are made for makes all of them anew, js/shaderwarm.js steadyLights: which lamps were on then)
    try { const L = steadyLights, k = L.want.point + ',' + L.want.spot; if (P.lampKey !== undefined && P.lampKey !== k) P.lamps.push({ at: Math.round(ts), from: P.lampKey, to: k, on: L.known.filter(l => steadyLightsCounted(l, camera)).map(l => { const c = []; for (let q = l; q && q !== scene; q = q.parent) c.unshift(q.name || q.userData.kind || q.type); return c.join('>').slice(-60) + ' ' + l.intensity.toFixed(1); }) }); P.lampKey = k; } catch (e) {}
    const info = r ? { p: r.programs ? r.programs.length : 0, t: r.memory.textures, g: r.memory.geometries, c: r.render.calls, tr: r.render.triangles } : null;
    if (last !== null) {
      const dt = ts - last;
      P.frames++; P.sumDt += dt;
      if (P.dts.length < 200000) P.dts.push(+dt.toFixed(1));
      if (P.areaInfo && info && info0 && r && !r.autoReset) P.areaInfo.push({ calls: info.c - info0.c, tris: info.tr - info0.tr, dt });
      if (dt > 42) {
        const e = { from: +last.toFixed(1), to: +ts.toFixed(1), dt: +dt.toFixed(1), a: P.snap() };
        if (info && info0) { e.dProg = info.p - info0.p; e.dTex = info.t - info0.t; e.dGeo = info.g - info0.g; }
        try { e.steps = keloSim.steps; } catch (x) {}
        e.rc = { n: P.rc.frameN, ms: +P.rc.frameMs.toFixed(1) };
        e.gl = Object.fromEntries(Object.entries(P.glFrame).filter(([, v]) => v > 1).map(([k, v]) => [k, +v.toFixed(1)]));
        e.timers = { n: P.tmFrame.n, ms: +P.tmFrame.ms.toFixed(1), top: P.tmRecent.filter(x => x.s >= last - 1 && x.s < ts).sort((a, b) => b.d - a.d).slice(0, 6).map(x => [x.l, +x.d.toFixed(1)]) };
        // (the new shaders by name: a material that uses each, and where it hangs)
        if (e.dProg > 0) { const L = r.programs.slice(-e.dProg); e.newProg = L.map(p => { let at = '?'; scene.traverse(o => { if (at !== '?' || !o.material) return; for (const m of [].concat(o.material)) if (r2(m) === p) { const c = []; for (let q = o; q && q !== scene; q = q.parent) c.unshift(q.name || q.userData.kind || q.type); at = (o.visible ? '' : 'hidden ') + m.type + '/' + (m.name || '') + (m.transparent ? ' transparent' : '') + ' v' + m.version + ' ' + c.join('>').slice(-90); break; } }); return p.name + ' ' + at; }); }
        P.long.push(e);
      }
    } else P.firstRaf = ts;
    { const rc = P.rc; rc.maxN = Math.max(rc.maxN, rc.frameN); rc.maxMs = Math.max(rc.maxMs, rc.frameMs); const hb = rc.frameN === 0 ? '0' : rc.frameN <= 5 ? '1-5' : rc.frameN <= 20 ? '6-20' : rc.frameN <= 100 ? '21-100' : '>100'; rc.hist[hb] = (rc.hist[hb] || 0) + 1; rc.frameN = 0; rc.frameMs = 0; }
    { const n = P.tmFrame.n, hb = n === 0 ? '0' : n <= 2 ? '1-2' : n <= 5 ? '3-5' : n <= 10 ? '6-10' : '>10'; P.tmHist[hb] = (P.tmHist[hb] || 0) + 1; P.tmFrame = { n: 0, ms: 0 }; }
    P.glFrame = {};
    try { const st = keloSim.steps; P.steps[st] = (P.steps[st] || 0) + 1; } catch (e) {}
    last = ts; info0 = info;
    raf0(tick);
  };
  raf0(tick);
}

// ---------- wrappers installed once the game is up ----------
function installWraps() {
  const P = window.__fp, now = () => performance.now();
  const note = (name, s, extra) => { const d = now() - s; P.ev.push({ n: name, s: +s.toFixed(1), d: +d.toFixed(2), x: extra }); };
  const wrapG = (name, extraFn) => {
    const f = window[name]; if (typeof f !== 'function' || f.__w) return false;
    const w = function (...a) { const s = now(); try { return f.apply(this, a); } finally { note(name, s, extraFn ? extraFn(a) : undefined); } };
    w.__w = true; window[name] = w; return true;
  };
  const names = ['findPath', 'pathBlockedGrid', 'savePersistentBrainStateNow', 'trimRealModelCache', 'normaliseRealModel', 'copyRealModel', 'putRealModelIn',
    'chunkFrame', 'laBuildWorld', 'ensureLaLoaded', 'manHardGrid', 'drvTerrain', 'rebuildWorldObstacles', 'buildWorldObstacles', 'shaderWarmBuild', 'shaderWarmWalk'];
  // and every global whose name hints at a plan/rebuild/search
  Object.getOwnPropertyNames(window).forEach(k => { try { if (typeof window[k] === 'function' && /^(man[A-Z]\w*(Plan|Search)|\w*(Rebuild|rebuild)\w*|plan[A-Z]\w*Route|\w*Merge\w*Geometr\w*)$/.test(k)) names.push(k); } catch (e) {} });
  P.wrapped = [...new Set(names)].filter(n => wrapG(n));
  // localStorage writes
  const si = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { const s = now(); try { return si.call(this, k, v); } finally { note('localStorage.setItem', s, { k: String(k).slice(0, 40), b: String(v).length }); } };
  if (window.THREE && THREE.GLTFLoader) { const parse = THREE.GLTFLoader.prototype.parse; THREE.GLTFLoader.prototype.parse = function (...a) { const s = now(); try { return parse.apply(this, a); } finally { note('gltf.parse', s, { b: a[0] && a[0].byteLength }); } }; }
  // timers: count tasks that fire at the same ms
  P.wrapCount = P.wrapped.length;
}

// ---------- CPU profile analysis ----------
let smc = null;
function mapper() {
  const cache = new Map();
  return (cf) => {
    const url = cf.url || '';
    const key = cf.functionName + '|' + url + '|' + cf.lineNumber + '|' + cf.columnNumber;
    if (cache.has(key)) return cache.get(key);
    let label;
    const base = url.replace(/^.*\//, '');
    if (/kelo(-la)?\.[0-9a-f]+\.js$/.test(base)) {
      const c = smc[base] || (smc[base] = new SourceMapConsumer(JSON.parse(fs.readFileSync(path.join(SITE, 'js', base + '.map'), 'utf8'))));
      const o = c.originalPositionFor({ line: cf.lineNumber + 1, column: cf.columnNumber });
      label = `${o.name && !cf.functionName ? o.name : (cf.functionName || o.name || '(anon)')} ${o.source || base}:${o.line || '?'}`;
    } else if (!url) label = cf.functionName || '(native)';
    else label = `${cf.functionName || '(anon)'} ${base}:${cf.lineNumber + 1}`;
    cache.set(key, label);
    return label;
  };
}
smc = {};
const mapCf = mapper();
function mapLoc(k) { const m = String(k).match(/(kelo(?:-la)?\.[0-9a-f]+\.js):(\d+):(\d+)/); if (!m) return String(k).replace(/https?:\/\/[^/]+\//, '').slice(0, 120); const c = smc[m[1]] || (smc[m[1]] = new SourceMapConsumer(JSON.parse(fs.readFileSync(path.join(SITE, 'js', m[1] + '.map'), 'utf8')))); const o = c.originalPositionFor({ line: +m[2], column: +m[3] - 1 }); return `${o.name || ''} ${o.source}:${o.line}`; }
function mapLabel(l) { return String(l).replace(/@(.*)$/, (_, w) => '@' + mapLoc(w)); }

function analyseProfile(profile, calibPageT, longFrames, longTasks, agg) {
  const nodes = new Map(profile.nodes.map(n => [n.id, n]));
  const parent = new Map(); profile.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  // sample times (µs, profile clock)
  const ts = []; let t = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; ts.push(t); }
  // calibration: first sample inside __keloCalib
  const isCal = id => { for (let x = id; x !== undefined; x = parent.get(x)) if (nodes.get(x).callFrame.functionName === '__keloCalib') return true; return false; };
  let calT = null; for (let i = 0; i < ts.length; i++) if (isCal(profile.samples[i])) { calT = ts[i]; break; }
  if (calT === null || calibPageT == null) return { ok: false };
  const off = calT / 1000 - calibPageT; // profile ms - page ms
  const toPage = us => us / 1000 - off;
  const chainCache = new Map();
  const chainOf = id => { if (chainCache.has(id)) return chainCache.get(id); const c = []; for (let x = id; x !== undefined; x = parent.get(x)) c.push(nodes.get(x)); c.reverse(); chainCache.set(id, c); return c; };
  const pageTs = ts.map(toPage);
  const t0 = pageTs[0], t1 = pageTs[pageTs.length - 1];
  const dtAt = i => (i + 1 < ts.length ? (ts[i + 1] - ts[i]) / 1000 : 1);
  const addWindow = (target, a, b) => {
    // binary search start
    let lo = 0, hi = pageTs.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pageTs[m] < a) lo = m + 1; else hi = m; }
    for (let i = lo; i < pageTs.length && pageTs[i] < b; i++) {
      const d = dtAt(i), ch = chainOf(profile.samples[i]);
      const leaf = ch[ch.length - 1], fn = leaf.callFrame.functionName;
      if (fn === '(idle)') { target.idle += d; continue; }
      if (fn === '(garbage collector)') target.gc += d;
      if (fn === '(program)') target.program += d;
      if (d > (target.gap || 0)) target.gap = d;
      target.busy += d;
      const sl = mapCf(leaf.callFrame); target.self[sl] = (target.self[sl] || 0) + d;
      const seen = new Set();
      for (let k = 1; k < ch.length; k++) { const l = mapCf(ch[k].callFrame); if (!seen.has(l)) { seen.add(l); target.total[l] = (target.total[l] || 0) + d; } }
      const root = ch.slice(1, 4).map(x => mapCf(x.callFrame)).join(' > ');
      target.roots[root] = (target.roots[root] || 0) + d;
    }
  };
  const newW = () => ({ idle: 0, gc: 0, program: 0, busy: 0, self: {}, total: {}, roots: {} });
  const covered = [];
  for (const f of longFrames) {
    if (f.to < t0 || f.from > t1) continue;
    const w = newW(); addWindow(w, f.from, f.to);
    f.prof = { gap: +(w.gap||0).toFixed(0), busy: +w.busy.toFixed(0), idle: +w.idle.toFixed(0), gc: +w.gc.toFixed(0), program: +w.program.toFixed(0),
      self: Object.entries(w.self).sort((a, b) => b[1] - a[1]).slice(0, process.env.UPTO ? 300 : 8).map(([k, v]) => [k, +v.toFixed(0)]),
      total: Object.entries(w.total).sort((a, b) => b[1] - a[1]).filter(q => q[1] >= 1).slice(0, +(process.env.UPTO || 160)).map(([k, v]) => [k, +v.toFixed(1)]),
      roots: Object.entries(w.roots).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => [k, +v.toFixed(0)]) };
    if (f.probe) continue;
    // aggregate over long frames
    for (const [k, v] of Object.entries(w.self)) agg.longSelf[k] = (agg.longSelf[k] || 0) + v;
    for (const [k, v] of Object.entries(w.total)) { agg.longTotal[k] = (agg.longTotal[k] || 0) + v; agg.longCount[k] = (agg.longCount[k] || 0) + 1; agg.longWorst[k] = Math.max(agg.longWorst[k] || 0, v); }
    agg.longBusy += w.busy; agg.longIdle += w.idle; agg.longGc += w.gc; agg.longProgram += w.program;
    covered.push(f);
  }
  // whole chunk
  const all = newW(); addWindow(all, -1e12, 1e12);
  for (const [k, v] of Object.entries(all.self)) agg.allSelf[k] = (agg.allSelf[k] || 0) + v;
  for (const [k, v] of Object.entries(all.total)) agg.allTotal[k] = (agg.allTotal[k] || 0) + v;
  agg.allBusy += all.busy; agg.allIdle += all.idle; agg.allGc += all.gc; agg.allMs += (t1 - t0);
  return { ok: true, off, covered: covered.length, t0, t1 };
}

(async () => {
  fs.writeFileSync(path.join(OUT, 'log.txt'), '');
  const srv = await serve(); const port = srv.address().port;
  const browser = await playwright.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.route('**/*', r => (r.request().url().startsWith(`http://127.0.0.1:${port}`) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  const net = new Map(); let navT = null;
  cdp.on('Network.requestWillBeSent', e => { if (navT === null) navT = e.timestamp; net.set(e.requestId, { url: e.request.url.replace(/^.*?\/\/[^/]+\//, ''), start: e.timestamp }); });
  cdp.on('Network.loadingFinished', e => { const r = net.get(e.requestId); if (r) { r.end = e.timestamp; r.bytes = e.encodedDataLength; } });
  const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.addInitScript(() => { let a = 7; Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await page.addInitScript(initProbe, { graphics: GRAPHICS || 'balanced', mode: MODE });
  const agg = { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 };
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 });
  await cdp.send('Profiler.start');
  const tNav = Date.now();
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 300000, waitUntil: 'load' });
  const loadEvtMs = Date.now() - tNav;
  // world visible
  await page.waitForFunction(() => { return typeof renderer !== 'undefined' && renderer && renderer.domElement.style.opacity === '1'; }, null, { timeout: 300000, polling: 200 }).catch(() => {});
  const visibleMs = Date.now() - tNav;
  // settled: model queue empty and no long task for 5 s
  await page.waitForFunction(() => { const P = window.__fp; const lastLt = P.lt.length ? P.lt[P.lt.length - 1].s + P.lt[P.lt.length - 1].d : 0; return (typeof realModelQueue === 'undefined' || (realModelQueue.length === 0 && realModelLoading === 0)) && performance.now() - lastLt > 5000; }, null, { timeout: Number(process.env.SETTLE_MS) || 90000, polling: 500 }).catch(() => log('settle wait timed out'));
  const settledMs = Date.now() - tNav;
  if (ONLY === 'load') await page.waitForTimeout(Math.max(0, visibleMs + (Number(process.env.LOAD_MS) || 45000) - settledMs));   // the first 45 s after the world appears
  const loadInfo = await page.evaluate(() => ({ warmupMs: typeof keloShaderWarmup !== 'undefined' ? keloShaderWarmup.ms : null, warmT0: typeof keloShaderWarmup !== 'undefined' ? keloShaderWarmup.t0 : null, parallel: typeof keloShaderWarmup !== 'undefined' ? keloShaderWarmup.parallel : null, firstRaf: window.__fp.firstRaf, lt: window.__fp.lt.slice(), long: window.__fp.long.slice(), graphics: typeof graphicsLevel !== 'undefined' ? graphicsLevel : '?', level: typeof perfActiveLevel === 'function' ? perfActiveLevel() : '?', gl: (() => { try { const g = renderer.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; } catch (e) { return '?'; } })(), progs: renderer.info.programs.length, tex: renderer.info.memory.textures, geo: renderer.info.memory.geometries, nowMs: performance.now(), lsBytes: (() => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return n; })() }));
  const p0 = (await cdp.send('Profiler.stop')).profile;
  const loadCal = await page.evaluate(() => window.__fp.calib[0]);
  const loadFrames = loadInfo.long;
  const la = analyseProfile(p0, loadCal, loadFrames, loadInfo.lt, { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 });
  if (process.env.UPTO) { const cut = [{ from: 0, to: visibleMs }, ...loadInfo.lt.filter(l => l.s < visibleMs && l.d > 150).map(l => ({ from: l.s, to: l.s + l.d }))], ag = { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 }; analyseProfile(p0, loadCal, cut, [], ag); fs.writeFileSync(path.join(OUT, 'upto.json'), JSON.stringify({ visibleMs, cut })); log('UPTO ' + visibleMs); await browser.close(); srv.close(); return; }
  // load long tasks matched to profile
  const ltAsFrames = loadInfo.lt.map(l => ({ from: l.s, to: l.s + l.d, dt: l.d }));
  const aggL = { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 };
  analyseProfile(p0, loadCal, ltAsFrames, [], aggL);
  const reqs = [...net.values()].filter(r => r.end).map(r => ({ url: r.url.slice(0, 80), kb: Math.round((r.bytes || 0) / 1024), startMs: Math.round((r.start - navT) * 1000), endMs: Math.round((r.end - navT) * 1000) }));
  const totalKb = reqs.reduce((s, r) => s + r.kb, 0);
  fs.writeFileSync(path.join(OUT, 'load.json'), JSON.stringify({ loadEvtMs, visibleMs, settledMs, loadInfo: { ...loadInfo, lt: undefined, long: undefined }, calibOk: la.ok, longTasks: ltAsFrames, loadLongFrames: loadFrames, reqCount: reqs.length, totalKb, biggest: reqs.sort((a, b) => b.kb - a.kb).slice(0, 25), loadTop: { self: Object.entries(aggL.longSelf).sort((a, b) => b[1] - a[1]).slice(0, 30), total: Object.entries(aggL.longTotal).sort((a, b) => b[1] - a[1]).slice(0, 40) }, errors }, null, 1));
  log(`LOAD: load event ${loadEvtMs} ms; world visible ${visibleMs} ms; settled ${settledMs} ms; shader warmup ${loadInfo.warmupMs} ms (parallel ${loadInfo.parallel}); first rAF ${loadInfo.firstRaf && loadInfo.firstRaf.toFixed(0)} ms; long tasks ${loadInfo.lt.length} (sum ${loadInfo.lt.reduce((s, l) => s + l.d, 0).toFixed(0)} ms, worst ${Math.max(0, ...loadInfo.lt.map(l => l.d)).toFixed(0)}); requests ${reqs.length} ${(totalKb / 1024).toFixed(1)} MB; graphics ${loadInfo.graphics} level ${loadInfo.level} gl ${loadInfo.gl}; calib ${la.ok}; page errors ${errors.length}; localStorage ${loadInfo.lsBytes} chars`);

  if (ONLY === 'load') { log('page errors ' + errors.length); await browser.close(); srv.close(); return; }
  // ---------- play ----------
  await page.evaluate(installWraps);
  if (process.env.TINY !== '0') { const pr = await page.evaluate(() => { const sp = renderer.setPixelRatio.bind(renderer); window.__realPR = renderer.getPixelRatio(); renderer.setPixelRatio = () => sp(0.1); sp(0.1); window.dispatchEvent(new Event('resize')); if (typeof resizePostProcessing === 'function') resizePostProcessing(); return [window.__realPR, renderer.getPixelRatio(), renderer.domElement.width, renderer.domElement.height]; }); log('tiny drawing buffer (GPU fill out of the measurement): ' + JSON.stringify(pr)); }
  const wrapped = await page.evaluate(() => window.__fp.wrapped);
  log('wrapped: ' + wrapped.join(','));
  await page.evaluate(() => { const P = window.__fp; P.long = []; P.lt = []; P.ev = []; P.frames = 0; P.sumDt = 0; P.dts = []; P.playT0 = performance.now(); P.rc = { n: 0, ms: 0, frameN: 0, frameMs: 0, maxN: 0, maxMs: 0, by: {}, hist: {} }; P.steps = {}; P.tm = {}; P.tmHist = {}; P.gl = {}; P.marks = []; });
  const man0 = await page.evaluate(() => typeof manStats !== 'undefined' ? { ...manStats } : null);
  const leak = [];
  // (PLAY_SCRIPT=file: run in the page as play starts, e.g. scripts/perf-busy-session.js; through the debugger, the CSP allows no script tag)
  if (process.env.PLAY_SET) await page.evaluate(([s, j]) => { window.__playSet = s; window.__playJobs = j; }, [process.env.PLAY_SET, process.env.PLAY_JOBS || '']);
  if (process.env.PLAY_SCRIPT) { const r = await cdp.send('Runtime.evaluate', { expression: fs.readFileSync(process.env.PLAY_SCRIPT, 'utf8') }); log('play script: ' + (r.exceptionDetails ? 'FAILED ' + r.exceptionDetails.exception.description : r.result.value)); }
  const playStart = Date.now();
  const heap = []; const acts = [];
  const allLong = []; const allEv = []; const allLt = [];
  let chunk = 0;
  let over = false;
  while (Date.now() - playStart < PLAY_MS && !over) {
    await cdp.send('Profiler.start');
    const cal = await page.evaluate(() => { window.__keloCalib(); return window.__fp.calib[window.__fp.calib.length - 1]; });
    const cEnd = Date.now() + Math.min(CHUNK_MS, PLAY_MS - (Date.now() - playStart));
    while (Date.now() < cEnd && !over) {
      over = await page.evaluate(() => Boolean(window.__playDone));
      await new Promise(r => setTimeout(r, 5000));
      try { const h = await cdp.send('Runtime.getHeapUsage'); const a = await page.evaluate(() => ({ t: performance.now(), a: window.__fp.snap(), fps: window.__fp.frames })); heap.push({ t: +a.t.toFixed(0), mb: +(h.usedSize / 1e6).toFixed(1), tot: +(h.totalSize / 1e6).toFixed(1) }); acts.push({ t: +a.t.toFixed(0), ...a.a, frames: a.fps }); } catch (e) { log('heap err ' + e.message); }
    }
    await page.evaluate(() => window.__fp.marks.push(performance.now()));
    const prof = (await cdp.send('Profiler.stop')).profile;
    try { await page.evaluate(() => window.__fp.marks.push(performance.now())); await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); const m = await page.evaluate(() => { window.__fp.marks.push(performance.now()); const i = renderer.info; let nodes = 0; scene.traverse(() => nodes++); return { t: Math.round(performance.now()), geo: i.memory.geometries, tex: i.memory.textures, progs: i.programs.length, nodes, ls: (() => { let n = 0; for (let k = 0; k < localStorage.length; k++) { const key = localStorage.key(k); n += key.length + (localStorage.getItem(key) || '').length; } return n; })() }; }); leak.push({ ...m, heapMBafterGC: +(h.usedSize / 1e6).toFixed(1) }); log('  leak ' + JSON.stringify(leak[leak.length - 1])); } catch (e) { log('leak sample failed ' + e.message); }
    const got = await page.evaluate(() => { const P = window.__fp; const o = { long: P.long, ev: P.ev, lt: P.lt, marks: P.marks.slice() }; P.long = []; P.ev = []; P.lt = []; return o; });
    got.long.forEach(f => { f.probe = got.marks.some(m => f.to > m - 150 && f.from < m + 600); });
    // frames that straddle chunk boundary might be partially uncovered; fine
    const r = analyseProfile(prof, cal, got.long, got.lt, agg);
    got.long.forEach(f => { f.chunk = chunk; });
    if (process.env.PLAY_SCRIPT) { const did = await page.evaluate(() => window.__busy || []); got.long.forEach(f => { const e = did.filter(x => x.from < f.to).pop(); if (e) { f.step = e.what; f.after = Math.round(f.from - e.from); } }); }
    allLong.push(...got.long); allEv.push(...got.ev); allLt.push(...got.lt);
    log(`chunk ${chunk}: +${((Date.now() - playStart) / 1000).toFixed(0)} s, long frames ${got.long.length} (worst ${Math.max(0, ...got.long.map(f => f.dt)).toFixed(0)} ms), long tasks ${got.lt.length}, events ${got.ev.length}, calib ${r.ok} off ${r.off && r.off.toFixed(1)}, covered ${r.covered}, heap ${heap.length ? heap[heap.length - 1].mb : '?'} MB, act ${JSON.stringify(acts[acts.length - 1] || {})}`);
    chunk++;
  }

  const fin = await page.evaluate(() => { const P = window.__fp; const d = P.dts.slice().sort((a, b) => a - b); return { frames: P.frames, avgMs: P.sumDt / Math.max(1, P.frames), p50: d[Math.floor(d.length / 2)], p95: d[Math.floor(d.length * 0.95)], p99: d[Math.floor(d.length * 0.99)], over42: d.filter(x => x > 42).length, over58: d.filter(x => x > 58).length, over50: d.filter(x => x > 50).length, over100: d.filter(x => x > 100).length, over250: d.filter(x => x > 250).length, over500: d.filter(x => x > 500).length, over1000: d.filter(x => x > 1000).length, lsBytes: (() => { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return n; })() }; });
  log('PLAY stats: ' + JSON.stringify(fin));
  if (process.env.PLAY_SCRIPT) log('did: ' + JSON.stringify(await page.evaluate(() => window.__busy || null)));
  log('LAMPS (steady count grown): ' + JSON.stringify(await page.evaluate(() => window.__fp.lamps)));
  const man1 = await page.evaluate(() => typeof manStats !== 'undefined' ? { ...manStats } : null);
  log('manStats before ' + JSON.stringify(man0) + ' after ' + JSON.stringify(man1));
  const tmOut = await page.evaluate(() => ({ tm: Object.entries(window.__fp.tm), hist: window.__fp.tmHist, gl: window.__fp.gl, draws: window.__fp.drawsSkipped, frames: window.__fp.frames }));
  const tmAgg = {}; tmOut.tm.forEach(([l, v]) => { const k = mapLabel(l); const a = tmAgg[k] || (tmAgg[k] = { n: 0, ms: 0, max: 0 }); a.n += v.n; a.ms += v.ms; a.max = Math.max(a.max, v.max); });
  const tmTop = Object.entries(tmAgg).sort((a, b) => b[1].ms - a[1].ms).slice(0, 25).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(0), max: +v.max.toFixed(1) }]);
  const tmMax = Object.entries(tmAgg).sort((a, b) => b[1].max - a[1].max).slice(0, 15).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(0), max: +v.max.toFixed(1) }]);
  log('TIMERS per-frame callback count hist ' + JSON.stringify(tmOut.hist) + '; distinct ' + tmOut.tm.length);
  tmTop.forEach(([k, v]) => log('  tm ' + k + ' ' + JSON.stringify(v)));
  log('  -- by worst single run:'); tmMax.forEach(([k, v]) => log('  tmx ' + k + ' ' + JSON.stringify(v)));
  log('GL (play): ' + JSON.stringify(Object.fromEntries(Object.entries(tmOut.gl).map(([k, v]) => [k, { n: v.n, ms: +v.ms.toFixed(0), max: +v.max.toFixed(1) }]))) + ' draws skipped ' + tmOut.draws);
  const rcOut = await page.evaluate(() => { const rc = window.__fp.rc; return { n: rc.n, ms: rc.ms, maxN: rc.maxN, maxMs: rc.maxMs, hist: rc.hist, by: Object.entries(rc.by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 15), steps: window.__fp.steps, frames: window.__fp.frames }; });
  // map raycast callers (bundle url:line:col) to source
  rcOut.by = rcOut.by.map(([k, v]) => [mapLoc(k), { ...v, ms: +v.ms.toFixed(0), max: +v.max.toFixed(1) }]);
  if (0) rcOut.by = rcOut.by.map(([k, v]) => { const m = k.match(/(kelo(?:-la)?\.[0-9a-f]+\.js):(\d+):(\d+)/); let src = k; if (m) { const c = smc[m[1]] || (smc[m[1]] = new SourceMapConsumer(JSON.parse(fs.readFileSync(path.join(SITE, 'js', m[1] + '.map'), 'utf8')))); const o = c.originalPositionFor({ line: +m[2], column: +m[3] - 1 }); src = `${o.name || k.split(' ')[0]} ${o.source}:${o.line}`; } return [src, { ...v, ms: +v.ms.toFixed(0), max: +v.max.toFixed(1) }]; });
  log('RAYCAST: ' + JSON.stringify({ n: rcOut.n, ms: +rcOut.ms.toFixed(0), perFrame: +(rcOut.n / rcOut.frames).toFixed(1), msPerFrame: +(rcOut.ms / rcOut.frames).toFixed(2), maxN: rcOut.maxN, maxMs: +rcOut.maxMs.toFixed(0), hist: rcOut.hist, steps: rcOut.steps }));
  rcOut.by.forEach(([k, v]) => log('  rc ' + k + ' ' + JSON.stringify(v)));
  // ---------- hidden/frozen then back ----------
  let resume = null;
  if (ONLY !== 'play') {
  try {
    await page.evaluate(() => { window.__fp.long = []; window.__fp.dts = []; window.__fp.steps = {}; });
    await page.evaluate(() => window.__fp.setHidden(true));
    await new Promise(r => setTimeout(r, 60000));
    const framesHidden = await page.evaluate(() => window.__fp.dts.length);
    await cdp.send('Profiler.start'); const cal = await page.evaluate(() => { window.__keloCalib(); window.__fp.marks = [performance.now()]; window.__fp.steps = {}; window.__fp.setHidden(false); return window.__fp.calib[window.__fp.calib.length - 1]; });
    log('frames while hidden: ' + framesHidden);
    await page.waitForTimeout(20000);
    const prof = (await cdp.send('Profiler.stop')).profile;
    const got = await page.evaluate(() => ({ long: window.__fp.long, steps: window.__fp.steps, dts: window.__fp.dts.slice(0, 40) }));
    got.long.forEach(f => { f.probeCal = f.from < cal + 30; });
    const ag = { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 };
    analyseProfile(prof, cal, got.long, [], ag);
    resume = { long: got.long.map(f => ({ dt: f.dt, steps: f.steps, probeCal: f.probeCal, timers: f.timers, gl: f.gl, rc: f.rc, prof: f.prof && { busy: f.prof.busy, self: f.prof.self.slice(0, 5), total: f.prof.total.slice(0, 12) } })), steps: got.steps, firstDts: got.dts };
    log('RESUME after 60 s frozen: ' + JSON.stringify({ longFrames: got.long.length, worst: Math.max(0, ...got.long.map(f => f.dt)), steps: got.steps, firstDts: got.dts.slice(0, 15) }));
  } catch (e) { log('resume test failed ' + e.message); }
  }
  // ---------- areas ----------
  const areas = [];
  const areaList = ONLY === 'play' ? [] : [['town', 'T'], ['workshop', 'W'], ['northyard', 'N'], ['quarry', 'Q'], ['la', 'L']];
  for (const [name] of areaList) {
    try {
      const t0 = Date.now();
      const where = await page.evaluate(async (name) => {
        const C = (b) => ({ x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 });
        let p;
        if (name === 'town') p = { ...C(SITE.town), dist: 26, pitch: 0.45 };
        else if (name === 'workshop') p = { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z, dist: 7, pitch: 0.25 };
        else if (name === 'northyard') p = { ...C(SITE.northYard), dist: 40, pitch: 0.5 };
        else if (name === 'quarry') p = { ...C(SITE.quarry), dist: 40, pitch: 0.5 };
        else if (name === 'la') { const s = performance.now(); await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); window.__laLoadMs = performance.now() - s; const s2 = performance.now(); try { if (typeof laSceneEnter === 'function') laSceneEnter(); } catch (e) { window.__laErr = String(e); } window.__laEnterMs = performance.now() - s2; window.__laBuilt = typeof laWorld !== 'undefined' && !!laWorld; p = { x: LA_ORIGIN.x, z: LA_ORIGIN.z, dist: 60, pitch: 0.6 }; }
        window.__hold = { ...p, yaw: 0.7 };
        if (!window.__holdInstalled) {
          const orig = window.exploreCameraUpdate;
          window.exploreCameraUpdate = function (...a) { const h = window.__hold; if (h) { state.cameraMode = 'explore'; exploreCam.fly = null; exploreCam.lastInput = Date.now(); const y = (typeof exploreGroundAt === 'function' ? exploreGroundAt(h.x, h.z) : 0) + 0.4; for (const k of ['cur', 'goal']) { if (!exploreCam[k]) exploreCam[k] = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10 }; exploreCam[k].target.set(h.x, y, h.z); exploreCam[k].yaw = h.yaw; exploreCam[k].pitch = h.pitch; exploreCam[k].dist = h.dist; } exploreCam.driving = true; } return orig.apply(this, a); };
          window.__holdInstalled = true;
        }
        return { p, laMs: window.__laLoadMs, laEnterMs: window.__laEnterMs, laBuilt: window.__laBuilt, laErr: window.__laErr };
      }, name);
      await page.waitForTimeout(8000);
      await cdp.send('Profiler.start'); const cal = await page.evaluate(() => { window.__keloCalib(); window.__fp.dts = []; window.__fp.long = []; window.__fp.rc.n = 0; window.__fp.rc.ms = 0; return window.__fp.calib[window.__fp.calib.length - 1]; });
      const fr0 = await page.evaluate(() => window.__fp.frames);
      await page.waitForTimeout(15000);
      const prof = (await cdp.send('Profiler.stop')).profile;
      const d = await page.evaluate(() => ({ d: window.__fp.dts.slice().sort((a, b) => a - b), long: window.__fp.long, rc: { n: window.__fp.rc.n, ms: window.__fp.rc.ms }, frames: window.__fp.frames }));
      const ag = { longSelf: {}, longTotal: {}, longCount: {}, longWorst: {}, longBusy: 0, longIdle: 0, longGc: 0, longProgram: 0, allSelf: {}, allTotal: {}, allBusy: 0, allIdle: 0, allGc: 0, allMs: 0 };
      analyseProfile(prof, cal, d.long, [], ag);
      const info = await page.evaluate(async () => {
        const P = window.__fp; renderer.info.autoReset = false; P.areaInfo = [];
        await new Promise(res => setTimeout(res, 1500));
        const fr = P.areaInfo; P.areaInfo = null; renderer.info.autoReset = true;
        const med = k => { const v = fr.map(x => x[k]).sort((a, b) => a - b); return v[v.length >> 1]; };
        const i = renderer.info; const out = { framesSampled: fr.length, callsPerFrame: med('calls'), trisPerFrame: med('tris'), geo: i.memory.geometries, tex: i.memory.textures, progs: i.programs.length, rendersPerFrame: null, pr: renderer.getPixelRatio(), dbSize: [renderer.domElement.width, renderer.domElement.height], shadows: renderer.shadowMap.enabled, shadowMap: (() => { try { return sunLight.shadow.mapSize.x; } catch (e) { return null; } })(), post: typeof postComposer !== 'undefined' && !!postComposer, postPasses: typeof postComposer !== 'undefined' && postComposer ? postComposer.passes.filter(p => p.enabled).map(p => p.constructor.name) : [], graphics: graphicsLevel, level: typeof perfActiveLevel === 'function' ? perfActiveLevel() : '?' };
        const r0 = P.renders; await new Promise(res => setTimeout(res, 500)); out.rendersPerSec = (P.renders - r0) * 2;
        let lights = { point: 0, spot: 0, dir: 0, shadowCasters: 0, visiblePoint: 0, castShadowMeshes: 0 }; scene.traverse(o => { if (o.isPointLight) { lights.point++; if (o.visible && o.intensity > 0) lights.visiblePoint++; } if (o.isSpotLight) lights.spot++; if (o.isDirectionalLight) lights.dir++; if (o.isLight && o.castShadow) lights.shadowCasters++; if (o.isMesh && o.castShadow && o.visible) lights.castShadowMeshes++; });
        let meshes = 0, nodes = 0, autoUpd = 0; scene.traverse(o => { nodes++; if (o.isMesh) meshes++; if (o.matrixAutoUpdate) autoUpd++; });
        return { ...out, lights, meshes, nodes, matrixAutoUpdateNodes: autoUpd, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(0) : null };
      });
      try { await page.evaluate(() => { window.__fp.allowDraw = true; }); await page.waitForTimeout(5000); await page.screenshot({ path: path.join(OUT, 'area-' + name + '.png') }); } catch (e) { log('shot failed ' + e.message); } finally { await page.evaluate(() => { window.__fp.allowDraw = false; }); await page.waitForTimeout(2000); }
      const busy = ag.allBusy, total = ag.allMs || 1;
      const a = { name, where, frames: d.d.length, medianMs: d.d[d.d.length >> 1], p95Ms: d.d[Math.floor(d.d.length * 0.95)], p99Ms: d.d[Math.floor(d.d.length * 0.99)], worstMs: d.d[d.d.length - 1], fps: +(1000 * d.d.length / d.d.reduce((s, x) => s + x, 0)).toFixed(1), jsBusyPct: +(100 * busy / total).toFixed(0), gcPct: +(100 * ag.allGc / total).toFixed(1), jsMsPerFrame: +(busy / Math.max(1, d.d.length)).toFixed(1), raycastMsPerFrame: +(d.rc.ms / Math.max(1, d.d.length)).toFixed(2), raycastsPerFrame: +(d.rc.n / Math.max(1, d.d.length)).toFixed(1), info, topSelf: Object.entries(ag.allSelf).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([k, v]) => [k, +(v / Math.max(1, d.d.length)).toFixed(2)]), topTotal: Object.entries(ag.allTotal).sort((x, y) => y[1] - x[1]).slice(0, 25).map(([k, v]) => [k, +(v / Math.max(1, d.d.length)).toFixed(2)]), longFrames: d.long.length, wallMs: Date.now() - t0 };
      areas.push(a);
      log('AREA ' + JSON.stringify({ ...a, topTotal: undefined, topSelf: a.topSelf.slice(0, 6) }));
    } catch (e) { log('area ' + name + ' failed ' + e.message); }
  }
  await page.screenshot({ path: path.join(OUT, 'end.png') }).catch(() => {});
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, +v.toFixed(0)]);
  const evSum = {}; allEv.forEach(e => { const s = evSum[e.n] || (evSum[e.n] = { n: 0, total: 0, worst: 0, over16: 0, over50: 0 }); s.n++; s.total += e.d; s.worst = Math.max(s.worst, e.d); if (e.d > 16) s.over16++; if (e.d > 50) s.over50++; });
  Object.values(evSum).forEach(s => { s.total = +s.total.toFixed(0); s.worst = +s.worst.toFixed(1); });
  const setItems = allEv.filter(e => e.n === 'localStorage.setItem');
  const res = { playMs: PLAY_MS, fin, errors, agg: { longBusy: agg.longBusy, longIdle: agg.longIdle, longGc: agg.longGc, longProgram: agg.longProgram, allBusy: agg.allBusy, allIdle: agg.allIdle, allGc: agg.allGc, allMs: agg.allMs,
    longSelf: top(agg.longSelf, 40), longTotal: top(agg.longTotal, 60).map(([k, v]) => [k, v, agg.longCount[k], +agg.longWorst[k].toFixed(0)]), allSelf: top(agg.allSelf, 40), allTotal: top(agg.allTotal, 900) },
    raycast: rcOut, resume, areas, leak, man0, man1, timers: { top: tmTop, worst: tmMax, hist: tmOut.hist }, gl: tmOut.gl, evSum, setItemBig: setItems.sort((a, b) => b.x.b - a.x.b).slice(0, 10), heap, acts, longFrames: allLong.sort((a, b) => b.dt - a.dt), longTasks: allLt };
  fs.writeFileSync(path.join(OUT, 'play.json'), JSON.stringify(res, null, 1));
  log(`PLAY done: ${JSON.stringify(fin)}; page errors ${errors.length}`);
  await browser.close(); srv.close();
})().catch(e => { log('FATAL ' + (e.stack || e)); process.exit(1); });
