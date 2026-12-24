// The whole electronics job on Workshop floor 2's line, live to its end (js/electronics.js pcbline): every step he says, how
// far his hands are from what they work on, how far the board moves in a frame, and what he has made. His free will is paused
// and the waits are shortened (CYCLE_MS, ELMIN a game minute); the walks and hand movements are the game's own.
//   node scripts/live-smt-line.cjs [job]      env: SITE, MAX_S (110), CYCLE_MS (6000), ELMIN (900), STORE (a saved localStorage as JSON),
//   RELOAD=a regex of the step to load the game again at (once), DELAY=ms after it is seen; what was measured before and after counts together;
//   FROM a job left half way, its cycle done: [stop, "machine", "title"], e.g. '[3,"pnp","Placing the components from their reels"]'
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
const setup = ({ CYCLE_MS, ELMIN, job, fresh, from }) => {
  runAutonomousLifeTick = () => false; runFamiliarRoutineTick = () => false; pickUpMail = async () => false;
  const dwf = doWhenFree; doWhenFree = (fn, o = {}) => /^(ws-collect:|ws-run:)/.test(String(o.key || '')) ? dwf(fn, o) : false;
  if (typeof freeQueue !== 'undefined') for (let i = freeQueue.length - 1; i >= 0; i--) if (!/^ws-/.test(freeQueue[i].key)) freeQueue.splice(i, 1);
  if (typeof researchSnowTravel === 'function') researchSnowTravel = async () => false; if (typeof getStuckInSnow === 'function') getStuckInSnow = async () => {};
  if (ELMIN) elGameMin = n => n * ELMIN; const hm = wsWorldHourMs();
  if (CYCLE_MS) for (const T of [WS_CYCLES, WS_STATION_CYCLES]) for (const c of Object.values(T)) { if (Array.isArray(c.steps)) c.steps = c.steps.map(([re]) => [re, CYCLE_MS / hm]); if (c.hours) c.hours = CYCLE_MS / hm; }
  buildWorkshop3D();
  if (fresh) {
    const w = workshopState(); w.kept = w.kept || {};
    [job, 'esd'].forEach(k => { const d = WORKSHOP_MACHINES[k]; w.known[k] = { at: Date.now(), from: [] }; if (d.needs || d.needsFor) for (const s of jobNeeds(d, {})) { const S = WORKSHOP_SUPPLIES[s]; if (S && !supplyOwned(s)) { state.toolInventory.push(S.ask); w.kept[S.ask.toLowerCase()] = 1; } } });
    wsHeavyForJob(WORKSHOP_MACHINES[job], {}).forEach(h => { wsUpstairs()[h.name.toLowerCase()] = 1; });   // (up already)
    if (typeof smtOwnAll === 'function') smtOwnAll();
    if (from) { const [i, k, title] = from, hr = hm; w.cycles.push({ id: 'cyc-probe', key: job, job: { make: 'a weather station' }, product: 'A homemade weather station', title, alone: true, startAt: Date.now() - hr, durMs: hr / 2, doneMs: 0, stopIdx: i, stopKey: k, floor: 2, collect: 'Back for the board' }); }
    const o = siteToWorld(workshopSite(), workshopSite().outside.x, workshopSite().outside.z, 0); state.botPos = { x: o.x, z: o.z }; state.targetPos = { ...state.botPos }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
  }
  window.__g = {}; window.__j = { n: 0, max: 0, at: '', list: [] }; let k0 = null, kr = null, dtl = 0; const KP = new THREE.Vector3(); window.__b = { max: 0, at: '', list: [] }; const L = new THREE.Vector3(), R = new THREE.Vector3(), P = new THREE.Vector3(); let last = null, t0 = 0;
  const loop = () => { requestAnimationFrame(loop); const now = performance.now(), dt0 = dtl, dt = now - t0; dtl = dt; t0 = now; 
    // (a jump: over 0.35 m in one frame and faster than 6 m/s over that frame and the one before: his walk and this loop read the clock at different moments of a stalled frame)
    keloGroup.getWorldPosition(KP); if (k0 && dt < 400 && !state.riding) { const d = KP.distanceTo(k0) / 1.6, v = d / (dt + Math.min(400, dt0)) * 1000; if (v > __j.max) { __j.max = +v.toFixed(2); __j.at = state.moodTitle; } if (d > 0.35 && v > 6) { __j.n++; __j.list.push([+d.toFixed(2), Math.round(dt), state.moodTitle, indoorTrip.active ? 'inside' : 'outside', kr ? 'rode' : 'walked', KP.x.toFixed(1) + ' ' + KP.z.toFixed(1)]); } } k0 = KP.clone(); kr = state.riding;
    if (!indoorTrip.active) { last = null; return; }
    const say = (state.moodTitle || '').replace(/^\[Step \d+\/\d+\] /, ''), t = keloReach.fn && keloReach.fn();
    if (t && !state.isWalking) { keloLeftHand.getWorldPosition(L); keloRightHand.getWorldPosition(R); const K = keloIK, d = [];
      // (from his palm, 6 cm down from the wrist joint; whichever hand has which point)
      const near = (h, q) => h.localToWorld(P.set(0, -0.1, 0)).distanceTo(q);
      if (t.isVector3) { if (K.reachWR > 0.97) d.push(Math.min(near(keloLeftHand, t), near(keloRightHand, t))); }
      else if (t.l && t.r) { if (Math.min(K.reachWL, K.reachWR) > 0.97) d.push(Math.min(Math.max(near(keloLeftHand, t.l), near(keloRightHand, t.r)), Math.max(near(keloLeftHand, t.r), near(keloRightHand, t.l)))); }
      else if (t.l || t.r) { if (Math.max(K.reachWL, K.reachWR) > 0.97) d.push(Math.min(near(keloLeftHand, t.l || t.r), near(keloRightHand, t.l || t.r))); }
      if (d.length) (__g[say] = __g[say] || []).push(Math.max(...d) / 1.6 * 100); }
    const b = elFindBoard(); let shown = Boolean(b); for (let o = b; o; o = o.parent) if (!o.visible) shown = false;   // (in his hands it is a copy; the thing itself is hidden, also with what it is in)
    if (shown) { b.getWorldPosition(P); if (last && last.b === b && dt < 400) { const m = P.distanceTo(last.p) / 1.6 / dt * 1000; if (m > __b.max) Object.assign(__b, { max: +m.toFixed(2), at: say, ms: Math.round(dt) }); if (m > 3) __b.list.push([say.slice(0, 30), +(P.distanceTo(last.p) / 1.6).toFixed(2), workshopTrip.floor, (workshopState().cycles[0] || {}).title || '']); } last = { b, p: P.clone() }; } else last = null; };
  loop();
};
module.exports = { setup };
if (require.main === module) (async () => {
  const job = process.argv[2] || 'pcbline', MAX = +(process.env.MAX_S || 110) * 1000, srv = await serve(path.resolve(process.env.SITE || '_site')), br = await chromium.launch(), errs = [];
  const p = await (await br.newContext({ viewport: { width: 240, height: 160 } })).newPage(); p.on('pageerror', e => errs.push(e.message));
  const store = process.env.STORE ? JSON.parse(fs.readFileSync(process.env.STORE)) : null;
  await p.addInitScript(s => { if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
    const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, store);
  const args = { CYCLE_MS: +(process.env.CYCLE_MS || 6000), ELMIN: +(process.env.ELMIN || 900), job, from: process.env.FROM ? JSON.parse(process.env.FROM) : null };
  const ready = async fresh => {
    await p.waitForFunction(() => { if (typeof decideNextAction !== 'function') return false; decideNextAction = async () => {}; return true; }, null, { polling: 20 });
    await p.waitForFunction(() => typeof keloGroup !== 'undefined' && keloGroup && typeof wsGroup !== 'undefined' && document.readyState === 'complete', null, { timeout: 60000 });
    await p.waitForTimeout(1500); await p.evaluate(setup, { ...args, fresh });
  };
  const start = j => p.evaluate(j => { window.__r = 'run'; if (j) runMachineJob(j, {}).then(r => { window.__r = String(r); }, e => { window.__r = 'ERR ' + e.message; }); else { state.isBusy = state.isPracticing = false; window.__r = 'saved'; const c = workshopState().cycles[0]; if (c && c.id === 'cyc-probe') wsCollectCycle(c); } }, j);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await ready(!store);
  const t0 = Date.now(); let prev = '', re = process.env.RELOAD ? new RegExp(process.env.RELOAD) : null, before = null; await start(store || process.env.FROM ? null : job);
  while (Date.now() - t0 < MAX) { const s = await p.evaluate(() => ({ say: state.moodTitle, r: __r, n: workshopState().cycles.length, busy: Boolean(workshopJobRunning) }));
    const k = `${s.say} | ${s.r} ${s.n}`; if (k !== prev) { prev = k; console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', k); }
    if (re && re.test(s.say)) {
      re = null; await p.waitForTimeout(+(process.env.DELAY || 1500));
      before = await p.evaluate(() => { savePersistentBrainStateNow(); return { g: __g, j: __j, b: __b, c: workshopState().cycles.map(c => [c.title, c.stopKey]) }; });
      await p.reload({ waitUntil: 'domcontentloaded' }); await ready(false); console.log('RELOADED', JSON.stringify(before.c), '->', JSON.stringify(await p.evaluate(() => workshopState().cycles.map(c => [c.title, c.stopKey])))); await start(null);
      await p.evaluate(q => { for (const k in q.g) __g[k] = q.g[k].concat(__g[k] || []); __j.n += q.j.n; __j.list.unshift(...q.j.list); if (q.j.max > __j.max) Object.assign(__j, { max: q.j.max, at: q.j.at }); __b.list.unshift(...q.b.list); if (q.b.max > __b.max) Object.assign(__b, { max: q.b.max, at: q.b.at, ms: q.b.ms }); }, before);
      continue;
    }
    if (s.r !== 'run' && !s.n && !s.busy) break; await p.waitForTimeout(250); }
  console.log(await p.evaluate(() => { const o = Object.entries(__g).map(([k, a]) => { a.sort((x, y) => x - y); return [k.slice(0, 44), a.length, +a[a.length >> 1].toFixed(0), +a[Math.floor(a.length * 0.95)].toFixed(0), +a[a.length - 1].toFixed(0)]; }).filter(x => x[1] > 4);
    return 'hands to target, cm [step, frames, median, 95%, most] over 8:\n' + o.filter(x => x[2] > 8 || x[4] > 20).map(x => x.join(' | ')).join('\n') + `\nsteps measured ${o.length}; board at most ${__b.max} m/s (${__b.at}, a frame of ${__b.ms} ms) ${JSON.stringify(__b.list.slice(0, 8))}\njumps ${__j.n}, he moved at most ${__j.max} m/s (${__j.at}) ${JSON.stringify(__j.list.slice(0, 6))}\nmade ${JSON.stringify((workshopState().made || []).slice(0, 2).map(m => m.name))}`; }));
  console.log('page errors', errs.length, errs.slice(0, 3).join(' | ')); await br.close(); srv.close();
})();
