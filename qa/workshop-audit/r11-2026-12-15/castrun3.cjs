// Round 11 live proof (items 2-3: the part off the table onto the skid by the jib, the forklift to hangar bay 1; shots lit, camera held). Round 10's castrun2.cjs plus: Based on round 9's castrun.cjs (2a36395): a GM-2-5AX job with the casting owned and on a Storehouse shelf. He fetches it, sets it
// on the pallet in hangar parking bay 1, the forklift takes it to P/D A1 (floor 1), then the job runs.
// Test aids (said in the log): free will paused; the job's supplies given as belongings (shelved by the game);
// the machine marked known; a forklift registered if the new game has none.
const { open } = require('./lib.cjs');
const fs = require('fs'), path = require('path');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'log.txt'), '');
const T0 = Date.now();
const log = (...a) => { const s = `[${((Date.now() - T0) / 1000).toFixed(0)}s] ` + a.join(' '); console.log(s); fs.appendFileSync(path.join(OUT, 'log.txt'), s + '\n'); };
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8962 });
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
    state.roofCutaway = true; if (typeof wnSetDecksFor === 'function') {}
    const shelved = storedItems().filter(i => /propeller casting/i.test(i.name)).map(i => i.slot);
    return { reg, shelved, ready: machineReady('taurus', { make: 'a ship propeller' }, { quiet: true }), heavy: wsHeavyForJob(WORKSHOP_MACHINES.taurus, { make: 'a ship propeller' }), kept: keptInWorkshop('A large bronze propeller casting') };
  });
  log('setup (aids: belongings given, machine known, free will paused) ' + JSON.stringify(setup));
  await page.evaluate(() => {
    window.__F = []; window.__K = []; window.__J = { frames: 0, noRemote: 0, bad: [], maxY: -1e9 }; window.__P = {}; window.__KJ = { max: 0, last: null, at: null };
    keloEveryFrame(() => {
      // Kelo's drawn position: the largest move from one frame to the next (a teleport would show here)
      if (keloGroup) { const p = keloGroup.position, l = window.__KJ.last; if (l) { const d = Math.hypot(p.x - l.x, p.z - l.z); if (d > window.__KJ.max) { window.__KJ.max = d; window.__KJ.at = state.moodTitle; } } window.__KJ.last = { x: p.x, z: p.z }; }
      // the pallet drawn in bay 1 while he loads it, and the one the forklift lifts (593db29)
      if (/Loading the/i.test(state.moodTitle || '') && forkliftPartsPallet && !window.__P.loadId) { window.__P.loadId = forkliftPartsPallet.uuid; window.__P.loadAt = forkliftPartsPallet.position.toArray().map(v => +v.toFixed(2)); window.__P.skid = Boolean(forkliftPartsPallet.userData.skid); window.__P.inScene = forkliftPartsPallet.parent === scene; }
      const wp = workshopTrip.forkliftPallet; if (wp && wp.parent && wp.parent !== scene && !window.__P.liftId) window.__P.liftId = wp.uuid;
      // the jib: every frame it is worked, the remote in his hands, the hook and the load clear of the machines
      const rig = typeof northJibRig !== 'undefined' && northJibRig, J = window.__J;
      if (rig) {
        const key = JSON.stringify(rig.pose);
        if (J.lastPose && key !== J.lastPose) {
          J.frames++; if (rig.operator !== 'kelo') J.noRemote++;
          const g = wnBuilt.north, m = wnModels.taurus, u = m.userData;
          if (!J.solids) { J.solids = []; J.gantryZ = u.gantry.position.z; J.gantryHome = -u.len / 2 + 1.2;
            const tableTop = new THREE.Box3().setFromObject(u.work.children[0]).min.y;
            const add = (root, what, keep) => { root.updateMatrixWorld(true); root.traverse(o => { if (!o.isMesh) return; let p = o; while (p) { if (p === u.work) return; p = p.parent; } const b = new THREE.Box3().setFromObject(o); if (keep(b)) J.solids.push({ b, what }); }); };
            add(m, 'GM-2-5AX', b => b.max.y > tableTop + 0.06);
            northMachinesOn(1).filter(d => d.key !== 'taurus').forEach(d => { const mm = wnModels[d.key]; if (mm) add(mm, d.key, () => true); });
            add(rig.base, 'jib pillar', () => true); J.deck2 = g.position.y + NORTH_BUILDING.floors[1] - 0.3; }
          rig.root.updateMatrixWorld(true);
          const hook = new THREE.Box3(); rig.hook.traverse(o => { if (o.isMesh && o.visible && !(rig.load && (o === rig.load || rig.load.getObjectById(o.id)))) hook.union(new THREE.Box3().setFromObject(o)); });
          const parts = [['hook', hook]]; if (rig.load) parts.push([rig.load.name || 'load', new THREE.Box3().setFromObject(rig.load)]);
          parts.forEach(([n, b]) => { if (b.isEmpty()) return; J.maxY = Math.max(J.maxY, b.max.y); if (b.max.y > J.deck2) J.bad.push(n + ' into deck 2');
            J.solids.forEach(s => { const i = b.clone().intersect(s.b); if (!i.isEmpty() && i.max.x - i.min.x > 0.01 && i.max.y - i.min.y > 0.01 && i.max.z - i.min.z > 0.01) J.bad.push(n + ' in ' + s.what); }); });
          if (J.bad.length > 50) J.bad.length = 50;
        }
        J.lastPose = key;
      }
      const q = workshopTrip.forkliftPose;
      if (q) { const l = window.__F[window.__F.length - 1]; if (!l || l.x !== q.x || l.z !== q.z || l.ry !== q.ry) { const pl = workshopTrip.forkliftPallet; window.__F.push({ x: q.x, z: q.z, ry: q.ry, loaded: Boolean(pl && pl.parent && pl.parent !== scene), leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say }); } }
    });
    window.__iv = setInterval(() => window.__K.push({ t: Date.now(), x: +state.botPos.x.toFixed(2), z: +state.botPos.z.toFixed(2), carry: typeof carriedObject !== 'undefined' && carriedObject ? (carriedObject.name || 'obj') : null, mood: state.moodTitle || '' }), 500);
    window.__job = runMachineJob('taurus', { make: 'a ship propeller' }, 'live proof').then(v => { window.__done = v; }, e => { window.__done = 'ERR ' + e.message; });
  });
  const tags = [[/onto the pallet|Loading the/i, 'a-loading-skid', 'hangar'], [/picking up/i, 'b-forklift-lifts-it', 'hangar'], [/Backing away from the pallet/i, 'c-at-PD-A1', 'pd'], [/jib crane remote/i, 'd-jib-remote', 'pd'], [/hook down to the casting/i, 'e-hook-to-skid', 'pd'], [/Slinging/i, 'f-slinging', 'pd'], [/carrying it over the table/i, 'g-carrying', 'pd'], [/setting it down on the table/i, 'h-setting-down', 'pd'], [/Unhooking/i, 'i-unhooking', 'pd'], [/Remote back/i, 'j-remote-back', 'pd'], [/Milling/i, 'k-milling', 'pd'], [/Jib: over the table/i, 'l-hook-over-table', 'pd'], [/Slinging the (?!casting)/i, 'm-slinging-part', 'pd'], [/carrying it over the skid/i, 'n-part-to-skid', 'pd'], [/setting it down on the skid/i, 'o-part-on-skid', 'pd'], [/Unhooking the (?!casting)/i, 'p-unhooking-part', 'pd'], [/Picking up the taurus/i, 'q-forklift-takes-part', 'pd'], [/Setting the taurus.*parking bay 1/i, 'r-part-in-bay-1', 'hangar']];
  const cams = { hangar: () => { const b = workshopHangarBays('parking')[0]; return [b.x + 5, 4.5, b.z + 6, b.x, 0.5, b.z]; }, road: () => { const S = WORKSHOP_SITE; const p = workshopTrip.forkliftPose || { x: 0, z: 0 }; return [S.x + p.x + 7, 9, S.z + p.z + 9, S.x + p.x, 0.5, S.z + p.z]; }, pd: () => [42.5, 6.5, -33.5, 36.5, 0.8, -39] };
  const shots = []; let last = '', lastLeg = '', window0 = false, retries = 0;
  for (let i = 0; i < 4200; i++) {
    await page.waitForTimeout(1000);
    const st = await page.evaluate(() => ({ done: window.__done, mood: state.moodTitle || '', say: state.speechBubble || '', leg: workshopTrip.forkliftLeg && workshopTrip.forkliftLeg.say || '' }));
    if (st.mood !== last) { log(`mood: ${st.mood} | ${st.say.slice(0, 110)}`); last = st.mood; }
    if (st.leg && st.leg !== lastLeg) { log(`forklift leg: ${st.leg}`); lastLeg = st.leg; }
    const txt = st.mood + ' ' + st.say + ' ' + st.leg;
    const tg = tags.find(([re, n]) => re.test(txt) && !shots.includes(n));
    if (tg) {
      shots.push(tg[1]);
      const c = await page.evaluate(k => ({ hangar: () => { const b = workshopHangarBays('parking')[0]; return [b.x + 5, 4.5, b.z + 6, b.x, 0.5, b.z]; }, road: () => { const S = WORKSHOP_SITE; const p = workshopTrip.forkliftPose || { x: 0, z: 0 }; return [S.x + p.x + 7, 9, S.z + p.z + 9, S.x + p.x, 0.5, S.z + p.z]; }, pd: () => [40, 3.5, -36, 33, 1.0, -42] }[k]()), tg[2]);
      await page.evaluate(c => { state.cameraMode = 'none'; camera.position.set(c[0], c[1], c[2]); if (typeof controls !== 'undefined' && controls) { controls.target.set(c[3], c[4], c[5]); controls.update(); } camera.lookAt(c[3], c[4], c[5]); if (typeof updateCameraButtonsUI === 'function') updateCameraButtonsUI(); }, c);
      await page.waitForTimeout(1500);
      const camInfo = () => page.evaluate(() => { const L = wnBuilt.north && wnBuilt.north.userData.lamp; return { cam: camera.position.toArray().map(v => +v.toFixed(2)), mode: state.cameraMode, lamp: L ? +L.intensity.toFixed(1) : null, lampAt: L ? L.position.toArray().map(v => +v.toFixed(1)) : null, roofCut: Boolean(state.roofCutaway), hour: +worldNow().hour.toFixed(2) }; });
      const before = await camInfo();
      try { await page.screenshot({ path: path.join(OUT, `${String(shots.length).padStart(2, '0')}-${tg[1]}.png`), timeout: 120000 }); } catch (e) { log('shot failed ' + tg[1]); }
      const after = await camInfo();
      log(`shot ${tg[1]} before ${JSON.stringify(before)} after ${JSON.stringify(after)}`);
      await page.evaluate(() => { state.cameraMode = 'follow'; if (typeof updateCameraButtonsUI === 'function') updateCameraButtonsUI(); });
    }
    if (st.done !== undefined && !window0) {
      log('job returned ' + JSON.stringify(st.done));
      if (st.done !== 'running') break;
      window0 = true;
      // (aid, said: the cycle's remaining world time is skipped, and the collect visit is started directly, free will being paused)
      const c0 = await page.evaluate(() => { const rec = workshopState().cycles.find(c => c.key === 'taurus'); if (!rec) return null; const left = wsCycleLeft(rec); rec.startAt -= left + 1000; window.__done = undefined; window.__col = wsCollectCycle(rec).then(v => { window.__done = v; }, e => { window.__done = 'ERR ' + e.message; }); return { left, alone: rec.alone }; });
      log('collect started (aid: ' + JSON.stringify(c0) + ' skipped)');
      if (!c0) break;
      continue;
    }
    if (st.done !== undefined && window0) {
      log('collect returned ' + JSON.stringify(st.done));
      if (st.done === false && retries++ < 40) { await page.waitForTimeout(4000); await page.evaluate(() => { const rec = workshopState().cycles.find(c => c.key === 'taurus'); window.__done = undefined; if (rec) wsCollectCycle(rec).then(v => { window.__done = v; }, e => { window.__done = 'ERR ' + e.message; }); else window.__done = 'no cycle'; }); continue; }
      break;
    }
  }
  const res = await page.evaluate(() => {
    clearInterval(window.__iv);
    const S = WORKSHOP_SITE; workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const v = theForklift();
    const base = wsObstacles(1).filter(c => !c.lift);
    const others = flWorldObstacles(v);
    const pd = northBuildingPD().find(q => q.key === 'A1'), pw = northBuildingToWorld(pd.x, pd.z);
    const F = window.__F; const hits = []; let maxStep = 0;
    const restoreLoad = flUseLoad('big casting for the gantry mill');   // (the loaded poses carried the skid)
    F.forEach((q, i) => {
      const h = flSiteHit(base, flWorldPrep(others), q.loaded)(q);
      // (the set-down pallet at P/D A1: the forks are at it by design)
      if (h && !/set-down pallet|parts pallet/.test(h)) hits.push([i, q.leg, h]);
      if (i) maxStep = Math.max(maxStep, Math.hypot(q.x - F[i - 1].x, q.z - F[i - 1].z));
    });
    restoreLoad();
    const pl = workshopTrip.forkliftPallet, pp = pl && pl.getWorldPosition ? pl.getWorldPosition(new THREE.Vector3()) : null;
    const K = window.__K;
    return { done: window.__done, poses: F.length, loadedPoses: F.filter(q => q.loaded).length, hitCount: hits.length, hits: hits.slice(0, 5), maxStep: +maxStep.toFixed(3),
      pallet: pp && [+pp.x.toFixed(2), +pp.y.toFixed(2), +pp.z.toFixed(2)], pdWorld: [pw.x, pw.z], forkliftEnd: [+v.x.toFixed(2), +v.z.toFixed(2)], charger: FORKLIFT_CHARGER.park,
      upstairs: JSON.stringify(workshopState().upstairs), kept: keptInWorkshop('A large bronze propeller casting'), shelvedNow: storedItems().filter(i => /propeller casting/i.test(i.name)).length,
      carriedKinds: [...new Set(K.map(k => k.carry))], keloSamples: K.length, log0: workshopState().log[0],
      pallet593: window.__P, jib: { frames: window.__J.frames, noRemote: window.__J.noRemote, bad: [...new Set(window.__J.bad)], gantryAtFirstMove: window.__J.gantryZ, gantryHome: window.__J.gantryHome, maxY: +window.__J.maxY.toFixed(2), deck2: window.__J.deck2,
        parked: JSON.stringify(northJibRig.pose) === JSON.stringify(northJibRig.park), operator: northJibRig.operator, remoteHome: northJibRig.remote.parked.visible },
      table: { shown: wnModels.taurus.userData.work.visible, gmTable: workshopState().gmTable }, pallets: state.workshop.pallets, made: workshopState().made[0], kept: workshopState().kept, upstairsNow: workshopState().upstairs, downWait: workshopState().downWait,
      bay1: (() => { const b = workshopHangarBays('parking')[0]; const n = scene.children.filter(o => o.userData && o.userData.skid && Math.hypot(o.position.x - b.x, o.position.z - b.z) < 3); let part = 0; n.forEach(o => o.traverse(c => { if (c.name === 'part') part++; })); return { skids: n.length, part, bay: [b.x, b.z], at: n.map(o => o.position.toArray().map(v => +v.toFixed(2))) }; })(), skidRec: (state.workshop.pallets || [])[0], keloMaxFrameMove: +window.__KJ.max.toFixed(3), keloMaxAt: window.__KJ.at };
  });
  fs.writeFileSync(path.join(OUT, 'forklift-poses.json'), JSON.stringify(await page.evaluate(() => window.__F)));
  log('RESULT ' + JSON.stringify(res));
  log(`page errors ${errors.length} ${JSON.stringify(errors.slice(0, 3))}`);
  await close();
})().catch(e => { log('FATAL ' + e.stack); process.exit(1); });
