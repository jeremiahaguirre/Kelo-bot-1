// A job of Workshop floor 2 at its real pace, to its end, on the checker's clock (scripts/solid-check.cjs CLOCK: every frame worked out, none
// hurried): how far the board moves in a frame, whether it stands where the line's clock says, his jumps, his hands (scripts/live-smt-line.cjs setup).
//   node scripts/line-clock.cjs [job]     env: SITE; VISIT=0.5: he goes to look at floor 2 when the line is that far; RELOAD=0.3: the game is loaded again
//   there, with SITE2 on that other build: an old save; ONLY=1: ends when the line has run; FROM as in live-smt-line.cjs, its cycle just begun; MAX real s (600); SKIP=1: a machine left running is done as soon as he is out of the building; TIMES=2: the job again straight after its end (by doWhenFree, as the game asks for one; NOW=1: that very moment)
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs'), { CLOCK } = require('./solid-check.cjs'), { setup } = require('./live-smt-line.cjs');
const LATER = () => { const D = Date, off = +(sessionStorage.getItem('off') || 0); if (off) window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } }; };
(async () => {
  const E = process.env, job = process.argv[2] || 'pcbline', srv = await serve(path.resolve(E.SITE || '_site')), base = `http://127.0.0.1:${srv.address().port}`, br = await chromium.launch(), errs = [], srv2 = E.SITE2 ? await serve(path.resolve(E.SITE2)) : null, base2 = srv2 && `http://127.0.0.1:${srv2.address().port}`;
  const p = await (await br.newContext({ viewport: { width: 240, height: 160 }, serviceWorkers: 'block' })).newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => (r.request().url().endsWith('/blank') ? r.fulfill({ contentType: 'text/html', body: '' }) : r.request().url().startsWith(base) || (base2 && r.request().url().startsWith(base2)) ? r.continue() : r.fulfill({ status: 404, body: '' })));
  await p.addInitScript(CLOCK, 7); await p.addInitScript(LATER);
  await p.addInitScript(() => { const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'texSubImage2D', 'texImage2D', 'generateMipmap']) pr[m] = function () {}; });
  const load = async fresh => {
    if (fresh) await p.goto(base + '/index.html', { waitUntil: 'load', timeout: 120000 }); else if (base2) { const s = await p.evaluate(() => [{ ...localStorage }, sessionStorage.getItem('off')]); await p.goto(base2 + '/blank'); await p.evaluate(([l, o]) => { localStorage.clear(); for (const k in l) localStorage.setItem(k, l[k]); sessionStorage.setItem('off', o); }, s); await p.goto(base2 + '/index.html', { waitUntil: 'load', timeout: 120000 }); }
    else await p.reload({ waitUntil: 'load', timeout: 120000 });
    await p.evaluate(async () => {
      const C = window.__clock; window.alert = () => {}; shaderWarmFrame = () => {}; shaderWarmModel = async () => null; if (typeof shaderWarmLink === 'function') shaderWarmLink = () => true; window.renderWorld = renderWorld = () => {};
      decideNextAction = async () => {}; getStuckInSnow = () => {}; state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
      let still = null; await C.idle();
      while (C.now < 60000) { state.isPracticing = true; if (typeof _busyStuckSince !== 'undefined') _busyStuckSince = 0; await C.go(50); if (typeof renderer !== 'undefined' && renderer && still !== renderer) { still = renderer; renderer.render = () => { renderer.info.render.frame++; }; renderer.compile = () => new Set(); renderer.compileAsync = async () => {}; } }
      state.isPracticing = false; keloFrameHooks.forEach(h => { if (h.fn && h.fn.name === 'shaderWarmFrame') h.fn = () => {}; });
    });
    await p.evaluate(setup, { CYCLE_MS: 0, ELMIN: 0, job, fresh, from: null });
  };
  await load(true);
  await p.evaluate(([job, from]) => { window.__r = 'run';
    if (from) { const c = { id: 'cyc-line', key: job, job: { make: 'a weather station' }, product: 'A homemade weather station', title: from[2], alone: true, startAt: Date.now(), durMs: elGameMin(from[3]), doneMs: 0, stopIdx: from[0], stopKey: from[1], floor: 2, collect: 'Back for the board' }; workshopState().cycles.push(c); __r = 'from'; }
    else runMachineJob(job, {}).then(r => { __r = String(r); }, e => { __r = 'ERR ' + e.message; }); }, [job, E.FROM ? JSON.parse(E.FROM) : null]);
  const play = o => p.evaluate(async ({ visit, reload, only, realMax, skip }) => {
    const C = window.__clock, r0 = C.real(), g0 = C.now, says = [], L = window.__l = window.__l || { off: 0, frames: 0, first: [], again: [], ran: false }; let prev = '', shown = false, went = false, why = 'time', n = 0;
    while (C.real() - r0 < realMax) {
      const c = workshopState().cycles.find(q => /^(The line runs|Placing the components)/.test(q.title || '')), k = c ? 1 - wsCycleLeft(c) / c.durMs : -1, waits = workshopState().cycles.length && !workshopJobRunning && !indoorTrip.active && !state.isWalking && (!c || k < (went || !visit ? 0.98 : visit - 0.02));
      if (skip && waits && !c) workshopState().cycles.forEach(q => { if (wsCycleLeft(q) > 3000) q.startAt -= wsCycleLeft(q) - 2000; });
      await C.go(waits ? 1000 : 1000 / 30);
      if (++n % 3 === 0) { const s = state.moodTitle + ' | ' + __r + ' ' + workshopState().cycles.length; if (s !== prev) { prev = s; says.push(Math.round((C.now - g0) / 1000) + 's ' + s); } }
      if (c && k >= 0) { L.ran = true; const b = elFindBoard(), see = Boolean(wsFloor2 && wsFloor2.visible);
        if (see && b && b.userData.lineK !== undefined) { const kn = 1 - wsCycleLeft(c) / c.durMs, d = Math.abs(b.userData.lineK - kn) * c.durMs / 1000; L.frames++; if (!shown) L.first.push([+(kn * 100).toFixed(1) + ' %', 'board ' + (b.userData.lineK * 100).toFixed(1) + ' %']); if (d > L.off && kn < 1) L.off = +d.toFixed(3); }
        shown = see; if (visit && !went && k >= visit && !workshopJobRunning) { went = true; L.first.push('goes in at ' + (k * 100).toFixed(1) + ' %'); goIntoWorkshop({ title: 'A look at the line', stops: [{ key: 'aoi', floor: 2, act: async () => { await new Promise(r => setTimeout(r, 20000)); return true; } }] }); }
        if (reload && k >= reload) { why = 'reload'; savePersistentBrainStateNow(); sessionStorage.setItem('off', String(+(sessionStorage.getItem('off') || 0) + C.now + 1000)); break; } }
      if (only && L.ran && !c) { why = 'line over'; break; }
      if (__r !== 'run' && !workshopState().cycles.length && !workshopJobRunning && !indoorTrip.active) { why = 'end'; break; }
    }
    return { why, says, L, g: __g, j: __j, b: __b, game: Math.round((C.now - g0) / 1000), real: Math.round((C.real() - r0) / 1000), made: (workshopState().made || []).slice(0, 2).map(m => m.name), r: __r, cyc: workshopState().cycles.map(c => [c.title, c.stopKey]) };
  }, o);
  const say = r => { r.says.forEach(s => console.log(s)); const o = Object.entries(r.g).map(([k, a]) => { a.sort((x, y) => x - y); return [k.slice(0, 44), a.length, ...[0.5, 0.95, 1].map(q => +a[Math.min(a.length - 1, Math.floor(a.length * q))].toFixed(0))]; }).filter(x => x[1] > 4);
    console.log(`${r.why} ${r.r}: ${r.game} game s in ${r.real} s; cycles ${JSON.stringify(r.cyc)}; made ${JSON.stringify(r.made)}`);
    console.log(`line: ${r.L.frames} frames seen, board off the clock at most ${r.L.off} s; ${JSON.stringify(r.L.first)}`);
    console.log(`board at most ${r.b.max} m/s (${r.b.at}) ${JSON.stringify(r.b.list.slice(0, 8))}\nhis jumps ${r.j.n}, at most ${r.j.max} m/s (${r.j.at}) ${JSON.stringify(r.j.list.slice(0, 6))}`);
    console.log(`hands over 20 cm of ${o.length} steps [step, frames, median, 95 %, most]: ${o.filter(x => x[4] > 20).map(x => x.join(' ')).join('; ')}`); };
  const o = { visit: +(E.VISIT || 0), reload: +(E.RELOAD || 0), only: Boolean(E.ONLY), skip: Boolean(E.SKIP), realMax: 1000 * +(E.MAX || 600) };
  let r = await play(o); say(r);
  for (let i = 1; i < +(E.TIMES || 1) && r.why === 'end'; i++) {
    console.log('AGAIN'); await p.evaluate(([job, now]) => { const busy = JSON.stringify({ busy: state.isBusy, practising: state.isPracticing, riding: state.riding, holds: Boolean(carriedObject) }); window.__r = 'run'; const ask = now ? f => f() : f => new Promise((ok, no) => { doWhenFree(() => f().then(ok, no), { key: 'ws-run:again' }); }); ask(() => runMachineJob(job, {})).then(r => { __r = String(r) + (r === true || r === 'running' ? '' : ' (' + state.speechBubble + ') before it ' + busy); }, e => { __r = 'ERR ' + e.message; }); }, [job, Boolean(E.NOW)]);
    r = await play(o); say(r); }
  if (r.why === 'reload') { await load(false); await p.evaluate(() => { __r = 'reloaded'; }); r = await play({ ...o, reload: 0 }); say(r); }
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ')); await br.close(); srv.close(); if (srv2) srv2.close();
})();
