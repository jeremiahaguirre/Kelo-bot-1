'use strict';

// A vehicle never jumps: it turns with real geometry (a manoeuvre) or not at all. Live haul (2026-12-15):
// - the truck tipping at the lake (js/landfill.js dumpIntoLake) and at the pit (js/disposal.js tipDirtIntoPit)
//   was spun to face away from the water/pit in one frame (truck.rotY set from where it stood), up to 180 degrees;
// - the trip log (js/scene.js pathTripTrack) wrote a 'biggestJump' of 14.2 u on the drive to the pile, while a
//   per-frame check of every frame in the same run never saw Kelo move more than 5.67 u (climbing into the cab):
//   the frames of a manoeuvre (js/motion.js, manState.traj) were never logged, so their distance came out as one jump.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function haulCtx() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/disposal.js', 'js/landfill.js']);
  runInCtx(ctx, `
    var PILE_FLUFF = 2.7;
    state.landFills = [];
    savePersistentBrainState = () => {}; renderAllUI = () => {}; renderVehicles3D = () => {}; updateDirtPile3D = () => {};
    keloTween = async (ms, f) => { f(1); };
    totalVolumeNeeded = f => { f.needed = 100; return 100; };
    refreshTerrainAround = () => {}; refreshTerrainColors = () => {};
    readyToOperate = () => true; manOpenPoseNear = null; tipDugAggregateAtPlant = undefined;
    state.vehicles.push({ id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: -45, rotY: 0.3, load: 0 });
    state.vehicles.push({ id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 0, z: -40, rotY: 0 });
    var drives = [];
    // (the drive ends where it was sent, with the heading it was asked for, or as it was when none was asked)
    driveVehicle = async (v, target, label, opts = {}) => {
      drives.push({ label, rotY: opts.rotY });
      v.x = target.x; v.z = target.z;
      if (Number.isFinite(opts.rotY)) v.rotY = opts.rotY;
      return true;
    };
  `);
  return ctx;
}

describe('haul: the truck is never spun round where it stands', () => {
  it('at the pit: the drive asks for the tailgate-to-pit heading, and tipping keeps the heading it stopped with', async () => {
    const ctx = haulCtx();
    const r = await runInCtx(ctx, `(async () => {
      startLandFill = () => null;
      const t = findVehicle('truck');
      const hauled = await haulDirt({ x: 0, z: -48, dirt: 6 });
      const pitDrive = drives.find(d => /Disposal Pit/.test(d.label));
      // (and from any heading at all: tipDirtIntoPit leaves it alone)
      t.rotY = 2.5; t.load = 1;
      await tipDirtIntoPit(t);
      return { hauled, pitDrive, after: t.rotY, disposed: state.dirtDisposed };
    })()`);
    assert.ok(r.hauled > 0);
    assert.ok(r.pitDrive && Number.isFinite(r.pitDrive.rotY), 'the drive to the rim carries a heading: ' + JSON.stringify(r.pitDrive));
    assert.equal(r.after, 2.5, 'tipping turned the truck in one frame');
    assert.ok(r.disposed > 0);
  });
  it('at the lake: the drive asks for the tailgate-to-water heading, and tipping keeps the heading it stopped with', async () => {
    const ctx = haulCtx();
    const r = await runInCtx(ctx, `(async () => {
      state.landFills = [{ id: 'f', x: 24, z: 10.6, r: 2, volume: 0, done: false }];
      const t = findVehicle('truck');
      t.load = 4;
      const ok = await dumpIntoLake(t, 4);
      const lakeDrive = drives.find(d => /lake/.test(d.label));
      const stopped = t.rotY;
      t.rotY = -1.0; t.load = 4;
      drives.length = 0;
      driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z; return true; };   // (stopped not lined up)
      await dumpIntoLake(t, 4);
      return { ok, lakeDrive, stopped, want: landFillTipRotY(state.landFills[0], landFillTipSpot(state.landFills[0])), after: t.rotY };
    })()`);
    assert.equal(r.ok, true);
    assert.ok(r.lakeDrive && Number.isFinite(r.lakeDrive.rotY), 'the drive to the shore carries a heading: ' + JSON.stringify(r.lakeDrive));
    assert.equal(r.lakeDrive.rotY, r.want);
    assert.equal(r.after, -1.0, 'tipping turned the truck in one frame');
  });
});

describe('lake fill: the truck tips from a spot where all of it stands on drivable ground', () => {
  // (the fill in front of the new beach, z 25.3: one saved in the old water is moved there, js/landfill.js activeLandFill)
  it('drives to the open pose found round the fill (js/manoeuvre.js manOpenPoseNear), nose away from the water', async () => {
    const ctx = haulCtx();
    const r = await runInCtx(ctx, `(async () => {
      state.landFills = [{ id: 'f', x: 24, z: 25.3, r: 2, volume: 0, done: false }];
      var asked = null;
      manOpenPoseNear = (v, p, rMin, rMax, headingOf) => { asked = { p: { x: p.x, z: p.z }, rMin, rMax, h: headingOf(22, 2) }; return { x: 22, z: 2, h: headingOf(22, 2) }; };
      var went = null;
      driveVehicle = async (v, target, label, opts = {}) => { went = { x: target.x, z: target.z, rotY: opts.rotY }; v.x = target.x; v.z = target.z; v.rotY = opts.rotY; return true; };
      const t = findVehicle('truck'); t.load = 4;
      await dumpIntoLake(t, 4);
      return { asked, went };
    })()`);
    assert.equal(JSON.stringify(r.asked.p), JSON.stringify({ x: 24, z: 25.3 }));
    assert.ok(r.asked.rMin >= 2 + 3.5, 'clear of the fill by half the truck: ' + r.asked.rMin);
    assert.equal(r.went.x, 22); assert.equal(r.went.z, 2);
    // (nose away from the fill: the heading points from the fill to the spot)
    assert.ok(Math.abs(r.asked.h - Math.atan2(22 - 24, 2 - 25.3)) < 1e-9);
    assert.ok(Math.abs(r.went.rotY - (r.asked.h - Math.PI / 2)) < 1e-9);
  });
});

describe('trip log: a manoeuvre is logged frame by frame, not as one jump', () => {
  it('a 14 u manoeuvre in 0.5 u poses leaves biggestJump 0 and the distance travelled', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/motion.js', 'js/scene.js']);
    const r = runInCtx(ctx, `(() => {
      window.keloPathDetours = [];
      state.riding = 't'; state.ridingMode = 'land';
      state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 40 };
      // (the trip starts on the path, then a manoeuvre drives 14 u in poses, then the path takes over again)
      pathTripTrack(0, 0, state.targetPos);
      let i = 0;
      globalThis.manState = { traj: [1] };
      globalThis.manPose = () => { i++; return i <= 28 ? { x: 0, z: i * 0.5, h: 0, v: 1 } : null; };
      for (let k = 0; k < 28; k++) keloLocomote(30, 0.1, k * 0.1);
      manState.traj = null;
      pathTripTrack(state.botPos.x, state.botPos.z, state.targetPos);
      const T = pathTrip;
      return { jump: T.jump, travelled: T.travelled, z: state.botPos.z };
    })()`);
    assert.equal(r.z, 14);
    assert.equal(r.jump, 0, 'the manoeuvre came out as a jump');
    assert.ok(Math.abs(r.travelled - 14) < 1e-6, String(r.travelled));
  });
});
