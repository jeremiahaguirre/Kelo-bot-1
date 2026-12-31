'use strict';

// A dirt haul (js/vehicles.js haulDirt) holds Kelo from the first drive to the pit dump. In the live trial
// (2026-12-15, 665 s) the busy watchdog (js/agent.js scheduleNextOrganicImpulse) found the dig's
// isPracticing flag set with him not walking for over 45 s, cleared it as stale, and the next free-time
// tick sent him to the NetNode cafe while he rode the loaded truck: the pit drive lost its target and the
// haul returned 0.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    state.vehicles.push({ id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: 0, rotY: 0, load: 0 });
    state.vehicles.push({ id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 0, z: 0, rotY: 0 });
    readyToOperate = () => true;
    renderAllUI = () => {}; renderVehicles3D = () => {}; updateDirtPile3D = () => {};
    manOpenPoseNear = null; globalThis.DISPOSAL_PIT = { x: 20, z: -9, r: 2.3 };
    tipDugAggregateAtPlant = undefined; startLandFill = undefined; dumpIntoLake = undefined;
    var ticks = [], lifeTicks = 0, timers = [];
    runAutonomousLifeTick = () => { lifeTicks++; };
    setTimeout = (f, ms) => { timers.push(f); return timers.length; };
    clearTimeout = () => {};
    // (every drive: the watchdog tick runs once with the dig's lock held for well over 45 s)
    driveVehicle = async (v, target, label) => {
      v.x = target.x; v.z = target.z;
      state.isWalking = false;
      _busyStuckSince = Date.now() - 60000;
      timers.length = 0;
      scheduleNextOrganicImpulse();
      await timers[0]();
      ticks.push({ label, practicing: state.isPracticing, free: keloIsFree() });
      return true;
    };
    tipDirtIntoPit = async () => { ticks.push({ label: 'tip', practicing: state.isPracticing }); };
  `);
  return ctx;
}

describe('haul hold: the busy watchdog never frees him in the middle of a dirt haul', () => {
  it('the dig lock survives every watchdog tick from the first drive to the pit dump, and no free-time tick runs', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      state.isPracticing = true;   // (the dig, js/mining.js, holds this across the haul)
      const site = { x: 30, z: 30, dirt: 6 };
      const hauled = await haulDirt(site);
      return { hauled, ticks: ticks.slice(), lifeTicks, practicing: state.isPracticing };
    })()`);
    assert.ok(r.hauled > 0, JSON.stringify(r));
    assert.ok(r.ticks.length >= 3, JSON.stringify(r.ticks));
    for (const t of r.ticks) assert.equal(t.practicing, true, `lock cleared at "${t.label}": ${JSON.stringify(r.ticks)}`);
    for (const t of r.ticks.filter(t => 'free' in t)) assert.equal(t.free, false, `free at "${t.label}"`);
    assert.equal(r.lifeTicks, 0, 'no free-time pick (a NetNode visit) during the haul');
    assert.equal(r.practicing, true, 'the dig still owns its own flag after the haul');
  });
  it('a NetNode visit asked for in the middle of a haul does not take his target, even with every flag let go', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      var seen = [];
      driveVehicle = async (v, target, label) => {
        v.x = target.x; v.z = target.z;
        // (another job ending lets go of the shared flags, then a free-time pick asks for the cafe)
        state.isPracticing = false; state.isBusy = false; state.isBuilding = false;
        state.targetPos = { x: target.x, z: target.z };
        await directKeloToActivity('cyber', '', 'Test');
        seen.push({ label, title: state.moodTitle, tx: state.targetPos.x, tz: state.targetPos.z, wantX: target.x, wantZ: target.z });
        return true;
      };
      const hauled = await haulDirt({ x: 30, z: 30, dirt: 6 });
      return { hauled, seen };
    })()`);
    assert.ok(r.hauled > 0);
    for (const s of r.seen) {
      assert.notEqual(s.title, 'NetNode Internet Cafe', JSON.stringify(s));
      assert.equal(s.tx, s.wantX); assert.equal(s.tz, s.wantZ);
    }
  });
  it('a landfill drive that stops short does not count as hauled: the dirt is still in the truck', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      activeLandFill = () => true;
      dumpIntoLake = async () => false;
      const hauled = await haulDirt({ x: 30, z: 30, dirt: 6 });
      return { hauled, load: findVehicle('truck').load };
    })()`);
    assert.equal(r.hauled, 0);
    assert.ok(r.load > 0);
  });
  it('the hold ends with the haul, also when a drive fails, so a stale lock is still cleared afterwards', async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      driveVehicle = async () => false;
      const hauled = await haulDirt({ x: 30, z: 30, dirt: 6 });
      state.isPracticing = true; state.isWalking = false;
      _busyStuckSince = Date.now() - 60000;
      timers.length = 0; scheduleNextOrganicImpulse(); await timers[0]();
      return { hauled, practicing: state.isPracticing, running: haulDirtRunning };
    })()`);
    assert.equal(r.hauled, 0);
    assert.equal(r.running, false);
    assert.equal(r.practicing, false, 'a lock nothing holds is still stale');
  });
});

describe('the busy watchdog and a drive', () => {
  it('leaves the flags alone from the walk up to the vehicle on; stale ones it still clears', async () => {
    const r = await runInCtx(setup(), `(async () => {
      const tick = async () => { state.isPracticing = true; state.isWalking = false; state.riding = null; _busyStuckSince = Date.now() - 60000; timers.length = 0; scheduleNextOrganicImpulse(); await timers[0](); return state.isPracticing; };
      vehDriveRunning = 'rig'; const during = await tick(); vehDriveRunning = null; return JSON.stringify([during, await tick()]);
    })()`);
    assert.deepEqual(JSON.parse(r), [true, false]);
  });
  it('and while he stands waiting by a shut way: he is still at that job', async () => {
    const r = await runInCtx(setup(), `(async () => {
      const tick = async () => { state.isPracticing = true; state.isWalking = false; state.riding = null; _busyStuckSince = Date.now() - 60000; timers.length = 0; scheduleNextOrganicImpulse(); await timers[0](); return state.isPracticing; };
      globalThis.wayWaiting = () => true; const during = await tick(); globalThis.wayWaiting = () => false; return JSON.stringify([during, await tick()]);
    })()`);
    assert.deepEqual(JSON.parse(r), [true, false]);
  });
});
