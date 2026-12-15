// (ii) live: an SLS job, printer in the north building, depowder + bead blast in the Workshop. Progress
// printed as it goes; samples of where he walked checked at the end.
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/282494990728/scratchpad/north/slsrun2';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const say = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors, consoleErr } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  await page.evaluate(() => {
    const q = window.__qa = { log: [], samples: [], phase: 'queued' };
    const w = workshopState(); w.known = w.known || {}; ['sls', 'depowder', 'beadblast'].forEach(k => { w.known[k] = true; });
    ['A 10 kg bag of PA12 nylon powder', 'A P100 half-face respirator', 'A bag of glass bead blasting media'].forEach(n => state.belongings.push({ name: n, category: 'material' }));
    const t0 = Date.now();
    q.iv = setInterval(() => {
      const it = indoorTrip;
      q.samples.push({ t: Date.now() - t0, x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), y: it.active && it.pos ? +it.pos.y.toFixed(2) : null, site: it.active && it.site ? it.site.key : null, mood: state.moodTitle });
    }, 150);
    const oN = runNorthBuildingVisit, oW = runWorkshopVisit;
    runNorthBuildingVisit = async p => { q.log.push(['north visit', p.stops.map(s => `${s.key}#${s.origIdx}`).join(','), Date.now() - t0]); const x = await oN(p); q.log.push(['north visit done', JSON.stringify(x), Date.now() - t0, state.speechBubble]); return x; };
    runWorkshopVisit = async p => { q.log.push(['workshop visit', (p.stops || []).map(s => `${s.key}#${s.origIdx}`).join(','), Date.now() - t0]); const x = await oW(p); q.log.push(['workshop visit done', JSON.stringify(x), Date.now() - t0]); return x; };
    q.log.push(['ready', JSON.stringify(machineReady('sls', {}, { quiet: true })), JSON.stringify(missingSupplies(WORKSHOP_MACHINES.sls))]);
    doWhenFree(async () => {
      q.phase = 'job';
      const x = await runMachineJob('sls', {}, 'QA');
      q.log.push(['job 1', JSON.stringify(x), state.speechBubble, JSON.stringify(workshopState().cycles.map(c => ({ key: c.key, stopIdx: c.stopIdx, alone: c.alone })))]);
      const rec = workshopState().cycles.find(c => c.key === 'sls');
      if (rec) rec.startAt = Date.now() - rec.durMs - 1000;   // (done: the game's own wsCycleTick sends him back for it)
      q.phase = rec ? 'waiting-collect' : 'done';
      q.rec = rec ? rec.id : null;
      return x;
    }, { key: 'qa-sls' });
  });
  let last = '';
  const t = Date.now();
  while (Date.now() - t < 1500000) {
    await page.waitForTimeout(5000);
    const s = await page.evaluate(() => { const q = window.__qa; const w = workshopState(); if (q.phase === 'waiting-collect' && !w.cycles.some(c => c.id === q.rec) && !workshopJobRunning) q.phase = 'done'; return { phase: q.phase, n: q.log.length, last: q.log[q.log.length - 1], mood: state.moodTitle, say: state.speechBubble, pos: [state.botPos.x.toFixed(1), state.botPos.z.toFixed(1)], free: typeof keloIsFree === 'function' ? keloIsFree() : null, busy: [state.isBusy, state.isBuilding, state.isPracticing, state.isSleeping], indoor: indoorTrip.active && indoorTrip.site && indoorTrip.site.key, queue: freeQueue.map(j => j.key) }; });
    const k = JSON.stringify([s.phase, s.n, s.mood, s.indoor]);
    if (k !== last) { say(JSON.stringify(s)); last = k; }
    if (s.phase === 'done') break;
  }
  await page.waitForTimeout(3000);
  const r = await page.evaluate(() => {
    const q = window.__qa; clearInterval(q.iv);
    const B = NORTH_BUILDING;
    const circ = [...northMachinesOn(1).flatMap(m => machineCircles(m)), ...northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.3 }))].map(c => ({ x: B.x + c.x, z: B.z + c.z, r: c.r }));
    return { log: q.log, samples: q.samples, circ, B: { x: B.x, z: B.z, w: B.w, d: B.d, door: B.doors.south }, wlog: workshopState().log.slice(0, 2), cycles: workshopState().cycles.map(c => c.key) };
  });
  const B = r.B, hx = B.w / 2, hz = B.d / 2, BODY = 0.3;
  const inB = p => Math.abs(p.x - B.x) < hx && Math.abs(p.z - B.z) < hz;
  const hits = [], wall = [];
  r.samples.forEach((p, i) => {
    if (inB(p)) r.circ.forEach(c => { const dd = Math.hypot(p.x - c.x, p.z - c.z); if (dd < c.r + BODY - 0.05) hits.push({ t: p.t, p: [p.x, p.z], c, dd: +dd.toFixed(2) }); });
    const q = r.samples[i - 1];
    if (q && inB(p) !== inB(q)) { const mx = (p.x + q.x) / 2 - (B.x + B.door.x); if (Math.abs(mx) > B.door.w / 2 - BODY || Math.abs((p.z + q.z) / 2 - (B.z + hz)) > 1.0) wall.push({ t: p.t, from: [q.x, q.z], to: [p.x, p.z] }); }
  });
  const sites = []; r.samples.forEach(p => { const k = p.site || 'outdoors'; if (!sites.length || sites[sites.length - 1].k !== k) sites.push({ k, t: p.t, at: [p.x, p.z] }); });
  const moods = []; r.samples.forEach(p => { if (!moods.length || moods[moods.length - 1] !== p.mood) moods.push(p.mood); });
  const summary = { log: r.log, wlog: r.wlog, cycles: r.cycles, sites, moods, hits: hits.length, hitList: hits.slice(0, 10), wallCross: wall, samples: r.samples.length, errors, consoleErr: consoleErr.filter(e => !/Failed to load resource/.test(e)).slice(0, 10) };
  fs.writeFileSync(OUT + '/summary.json', JSON.stringify(summary, null, 1));
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(r.samples));
  say('SUMMARY', JSON.stringify(summary).slice(0, 5000));
  await browser.close();
})().catch(e => { say('FATAL', e.stack); process.exit(1); });
