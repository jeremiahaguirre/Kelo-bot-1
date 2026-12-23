// Does a frame get dearer the longer he is held somewhere? One browser, one built site, nothing beside it.
//   node soak.cjs <checkout with _site> <ws3|ws1|home> [minutes=6] [level=high]
// every half minute: median and quarter mark of a frame's JavaScript, frames, renderer.info, objects in the scene, heap, timers, page nodes;
// at the end every top-level list, map or object of the game that grew, and what the profiler has more of than at the start
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
const [ROOT, MODE = 'ws3', MIN = '6', LEVEL = 'high'] = process.argv.slice(2);
const names = new Set(); for (const f of fs.readdirSync(path.join(ROOT, 'js'))) if (f.endsWith('.js')) for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/^(?:const|let|var) (.+)$/gm)) for (const q of m[1].matchAll(/(?:^|, )([A-Za-z_$][\w$]*) *= *(?:\[|\{|new (?:Set|Map)|\w+ \|\|)/g)) names.add(q[1]);
const SIZES = `(() => { const out = {}, n = v => Array.isArray(v) || ArrayBuffer.isView(v) ? v.length : v instanceof Map || v instanceof Set ? v.size : v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype ? Object.keys(v).length : -1;
  const see = (k, v) => { const s = n(v); if (s < 0) return; out[k] = s; if (Object.getPrototypeOf(v) === Object.prototype && s < 400) for (const i in v) { let w; try { w = v[i]; } catch (e) { continue; } const t = n(w); if (t >= 0) out[k + '.' + i] = t; } };
  ${[...names].map(q => `try { see('${q}', ${q}); } catch (e) {}`).join('\n')} return out; })()`;
const init = () => {
  const live = window.__live = { timeouts: new Set(), intervals: new Set(), raf: 0 };
  const st = window.setTimeout, ct = window.clearTimeout, si = window.setInterval, ci = window.clearInterval, ra = window.requestAnimationFrame;
  window.setTimeout = (f, ms, ...a) => { const id = st(() => { live.timeouts.delete(id); if (typeof f === 'function') f(...a); }, ms); live.timeouts.add(id); return id; };
  window.clearTimeout = id => { live.timeouts.delete(id); ct(id); };
  window.setInterval = (f, ms, ...a) => { const id = si(f, ms, ...a); live.intervals.add(id); return id; };
  window.clearInterval = id => { live.intervals.delete(id); ci(id); };
  window.requestAnimationFrame = f => { live.raf++; return ra.call(window, f); };
};
const med = (v, k = .5) => { v = v.slice().sort((a, b) => a - b); return v[Math.floor(v.length * k)] ?? NaN; };
(async () => {
  const srv = await serve(path.resolve(ROOT, '_site')), browser = await chromium.launch({ args: ['--enable-precise-memory-info'] });
  const { page, errors } = await boot(srv, { browser, level: LEVEL, nodraw: true, seed: 7, settle: 2000, init }), cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await page.evaluate(async mode => {
    window.__row = []; const an = animateDiorama; animateDiorama = function (...a) { if (window.__sit) window.__sit(); const t = performance.now(); try { return an.apply(this, a); } finally { window.__row.push(performance.now() - t); } };
    const cal = ensureCalendar(); cal.epoch -= ((10 - worldNow().hour + 24) % 24) / 24 * WORLD_DAY_MS; applyTimeOfDay();
    if (mode === 'home') return;
    const f = +mode[2];
    decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; noticeNewPlaces = async () => false; tryActivity = async () => false;
    buildWorkshop3D(); await new Promise(r => setTimeout(r, 1500)); wsBuildQueued(Infinity); if (typeof ML_FILES !== 'undefined') await Promise.all(Object.values(ML_FILES).map(q => q.promise));
    state.isPracticing = true; state.isBusy = true; const S = workshopSite(), y = f === 3 ? WS_F3 : f === 2 ? WS_F2 : WS_F1, p = siteToWorld(S, f === 3 ? -2.5 : .3, f === 3 ? 0 : 2.5, y);
    state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos };
    window.__sit = () => { _busyStuckSince = 0; Object.assign(indoorTrip, { active: true, site: S, pos: { ...p }, rotY: Math.PI, path: null, pose: null, cutLevel: f - 1 }); workshopTrip.active = true; workshopTrip.floor = f; };
    window.__sit();
    const a = wsGroup.localToWorld(new THREE.Vector3(f === 3 ? 0 : .3, y + 2.6, f === 3 ? 4.5 : 7)), b = wsGroup.localToWorld(new THREE.Vector3(f === 3 ? -4 : .3, y + 1.1, f === 3 ? -4.5 : 0));
    exploreCameraUpdate = () => { camera.position.copy(a); controls.target.copy(b); camera.lookAt(b); return true; };
  }, MODE);
  await page.waitForTimeout(15000);
  const profile = async () => { await cdp.send('Profiler.start'); await page.evaluate(() => { window.__row = []; }); await page.waitForTimeout(8000); const frames = await page.evaluate(() => window.__row.splice(0).length), { profile: p } = await cdp.send('Profiler.stop');
    const by = {}, id = new Map(p.nodes.map(n => [n.id, n])), up = new Map(); p.nodes.forEach(n => (n.children || []).forEach(c => up.set(c, n.id)));
    p.samples.forEach((s, i) => { const ms = p.timeDeltas[i] / 1000 / frames, seen = new Set(); let first = true; for (let q = s; q; q = up.get(q)) { const n = id.get(q).callFrame, k = n.functionName + ':' + n.lineNumber + ':' + n.columnNumber; if (seen.has(k)) continue; seen.add(k); const b = by[k] = by[k] || [0, 0]; if (first) b[0] += ms; b[1] += ms; first = false; } }); return by; };
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return +(await page.evaluate(() => performance.memory.usedJSHeapSize / 1e6)).toFixed(0); };
  const p0 = await profile(), s0 = await page.evaluate(SIZES), h0 = await heap(); let s1 = s0;
  for (let i = 0; i < +MIN * 2; i++) {
    await page.evaluate(() => { window.__row = []; window.__live.raf = 0; window.__t = performance.now(); }); await page.waitForTimeout(29000);
    const r = await page.evaluate(() => { const row = window.__row.splice(0); let n = 0, vis = 0; scene.traverse(() => n++); scene.traverseVisible(() => vis++); const I = renderer.info, L = window.__live; return { row, o: { hour: +worldNow().hour.toFixed(1), geo: I.memory.geometries, tex: I.memory.textures, prog: I.programs.length, calls: I.render.calls, tri: I.render.triangles, objects: n, visible: vis, heap: Math.round(performance.memory.usedJSHeapSize / 1e6), timeouts: L.timeouts.size, intervals: L.intervals.size, rafs: +(L.raf / row.length).toFixed(2), dom: document.getElementsByTagName('*').length, him: [state.botPos.x, keloGroup.position.y, state.botPos.z].map(v => +v.toFixed(1)).join('/'), doing: String(state.currentActivity || state.currentLocKey || '').slice(0, 24) } }; });
    const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(q => [q.name, q.value]));
    console.log(((i + 1) / 2).toFixed(1), 'min', 'median', med(r.row).toFixed(1), 'quarter', med(r.row, .25).toFixed(1), 'p95', med(r.row, .95).toFixed(1), 'frames', r.row.length, 'listeners', m.JSEventListeners, JSON.stringify(r.o));
  }
  s1 = await page.evaluate(SIZES); const h1 = await heap(), p1 = await profile();
  console.log('heap after a sweep', h0, '->', h1, 'MB; lists looked at', Object.keys(s1).length);
  console.log('grew:', Object.keys(s1).filter(k => s1[k] > (s0[k] || 0)).sort((a, b) => s1[b] - (s0[b] || 0) - s1[a] + (s0[a] || 0)).slice(0, 40).map(k => `${k} ${s0[k] || 0}>${s1[k]}`).join(', '));
  for (const [w, i] of [['itself', 0], ['with what it calls', 1]]) console.log('ms a frame more than at the start,', w + ':', [...new Set([...Object.keys(p0), ...Object.keys(p1)])].map(k => [k, (p0[k] || [0, 0])[i], (p1[k] || [0, 0])[i]]).sort((a, b) => b[2] - b[1] - a[2] + a[1]).slice(0, 14).map(q => `${q[0]} ${q[1].toFixed(2)}>${q[2].toFixed(2)}`).join(', '));
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
