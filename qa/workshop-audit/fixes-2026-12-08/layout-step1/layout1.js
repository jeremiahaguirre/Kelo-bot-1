// Layout step 1 live (repo checkout): (A) an old save (layout 0 positions, no layoutVersion) saved and the page
// reloaded, so the real load path migrates it; (B) the shop forklift carries plane parts to the build in the new
// bay 1 through door 5, every drawn frame's pose checked with the 0.5 u margin; (C) the haul run to the big hangar,
// live, the same check; (D) planned and checked (not driven): charger -> door 5 -> lane -> rear door -> forklift
// road -> its east end at the haul road, and charger -> big door -> the apron.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/layout1';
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
    if (!q.outside || workshopAreaAt(wx, wz)) { ins++; h = forkliftPoseHit(q, base, q.loaded); }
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
  fs.writeFileSync(OUT + '/log.txt', '');
  // ---- A: the old save
  let { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const seeded = await page.evaluate(() => {
    // (layout 0: hangar at (34.6, -15), 21 x 14; bay 1 centre (32.45, -17); parking 2 (42.9, -12.1))
    const b = { id: 'pb', status: 'building', bom: bomFromTemplate('ultralight'), site: { x: 32.45, z: -17 + 1.99, rotY: -Math.PI / 2, bay: 1, bayKey: 'build1', name: 'build bay 1 in his hangar', inWorkshop: true } };
    b.progress = { steps: 7 };
    state.buildProjects = [b];
    state.vehicles = (state.vehicles || []).filter(v => !/forklift|pickup/i.test(v.name));
    state.vehicles.push({ id: 'pk', name: 'A pickup truck', x: 42.9, z: -12.1, rotY: Math.PI / 2, load: 0, fuel: 5, wear: 0 });
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    state.vehicles.push({ id: 'fk1', name: 'An electric forklift', kind: 'forklift', x: FORKLIFT_CHARGER.park.x, z: FORKLIFT_CHARGER.park.z, rotY: FORKLIFT_CHARGER.park.rotY, charge: 80, load: 0, fuel: 0, wear: 0 });
    state.workshop = state.workshop || {}; delete state.workshop.layoutVersion;
    state.diaryEntries = state.diaryEntries && state.diaryEntries.length ? state.diaryEntries : [{ text: 'an old day', time: 'x' }];
    savePersistentBrainState();
    return { v: state.workshop.layoutVersion };
  });
  log('A seeded old save', JSON.stringify(seeded));
  const logs = [];
  page.on('console', m => { if (/workshop layout/.test(m.text())) logs.push(m.text()); });
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(20000);
  const after = await page.evaluate(() => {
    const b = state.buildProjects.find(p => p.id === 'pb'), pk = state.vehicles.find(v => v.id === 'pk'), bay1 = workshopAssemblyBay(1), p1 = WORKSHOP_HANGAR_BAYS.find(x => x.key === 'park1');
    return { layoutVersion: state.workshop.layoutVersion, build: b && { bay: b.site.bay, x: +b.site.x.toFixed(2), z: +b.site.z.toFixed(2), name: b.site.name, progress: b.progress, status: b.status }, bay1: [bay1.x, bay1.z],
      pickup: pk && [pk.x, pk.z], park1: [WORKSHOP_HANGAR.x + p1.x, WORKSHOP_HANGAR.z + p1.z], pickupArea: pk && workshopAreaAt(pk.x, pk.z), diary: state.diaryEntries.filter(e => /real size/.test(e.text)).map(e => e.text), mesh: Boolean(assemblyMeshes.pb) };
  });
  log('A after reload', JSON.stringify(after), 'migration console lines:', logs.length, JSON.stringify(logs));
  log('A page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await page.evaluate(() => { if (!wsGroup) buildWorkshop3D(); });
  await shot(page, 'A-hangar-24x17-from-above', [33.1 + 0, 34, -16.5 + 18, 33.1, 0, -16.5]);
  await shot(page, 'A-apron-and-big-door', [33.1 + 10, 7, 4, 33.1, 1.5, -8]);
  await shot(page, 'A-rear-door-and-road', [41.9 + 8, 8, -36, 41.9, 1.5, -26]);
  // ---- B: parts to the plane build in bay 1, live (once he is free: his own activities are not cut short)
  log('B free', JSON.stringify(await until(page, () => (typeof keloIsFree === 'function' ? keloIsFree() : true) && !state.isWalking, 900000, 'free')));
  await page.evaluate(() => {
    if (typeof buildNorthHangar3D === 'function') { try { buildNorthHangar3D(); } catch (e) {} }
    readyToOperate = () => true;
    const v = theForklift(); v.charge = 80; v.plugged = true; renderVehicles3D();
    state.isPracticing = true; state.isCollectingMail = true; state.roofCutaway = true;
    const o = { x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 2.5 };
    state.botPos = { ...o }; state.targetPos = { ...o };
  });
  await page.evaluate(FRAMES);
  const resB = await page.evaluate(async () => { const p = state.buildProjects.find(q => q.id === 'pb'); const sub = p.bom.subs.find(s => s.key === 'engine') || p.bom.subs[0]; const ok = await forkliftCarryBuildParts(p, sub, forkliftPartsPlan); const pl = workshopTrip.forkliftPlan; return { ok, fail: pl && pl.fail, tried: pl && pl.tried && pl.tried.slice(0, 4), from: pl && pl.from, drop: pl && pl.drop, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), say: state.speechBubble }; });
  log('B RESULT', JSON.stringify(resB));
  log('B CHECK', JSON.stringify(await page.evaluate(CHECK)));
  // ---- C: the haul run to the big hangar (a second plane build in bay 3), live
  await page.evaluate(() => { const p = { id: 'pb3', status: 'building', bom: bomFromTemplate('ultralight'), site: null }; state.buildProjects.push(p); siteFor(p); placeAssemblyMesh(p); window.__pb3 = [p.site.bay, p.site.name]; });
  log('C free', JSON.stringify(await until(page, () => { state.isPracticing = false; return (typeof keloIsFree === 'function' ? keloIsFree() : true) && !state.isWalking; }, 900000, 'free')));
  await page.evaluate(() => { state.isPracticing = true; state.isCollectingMail = true; });
  await page.evaluate(FRAMES);
  const resC = await page.evaluate(async () => { const p = state.buildProjects.find(q => q.id === 'pb3'); const sub = p.bom.subs.find(s => s.key === 'wings'); const ok = await forkliftCarryBuildParts(p, sub, forkliftHaulPlan); const pl = workshopTrip.forkliftPlan; return { bay: window.__pb3, ok, fail: pl && pl.fail, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), used: pl && pl.used, say: state.speechBubble }; });
  log('C RESULT', JSON.stringify(resC));
  log('C CHECK', JSON.stringify(await page.evaluate(CHECK)));
  // ---- D: planned and checked, not driven
  const resD = await page.evaluate(async () => {
    setTimeout; const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const v = theForklift(); workshopTrip.vehicle = v;
    const base = flPrep(wsObstacles(1).filter(c => !c.lift && !c.wall4));
    workshopTrip.vehicle = null;
    const world = flWorldPrep(flWorldObstacles(v));
    const hit = loaded => q => forkliftPoseHit(q, base, loaded) || (workshopAreaAt(S.x + q.x, S.z + q.z) ? null : forkliftWorldHit(q, world, loaded));
    const start = flSnap({ x: v.x - S.x, z: v.z - S.z, ry: v.rotY }, flHeading(v.rotY) * Math.PI / 2);
    const H = WORKSHOP_HANGAR, rd = WORKSHOP_LAND.road, ap = WORKSHOP_LAND.apron;
    const g = x => Math.round(x * 4) / 4;
    const goals = {
      'rear door -> road': flFromAxle({ x: g(H.x + H.rearDoor.x - S.x), z: g((rd.minZ + rd.maxZ) / 2 - S.z) }, Math.PI / 2),
      'road east end (haul road)': flFromAxle({ x: g(rd.maxX - 4 - S.x), z: g((rd.minZ + rd.maxZ) / 2 - S.z) }, 0),
      'apron (big door)': flFromAxle({ x: g(H.x - S.x), z: g((ap.minZ + ap.maxZ) / 2 - S.z) }, -Math.PI / 2)
    };
    const site = workshopSite(), res = {};
    for (const [k, goal] of Object.entries(goals)) {
      for (const loaded of [false, true]) {
        const t0 = Date.now();
        const leg = await forkliftLeg(site, start, goal, [], loaded, hit(loaded));
        const recheck = leg.poses ? leg.poses.filter(q => hit(loaded)(q)).length : null;
        const rear = leg.poses ? leg.poses.some(q => { const a = flAxle(q); return Math.abs(S.z + a.z - (H.z - H.d / 2)) < 0.3; }) : null;
        res[k + (loaded ? ' (loaded)' : '')] = leg.fail ? { fail: leg.fail } : { poses: leg.poses.length, hitsOnRecheck: recheck, throughRearDoorLine: rear, ms: Date.now() - t0 };
      }
    }
    return res;
  });
  log('D PLANNED', JSON.stringify(resD));
  log('page errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
