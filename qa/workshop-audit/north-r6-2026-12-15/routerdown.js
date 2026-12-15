// Live (round 6): the finished part comes DOWN by the forklift (js/forklift.js forkliftNorthPartDown) after the job.
// Based on round 5: a router job on floor 4 of the north building (Avid PRO4896, R5's router) whose plywood sheet goes
// up by the forklift and the 20 t lift first (js/machines.js wsLiftHeavySupplies), then the job to the end: the
// game's own runMachineJob. Forklift poses sampled too (its pallet, floor, hits from the run's own checks).
// Kelo's position sampled every 150 ms; samples on floor 4 checked against its machines' walking circles,
// columns and the stair. The router is marked known and its supplies put in his belongings (setup only).
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = process.argv[2] || __dirname + '/routerdown-out';
const KEY = process.argv[3] || 'avid4896';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const say = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors, consoleErr } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  const pre = await page.evaluate(KEY => {
    const q = window.__qa = { log: [], samples: [], done: false };
    const t0 = Date.now();
    // (QA workaround for a main bug, not part of the proof: a GLB roof Group in cutawayRoofMeshes has no material and
    // runIndoorTrip throws; swapped for its meshes, as js/house.js registers its roof)
    const fixRoofs = () => { for (let i = cutawayRoofMeshes.length - 1; i >= 0; i--) { const r = cutawayRoofMeshes[i]; if (r && !r.material) { const ms = []; r.traverse(o => { if (o.isMesh && o.material) ms.push(o); }); cutawayRoofMeshes.splice(i, 1, ...ms); q.roofFix = (q.roofFix || 0) + 1; } } };
    fixRoofs(); q.roofIv = setInterval(fixRoofs, 1000);
    const w = workshopState(); w.known = w.known || {}; w.known[KEY] = true;
    const def = WORKSHOP_MACHINES[KEY];
    const miss0 = missingSupplies(def);
    (miss0 || []).forEach(k => state.belongings.push({ name: WORKSHOP_SUPPLIES[k] ? WORKSHOP_SUPPLIES[k].ask : String(k), category: 'material' }));
    // (the shop forklift: added only if this new game has none, setup like flplan4)
    q.hadForklift = !!theForklift();
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const fk = registerVehicle('An electric forklift'); fk.charge = 80; fk.plugged = true; renderVehicles3D(); }
    q.heavy = wsHeavyForJob(def, {}).map(h => h.name);
    const oF = wsFetchSupplies; wsFetchSupplies = async (...a) => { q.log.push(['fetch', Date.now() - t0]); try { const x = await oF(...a); q.log.push(['fetch done', JSON.stringify(x), Date.now() - t0]); return x; } catch (e) { q.log.push(['fetch THROW', String(e && e.stack || e).slice(0, 600)]); throw e; } };
    const oD = forkliftSupplyDelivery;
    forkliftSupplyDelivery = async (...a) => { q.log.push(['forklift delivery', a[0], a[1], Date.now() - t0]); const x = await oD(...a); const pl = workshopTrip.forkliftPlan; q.log.push(['forklift done', x, pl ? (pl.fail || pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')).join(' ')) : null, Date.now() - t0, state.speechBubble, JSON.stringify((state.workshop.pallets || [])[0] || null), JSON.stringify(wsUpstairs())]); return x; };
    const oDown = forkliftNorthPartDown;
    forkliftNorthPartDown = async (...a) => { q.log.push(['part down', a[0], a[1], Date.now() - t0]); q.downOn = true; const x = await oDown(...a); q.downOn = false; const pl = workshopTrip.forkliftPlan; q.log.push(['part down done', x, pl ? (pl.fail || pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')).join(' ')) : null, Date.now() - t0, state.speechBubble, JSON.stringify((state.workshop.pallets || [])[0] || null), JSON.stringify(workshopState().downWait || null)]); return x; };
    q.fk = [];
    q.iv2 = setInterval(() => { if (!q.downOn) return; const fk = theForklift(), m = fk && vehicleMeshes[fk.id], pal = typeof forkliftPartsPallet !== 'undefined' && forkliftPartsPallet; const pw = pal && pal.parent ? pal.getWorldPosition(new THREE.Vector3()) : null; q.fk.push({ t: Date.now() - t0, m: m ? [+m.position.x.toFixed(2), +m.position.y.toFixed(2), +m.position.z.toFixed(2)] : null, p: pw ? [+pw.x.toFixed(2), +pw.y.toFixed(2), +pw.z.toFixed(2)] : null, onForks: !!(pal && m && m.userData.load && pal.parent === m.userData.load), mood: state.moodTitle }); }, 150);
    q.iv = setInterval(() => { const it = indoorTrip; q.samples.push({ t: Date.now() - t0, x: +(it.active && it.pos ? it.pos.x : state.botPos.x).toFixed(2), z: +(it.active && it.pos ? it.pos.z : state.botPos.z).toFixed(2), y: it.active && it.pos ? +it.pos.y.toFixed(2) : null, floor: wnJobTrip.active ? wnJobTrip.floor : null, site: it.active && it.site ? it.site.key : null, mood: state.moodTitle }); }, 150);
    const oN = runNorthBuildingVisit;
    runNorthBuildingVisit = async p => { q.log.push(['north visit', p.stops.map(s => `${s.key}@${s.floor || (WORKSHOP_MACHINES[s.key] || {}).floor}`).join(','), Date.now() - t0]); const x = await oN(p); q.log.push(['north visit done', JSON.stringify(x), Date.now() - t0, state.speechBubble]); return x; };
    // (a first try sends him to learn the forklift if he hasn't yet, the game's readyToOperate; the job waits;
    // then, once he knows it and is free, the game's queue would try again: here the same call again, up to 3 tries)
    const runJob = async n => {
      let x; try { x = await runMachineJob(KEY, {}, 'QA'); } catch (e) { q.log.push(['THROW', String(e && e.stack || e).slice(0, 600)]); x = 'threw'; }
      q.log.push(['try', n, JSON.stringify(x), state.speechBubble, Date.now() - t0]);
      if (x !== 'waiting' && x !== false || n >= 3) return x;
      const tw = Date.now();
      while (Date.now() - tw < 1800000 && !(readyToOperate(theForklift().name, theForklift()) && !state.isBusy && !workshopJobRunning)) await new Promise(r => setTimeout(r, 2000));
      return runJob(n + 1);
    };
    doWhenFree(async () => {
      const x = await runJob(1);
      q.log.push(['job', JSON.stringify(x), state.speechBubble]);
      q.res = x;
      const rec = workshopState().cycles.find(c => c.key === KEY);
      if (rec) { rec.startAt = Date.now() - rec.durMs - 1000; q.rec = rec.id; q.phase = 'collect'; } else q.done = true;
      return x;
    }, { key: 'qa-router' });
    return { floor: def.floor, building: def.building, miss0, ready: machineReady(KEY, {}, { quiet: true }), missAfter: missingSupplies(def) };
  }, KEY);
  say('pre', JSON.stringify(pre));
  let last = '', shot = false, shotF = false;
  const t = Date.now();
  while (Date.now() - t < 6600000) {
    await page.waitForTimeout(3000);
    const s = await page.evaluate(() => { const q = window.__qa; if (q.phase === 'collect' && !workshopState().cycles.some(c => c.id === q.rec) && !workshopJobRunning) q.done = true; const fk = theForklift(), fm = fk && vehicleMeshes[fk.id]; return { done: q.done, n: q.log.length, last: q.log[q.log.length - 1], mood: state.moodTitle, floor: wnJobTrip.active ? wnJobTrip.floor : null, y: indoorTrip.pos && indoorTrip.pos.y, flY: fm ? +fm.position.y.toFixed(2) : null }; });
    const k = s.mood + '|' + s.n + '|' + s.floor;
    if (k !== last) { last = k; say(JSON.stringify(s).slice(0, 400)); }
    if (!shotF && /forklift: (out of the lift on floor 4|backing away)/i.test(s.mood || '')) {
      shotF = true;
      await page.evaluate(() => { state.cameraMode = 'none'; const m = vehicleMeshes[theForklift().id].position; camera.position.set(m.x + 8, m.y + 6, m.z + 8); controls.target.set(m.x, m.y + 1, m.z); controls.update(); });
      const st = await page.addStyleTag({ content: FULL }); await page.waitForTimeout(900);
      await page.screenshot({ path: OUT + '/forklift-floor4.png' }).catch(() => {}); await st.evaluate(n => n.remove());
      say('forklift shot');
    }
    if (!shot && s.floor === 4 && /PRO4896|Avid|rout/i.test(s.mood || '')) {
      shot = true;
      await page.evaluate(() => { state.cameraMode = 'none'; const p = indoorTrip.pos; camera.position.set(p.x + 7, p.y + 6, p.z + 7); controls.target.set(p.x, p.y + 1, p.z); controls.update(); });
      const st = await page.addStyleTag({ content: FULL }); await page.waitForTimeout(900);
      await page.screenshot({ path: OUT + '/kelo-at-router-floor4.png' }).catch(() => {}); await st.evaluate(n => n.remove());
      say('shot');
    }
    if (s.done) break;
  }
  const r = await page.evaluate(() => {
    const q = window.__qa; clearInterval(q.iv); clearInterval(q.iv2); clearInterval(q.roofIv);
    const B = NORTH_BUILDING, S = B.stair;
    const circ = [...northMachinesOn(4).flatMap(m => machineCircles(m)), ...northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.3 }))].map(c => ({ x: B.x + c.x, z: B.z + c.z, r: c.r }));
    const lines = []; scene.traverse(o => { if (o.isMesh && o.geometry && o.geometry.parameters && Math.abs(o.geometry.parameters.height - 0.008) < 1e-6) { const w = o.getWorldPosition(new THREE.Vector3()), p = o.geometry.parameters; if (Math.abs(w.z - (NORTH_BUILDING.z + 8.6)) < 3 && w.y < 1) lines.push(+(w.x + p.width / 2).toFixed(3)); } });
    q.dockLineMaxX = lines.length ? Math.max(...lines) : null; q.floorEdgeX = NORTH_BUILDING.x + NORTH_BUILDING.w / 2 - 0.1;
    const bay = workshopHangarBays('parking')[0];
    q.bay = bay ? { x: bay.x, z: bay.z } : null;
    return { roofFix: q.roofFix || 0, dockLineMaxX: q.dockLineMaxX, floorEdgeX: q.floorEdgeX, fk: q.fk, bay: q.bay, pallets: (state.workshop.pallets || []).slice(0, 3), hadForklift: q.hadForklift, heavy: q.heavy, log: q.log, res: q.res, samples: q.samples, circ, B: { x: B.x, z: B.z }, stair: { x0: B.x + S.x - S.w / 2, x1: B.x + S.x + S.w / 2, z0: B.z + S.z - S.d / 2, z1: B.z + S.z + S.d / 2 }, wlog: workshopState().log.slice(0, 2), lastSay: state.speechBubble };
  });
  const f4 = r.samples.filter(p => p.floor === 4 && p.site === 'north-building');
  const hits = [];
  f4.forEach(p => r.circ.forEach(c => { const d = Math.hypot(p.x - c.x, p.z - c.z); if (d < c.r + 0.3 - 0.05) hits.push({ t: p.t, p: [p.x, p.z], c, d: +d.toFixed(2) }); }));
  const inStair = f4.filter(p => p.x > r.stair.x0 && p.x < r.stair.x1 && p.z > r.stair.z0 && p.z < r.stair.z1).length;
  const moods = []; r.samples.forEach(p => { if (!moods.length || moods[moods.length - 1] !== p.mood) moods.push(p.mood); });
  let maxStep = 0, maxStepAt = null; for (let i = 1; i < r.fk.length; i++) { const a = r.fk[i - 1].p, b = r.fk[i].p; if (a && b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (d > maxStep) { maxStep = d; maxStepAt = [r.fk[i - 1], r.fk[i]]; } } }
  const fkYs = [...new Set(r.fk.map(s => s.m && s.m[1]))].sort((a, b) => a - b);
  const down = { samples: r.fk.length, onForksSamples: r.fk.filter(s => s.onForks).length, maxPalletStep150ms: +maxStep.toFixed(3), maxStepAt, forkliftYmin: fkYs[0], forkliftYmax: fkYs[fkYs.length - 1], firstPallet: r.fk.find(s => s.p), lastPallet: [...r.fk].reverse().find(s => s.p), bay: r.bay, pallets: r.pallets };
  const summary = { roofFix: r.roofFix, dockLine: { maxX: r.dockLineMaxX, floorEdgeX: r.floorEdgeX }, down, hadForklift: r.hadForklift, heavy: r.heavy, pre, res: r.res, log: r.log, wlog: r.wlog, lastSay: r.lastSay, samples: r.samples.length, floor4Samples: f4.length, maxY: Math.max(...r.samples.map(p => p.y || 0)), hits: hits.length, hitList: hits.slice(0, 8), floor4InStairHole: inStair, moods: moods.slice(0, 60), pageErrors: errors, consoleErr: consoleErr.filter(e => !/Failed to load resource/.test(e)).slice(0, 5) };
  fs.writeFileSync(OUT + '/summary.json', JSON.stringify(summary, null, 1));
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(r.samples));
  say('RESULT', JSON.stringify({ ...summary, moods: undefined }).slice(0, 3000));
  say('page errors', errors.length);
  await browser.close();
})().catch(e => { say('FATAL', e.stack); process.exit(1); });
