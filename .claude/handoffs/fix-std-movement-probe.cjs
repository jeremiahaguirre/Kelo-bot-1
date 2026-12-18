'use strict';

// Run from the checkout under test. This exercises its main script bundle, including
// the interior wait wrapper. The starting coordinates are from the #161 handoff.
// The parked truck at the endpoint and each interruption are experimental inputs.
// No rendering, real path search, clock delays or claim about the original trigger.
const { loadBundle } = require(process.cwd() + '/tests/bundle-sandbox.js');

async function replay(mode) {
  const { ctx, run } = loadBundle();
  ctx.scenario = mode;
  return JSON.parse(await run(`(async () => {
    const truck = { id: 'test-truck', name: 'Dump truck', kind: 'truck',
      x: -8.5, z: -45.1, rotY: 0, load: 4, fuel: 100 };
    const fill = { id: 'fill', x: 30, z: 10.6, r: 2, volume: 0, done: false };
    state.vehicles = [truck];
    state.landFills = [fill];
    state.riding = null;
    state.botPos = scenario === 'door' ? { ...boardingSpot(truck) } : { x: 53.536, z: 2.987 };
    state.targetPos = { ...state.botPos };

    // Isolate the actual dumpIntoLake -> driveVehicle -> waitForArrival chain.
    const noop = () => {};
    globalThis.manOpenPoseNear = null;
    renderVehicles3D = savePersistentBrainState = refreshTerrainAround = refreshTerrainColors = noop;
    scheduleReturnHome = wearVehicle = burnFuel = noop;
    skillCandidates = plantLoopWaypoints = () => [];
    keloTween = async (ms, frame) => frame(1);
    totalVolumeNeeded = () => 100;

    let now = 100000, ticks = 0, riding = null, position = state.botPos;
    const mounts = [], steps = [];
    Date.now = () => now;
    Object.defineProperty(state, 'riding', {
      get() { return riding; },
      set(id) {
        riding = id;
        if (id) mounts.push(Math.hypot(position.x - truck.x, position.z - truck.z));
      }
    });
    Object.defineProperty(state, 'botPos', {
      get() { return position; },
      set(p) {
        steps.push(Math.hypot(p.x - position.x, p.z - position.z));
        position = p;
      }
    });
    setTimeout = (check, ms) => {
      if (++ticks > 15) throw Error('Unexpected timer loop');
      now += ms;
      // If a bad mount succeeds, fail the drive too, to check for false fill credit.
      if (riding || scenario === 'blocked') walkGiveUp('no-path');
      else if (scenario === 'timeout') now += 61000;
      else if (scenario === 'redirect') state.targetPos = NEW_PLACES_TO_NOTICE.find(p => p.key === 'workshop').spot();
      check();
    };

    // Positive control ends at boarding, before the climb animation needs frames.
    const boarded = Error('Door control reached');
    renderAllUI = () => { if (scenario === 'door' && riding) throw boarded; };
    let result;
    try { result = await dumpIntoLake(truck, 4); }
    catch (e) { if (e !== boarded) throw e; result = 'boarded'; }
    return JSON.stringify({ scenario, result, mounts, steps, load: truck.load, volume: fill.volume });
  })()`));
}

// Simulate a long stationary interval while haulDirt owns a trip. Let the game's
// watchdog decide if the dig flag is stale, then try the real discovery routine.
// Stop before movement. This measures who owns the target, not how he got there.
async function checkDiscovery() {
  const { run } = loadBundle();
  return JSON.parse(await run(`(async () => {
    const site = { x: -20, z: -42, dirt: 5.5 };
    const goal = { x: -8.5, z: -45.1 };
    state.vehicles = [
      { id: 't', name: 'Dump truck', kind: 'truck', ...goal, load: 0 },
      { id: 'ex', name: 'Excavator', kind: 'excavator', x: -14, z: -40 }
    ];
    state.botPos = { ...goal };
    state.targetPos = { ...goal };
    state.isPracticing = true;
    state.isWalking = false;
    state.placesNoticed = {};
    state.unopenedNotesQueue = [];
    readyToOperate = () => true;
    renderAllUI = renderVehicles3D = updateDirtPile3D = () => {};
    globalThis.manOpenPoseNear = null;
    let timer, sample, ticks = 0;
    setTimeout = fn => { timer = fn; return 1; };
    clearTimeout = () => {};
    runAutonomousLifeTick = () => { ticks++; };
    const stop = Error('Target sampled');
    driveVehicle = async v => {
      if (v.kind !== 'truck') return true;
      _busyStuckSince = Date.now() - 60000;
      scheduleNextOrganicImpulse();
      await timer();
      const free = keloIsFree();
      const discovery = noticeNewPlaces();
      // Its first target is assigned synchronously, before the walk promise.
      sample = { ticks, free, practicing: state.isPracticing, target: { ...state.targetPos } };
      if (!state.isBusy) await discovery;
      throw stop;
    };
    try { await haulDirt(site); }
    catch (e) { if (e !== stop) throw e; }
    return JSON.stringify(sample);
  })()`));
}

(async () => {
  const d = await checkDiscovery();
  const held = d.practicing && !d.free && !d.ticks && d.target.x === -8.5 && d.target.z === -45.1;
  console.log(held ? 'PASS' : 'FAIL', 'discovery', JSON.stringify(d));
  if (!held) process.exitCode = 1;
  for (const mode of ['blocked', 'timeout', 'redirect', 'door']) {
    const r = await replay(mode);
    const ok = mode === 'door'
      ? r.result === 'boarded' && r.mounts.length === 1 && r.mounts[0] < 3.2
      : r.result === false && !r.mounts.length && r.steps.every(d => d < 1) && r.load === 4 && r.volume === 0;
    console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(r));
    if (!ok) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
