// feet vs drawn floor in winter. node feet.cjs <site> [gear]
const { serve, boot } = require('../../../scripts/perf-lib.cjs');
(async () => {
  const srv = await serve(process.argv[2]); const gear = process.argv[3] || '';
  const { browser, page, errors } = await boot(srv, { nodraw: true, width: 320, height: 200, level: 'low' });
  page.on('console', m => { if (m.text().startsWith('@@')) console.log(m.text().slice(2)); });
  page.setDefaultTimeout(0);
  await page.evaluate(async ([gear, summer]) => { if (summer) currentSeason = () => 'Summer';
    decideNextAction = async () => {}; scheduleReturnHome = () => {}; getStuckInSnow = async () => { 0; };
    if (gear) state.toolInventory.push(gear);
    for (let i = 0; i < 300 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 200));
    { state.isWalking = true; const q0 = state.botPos; state.botPos = { x: 6, z: -60 }; const t = performance.now(); for (let i = 0; i < 20000; i++) snowStepFrame(0.001); state.botPos = q0; state.isWalking = false; console.log('@@snowStepFrame ' + ((performance.now() - t) / 20).toFixed(2) + ' us'); } console.log('@@season ' + currentSeason() + ' gear ' + snowGear() + ' free ' + keloIsFree());
    const kelo = new Set(); keloGroup.traverse(o => kelo.add(o));
    let list = [], listAt = { x: 1e9, z: 0, t: 0 };
    const near = p => { const now = performance.now(); if (Math.hypot(p.x - listAt.x, p.z - listAt.z) < 2 && now - listAt.t < 4000) return list;
      list = []; const b = new THREE.Box3(); scene.traverseVisible(o => { if (!o.isMesh || kelo.has(o) || o.isSkinnedMesh || o.isInstancedMesh || o.name === 'snowSheet') return; let q = o; while (q) { if (q === keloGroup) return; q = q.parent; }
        b.setFromObject(o); if (b.min.x < p.x + 3 && b.max.x > p.x - 3 && b.min.z < p.z + 3 && b.max.z > p.z - 3 && b.min.y < p.y + 1.5 && b.max.y > p.y - 1.5) list.push(o); }); listAt = { x: p.x, z: p.z, t: now }; return list; };
    const rc = new THREE.Raycaster(), W = new THREE.Vector3(), N = new THREE.Vector3();
    const R = window.__feet = { on: null, res: {} }; let fr = 0, prevY = null;
    keloEveryFrame(() => { if (!R.on || state.riding) return; const e = R.on;
      const y = keloGroup.position.y; if (prevY !== null && Math.abs(y - prevY) > e.jump) { e.jump = Math.abs(y - prevY); e.jumpAt = [state.botPos.x.toFixed(1), state.botPos.z.toFixed(1), prevY.toFixed(2), y.toFixed(2)].join(' '); } prevY = y; e.frames++;
      if (++fr % 3) return; keloGroup.updateMatrixWorld(true);
      for (const f of [keloLeftFoot, keloRightFoot]) { f.getWorldPosition(W); const sole = W.y - KELO_IK.ankle; rc.set(new THREE.Vector3(W.x, sole + 0.55, W.z), new THREE.Vector3(0, -1, 0)); rc.far = 1.2;
        const h = rc.intersectObjects(near(W), false).find(h => h.face && N.copy(h.face.normal).transformDirection(h.object.matrixWorld).y > 0.55); if (!h) { e.none++; continue; }
        const d = sole - h.point.y; e.n++; if (d < -0.05) { e.under++; const p = []; for (let q = h.object; q && q !== scene; q = q.parent) if (q.name) p.push(q.name); const k = (p.join('<') || 'mesh#' + (h.object.material.color ? h.object.material.color.getHexString() : '')).slice(0, 34) + ' top+' + ((h.point.y - keloFloorAt(W.x, W.z)) / 1.6 * 100).toFixed(0) + 'cm'; (e.by ||= {})[k] = (e.by[k] || 0) + 1; } if (d < e.min) { e.min = d; const p = []; for (let q = h.object; q && q !== scene; q = q.parent) if (q.name) p.push(q.name); e.at = `${W.x.toFixed(1)} ${W.z.toFixed(1)} on ${(p.join('<') || h.object.geometry.type).slice(0, 50)} walking ${state.isWalking} mode ${keloAnim.mode} inSnow ${inSnow(state.botPos)}`; } } });
    window.__leg = async (name, fn, ms = 80000) => { const e = R.on = { min: 9, at: '', n: 0, under: 0, none: 0, jump: 0, frames: 0, jumpAt: '' }; prevY = null; let r; const t0 = performance.now();
      try { r = await Promise.race([fn(), new Promise(q => setTimeout(() => q('TIMEOUT'), ms))]); } catch (x) { r = 'ERR ' + x.message; } R.on = null;
      console.log(`@@${name}: lowest sole ${(e.min / 1.6 * 100).toFixed(1)} cm, under-floor samples ${e.under}/${e.n} (nofloor ${e.none}), root step ${(e.jump / 1.6 * 100).toFixed(0)} cm at ${e.jumpAt} | ${e.at} | ${JSON.stringify(Object.entries(e.by || {}).sort((a, b) => b[1] - a[1]).slice(0, 5))} | ${JSON.stringify(r)} ${Math.round((performance.now() - t0) / 1000)}s ${e.frames}f`); };
    window.__put = (x, z) => { state.isBusy = true; state.botPos = { x, z }; state.targetPos = { x, z }; state.currentLocKey = 'custom'; };
    window.__walk = async pts => { let ok = 0; for (const [x, z] of pts) { state.currentLocKey = 'custom'; state.targetPos = { x, z }; if (await waitForArrival(14000) !== false) ok++; await new Promise(r => setTimeout(r, 500)); } return ok + '/' + pts.length; };
  }, [gear, process.env.SUMMER]);
  const only = process.env.ONLY;
  const legs = await page.evaluate(() => {
    const H = HOUSE, T = TOWN_BUILDINGS, box = b => [[b.x, b.z + b.d / 2 + 2.5], [b.x, b.z + b.d / 2 - 0.8], [b.x - b.w * 0.3, b.z], [b.x + b.w * 0.3, b.z], [b.x, b.z + b.d / 2 + 2.5]];
    const NB = NORTH_BUILDING;
    window.__legs = {
      house: () => { __put(H.x, H.z + H.d / 2 + 2.6); const L = TOWN_LOCATIONS; return __walk([[H.x, H.z + H.d / 2 + 1], [L.couch.x, L.couch.z], [L.bed.x + 1.6, L.bed.z + 0.6], [H.x, H.z + H.d / 2 + 2.6]]); },
      cafe: () => { const L = TOWN_LOCATIONS.cafe; __put(T.cafe.x, T.cafe.z + T.cafe.d / 2 + 2); return __walk([[L.x, L.z], [T.cafe.x, T.cafe.z], [T.cafe.x, T.cafe.z + T.cafe.d / 2 + 2]]); },
      netnode: () => { const L = TOWN_LOCATIONS.cyber; __put(T.cyber.x, T.cyber.z + T.cyber.d / 2 + 2); return __walk([[L.x, L.z], [T.cyber.x, T.cyber.z], [T.cyber.x, T.cyber.z + T.cyber.d / 2 + 2]]); },
      postoffice: () => { const L = TOWN_LOCATIONS.post_office; __put(L.x + 2, L.z); return __walk([[L.x, L.z], [T.post_office.x, T.post_office.z], [L.x + 2, L.z]]); },
      shelter: () => (__put(4.1, -13), __walk)([[4.1, -13], [4.1, -18.2], [4.1, -13]]),
      storehouse: async () => { const s = basementSite('storehouse'), o = siteToWorld(s, s.outside.x, s.outside.z, 0); state.vehicles = []; for (let k = 0; k < 3; k++) { __put(o.x, o.z); await new Promise(r => setTimeout(r, 700)); console.log('@@store ' + JSON.stringify([state.riding, o.x, o.z, state.botPos])); const r = await runIndoorTrip('storehouse', [{ mode: 'look', level: 0 }, { mode: 'look', level: 1 }]); if (r !== false) return r; } return false; },
      museum: () => { const s = basementSite('museum'), o = siteToWorld(s, s.outside.x, s.outside.z, 0); __put(o.x + 2, o.z + 2); return runIndoorTrip('museum', [{ mode: 'look', level: 0 }, { mode: 'look', level: 1 }]); },
      workshop1: () => { __put(53, 3.2); state.vehicles = []; return runWorkshopVisit({ stops: [{ floor: 1, stand: { x: 0, z: 3.4 }, act: async () => true }] }); },
      workshop2: () => { __put(53, 3.2); state.vehicles = []; return runWorkshopVisit({ stops: [{ floor: 2, stand: { x: 0, z: 3.4 }, act: async () => true }] }); },
      workshop3: () => { __put(53, 3.2); state.vehicles = []; return runWorkshopVisit({ stops: [{ floor: 3, stand: { x: 0, z: 3.4 }, act: async () => true }] }); },
      workshopHangar: () => workshopWalkTo({ x: WORKSHOP_HANGAR.x, z: WORKSHOP_HANGAR.z + 2 }).then(async a => [a, await workshopWalkOut()]),
      garageWalk: () => { const G = GARAGE_HALL; __put(G.x - 4, G.z + G.d / 2 + 5); return __walk([[G.x - 4, G.z + 9], [G.x - 4, G.z + G.d / 2 + 5]]); },
      north12: () => { __put(NB.x + NB.doors.south.x, NB.z + NB.d / 2 + 3); state.vehicles = []; return runNorthBuildingVisit({ stops: [1, 2].map(f => ({ floor: f, stand: { x: NB.aisles[0].x, z: 6 }, act: async () => true })) }); },
      north34: () => { __put(NB.x + NB.doors.south.x, NB.z + NB.d / 2 + 3); state.vehicles = []; return runNorthBuildingVisit({ stops: [3, 4].map(f => ({ floor: f, stand: { x: NB.aisles[0].x, z: 6 }, act: async () => true })) }); },
      northBayTrip: () => { __put(NB.x + NB.doors.south.x, NB.z + NB.d / 2 + 3); return runNorthBuildingVisit({ stops: [{ floor: 1, stand: { x: NB.doors.bay.x, z: -23 }, act: async () => true }] }); },
      northBayWalk: () => { __put(NB.x + 9.5, NB.z - 24); return __walk([[NB.x + 9.5, NB.z - 32], [NB.x + 9.5, NB.z - 22]]); },
      garageHall: () => { const G = GARAGE_HALL; __put(G.x, G.z + G.d / 2 + 4); state.vehicles = []; return runGarageHallVisit({ stops: [{ stand: { x: 0, z: 9 }, act: async () => true }] }); },
      northHangar: () => { const G = NORTH_HANGAR; __put(G.x, G.z + G.d / 2 + 5); return __walk([[G.x, G.z + 8], [G.x + 2, G.z], [G.x, G.z + G.d / 2 + 5]]); },
      depot: () => { __put(-7, -128); return __walk([[-7, -137], [-7, -128]]); }
    };
    return Object.keys(__legs);
  });
  for (const l of legs) if (!only || only.split(',').includes(l)) await page.evaluate(l => __leg(l, __legs[l]), l);
  console.log('page errors', errors.length, errors.slice(0, 3)); await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
