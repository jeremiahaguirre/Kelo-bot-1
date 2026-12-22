// One whole job with hand tools or the barrow, from the Storehouse to the last tool put back: does it finish, where it hangs, jumps of him and of what he holds, palms to the thing, page errors.
// NODE_PATH=$(npm root -g) node scripts/item-probes/livejob.cjs _site 8980 farm|fence|pour|plant|dig|fill|haul|store|store1|bar [warp] ["item to leave out", or for fence how much of it stands already: 0.98]   (standing work 15 times shorter, rendering off, free will paused; store: a shovel and a float out of the Storehouse in one visit and back, store1: a hammer and then a crowbar, bar: long boards)
const { boot } = require('./boot.cjs');
const [, , ROOT, PORT, JOB, WARP = '3', WITHOUT = ''] = process.argv;
(async () => {
  const g = await boot({ root: ROOT, port: +PORT, w: 160, h: 100 });
  g.page.on('console', m => { if (m.text().startsWith('LJ ')) console.log(m.text().slice(3, 400)); });
  const r = await g.page.evaluate(async ({ JOB, WARP, WITHOUT }) => {
    const cw = console.warn, log = { push: s => console.log('LJ ' + s) };
    console.warn = (...a) => { log.push('warn ' + a.map(x => x && x.stack || String(x)).join(' ').slice(0, 240)); cw(...a); };
    window.decideNextAction = async () => {}; window.keloExploreToDiscover = () => false; window.renderWorld = () => {}; for (const k of ['runFamiliarRoutineTick', 'startProject', 'browseInternet', 'synthesizeUnboundedExperience', 'practiseSkill', 'takeTrip', 'researchSnowTravel']) if (window[k]) window[k] = async () => false;
    window.readyToOperate = () => true; window.groundworkReady = () => true; window.showToast = () => {};
    const jm = jobMinutesMs; window.jobMinutesMs = m => jm(m) / 15; const jms = jobMs; window.jobMs = (...a) => jms(...a) / 15;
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
      plant: ['A sturdy shovel', 'A watering can', 'A packet of tree seeds'], dig: ['A sturdy shovel'], fill: ['A sturdy shovel'], store: ['A sturdy shovel', 'A bull float'], store1: ['A hammer', 'A crowbar'], bar: ['Cedar boards'], haul: ['A wheelbarrow', 'A hammer', ...megaPlan.materials.map(m => m.ask)] }[JOB]);
    state.isBusy = true;
    for (let k = 0; k < 20; k++) { state.botPos = { x: 19, z: -4 }; state.targetPos = { ...state.botPos }; await sleep(4000); if (!indoorTrip.active && Math.hypot(state.botPos.x - 19, state.botPos.z + 4) < 0.1 && !carriedObject) break; }
    state.isBusy = false; state.currentLocKey = 'custom'; __warp(+WARP);
    let spot = null;
    for (let x = 0; x < 60 && !spot; x += 4) for (let z = -60; z < -26 && !spot; z += 4) if (!inTown(x, z) && !offLimits(x, z, 3) && !worldObstacles.some(o => obstacleProbe(o, x, z).d < 2.5)) spot = { x, z };
    const what = {};
    const run = {
      farm: async () => { const key = Object.keys(FARM_BUILDINGS).filter(k => FARM_BUILDINGS[k].concrete).sort((a, b) => FARM_BUILDINGS[a].concrete - FARM_BUILDINGS[b].concrete)[0]; what.key = key; farmBuildingState(key).stage = 'foundation'; state.isPracticing = true; farmBusy = true; try { return await farmPourFoundation(key); } finally { farmBusy = false; }   /* (as its caller holds it, js/farm.js: else the busy watchdog frees him in mid-job) */ },
      // (the last tenth of the farm's fence: where he got to is kept, so the job goes on from there to its end)
      fence: async () => { const F = farmState(); if (!F.site) F.site = { ...FARM_SITE_CANDIDATES[0] }; F.surveyed = true; Object.assign(F.land, { cleared: 1, graded: 1, drained: 1, fenced: WITHOUT ? +WITHOUT : 0.9 }); for (const k of ['posts', 'wire', 'gates']) farmAdd(k, 20); state.isPracticing = true; farmBuildLand3D(); farmBuildFence(); farmBusy = true; let ok; try { ok = await farmLandStep('fence'); } finally { farmBusy = false; } what.fenced = F.land.fenced; return ok; },
      pour: () => { const a = now(); what.path = pickConcretePathSpot('path'); what.pickMs = Math.round((now() - a) / WARP); what.pad = pickConcretePathSpot('pad'); return pourConcrete('path'); }, plant: () => plantSeeds(spot.x, spot.z),
      store: async () => { state.isPracticing = true; return [await holdJobTool(/shovel/i, 'normal', { also: /bull float/i }), jobRiders(carriedObject).map(r => r.userData.itemName)]; },
      bar: async () => { state.isPracticing = true; return holdJobTool(/cedar boards/i, 'normal'); },
      store1: async () => { state.isPracticing = true; const a = await holdJobTool(/^a hammer$/i, 'normal'); await jobToolDown(); return [a, await holdJobTool(/crowbar/i, 'normal')]; }, dig: () => digAt(spot.x, spot.z),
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
    const q = new THREE.Vector3(), tri = new THREE.Triangle(), H = {}, jumps = [], cache = new WeakMap();
    const tris = o => { if (cache.has(o)) return cache.get(o); o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), T = []; o.traverse(m => { if (!m.isMesh || !m.visible || !m.geometry.attributes.position) return; const P = m.geometry.attributes.position, ix = m.geometry.index, M = inv.clone().multiply(m.matrixWorld), n = ix ? ix.count : P.count; for (let i = 0; i + 2 < n; i += 3) T.push([0, 1, 2].map(e => new THREE.Vector3().fromBufferAttribute(P, ix ? ix.getX(i + e) : i + e).applyMatrix4(M))); }); const k = Math.ceil(T.length / 6000), t = T.filter((_, i) => i % k === 0); cache.set(o, t); return t; };
    const near = (o, p) => { const L = o.worldToLocal(p.clone()), s = o.getWorldScale(new THREE.Vector3()).x; let b = 1e9; for (const t of tris(o)) { tri.set(...t); tri.closestPointToPoint(L, q); b = Math.min(b, q.distanceToSquared(L)); } return Math.sqrt(b) * s / 1.6 * 100; };
    // Jumps against the game's own clock (the dt beginKeloPose hands out), sampled at the end of the game's own frame: a
    // frame of the probe is not a frame of the game (long and short ones swap places on a slow computer).
    let gameDt = 0, wallWas = now(); const begin = beginKeloPose, guard = keloJumpGuard, trk = new Map(), top = { him: 0, tool: 0 }, ctr = new THREE.Vector3();
    window.beginKeloPose = t => (gameDt = begin(t));
    const ownWas = []; let him = null, yawWas = 0, spWas = 0, tripWas = false, gameFrames = 0, gameSecs = 0;
    window.keloJumpGuard = () => {
      guard(); gameFrames++; gameSecs += gameDt;
      const tw = now(), wall = (tw - wallWas) / 1000; wallWas = tw;
      // (indoors he walks by the plain clock, outdoors in the steps this frame owed him, js/scene.js keloSimAdvance)
      const p = keloGroup.position, dt = Math.max(indoorTrip.active ? wall : gameDt, (keloSim.steps + 1) * KELO_SIM_H), sp = Math.max(1.5, keloMotion.speed || 0, spWas), trip = Boolean(indoorTrip.active), turn = Math.abs(Math.atan2(Math.sin(keloGroup.rotation.y - yawWas), Math.cos(keloGroup.rotation.y - yawWas)));
      const say = (what, d, rest) => jumps.push(((now() - t0) / 1000).toFixed(1) + ' s ' + what + ' ' + (d / 1.6 * 100).toFixed(0) + ' cm in ' + (dt * 1000).toFixed(0) + ' ms of game time, speed ' + sp.toFixed(1) + rest + (trip ? ' indoors' : '') + ' [' + state.moodTitle + ']');
      let own = 0;
      if (him && trip === tripWas) {
        own = Math.hypot(p.x - him.x, p.z - him.z); const dy = Math.abs(p.y - him.y);
        top.him = Math.max(top.him, own - sp * dt);
        if (own > 0.08 + (sp * 1.15 + 1) * dt || dy > 0.16 + 3 * dt) say('he moved', Math.max(own, dy), (dy > 0.16 + 3 * dt ? ' UP/DOWN ' + ((p.y - him.y) / 1.6 * 100).toFixed(0) + ' cm' : '') + ' (before: ' + ownWas.map(q => q.toFixed(1)).join(', ') + ' u/s) at ' + him.x.toFixed(1) + ',' + him.z.toFixed(1) + ' > ' + p.x.toFixed(1) + ',' + p.z.toFixed(1));
        ownWas.push(own / dt); ownWas.splice(0, ownWas.length - 3);
      }
      const seen = new Set([carriedObject, pushHeld && (pushHeld.group || pushHeld.obj), keloHand.up && keloHand.up.obj, keloHand.down && keloHand.down.obj, ...jobLaid.map(l => l.obj), ...heavyThings.map(h => h.group)].filter(o => o && o.parent));
      for (const o of [...trk.keys()]) if (!seen.has(o)) trk.delete(o);
      for (const o of seen) {
        o.updateWorldMatrix(true, false); let w = trk.get(o);
        if (!w) { o.updateMatrixWorld(true); w = { mid: o.worldToLocal(new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3())), at: null }; trk.set(o, w); }
        ctr.copy(w.mid).applyMatrix4(o.matrixWorld);
        if (w.at && trip === tripWas) {
          // (its middle may be swung by his hands at up to 3 m/s on top of his own walk and turn)
          const d = ctr.distanceTo(w.at), r = Math.hypot(ctr.x - p.x, ctr.z - p.z), ex = d - own - r * turn;
          top.tool = Math.max(top.tool, ex - 4.8 * dt);
          if (ex > 0.16 + 4.8 * dt) say((o.userData.itemName || o.name || 'tool') + ' moved', d, (keloHand.up && keloHand.up.obj === o ? ' picking up' : keloHand.down && keloHand.down.obj === o ? ' putting down' : ' ' + state.microPose) + ' turn ' + turn.toFixed(2) + ' (before: ' + (w.was || []).map(q => q.toFixed(1)).join(', ') + ' u/s)');
          (w.was = w.was || []).push(d / dt); w.was.splice(0, w.was.length - 3);
        }
        w.at = (w.at || new THREE.Vector3()).copy(ctr);
      }
      him = (him || new THREE.Vector3()).copy(p); yawWas = keloGroup.rotation.y; spWas = keloMotion.speed || 0; tripWas = trip;
    };
    let was = null, wasT = now(), lastTitle = '', held = '', still = now(), fr = 0, worst = 0;
    while (!done && now() - t0 < 1500000) {
      await next(); fr++;
      const t = now(), dt = (t - wasT) / 1000; wasT = t; worst = Math.max(worst, dt / +WARP);
      if (state.moodTitle !== lastTitle) { lastTitle = state.moodTitle; log.push(sec() + ' s [' + lastTitle + '] at ' + state.botPos.x.toFixed(1) + ',' + state.botPos.z.toFixed(1)); }
      const p = keloGroup.position;
      if (was && Math.hypot(p.x - was.x, p.z - was.z) > 0.01) still = t;
      was = p.clone();
      if (t - still > 90000) { still = t + 1e6; log.push(sec() + ' s STANDS STILL 90 s: ' + lastTitle + ' | target ' + JSON.stringify(state.targetPos) + ' walking ' + state.isWalking + ' trip ' + indoorTrip.active + ' hand ' + Boolean(keloHand.up) + '/' + Boolean(keloHand.down)); }
      const o = carriedObject || (pushHeld && pushHeld.obj) || null, name = carriedObject ? carriedObject.userData.itemName || 'something' : pushHeld ? 'PUSH ' + pushHeld.key : '';
      if (name !== held) { log.push(sec() + ' s ' + (name ? 'has ' + name + (keloHand.up && carriedObject ? (keloHand.up.lies ? ' (where it lay)' : indoorTrip.active ? ' (indoors)' : ' (OUT OF NOWHERE)') : '') : 'empty hands')); held = name; }
      if (carriedObject) {
        const c = carriedObject; c.updateMatrixWorld(true);
        if ((fr % 5 === 0 || indoorTrip.active) && !(keloHand.up && !keloHand.up.attached) && !(keloHand.down && keloHand.down.obj !== c) && c.parent) {
          keloGroup.updateMatrixWorld(true);
          const d = [keloLeftHand, keloRightHand].map(h => near(c, keloGroup.localToWorld(keloPalmLocal(h, new THREE.Vector3())))).sort((a, b) => a - b), k = name + ' ' + state.microPose + (state.isWalking ? ' walking' : ' standing') + (keloHand.up ? ' (taking)' : '') + (keloHand.down ? ' (setting down ' + keloHand.down.t.toFixed(1)[0] + ')' : '') + (indoorTrip.active ? ' indoors' + (indoorTrip.pose ? ' reaching' : '') : ''), Q = H[k] = H[k] || [0, 0, 0, 0];
          Q[0]++; Q[1] = Math.max(Q[1], d[0]); Q[2] = Math.max(Q[2], d[1]); if (d[1] > 20 && Q[3]++ < 3) log.push(sec() + ' s HANDS ' + d.map(x => x.toFixed(0)).join('/') + ' cm off ' + k + ' dt ' + (dt * 1000).toFixed(0) + (typeof pcHeld !== 'undefined' && pcHeld ? ' pouring' : ''));
        }
      } else { if (pushHeld) { const G = pushGrips(pushHeld); keloGroup.updateMatrixWorld(true); const a = keloGroup.localToWorld(keloPalmLocal(keloLeftHand, new THREE.Vector3())).distanceTo(G.l) / 1.6 * 100, b = keloGroup.localToWorld(keloPalmLocal(keloRightHand, new THREE.Vector3())).distanceTo(G.r) / 1.6 * 100, k = name + (pushHeld.tip ? ' tipping' : ''), Q = H[k] = H[k] || [0, 0, 0, 0]; Q[0]++; Q[1] = Math.max(Q[1], Math.min(a, b)); Q[2] = Math.max(Q[2], a, b); if (Math.max(a, b) > 20) { Q[3]++; if (Q[3] < 8) log.push(sec() + ' s HANDS off the grips ' + a.toFixed(0) + '/' + b.toFixed(0) + ' cm, speed ' + keloMotion.speed.toFixed(1) + ' turn ' + keloMotion.yawRate.toFixed(1) + (keloMotion.back ? ' backing' : '') + (pushHeld.ease ? ' easing' : '') + ' dt ' + (dt * 1000).toFixed(0)); } } }
    }
    return [JSON.stringify({ JOB, done, res, jobSecs, secs: +sec(), frames: fr, gameFrames, gameSecs: Math.round(gameSecs), overHimCm: +(top.him / 1.6 * 100).toFixed(1), overToolCm: +(top.tool / 1.6 * 100).toFixed(1), worstFrameMs: Math.round(worst * 1000), spot, what, stillOut: storeCopiesOut().map(c => c.name), laid: jobLaid.map(l => l.name) }), 'JUMPS ' + jumps.length, ...jumps.slice(0, 14), 'HANDS cm (near hand, far hand, looks with one over 20)', ...Object.entries(H).map(([k, Q]) => '  ' + k + ': ' + Q[1].toFixed(0) + ', ' + Q[2].toFixed(0) + ' | ' + Q[3] + ' of ' + Q[0])].join('\n');
  }, { JOB, WARP, WITHOUT });
  console.log(r + '\nerrors', g.errors.length, g.errors[0] || ''); await g.close();
})().catch(e => { console.log(JOB, e.stack); process.exit(1); });
