// (Farm year #1: DUMPS; undrawn frames move the things' matrices on as a drawn one does: without it, with the camera off the farm, the tractor stood in the tool it had just set down)
// (Farm join #5: page errors print their whole stack; DUMP, OFFMS)
// S=<scratch with farm.json> [SITEID=west] [SEED=7] [STEP=33] [LEVEL=fast] [NODRAW=1 [PROF=1]] [SAVE=file] [PRE='js before the game'] [THEN=second.js: the page loaded again in the middle, his save as it is] node play.cjs <_site> <play.js> [json arg]   The built game on its own clock with the saved farm, nothing drawn: runs play.js, the body of an async function (C, arg, H), and prints what it returns.
// H.go(ms) lets time pass, H.until(fn, ms), H.at(x, z) a place in the farmhouse, H.start(fn) one of his activities begun as his own, H.farm() all buildings done
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve, glCounts } = require('../../../scripts/perf-lib.cjs'), { CLOCK } = require('../../../scripts/solid-check.cjs');
(async () => {
  const [,, site, file, arg = '{}'] = process.argv, srv = await serve(path.resolve(site)), save = JSON.parse(fs.readFileSync(process.env.SAVE || process.env.S + '/farm.json')), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: +(process.env.W || 400), height: +(process.env.HH || 225) }, serviceWorkers: 'block' })).newPage(), errors = [];
  p.on('pageerror', e => errors.push(String(e.stack || e.message))); p.on('console', m => { if (/^PLAY /.test(m.text())) console.log(m.text().slice(5)); });
  if (process.env.OUT) { fs.mkdirSync(process.env.OUT, { recursive: true }); await p.exposeFunction('__save', (n, d) => fs.writeFileSync(process.env.OUT + '/' + n, Buffer.from(d.slice(d.indexOf(',') + 1), 'base64'))); }
  if (process.env.DUMPS) { fs.mkdirSync(process.env.DUMPS, { recursive: true }); await p.exposeFunction('__dump', (n, d) => fs.writeFileSync(process.env.DUMPS + '/' + n + '.json', d)); }   // (DUMPS=folder: H.dump(name) keeps his save at that moment: <name>.json, its OFFMS in <name>.off.json)
  if (process.env.NODRAW) await p.addInitScript(glCounts, { nodraw: true });
  // (nothing is drawn while window.__draw is off: the start costs no pictures)
  if (process.env.OUT) await p.addInitScript(() => { window.__draw = false; const q = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = q[m]; q[m] = function (...x) { if (window.__draw) return f.apply(this, x); }; } });
  await p.addInitScript(CLOCK, +(process.env.SEED || 7)); await p.addInitScript(([s, l]) => { if (!sessionStorage.getItem('kept')) for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('kept', '1'); localStorage.setItem('kelo-graphics', l); }, [save, process.env.LEVEL || 'fast']);
  await p.addInitScript(o0 => { const off = +(sessionStorage.getItem('off') || o0); const D = Date; window.__off = off; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + window.__off); } static now() { return D.now() + window.__off; } }; }, +(process.env.OFFMS || 0));   // (OFFMS: the clock that far on, for a save made that late; loaded again: the clock goes on from where it was)
  if (process.env.PRE) await p.addInitScript(process.env.PRE);
  await p.route('**/*', r => (r.request().url().startsWith('http://127.0.0.1') ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000, waitUntil: 'load' });
  const STEP = +(process.env.STEP || 33);
  const ready = () => p.evaluate(({ STEP, WEST }) => {
    const C = window.__clock; window.alert = () => {}; let f0 = C.real(); const go = C.go; C.go = ms => { f0 = C.real(); return go(ms); }; performance.now = () => C.now + Math.min(8, C.real() - f0);   // (a slow picture must not run ahead and back: the follow camera flew out into the yard)
   
    window.H = { say: s => console.log('PLAY ' + s), free: true, go: async ms => { const e = C.now + ms; while (C.now < e) { if (!H.free) { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; } await C.go(STEP); } }, until: async (fn, ms) => { const e = C.now + ms; while (C.now < e) { if (fn()) return true; await H.go(STEP); } return false; },
      at: (x, z) => farmInAt('farmhouse', x, z), draw: on => { renderWorld = on ? H.rw : () => { renderer.info.render.frame++; scene.updateMatrixWorld(); }; },
      boot: async () => { await C.idle(); while (C.now < 20000) { if (typeof state !== 'undefined') state.isPracticing = true; await C.go(50); } H.rw = renderWorld; H.draw(false); },
      dump: async n => { if (!window.__dump) return; savePersistentBrainStateNow(); await __dump(n, JSON.stringify({ ...localStorage })); await __dump(n + '.off', String(Math.round((window.__off || 0) + C.now + 2000))); },
      hold: () => { decideNextAction = async () => {}; getStuckInSnow = () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; tryActivity = async () => false; needsTick = () => {}; },
      farm: () => { const F = farmState(), X = farm2State(); if (WEST) { const s = FARM_SITE_CANDIDATES.find(q => q.id === 'west'); F.site = { ...s, y: getIslandGroundHeight((s.minX + s.maxX) / 2, s.maxZ - 60) }; } for (const k in FARM_BUILDINGS) F.buildings[k] = { ...(F.buildings[k] || {}), stage: 'done', prog: 1 }; X.laidOut = true; X.pasture.fenced = 1; farmInit3D(); farmRenderBuildings(); farm2Refresh3D(true); },
      put: (x, z) => { const q = H.at(x, z); state.botPos = { ...q }; state.targetPos = { ...q }; }, start: async fn => { state.isBusy = state.isPracticing = false; let done, r; fn().then(v => { done = true; r = v; }, e => { done = true; r = 'ERROR ' + (e && e.stack || e); }); H.running = () => !done; H.result = () => r; } };
  }, { STEP, WEST: process.env.SITEID === 'west' });
  const play = file => p.evaluate(`(async () => { const C = window.__clock, arg = ${arg}; await H.boot(); ${fs.readFileSync(file, 'utf8').replace('/*PRE*/', () => process.env.PREJS || '')} })()`), show = r => console.log(typeof r === 'string' ? r : JSON.stringify(r, null, 1));
  await ready();
  const cdp = process.env.PROF && await p.context().newCDPSession(p); if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); }   // (PROF=1: which functions take the time)
  show(await play(file));
  if (process.env.REPL) {   // (REPL=<folder>: stays open; a file <name>.js put there is run in the page, its answer in <name>.out; end.js ends it)
    const D = process.env.REPL; fs.mkdirSync(D, { recursive: true }); console.log('open');
    for (;;) { const f = fs.readdirSync(D).find(q => q.endsWith('.js')); if (!f) { await new Promise(r => setTimeout(r, 200)); continue; } const js = fs.readFileSync(D + '/' + f, 'utf8'); fs.unlinkSync(D + '/' + f); if (f === 'end.js') break; let o; try { o = await p.evaluate(js); } catch (e) { o = String(e).slice(0, 600); } fs.writeFileSync(D + '/tmp', typeof o === 'string' ? o : JSON.stringify(o, null, 1)); fs.renameSync(D + '/tmp', D + '/' + f.replace(/js$/, 'out')); }
  }
  if (cdp) { const q = (await cdp.send('Profiler.stop')).profile, m = new Map(), N = new Map(q.nodes.map(n => [n.id, n])); q.samples.forEach((id, i) => { const k = N.get(id).callFrame.functionName || '?'; m.set(k, (m.get(k) || 0) + q.timeDeltas[i] / 1000); }); console.log([...m].sort((a, c) => c[1] - a[1]).slice(0, 30).map(([k, v]) => k + ' ' + v.toFixed(0)).join(', ')); }
  if (process.env.DUMP) { const d = await p.evaluate(() => { savePersistentBrainStateNow(); return { ls: { ...localStorage }, off: (window.__off || 0) + window.__clock.now }; }); fs.writeFileSync(process.env.DUMP, JSON.stringify(d.ls)); console.log('saved, OFFMS=' + Math.round(d.off + 2000)); }   // (DUMP=file: his save as the play leaves it)
  if (process.env.THEN) { await p.evaluate(() => { sessionStorage.setItem('off', (window.__off || 0) + window.__clock.now + 2000); savePersistentBrainStateNow(); }); await p.reload({ timeout: 120000, waitUntil: 'load' }); await ready(); show(await play(process.env.THEN)); }
  console.log('page errors', errors.length, errors.slice(0, 4).join('\n')); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
