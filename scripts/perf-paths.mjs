// Frame-time measurement on fixed camera paths through the built site (AAA criterion 1).
//
//   npm run build:site && npm run perf:paths -- [--graphics fast|balanced|high] [--level low|high|auto]
//        [--size 640x360] [--la] [--out file.json] [--trace-compiles]
// The defaults (Fast graphics, Low draw distance, 640x360) keep a run to about 3 minutes on SwiftShader;
// --graphics high --level high --size 1280x720 is the desktop setting (about 1 fps here). Both choices
// are pinned, so the game's own frame-rate watcher cannot change them during the run.
//
// Serves _site/ with no caching, opens it in Playwright Chromium with the HTTP cache off (CDP), lets
// the world settle, switches the calendar to a winter noon, then drives the Explore camera along the
// same timed path every run: around the home town, along Main Street, out to the quarry, the farm and
// the lake (and Los Angeles with --la). Every frame time is recorded. Each frame over 50 ms is listed
// with what ran in it: per-frame stages (render, frame hooks, Kelo's sim), shader programs compiled,
// textures/geometries uploaded, models parsed and swapped in, timers, long tasks and heap drops (GC).
// Headless Chromium draws with SwiftShader (CPU), so compare runs on the same machine, and compare the
// spike counts, not only the fps.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf('--' + name); return i >= 0 ? (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true) : def; };
const SITE = path.resolve(opt('site', path.join(ROOT, '_site')));   // --site: another build (e.g. main's) to compare
const LEVEL = opt('level', 'low');
const GRAPHICS = opt('graphics', 'fast');
const WITH_LA = Boolean(opt('la', false));
const OUT = opt('out', null);
const SPIKE_MS = Number(opt('spike', 50));
const SETTLE_MS = Number(opt('settle', 8000));
const TRACE = Boolean(opt('trace-compiles', false));
const PROFILE = Boolean(opt('cpu-profile', false));
const [VW, VH] = String(opt('size', '640x360')).split('x').map(Number);

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(require.resolve('playwright', { paths: ['/usr/lib/node_modules', '/usr/local/lib/node_modules'] })); }

if (!fs.existsSync(path.join(SITE, 'index.html'))) { console.error('No _site/: run npm run build:site first'); process.exit(2); }

const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2', '.bin': 'application/octet-stream', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.webmanifest': 'application/manifest+json', '.map': 'application/json' };
function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(SITE, p);
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

// Runs in the page before any game script: timers, long tasks, resources and frame timestamps
function initProbe([level, graphics]) {
  try { localStorage.setItem('kelo1_perf_level', level); localStorage.setItem('kelo-graphics', graphics); localStorage.setItem('kelo1_fps_cap', '0'); } catch (e) {}
  const P = window.__perf = { work: [], frames: [], longtasks: [], resources: [], recording: false, seg: '' };
  const now = () => performance.now();
  P.note = (name, start, dur) => { if (P.recording && dur >= 2) P.work.push({ name, start, dur }); };
  const wrapTimer = (orig, kind) => function (fn, ms, ...rest) {
    if (typeof fn !== 'function') return orig.call(this, fn, ms, ...rest);
    const label = kind + ':' + (fn.name || 'anon');
    return orig.call(this, function (...a) { const s = now(); try { return fn.apply(this, a); } finally { P.note(label, s, now() - s); } }, ms, ...rest);
  };
  window.setTimeout = wrapTimer(window.setTimeout, 'timeout');
  window.setInterval = wrapTimer(window.setInterval, 'interval');
  if (window.requestIdleCallback) window.requestIdleCallback = wrapTimer(window.requestIdleCallback, 'idle');
  try { new PerformanceObserver(l => { if (P.recording) for (const e of l.getEntries()) P.longtasks.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'longtask', buffered: false }); } catch (e) {}
  try { new PerformanceObserver(l => { if (P.recording) for (const e of l.getEntries()) P.resources.push({ name: e.name.replace(/^.*\//, ''), end: e.responseEnd }); }).observe({ type: 'resource', buffered: false }); } catch (e) {}
  const origRaf = window.requestAnimationFrame.bind(window);
  // The frame clock: registered first, so it runs first in every frame
  const tick = ts => {
    if (P.recording) {
      let r = null;
      try { r = typeof renderer !== 'undefined' && renderer ? renderer.info : null; } catch (e) {} // eslint-disable-line no-undef
      const mem = performance.memory ? performance.memory.usedJSHeapSize : 0;
      const progs = r && r.programs ? r.programs : null;
      let newProgs;
      if (progs && P.progSeen !== undefined && progs.length > P.progSeen) newProgs = progs.slice(P.progSeen).map(p => (p.name || '') + '#' + String(p.cacheKey || '').replace(/(false,)+/g, 'F*,'));
      if (progs) P.progSeen = progs.length;
      P.frames.push({ newProgs, ts, seg: P.seg, prog: r && r.programs ? r.programs.length : 0, tex: r ? r.memory.textures : 0, geo: r ? r.memory.geometries : 0, heap: mem, calls: r ? r.render.calls : 0, tris: r ? r.render.triangles : 0 });
    }
    origRaf(tick);
  };
  origRaf(tick);
}

// Runs in the page once the game is up: time each stage of the frame by name
function wrapStages() {
  const P = window.__perf, now = () => performance.now();
  const wrapGlobal = (name) => {
    const f = window[name];
    if (typeof f !== 'function' || f.__perfWrapped) return;
    const w = function (...a) { const s = now(); try { return f.apply(this, a); } finally { P.note(name, s, now() - s); } };
    w.__perfWrapped = true;
    window[name] = w;
  };
  ['animateDiorama', 'keloSimAdvance', 'beginKeloPose', 'exploreCameraUpdate', 'basementCameraUpdate', 'updateRealism', 'updateValleyStreetLights',
    'renderWorld', 'projectLabelsToScreen', 'keloSimRestore', 'normaliseRealModel', 'putRealModelIn', 'copyRealModel',
    'chunkFrame', 'laBuildWorld', 'findPath', 'keloWalkStep'].forEach(wrapGlobal);
  // Kelo's fixed simulation steps, by hook name
  // eslint-disable-next-line no-undef
  const steps = typeof keloStepHooks !== 'undefined' ? keloStepHooks : null;
  if (steps) steps.forEach(h => { if (h.__perfWrapped) return; const f = h.fn, label = 'step:' + (f.name || 'anon'); h.fn = function (...a) { const s = now(); try { return f.apply(this, a); } finally { P.note(label, s, now() - s); } }; h.__perfWrapped = true; });
  // Each per-frame hook by its function name
  // eslint-disable-next-line no-undef
  const hooks = typeof keloFrameHooks !== 'undefined' ? keloFrameHooks : null;
  if (hooks) {
    const wrapHook = h => {
      if (h.__perfWrapped) return;
      const f = h.fn, label = 'hook:' + (f.name || 'anon');
      h.fn = function (...a) { const s = now(); try { return f.apply(this, a); } finally { P.note(label, s, now() - s); } };
      h.__perfWrapped = true;
    };
    hooks.forEach(wrapHook);
    const push = hooks.push.bind(hooks);
    hooks.push = (...items) => { items.forEach(wrapHook); return push(...items); };
  }
  // Model swap-ins (listeners of the real-model event)
  const disp = document.dispatchEvent.bind(document);
  document.dispatchEvent = ev => { const s = now(); try { return disp(ev); } finally { P.note('event:' + ev.type, s, now() - s); } };
  if (window.THREE && THREE.GLTFLoader && !THREE.GLTFLoader.prototype.__perfWrapped) {
    const parse = THREE.GLTFLoader.prototype.parse;
    THREE.GLTFLoader.prototype.parse = function (...a) { const s = now(); try { return parse.apply(this, a); } finally { P.note('gltf.parse', s, now() - s); } };
    THREE.GLTFLoader.prototype.__perfWrapped = true;
  }
}

// --trace-compiles: name every shader built during the path, and say whether its material was already in
// the scene before the path started ('old') or appeared later ('new')
function traceCompiles() {
  /* global scene */
  const P = window.__perf;
  P.compiles = [];
  const tag = (m, kind) => {
    if (!m || m.__perfTraced) return;
    m.__perfTraced = true;
    const f = m.onBeforeCompile;
    const k0 = kind + (renderer.properties.get(m).currentProgram ? '-built' : '-unbuilt');
    m.onBeforeCompile = function (...a) { if (P.recording) P.compiles.push({ stack: P.compiles.length % 25 === 0 ? (new Error().stack || '').split('\n').slice(2, 16).map(x => x.trim().replace(/\(?http[^)]*\/js\//, '').replace(/\)$/, '')).join(' < ') : '', rt: String(!!renderer.getRenderTarget()), t: performance.now(), kind: (typeof shaderWarm !== 'undefined' && shaderWarm.building ? 'warm:' : '') + k0 + (m.version !== renderer.properties.get(m).__version ? '-v' : ''), key: (q => q ? ['numDirLights', 'numPointLights', 'numSpotLights', 'numHemiLights', 'numRectAreaLights', 'numDirLightShadows', 'numPointLightShadows', 'numSpotLightShadows', 'numSpotLightMaps', 'numLightProbes', 'shadowMapEnabled', 'shadowMapType', 'numClippingPlanes', 'numClipIntersection', 'useFog', 'fogExp2', 'envMap', 'envMapMode', 'toneMapping', 'outputColorSpace', 'instancing', 'receiveShadow', 'flatShading', 'side', 'transparent', 'premultipliedAlpha', 'alphaTest', 'vertexColors', 'doubleSided', 'flipSided', 'skinning', 'batching', 'numLightProbeGrids'].map(k => k + '=' + q[k]).join(' ') : '')(a[0]), what: `${m.type}:${m.name || ''}:${m.uuid.slice(0, 6)}` }); return f.apply(this, a); };
  };
  const lights = [];
  scene.traverse(o => { if (o.isLight) lights.push(o); });
  const chainVisible = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  let last = '';
  P.stateChanges = [];
  const ids = new WeakMap(); let nid = 0;
  const id = o => (o && typeof o === 'object' ? (ids.get(o) || (ids.set(o, ++nid), nid)) : String(o));
  const fp = () => lights.map(l => (chainVisible(l) ? (l.castShadow ? 'S' : 'V') : '-')).join('') + '|fog:' + id(scene.fog) + '|env:' + id(scene.environment) + '|sm:' + renderer.shadowMap.enabled + renderer.shadowMap.type + '|bg:' + id(scene.background);
  const O = THREE.Object3D.prototype, add0 = O.add, rem0 = O.remove;
  const lightName = l => `${l.type}:${l.name || ''} in ${(l.parent && (l.parent.name || l.parent.type)) || '?'}`;
  O.add = function (...objs) { const r = add0.apply(this, objs); if (P.recording) objs.forEach(o => o && o.traverse && o.traverse(x => { if (x.isLight) { lights.push(x); P.stateChanges.push({ t: performance.now(), f: 'light added ' + lightName(x) + ' / ' + (new Error().stack || '').split('\n').slice(2, 5).map(z => z.trim().replace(/^.*\//, '')).join(' < '), lights: '' }); } })); return r; };
  O.remove = function (...objs) { if (P.recording) objs.forEach(o => o && o.traverse && o.traverse(x => { if (x.isLight) P.stateChanges.push({ t: performance.now(), f: 'light removed ' + lightName(x), lights: '' }); })); return rem0.apply(this, objs); };
  const watch = () => { if (P.recording) { const f = fp(); if (f !== last) { P.stateChanges.push({ t: performance.now(), f, lights: lights.map(l => l.type + ':' + (l.name || l.parent && l.parent.name || '')).join(',') }); last = f; } } requestAnimationFrame(watch); };
  requestAnimationFrame(watch);
  scene.traverse(o => { const m = o.material; if (Array.isArray(m)) m.forEach(x => tag(x, 'old')); else tag(m, 'old'); });
  const proto = THREE.Material.prototype, f0 = proto.onBeforeCompile;
  proto.onBeforeCompile = function (...a) { if (P.recording && !this.__perfTraced) P.compiles.push({ t: performance.now(), kind: 'new', what: `${this.type}:${this.name || ''}:${this.uuid.slice(0, 6)}` }); return f0.apply(this, a); };
}

// The camera path. Points are { x, z, dist, pitch, yaw }; a segment eases linearly from one to the next.
function buildPath(withLa) {
  /* global SITE, LA_ORIGIN */
  const T = SITE.town, Q = SITE.quarry, F = SITE.farmSites[0];
  const tc = { x: (T.minX + T.maxX) / 2, z: (T.minZ + T.maxZ) / 2 };
  const qc = { x: (Q.minX + Q.maxX) / 2, z: (Q.minZ + Q.maxZ) / 2 };
  const fc = { x: (F.minX + F.maxX) / 2, z: (F.minZ + F.maxZ) / 2 };
  const P = (x, z, dist, pitch, yaw) => ({ x, z, dist, pitch, yaw });
  const segs = [];
  const seg = (name, ms, from, to) => segs.push({ name, ms, from, to });
  const orbit = (name, c, dist, pitch, ms, steps = 4) => {
    for (let i = 0; i < steps; i++) seg(name, ms / steps, P(c.x, c.z, dist, pitch, (i / steps) * Math.PI * 2), P(c.x, c.z, dist, pitch, ((i + 1) / steps) * Math.PI * 2));
  };
  orbit('town-orbit', tc, 26, 0.45, 12000);
  seg('town-street', 5000, P(T.minX + 4, tc.z, 9, 0.22, Math.PI / 2), P(T.maxX - 4, tc.z, 9, 0.22, Math.PI / 2));
  seg('town-street', 5000, P(tc.x, T.minZ + 3, 9, 0.22, 0), P(tc.x, T.maxZ - 3, 9, 0.22, 0));
  seg('to-quarry', 10000, P(tc.x, tc.z, 45, 0.6, 0), P(qc.x, qc.z, 45, 0.6, 0.8));
  orbit('quarry-orbit', qc, 40, 0.5, 10000);
  seg('to-farm', 14000, P(qc.x, qc.z, 50, 0.6, 0.8), P(fc.x, fc.z, 50, 0.6, -0.8));
  orbit('farm-orbit', fc, 45, 0.45, 10000);
  seg('to-lake', 10000, P(fc.x, fc.z, 45, 0.6, -0.8), P(60, 16, 20, 0.3, Math.PI));
  seg('lake-shore', 10000, P(60, 16, 20, 0.3, Math.PI), P(-60, 16, 20, 0.3, Math.PI));
  if (withLa && typeof LA_ORIGIN !== 'undefined') {
    const L = LA_ORIGIN;
    seg('la-arrive', 3000, P(L.x, L.z, 60, 0.7, 0), P(L.x, L.z, 60, 0.7, 0));
    orbit('la-orbit', L, 60, 0.6, 12000);
    seg('la-street', 8000, P(L.x - 60, L.z, 12, 0.25, Math.PI / 2), P(L.x + 60, L.z, 12, 0.25, Math.PI / 2));
  }
  return segs;
}

// Drives the Explore camera along the path by time (the same places at any frame rate)
function startPath(segs) {
  /* global exploreCam, state, exploreGroundAt, THREE */
  const P = window.__perf;
  const total = segs.reduce((s, g) => s + g.ms, 0);
  const t0 = performance.now();
  const at = (elapsed) => {
    let e = elapsed;
    for (const g of segs) {
      if (e <= g.ms) {
        const u = e / g.ms, L = (a, b) => a + (b - a) * u;
        return { name: g.name, x: L(g.from.x, g.to.x), z: L(g.from.z, g.to.z), dist: L(g.from.dist, g.to.dist), pitch: L(g.from.pitch, g.to.pitch), yaw: L(g.from.yaw, g.to.yaw) };
      }
      e -= g.ms;
    }
    return null;
  };
  const orig = window.exploreCameraUpdate;
  return new Promise(resolve => {
    window.exploreCameraUpdate = function (...a) {
      const p = at(performance.now() - t0);
      if (!p) { window.exploreCameraUpdate = orig; P.seg = ''; resolve(total); return orig.apply(this, a); }
      P.seg = p.name;
      state.cameraMode = 'explore';
      exploreCam.fly = null;
      exploreCam.lastInput = Date.now();
      const y = (typeof exploreGroundAt === 'function' ? exploreGroundAt(p.x, p.z) : 0) + 0.4;
      for (const k of ['cur', 'goal']) {
        if (!exploreCam[k]) exploreCam[k] = { target: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10 };
        exploreCam[k].target.set(p.x, y, p.z);
        exploreCam[k].yaw = p.yaw; exploreCam[k].pitch = p.pitch; exploreCam[k].dist = p.dist;
      }
      exploreCam.driving = true;
      return orig.apply(this, a);
    };
  });
}

// Two kinds of bad frame: a hitch (this frame took 50 ms longer than the frames around it: a stutter,
// whatever the device's steady speed) and a CPU spike (the game's own frame code ran over 50 ms).
// SwiftShader's steady frame is slow because it draws on the CPU, so the hitches and CPU spikes are the
// numbers to compare between runs; plain frames over 50 ms are reported too.
function analyse(data) {
  const { frames, work, longtasks, resources } = data;
  const rows = [];
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1], b = frames[i];
    rows.push({ newProgs: b.newProgs, seg: b.seg || a.seg, dt: b.ts - a.ts, from: a.ts, to: b.ts, dProg: b.prog - a.prog, dTex: b.tex - a.tex, dGeo: b.geo - a.geo, dHeap: b.heap - a.heap, calls: b.calls, tris: b.tris, cpu: 0 });
  }
  const frameWork = work.filter(w => w.name === 'animateDiorama');
  let j = 0;
  for (const r of rows) {
    while (j < frameWork.length && frameWork[j].start < r.from) j++;
    for (let k = j; k < frameWork.length && frameWork[k].start < r.to; k++) r.cpu += frameWork[k].dur;
  }
  const W = 15;
  rows.forEach((r, i) => {
    const near = rows.slice(Math.max(0, i - W), i + W + 1).map(x => x.dt).sort((x, y) => x - y);
    r.base = near[Math.floor(near.length / 2)];
    r.hitch = r.dt > r.base + SPIKE_MS;
    r.cpuSpike = r.cpu > SPIKE_MS;
  });
  const stats = (list) => {
    if (!list.length) return null;
    const dts = list.map(r => r.dt).sort((x, y) => y - x);
    const sum = dts.reduce((s, v) => s + v, 0);
    const n1 = Math.max(1, Math.ceil(dts.length / 100));
    const worst = dts.slice(0, n1).reduce((s, v) => s + v, 0) / n1;
    const cpus = list.map(r => r.cpu).sort((x, y) => x - y);
    return { frames: dts.length, avgFps: +(1000 * dts.length / sum).toFixed(1), low1Fps: +(1000 / worst).toFixed(1), medianMs: +dts[Math.floor(dts.length / 2)].toFixed(1), worstMs: +dts[0].toFixed(1),
      over50: dts.filter(v => v > SPIKE_MS).length, hitches: list.filter(r => r.hitch).length, cpuSpikes: list.filter(r => r.cpuSpike).length,
      cpuMedianMs: +cpus[Math.floor(cpus.length / 2)].toFixed(1), cpuMaxMs: +cpus[cpus.length - 1].toFixed(1) };
  };
  const bySeg = {};
  rows.forEach(r => { (bySeg[r.seg] = bySeg[r.seg] || []).push(r); });
  const spikes = rows.filter(r => r.hitch || r.cpuSpike).map(r => {
    // The work that ran in this frame's window (it delayed this frame)
    const inside = (s, d) => s + d > r.from && s < r.to;
    const agg = {};
    work.filter(w => w.name !== 'animateDiorama' && inside(w.start, w.dur)).forEach(w => { agg[w.name] = (agg[w.name] || 0) + w.dur; });
    const top = Object.entries(agg).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([n, d]) => `${n} ${d.toFixed(0)}ms`);
    const causes = [];
    if (r.dProg > 0) causes.push(`shader compile x${r.dProg}` + (r.newProgs ? ` (${[...new Set(r.newProgs.map(n => n.replace(/#.*/, '')))].join(',')})` : ''));
    if (r.dTex > 0) causes.push(`texture upload x${r.dTex}`);
    if (r.dGeo > 0) causes.push(`geometry upload x${r.dGeo}`);
    if (r.dHeap < -2e6) causes.push(`GC (heap ${(r.dHeap / 1e6).toFixed(1)} MB)`);
    const lt = longtasks.filter(l => inside(l.start, l.dur));
    if (lt.length) causes.push(`long task ${lt.map(l => l.dur.toFixed(0)).join('+')}ms`);
    const res = resources.filter(x => x.end > r.from && x.end <= r.to).map(x => x.name);
    if (res.length) causes.push('loaded ' + res.slice(0, 4).join(', ') + (res.length > 4 ? ` +${res.length - 4}` : ''));
    const comp = (data.compiles || []).filter(c => c.t > r.from && c.t <= r.to).map(c => c.kind + ' rt=' + c.rt + ' ' + c.what + ' ' + '' + (c.stack ? ' STACK ' + c.stack : ''));
    return { compiles: comp, progs: r.newProgs, seg: r.seg, atMs: +r.to.toFixed(0), ms: +r.dt.toFixed(1), baseMs: +r.base.toFixed(1), cpuMs: +r.cpu.toFixed(1), kind: r.hitch && r.cpuSpike ? 'hitch+cpu' : r.hitch ? 'hitch' : 'cpu', causes, stages: top };
  });
  return { all: stats(rows), segments: Object.fromEntries(Object.entries(bySeg).map(([k, v]) => [k, stats(v)])), spikes };
}

// --cpu-profile: every stretch of main-thread JavaScript over 50 ms (one task), with the functions that
// took its time (self time) and the chain it ran under
function longRuns(profile) {
  const nodes = new Map(profile.nodes.map(n => [n.id, n]));
  const parent = new Map();
  profile.nodes.forEach(n => (n.children || []).forEach(c => parent.set(c, n.id)));
  const label = n => `${n.callFrame.functionName || '(anon)'} ${String(n.callFrame.url).replace(/^.*\//, '')}:${n.callFrame.lineNumber + 1}`;
  const rootOf = id => { const chain = []; for (let x = id; x !== undefined; x = parent.get(x)) chain.push(nodes.get(x)); return chain.reverse(); };
  const idle = n => ['(idle)', '(program)', '(garbage collector)', '(root)'].includes(n.callFrame.functionName);
  const runs = [];
  let cur = null;
  for (let i = 0; i < profile.samples.length; i++) {
    const n = nodes.get(profile.samples[i]), dt = (profile.timeDeltas[i + 1] || 0) / 1000;
    const chain = rootOf(n.id);
    const top = chain[1];
    if (!top || idle(n) && n.callFrame.functionName !== '(garbage collector)') { if (cur) { runs.push(cur); cur = null; } continue; }
    const key = label(top);
    if (!cur || cur.key !== key) { if (cur) runs.push(cur); cur = { key, ms: 0, self: {}, chains: {} }; }
    cur.ms += dt;
    const sl = label(n); cur.self[sl] = (cur.self[sl] || 0) + dt;
    const ch = chain.slice(1, 6).map(x => x.callFrame.functionName || '(anon)').join(' > '); cur.chains[ch] = (cur.chains[ch] || 0) + dt;
  }
  if (cur) runs.push(cur);
  const long = runs.filter(r => r.ms > 50).sort((a, b) => b.ms - a.ms);
  console.log(`CPU profile: ${profile.samples.length} samples, ${runs.length} stretches, ${long.length} over 50 ms (longest ${runs.reduce((m, r) => Math.max(m, r.ms), 0).toFixed(0)} ms)`);
  for (const r of long.slice(0, 12)) {
    console.log(`  ${r.ms.toFixed(0)} ms under ${r.key}`);
    Object.entries(r.self).sort((a, b) => b[1] - a[1]).slice(0, 6).forEach(([k, v]) => console.log(`      self ${v.toFixed(0).padStart(4)} ms  ${k}`));
    Object.entries(r.chains).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([k, v]) => console.log(`      chain ${v.toFixed(0).padStart(3)} ms  ${k}`));
  }
}

async function main() {
  const srv = await serve();
  const port = srv.address().port;
  const browser = await playwright.chromium.launch({ args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.route('**/*', r => (r.request().url().startsWith(`http://127.0.0.1:${port}`) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  const errors = [];
  page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.addInitScript(initProbe, [LEVEL, GRAPHICS]);
  const t0 = Date.now();
  await page.goto(`http://127.0.0.1:${port}/index.html`, { timeout: 300000 });
  await page.waitForFunction(() => typeof exploreCam !== 'undefined' && exploreCam.ready && typeof renderer !== 'undefined', null, { timeout: 300000, polling: 500 });
  // Winter noon (the calendar starts its day count at startDayOfYear)
  await page.evaluate(() => { const c = ensureCalendar(); c.epoch = Date.now(); c.startDayOfYear = 10; c.startHour = 12; });
  if (WITH_LA) {
    await page.evaluate(async () => { await ensureLaLoaded(); if (typeof laSetUnlocked === 'function') laSetUnlocked(true, 'test'); });
  }
  // Let boot-time model loads finish, then settle
  await page.waitForFunction(() => typeof realModelQueue === 'undefined' || (realModelQueue.length === 0 && realModelLoading === 0), null, { timeout: 180000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(SETTLE_MS);
  const bootMs = Date.now() - t0;
  const info = await page.evaluate(() => ({ nodes: (() => { let n = 0; scene.traverse(() => n++); return n; })(), standIns: typeof steadyLights !== 'undefined' ? steadyLights.want : null, graphics: typeof graphicsLevel !== 'undefined' ? graphicsLevel : '?', warmed: typeof shaderWarm !== 'undefined' ? shaderWarm.built : null, level: typeof perfActiveLevel === 'function' ? perfActiveLevel() : '?', season: worldNow().season, gl: (() => { try { const g = renderer.getContext(); const d = g.getExtension('WEBGL_debug_renderer_info'); return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : '?'; } catch (e) { return '?'; } })() }));
  await page.evaluate(wrapStages);
  if (TRACE) await page.evaluate(traceCompiles);
  if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.evaluate(() => { window.__perf.recording = true; });
  const segs = await page.evaluate(buildPath, WITH_LA);
  await page.evaluate(`(${startPath.toString()})(${JSON.stringify(segs)})`);
  const pathMs = segs.reduce((s, g) => s + g.ms, 0);
  await page.waitForFunction(() => window.__perf.seg === '' && window.__perf.frames.length > 10, null, { timeout: pathMs + 600000, polling: 1000 });
  const data = await page.evaluate(() => { const P = window.__perf; P.recording = false; return { frames: P.frames, work: P.work, longtasks: P.longtasks, resources: P.resources, compiles: P.compiles || [], stateChanges: P.stateChanges || [] }; });
  const profile = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  await browser.close();
  srv.close();
  if (profile) longRuns(profile);
  data.frames = data.frames.filter(f => f.seg);
  const res = analyse(data);
  if (TRACE) { console.log('State changes (lights visible/shadow, fog, environment, shadow map):'); (data.stateChanges || []).forEach((c, i) => console.log(`  +${c.t.toFixed(0)}ms ${c.f}` + (i === 0 ? `\n    lights: ${c.lights}` : ''))); }
  const report = { when: new Date().toISOString(), graphics: info.graphics, level: info.level, season: info.season, gl: info.gl, bootMs, pathMs, pageErrors: errors.length, ...res };
  console.log(`perf-paths: graphics ${info.graphics}, draw distance ${info.level}, ${info.season}, ${info.gl}; boot ${(bootMs / 1000).toFixed(0)} s; page errors ${errors.length}; shaders warmed before the path ${info.warmed}; scene nodes ${info.nodes}; steady light count ${JSON.stringify(info.standIns)}`);
  const line = (k, s) => `${k.padEnd(14)} ${String(s.frames).padStart(5)} fr  avg ${String(s.avgFps).padStart(5)} fps  1%low ${String(s.low1Fps).padStart(5)}  median ${String(s.medianMs).padStart(6)} ms  worst ${String(s.worstMs).padStart(6)}  >${SPIKE_MS}ms ${String(s.over50).padStart(4)}  hitches ${String(s.hitches).padStart(3)}  cpu>${SPIKE_MS}ms ${String(s.cpuSpikes).padStart(3)}  cpu median/max ${s.cpuMedianMs}/${s.cpuMaxMs} ms`;
  console.log(line('ALL', res.all));
  for (const [k, s] of Object.entries(res.segments)) console.log('  ' + line(k, s));
  console.log(`Hitches (frame >= ${SPIKE_MS} ms over its neighbours) and CPU spikes (frame code > ${SPIKE_MS} ms):`);
  for (const s of res.spikes) console.log(`  ${s.seg.padEnd(14)} +${s.atMs}ms ${s.kind.padEnd(9)} ${String(s.ms).padStart(6)} ms (usual ${s.baseMs}, code ${s.cpuMs}) | ${s.causes.join('; ') || '-'} | ${s.stages.join(', ')}`);
  if (errors.length) console.log('Page errors:\n  ' + errors.slice(0, 5).join('\n  '));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
}

main().catch(e => { console.error(e); process.exit(1); });
