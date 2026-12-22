// WS explore camera #2: the camera while Kelo runs one Workshop job himself (real clock, free will paused, supplies
// kept, he starts at the Workshop door; the job's hands-on cycle shortened to CYCLE_MS). Drawing is stubbed so frames
// come fast; every frame after the camera has been placed (keloEveryFrame runs after the camera update) it is checked:
//   clip     an opaque mesh within 0.3 of the lens in one of 6 directions (inside or against it; near plane 0.25)
//   clipFade the same for a faded see-through mesh only (opacity < 0.5: the roofs, the front wall, the deck above)
//   blocked  an opaque mesh on the line from his chest to the lens; blockFade: only faded meshes on it
//   jumps    frames where the lens moved more than 0.25 u (and the largest move, with its frame time)
// split into 'door' (within 3 u of the staff door, either side) and 'work'. The camera position is logged every 5 s
// (to prove it moves). Optional shots at the work, not on an elevator ride (SHOTS=dir; W=1280 H=720 for a real canvas:
// the canvas is the viewport's size, 480x270 by default).
// JOB=woodturning MODE=follow|explore CYCLE_MS=60000 MAX_MS=300000 KELO_ROOT=$PWD/_site node camprobe.cjs
const { open } = require('./lib.cjs');
const fs = require('fs'), path = require('path');
const JOB = process.env.JOB || 'woodturning', MODE = process.env.MODE || 'follow', SHOTS = process.env.SHOTS || '';
(async () => {
  const { page: p, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8000 + (process.pid % 900), w: +(process.env.W || 480), h: +(process.env.H || 270), dsf: SHOTS ? 2 : 1 });
  await p.waitForTimeout(15000);
  const setup = await p.evaluate(([JOB, CYCLE_MS]) => {
    decideNextAction = async () => {};
    state.placesNoticed = Object.assign(state.placesNoticed || {}, { workshop: Date.now(), plant: Date.now() });
    const def = WORKSHOP_MACHINES[JOB];
    if (!def) return { err: 'no job ' + JOB, keys: Object.keys(WORKSHOP_MACHINES).join(',') };
    const w = workshopState();
    w.known[def.learnAs || JOB] = { at: Date.now(), from: [] }; w.known[JOB] = { at: Date.now(), from: [] }; w.kept = w.kept || {};
    for (const k of jobNeeds(def, {})) { const s = WORKSHOP_SUPPLIES[k]; if (s && !supplyOwned(k)) { state.toolInventory.push(s.ask); w.kept[s.ask.toLowerCase()] = 1; } }
    if (CYCLE_MS && typeof WS_CYCLES !== 'undefined' && WS_CYCLES[JOB]) {
      WS_CYCLES[JOB] = { ...WS_CYCLES[JOB], hours: CYCLE_MS / wsWorldHourMs() };
      if (Array.isArray(WS_CYCLES[JOB].steps)) WS_CYCLES[JOB].steps = WS_CYCLES[JOB].steps.map(([re]) => [re, CYCLE_MS / wsWorldHourMs()]);
    }
    buildWorkshop3D();
    return { floor: def.floor, missing: missingSupplies(def, {}) };
  }, [JOB, +(process.env.CYCLE_MS || 60000)]);
  console.log('setup', JSON.stringify(setup));
  if (setup.err) { await close(); return; }
  // the per-frame check
  await p.evaluate(MODE => {
    window.__WHYHARD = MODE.endsWith('+why'); MODE = MODE.replace('+why', '');
    window.__draw = renderer.render.bind(renderer);
    renderer.render = () => {};
    const R = new THREE.Raycaster(), dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a => new THREE.Vector3(...a));
    let solid = [], faded = [], at = -1e9;
    const isKelo = o => { for (let q = o; q; q = q.parent) if (q === keloGroup) return true; return false; };
    const shown = o => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const mat = o => Array.isArray(o.material) ? o.material[0] : o.material;
    const S = new THREE.Sphere();
    const site = workshopSite(), door = siteToWorld(site, site.outside.x, site.outside.z, 0), doorIn = siteToWorld(site, site.walkIn[2].x, site.walkIn[2].z, 0);
    const blank = () => ({ frames: 0, clip: 0, clipFade: 0, blocked: 0, blockFade: 0, jumps: 0, fast: 0, slowFrames: 0, initJumps: 0, jumpsHard: 0, jumpsEased: 0, hardFrames: 0, maxHard: 0, maxEased: 0, maxJump: 0, jumpAt: null, owner: {}, clipEx: [] });
    window.__cam = { door: blank(), work: blank(), log: [], prev: null, logAt: 0, lastT: 0, mode: MODE };
    keloEveryFrame(() => {
      const C = __cam, cp = camera.position, now = performance.now();
      if (state.cameraMode !== C.mode && C.mode === 'explore') return;
      const k = keloGroup.position;
      const ins = window.__go && ((indoorTrip.active && indoorTrip.site && indoorTrip.site.key === 'workshop') || (typeof workshopAreaAt === 'function' && workshopAreaAt(k.x, k.z)) || inWorkshopSite(k.x, k.z, 2));
      if (!ins) { C.prev = null; return; }
      if (now - at > 1000) {
        at = now; solid = []; faded = [];
        scene.traverse(o => {
          if (!o.isMesh || !o.geometry || isKelo(o) || o.userData.keloStandIn || o === terrainGroundMesh) return;
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          if (S.radius > 80 || S.center.distanceTo(cp) > S.radius + 30) return;
          const m = mat(o);
          if (!m || m.visible === false || m.colorWrite === false) return;
          (m.transparent && m.opacity < 0.5 ? faded : solid).push(o);
        });
      }
      const nearDoor = Math.min(Math.hypot(k.x - door.x, k.z - door.z), Math.hypot(k.x - doorIn.x, k.z - doorIn.z)) < 3;
      const B = nearDoor ? C.door : C.work;
      B.frames++;
      const own = typeof tripCam !== 'undefined' && tripCam.on ? 'trip' : (exploreCam.driving ? 'explore' : state.cameraMode);
      B.owner[own] = (B.owner[own] || 0) + 1;
      const fadedNow = o => { const m = mat(o); return m.transparent && m.opacity < 0.5; }, allM = solid.concat(faded), live = allM.filter(o => shown(o) && !fadedNow(o)), liveF = allM.filter(o => shown(o) && fadedNow(o));
      const near = list => { for (const d of dirs) { R.set(cp, d); R.near = 0; R.far = 0.3; const h = R.intersectObjects(list, false)[0]; if (h) { const a = (tripCam.on ? tripCam.arm : exploreCam.arm) || {}; return (h.object.name || h.object.type) + (typeof exploreArmList !== 'undefined' ? (exploreArmList.list.includes(h.object) ? ' inList' : ' NOTinList') : '') + ' d' + (a.d || 0).toFixed(2) + (a.room === false ? ' noroom' : '') + (a.hard ? ' ESC' : '') + (a.init ? ' INIT' : '') + (a.held ? ' held' : '') + ' moved' + (typeof exploreArmP !== 'undefined' ? cp.distanceTo(new THREE.Vector3(exploreArmP.x, exploreArmP.y, exploreArmP.z)).toFixed(2) : '-') + ' hitAt' + h.distance.toFixed(2) + ' dir' + d.toArray().join('') + (h.face ? ' n' + h.face.normal.clone().transformDirection(h.object.matrixWorld).toArray().map(v => v.toFixed(1)).join(',') : '') + ' r' + (h.object.geometry.boundingSphere ? h.object.geometry.boundingSphere.radius.toFixed(0) : '?') + ' ' + h.object.material.side + ' op' + (+mat(h.object).opacity).toFixed(2) + (mat(h.object).transparent ? 'T' : ''); } } return null; };
      const c1 = near(live);
      { const a = (typeof tripCam !== 'undefined' && tripCam.on ? tripCam.arm : exploreCam.arm) || {}, r3 = v => +v.toFixed(2);
        (C.ring = C.ring || []).push([r3(now / 1000), r3(a.d || 0), a.room === false ? 'NR' : '', a.hard ? 'E' : '', r3(cp.x), r3(cp.y), r3(cp.z), r3(controls.target.x), r3(controls.target.y), r3(controls.target.z), tripCam.want ? r3(tripCam.want.distanceTo(controls.target)) : -1]);
        if (C.ring.length > 12) C.ring.shift(); }
      if (c1 && (C.clipTrace = C.clipTrace || []).length < 3) C.clipTrace.push(C.ring.slice());
      if (c1 && B.clipEx.length < 6) {
        const T = controls.target, L = exploreArmMeshes(T, cp.distanceTo(T) + 0.5), R2 = new THREE.Raycaster(); let g = 9, why = '';
        for (const d of dirs) { R2.set(cp, d); R2.near = 0; R2.far = 0.5; const hs = R2.intersectObjects(L, false); for (const h of hs) { if (exploreArmShownSolid(h.object)) { g = Math.min(g, h.distance); break; } else why = 'notShown'; } }
        const hs0 = []; for (const d of dirs) { R.set(cp, d); R.near = 0; R.far = 0.3; const h = R.intersectObjects(live, false)[0]; if (h) hs0.push(h.object); }
        C.armSees = (C.armSees || []).concat([[+g.toFixed(2), why, L.length, hs0.map(o => L.includes(o) ? 'in' : 'OUT').join(','), +exploreArmList.reach.toFixed(1), +Math.hypot(exploreArmList.x - T.x, exploreArmList.y - T.y, exploreArmList.z - T.z).toFixed(1)]]);
      }
      if (c1) { B.clip++; if (B.clipEx.length < 6) B.clipEx.push([c1, +cp.x.toFixed(1), +cp.y.toFixed(1), +cp.z.toFixed(1), own, state.moodTitle.slice(0, 28)]); }
      else if (near(liveF)) B.clipFade++;
      const chest = new THREE.Vector3(k.x, k.y + 1.2, k.z), d = cp.clone().sub(chest), L = d.length();
      if (L > 0.8) {
        R.set(chest, d.normalize()); R.near = 0.4; R.far = Math.max(0.41, L - 0.3);
        if (R.intersectObjects(live, false).length) B.blocked++;
        else if (R.intersectObjects(liveF, false).length) B.blockFade++;
      }
      if (C.prev) { const j = C.prev.distanceTo(cp), aa = (typeof tripCam !== 'undefined' && tripCam.on ? tripCam.arm : exploreCam.arm) || {}; if (j > 0.25) { B.jumps++; if (aa.hard) B.jumpsHard++; else B.jumpsEased++; } if (aa.hard) B.hardFrames++; const fdt = (now - C.lastT) / 1000; if (fdt > 0.04) B.slowFrames++; if (j > 0.05 && j / Math.max(fdt, 1e-3) > 15) { B.fast++; const ad = exploreCam.adj || {}; if ((C.fastEx = C.fastEx || []).length < 40 && (C.fastN = (C.fastN || 0) + 1) % 4 === 1) C.fastEx.push([+(now / 1000).toFixed(2), +j.toFixed(2), +(fdt * 1000).toFixed(0), own, +(aa.d || 0).toFixed(2), +((aa.d || 0) - (C.prevD || 0)).toFixed(2), +(ad.bld || 0).toFixed(2), +(ad.lift || 0).toFixed(2), +(ad.hard || 0).toFixed(2), +controls.target.distanceTo(C.prevT || controls.target).toFixed(2), exploreCam.fly ? 'FLY' : '', state.moodTitle.slice(0, 16)]); } C.prevD = aa.d || 0; C.prevT = controls.target.clone(); if (aa.init && j > 0.25) B.initJumps++; if (aa.hard && j > B.maxHard) B.maxHard = j; if (!aa.hard && j > B.maxEased) B.maxEased = j; if (j > 1 && (C.big = C.big || []).length < 30) { const a = (typeof tripCam !== 'undefined' && tripCam.on ? tripCam.arm : exploreCam.arm) || {}; C.big.push([+(now / 1000).toFixed(2), +j.toFixed(2), +(a.d || 0).toFixed(2), a.hard ? 'H' : '', [cp.x, cp.y, cp.z].map(v => +v.toFixed(1)).join(','), [controls.target.x, controls.target.y, controls.target.z].map(v => +v.toFixed(1)).join(','), indoorTrip.ride ? 'ride' : '', state.moodTitle.slice(0, 20)]); } if (j > B.maxJump) { B.maxJump = j; B.jumpAt = [own, +(now - C.lastT).toFixed(0), state.moodTitle.slice(0, 28)]; } }
      // (every move over 0.45: [s, move, ms since this check ran, ms the camera itself had been given (its own clock: the
      // work between the two is counted in one and not in the other), his own move, cuts, drawn in, round])
      if (C.prev && C.prevK) { const j = C.prev.distanceTo(cp); if (j > 0.45 && (C.moves = C.moves || []).length < 30) C.moves.push([+(now / 1000).toFixed(1), +j.toFixed(2), Math.round(now - C.lastT), Math.round(exploreCam.lastMs - C.camMs), +C.prevK.distanceTo(k).toFixed(2), fcamView.cuts, fcamView.short, fcamView.round]); }
      C.prevK = k.clone(); C.camMs = exploreCam.lastMs;
      C.prev = cp.clone(); C.lastT = now;
      if (now - C.logAt > 5000) { C.logAt = now; C.log.push([+cp.x.toFixed(2), +cp.y.toFixed(2), +cp.z.toFixed(2), own]); }
    });
    if (window.__WHYHARD) {
      // (diagnosis: the meshes the arm's rays hit on a frame where the hard clearance acted)
      const path = o => { const n = []; for (let q = o; q && n.length < 5; q = q.parent) n.push((q.name || q.type).slice(0, 16)); return n.join('<'); };
      window.__hardWhy = [];
      exploreArm = function (arm, T, want, dt, out) {
        const list = exploreArmMeshes(T, want.distanceTo(T)), R = new THREE.Raycaster(), seen = [];
        const cast = (o, d, near, far) => { R.set(new THREE.Vector3(o.x, o.y, o.z), new THREE.Vector3(d.x, d.y, d.z)); R.near = near; R.far = far; const h = R.intersectObjects(list, false)[0]; if (h) seen.push([+h.distance.toFixed(2), path(h.object), +h.point.y.toFixed(2)]); return h ? h.distance : Infinity; };
        const p = exploreArmStep(arm, T, want, dt, cast, {});
        if (arm.hard && __go && __hardWhy.length < 12) __hardWhy.push([+(performance.now() / 1000).toFixed(2), +arm.d.toFixed(2), [T.x, T.y, T.z].map(v => +v.toFixed(1)).join(','), seen.sort((a, b) => a[0] - b[0]).slice(0, 3)]);
        return out.set(p.x, p.y, p.z);
      };
    }
    state.cameraMode = MODE === 'explore' ? 'follow' : MODE; state.followCam = true;
    if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
  }, MODE + (process.env.WHYHARD ? '+why' : ''));
  // start: free, at the door, then the job (a start he refuses at once is tried again)
  for (let tries = 0; tries < 6; tries++) {
    for (let i = 0; i < 180; i++) { if (await p.evaluate(() => keloIsFree() && !state.isWalking)) break; await p.waitForTimeout(1000); }
    await p.evaluate(() => { const site = workshopSite(), o = siteToWorld(site, site.outside.x, site.outside.z, 0);
      state.botPos = { x: o.x, z: o.z }; state.targetPos = { x: o.x, z: o.z }; keloGroup.position.x = o.x; keloGroup.position.z = o.z;
      // (and the view on him there first, as when following him over: not a fly-in from where the camera was)
      exploreFlyToKelo(); });
    await p.waitForTimeout(6000);
    // (something of his own may have begun in those seconds: at the first moment he is free)
    await p.waitForFunction(() => keloIsFree() && !state.isWalking, null, { timeout: 180000, polling: 50 }).catch(() => {});
    await p.evaluate(JOB => { window.__ran = null; runMachineJob(JOB, {}).then(r => { window.__ran = String(r); }, e => { window.__ran = 'threw ' + e; }); }, JOB);
    await p.waitForTimeout(3000);
    if (await p.evaluate(() => window.__ran !== 'false')) { await p.evaluate(() => { window.__go = true; }); break; }
    console.log('start refused, trying again', await p.evaluate(() => JSON.stringify({ busy: state.isBusy, building: state.isBuilding, practicing: state.isPracticing, asleep: state.isSleeping, job: workshopJobRunning, mood: state.moodTitle, says: String(state.speechBubble).slice(0, 90) })));
  }
  const t0 = Date.now();
  let shot = 0, lastStep = '', exploreSet = false;
  while (Date.now() - t0 < +(process.env.MAX_MS || 300000)) {
    const s = await p.evaluate(() => ({ ran: window.__ran, step: state.moodTitle, trip: indoorTrip.active, at: Boolean(workshopTrip.stop && workshopTrip.stop.key), ride: Boolean(indoorTrip.ride || indoorTrip.rideTail > 0) }));
    if (process.env.WHY && s.trip) console.log('WHY', await p.evaluate(() => { const a = tripCam.arm || {}; const T = controls.target, W = tripCam.want; if (!W) return 'no want';
      const L = exploreArmMeshes(T, W.distanceTo(T)), d = W.clone().sub(T).normalize(), R = new THREE.Raycaster(T.clone(), d, 0.4, W.distanceTo(T) + 0.4); const h = R.intersectObjects(L, false)[0];
      const path = o => { const n = []; for (let q = o; q && n.length < 4; q = q.parent) n.push((q.name || q.type).slice(0, 18)); return n.join('<'); };
      const m = h && (Array.isArray(h.object.material) ? h.object.material[0] : h.object.material);
      return JSON.stringify({ d: +(a.d || 0).toFixed(2), D: +W.distanceTo(T).toFixed(2), lift: +(a.lift || 0).toFixed(2), n: L.length, hit: h ? [+h.distance.toFixed(2), path(h.object), m && m.type, m && m.transparent, m && +(m.opacity).toFixed(2), +h.point.y.toFixed(2)] : null, T: [T.x, T.y, T.z].map(v => +v.toFixed(1)) }); }));
    if (s.step !== lastStep) { console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', s.step.slice(0, 60)); lastStep = s.step; }
    // Explore: once he is at his work, the view is let go where it is (a player switching to Explore)
    if (MODE === 'explore' && !exploreSet && s.at && !s.ride && /^\[Step/.test(s.step)) { exploreSet = true; await p.evaluate(() => { exploreSetMode('explore'); }); console.log('explore from here'); }
    if (SHOTS && s.at && !s.ride && /^\[Step/.test(s.step) && shot < 3 && (Date.now() - t0) > shot * 20000) {
      const url = await p.evaluate(() => { __draw(scene, camera); return renderer.domElement.toDataURL('image/jpeg', 0.85); });
      fs.mkdirSync(SHOTS, { recursive: true });
      fs.writeFileSync(path.join(SHOTS, `${JOB}-${MODE}-${++shot}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
    }
    if (s.ran !== null && s.ran !== undefined) { await p.waitForTimeout(6000); break; }
    await p.waitForTimeout(1000);
  }
  const out = await p.evaluate(() => { const C = __cam, f = B => ({ ...B, maxJump: +B.maxJump.toFixed(2), maxHard: +B.maxHard.toFixed(2), maxEased: +B.maxEased.toFixed(2) }); return { ran: window.__ran, armSees: C.armSees, clipTrace: C.clipTrace, fastEx: C.fastEx, door: f(C.door), work: f(C.work), big: C.big, moves: C.moves, hardWhy: window.__hardWhy, log: C.log.filter((_, i) => i % 3 === 0).slice(0, 12) }; });
  console.log('RESULT', JOB, MODE, JSON.stringify(out));
  console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
