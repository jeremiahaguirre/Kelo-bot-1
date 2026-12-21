'use strict';

// Getting in and out moves him along the climb, never in one go (js/vehicles.js vehClimbStart/vehClimbFrame).
// Soak SEED 42 (2026-12-15/16): the concrete mixer's seat is 4.56 u ahead of its middle; on getting in his place
// went from beside the door to the vehicle's middle at once, and on getting out back again: 5.1-5.6 u in a frame,
// ten times in 30 minutes (kelo-set-jump, driveVehicleRun).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
      renderAllUI = () => {}; renderVehicles3D = () => {}; readyToOperate = () => true; scheduleReturnHome = () => {};
      windWillCrash = () => false; plantLoopWaypoints = () => []; vehicleDestination = (v, t, g) => ({ x: g.x, z: g.z });
      waitForAltitude = async () => {}; parkReleaseOnMount = () => {};
      // (the rig's pose: not under test here)
      keloSitPose = () => 0; keloAction = () => {}; keloVehicleBank = () => 0; keloSteeringWheelOf = () => null; if (!keloGroup) keloGroup = new THREE.Group();
      worldObstacles.length = 0;
      const v = { id: 'mx', name: 'Concrete mixer truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 100 };
      const m = new THREE.Group(); m.userData.seat = { x: 4.56, y: 1.7, z: -0.72 }; vehicleMeshes.mx = m;
      state.vehicles = [v]; state.riding = null; keloClip.cur = null;
      state.botPos = boardingSpot(v); state.targetPos = { ...state.botPos };
      // 60 frames a second of game time; every wait is a frame
      let ms = 0; driveGameMs = () => ms;
      const log = []; let prev = { ...state.botPos }, meshMax = 0, meshPrev = null;
      const frame = () => {
        ms += 1000 / 60;
        try { updateVehicles(ms / 1000); } catch (e) { log.err = log.err || String(e.stack).split(String.fromCharCode(10)).slice(0, 3).join(" < "); }
        const p = state.botPos; log.push({ d: Math.hypot(p.x - prev.x, p.z - prev.z), riding: state.riding });
        if (state.riding && meshPrev) meshMax = Math.max(meshMax, Math.hypot(m.position.x - meshPrev.x, m.position.z - meshPrev.z));
        meshPrev = state.riding ? { x: m.position.x, z: m.position.z } : null;
        prev = { x: p.x, z: p.z };
      };
      setTimeout = f => { Promise.resolve().then(() => { frame(); f(); }); return 0; };
      frame();   // (frames are running)
      // the drive itself: 0.2 u a frame (12 u/s) to the target, from where he is once he is in
      let driveFrom = null;
      waitForDriveArrival = async () => {
        driveFrom = { ...state.botPos };
        const g = state.targetPos;
        for (let i = 0; i < 2000; i++) {
          const d = Math.hypot(g.x - state.botPos.x, g.z - state.botPos.z); if (d < 0.01) break;
          const s = Math.min(0.2, d); state.botPos = { x: state.botPos.x + (g.x - state.botPos.x) / d * s, z: state.botPos.z + (g.z - state.botPos.z) / d * s };
          await new Promise(r => setTimeout(r, 16));
        }
        return true;
      };
`;

describe('climbing in and out: no jump', () => {
  it('the mixer: his place moves at most a climbing pace a frame, in and out, and the drive starts once he is in', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${SETUP}
      const board = { ...state.botPos };
      await driveVehicleRun(v, { x: 30, z: 0 }, 'test');
      const after = { ...state.botPos }, spot = boardingSpot(v);
      const climb = log.filter(e => true).map(e => e.d);
      return JSON.stringify({ err: log.err || null, board, driveFrom, after, spot, maxStep: Math.max(...climb), meshMax, frames: log.length, riding: state.riding });
    })()`));
    assert.equal(r.err, null, r.err);
    assert.ok(Math.hypot(r.board.x - 0, r.board.z - 0) > 4, 'the door spot is far from the middle: ' + JSON.stringify(r.board));
    assert.ok(r.driveFrom && Math.hypot(r.driveFrom.x, r.driveFrom.z) < 0.01, 'the drive starts from its place, once he is in: ' + JSON.stringify(r.driveFrom));
    // (the drive's own 0.2 u a frame is the most; a climb of 5.3 u over 3 s is under 0.06 u a frame at its fastest)
    assert.ok(r.maxStep <= 0.2 + 1e-9, 'largest move in a frame ' + r.maxStep.toFixed(3) + ' u');
    assert.ok(Math.hypot(r.after.x - r.spot.x, r.after.z - r.spot.z) < 0.01, 'out beside the door at the end: ' + JSON.stringify(r));
    assert.ok(r.meshMax <= 0.2 + 1e-9, 'the mixer itself never jumps: ' + r.meshMax);
    assert.equal(r.riding, null);
  });

  it('the climb follows the drive clip: done when its in phase ends, not before', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {${SETUP}
      // the clip's in phase over 90 frames, then its loop
      let f = 0; const cl = { A: { name: 'drive' }, phase: 'in', t: 0, clip: { d: 1.5 } };
      const fr = frame; const seen = [];
      setTimeout = fn => { Promise.resolve().then(() => {
        if (state.riding && !vehClimb && seen.length === 0) seen.push(f);
        if (state.riding) { if (keloClip.cur !== cl && cl.phase === 'in') keloClip.cur = cl; f++; cl.t = Math.min(1.5, f / 60); if (f >= 90) cl.phase = 'loop'; }
        fr(); fn(); }); return 0; };
      waitForDriveArrival = async () => { seen.push('drive@' + f); return true; };
      await driveVehicleRun(v, { x: 0, z: 0 }, 'test');
      keloClip.cur = null;
      return JSON.stringify({ seen });
    })()`));
    const at = r.seen.find(x => typeof x === 'string');
    assert.ok(at, JSON.stringify(r));
    assert.ok(+at.split('@')[1] >= 88, 'the drive waited for the climb-in: ' + JSON.stringify(r));
  });

  // (soak SEED 42, round 10: at warp 10 a frame took more than a second of page time; vehWaitClimb took that for
  // "no frames" and put him at the end of the climb at once, 5.3 u in a frame (kelo-set-jump, practiseSkill))
  it('a slow frame (1.5 s apart) is still frames: the climb goes on along them, not done at once', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      let now = 1e6; Date.now = () => now;
      let ms = 0; driveGameMs = () => ms;
      const v = { id: 'mx', name: 'Concrete mixer truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 100 };
      state.vehicles = [v]; state.riding = 'mx'; keloClip.cur = null;
      state.botPos = { x: 0, z: -5 };
      vehFrameSeen = now;
      vehClimbStart(v, 'in', state.botPos, { x: 0, z: 0 });
      let polls = 0, maxStep = 0, prev = { ...state.botPos };
      // a poll every 50 ms; a frame (with 1/1.4 s of game time) every 1.5 s of page time
      setTimeout = f => { Promise.resolve().then(() => {
        now += 50; polls++;
        if (polls % 30 === 0) { ms += 700; vehFrameSeen = now; vehClimbFrame(); }
        const p = state.botPos; maxStep = Math.max(maxStep, Math.hypot(p.x - prev.x, p.z - prev.z)); prev = { ...p };
        f(); }); return 0; };
      await vehWaitClimb();
      const p = state.botPos; maxStep = Math.max(maxStep, Math.hypot(p.x - prev.x, p.z - prev.z));
      return JSON.stringify({ polls, maxStep, end: state.botPos });
    })()`));
    assert.ok(r.polls > 30, 'waited past the first slow frame: ' + JSON.stringify(r));
    assert.ok(r.maxStep < 2.5, 'no jump to the end of the climb: ' + JSON.stringify(r));
    assert.ok(Math.hypot(r.end.x, r.end.z) < 0.01, 'in the seat at the end: ' + JSON.stringify(r));
  });
});
