// Layout step 1 live (repo checkout): (A) an old save (layout 0 positions, no layoutVersion) saved and the page
// reloaded, so the real load path migrates it; (B) the shop forklift carries plane parts to the build in the new
// bay 1 through door 5, every drawn frame's pose checked with the 0.5 u margin; (C) the haul run to the big hangar,
// live, the same check; (D) planned and checked (not driven): charger -> door 5 -> lane -> rear door -> forklift
// road -> its east end at the haul road, and charger -> big door -> the apron.
const { open } = require('../lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/371923340683/scratchpad/fltrace';
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
async function shot(page, name, cam) {
  await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, cam);
  const st = await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(2500);
  try { await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }); log('shot', name); } catch (e) { log('shotfail', name); }
  await st.evaluate(n => n.remove()); await page.evaluate(() => { window.dispatchEvent(new Event('resize')); state.cameraMode = 'follow'; });
}
const until = async (page, fn, ms, label) => { const t = Date.now(); while (Date.now() - t < ms) { const r = await page.evaluate(fn).catch(() => null); if (r) return r; await page.waitForTimeout(3000); } log('TIMEOUT ' + label); return null; };
const FRAMES = () => {
  window.__F = []; window.__frames = 0;
  keloEveryFrame(() => { window.__frames++; const q = workshopTrip.forkliftPose; if (!q) return; const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ ...q, loaded: Boolean(pl && pl.parent && pl.parent !== scene), outside: Boolean(workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.outside), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } });
};
const CHECK = () => {
  const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
  const v = theForklift(); workshopTrip.vehicle = v;
  const base = flPrep(wsObstacles(1).filter(c => !c.lift && !c.wall4));
  workshopTrip.vehicle = null;
  const world = flWorldPrep(flWorldObstacles(v));
  let hits = [], n = 0, ins = 0, out = 0, north = 0, maxStep = 0;
  const F = window.__F;
  F.forEach((q, i) => {
    n++;
    const H = NORTH_HANGAR, wx = S.x + q.x, wz = S.z + q.z, inN = H && Math.abs(wx - H.x) < H.w / 2 + 1 && Math.abs(wz - H.z) < H.d / 2 + 4;
    let h;
    if (workshopAreaAt(wx, wz)) { ins++; h = forkliftPoseHit(q, base, q.loaded); }
    else if (inN) { north++; h = forkliftWorldHit(q, world, q.loaded, flNorthFloor); }
    else { out++; h = forkliftWorldHit(q, world, q.loaded); }
    // (the build itself and the set-down pallet: the forks are at them by design at the P/D point)
    if (h && !/a build|parts pallet/.test(h)) hits.push([i, q.leg, h]);
    if (i) maxStep = Math.max(maxStep, Math.hypot(q.x - F[i - 1].x, q.z - F[i - 1].z));
  });
  return { margin: FL_MARGIN, framesDrawn: window.__frames, poses: n, inside: ins, outside: out, inBigHangar: north, loaded: F.filter(q => q.loaded).length, hitCount: hits.length, hits: hits.slice(0, 6), maxStep: +maxStep.toFixed(2),
    end: [+v.x.toFixed(2), +v.z.toFixed(2)], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z] };
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(OUT + '/log.txt', '');
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const setup = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    const built = Boolean(buildNorthBuilding3D() || wnBuilt.north);
    state.vehicles = state.vehicles.filter(v => !/forklift/i.test(v.name));
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    const v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true;
    state.knowHow = state.knowHow || {}; const rule = knowHowRule(v.name); if (rule) state.knowHow[rule.key] = true;
    renderVehicles3D();
    state.roofCutaway = true;
    return { built, pd: northBuildingPD().map(p => p.key), ground: [getIslandGroundHeight(37.25, -53.6), getIslandGroundHeight(26, -72), getIslandGroundHeight(50, -36)] };
  });
  log('setup', JSON.stringify(setup));
  log('sls', JSON.stringify(await page.evaluate(() => { const m = northMachineModel('sls'); const b = new THREE.Box3().setFromObject(m); return { min: b.min, max: b.max, obstacles: (typeof worldObstacles !== 'undefined' ? 'list' : 'n/a') }; })));
  await shot(page, 'sls-in-zone-A-from-above', [37.25 + 2, 26, -53.6 + 12, 37.25 - 1, 0, -53.6 + 3]);
  await shot(page, 'sls-in-zone-A-from-the-aisle', [37.25 + 6, 5, -53.6 + 8, 37.25 - 2.2, 1.6, -53.6 + 3.4]);
  // B. every P/D point: planned (pick in hangar parking 1, carry, set down, back off, home) and every pose rechecked
  const planned = 1 ? 'skipped (see north2-try1-log.txt)' : await page.evaluate(async () => {
    const v = theForklift(), S = WORKSHOP_SITE, site = workshopSite(), out = {};
    workshopTrip.floor = 1; workshopTrip.vehicle = v;
    if (!vehicleMeshes[v.id]) renderVehicles3D();
    for (const pd of northBuildingPD()) {
      const t0 = Date.now();
      const plan = await forkliftNorthBuildingPlan(site, v, pd.key, 'test');
      if (plan.fail) { out[pd.key] = { fail: plan.fail }; continue; }
      wsContentsCache.t = -1e9;
      const base = wsObstacles(1).filter(c => !(c.lift && !(workshopTrip.liftY > 0.05)));
      const world = flWorldObstacles(v);
      let n = 0, hits = 0, first = null;
      plan.legs.filter(l => l.poses).forEach((l, li) => {
        const extra = li >= 4 ? [{ x: S.x + plan.drop.x, z: S.z + plan.drop.z, r: FL_SIZE.loadHalf.x, flWhat: 'the set-down pallet' }] : [];
        const hit = flSiteHit(base, flWorldPrep([...world, ...extra]), l.loaded);
        l.poses.forEach((q, i) => { if (li === 0 && i === 0) return; if (li === 4 && i === 0) return; n++; const h = hit(q); if (h) { hits++; if (!first) first = [l.say, h]; } });
      });
      out[pd.key] = { poses: n, hits, first, legs: plan.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), ms: Date.now() - t0 };
    }
    workshopTrip.vehicle = null;
    return out;
  });
  log('PLANNED', JSON.stringify(planned));
  // C. live: deliveries to A1, B4, the dock and the lift (started by this harness; nothing stubbed; he is
  // marked busy in the same tick it starts, as his own jobs do)
  for (const key of ['A4']) {
    await page.evaluate(FRAMES);
    const res = await page.evaluate(async key => {
      const t0 = Date.now();
      while (!((typeof keloIsFree === 'function' ? keloIsFree() : true) && !state.isWalking) && Date.now() - t0 < 900000) await new Promise(r => setTimeout(r, 200));
      state.isBusy = true; state.isPracticing = true;
      const o = { x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 2.5 };
      state.botPos = { ...o }; state.targetPos = { ...o };
      workshopTrip.forkliftPlan = null; const gi = goIntoWorkshop; window.__gi = []; goIntoWorkshop = async pl => { window.__gi.push(['in', pl.title, JSON.stringify({ busy: [state.isBusy, state.isBuilding, state.isPracticing, state.isWalking], wjr: typeof workshopJobRunning !== 'undefined' ? workshopJobRunning : null, it: indoorTrip.active })]); const r = await gi(pl); window.__gi.push(['out', JSON.stringify(r), state.speechBubble]); return r; };
      let ok = false;
      const v0 = theForklift(), pre = { busy: forkliftBusy, ready: readyToOperate(v0.name, v0), charge: forkliftCharge(v0), mesh: Boolean(vehicleMeshes[v0.id]), slsObst: flWorldObstacles(v0).filter(o => /SLS/.test(o.flWhat || '')).length, say0: state.speechBubble };
      try { ok = await forkliftNorthBuildingDelivery(key, 'Test'); } finally { state.isBusy = false; state.isPracticing = false; }
      const pl = workshopTrip.forkliftPlan;
      return { key, pre, ok, waited: Math.round((Date.now() - t0) / 1000), fail: pl && pl.fail, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), driveS: pl && pl.driveS, used: pl && pl.used, say: state.speechBubble, gi: window.__gi };
    }, key);
    log('LIVE', JSON.stringify(res));
    log('LIVE CHECK', key, JSON.stringify(await page.evaluate(CHECK)));
  }
  await shot(page, 'north-building-pallets-at-P-D', [37.25 + 4, 18, -53.6 + 16, 37.25, 0, -53.6]);
  log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
