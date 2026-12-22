const { boot } = require('/home/user/Kelo-bot-1/.claude/handoffs/fix-std-vehicles3-boot.cjs');
(async () => {
  const g = await boot({ root: process.env.ROOT || '/home/user/fuel2/_site', port: 8979, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(() => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; });
  const site = await P.evaluate(() => {
    const F = FUEL_DEPOT, R = n => Math.round(n * 100) / 100;
    const box = { x0: F.x - F.bund.hw, x1: F.x + F.bund.hw, z0: F.z - F.bund.hd - 12, z1: F.z + F.bund.hd };   // bund + apron
    const hits = [];
    for (const o of worldObstacles) {
      if (o.fuelDepot) continue;
      const hw = o.hw !== undefined ? o.hw : o.r || 0, hd = o.hd !== undefined ? o.hd : o.r || 0, rr = o.hw !== undefined ? Math.hypot(o.hw, o.hd) : 0;
      const ext = o.rot ? rr : 0;
      const ex = (o.rot ? ext : hw), ez = (o.rot ? ext : hd);
      if (o.x + ex > box.x0 && o.x - ex < box.x1 && o.z + ez > box.z0 && o.z - ez < box.z1) hits.push(JSON.stringify(o).slice(0, 140));
    }
    let road = 0, n = 0, hmin = Infinity, hmax = -Infinity;
    for (let x = box.x0; x <= box.x1; x += 0.8) for (let z = box.z0; z <= box.z1; z += 0.8) { n++; if (roadSurfaceTopAt(x, z) !== null) road++; const h = getIslandGroundHeight(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); }
    return { built: !!fuelDepotGroup, obs: worldObstacles.filter(o => o.fuelDepot).map(o => JSON.stringify(o).slice(0, 120)), hits, roadCells: road, cells: n, flat: R(hmax - hmin), hasIsOnRoad: typeof isOnRoad === 'function' };
  });
  console.log('SITE', JSON.stringify(site));
  const run = await P.evaluate(async () => {
    const R = n => Math.round(n * 100) / 100;
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    const t = state.vehicles.find(v => /dump truck/i.test(v.name)) || (state.toolInventory.push('A dump truck'), registerVehicle('A dump truck'));
    for (let i = 0; i < 100 && !vehicleMeshes[t.id]; i++) await new Promise(r => setTimeout(r, 100));
    state.knowHow = Object.assign(state.knowHow || {}, { truck: { at: 1 } });
    t.fuel = 20;
    const start = [R(t.x), R(t.z)], tank0 = fuelDepotLevel('diesel'), t0 = performance.now();
    let maxK = 0, L = null, inTown = 0; const fh = { fn: () => { const k = keloGroup.position; if (state.riding === t.id && inTownNoVehicles(t.x, t.z)) inTown++; if (L && !state.riding) maxK = Math.max(maxK, Math.hypot(k.x - L.x, k.z - L.z)); L = { x: k.x, z: k.z }; } };
    keloFrameHooks.push(fh);
    const free = keloIsFree(); let ok; try { ok = await fuelDepotRefuel(t); } catch (e) { ok = 'ERR ' + e.message; }
    keloFrameHooks.splice(keloFrameHooks.indexOf(fh), 1);
    const Pp = FUEL_DEPOT.pumps.diesel;
    return { free, ok, s: R((performance.now() - t0) / 1000), start, at: [R(t.x), R(t.z)], offBay: R(Math.hypot(t.x - Pp.x, t.z - (Pp.z - 4.5))), pct: R(fuelLeft(t)), drawn: R(tank0 - fuelDepotLevel('diesel')), kelo: [R(state.botPos.x), R(state.botPos.z)], keloMaxStepWalk: R(maxK), inTownFrames: inTown, say: state.speechBubble, wb: state.walkBlocked };
  });
  console.log('RUN', JSON.stringify(run));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
