// A save from another build with wood work half done, loaded on this one, and the work carried on:
//   node scripts/live-wood-oldsave.cjs <old site dir> <new site dir>
// In the old build: a woodshop job 40% through its sanding, a bowl half turned on the lathe, a stack of lumber kept in the
// Workshop. In the new one: 0 page errors, everything still there, then he goes back and finishes both (nothing drawn).
const path = require('path'), { chromium } = require('playwright'), { serve } = require('./perf-lib.cjs');
(async () => {
  const [a, b] = await Promise.all(process.argv.slice(2, 4).map(d => serve(path.resolve(d)))), browser = await chromium.launch(), errs = [];
  const open = async (srv, store) => {
    const base = `http://127.0.0.1:${srv.address().port}`, page = await (await browser.newContext({ viewport: { width: 320, height: 200 } })).newPage();
    page.on('pageerror', e => errs.push(String(e.message)));
    await page.route('**/*', r => (r.request().url().startsWith(base) ? r.continue() : r.fulfill({ status: 404, body: '' })));
    await page.addInitScript(s => { if (s && !sessionStorage.getItem('put')) { for (const k in s) localStorage.setItem(k, s[k]); sessionStorage.setItem('put', '1'); }
      const pr = WebGL2RenderingContext.prototype; for (const m of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) pr[m] = () => {}; }, store || null);
    await page.goto(base + '/', { waitUntil: 'load', timeout: 120000 });
    await page.evaluate(() => { decideNextAction = async () => {}; agendaTick = goalsTick = runAutonomousLifeTick = runFamiliarRoutineTick = agendaLifeTick = () => false; tryActivity = async () => false; const q = doWhenFree; doWhenFree = () => false; freeQueue.length = 0; });
    await page.waitForFunction(() => renderer && renderer.info.render.frame > 20, null, { timeout: 120000 });
    await page.waitForTimeout(6000);
    return page;
  };
  const p1 = await open(a);
  const store = await p1.evaluate(() => {
    const w = workshopState(); ['wood', 'woodshop', 'woodturning'].forEach(k => { w.known[k] = { at: Date.now(), from: [] }; });
    const lumber = WORKSHOP_SUPPLIES.roughLumber.ask; state.belongings.push({ name: lumber, category: 'material' }); w.kept[lumber.toLowerCase()] = 1;
    ['bowlBlank', 'sandpaper', 'woodFinish', 'woodGlue'].forEach(k => { const n = WORKSHOP_SUPPLIES[k].ask; state.belongings.push({ name: n, category: 'material' }); w.kept[n.toLowerCase()] = 1; });
    const plan = WORKSHOP_MACHINES.woodshop.plan({ make: 'box' }), i = plan.stops.findIndex(s => s.key === 'sanders');
    w.cycles.push({ id: 'old1', key: 'woodshop', job: { make: 'box' }, product: plan.product, title: 'Sanding through 80, 120, 180 and 220 grit', stopIdx: i, stopKey: 'sanders', floor: 3, alone: false, startAt: Date.now(), durMs: 10000, doneMs: 4000 });
    w.lathe = { stage: 1.6, product: 'A turned cherry bowl', mounted: true };
    w.cycles.push({ id: 'old2', key: 'woodturning', job: {}, product: 'A turned cherry bowl', title: 'Turning the bowl with the gouge', stopIdx: 0, stopKey: 'woodlathe', floor: 3, alone: false, startAt: Date.now(), durMs: 10000, doneMs: 4000 });
    savePersistentBrainStateNow(); return { i, ls: Object.fromEntries(Object.entries(localStorage)) };
  });
  console.log('old build: sanding is stop', store.i, '| page errors', errs.length);
  await p1.context().close();
  const p2 = await open(b, store.ls);
  console.log('loaded', JSON.stringify(await p2.evaluate(() => { const w = workshopState(); return { cycles: w.cycles.map(c => [c.key, c.stopKey, c.stopIdx, c.doneMs]), lathe: w.lathe && w.lathe.stage, lumber: keptInWorkshop(WORKSHOP_SUPPLIES.roughLumber.ask), upstairsNeeded: wsHeavyForJob(WORKSHOP_MACHINES.woodshop, {}).map(h => h.name) }; })), '| page errors', errs.length);
  await p2.evaluate(() => {
    woodFillSpeed = 200; buildWorkshop3D(); state.isBusy = state.isPracticing = false;
    const s = NORTH_BUILDING, o = { x: s.x + s.doors.south.x, z: s.z + s.d / 2 + 3 }; state.botPos = { ...o }; state.targetPos = { ...o }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
    window.__r = []; (async () => { for (const id of ['old1', 'old2']) { const c = workshopState().cycles.find(q => q.id === id); let r = false; for (let i = 0; i < 40 && r === false && workshopState().cycles.includes(c); i++) { r = await wsCollectCycle(c); if (r === false) await new Promise(q => setTimeout(q, 1000)); } setCarriedObject(null); __r.push([id, r]); } window.__done = 1; })();
  });
  let last = ''; const t0 = Date.now();
  while (Date.now() - t0 < 900000) { const s = await p2.evaluate(() => [state.moodTitle, window.__done]); if (s[0] !== last) { console.log(Math.round((Date.now() - t0) / 1000) + 's', s[0]); last = s[0]; } if (s[1]) break; await p2.waitForTimeout(700); }
  console.log('result', JSON.stringify(await p2.evaluate(() => ({ r: __r, made: workshopState().made.map(m => m.name), left: workshopState().cycles.length, lathe: workshopState().lathe }))), '| page errors', errs.length, errs.slice(0, 2).join(' | '));
  await browser.close(); a.close(); b.close();
})();
