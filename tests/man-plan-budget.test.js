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
