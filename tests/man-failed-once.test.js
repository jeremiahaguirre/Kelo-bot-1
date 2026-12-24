'use strict';

// A manoeuvre plan that found nothing is not searched again from the same spot for the same goal
// (js/manoeuvre.js manFailedHere): manTurnNow asked every 2.5 s, and each time the same search held the pickup still
// for its 2 s and timed out (soak SEED 42: vehicle-stuck at (20.2,-27), 147 manoeuvre timeouts, 72 game s).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

function load() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var __t = 0, __step = 0; performance = { now: () => (__t += __step) };
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
    var worldObstacles = [];
    function obstacleProbe() { return { d: 99 }; } function pathOffGrid() { return false; }
    function getAnalyticalGroundHeight() { return 0; } function tripOnRoad() { return false; }
    function obstacleHoldsTarget() { return false; } function walkGiveUp() {}
    function pathBlockedGrid() { return new Uint8Array(PATH_COLS * PATH_ROWS); }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/driving.js'), 'utf8'));
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/manoeuvre.js'), 'utf8'));
  runInCtx(ctx, `
    var TRUCK = { id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: -50, rotY: 0 };
    state.vehicles = [TRUCK]; state.riding = 't'; state.ridingMode = 'land';
    vehicleMeshes.t = { parent: {}, position: { x: 0, y: 0, z: -50 }, rotation: { y: 0 } };
    drvDims.t = { v: TRUCK, kind: 'truck', len: 12.8, wid: 4, half: 2, tracked: false, turnR: 8, cx: 0 };
    function park(id, x, z) {
      const v = { id, name: 'A dump truck', kind: 'truck', x, z };
      state.vehicles.push(v); vehicleMeshes[id] = { parent: {}, position: { x, y: 0, z }, rotation: { y: 0 } };
      drvDims[id] = { v, kind: 'truck', len: 12.8, wid: 4, half: 2, tracked: false, turnR: 8, cx: 0 };
    }
  `);
  return ctx;
}

describe('manoeuvre: a failed plan is not repeated from the same spot', () => {
  // (BUG-527: remembered with its last pose for its goal, up to 1.5 u beside it, the mixer drove the same 16 poses into the same railing five times)
  it('a plan keeps where it began and what it was for, so one it was held on is known again', () => {
    const r = JSON.parse(runInCtx(load(), `(() => {
      const s = { x: 0, z: -50, h: 0 }, out = [];
      for (const goal of [{ x: 6, z: -70, h: 2.6 }, { x: 30, z: -80, h: 2.2 }]) {
        manState.traj = null; manState.failed = []; manStart(s, goal, drvDims.t, { tol: 1.5, tolH: 0.45 }, goal);
        for (let i = 0; i < 5000 && manState.traj && manState.traj.pending; i++) manPose(1 / 60);
        const T = manState.traj; if (!T || T.pending) { out.push(null); continue; }
        manRememberFailed(T.from || T[0], T.goal || T[T.length - 1]); manState.traj = null;
        out.push({ n: T.length, again: manStart(s, goal, drvDims.t, { tol: 1.5, tolH: 0.45 }, goal), from: T.from, goal: T.goal && [T.goal.x, T.goal.z] });
      }
      return JSON.stringify(out);
    })()`));
    r.forEach((q, i) => { assert.ok(q && q.n > 3, `plan ${i} found`); assert.equal(q.again, false, `plan ${i}`); });
    assert.deepEqual(r.map(q => q.goal), [[6, -70], [30, -80]]);
  });
  it('timed out once, the same start and goal are skipped; moved on, it is planned again', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 1000;   // (every clock read 1 s later: the search runs out of time)
      const s = { x: 0, z: -50, h: 0 }, goal = { x: 30, z: -120, h: null };
      manStart(s, goal, drvDims.t, { tol: 0.3, tolH: 0.02 }, goal);
      for (let i = 0; i < 5000 && manState.traj && manState.traj.pending; i++) manPose(1 / 60);
      const first = !!manState.traj;
      const plans1 = manStats.plans;
      manState.traj = null;
      const again = manStart({ x: 0.4, z: -50.3, h: 0.1 }, goal, drvDims.t, { tol: 0.3, tolH: 0.02 }, goal);
      const plans2 = manStats.plans, skip = drvLog.some(e => e.what === 'manoeuvre-skip');
      manState.traj = null;
      manStart({ x: 0, z: -44, h: 0 }, goal, drvDims.t, { tol: 0.3, tolH: 0.02 }, goal);
      return JSON.stringify({ first, again, plans1, plans2, plans3: manStats.plans, skip, timeouts: drvLog.filter(e => e.what === 'manoeuvre-timeout').length });
    })()`));
    assert.equal(r.first, false);
    assert.equal(r.timeouts >= 1, true, JSON.stringify(r));
    assert.equal(r.again, false);
    assert.equal(r.plans2, r.plans1, 'not searched again from the same spot');
    assert.ok(r.skip);
    assert.equal(r.plans3, r.plans1 + 1, 'searched again 6 u on');
  });
  it('a plan still being searched over frames that fails is remembered as well', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 6;
      const s = { x: 0, z: -50, h: 0 }, goal = { x: 30, z: -120, h: null };
      const ok = manStart(s, goal, drvDims.t, { tol: 0.3, tolH: 0.02, maxExp: 3000 }, goal);
      const pending = !!(manState.traj && manState.traj.pending);
      for (let i = 0; i < 5000 && manState.traj && manState.traj.pending; i++) manPose(1 / 60);
      const plans = manStats.plans;
      const again = manStart(s, goal, drvDims.t, { tol: 0.3, tolH: 0.02, maxExp: 3000 }, goal);
      return JSON.stringify({ ok, pending, again, plans, after: manStats.plans, failed: manState.failed.length });
    })()`));
    assert.equal(r.pending, true, JSON.stringify(r));
    assert.equal(r.failed, 1, JSON.stringify(r));
    assert.equal(r.again, false);
    assert.equal(r.after, r.plans);
  });
});
