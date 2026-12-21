'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// js/lowloader.js: the forward-only routes of an articulated rig (Dubins paths at its turning circle)
function load() {
  const ctx = createGameContext([]);
  const src = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
  runInCtx(ctx, src.slice(src.indexOf('const DUBINS_MOD'), src.indexOf("// The rig's route from where")));
  return ctx;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

describe('articulated rig routes (Dubins paths)', () => {
  it('end at the goal facing the goal heading, never turning tighter than R', () => {
    const ctx = load();
    for (const [a, b] of [[[40, -86, 1.571], [54, -60, 1.571]], [[0, 0, 0], [80, 30, 2]], [[0, 0, 1.571], [100, 0, 1.571]], [[10, 10, -2], [-60, 40, 0.5]]]) {
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const A = { x: ${a[0]}, z: ${a[1]}, h: ${a[2]} }, B = { x: ${b[0]}, z: ${b[1]}, h: ${b[2]} }, R = 27.6;
        const w = dubinsWords(A, B, R)[0], pts = dubinsSample(A, w, R, 0.5);
        let maxCurv = 0;
        for (let i = 1; i < pts.length; i++) {
          const dh = Math.abs(Math.atan2(Math.sin(pts[i].h - pts[i - 1].h), Math.cos(pts[i].h - pts[i - 1].h)));
          const ds = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
          if (ds > 0.2) maxCurv = Math.max(maxCurv, dh / ds);
        }
        const e = pts[pts.length - 1];
        return JSON.stringify({ x: e.x, z: e.z, h: e.h, maxCurv });
      })()`));
      assert.ok(Math.hypot(r.x - b[0], r.z - b[1]) < 0.05, `end ${r.x},${r.z}`);
      assert.ok(Math.abs(wrap(r.h - b[2])) < 0.01, `heading ${r.h}`);
      assert.ok(r.maxCurv <= 1 / 27.6 + 1e-3, `curvature ${r.maxCurv}`);
    }
  });

  // The trailer cuts inside the tractor's line on every turn: a post 2.5 m inside the turn (clear of the
  // tractor's 1.9 m half-band) is where the trailer would run. The plan leaves room for it: driven along the
  // returned points, a tractrix trailer (kingpin to axles 9.05 m, 2.6 m wide) never touches the post.
  it('leave room for the trailer cutting inside on a turn', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
    const run = hasCut => {
      const ctx = createGameContext([]);
      runInCtx(ctx, 'var LL_U = 1.6, LL_KINGPIN = -0.6, LL_AXLE = -9.65; function llTrackX() { return LL_AXLE; }' +
        'var obstacleProbeOut = {}; function obstacleProbe(o, x, z) { obstacleProbeOut.d = Math.hypot(x - o.x, z - o.z) - o.r; return obstacleProbeOut; }' +
        'var worldObstacles = [];');
      runInCtx(ctx, src.slice(src.indexOf('const DUBINS_MOD'), src.indexOf('if (typeof VEHICLE_TYPES !==')));
      return JSON.parse(runInCtx(ctx, `(() => {
        const A = { turnR: 24, planWidth: (2.6 + 1.2) * 1.6 }, R = 24 * 1.15, U = 1.6;
        const from = { x: 0, z: 0, h: 0 }, goal = { x: 60, z: 60, h: Math.PI / 2 };
        const free = articRoute({ id: 'r' }, A, from, goal);
        // the post: inside the first turn, half-way round, 2.5 m in from the tractor's line
        const w = dubinsWords(from, goal, R)[0], pts = dubinsSample(from, w, R, 0.5);
        const turn = pts.slice(1).map((p, i) => ({ p, d: Math.atan2(Math.sin(pts[i].h - p.h), Math.cos(pts[i].h - p.h)) })).filter(e => Math.abs(e.d) > 1e-4);
        const sg = Math.sign(turn[0].d), end = turn.findIndex(e => Math.sign(e.d) !== sg), first = end < 0 ? turn : turn.slice(0, end);
        const mid = first[first.length >> 1].p, th = Math.PI / 2 - mid.h, k = sg;   // (heading falls on a left turn)
        const post = { x: mid.x - k * Math.sin(th) * 2.5 * U, z: mid.z + k * Math.cos(th) * 2.5 * U, r: 0.3 * U };
        worldObstacles.push(post);
        const route = articRoute({ id: 'r' }, A, from, goal);
        // drive it: the kingpin 0.6 m behind the tractor's origin, the axles pulled after it
        let ax = from.x - Math.sin(from.h) * 9.65 * U, az = from.z - Math.cos(from.h) * 9.65 * U, minGap = Infinity;
        const Lt = 9.05 * U;
        for (const p of route) {
          const kx = p.x - Math.sin(p.h) * 0.6 * U, kz = p.z - Math.cos(p.h) * 0.6 * U;
          const dx = kx - ax, dz = kz - az, d = Math.hypot(dx, dz);
          ax = kx - dx / d * Lt; az = kz - dz / d * Lt;
          const ux = dx / d, uz = dz / d;
          for (let s = 0; s <= Lt + 2 * U; s += 0.5) for (const side of [-1, 1]) {
            const x = kx - ux * s + uz * side * 1.3 * U, z = kz - uz * s - ux * side * 1.3 * U;
            minGap = Math.min(minGap, Math.hypot(x - post.x, z - post.z) - post.r);
          }
        }
        return JSON.stringify({ free: free.length, n: route.length, word: w.w, minGap });
      })()`));
    };
    const r = run();
    assert.ok(r.free > 0, 'a route on open ground');
    assert.ok(r.n > 0, 'a route round the post');
    assert.ok(r.minGap > 0, `trailer gap to the post ${r.minGap.toFixed(2)} (${r.word})`);
  });

  // The load-place search plans the rig's route with the machine where it will stand (opts.extra) and not where it
  // is parked now (opts.skip): live, a route planned past its old spot was shut by it at the new one
  it('plans round a machine where it will stand, not where it is parked now', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
    const ctx = createGameContext([]);
    runInCtx(ctx, 'var LL_U = 1.6, LL_KINGPIN = -0.6, LL_AXLE = -9.65; function llTrackX() { return LL_AXLE; }' +
      'var obstacleProbeOut = {}; function obstacleProbe(o, x, z) { obstacleProbeOut.d = Math.hypot(x - o.x, z - o.z) - o.r; return obstacleProbeOut; }' +
      'var worldObstacles = [];');
    runInCtx(ctx, src.slice(src.indexOf('const DUBINS_MOD'), src.indexOf('if (typeof VEHICLE_TYPES !==')));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const A = { turnR: 24, planWidth: (2.6 + 1.2) * 1.6 }, from = { x: 0, z: 0, h: 0 }, goal = { x: 0, z: 100, h: 0 };
      const hit = (pts, o) => pts.some(p => Math.hypot(p.x - o.x, p.z - o.z) < o.r + 3);
      const newSpot = { x: 0, z: 50, r: 3 }, oldSpot = { x: 0, z: 30, r: 3, parkedMachine: 'ex' };
      const plain = articRoute({ id: 'r' }, A, from, goal);
      const round = articRoute({ id: 'r' }, A, from, goal, { extra: [newSpot] });
      worldObstacles.push(oldSpot);
      const parked = articRoute({ id: 'r' }, A, from, goal), skipped = articRoute({ id: 'r' }, A, from, goal, { skip: 'ex' });
      return JSON.stringify({ plainHits: hit(plain, newSpot), round: round.length, roundHits: hit(round, newSpot), parkedHits: hit(parked, oldSpot), skippedStraight: hit(skipped, oldSpot) });
    })()`));
    assert.equal(r.plainHits, true, 'the straight route runs through the new spot');
    assert.ok(r.round > 0 && !r.roundHits, 'planned round the machine at its new place: ' + JSON.stringify(r));
    assert.equal(r.parkedHits, false);
    assert.equal(r.skippedStraight, true, 'its old parked footprint does not count');
  });
  // A leg too long for articRoute whose route sets off behind the rig (live: loaded at (11.3,-86.3) facing west, the
  // route's first point behind it: it swung wide, crawling, and the walk's stuck watch gave up, 'stuck'): a forward
  // route at its turning circle onto the route, ending on it facing its way. None when it already faces that way.
  it('leads a rig facing away from a long route onto it, forward and at its turning circle', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
    const ctx = createGameContext([]);
    runInCtx(ctx, 'var LL_U = 1.6, LL_KINGPIN = -0.6, LL_AXLE = -9.65; function llTrackX() { return LL_AXLE; }' +
      'var obstacleProbeOut = {}; function obstacleProbe(o, x, z) { obstacleProbeOut.d = Math.hypot(x - o.x, z - o.z) - o.r; return obstacleProbeOut; }' +
      'var worldObstacles = [];');
    runInCtx(ctx, src.slice(src.indexOf('const DUBINS_MOD'), src.indexOf('if (typeof VEHICLE_TYPES !==')));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const A = { turnR: 24, planWidth: (2.6 + 1.2) * 1.6 }, route = [];
      for (let x = 10; x <= 300; x += 10) route.push({ x, z: 0 });   // (east, along z 0)
      const away = articLeadIn({ id: 'r' }, A, { x: 0, z: 0, h: -Math.PI / 2 }, route);   // (facing west)
      const along = articLeadIn({ id: 'r' }, A, { x: 0, z: 0, h: Math.PI / 2 }, route);
      const e = away[away.length - 1];
      let maxCurv = 0;
      for (let i = 1; i < away.length; i++) {
        const dh = Math.abs(Math.atan2(Math.sin(away[i].h - away[i - 1].h), Math.cos(away[i].h - away[i - 1].h)));
        maxCurv = Math.max(maxCurv, dh / Math.hypot(away[i].x - away[i - 1].x, away[i].z - away[i - 1].z));
      }
      return JSON.stringify({ n: away.length, end: e && [e.x, e.z, e.h], along: along.length, maxCurv });
    })()`));
    assert.ok(r.n > 0, 'a lead-in for the rig facing away');
    assert.ok(Math.abs(r.end[1]) < 0.05 && r.end[0] >= 60 && r.end[0] <= 160, 'ends on the route 60-150 units along: ' + r.end);
    assert.ok(Math.abs(wrap(r.end[2] - Math.PI / 2)) < 0.01, 'facing along it: ' + r.end[2]);
    assert.ok(r.maxCurv <= 1 / 27.6 + 2e-3, 'no tighter than its turning circle: ' + r.maxCurv);
    assert.equal(r.along, 0, 'none when it already faces the route');
  });
});
