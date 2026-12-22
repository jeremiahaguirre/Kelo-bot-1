// fix/fuel-real-2 live: a tracked machine (excavator) fuelled from the depot. MODE=tow: a dump truck tows the 1,000 L
// bowser out to it; MODE=cans: nothing to tow with, jerry cans. Per frame: the bowser's step, Kelo's walking step,
// frames with a vehicle in the home town; litres drawn vs poured.
const { boot } = require('./fix-std-vehicles3-boot.cjs');
const MODE = process.env.MODE || 'tow', SNOWOFF = process.env.SNOW === 'off';
(async () => {
  const g = await boot({ root: process.env.ROOT || '/home/user/fuel2/_site', port: +process.env.PORT || 8981, seed: 42 });
  const P = g.page; P.setDefaultTimeout(0);
  await P.evaluate(SNOWOFF => { window.alert = () => {}; decideNextAction = async () => {}; scheduleReturnHome = () => {}; doWhenFree = () => false; runFreeQueue = () => {}; freeQueue.length = 0; if (SNOWOFF) { getStuckInSnow = async () => {}; checkSnowStuck = () => {}; } renderer.render = function () { scene.updateMatrixWorld(); }; }, SNOWOFF);
  const run = await P.evaluate(async MODE => {
    const R = n => Math.round(n * 100) / 100;
    for (let i = 0; i < 1800 && !keloIsFree(); i++) await new Promise(r => setTimeout(r, 100));
    const REG = n => state.vehicles.find(v => v.name === n) || (state.toolInventory.push(n), registerVehicle(n));
    const ex = REG('An excavator');
    if (MODE === 'tow') REG('A dump truck').fuel = 100;
    else state.vehicles.filter(v => FUEL_TRACKED_TOW_RE.test(v.name)).forEach(v => { v.fuel = 5; });
    for (let i = 0; i < 100 && !state.vehicles.every(v => vehicleMeshes[v.id]); i++) await new Promise(r => setTimeout(r, 100));
    state.knowHow = Object.assign(state.knowHow || {}, { truck: { at: 1 }, excavator: { at: 1 } });
    ex.fuel = 30;
    const tow = fuelTowVehicle();
    const need0 = fuelNeedL(ex), tank0 = fuelDepotLevel('diesel'), t0 = performance.now();
    let L = null, B = null, maxK = 0, maxB = 0, maxBAt = null, inTown = 0, frames = 0, hitchJump = null;
    const fh = { fn: () => { frames++;
      const k = keloGroup.position, b = fuelDepotBowser && fuelDepotBowser.position;
      for (const v of state.vehicles) if (v.id === state.riding && inTownNoVehicles(v.x, v.z)) inTown++;
      if (L && !state.riding) maxK = Math.max(maxK, Math.hypot(k.x - L.x, k.z - L.z));
      if (B && b) { const d = Math.hypot(b.x - B.x, b.z - B.z); if (d > maxB) { maxB = d; maxBAt = [R((performance.now() - t0) / 1000), R(b.x), R(b.z), fuelBowserTow ? 'towed' : 'parked']; } if (fuelBowserTow && !B.tow && hitchJump === null) hitchJump = R(d); }
      L = { x: k.x, z: k.z }; B = b ? { x: b.x, z: b.z, tow: !!fuelBowserTow } : null; } };
    keloFrameHooks.push(fh);
    const trk = []; const iv = setInterval(() => trk.push([R((performance.now() - t0) / 1000), R(state.botPos.x), R(state.botPos.z), state.riding ? 'R' : '', state.moodTitle && state.moodTitle.slice(0, 40)]), 4000);
    let ok; try { ok = await fuelDepotRefuel(ex); } catch (e) { ok = 'ERR ' + e.message; }
    keloFrameHooks.splice(keloFrameHooks.indexOf(fh), 1); clearInterval(iv);
    const b = fuelDepotBowser.position, park = FUEL_DEPOT.bowserPark;
    return { MODE, tow: tow && tow.name, ok, s: R((performance.now() - t0) / 1000), frames, ex: [R(ex.x), R(ex.z)], needL: R(need0), pct: R(fuelLeft(ex)), drawn: R(tank0 - fuelDepotLevel('diesel')), bowserL: fuelDepotState().bowserL,
      bowserAt: [R(b.x), R(b.z)], bowserFromPark: R(Math.hypot(b.x - park.x, b.z - park.z)), bowserMaxStep: R(maxB), bowserMaxAt: maxBAt, hitchJump, keloMaxStepWalk: R(maxK), inTownFrames: inTown, say: state.speechBubble, wb: state.walkBlocked, kelo: [R(state.botPos.x), R(state.botPos.z)], trucks: state.vehicles.map(v => [v.name, R(fuelLeft(v)), !!v.broken, fuelIsTracked(v)]), trk };
  }, MODE);
  console.log('RUN', JSON.stringify(run));
  console.log('page errors', g.errors.length, g.errors.slice(0, 2)); await g.close();
})().catch(e => { console.log('FATAL', e.message); process.exit(1); });
