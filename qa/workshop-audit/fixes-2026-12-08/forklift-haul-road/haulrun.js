// Step (a) live: the shop forklift carries the wing parts for a plane build in big-hangar bay 3 up the haul road.
// Every drawn frame's pose is checked (Workshop floor: its walls and machines; outside and in the big hangar:
// the world's obstacles and ground). Look-only hold: '__wsHold = forklift:haul road' pauses the haul-road leg half way.
const { open } = require('./lib.js');
const fs = require('fs');
const OUT = '/tmp/claude-0/s/282494990728/scratchpad/haul';
const T0 = Date.now();
const log = s => { s = `[${((Date.now() - T0) / 1000).toFixed(1)}s] ${s}`; console.log(s); fs.appendFileSync(OUT + '/log.txt', s + '\n'); };
const FULL = 'canvas{position:fixed!important;left:0!important;top:0!important;width:100vw!important;height:100vh!important;z-index:2147483000!important}';
async function shot(page, name, cam) {
  await page.evaluate(c => { if (typeof lookRoof !== 'undefined') { lookRoof.mode = 'off'; lookRoof.at = 0; } state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, cam);
  const st = await page.addStyleTag({ content: FULL });
  await page.evaluate(() => window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(2500);
  try { await page.screenshot({ path: `${OUT}/${name}.png`, timeout: 180000 }); log('shot ' + name); } catch (e) { log('shotfail ' + name); }
  await st.evaluate(n => n.remove()); await page.evaluate(() => { window.dispatchEvent(new Event('resize')); state.cameraMode = 'follow'; });
}
(async () => {
  const { browser, page, errors } = await open({ dsf: 2, w: 960, h: 600 });
  await page.waitForTimeout(15000);
  const setup = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D();
    if (typeof buildNorthHangar3D === 'function') { try { buildNorthHangar3D(); } catch (e) {} }
    state.vehicles = state.vehicles.filter(v => !/forklift/i.test(v.name));
    state.belongings.push({ name: 'An electric forklift', category: 'vehicle' });
    const v = registerVehicle('An electric forklift'); v.charge = 80; v.plugged = true;
    if (typeof readyToOperate === 'function') readyToOperate = () => true;   // (knowing how to drive it is a separate test)
    renderVehicles3D();
    const p = { id: 'pb', status: 'building', bom: bomFromTemplate('ultralight'), site: null };
    state.buildProjects = [p]; siteFor(p); placeAssemblyMesh(p);
    state.isPracticing = true; state.isCollectingMail = true; state.roofCutaway = true;
    const o = { x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 2.5 };
    state.botPos = { ...o }; state.targetPos = { ...o };
    window.__wsHold = 'forklift:haul road';
    window.__F = []; window.__frames = 0;
    keloEveryFrame(() => { window.__frames++; const q = workshopTrip.forkliftPose; if (!q) return; const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ ...q, t: Date.now(), loaded: Boolean(pl && pl.parent && pl.parent !== scene), outside: Boolean(workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.outside), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } });
    return { v: [v.x, v.z, v.rotY, v.charge], site: [p.site.bay, p.site.x, p.site.z, p.site.name], sub: p.bom.subs.find(s => s.key === 'wings').weight };
  });
  log('setup ' + JSON.stringify(setup));
  let shotTaken = false;
  const runP = page.evaluate(async () => { const p = state.buildProjects[0]; const sub = p.bom.subs.find(s => s.key === 'wings'); const t0 = Date.now(); const ok = await forkliftCarryBuildParts(p, sub, forkliftHaulPlan); const pl = workshopTrip.forkliftPlan; return { ok, ms: Date.now() - t0, fail: pl && pl.fail, from: pl && pl.from, drop: pl && pl.drop, legs: pl && pl.legs && pl.legs.map(l => l.kind + (l.poses ? ':' + l.poses.length : '')), driveS: pl && pl.driveS, used: pl && pl.used, charge: theForklift().charge, say: state.speechBubble, diary: state.diaryEntries[0] && state.diaryEntries[0].text }; });
  const watch = (async () => {
    for (let i = 0; i < 4000 && !shotTaken; i++) {
      await page.waitForTimeout(500);
      const st = await page.evaluate(() => ({ held: window.__wsHeld, at: workshopTrip.forkliftPose })).catch(() => null);
      if (st && st.held === 'forklift' && st.at) {
        shotTaken = true;
        const S = { x: 53.5, z: -7.1 }, wx = S.x + st.at.x, wz = S.z + st.at.z;
        await shot(page, 'haul-road-with-the-pallet', [wx + 7, 6, wz + 6, wx, 1.0, wz]);
        await page.evaluate(() => { window.__wsHold = null; });
        log('released the look-only hold at ' + JSON.stringify(st.at));
      }
    }
  })();
  const res = await runP; shotTaken = true; await watch;
  log('RESULT ' + JSON.stringify(res));
  const chk = await page.evaluate(() => {
    const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const v = theForklift(); workshopTrip.vehicle = v;
    const base = flPrep(wsObstacles(1).filter(c => !c.lift && !c.wall4));
    workshopTrip.vehicle = null;
    const world = flWorldPrep(flWorldObstacles(v));
    let n = 0, hits = [], maxStep = 0, inWs = 0, out = 0, north = 0, minCharge = null;
    const F = window.__F;
    F.forEach((q, i) => {
      n++;
      const ws = !q.outside;
      const H = NORTH_HANGAR, wx = S.x + q.x, wz = S.z + q.z, inN = Math.abs(wx - H.x) < H.w / 2 + 1 && Math.abs(wz - H.z) < H.d / 2 + 4;
      let h;
      if (ws) { inWs++; h = forkliftPoseHit(q, base, q.loaded); }
      else if (inN) { north++; h = forkliftWorldHit(q, world, q.loaded, flNorthFloor); }
      else { out++; h = forkliftWorldHit(q, world, q.loaded); }
      // (the dropped pallet is in the world list only after it is set down: the truck's forks were under it)
      if (h && !/a build/.test(h)) hits.push([i, q.leg, h]);
      if (i) maxStep = Math.max(maxStep, Math.hypot(q.x - F[i - 1].x, q.z - F[i - 1].z));
    });
    return { framesDrawn: window.__frames, framesWithPose: n, inWorkshop: inWs, outside: out, inBigHangar: north, loadedFrames: F.filter(q => q.loaded).length, hits: hits.slice(0, 6), hitCount: hits.length, maxStepPerFrame: +maxStep.toFixed(2),
      end: [+v.x.toFixed(2), +v.z.toFixed(2), +v.rotY.toFixed(3)], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z, FORKLIFT_CHARGER.park.rotY], pallets: (state.workshop.pallets || []).slice(0, 1) };
  });
  log('CHECK ' + JSON.stringify(chk));
  const drop = res.drop;
  if (drop) await shot(page, 'big-hangar-pallet-by-the-build', [53.5 + drop.x + 6, 7, -7.1 + drop.z + 7, 53.5 + drop.x - 2, 0.5, -7.1 + drop.z - 3]);
  fs.writeFileSync(OUT + '/forklift-poses.json', JSON.stringify(await page.evaluate(() => window.__F)));
  log('page errors ' + errors.length + ' ' + JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
