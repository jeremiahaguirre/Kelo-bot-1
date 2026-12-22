// A real Workshop job live (fixed 100 ms clock, drawing stubbed) in Follow view: every frame the camera is checked
// against the solid meshes near it. clip = an opaque mesh within 0.3 of the lens (closer than the near plane allows);
// blocked = an opaque mesh on the line from his chest to the lens. Also the largest per-frame camera move and who
// placed the camera (trip camera js/basements.js vs Explore js/explore.js). JOB=woodlathe MAKE='a bowl' KELO_ROOT=$PWD/_site
const { open } = require('./lib.cjs');
(async () => {
  const { page, errors, close } = await open({ root: process.env.KELO_ROOT, port: 8000 + (process.pid % 900), w: 320, h: 180 });
  await page.waitForTimeout(15000);
  await page.evaluate(() => { decideNextAction = async () => {}; if (typeof runFreeQueue === 'function') runFreeQueue = () => {}; });
  for (let i = 0; i < 120; i++) { const b = await page.evaluate(() => typeof keloIsFree === 'function' ? !keloIsFree() : state.isBusy); if (!b) break; await page.waitForTimeout(1000); }
  await page.clock.install();
  const run = async ms => { for (let t = 0; t < ms; t += 100) await page.clock.runFor(100); };
  for (let i = 0; i < 300; i++) { if (await page.evaluate(() => !indoorTrip.active && !state.isBusy && !state.isPracticing && (typeof keloIsFree !== 'function' || keloIsFree()))) break; await run(1000); }
  const key = process.env.JOB || 'woodlathe', make = process.env.MAKE || '';
  console.log(JSON.stringify(await page.evaluate(([key, make]) => {
    renderer.render = () => {};
    if (!wsGroup) buildWorkshop3D(); try { buildNorthBuilding3D(); buildWorkshopHangar3D(); buildGarageHall3D(); buildNorthHangar3D(); } catch (e) {}
    if (typeof theForklift === 'function' && !theForklift()) { state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }); const v = registerVehicle('An electric forklift'); v.charge = 90; renderVehicles3D(); }
    const def = WORKSHOP_MACHINES[key];
    if (!def) return { err: 'no machine ' + key, keys: Object.keys(WORKSHOP_MACHINES).join(',') };
    workshopState().known[key] = true; if (def.learnAs) workshopState().known[def.learnAs] = true;
    jobNeeds(def, { make }).forEach(k => { if (!supplyOwned(k)) state.belongings.push({ name: WORKSHOP_SUPPLIES[k].ask, category: 'supply' }); });
    state.cameraMode = 'follow'; state.followCam = true;
    const R = new THREE.Raycaster(), dirs = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a => new THREE.Vector3(...a));
    let meshes = [], at = -1e9;
    const isKelo = o => { for (let p = o; p; p = p.parent) if (p === keloGroup) return true; return false; };
    const opaque = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return !(m && m.transparent && m.opacity < 0.5) && !(m && m.visible === false); };
    const visibleUp = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return o.layers.test(camera.layers); };
    const S = new THREE.Sphere();
    window.__cam = { frames: 0, clip: 0, blocked: 0, maxJump: 0, jumpAt: null, prev: null, owner: {}, clipEx: [], inShop: 0 };
    keloEveryFrame(() => {
      const C = __cam, cp = camera.position, now = performance.now();
      if (now - at > 1500) { at = now; meshes = []; scene.traverse(o => { if (!o.isMesh || !o.geometry || isKelo(o) || o.userData.keloStandIn) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); S.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (S.center.distanceTo(cp) < S.radius + 40) meshes.push(o); }); }
      const ins = typeof workshopAreaAt === 'function' && workshopAreaAt(keloGroup.position.x, keloGroup.position.z);
      if (!ins && !indoorTrip.active) { C.prev = null; return; }
      C.frames++; if (ins) C.inShop++;
      const own = typeof tripCam !== 'undefined' && tripCam.on ? 'trip' : (exploreCam.driving ? 'explore' : state.cameraMode);
      C.owner[own] = (C.owner[own] || 0) + 1;
      const live = meshes.filter(o => visibleUp(o) && opaque(o));
      let clip = null;
      for (const d of dirs) { R.set(cp, d); R.near = 0; R.far = 0.3; const h = R.intersectObjects(live, false)[0]; if (h) { clip = h.object.name || h.object.parent && h.object.parent.name || h.object.type; break; } }
      if (clip) { C.clip++; if (C.clipEx.length < 8) C.clipEx.push([clip, +cp.x.toFixed(1), +cp.y.toFixed(1), +cp.z.toFixed(1), own, state.moodTitle.slice(0, 30)]); }
      const chest = new THREE.Vector3(keloGroup.position.x, keloGroup.position.y + 1.2, keloGroup.position.z), d = cp.clone().sub(chest), L = d.length();
      R.set(chest, d.normalize()); R.near = 0.4; R.far = Math.max(0.41, L - 0.3); if (R.intersectObjects(live, false).length) C.blocked++;
      if (C.prev) { const j = C.prev.distanceTo(cp); if (j > C.maxJump) { C.maxJump = j; C.jumpAt = [own, state.moodTitle.slice(0, 30)]; } }
      C.prev = cp.clone();
    });
    window.__res = undefined;
    runMachineJob(key, { make }).then(r => { __res = r; }, e => { __res = 'ERR ' + e.message; });
    return { started: true, floor: def.floor, building: def.building || null, missing: missingSupplies(def, { make }) };
  }, [key, make])));
  const LIMIT = +(process.env.SECS || 900) * 1000;
  let t = 0;
  for (; t < LIMIT; t += 5000) { await run(5000); if (await page.evaluate(() => __res !== undefined)) break; }
  console.log(JSON.stringify(await page.evaluate(() => { const C = __cam; return { result: typeof __res === 'string' ? __res : !!__res, frames: C.frames, inShop: C.inShop, clip: C.clip, blocked: C.blocked, maxJump: +C.maxJump.toFixed(2), jumpAt: C.jumpAt, owner: C.owner, clipEx: C.clipEx }; })), 'game s', t / 1000);
  console.log('page errors', errors.length, errors.slice(0, 3));
  await close();
})().catch(e => { console.log('FATAL', e.stack); process.exit(1); });
