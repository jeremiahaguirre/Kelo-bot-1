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

(async () => {
  for (const mode of ['blocked', 'timeout', 'redirect', 'door']) {
    const r = await replay(mode);
    const ok = mode === 'door'
      ? r.result === 'boarded' && r.mounts.length === 1 && r.mounts[0] < 3.2
      : r.result === false && !r.mounts.length && r.steps.every(d => d < 1) && r.load === 4 && r.volume === 0;
    console.log(ok ? 'PASS' : 'FAIL', JSON.stringify(r));
    if (!ok) process.exitCode = 1;
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
