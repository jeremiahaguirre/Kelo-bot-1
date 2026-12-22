'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// The turn routine for a wheeled machine (js/manoeuvre.js manLoop, js/driving.js drvStep / drvLegBodyBlocked):
// with room it turns round in one forward loop at its turning circle, its whole body plus a margin clear all the
// way; without room the loop is refused (the back-and-forth planner and then the legs take over); the legs check
// the whole body, not only the leading end, and stop rocking when blocked both ways.
function load(walls) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var __t = 0; performance = { now: () => __t };
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
    var worldObstacles = [];
    var WALLS = ${JSON.stringify(walls || [])};
    function obstacleProbe(o, x, z) { return { d: 99 }; }
    function pathOffGrid() { return false; }
    function getAnalyticalGroundHeight() { return 0; }
    function tripOnRoad() { return false; }
    function obstacleHoldsTarget() { return false; }
    var GIVE_UPS = [];
    function walkGiveUp(why) { GIVE_UPS.push(why); }
    // solid rectangles [x0, z0, x1, z1] on the walking grid
    function pathBlockedGrid() {
      const g = new Uint8Array(PATH_COLS * PATH_ROWS);
      for (const [x0, z0, x1, z1] of WALLS) for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) {
        const x = PATH_MIN_X + (c + 0.5) * PATH_CELL, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) g[r * PATH_COLS + c] = 1;
      }
      return g;
    }
  `);
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/driving.js'), 'utf8'));
  runInCtx(ctx, fs.readFileSync(path.join(ROOT, 'js/manoeuvre.js'), 'utf8'));
  const ll = fs.readFileSync(path.join(ROOT, 'js/lowloader.js'), 'utf8');
  runInCtx(ctx, ll.slice(ll.indexOf('const DUBINS_MOD'), ll.indexOf("// The rig's route from where")));
  // a 12.8 u (8 m) dump truck, 4 u (2.5 m) wide, turning circle 0.62 x its length
  runInCtx(ctx, `
    var TRUCK = { id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: -50, rotY: 0 };
    state.vehicles = [TRUCK]; state.riding = 't'; state.ridingMode = 'land'; state.targetPos = { x: 0, z: -80 };
    vehicleMeshes.t = { position: { x: 0, y: 0, z: -50 }, rotation: { y: 0 } };
    drvDims.t = { v: TRUCK, kind: 'truck', len: 12.8, wid: 4, half: 2, tracked: false, turnR: 12.8 * 0.62, cx: 0 };
    var ME = drvDims.t;
  `);
  return ctx;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

describe('turn routine: a forward loop at the turning circle when there is room', () => {
  it('turns a truck round in an open yard going forward only, never tighter than its circle, body and margin clear', () => {
    const ctx = load([[-40, -80, 40, -76]]);   // a wall well away from the loop
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const s = { x: 0, z: -50, h: 0 }, goal = { x: 0, z: -60, h: Math.PI };
      const out = manLoop(s, goal, ME);
      if (!out) return 'null';
      const hard = manHardGrid(goal, s), fp = manFootprint({ len: ME.len + 2 * MAN_LOOP_PAD, half: ME.half + MAN_LOOP_PAD, cx: 0 });
      const hits = out.reduce((a, q) => a + manPoseHits(q.x, q.z, q.h, ME, hard, [], fp), 0);
      return JSON.stringify({ out, loop: out.loop, hits, R: ME.turnR, note: drvLog[drvLog.length - 1] });
    })()`));
    assert.notEqual(r, 'null');
    assert.equal(r.loop, true);
    assert.ok(r.out.every(q => !q.rev), 'forward only');
    const end = r.out[r.out.length - 1];
    assert.ok(Math.hypot(end.x - 0, end.z + 60) < 0.3, 'ends at the goal');
    assert.ok(Math.abs(wrap(end.h - Math.PI)) < 0.05, 'facing the goal heading');
    for (let i = 2; i < r.out.length; i++) {
      const a = r.out[i - 1], b = r.out[i], ds = Math.hypot(b.x - a.x, b.z - a.z);
      if (ds > 0.5) assert.ok(Math.abs(wrap(b.h - a.h)) / ds <= 1 / r.R + 1e-3, 'no tighter than its turning circle');
    }
    assert.equal(r.hits, 0, 'the whole body with its margin is clear at every pose');
    assert.equal(r.note.what, 'loop');
  });

  it('refuses the loop where a wall leaves no room for it (the planner and legs take over)', () => {
    // a lane 14 u wide (9 m): the loop needs about 2 x 7.9 u plus its width
    const ctx = load([[-40, -120, -7, 0], [7, -120, 40, 0]]);
    const r = runInCtx(ctx, `(() => { const out = manLoop({ x: 0, z: -50, h: 0 }, { x: 0, z: -60, h: Math.PI }, ME); return out === null && drvLog[drvLog.length - 1].what; })()`);
    assert.equal(r, 'loop-none');
  });

  it('a tracked machine or the articulated rig never takes the wheeled loop', () => {
    const ctx = load([]);
    const r = runInCtx(ctx, `(() => [manLoop({ x: 0, z: -50, h: 0 }, { x: 0, z: -60, h: Math.PI }, Object.assign({}, ME, { tracked: true })),
      manLoop({ x: 0, z: -50, h: 0 }, { x: 0, z: -60, h: Math.PI }, Object.assign({}, ME, { artic: {} }))].every(x => x === null))()`);
    assert.equal(r, true);
  });

  it('backs only the last metre when the pose can only be reached by running past it', () => {
    // a block just behind and beside the goal pose's tail closes every forward run-in to it from this start;
    // a loop ending a metre past it and a straight 1.6 u back is open
    const ctx = load([[-6.9, -66.9, -5.2, -62.8]]);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const out = manLoop({ x: 27.1, z: -33.1, h: 2.45 }, { x: 0, z: -60, h: Math.PI / 2 }, ME);
      return JSON.stringify(out ? { rev: out.filter(q => q.rev), first: out.findIndex(q => q.rev), n: out.length, last: out[out.length - 1], note: drvLog[drvLog.length - 1] } : null);
    })()`));
    assert.ok(r, 'a loop is found');
    assert.match(r.note.word, /\+back$/);
    assert.ok(r.rev.length > 0 && r.rev.length <= Math.ceil(1.6 / 0.4), 'at most a metre in reverse');
    assert.equal(r.first, r.n - r.rev.length, 'the reverse is only at the end');
    assert.ok(Math.hypot(r.last.x, r.last.z + 60) < 1e-6, 'ends exactly at the goal');
  });
});

describe('turn routine: the legs (last resort) watch the whole body with a margin', () => {
  it('stops a reversing leg before the flank swings into a machine parked alongside', () => {
    const ctx = load([]);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // parked beside the truck's rear flank, 0.3 u off its side (inside the 0.4 u margin once the tail swings)
      const other = { x: 2 + 0.3 + 1.2, z: -50 - 4, a: 0, hl: 2.5, hw: 1.2 };
      const p = { x: 0, z: -50 };
      return JSON.stringify({
        lead: drvLegBlocked(p, 0, ME, true, [other]),
        bodyTowards: drvLegBodyBlocked(p, 0, ME, true, 1, [other]),
        clearAway: drvLegBodyBlocked({ x: -6, z: -50 }, 0, ME, true, 1, [other])
      });
    })()`));
    assert.equal(r.lead, false, 'the old leading-end check alone misses it');
    assert.equal(r.bodyTowards, true, 'the body check stops the leg');
    assert.equal(r.clearAway, false, 'with room it carries on');
  });

  it('blocked both ways: it tries the bare body once, then gives up instead of rocking 20 times', () => {
    const ctx = load([]);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // two parked machines 0.5 u off its nose and its tail: inside the margin, and the bare body touches after 0.6 u more
      [['a', -41.9], ['b', -58.1]].forEach(([id, z]) => {
        const v = { id, name: 'A dump truck', kind: 'truck', x: 0, z };
        state.vehicles.push(v);
        vehicleMeshes[id] = { parent: {}, position: { x: 0, y: 0, z }, rotation: { y: 0 } };
        drvDims[id] = { v, kind: 'truck', len: 5, wid: 2.4, half: 1.2, tracked: false, turnR: 3.1, cx: 0 };
      });
      const m = { heading: 0, speed: 0 }, p = { x: 0, z: -50 };
      // (walkGiveUp ends the walk in the game: the steps stop there)
      for (let i = 0; i < 40 && !GIVE_UPS.length; i++) { __t += 33; drvStep(m, 2.6, p, 30, 0.033); }
      const flips = drvLog.filter(e => e.what === 'reverse-leg' || e.what === 'forward-leg').length;
      return JSON.stringify({ flips, giveUps: GIVE_UPS, gave: drvLog.find(e => e.what === 'turn-gave-up') || null, off: drvLog.findIndex(e => e.what === 'leg-margin-off'), gaveAt: drvLog.findIndex(e => e.what === 'turn-gave-up') });
    })()`));
    assert.ok(r.gave, 'it gives up');
    assert.equal(r.gave.stuck, true);
    assert.ok(r.off >= 0 && r.off < r.gaveAt, 'the margin is dropped first');
    assert.ok(r.flips <= 5, 'flips ' + r.flips);
    assert.deepEqual(r.giveUps.slice(0, 1), ['no-room-to-turn']);
  });
});

describe('stopped at a slope edge: no endless back-off loop', () => {
  it('counts a stop once per back-off and gives up at the third, saying why', () => {
    const ctx = load([]);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const S = drvState;
      for (let i = 0; i < 5; i++) drvStuckAt(3, -60);         // many steps of one stop: one count
      S.backoffs = 1; drvStuckAt(3.2, -60.1);
      const two = GIVE_UPS.length;
      S.backoffs = 2; drvStuckAt(3.1, -59.9);
      return JSON.stringify({ two, gives: GIVE_UPS, n: drvStuckSpots()[0].n, note: drvLog.some(e => e.what === 'stuck-gave-up') });
    })()`));
    assert.equal(r.two, 0);
    assert.deepEqual(r.gives, ['stuck-at-edge']);
    assert.equal(r.n, 3);
    assert.equal(r.note, true);
  });
  it('the next route keeps off the spot where its front was stopped', () => {
    const ctx = load([]);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const near = pts => { let m = 1e9, ax = 0, az = -50; for (const q of pts) { const L = Math.hypot(q.x - ax, q.z - az), n = Math.ceil(L / 0.25); for (let s = 0; s <= n; s++) { const x = ax + (q.x - ax) * s / n, z = az + (q.z - az) * s / n; m = Math.min(m, Math.hypot(x, z + 65)); } ax = q.x; az = q.z; } return m; };
      const a = drvFindPath({ x: 0, z: -50 }, { x: 0, z: -80 });
      drvStuckAt(0, -65);
      drvState.blockedFor = null;
      const b = drvFindPath({ x: 0, z: -50 }, { x: 0, z: -80 });
      return JSON.stringify({ before: near(a), after: near(b), end: b[b.length - 1] });
    })()`));
    assert.ok(r.before < 0.5, 'the straight route ran over it: ' + r.before);
    assert.ok(r.after >= 1.6 - 0.75, 'now it keeps off it: ' + r.after);
    assert.ok(Math.hypot(r.end.x, r.end.z + 80) < 1, 'and still gets there');
  });

  // BUG-94: rounding the Workshop's corner a pickup could turn neither way (the corner beside it) and gave up with an
  // empty road ahead. It drives straight on past the corner, then the way is planned again.
  it('blocked beside it but clear ahead: straight on past it, not given up; blocked ahead too: given up', () => {
    const run = walls => {
      const ctx = load(walls);
      return JSON.parse(runInCtx(ctx, `(() => {
        const at = { x: 0, z: -50, h: 0 }; let on = 0;
        drvBuf.room = pathBlockedGrid(); currentPathKey = 'x';
        for (let i = 0; i < 400 && !GIVE_UPS.length; i++) {
          __t += 33; const was = drvState.pullOn;
          const r = drvStep({ heading: at.h, speed: 0.5 }, -1.3, { x: at.x, z: at.z }, 30, 0.033);
          if (was && !drvState.pullOn) break;
          if (drvState.pullOn && !r.hold) { at.z += r.creep * 0.033; on = at.z + 50; }
        }
        return JSON.stringify({ on, gives: GIVE_UPS, replan: currentPathKey === '', log: drvLog.map(e => e.what).join(' ') });
      })()`));
    };
    const side = [[-8, -60, -2.05, -43], [2.05, -60, 8, -43]];     // a wall along each flank, open road past its end
    const a = run(side);
    assert.deepEqual(a.gives, []);
    assert.ok(a.on > 3 && a.on < 4.5, `drove on ${a.on.toFixed(1)} u: ${a.log}`);
    assert.ok(a.replan, 'the way is planned again from there');
    assert.deepEqual(run(side.concat([[-8, -42.5, 8, -38]])).gives, ['no-room-to-turn']);
  });
});
