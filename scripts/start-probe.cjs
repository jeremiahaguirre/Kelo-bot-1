// Where the start goes, several built sites in turns: page to first picture, step by step.
//   node scripts/start-probe.cjs <name=siteDir>[,<name=siteDir>...] [rounds] [high|balanced|fast]
//   HOLD=1 he stays where he starts   AFTER=3 seconds watched after the showing (30 for the longest frame)   WARM=1 a second start in the same browser (files and code cached)
//   FILES=1 every script's own top level (marks put between the bundle's files)   SIZE=390x844 a phone's window   SAVE=file.json localStorage of an old save
//   NET=20 a line of so many Mbit a second, PING=40 ms   THREADS=1 which threads are busy   GL=1 the GL calls the page stands still in   STEPS=1 the slowest DOMContentLoaded handlers and timers   NODRAW=1 GL draws skipped   LIGHT=1 empty shaders as well: the game's own work, little scatter   PROF=file.cpuprofile up to the showing, PROFAFTER=file from 4 s after it on   OUT=file.json
const fs = require('fs'), path = require('path'), http = require('http'), zlib = require('zlib'), { chromium } = require('playwright');
const SITES = process.argv[2].split(',').map(s => { const [name, dir] = s.split('='); return { name, dir: path.resolve(dir) }; });
const ROUNDS = Number(process.argv[3] || 5), LEVEL = process.argv[4] || 'high', E = process.env, AFTER = Number(E.AFTER || 3);
const [W, H] = (E.SIZE || '1280x720').split('x').map(Number), SAVE = E.SAVE ? JSON.parse(fs.readFileSync(E.SAVE, 'utf8')) : null;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
function marked(f) {   // (the bundle with a mark before each file: the source map knows where each begins)
  const map = JSON.parse(fs.readFileSync(f + '.map', 'utf8')), lines = fs.readFileSync(f, 'utf8').split('\n');
  map.sections.forEach(s => { const l = s.offset.line; lines[l] = `__ft(${JSON.stringify(s.map.sources[0])});` + lines[l]; });
  return Buffer.from(lines.join('\n') + '\n;__ft("end");');
}
function serve(site) {
  const kept = new Map();
  const srv = http.createServer((rq, res) => {
    let p = decodeURIComponent(new URL(rq.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(site.dir, p);
    if (!f.startsWith(site.dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    if (!kept.has(p)) kept.set(p, E.FILES && /\/js\/kelo\.\w+\.js$/.test(p) ? marked(f) : fs.readFileSync(f));
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
    res.end(kept.get(p));
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}
function inPage(o) {
  if (!localStorage.getItem('__probe')) { if (o.save) for (const k in o.save) localStorage.setItem(k, o.save[k]); localStorage.setItem('__probe', '1'); }
  localStorage.setItem('kelo-graphics', o.level); localStorage.setItem('kelo1_perf_level', 'high'); if (o.cap0) localStorage.setItem('kelo1_fps_cap', '0');
  const now = () => performance.now(), S = window.__s = { files: [], steps: [], gl: [], frames: [], draws: 0, busy: [], after: [], work: [], shown: 0, drawn: 0, even: 0 };
  let prev = null; window.__ft = f => { const t = now(); if (prev) S.files.push([prev.f, t - prev.t]); else S.firstFile = t; prev = { f, t }; if (f === 'end') S.lastFile = t; };
  const say = (kind, f) => kind + ' ' + String(f).replace(/\s+/g, ' ').slice(0, 110);
  const timed = (kind, f) => typeof f !== 'function' ? f : function () { const t = now(); try { return f.apply(this, arguments); } finally { const d = now() - t; if (d > 8) S.steps.push([say(kind, f), d, t]); } };
  if (o.steps) {
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (n, f, x) { return add.call(this, n, n === 'DOMContentLoaded' || n === 'load' ? timed(n, f) : f, x); };
    const st = window.setTimeout; window.setTimeout = (f, ...a) => st(timed('timeout', f), ...a);
  }
  // (software drawing holds the page up for tens of seconds at High: from the showing on nothing is drawn, with NODRAW never)
  const pr = WebGL2RenderingContext.prototype, off = () => o.nodraw || S.shown;
  for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = pr[m]; pr[m] = function (...a) { S.draws++; if (!off()) return f.apply(this, a); }; }
  const ge = pr.getExtension; pr.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n) && !x.kept) { x.kept = true; for (const m of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL']) { const f = x[m].bind(x); x[m] = (...a) => { S.draws++; if (!off()) f(...a); }; } } return x; };
  // (LIGHT: every shader becomes an empty one, so what is left is the game's own work: software drawing spends 0.2 s of processor time on each)
  if (o.light) { const src = pr.shaderSource; pr.shaderSource = function (s, x) { return src.call(this, s, /gl_Position/.test(x) ? '#version 300 es\nvoid main(){gl_Position=vec4(0.);}' : '#version 300 es\nprecision mediump float;out vec4 c;void main(){c=vec4(0.);}'); }; }
  if (o.gl) for (const m of Object.getOwnPropertyNames(pr)) {   // (the calls that stand still: whoever asks for an answer waits for everything sent before)
    let f; try { f = pr[m]; } catch (e) { continue; } if (typeof f !== 'function' || m === 'constructor') continue;
    pr[m] = function (...a) { const t = now(), r = f.apply(this, a), d = now() - t; if (d > 100) { Error.stackTraceLimit = 40; S.gl.push([m, d, t, new Error().stack.split('\n').slice(2).map(x => (x.match(/at (?:Object\.|async |new )?([\w$.]+)/) || [])[1]).filter(x => x && x.length > 3 && !/^http|^\$|^WebGLRenderer\.<|^renderObject/.test(x)).slice(0, 12).join('<')]); } return r; };
  }
  const shownNow = () => { S.shown = now(); try { S.models = [realModelQueue.length, realModelLoading]; S.programs = renderer.info.programs.length; } catch (e) { /* not made yet */ } };
  // (what the page itself works in a frame, whatever the drawing takes: all its frame callbacks together)
  const raf = window.requestAnimationFrame; let busyAt = -1, busy = 0;
  window.requestAnimationFrame = f => raf.call(window, at => { const t = now(); try { f(at); } finally { if (at !== busyAt) { if (S.shown && busyAt > 0) S.busy.push([busyAt - S.shown, busy]); busyAt = at; busy = 0; } busy += now() - t; } });
  let last = now(), even = 0;
  const tick = () => {
    if (o.hold) try { if (!S.held && typeof decideNextAction === 'function') { S.held = true; decideNextAction = async () => {}; } if (S.held) { runAutonomousLifeTick = runFamiliarRoutineTick = doWhenFree = () => false; state.targetPos = { x: state.botPos.x, z: state.botPos.z }; } } catch (e) { /* not there yet */ }
    const t = now(), d = t - last; if (d > 50) S.frames.push([last, d]); if (S.shown) { S.after.push(d); if (S.after.length % 40 === 0) {   // (what a frame has to do: draws, things in sight, of them with a shape, lamps, shaders)
        let n = 0, m = 0, l = 0; scene.traverseVisible(o => { n++; if (o.isMesh) m++; if (o.isPointLight || o.isSpotLight) l++; });
        S.work.push([t - S.shown, Math.round((S.draws - (S.was || 0)) / 40), n, m, l, renderer.info.programs.length]); } if (S.after.length % 40 === 0) S.was = S.draws; }
    try {
      if (!S.warm0 && keloShaderWarmup.t0) S.warm0 = keloShaderWarmup.t0;
      if (!S.drawn && keloShaderWarmup.frame !== null) { S.warm = keloShaderWarmup.ms; if (renderer.info.render.frame > keloShaderWarmup.frame) S.drawn = t; }
      if (!S.shown && S.drawn && renderer.domElement.style.opacity === '1') shownNow();
      if (S.shown && !S.even) { even = d < 100 ? even + 1 : 0; if (even >= 5) S.even = t; }
    } catch (e) { /* not there yet */ }
    last = t; requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// THREADS=1: processor time of each of the browser's threads from 2 s after the showing on, ms a second
function threads() {
  const out = {}; for (const pid of fs.readdirSync('/proc')) { if (!/^\d+$/.test(pid)) continue; let cmd; try { cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8'); } catch (e) { continue; } if (!/chrom|headless/i.test(cmd) || /node/.test(cmd.split('\0')[0])) continue;
    const kind = (cmd.match(/--type=([\w-]+)/) || [0, 'browser'])[1]; let ids = []; try { ids = fs.readdirSync(`/proc/${pid}/task`); } catch (e) { /* gone */ }
    for (const t of ids) try { const q = fs.readFileSync(`/proc/${pid}/task/${t}/stat`, 'utf8'), n = q.slice(q.indexOf('(') + 1, q.lastIndexOf(')')), v = q.slice(q.lastIndexOf(')') + 2).split(' '); const k = `${kind}/${t === pid ? 'MAIN' : n.replace(/[\d/]+$/, '')}`; out[k] = (out[k] || 0) + (Number(v[11]) + Number(v[12])) * 10; } catch (e) { /* gone */ } }
  return out;
}
async function start(ctx, base, site, kind) {
  const page = await ctx.newPage(); let errors = 0; page.on('pageerror', e => { errors++; if (E.SAY) console.log(String(e)); });
  let cdp = null;
  if (E.NET) { const c = await ctx.newCDPSession(page), b = Number(E.NET) * 125000; await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: Number(E.PING || 40), downloadThroughput: b, uploadThroughput: b / 4 }); }
  if (E.PROF) { cdp = await ctx.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }
  await page.goto(base + '/index.html', { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__s && window.__s.shown, null, { timeout: 40000, polling: 200 }).catch(async e => {
    console.log(`${site.name} ${kind}: not shown in 40 s, ${errors} page errors`, await Promise.race([page.evaluate(() => { const S = window.__s, g = f => { try { return f(); } catch (x) { return String(x); } }; return JSON.stringify({ state: document.readyState, files: S.files.length, at: performance.now() | 0, warm: g(() => keloShaderWarmup), frame: g(() => renderer.info.render.frame), opacity: g(() => renderer.domElement.style.opacity), frames: S.frames.slice(-5) }); }), new Promise(r => setTimeout(r, 5000, 'the page does not answer'))]));
    throw e;
  });
  if (cdp) fs.writeFileSync(`${E.PROF}.${site.name}`, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  if (E.PROFAFTER) { await page.waitForTimeout(4000); cdp = await ctx.newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
  if (E.THREADS) { await page.waitForTimeout(2000); const a = threads(), t = Date.now(); await page.waitForTimeout(8000); const b = threads(), d = (Date.now() - t) / 1000; console.log(`${site.name} threads, ms a second: ` + Object.keys(b).map(k => [k, Math.round((b[k] - (a[k] || 0)) / d)]).filter(x => x[1] > 4).sort((x, y) => y[1] - x[1]).map(x => x.join(' ')).join(', ')); }
  await page.waitForTimeout(AFTER * 1000);
  if (E.PROFAFTER) fs.writeFileSync(`${E.PROFAFTER}.${site.name}`, JSON.stringify((await cdp.send('Profiler.stop')).profile));
  const r = await page.evaluate(() => {
    const S = window.__s, n = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
    const js = res.find(x => /\/js\/kelo\.\w+\.js/.test(x.name)) || {}, by = res.filter(x => x.responseEnd < S.shown);
    return { ...S, js: js.responseEnd, interactive: n.domInteractive, dclEnd: n.domContentLoadedEventEnd, requests: by.length, bytes: by.reduce((a, x) => a + x.decodedBodySize, 0), glb: by.filter(x => /\.glb/.test(x.name)).length, pictures: by.filter(x => /\.(webp|jpg|png|hdr|ktx2)/.test(x.name)).length };
  });
  await page.close();
  console.error(`${site.name} ${kind}: shown ${Math.round(r.shown)}`);
  return { site: site.name, kind, errors, ...r };
}
const med = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
(async () => {
  const srvs = []; for (const s of SITES) srvs.push(await serve(s));
  const all = [];
  for (let r = 0; r < ROUNDS; r++) for (let i = 0; i < SITES.length; i++) {
    const k = (i + r) % SITES.length, site = SITES[k], base = `http://127.0.0.1:${srvs[k].address().port}`;
    const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] });   // (page.route would switch the browser's cache off)
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: W < 600 });
    await ctx.addInitScript(inPage, { level: LEVEL, save: SAVE, steps: Boolean(E.STEPS), gl: Boolean(E.GL), light: Boolean(E.LIGHT), nodraw: Boolean(E.NODRAW || E.LIGHT), cap0: Boolean(E.UNCAPPED), hold: Boolean(E.HOLD) });
    all.push(await start(ctx, base, site, 'cold'));
    if (E.WARM) { await start(ctx, base, site, 'second'); all.push(await start(ctx, base, site, 'warm')); }   // (the code is only kept from the second start on)
    await browser.close();
  }
  srvs.forEach(s => s.close());
  const COLS = { 'file here': r => r.js, 'code run': r => r.interactive - r.js, 'world built': r => r.dclEnd - r.interactive, 'to warm-up': r => r.warm0 - r.interactive, 'warm-up': r => r.warm, 'drawn': r => r.drawn, 'SHOWN': r => r.shown, 'even': r => r.even, 'worst after': r => Math.max(0, ...r.frames.filter(f => f[0] >= r.shown).map(f => f[1])), 'glb': r => r.glb, 'pics': r => r.pictures, 'MB': r => r.bytes / 1e6, 'shaders': r => r.programs, 'models missing': r => r.models && r.models[0] + r.models[1] };
  console.log(`${LEVEL} ${W}x${H}, ${ROUNDS} rounds, medians in ms\n` + ['site', ...Object.keys(COLS)].join(' | '));
  for (const kind of ['cold', 'warm']) for (const s of SITES) {
    const R = all.filter(r => r.site === s.name && r.kind === kind); if (!R.length) continue;
    console.log([s.name + ' ' + kind, ...Object.values(COLS).map(f => Math.round(med(R.map(f))))].join(' | ') + `   shown: ${R.map(r => Math.round(r.shown)).join(' ')}  errors ${R.reduce((a, r) => a + r.errors, 0)}`);
  }
  if (AFTER >= 5) for (const r of all) { const f = r.frames.filter(x => x[0] >= r.shown); console.log(`${r.site} ${r.kind}: after the showing, longest frames ms (s after it): ` + f.slice().sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => `${Math.round(x[1])} (${((x[0] - r.shown) / 1000).toFixed(1)})`).join(', ') + `; over 50 ms: ${f.length}, over 100: ${f.filter(x => x[1] > 100).length}`); const q = [...r.after].sort((a, b) => a - b), at = p => Math.round(q[Math.floor(p * (q.length - 1))]); console.log(`   all ${q.length} frames: middle ${at(0.5)}, 90 % under ${at(0.9)}, 99 % under ${at(0.99)}, mean ${(q.reduce((a, d) => a + d, 0) / q.length).toFixed(1)} ms; own work from 4 s on: middle ${(l => l.length ? l[l.length >> 1].toFixed(1) : '-')(r.busy.filter(x => x[0] > 4000).map(x => x[1]).sort((a, b) => a - b))} ms; mean by quarters ${[0, 1, 2, 3].map(i => { const l = r.after.slice(i * q.length >> 2, (i + 1) * q.length >> 2); return (l.reduce((a, d) => a + d, 0) / l.length).toFixed(1); }).join(' ')}; draws, things in sight, shapes, lamps, shaders: ${r.work.filter((x, i) => i % Math.ceil(r.work.length / 4) === 0).map(x => x.slice(1).join('/')).join('  ')}`); }
  const table = (key, title, min) => { const names = new Map(); all.forEach(r => { const sum = {}; r[key].forEach(([n, d]) => { sum[n] = (sum[n] || 0) + d; }); for (const n in sum) { if (!names.has(n)) names.set(n, {}); (names.get(n)[r.site + ' ' + r.kind] ||= []).push(sum[n]); } });
    const cols = [...new Set(all.map(r => r.site + ' ' + r.kind))], rows = [...names].map(([n, v]) => [n, ...cols.map(c => Math.round(med(v[c] || [0])))]).filter(r => Math.max(...r.slice(1)) >= min).sort((a, b) => Math.max(...b.slice(1)) - Math.max(...a.slice(1)));
    console.log(title + ': ' + cols.join(' | ')); rows.slice(0, 32).forEach(r => console.log('  ' + r.slice(1).join(' | ') + '  ' + r[0])); };
  if (E.FILES) table('files', 'top level by file', 5);
  if (E.STEPS) table('steps', 'steps', 15);
  if (E.GL) all.forEach(r => console.log(`${r.site}: waits over 100 ms: ` + r.gl.filter(g => g[2] < r.shown).map(g => `\n   ${Math.round(g[1])} ms at ${Math.round(g[2])} ${g[0]} ${g[3]}`).join('')));
  if (E.OUT) fs.writeFileSync(E.OUT, JSON.stringify(all));
})().catch(e => { console.error(e); process.exit(1); });
