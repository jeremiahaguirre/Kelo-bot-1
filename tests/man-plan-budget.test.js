'use strict';

// The manoeuvre planner never holds a frame for long. Kelo machine's profile (2026-12-15): one 37 s frame on the
// combine, 18.2 s of it in manPlan > manPoseHits > drvInBox: every footprint point of every pose tried every
// machine in the world. Now only machines within reach of the pose are tried, and a plan stops at MAN_MAX_MS.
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

describe('manoeuvre planner: bounded work per plan', () => {
  it('a pose counts the machines it touches, and only those: far ones are not tried', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      park('near', 0, -42); for (let i = 0; i < 30; i++) park('far' + i, -50 + i * 3, -150);
      const me = drvDims.t, hard = new Uint8Array(PATH_COLS * PATH_ROWS), fp = manFootprint(me), others = drvOtherVehicles(me);
      let calls = 0; const orig = drvInBox; drvInBox = (...a) => { calls++; return orig(...a); };
      const hit = manPoseHits(0, -50, 0, me, hard, others, fp), clear = manPoseHits(0, -20, 0, me, hard, others, fp);
      drvInBox = orig;
      return JSON.stringify({ hit, clear, calls, pts: fp.length });
    })()`));
    assert.ok(r.hit >= 1000, 'the parked truck 8 u ahead is touched: ' + r.hit);
    assert.equal(r.clear, 0);
    assert.ok(r.calls <= r.pts * 2, 'drvInBox calls ' + r.calls + ' for ' + r.pts + ' footprint points (31 machines parked)');
  });
  it('a plan that runs past MAN_MAX_MS stops and says so (the driving falls back to its turn legs)', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 1000;   // (every clock read 1 s later)
      const out = manPlan({ x: 0, z: -50, h: 0 }, { x: 30, z: -120, h: Math.PI }, drvDims.t, { tol: 0.3, tolH: 0.02 });
      const note = drvLog.filter(e => /^manoeuvre/.test(e.what)).pop();
      return JSON.stringify({ out, note, cap: MAN_MAX_MS });
    })()`));
    assert.equal(r.out, null);
    assert.equal(r.note.what, 'manoeuvre-timeout');
    assert.ok(r.note.exp < 45000, 'stopped early: ' + r.note.exp);
  });
});

describe('manoeuvre planner: on a slow computer', () => {
  it('a turn that takes 12,500 looks is found however long each takes, up to a limit', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify([[2100, 12500], [2100, 20000], [1900, 40000], [8100, 9000]].map(([ms, n]) => manOverTime(ms, n)).concat(manOverTime(1300, 100, 1200)))`));
    assert.deepEqual(r, [false, true, false, true, true]);
  });
});

describe('manoeuvre planner: a long plan spread over frames', () => {
  it('searched a slice at a time, it finds the same plan as all at once', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 1 / 64;   // (each clock read a 64th of a ms later: it is read every 4 places, so 256 places take 1 ms)
      park('near', 6, -42);
      const s = { x: 0, z: -50, h: 0 }, g = { x: 0, z: -50, h: Math.PI }, me = drvDims.t, o = { tol: 1.0, tolH: 0.3 };
      const whole = manPlan(s, g, me, o);
      const job = manPlanJob(s, g, me, o);
      let r, slices = 0;
      do { r = job.step(12); slices++; } while (!r.done && slices < 10000);
      return JSON.stringify({ whole: whole && whole.length, sliced: r.traj && r.traj.length, same: JSON.stringify(whole) === JSON.stringify(r.traj), slices });
    })()`));
    assert.ok(r.whole > 1, 'a plan: ' + JSON.stringify(r));
    assert.ok(r.slices > 1, 'it took more than one slice: ' + r.slices);
    assert.ok(r.same, JSON.stringify(r));
  });
  it('a slice ends in time however dear a place is (a dump truck held a frame up to 0.7 s)', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 0;
      let took = 0; const base = manPoseHits; manPoseHits = (...a) => { __t += 0.1; return base(...a); };   // (each pose looked at takes 0.1 ms)
      park('near', 6, -42);
      const job = manPlanJob({ x: 0, z: -50, h: 0 }, { x: 0, z: -50, h: Math.PI }, drvDims.t, { tol: 1.0, tolH: 0.3, maxExp: 2000, maxMs: 1e9 });
      let r, slices = 0;
      do { const t = __t; r = job.step(12); took = Math.max(took, __t - t); slices++; } while (!r.done && slices < 10000);
      return JSON.stringify({ took, slices });
    })()`));
    assert.ok(r.slices > 5, JSON.stringify(r));
    assert.ok(r.took < 25, 'the longest slice of 12 ms: ' + JSON.stringify(r));
  });
  it('while it is being planned the machine stands still, then it drives the plan', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      __step = 1 / 64;
      park('near', 6, -42);
      state.botPos = { x: 0, z: -50 }; state.botRotY = 0; state.ridingSpeed = 1;
      manSetPoseGoal({ x: 0, z: -50, rotY: Math.PI - Math.PI / 2 });
      const started = manStart({ x: 0, z: -50, h: 0 }, { x: 0, z: -50, h: Math.PI }, drvDims.t, { tol: 1.0, tolH: 0.3 }, { x: 0, z: -50 });
      const pending = !!(manState.traj && manState.traj.pending);
      const held = [];
      let n = 0;
      while (manState.traj && manState.traj.pending && n < 10000) { const p = manPose(1 / 60); held.push(p && p.v === 0 && p.x === 0 && p.z === -50); n++; }
      return JSON.stringify({ started, pending, held: held.every(Boolean), frames: n, after: !!(manState.traj && manState.traj.length > 1) });
    })()`));
    assert.ok(r.started && r.pending, JSON.stringify(r));
    assert.ok(r.frames > 1 && r.held, JSON.stringify(r));
    assert.ok(r.after, 'then the plan: ' + JSON.stringify(r));
  });
  it('the frame that asks does not search; no way into the bay: the turn onto the route is tried next, his route stands', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      var asked = [], stepped = 0, currentPathKey = 'his route';
      globalThis.currentPathKey = 'his route';
      manPlanJob = (s, goal) => { asked.push([goal.x, goal.z]); const n = asked.length; return { step: () => { stepped++; return n === 1 ? { done: true, traj: null, failed: true, quick: true } : { done: true, traj: [{ x: 0, z: -50, h: 0 }, { x: 0, z: -49, h: 0 }], failed: false, quick: true }; } }; };
      manLoop = () => null;
      state.botPos = { x: 0, z: -50 }; state.botRotY = 0;
      manSetPoseGoal({ x: 10, z: -60, rotY: 0 });
      const began = manConsider({ x: 0, z: -50 }, [{ x: 0, z: -80 }, { x: 10, z: -60 }], { x: 10, z: -60 });
      const inFrame = stepped, bay = asked[0];
      manPose(1 / 60); const second = asked[1], waiting = !!(manState.traj && manState.traj.pending);
      manPose(1 / 60);
      return JSON.stringify({ began, inFrame, bay, second, waiting, n: asked.length, drives: manState.traj && manState.traj.length, key: globalThis.currentPathKey });
    })()`));
    assert.equal(r.began, true); assert.equal(r.inFrame, 0, JSON.stringify(r));
    assert.deepEqual(r.bay, [10, -60]); assert.ok(r.second && r.second[1] < -60, JSON.stringify(r));
    assert.ok(r.waiting && r.n === 2 && r.drives === 2 && r.key === 'his route', JSON.stringify(r));
  });
});
