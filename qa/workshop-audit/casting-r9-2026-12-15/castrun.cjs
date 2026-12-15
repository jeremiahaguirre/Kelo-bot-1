// Live proof of 2a36395: a GM-2-5AX job with the casting owned and on a Storehouse shelf. He fetches it, sets it
// on the pallet in hangar parking bay 1, the forklift takes it to P/D A1 (floor 1), then the job runs.
// Test aids (said in the log): free will paused; the job's supplies given as belongings (shelved by the game);
// the machine marked known; a forklift registered if the new game has none.
const { open } = require('./lib.cjs');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'log.txt'), '');
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8952 });
  await page.waitForTimeout(20000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 600; i++) { const b = await page.evaluate(() => ({ busy: state.isBusy, bld: state.isBuilding, pr: state.isPracticing, sl: state.isSleeping, wk: state.isWalking, trip: Boolean(typeof indoorTrip !== 'undefined' && indoorTrip.active), mood: state.moodTitle })); if (!(b.busy || b.bld || b.pr || b.sl || b.wk || b.trip)) { log('free after ' + i * 2 + ' s'); break; } if (i % 15 === 0) log('busy ' + JSON.stringify(b)); await page.waitForTimeout(2000); }
  const setup = await page.evaluate(() => {
    if (!wsGroup) buildWorkshop3D(); buildNorthBuilding3D(); if (typeof buildWorkshopHangar3D === 'function') buildWorkshopHangar3D();
    const names = ['A large bronze propeller casting', 'A 3 inch face mill with carbide inserts', 'A modular fixture plate set', 'A 5 gal pail of water-soluble coolant', 'A pair of ear defenders', 'A pair of safety glasses', 'A bar of 360 free-machining brass'];
    names.forEach(n => state.belongings.push({ name: n, category: 'supply' }));
    workshopState().known.taurus = true;
    let reg = false;
    if (!theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; v.plugged = true; state.knowHow = state.knowHow || {}; const r = knowHowRule(v.name); if (r) state.knowHow[r.key] = true; renderVehicles3D(); reg = true; }
    if (typeof invalidateStoreCache === 'function') invalidateStoreCache();
    state.roofCutaway = true;
    const shelved = storedItems().filter(i => /propeller casting/i.test(i.name)).map(i => i.slot);
    return { reg, shelved, ready: machineReady('taurus', { make: 'a ship propeller' }, { quiet: true }), heavy: wsHeavyForJob(WORKSHOP_MACHINES.taurus, { make: 'a ship propeller' }), kept: keptInWorkshop('A large bronze propeller casting') };
  });
  log('setup (aids: belongings given, machine known, free will paused) ' + JSON.stringify(setup));
  await page.evaluate(() => {
    window.__F = []; window.__K = [];
    keloEveryFrame(() => {
      const q = workshopTrip.forkliftPose;
      if (q) { const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ x: q.x, z: q.z, ry: q.ry, loaded: Boolean(pl && pl.parent && pl.parent !== scene), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } }
    });
    window.__iv = setInterval(() => window.__K.push({ t: Date.now(), x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), carry: typeof carriedObject !== 'undefined' && carriedObject ? (carriedObject.name || 'obj') : null, mood: state.moodTitle || '' }), 500);
    window.__job = runMachineJob('taurus', { make: 'a ship propeller' }, 'live proof').then(v => { window.__done = v; }, e => { window.__done = 'ERR ' + e.message; });
  });
  const tags = [[/onto the pallet|Loading the/i, 'a-loading-pallet', 'hangar'], [/across the road|north building to P\/D/i, 'b-forklift-road', 'road'], [/Backing away from the pallet/i, 'c-at-PD-A1', 'pd'], [/Clamping/i, 'd-clamping', 'pd'], [/Milling/i, 'e-milling', 'pd']];
  const cams = { hangar: () => { const b = workshopHangarBays('parking')[0]; return [b.x + 6, 7, b.z + 8, b.x, 0.5, b.z]; }, road: () => { const S = WORKSHOP_SITE; const p = workshopTrip.forkliftPose || { x: 0, z: 0 }; return [S.x + p.x + 7, 9, S.z + p.z + 9, S.x + p.x, 0.5, S.z + p.z]; }, pd: () => [42.5, 6.5, -33.5, 36.5, 0.8, -39] };
  const shots = []; let last = '', lastLeg = '';
  for (let i = 0; i < 2400; i++) {
    await page.waitForTimeout(1000);
    const st = await page.evaluate(() => ({ done: window.__done, mood: state.moodTitle || '', say: state.speechBubble || '', leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say || '' }));
    if (st.mood !== last) { log(`mood: ${st.mood} | ${st.say.slice(0, 110)}`); last = st.mood; }
    if (st.leg && st.leg !== lastLeg) { log(`forklift leg: ${st.leg}`); lastLeg = st.leg; }
    const txt = st.mood + ' ' + st.say + ' ' + st.leg;
    const tg = tags.find(([re, n]) => re.test(txt) && !shots.includes(n));
    if (tg) {
      shots.push(tg[1]);
      const c = await page.evaluate(k => ({ hangar: () => { const b = workshopHangarBays('parking')[0]; return [b.x + 6, 7, b.z + 8, b.x, 0.5, b.z]; }, road: () => { const S = WORKSHOP_SITE; const p = workshopTrip.forkliftPose || { x: 0, z: 0 }; return [S.x + p.x + 7, 9, S.z + p.z + 9, S.x + p.x, 0.5, S.z + p.z]; }, pd: () => [43.5, 7, -32.5, 36.5, 0.8, -39] }[k]()), tg[2]);
      await page.evaluate(c => { state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } else camera.lookAt(c[3], c[4], c[5]); }, c);
      await page.waitForTimeout(1500);
      try { await page.screenshot({ path: path.join(OUT, `${String(shots.length).padStart(2, '0')}-${tg[1]}.png`), timeout: 120000 }); } catch (e) { log('shot failed ' + tg[1]); }
      await page.evaluate(() => { state.cameraMode = 'follow'; });
    }
    if (st.done !== undefined) { log('job returned ' + JSON.stringify(st.done)); break; }
  }
  const res = await page.evaluate(() => {
    clearInterval(window.__iv);
    const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const v = theForklift();
    const base = wsObstacles(1).filter(c => !c.lift);
    const others = flWorldObstacles(v);
    const pd = northBuildingPD().find(q => q.key === 'A1'), pw = northBuildingToWorld(pd.x, pd.z);
    const F = window.__F; const hits = []; let maxStep = 0;
    F.forEach((q, i) => {
      const h = flSiteHit(base, flWorldPrep(others), q.loaded)(q);
      // (the set-down pallet at P/D A1: the forks are at it by design)
      if (h && !/set-down pallet|parts pallet/.test(h)) hits.push([i, q.leg, h]);
      if (i) maxStep = Math.max(maxStep, Math.hypot(q.x - F[i - 1].x, q.z - F[i - 1].z));
    });
    const pl = workshopTrip.forkliftPallet, pp = pl && pl.getWorldPosition ? pl.getWorldPosition(new THREE.Vector3()) : null;
    const K = window.__K;
    return { done: window.__done, poses: F.length, loadedPoses: F.filter(q => q.loaded).length, hitCount: hits.length, hits: hits.slice(0, 5), maxStep: +maxStep.toFixed(3),
      pallet: pp && [+pp.x.toFixed(2), +pp.y.toFixed(2), +pp.z.toFixed(2)], pdWorld: [pw.x, pw.z], forkliftEnd: [+v.x.toFixed(2), +v.z.toFixed(2)], charger: FORKLIFT_CHARGER.park,
      upstairs: JSON.stringify(workshopState().upstairs), kept: keptInWorkshop('A large bronze propeller casting'), shelvedNow: storedItems().filter(i => /propeller casting/i.test(i.name)).length,
      carriedKinds: [...new Set(K.map(k => k.carry))], keloSamples: K.length, log0: workshopState().log[0] };
  });
  fs.writeFileSync(path.join(OUT, 'forklift-poses.json'), JSON.stringify(await page.evaluate(() => window.__F)));
  log('RESULT ' + JSON.stringify(res));
  log(`page errors ${errors.length} ${JSON.stringify(errors.slice(0, 3))}`);
  await close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
