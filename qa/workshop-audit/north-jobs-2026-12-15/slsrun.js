// (ii) live: an SLS job with the printer in the north building, the depowder and bead blast in the Workshop.
// Logs every visit, where he walked (sampled), and checks the samples inside the north building against its
// machines, columns, lift shaft walls and its walls (only through the south door).
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/282494990728/scratchpad/north/slsrun';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { browser, page, errors, consoleErr } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  const r = await page.evaluate(async () => {
    const log = [], samples = [];
    const w = workshopState(); w.known = w.known || {}; ['sls', 'depowder', 'beadblast'].forEach(k => { w.known[k] = true; });
    ['A bag of PA12 nylon powder', 'A respirator', 'A bag of glass bead blasting media'].forEach(n => state.belongings.push({ name: n, category: 'material' }));
    const t0 = Date.now();
    const iv = setInterval(() => {
      const it = indoorTrip;
      samples.push({ t: Date.now() - t0, x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), y: it.active && it.pos ? +it.pos.y.toFixed(2) : null, site: it.active && it.site ? it.site.key : null, mood: state.moodTitle });
    }, 150);
    const origVisitN = runNorthBuildingVisit, origVisitW = runWorkshopVisit;
    runNorthBuildingVisit = async p => { log.push(['north visit', p.stops.map(s => `${s.key}#${s.origIdx}`).join(','), Date.now() - t0]); const x = await origVisitN(p); log.push(['north visit done', JSON.stringify(x), Date.now() - t0, state.speechBubble]); return x; };
    runWorkshopVisit = async p => { log.push(['workshop visit', (p.stops || []).map(s => `${s.key}#${s.origIdx}`).join(','), Date.now() - t0]); const x = await origVisitW(p); log.push(['workshop visit done', JSON.stringify(x), Date.now() - t0]); return x; };
    log.push(['ready', JSON.stringify(machineReady('sls', {}, { quiet: true })), JSON.stringify(missingSupplies(WORKSHOP_MACHINES.sls))]);
    const res1 = await new Promise(res => doWhenFree(async () => { log.push(['started', Date.now() - t0, JSON.stringify(state.botPos)]); const x = await runMachineJob('sls', {}, 'QA'); res(x); return x; }, { key: 'qa-sls' }));
    log.push(['job 1', JSON.stringify(res1), state.speechBubble, JSON.stringify(workshopState().cycles.map(c => ({ key: c.key, stopIdx: c.stopIdx, alone: c.alone })))]);
    // the cycle is done: he goes back to collect it and runs the stops after it
    const rec = workshopState().cycles.find(c => c.key === 'sls');
    let res2 = null;
    if (rec) { rec.startAt = Date.now() - rec.durMs - 1000; res2 = await new Promise(res => doWhenFree(async () => { const x = await wsCollectCycle(rec); res(x); return x; }, { key: 'qa-collect' })); }
    log.push(['collect', JSON.stringify(res2), state.speechBubble, JSON.stringify(workshopState().cycles.map(c => c.key)), JSON.stringify(workshopState().log.slice(0, 2))]);
    clearInterval(iv);
    // geometry for the checks (world)
    const B = NORTH_BUILDING, d = WORKSHOP_MACHINES.sls;
    const circ = [...northMachinesOn(1).flatMap(m => machineCircles(m)), ...northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.3 }))].map(c => ({ x: B.x + c.x, z: B.z + c.z, r: c.r }));
    return { log, samples, circ, B: { x: B.x, z: B.z, w: B.w, d: B.d, door: B.doors.south, lift: B.lift }, model: (() => { const m = northMachineModel('sls'); const b = new THREE.Box3().setFromObject(m), s = new THREE.Vector3(); b.getSize(s); return { size: [s.x, s.y, s.z].map(v => +v.toFixed(2)), min: [b.min.x, b.min.y, b.min.z].map(v => +v.toFixed(2)), max: [b.max.x, b.max.y, b.max.z].map(v => +v.toFixed(2)) }; })() };
  });
  // checks: inside the north building, his body (r 0.35) clear of every circle; crossing a wall only at the door
  const B = r.B, hx = B.w / 2, hz = B.d / 2, BODY = 0.3;
  const inB = p => Math.abs(p.x - B.x) < hx && Math.abs(p.z - B.z) < hz;
  let hits = [], wall = [];
  r.samples.forEach((p, i) => {
    if (inB(p)) r.circ.forEach(c => { const dd = Math.hypot(p.x - c.x, p.z - c.z); if (dd < c.r + BODY - 0.05) hits.push({ t: p.t, p: [p.x, p.z], c, dd: +dd.toFixed(2) }); });
    const q = r.samples[i - 1];
    if (q && inB(p) !== inB(q)) { const dx = (p.x + q.x) / 2 - (B.x + B.door.x); if (Math.abs(dx) > B.door.w / 2 - BODY || Math.abs((p.z + q.z) / 2 - (B.z + hz)) > 1.0) wall.push({ t: p.t, from: [q.x, q.z], to: [p.x, p.z] }); }
  });
  const sites = []; r.samples.forEach(p => { const k = p.site || 'outdoors'; if (!sites.length || sites[sites.length - 1].k !== k) sites.push({ k, t: p.t, at: [p.x, p.z] }); });
  const moods = []; r.samples.forEach(p => { if (!moods.length || moods[moods.length - 1] !== p.mood) moods.push(p.mood); });
  const summary = { log: r.log, model: r.model, sites, moods, hits: hits.length, hitList: hits.slice(0, 10), wallCross: wall, samples: r.samples.length, errors, consoleErr: consoleErr.slice(0, 10) };
  fs.writeFileSync(OUT + '/summary.json', JSON.stringify(summary, null, 1));
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(r.samples));
  console.log(JSON.stringify(summary, null, 1).slice(0, 6000));
  await browser.close();
})();
