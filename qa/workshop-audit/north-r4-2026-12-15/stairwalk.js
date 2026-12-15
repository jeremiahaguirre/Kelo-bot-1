// Live: Kelo takes the NW stair one floor up and back down in the built game (_site). A test-only bench
// (registered in the page) on floor 2 of the north building gives the visit a one-floor change, so the
// game's own runNorthBuildingVisit -> wnChangeFloor -> wnTakeStair walks it. Feet checked against the treads.
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/217576454018/scratchpad/stairwalk';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const say = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
(async () => {
  fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors, consoleErr } = await open({ w: 900, h: 560 });
  await page.waitForTimeout(18000);
  await page.evaluate(() => {
    const q = window.__qa = { samples: [], done: false };
    registerWorkshopMachine({ key: 'stairprobe', name: 'Floor 2 test bench (QA only)', kind: 'post', building: 'north', floor: 2, at: { x: 2.0, z: -6.0, ry: Math.PI / 2 }, size: { w: 1.6, h: 1.4, d: 1.0 } });
    if (!wnBuilt.north) buildNorthBuilding3D();
    const t0 = Date.now();
    q.iv = setInterval(() => { const it = indoorTrip; q.samples.push({ t: Date.now() - t0, x: it.active && it.pos ? +it.pos.x.toFixed(3) : +state.botPos.x.toFixed(3), z: it.active && it.pos ? +it.pos.z.toFixed(3) : +state.botPos.z.toFixed(3), y: it.active && it.pos ? +it.pos.y.toFixed(3) : null, floor: wnJobTrip.floor, mood: state.moodTitle }); }, 100);
    const oN = runNorthBuildingVisit;
    runNorthBuildingVisit = async p => { const x = await oN(p); const site = northBuildingSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0); q.visit = { ret: x, pos: [state.botPos.x, state.botPos.z], outside: [o.x, o.z], d: Math.hypot(state.botPos.x - o.x, state.botPos.z - o.z), mood: state.moodTitle, say: state.speechBubble }; return x; };
    doWhenFree(async () => {
      // (as runMachineJob does: the job holds him, so no other routine starts while he is on it)
      workshopJobRunning = { key: 'stairprobe', at: Date.now(), title: 'QA stair', product: '' };
      state.isPracticing = true;
      try { q.res = await goIntoWorkshop({ stops: [{ key: 'stairprobe', act: async ctx => { await machineStep(ctx, 'Working at the floor 2 test bench', 3000); return true; } }] }); }
      catch (e) { q.err = String(e); }
      finally { workshopJobRunning = null; state.isPracticing = false; }
      q.done = true;
      return q.res;
    }, { key: 'qa-stair' });
  });
  let shot = 0;
  const t = Date.now();
  while (Date.now() - t < 900000) {
    await page.waitForTimeout(700);
    const s = await page.evaluate(() => ({ done: window.__qa.done, floor: wnJobTrip.floor, mood: state.moodTitle, y: indoorTrip.pos && indoorTrip.pos.y }));
    if (shot < 1 && /Taking the stair to floor 2/.test(s.mood || '') && s.y > 1.5) {
      shot++;
      await page.evaluate(() => { state.cameraMode = 'none'; const B = NORTH_BUILDING, G = northStairGeom(); const g = wnBuilt.north; camera.position.set(g.position.x + G.x1 + 9, g.position.y + 9, g.position.z + G.landZ + 6); controls.target.set(indoorTrip.pos.x, indoorTrip.pos.y + 1, indoorTrip.pos.z); controls.update(); });
      const st = await page.addStyleTag({ content: FULL });
      await page.waitForTimeout(900);
      await page.screenshot({ path: OUT + '/kelo-on-stair.png' }).catch(() => {});
      await st.evaluate(n => n.remove());
      say('shot on stair', JSON.stringify(s));
    }
    if (s.done) break;
    if (Date.now() - (global.__lt || 0) > 5000) { global.__lt = Date.now(); const k = await page.evaluate(() => JSON.stringify({ mood: state.moodTitle, pos: [+state.botPos.x.toFixed(1), +state.botPos.z.toFixed(1)], riding: state.riding, busy: [state.isBusy, state.isPracticing, state.isBuilding], indoor: indoorTrip.active && indoorTrip.site && indoorTrip.site.key, q: freeQueue.map(j => j.key), wj: typeof workshopJobRunning !== 'undefined' ? workshopJobRunning : null })); if (k !== global.__lk) { global.__lk = k; say(k); } }
  }
  const r = await page.evaluate(() => {
    const q = window.__qa; clearInterval(q.iv);
    const g = wnBuilt.north, G = northStairGeom(), B = NORTH_BUILDING;
    // floor-1 and floor-2 obstacles in world units (machines on those floors, columns, the stair's own sides)
    const loc = [...northMachinesOn(1), ...northMachinesOn(2)].flatMap(m => machineCircles(m).map(c => ({ ...c, f: m.floor || 1 })))
      .concat(northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.3, f: 0 })));
    return { visit: q.visit, res: q.res, err: q.err, samples: q.samples, pad: { x: g.position.x, y: g.position.y, z: g.position.z }, G, floors: B.floors, circ: loc };
  });
  const { G, pad } = r;
  // the tread top under a local (x, z) on the stair, or null when not over a flight
  const treadTop = (lx, lz) => {
    for (const st of G.storeys.filter(s => s.from === 1)) {
      const yh = st.y0 + st.n * st.riser;
      for (let i = 1; i < st.n; i++) {
        if (Math.abs(lx - G.westX) < G.fw / 2 && Math.abs(lz - (G.landZ - (i - 0.5) * G.tread)) < G.tread / 2) return st.y0 + i * st.riser;
        if (Math.abs(lx - G.eastX) < G.fw / 2 && Math.abs(lz - (st.half + (i - 0.5) * G.tread)) < G.tread / 2) return yh + i * st.riser;
      }
    }
    return null;
  };
  const stair = r.samples.filter(p => /Taking the stair/.test(p.mood || '') && p.y !== null);
  let onTread = 0, maxTreadGap = 0, outside = 0, hits = 0;
  stair.forEach(p => {
    const lx = p.x - pad.x, lz = p.z - pad.z, ly = p.y - pad.y;
    const inStairBox = lx > G.x0 - 0.05 && lx < G.x1 + 0.05 && lz > G.z0 - 0.05 && lz < G.z1 + 0.05;
    const nearDoor = Math.hypot(lx - G.door.x, lz - G.door.z) < 1.2;
    if (!inStairBox && !nearDoor && ly > 0.3 && ly < r.floors[1] - 0.3) outside++;
    const tt = treadTop(lx, lz);
    if (tt !== null) { onTread++; maxTreadGap = Math.max(maxTreadGap, Math.abs(ly - tt)); }
  });
  // floor obstacles hit while walking on a floor (not on the stair): body 0.3
  r.samples.filter(p => p.y !== null).forEach(p => {
    const lx = p.x - pad.x, lz = p.z - pad.z;
    r.circ.forEach(c => { if ((c.f === 0 || c.f === p.floor) && Math.hypot(lx - c.x, lz - c.z) < c.r + 0.3 - 0.05) hits++; });
  });
  const ys = stair.map(p => p.y - pad.y);
  const moods = []; r.samples.forEach(p => { if (!moods.length || moods[moods.length - 1] !== p.mood) moods.push(p.mood); });
  const maxStep = stair.slice(1).reduce((m, p, i) => Math.max(m, Math.abs(p.y - stair[i].y)), 0);
  const res = { visit: r.visit, res: r.res, err: r.err, stairSamples: stair.length, onTreadSamples: onTread, maxFootToTreadTop_u: +maxTreadGap.toFixed(3), riser_u: +G.storeys[0].riser.toFixed(3), maxYStepPer100ms_u: +maxStep.toFixed(3), samplesOffStair: outside, obstacleHits: hits, yMin: Math.min(...ys).toFixed(2), yMax: Math.max(...ys).toFixed(2), floor2Y: r.floors[1], moods, pageErrors: errors.length, consoleErr: consoleErr.filter(e => !/Failed to load resource/.test(e)).slice(0, 5) };
  fs.writeFileSync(OUT + '/samples.json', JSON.stringify(r.samples));
  fs.writeFileSync(OUT + '/summary.json', JSON.stringify(res, null, 1));
  say('RESULT', JSON.stringify(res));
  say('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { say('FATAL', e.stack); process.exit(1); });
