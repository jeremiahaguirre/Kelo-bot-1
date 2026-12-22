// One whole job with hand tools or the barrow, from the Storehouse to the last tool put back: does it finish, where it hangs, jumps of him and of what he holds, palms to the thing, page errors.
// NODE_PATH=$(npm root -g) node scripts/item-probes/livejob.cjs _site 8980 farm|fence|pour|plant|dig|fill|haul [warp] ["item to leave out"]   (standing work 15 times shorter, rendering off, free will paused)
const { boot } = require('./boot.cjs');
const [, , ROOT, PORT, JOB, WARP = '3', WITHOUT = ''] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  g.page.on('console', m => { if (m.text().startsWith('LJ ')) console.log(m.text().slice(3, 400)); });
  const r = await g.page.evaluate(async ({ JOB, WARP, WITHOUT }) => {
    const cw = console.warn, log = { push: s => console.log('LJ ' + s) };
    console.warn = (...a) => { log.push('warn ' + a.map(x => x && x.stack || String(x)).join(' ').slice(0, 240)); cw(...a); };
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {};
    window.readyToOperate = () => true; window.groundworkReady = () => true; window.showToast = () => {};
    const jm = jobMinutesMs; window.jobMinutesMs = m => jm(m) / 15;
    const next = () => new Promise(r => requestAnimationFrame(r)), now = () => performance.now();
    const free = () => keloIsFree() && !state.isBusy && !state.isBuilding && !state.isPracticing && !state.isBrowsing;
    const T0 = now(); __warp(14);
    while (!free() && now() - T0 < 1200000) await next();
    if (!free()) return 'never free: ' + state.moodTitle;
    window.doWhenFree = () => true;
    if (typeof ensureCalendar === 'function') { ensureCalendar(); state.calendar.startHour = 9.5 - (Date.now() - state.calendar.epoch) / WORLD_DAY_MS * 24; applyTimeOfDay(); }
    state.health = state.fullness = state.hydration = 100;
    const give = (...n) => { for (const name of n) if (name !== WITHOUT) state.belongings.push({ name, at: Date.now() }); if (typeof syncStoreCopies === 'function') syncStoreCopies(); Object.keys(pushTools).forEach(pushSync); invalidateStoreCache(); };
    const megaPlan = MEGA_BUILD_PLANS.find(p => p.materials.some(m => m.haul && m.haul.barrow === 6 && m.haul.n === 40));
    const mega = megaPlan && megaPlan.materials.find(m => m.haul && m.haul.n === 40);
    give(...{ farm: ['A sturdy shovel', 'A bull float'], fence: ['A post driver', 'A total station survey kit'], pour: ['A sturdy shovel', 'A bull float', 'A load of ready-mix concrete', 'A concrete mixer truck'],
      plant: ['A sturdy shovel', 'A watering can', 'A packet of tree seeds'], dig: ['A sturdy shovel'], fill: ['A sturdy shovel'], haul: ['A wheelbarrow', 'A hammer', ...megaPlan.materials.map(m => m.ask)] }[JOB]);
    state.isBusy = true;
    for (let k = 0; k < 20; k++) { state.botPos = { x: 19, z: -4 }; state.targetPos = { ...state.botPos }; await sleep(4000); if (!indoorTrip.active && Math.hypot(state.botPos.x - 19, state.botPos.z + 4) < 0.1 && !carriedObject) break; }
    state.isBusy = false; state.currentLocKey = 'custom'; __warp(+WARP);
    let spot = null;
    for (let x = 0; x < 60 && !spot; x += 4) for (let z = -60; z < -26 && !spot; z += 4) if (!inTown(x, z) && !offLimits(x, z, 3) && !worldObstacles.some(o => obstacleProbe(o, x, z).d < 2.5)) spot = { x, z };
    const what = {};
    const run = {
      farm: async () => { const key = Object.keys(FARM_BUILDINGS).filter(k => FARM_BUILDINGS[k].concrete).sort((a, b) => FARM_BUILDINGS[a].concrete - FARM_BUILDINGS[b].concrete)[0]; what.key = key; farmBuildingState(key).stage = 'foundation'; state.isPracticing = true; return farmPourFoundation(key); },
      pour: () => { const a = now(); what.path = pickConcretePathSpot('path'); what.pickMs = Math.round((now() - a) / WARP); what.pad = pickConcretePathSpot('pad'); return pourConcrete('path'); }, plant: () => plantSeeds(spot.x, spot.z), dig: () => digAt(spot.x, spot.z),
      fill: async () => { const site = { id: 'dig-1', x: spot.x, z: spot.z, depth: 1, dirt: 1.6, finds: [], startedAt: 1 }; state.digSites.unshift(site); refreshTerrainAround(site.x, site.z, 2); state.isPracticing = true; return fillDigSite(site); },
      haul: async () => {
        mega.haul = { ...mega.haul, n: 12 };
        const L = megaLongTerm(); L.lt.megaProgress[megaPlan.mega.id] = megaPlan.mega.stage - 1; if (state.megaCureUntil) state.megaCureUntil = {};
        const p = { key: megaPlan.key, status: 'gathering', at: Date.now(), work: { hauled: {} } }; megaAllocate(megaPlan).forEach((a, i) => { if (!a.m.haul) p.work.hauled[i] = 'set'; });   // (the rest is out there already)
        state.projects.push(p); what.key = megaPlan.key; what.items = megaAllocate(megaPlan).map(a => a.item);
        const iv = setInterval(() => { state.health = state.fullness = state.hydration = 100; what.hauled = p.work && JSON.stringify(p.work.hauled); if (p.work && p.work.carried) p.status = 'paused'; }, 200);
        try { return await buildMegaStage(p, megaPlan, 'probe'); } finally { clearInterval(iv); }
      }
    }[JOB];
    let done = false, res, jobSecs = 0; const t0 = now(), sec = () => ((now() - t0) / 1000).toFixed(0);
    (async () => {
      try { res = await run(); jobSecs = +sec(); log.push(sec() + ' s JOB RETURNED ' + JSON.stringify(res)); await keloHandoffSettled(); state.isPracticing = state.isBusy = false; for (let i = 0; i < 6 && (jobLaid.length || storeCopiesOut().length || carriedObject); i++) log.push(sec() + ' s put back: ' + await putAwayItems()); } catch (e) { res = 'ERR ' + e.stack; }
      done = true;
    })();
    // every frame: him and what he holds
    const v = new THREE.Vector3(), q = new THREE.Vector3(), box = new THREE.Box3(), tri = new THREE.Triangle(), H = {}, jumps = [], cache = new WeakMap();
    const tris = o => { if (cache.has(o)) return cache.get(o); o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), T = []; o.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry.attributes.position) return; const P = m.geometry.attributes.position, ix = m.geometry.index, M = inv.clone().multiply(m.matrixWorld), n = ix ? ix.count : P.count; for (let i = 0; i + 2 < n; i += 3) T.push([0, 1, 2].map(e => new THREE.Vector3().fromBufferAttribute(P, ix ? ix.getX(i + e) : i + e).applyMatrix4(M))); }); const k = Math.ceil(T.length / 6000), t = T.filter((_, i) => i % k === 0); cache.set(o, t); return t; };
    const near = (o, p) => { const L = o.worldToLocal(p.clone()), s = o.getWorldScale(new THREE.Vector3()).x; let b = 1e9; for (const t of tris(o)) { tri.set(...t); tri.closestPointToPoint(L, q); b = Math.min(b, q.distanceToSquared(L)); } return Math.sqrt(b) * s / 1.6 * 100; };
    let dtWas = 0, dtNow = 0, was = null, wasT = now(), objWas = null, objOf = null, lastTitle = '', held = '', still = now(), fr = 0, worst = 0;
    while (!done && now() - t0 < 1500000) {
      await next(); fr++;
      const t = now(), dt = (t - wasT) / 1000; wasT = t; dtWas = dtNow; dtNow = dt; worst = Math.max(worst, dt / +WARP);
      if (state.moodTitle !== lastTitle) { lastTitle = state.moodTitle; log.push(sec() + ' s [' + lastTitle + '] at ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1)); }
      const p = keloGroup.position, sp = Math.max(1.5, keloMotion.speed || 0);
      if (was) { const span = dt < dtWas / 2 ? dt + dtWas : dt, d = Math.hypot(p.x - was.x, p.z - was.z), dy = Math.abs(p.y - was.y); if (d > 0.12 + sp * span * 1.6 || dy > 0.5) jumps.push(sec() + ' s he moved ' + (d / 1.6 * 100).toFixed(0) + ' cm, up/down ' + (dy / 1.6 * 100).toFixed(0) + ' in ' + (dt * 1000).toFixed(0) + ' ms (frame before ' + (dtWas * 1000).toFixed(0) + '), speed ' + sp.toFixed(1) + (indoorTrip.active ? ' indoors' : '') + ' [' + lastTitle + ']'); if (d > 0.01) still = t; }
      was = p.clone();
      if (t - still > 90000) { still = t + 1e6; log.push(sec() + ' s STANDS STILL 90 s: ' + lastTitle + ' | target ' + JSON.stringify(state.targetPos) + ' walking ' + state.isWalking + ' trip ' + indoorTrip.active + ' hand ' + Boolean(keloHand.up) + '/' + Boolean(keloHand.down)); }
      const o = carriedObject || (pushHeld && pushHeld.obj) || null, name = carriedObject ? carriedObject.userData.itemName || 'something' : pushHeld ? 'PUSH ' + pushHeld.key : '';
      if (name !== held) { log.push(sec() + ' s ' + (name ? 'has ' + name + (keloHand.up && carriedObject ? (keloHand.up.lies ? ' (where it lay)' : indoorTrip.active ? ' (indoors)' : ' (OUT OF NOWHERE)') : '') : 'empty hands')); held = name; }
      if (carriedObject) {
        const c = carriedObject; c.updateMatrixWorld(true); box.setFromObject(c).getCenter(v);
        if (objOf === c && objWas) { const d = v.distanceTo(objWas) ; if (d > 0.4 + sp * dt * 1.8) jumps.push(sec() + ' s ' + name + ' moved ' + (d / 1.6 * 100).toFixed(0) + ' cm in ' + (dt * 1000).toFixed(0) + ' ms' + (indoorTrip.active ? ' indoors' : '') + (keloHand.up ? ' picking up' : keloHand.down ? ' putting down' : '')); }
        objOf = c; objWas = v.clone();
        if (fr % 5 === 0 && !(keloHand.up && !keloHand.up.attached) && !(keloHand.down && keloHand.down.obj !== c) && c.parent) {
          keloGroup.updateMatrixWorld(true);
          const d = [keloLeftHand, keloRightHand].map(h => near(c, keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())))).sort((a, b) => a - b), k = name + ' ' + state.microPose + (state.isWalking ? ' walking' : ' standing') + (keloHand.up ? ' (taking)' : '') + (indoorTrip.active ? ' indoors' : ''), Q = H[k] = H[k] || [0, 0, 0, 0];
          Q[0]++; Q[1] = Math.max(Q[1], d[0]); Q[2] = Math.max(Q[2], d[1]); if (d[1] > 20) Q[3]++;
        }
      } else { objOf = null; objWas = null; if (pushHeld) { const G = pushGrips(pushHeld); keloGroup.updateMatrixWorld(true); const a = keloGroup.localToWorld(keloPalmLocal(keloLeftHand, new THREE.Vector3())).distanceTo(G.l) / 1.6 * 100, b = keloGroup.localToWorld(keloPalmLocal(keloRightHand, new THREE.Vector3())).distanceTo(G.r) / 1.6 * 100, k = name + (pushHeld.tip ? ' tipping' : ''), Q = H[k] = H[k] || [0, 0, 0, 0]; Q[0]++; Q[1] = Math.max(Q[1], Math.min(a, b)); Q[2] = Math.max(Q[2], a, b); if (Math.max(a, b) > 20) { Q[3]++; if (Q[3] < 8) log.push(sec() + ' s HANDS off the grips ' + a.toFixed(0) + '/' + b.toFixed(0) + ' cm, speed ' + keloMotion.speed.toFixed(1) + ' turn ' + keloMotion.yawRate.toFixed(1) + (keloMotion.back ? ' backing' : '') + (pushHeld.ease ? ' easing' : '') + ' dt ' + (dt * 1000).toFixed(0)); } } }
    }
    return [JSON.stringify({ JOB, done, res, jobSecs, secs: +sec(), frames: fr, worstFrameMs: Math.round(worst * 1000), spot, what, stillOut: storeCopiesOut().map(c => c.name), laid: jobLaid.map(l => l.name) }), 'JUMPS ' + jumps.length, ...jumps.slice(0, 14), 'HANDS cm (near hand, far hand, looks with one over 20)', ...Object.entries(H).map(([k, Q]) => '  ' + k + ': ' + Q[1].toFixed(0) + ', ' + Q[2].toFixed(0) + ' | ' + Q[3] + ' of ' + Q[0])].join('\n');
  }, { JOB, WARP, WITHOUT });
  console.log(r + '\nerrors', g.errors.length, g.errors[0] || ''); await g.close();
})().catch(e => { console.log(JOB, e.stack); process.exit(1); });
