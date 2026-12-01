// Map 2026: the quarry end to end. He has the know-how and the gear; the plan runs from the survey to the
// first production shift, then one more shift. Reports each stage, the stockpiles, what went to his plants
// and what was sold; shots of the quarry before, set up and producing. OUT=dir
const { boot, virtualClock } = require('./boot');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.env.OUT; fs.mkdirSync(out, { recursive: true });
  const { page, W, shot, wait, done } = await boot({ gfx: 'high', seed: 11, dsf: 1, w: 1280, h: 760 });
  await W(() => { state.calendar = { epoch: Date.now(), startDayOfYear: 180, startHour: 11 }; applyTimeOfDay(); state.isCollectingMail = false; state.isBusy = false; state.isPracticing = false; });
  const hide = () => W(() => { const cv = renderer.domElement; document.querySelectorAll('body *').forEach(e => { const cs = getComputedStyle(e); if ((cs.position === 'fixed' || cs.position === 'absolute') && !e.contains(cv) && !cv.contains(e)) e.style.visibility = 'hidden'; }); });
  const view = async name => {
    await W(() => { state.cameraMode = 'none'; controls.maxDistance = Infinity; controls.minDistance = 0; camera.position.set(-150, 55, -140); controls.target.set(-215, 4, -205); controls.update(); });
    await hide(); await wait(4000); await shot(path.join(out, `quarry-${name}.png`));
  };
  await view('before');
  const setup = await W(() => {
    state.jobKnowledge = state.jobKnowledge || {}; state.jobKnowledge.quarrying = { at: Date.now(), from: ['Quarry'] };
    ['A crawler rock drill', 'A pair of ear defenders', 'A pair of safety glasses', 'A mobile jaw crusher', 'A vibrating screen plant with stackers', 'A box of blasting explosives (dynamite)'].forEach(n => state.toolInventory.unshift(n));
    const veh = (name, x, z) => ({ id: 'veh-' + name.replace(/\W/g, ''), name, kind: (vehicleTypeFor(name) || {}).kind, x, z, rotY: 0 });
    state.vehicles.push(veh('An excavator', -190, -178), veh('A dump truck', -200, -175));
    state.botPos = { x: -180, z: -170 }; state.targetPos = { ...state.botPos };
    const t = quarryStartGoal('test');
    return { task: t && t.title, step: t && t.step, missing: missingForJob('quarrying').map(m => m.ask), blocker: quarryBlocker(t) };
  });
  console.log('SETUP', JSON.stringify(setup));
  const log = [];
  // game frames on a virtual 60 fps clock (drawing skipped): his walking and the "stuck" checks run on game time
  await virtualClock(W, page);
  await W(() => { window.__pump = n => { for (let i = 0; i < n; i++) { window.__vc.now += 1000 / 60; const q = window.__vc.q; window.__vc.q = []; q.forEach(cb => { try { cb(window.__vc.now); } catch (e) {} }); } }; });
  const runStep = async (startFn, label) => {
    await W(startFn);
    const t0 = Date.now();
    while (Date.now() - t0 < 20 * 60000) {
      const r = await W(() => (window.__qres === undefined ? null : window.__qres));
      if (r !== null) return r;
      await W(() => window.__pump(30));
      await wait(200);
    }
    return 'timeout ' + label;
  };
  const t0 = Date.now();
  while (Date.now() - t0 < 60 * 60000) {
    const res = await runStep(() => {
      window.__qres = undefined;
      const t = agendaGet('quarry:main');
      if (!t) { window.__qres = 'no task'; return; }
      if (t.status === 'waiting') { t.status = 'open'; t.waitingFor = null; }
      state.isBusy = false; state.isPracticing = false; state.isCollectingMail = false;
      quarryRunPlan(t).then(r => { window.__qres = String(r); }, e => { window.__qres = 'error ' + e.message; });
    }, 'plan step');
    const r = await W(() => { const t = agendaGet('quarry:main') || agendaState().tasks.find(x => x.ref === 'quarry:main'); const Q = quarryState(); return { step: t && t.step, status: t && t.status, stage: Q.stage, shifts: Q.shifts, bot: [Math.round(state.botPos.x), Math.round(state.botPos.z)] }; });
    r.res = res; log.push(r);
    console.log('STEP', JSON.stringify(r));
    if (r.status === 'done' || res === 'no task' || /error/.test(res)) break;
  }
  // one more shift through the repeating task
  const second = await runStep(() => { window.__qres = undefined; state.isBusy = false; state.isPracticing = false; const t = agendaAdd({ ref: 'quarry:shift', kind: 'quarryshift', title: 'Quarry shift', steps: ['a'], data: {}, quiet: true }); quarryRunShift(t).then(r => { window.__qres = String(r); }); }, 'second shift');
  const Q = await W(() => { const Q = quarryState(); return { stage: Q.stage, benches: Q.benches, shifts: Q.shifts, stock: Q.stock, toPlants: Q.toPlants, sold: Q.sold, earnings: Q.earnings,
    batchStock: state.batchPlant && state.batchPlant.stock, asphaltStock: state.asphaltPlant && state.asphaltPlant.stock, cut: +(siteNaturalHeight(-230, -230)).toFixed(2), diary: state.diaryEntries.slice(0, 4).map(d => d.time) }; });
  console.log('SECOND', second);
  console.log('QUARRY', JSON.stringify(Q));
  fs.writeFileSync(path.join(out, 'quarry-save.json'), JSON.stringify(await W(() => { savePersistentBrainStateNow(); const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; })));
  fs.writeFileSync(path.join(out, 'quarry-report.json'), JSON.stringify({ setup, log, second, Q }, null, 1));
  await done();
})();
