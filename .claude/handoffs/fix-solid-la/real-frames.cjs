// In real time (no checker clock, no pictures drawn): he comes from the field with a tool, puts it back and parks. How long he stands at most, and the longest frames
// SAVE=<save.json> node real-frames.cjs <_site> <disc|plough|sprayer|drill>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { serve } = require(path.join(__dirname, '../../../scripts/perf-lib.cjs'));
const [,, SITE, KEY] = process.argv, store = JSON.parse(fs.readFileSync(process.env.SAVE));
(async () => {
  const srv = await serve(path.resolve(SITE)), b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(s => { for (const k in s) localStorage.setItem(k, s[k]); localStorage.setItem('kelo-graphics', 'fast'); const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, store);
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { timeout: 120000 }); await p.waitForFunction(() => typeof renderer !== 'undefined' && renderer && renderer.info.render.frame > 10, null, { timeout: 120000 }); await p.waitForTimeout(15000);
  const r = await p.evaluate(async KEY => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), F = farmState(); decideNextAction = async () => {}; tryActivity = async () => false; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false;
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now(), netnode: Date.now() }); state.health = state.fullness = 100; state.isBusy = true; for (const k in FARM_IMPLEMENTS) F.owned[k] = true; for (const k of ['farmtractor', 'farmbigtractor']) state.knowHow[k] = { at: Date.now(), done: true, learned: true };
    const v = farmMachineOf(/disc|plough/.test(KEY) ? 'bigtractor' : 'tractor'), loc = q => { const a = farmLocalOf(q.x, q.z); return a.xm.toFixed(1) + '/' + a.dm.toFixed(1); }; v.fuel = 95;
    // (from the field road with the tool on)
    const q = farmWorld(70, 21), h = -farmImplFacing('disc'); v.x = q.x; v.z = q.z; v.rotY = h - Math.PI / 2; { const m = vehicleMeshes[v.id]; m.position.x = q.x; m.position.z = q.z; m.rotation.y = v.rotY; } state.botPos = { ...boardingSpot(v) }; state.targetPos = { ...state.botPos }; await wait(500); await farmBoard(v); F.hitch = { vid: v.id, impl: KEY }; farmRenderImplements(); await wait(3000);
    const frames = [], stands = []; let on = true, last = performance.now(), was = { ...state.botPos, h: state.botRotY }, since = last; const tick = t => { const n = performance.now(); frames.push([n - last, loc(state.botPos)]); last = n; if (state.riding) { if (Math.hypot(state.botPos.x - was.x, state.botPos.z - was.z) > 0.02 || Math.abs(state.botRotY - was.h) > 0.005) { if (n - since > 1000) stands.push(((n - since) / 1000).toFixed(1) + ' s at ' + loc(was)); since = n; was = { ...state.botPos, h: state.botRotY }; } } if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    const t0 = Date.now(), un = await farmUnhitch(), t1 = Date.now(), pk = await farmPark(v); on = false; frames.sort((a, b) => b[0] - a[0]);
    return { back: un === undefined, parked: pk, at: loc(v), putBack: (t1 - t0) / 1000, park: (Date.now() - t1) / 1000, stands, frames: frames.length, median: frames[frames.length >> 1][0].toFixed(0), longest: frames.slice(0, 5).map(f => f[0].toFixed(0) + ' ms ' + f[1]) };
  }, KEY);
  console.log(KEY, JSON.stringify(r), 'page errors', errs.length, errs.slice(0, 2).join('|')); await b.close(); srv.close();
})();
