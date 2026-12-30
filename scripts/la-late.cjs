// BUG-741: which pictures LA still waits for when the black lifts, on the real trip there, and for how long.
//   node scripts/la-late.cjs [--site dir] [--graphics high] [--cpu 3] [--delay ms] [--kbps n] [--fail regex [--fails 2]] [--files] [--ride]
//   --delay: every picture of assets/textures/ comes so much later; --kbps: the whole line, from when the train leaves (a real browser's
//   own brake); --fail: these never come, or only after so many --fails for each. The drawing itself is left out, the shaders are not. --files: what was asked for when. --ride: the train at its own speed (else ten times as fast).
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(opt('site', path.join(__dirname, '..', '_site'))), GFX = opt('graphics', 'high'), CPU = +opt('cpu', 1), DELAY = +opt('delay', 0), KBPS = +opt('kbps', 0), FAIL = opt('fail', null) && new RegExp(opt('fail', ''));
require('./perf-lib.cjs').levelOf(GFX);
const T = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const FAILS = +opt('fails', 1e9), failed = {};
let slow = false; const asked = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  const f = path.join(ROOT, u); asked.push([Date.now(), u]);
  if (!f.startsWith(ROOT) || (slow && FAIL && FAIL.test(u) && (failed[u] = (failed[u] || 0) + 1) <= FAILS) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  setTimeout(() => { r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); fs.createReadStream(f).pipe(r); }, slow && /assets\/textures\//.test(u) ? DELAY : 0);
});
/* global THREE, laSetPhase:writable, laTrip, laWorld, laUnlocked, laSetUnlocked, ensureLaLoaded, laTripStart, keloIsFree, laHomeStation, indoorTrip, tripWalk:writable, laRun:writable, laWalkTo:writable, laLife:writable, state, renderer, scene, LA_TIME_SCALE:writable */
srv.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 160, height: 90 } }), cdp = await p.context().newCDPSession(p), errs = [];
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(g => {
    for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[m] = () => {};
    const ge = WebGL2RenderingContext.prototype.getExtension; WebGL2RenderingContext.prototype.getExtension = function (n) { const x = ge.call(this, n); if (x && /multi_draw/i.test(n)) for (const m in x) if (/^multiDraw/.test(m)) x[m] = () => {}; return x; };
    localStorage.setItem('kelo-graphics', g); localStorage.setItem('kelo1_fps_cap', '0');
    const hold = () => { try { if (!window.__go) state.isBusy = true; } catch (e) {} requestAnimationFrame(hold); }; requestAnimationFrame(hold);
  }, GFX);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'load' }); await sleep(11000);
  await p.evaluate(async ride => {
    await ensureLaLoaded(); await new Promise(r => setTimeout(r, 1500)); if (!laUnlocked()) laSetUnlocked(true, 'test');
    const Q = window.__q = { phases: [], seen: [], lit: 0, gaps: [] }, set = laSetPhase;
    laSetPhase = x => { Q.phases.push([x, Math.round(performance.now())]); return set(x); };
    LA_TIME_SCALE = 1; laLife = () => {}; tripWalk = async pts => { const q = pts[pts.length - 1]; if (indoorTrip.pos) Object.assign(indoorTrip.pos, { x: q.x, y: q.y, z: q.z }); }; laWalkTo = async () => true;
    const run = laRun; if (!ride) laRun = async (...a) => { LA_TIME_SCALE = 0.1; try { return await run(...a); } finally { LA_TIME_SCALE = 1; } };
    // a picture is late when its place is empty (three.js then lays black there) or it only has its stand-in
    const late = () => {
      const out = {}, done = new Set(); let things = 0;
      const root = [laWorld.group, laWorld.floors]; root.forEach(g => g.traverse(o => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach(m => {
        const props = renderer.properties.get(m), list = ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'alphaMap'].map(k => [k, m[k]]); for (const k in props.uniforms || {}) { const v = props.uniforms[k] && props.uniforms[k].value; if (v && v.isTexture && !v.isRenderTargetTexture && !list.some(q => q[1] === v)) list.push([k, v]); }
        let hit = false; list.forEach(([k, t]) => { if (!t || !t.isTexture || t.isRenderTargetTexture) return; const empty = !t.image, stand = Boolean(t.userData && t.userData.standIn); if (!empty && !stand) return; hit = true; if (done.has(m.uuid + k)) return; done.add(m.uuid + k); const n = `${empty ? 'BLACK' : 'plain'} ${k} of ${m.name || m.userData.finish || m.userData.surfaceKey || '#' + m.color.getHexString()}`; out[n] = (out[n] || 0) + 1; }); if (hit) things++; });
      })); return { things, out };
    };
    let last = 0, was = null; const tick = t => { if (last && Q.phases.some(q => q[0] === 'riding-out')) Q.gaps.push(Math.round(t - last)); last = t;
      if (!Q.lit && laTrip.enterAt && laTrip.buildMs && laWorld) { Q.lit = Math.round(performance.now()); Q.buildMs = laTrip.buildMs; Q.gapsDark = Q.gaps.splice(0).sort((a, c) => c - a).slice(0, 4); }
      if (Q.lit && performance.now() - Q.lit < 20000 && !(Q.next > performance.now())) { Q.next = performance.now() + 500; const l = late(), k = JSON.stringify(l.out); if (k !== was) { was = k; Q.seen.push([Math.round(performance.now() - Q.lit), l]); } }
      requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  }, Boolean(opt('ride', false)));
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  slow = true; const t0 = Date.now(); let went = false;
  while (!went && Date.now() - t0 < 60000) { went = await p.evaluate(() => { window.__go = true; state.isBusy = false; if (typeof keloIsFree === 'function' && !keloIsFree()) return false; const e = laHomeStation().entrance; state.botPos = { x: e.x + 3, z: e.z + 3 }; state.targetPos = { ...state.botPos }; laTripStart('probe'); return laTrip.busy; }); if (!went) await sleep(500); }
  if (KBPS) { await p.waitForFunction(() => window.__q.phases.some(q => q[0] === 'boarding'), null, { timeout: 120000 }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: KBPS * 125, uploadThroughput: KBPS * 125 }); }
  let ok = true; try { await p.waitForFunction(() => window.__q.lit, null, { timeout: 170000, polling: 250 }); await sleep(8000 + DELAY); } catch (e) { ok = false; }
  const Q = await p.evaluate(() => window.__q), at = n => (Q.phases.find(q => q[0] === n) || [])[1];
  console.log(JSON.stringify({ site: path.basename(ROOT), GFX, CPU, DELAY, KBPS, ok, errs: errs.slice(0, 3), ride: at('tunnel-out') - at('riding-out'), blackToLit: Q.lit - at('tunnel-out'), buildMs: Q.buildMs, gapsDark: Q.gapsDark, gapsSeen: Q.gaps.sort((a, c) => c - a).slice(0, 4) }));
  Q.seen.forEach(([t, l]) => console.log(`+${t} ms: ${l.things} things`, JSON.stringify(l.out).slice(0, 1500)));
  if (opt('files', false)) console.log(asked.filter(q => q[0] >= t0).map(q => `${q[0] - t0} ${q[1]}`).join('\n'));
  await b.close(); srv.close(); process.exit(ok ? 0 : 1);
});
