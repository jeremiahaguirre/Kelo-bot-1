'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// No vehicles in the home town (GEMINI.md 3): the route planner (js/driving.js drvFindPath) and the manoeuvre
// planner (js/manoeuvre.js manPlan) treat the town's box (SITE.town) as solid for every land machine but a bike
// or an e-scooter. Live, a pickup leaving a full yard bay at (21.4, -4.6) was planned a 92-pose "manoeuvre"
// west along Main Street, round the town and back east (124 frames inside the town box).
function load(kind) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var __t = 0; performance = { now: () => __t };
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
    var worldObstacles = [];
    function obstacleProbe(o, x, z) { return { d: 99 }; }
    function pathOffGrid() { return false; }
    function getAnalyticalGroundHeight() { return 1; }
    function tripOnRoad() { return false; }
    function obstacleHoldsTarget() { return false; }
    function walkGiveUp() {}
    function pathBlockedGrid() { return new Uint8Array(PATH_COLS * PATH_ROWS); }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/driving.js'), 'utf8'));
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/manoeuvre.js'), 'utf8'));
  // a pickup (5.3 u long, 1.69 m wide); tracked: true only skips the turn-spot step of drvFindPath
  runInCtx(ctx, `
    var CAR = { id: 'p', name: 'A pickup truck', kind: '${kind}', x: 21.4, z: -4.6, rotY: 0 };
    state.vehicles = [CAR]; state.riding = 'p'; state.ridingMode = 'land'; state.botRotY = Math.PI / 2;
    vehicleMeshes.p = { position: { x: 21.4, y: 0, z: -4.6 }, rotation: { y: 0 } };
    drvDims.p = { v: CAR, kind: '${kind}', len: 5.3, wid: 2.7, half: 1.35, tracked: true, turnR: 3.3, cx: 0 };
    var ME = drvDims.p;
    var T = SITE.town;
    function inTown(x, z) { return x > T.minX && x < T.maxX && z > T.minZ && z < T.maxZ; }
    // every 0.25 u along the route from 'from'
    function routeInTown(from, pts) {
      let ax = from.x, az = from.z, n = 0;
      for (const q of pts) { const L = Math.hypot(q.x - ax, q.z - az), k = Math.ceil(L / 0.25); for (let s = 1; s <= k; s++) if (inTown(ax + (q.x - ax) * s / k, az + (q.z - az) * s / k)) n++; ax = q.x; az = q.z; }
      return n;
    }
  `);
  return ctx;
}

describe('no vehicles in the home town', () => {
  it('routes a pickup from the yard to West Road round the town, never through it', () => {
    const ctx = load('pickup');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const from = { x: 21.4, z: -4.6 }, pts = drvFindPath(from, { x: -40, z: -7.4 });
      return JSON.stringify({ found: drvLastRoute.found, n: pts.length, inTown: routeInTown(from, pts), end: pts[pts.length - 1] });
    })()`));
    assert.equal(r.found, true);
    assert.equal(r.inTown, 0, 'no point of the route inside the town box');
    assert.ok(Math.hypot(r.end.x + 40, r.end.z + 7.4) < 0.5);
  });

  it('lets a bike ride straight through (footpaths)', () => {
    const ctx = load('bike');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const from = { x: 21.4, z: -4.6 }, pts = drvFindPath(from, { x: -40, z: -7.4 });
      return JSON.stringify({ found: drvLastRoute.found, inTown: routeInTown(from, pts) });
    })()`));
    assert.equal(r.found, true);
    assert.ok(r.inTown > 0);
  });

  it('lets a machine already inside the town (an old save) drive out', () => {
    const ctx = load('pickup');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const from = { x: 0, z: -7.4 }, pts = drvFindPath(from, { x: 40, z: -30 });
      return JSON.stringify({ found: drvLastRoute.found });
    })()`));
    assert.equal(r.found, true);
  });

  it('plans the way out of a bay at the town edge without any part of the body entering the town', () => {
    const ctx = load('pickup');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // facing west at the town edge, to go east: the shortest turn swings through the town
      const s = { x: 22.6, z: -4.6, h: -Math.PI / 2 }, goal = { x: 30, z: -4.6, h: Math.PI / 2 };
      const out = manPlan(s, goal, ME, { tol: 1.0, tolH: 0.3, maxExp: 70000 });
      if (!out) return JSON.stringify({ out: null });
      const fp = manFootprint(ME);
      let hits = 0;
      out.forEach((q, i) => { if (i === 0) return; const fx = Math.sin(q.h), fz = Math.cos(q.h); for (const [a, b] of fp) if (inTown(q.x + fx * a + fz * b, q.z + fz * a - fx * b)) hits++; });
      return JSON.stringify({ out: out.length, hits });
    })()`));
    assert.ok(r.out, 'a plan is found on the yard side');
    assert.equal(r.hits, 0, 'no footprint point inside the town box');
  });
  it('a bay whose end pokes into the town box never lets the way out touch a parked trailer instead', () => {
    const ctx = load('pickup');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // the real pickup is 7.45 u long: in yard bay (21.4, -4.6) its back end is 1.3 u inside the town box;
      // a boat trailer in the next bay north (21.4, -1.2), another machine in the bay east (28.4, -4.6)
      ME.len = 7.45; ME.turnR = 7.45 * 0.62;
      const others = [{ x: 21.4, z: -1.2, a: 0, hl: 3, hw: 1.3 }, { x: 28.4, z: -4.6, a: 0, hl: 2.2, hw: 1.3 }];
      drvOtherVehicles = () => others;
      const s = { x: 21.4, z: -4.6, h: Math.PI / 2 }, fp = manFootprint(ME), hard = manHardGrid({ x: 30.6, z: -8.1 }, s, ME);
      const h0 = manPoseHits(s.x, s.z, s.h, ME, hard, [], fp);
      const out = manPlan(s, { x: 30.6, z: -8.1, h: Math.PI / 2 }, ME, { tol: 1.5, tolH: 0.45 });
      if (!out) return JSON.stringify({ h0, out: null });
      let touch = 0, town = 0;
      out.forEach((q, i) => { if (i === 0) return; if (manPoseHits(q.x, q.z, q.h, ME, new Uint8Array(hard.length), others, fp) > 0) touch++; });
      return JSON.stringify({ h0, out: out.length, touch });
    })()`));
    assert.ok(r.h0 > 0, 'the start pose is partly inside the town box');
    if (r.out) assert.equal(r.touch, 0, 'no pose within 0.25 u of a parked machine');
  });
});

describe('routes keep the whole body off buildings', () => {
  it('a pickup round the Workshop corner keeps its side clear of the wall, not 0.07 u off it', () => {
    const ctx = load('pickup');
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // the Workshop's east wall (x 61.5) with the walking grid's own margin (KELO_RADIUS + PATH_MARGIN = 0.73)
      var KELO_RADIUS = 0.55, PATH_MARGIN = 0.18;
      const W = [40, -15, 61.5, 1], wd = (x, z) => Math.hypot(Math.max(0, W[0] - x, x - W[2]), Math.max(0, W[1] - z, z - W[3]));
      pathBlockedGrid = () => { const g = new Uint8Array(PATH_COLS * PATH_ROWS); for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) if (wd(PATH_MIN_X + (c + 0.5) * PATH_CELL, PATH_MIN_Z + (r + 0.5) * PATH_CELL) < 0.73) g[r * PATH_COLS + c] = 1; return g; };
      const from = { x: 50, z: 4 }, pts = drvFindPath(from, { x: 63.5, z: -30 });
      let ax = from.x, az = from.z, min = 99;
      for (const q of pts) { const L = Math.hypot(q.x - ax, q.z - az), k = Math.ceil(L / 0.25); for (let s = 1; s <= k; s++) min = Math.min(min, wd(ax + (q.x - ax) * s / k, az + (q.z - az) * s / k)); ax = q.x; az = q.z; }
      return JSON.stringify({ found: drvLastRoute.found, min, half: ME.half });
    })()`));
    assert.equal(r.found, true);
    assert.ok(r.min >= r.half, 'centre at least half its width off the wall: ' + r.min.toFixed(2));
  });
});

describe('the trip router keeps vehicles out of the town', () => {
  function trips(extra) {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    runInCtx(ctx, `function getAnalyticalGroundHeight() { return 1; } var sleep = () => Promise.resolve(); ${extra || ''}`);
    runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/trips.js'), 'utf8'));
    return ctx;
  }
  it('a pickup cannot drive a leg through the town box, a bike can, one parked inside can drive out', () => {
    const ctx = trips();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify({
      pickup: canDriveLeg('pickup', { x: 21.4, z: -4.6 }, { x: -40, z: -7.4 }),
      around: canDriveLeg('pickup', { x: 21.4, z: -24 }, { x: 40, z: -24 }),
      bike: canDriveLeg('bike', { x: 21.4, z: -4.6 }, { x: -40, z: -7.4 }),
      out: canDriveLeg('pickup', { x: 0, z: -7.4 }, { x: 40, z: -30 }),
      road: tripOnRoad(0, -15)
    })`));
    assert.deepEqual(r, { pickup: false, around: true, bike: true, out: true, road: false });
  });
  it('uses the zone and footpath exemption from js/roads.js inTownNoVehicles when it is there', () => {
    // a stand-in zone: x -10..10, z -10..10, with a footpath along z = 0
    const ctx = trips(`
      function townFootpathAt(x, z) { return Math.abs(z) < 1 ? { id: 'path' } : null; }
      function inTownNoVehicles(x, z, pad = 0, small = false) { const inside = Math.abs(x) < 10 && Math.abs(z) < 10; return inside && !(small && townFootpathAt(x, z)); }`);
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify({
      pickupPath: canDriveLeg('pickup', { x: -20, z: 0 }, { x: 20, z: 0 }),
      bikePath: canDriveLeg('bike', { x: -20, z: 0 }, { x: 20, z: 0 }),
      bikeOffPath: canDriveLeg('bike', { x: -20, z: 5 }, { x: 20, z: 5 }),
      oldTownBox: canDriveLeg('pickup', { x: 12, z: -15 }, { x: 18, z: -15 })
    })`));
    assert.deepEqual(r, { pickupPath: false, bikePath: true, bikeOffPath: false, oldTownBox: true });
  });
});
