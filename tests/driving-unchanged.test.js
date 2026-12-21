'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { replay } = require('./drive-replay');
const { createGameContext, runInCtx } = require('./harness');

// The articulated-rig driving (js/driving.js drvArticStep) is only for vehicles whose type has `articulated`.
// Every other vehicle must drive exactly as before: the replay below was recorded with js/driving.js at
// bf2cca0 (before the change) and must come out the same, step for step, many-point turns and all.
describe('driving: a truck and a car drive exactly as before the articulated rig', () => {
  it('the closed-loop replay matches the recording from bf2cca0', () => {
    const golden = fs.readFileSync(path.join(__dirname, 'fixtures/drive-replay-bf2cca0.json'), 'utf8');
    const now = replay(fs.readFileSync(path.join(__dirname, '..', 'js/driving.js'), 'utf8'));
    assert.equal(now, golden);
    const d = JSON.parse(now);
    // (and it really exercises the turn rules: both make many-point turns)
    d.forEach(c => assert.ok(c.log.includes('reverse-leg') && c.log.includes('turn-start'), c.id));
  });
});

describe('driving: the low-loader takes the articulated path', () => {
  it('forward only, turning no tighter than its circle, swinging wide for a point inside it', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    runInCtx(ctx, `
      var __t = 0; performance = { now: () => __t };
      var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
      var worldObstacles = [];
      function obstacleProbe(o, x, z) { return { d: 99 }; }
      function pathOffGrid() { return true; }
      function getAnalyticalGroundHeight() { return 0; }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(__dirname, '..', 'js/driving.js'), 'utf8'));
    const r = runInCtx(ctx, `(() => {
      const A = { len: 40, cx: -12, planWidth: 6, turnR: 24, corners: () => [] };
      const v = { id: 'll', name: 'rig', kind: 'lowloader', x: 0, z: 0 };
      state.vehicles = [v]; state.riding = 'll'; state.ridingMode = 'land';
      vehicleMeshes.ll = { position: { x: 0, z: 0 }, rotation: { y: 0 } };
      drvDims.ll = { v, kind: 'lowloader', len: 40, wid: 6, half: 3, turnR: 24, cx: -12, artic: A };
      const m = { heading: 0, speed: 1.2 };
      const far = drvStep(m, 2.5, { x: 0, z: 0 }, 200, 0.03);    // a big turn toward a far point: a wide forward arc
      const near = drvStep(m, 1.2, { x: 0, z: 0 }, 10, 0.03);    // a point inside its circle: it swings the other way
      return { far, near };
    })()`);
    assert.equal(r.far.rev, false);
    assert.ok(Math.abs(r.far.rateCap - 1.2 / 24) < 1e-12, 'turn rate = speed / turning radius');
    assert.equal(r.far.steerErr, 2.5);
    assert.ok(r.far.creep > 0, 'it keeps rolling forward through the turn');
    assert.equal(r.near.rev, false);
    assert.ok(r.near.steerErr < 0, 'swings away first');
  });
});

// (review NIT) its own parked footprint and the machine on its deck never clip the rig, and the obstacle list
// is left alone (no swapping worldObstacles out and back every frame)
describe('driving: the rig is not clipped by its own footprint or its load', () => {
  it('skips them in place; a real obstacle still clips', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    runInCtx(ctx, `
      var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
      var worldObstacles = [{ parkedMachine: 'll', x: 0, z: 0 }, { parkedMachine: 'ex', x: 0, z: 0 }];
      function obstacleProbe(o, x, z) { return { d: Math.hypot(o.x - x, o.z - z) }; }
      function pathOffGrid() { return true; }
      function getAnalyticalGroundHeight() { return 0; }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(__dirname, '..', 'js/driving.js'), 'utf8'));
    const r = runInCtx(ctx, `(() => {
      drvBadGround = () => false; drvOtherVehicles = () => [];
      const me = { v: { id: 'll', load: 'ex' }, artic: { corners: () => [[0, 0]] } };
      const list = worldObstacles;
      const own = drvArticClipped(me, { x: 0, z: 0 }, 0);
      const same = worldObstacles === list;
      worldObstacles.push({ building: 'shed', x: 0, z: 0 });
      return { own, same, wall: drvArticClipped(me, { x: 0, z: 0 }, 0) };
    })()`);
    assert.equal(r.own, null);
    assert.equal(r.same, true, 'worldObstacles is not replaced');
    assert.deepEqual([...r.wall], [0, 0]);
  });
});

// (pit approach) a work spot is moved onto ground the machine can really stop on, so the route planner never
// slides the goal somewhere else and the arrival check then fails
describe('driving: drvOpenSpotNear', () => {
  it('a spot in a steep hole is moved out of it, within reach; an open spot stays; none in reach gives null', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    runInCtx(ctx, `
      var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
      var worldObstacles = [];
      function obstacleProbe(o, x, z) { return { d: 99 }; }
      function obstacleHoldsTarget() { return false; }
      function pathOffGrid() { return false; }
      // a hole 2.6 deep with steep walls, radius 2.5, at (10, -20)
      function getAnalyticalGroundHeight(x, z) { const d = Math.hypot(x - 10, z + 20); return d < 2.5 ? -2.6 * (1 - Math.pow(d / 2.5, 4)) : 0; }
    `);
    runInCtx(ctx, fs.readFileSync(path.join(__dirname, '..', 'js/driving.js'), 'utf8'));
    const r = runInCtx(ctx, `(() => {
      pathBlockedGrid = () => new Uint8Array(PATH_COLS * PATH_ROWS);
      drvOtherVehicles = () => [];
      const v = { id: 't', name: 'Dump truck', x: 0, z: 0 };
      vehicleMeshes.t = {};
      drvSize = () => ({ v, half: 1.2, len: 5 });
      const inHole = drvOpenSpotNear(v, { x: 11, z: -20 }, 4);
      const open = drvOpenSpotNear(v, { x: 20, z: -20 }, 4);
      const none = drvOpenSpotNear(v, { x: 10, z: -20 }, 1);
      const bad = p => drvTerrainWide(Math.max(0, Math.round((1.2 - 0.25) / PATH_CELL)))[drvCell(p.x, p.z)];
      return { inHole, d: inHole && Math.hypot(inHole.x - 11, inHole.z + 20), holeBad: bad({ x: 11, z: -20 }), spotBad: inHole && bad(inHole), open, none };
    })()`);
    assert.equal(r.holeBad, 1, 'the target really is in bad ground');
    assert.ok(r.inHole && r.spotBad === 0 && r.d <= 4, JSON.stringify(r));
    assert.deepEqual({ ...r.open }, { x: 20, z: -20 });
    assert.equal(r.none, null);
  });
});
