// Jeremiah's hangar bug, after the fix (repo checkout):
//  A. An old save like his (a finished plane parked in bay 1, a new plane build put in bay 1 on top of it, a
//     second forklift record in the hangar's east wall area) is saved, the page reloaded: the real load path runs.
//     Then the same view as his screenshot.
//  B. A plane build in bay 1: the forklift carries the engine parts pallet from parking bay 1 to the build;
//     every drawn frame its pose is checked against every wall, door edge, machine and rack.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = process.argv[2] || '/tmp/claude-0/s/282494990728/scratchpad/hangarfix';
fs.mkdirSync(OUT, { recursive: true });
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
async function shot(page, name, cam) {
  await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, cam);
  const st = await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(2500);
  try { await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }); log('shot', name); } catch (e) { log('shotfail', name, String(e).slice(0, 80)); }
  await st.evaluate(n => n.remove()); await page.evaluate(() => window.dispatchEvent(new Event('resize')));
}
(async () => {
  // ---- A
  let { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const seeded = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    const bay1 = workshopAssemblyBay(1);
    // (his save: both in build bay 1, from before the bay rules)
    const s1 = { x: bay1.x, z: bay1.z, rotY: -Math.PI / 2, floorY: bay1.y, bay: 1, bayKey: bay1.key, door: bay1.door, outside: bay1.outside, name: 'build bay 1 in his hangar', inWorkshop: true };
    const old = { id: 'old', status: 'finished', vehicleId: 'veh-plane', bom: bomFromTemplate('ultralight'), site: { ...s1 } };
    const stuck = { id: 'stuck', status: 'gathering', bom: bomFromTemplate('ultralight'), site: { ...s1 }, cleared: true };
    state.buildProjects = [stuck, old];
    state.vehicles = (state.vehicles || []).filter(v => !/forklift|ultralight/i.test(v.name));
    state.vehicles.push({ id: 'veh-plane', name: 'Home-built ultralight airplane', kind: 'plane', x: s1.x, z: s1.z, rotY: s1.rotY, load: 0, fuel: 5, wear: 0 });
    // his: one forklift in the hangar's north-east corner against the east wall, one at the old charger spot
    state.vehicles.push({ id: 'fk1', name: 'An electric forklift', kind: 'forklift', x: 44.4, z: -19.1, rotY: 0, charge: 63, load: 0, fuel: 0, wear: 0 });
    state.vehicles.push({ id: 'fk2', name: 'An electric forklift', kind: 'forklift', x: 48.0, z: -15.55, rotY: 0, charge: 90, load: 0, fuel: 0, wear: 0 });
    savePersistentBrainState();
    return { s1: [s1.bay, s1.x, s1.z] };
  });
  log('seeded old save', JSON.stringify(seeded));
  await page.waitForTimeout(3000);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(20000);
  const after = await page.evaluate(() => ({
    forklifts: state.vehicles.filter(v => /forklift/i.test(v.name)).map(v => [v.id, +v.x.toFixed(2), +v.z.toFixed(2), +(v.rotY || 0).toFixed(3)]),
    park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z],
    planes: state.vehicles.filter(v => /airplane/i.test(v.name)).map(v => [v.id, +v.x.toFixed(1), +v.z.toFixed(1)]),
    builds: state.buildProjects.map(p => [p.id, p.status, p.site && p.site.bay, p.site && p.site.name]),
    diary: state.diaryEntries.slice(0, 4).map(e => e.text.slice(0, 260)),
    forkliftInWall: state.vehicles.filter(v => /forklift/i.test(v.name)).some(v => { const lx = v.x - WORKSHOP_SITE.x; return Math.abs(lx + 8.2) < 1.2 && Math.abs(v.z - WORKSHOP_SITE.z - WS_WING.doors.hangar.z) > 2.2; })
  }));
  log('AFTER RELOAD', JSON.stringify(after));
  await page.evaluate(() => { state.isPracticing = true; state.isCollectingMail = true; state.roofCutaway = true; });
  // his view: from outside the hangar door, west of middle, looking in toward the north-east corner
  await shot(page, 'A-same-view-as-jeremiah', [29.0, 8.0, -9.0, 39.0, 0.0, -19.0]);
  await shot(page, 'A-wing-charger', [50.0, 9.0, -6.0, 51.0, 0.5, -17.8]);
  log('pageerrors A', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();

  // ---- B (a go-kart build: at its real size the plane is built in the big hangar over the pass, out of the forklift's reach)
  ({ browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 }));
  await page.waitForTimeout(15000);
  const setup = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    state.vehicles = (state.vehicles || []).filter(v => !/forklift|ultralight/i.test(v.name));
    const fk = registerVehicle('An electric forklift') || (() => { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); return registerVehicle('An electric forklift'); })();
    if (fk) { fk.charge = 80; fk.plugged = true; }
    state.knownGear = state.knownGear || {};
    if (typeof readyToOperate === 'function') { window.__rto = readyToOperate; readyToOperate = () => true; }   // (knowing how to drive it is a separate test)
    const p = { id: 'b1', status: 'building', bom: bomFromTemplate('gokart'), site: null };
    state.buildProjects = [p];
    siteFor(p); placeAssemblyMesh(p); renderVehicles3D();
    state.isPracticing = true; state.isCollectingMail = true; state.roofCutaway = true;
    window.__wsHold = 'forklift';
    const o = { x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 2.5 };
    state.botPos = { ...o }; state.targetPos = { ...o };
    window.__F = []; window.__rendered = 0;
    keloEveryFrame(() => { window.__rendered++; if (workshopTrip.forkliftPose) { const q = workshopTrip.forkliftPose; const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) window.__F.push({ ...q, t: Date.now(), loaded: Boolean(workshopTrip.forkliftPallet && workshopTrip.forkliftPallet.parent && workshopTrip.forkliftPallet.parent !== scene) }); } });
    const m = fk && vehicleMeshes[fk.id]; return { fk: fk && [fk.x, fk.z, fk.rotY], mesh: m && [m.position.x, m.position.z, m.rotation.y], site: [p.site.bay, p.site.x, p.site.z, p.site.name] };
  });
  log('B setup', JSON.stringify(setup));
  let shotTaken = false;
  const runP = page.evaluate(async () => { const p = state.buildProjects[0]; const sub = p.bom.subs.find(s => s.key === 'frame'); const ok = await forkliftCarryBuildParts(p, sub); return { ok, plan: workshopTrip.forkliftPlan && { fail: workshopTrip.forkliftPlan.fail, tried: workshopTrip.forkliftPlan.tried, start: workshopTrip.forkliftPlan.start, from: workshopTrip.forkliftPlan.from, drop: workshopTrip.forkliftPlan.drop, legs: (workshopTrip.forkliftPlan.legs || []).map(l => l.kind + (l.poses ? ':' + l.poses.length : '')) }, say: state.speechBubble, diary: state.diaryEntries[0] && state.diaryEntries[0].text }; });
  const watch = (async () => {
    for (let i = 0; i < 3000 && !shotTaken; i++) {
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => ({ held: window.__wsHeld, at: workshopTrip.forkliftPose })).catch(() => null);
      if (st && st.held === 'forklift' && st.at) {
        shotTaken = true;
        const S = { x: 53.5, z: -7.1 };
        await shot(page, 'B-forklift-carrying-to-build', [S.x + st.at.x + 5, 6.5, S.z + st.at.z + 6, S.x + st.at.x - 1, 0.8, S.z + st.at.z]);
        await page.evaluate(() => { window.__wsHold = null; state.cameraMode = 'follow'; });
        log('released forklift hold (look-only)');
      }
    }
  })();
  const res = await runP;
  shotTaken = true; await watch;
  log('B RESULT', JSON.stringify(res));
  const chk = await page.evaluate(() => {
    workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const fk = theForklift(); workshopTrip.vehicle = fk;   // (its own footprint left out)
    const base = wsObstacles(1).filter(c => !c.contents || Math.hypot(c.x, c.z) > -1);
    workshopTrip.vehicle = null;
    const plan = workshopTrip.forkliftPlan;
    const dropC = plan && plan.drop ? { x: plan.drop.x, z: plan.drop.z, r: FL_SIZE.loadHalf.x } : null;
    let hits = [], n = 0, maxStep = 0, door5 = 0, wall = 0;
    const F = window.__F;
    F.forEach((q, i) => {
      n++;
      // (the dropped pallet only counts once it is on the floor and the truck has backed off it)
      const h = forkliftPoseHit(q, base, q.loaded);
      if (h) hits.push([i, h]);
      if (i) { const a = F[i - 1]; maxStep = Math.max(maxStep, Math.hypot(q.x - a.x, q.z - a.z));
        if ((a.x + 8.2) * (q.x + 8.2) < 0) { if (Math.abs((a.z + q.z) / 2 - WS_WING.doors.hangar.z) < WS_WING.doors.hangar.w / 2) door5++; else wall++; } }
    });
    const v = theForklift();
    return { framesWithPose: n, rendered: window.__rendered, loadedFrames: F.filter(q => q.loaded).length, hits: hits.slice(0, 5), hitCount: hits.length, door5Crossings: door5, wallCrossings: wall, maxStepPerFrame: +maxStep.toFixed(3),
      endAt: v && [+v.x.toFixed(2), +v.z.toFixed(2), +v.rotY.toFixed(3)], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z, FORKLIFT_CHARGER.park.rotY], pallets: (state.workshop.pallets || []).slice(0, 1) };
  });
  log('B CHECK', JSON.stringify(chk));
  await shot(page, 'B-pallet-by-the-build', [29.0, 8.0, -9.0, 39.0, 0.0, -19.0]);
  fs.writeFileSync(OUT + '/forklift-poses.json', JSON.stringify(await page.evaluate(() => window.__F)));
  log('pageerrors B', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL', e.stack); process.exit(1); });
