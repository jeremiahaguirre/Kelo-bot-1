'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

// js/rigplan.js: turns past the route grid (x 88: the garage hall's yard, the farm), and a truck with a load on its
// tow, forward only with the load kept clear (BUG-121). js/manoeuvre.js manDistCells: no cell queued again and again
// (BUG-124); manRouteOpen: a turn never aimed into a wall.
const src = f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8');
function load(walls = [], solids = []) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
  runInCtx(ctx, `
    var PATH_CELL = 0.75, PATH_MIN_X = -62, PATH_MIN_Z = -176, PATH_COLS = 200, PATH_ROWS = 260;
    var PATH_MAX_X = PATH_MIN_X + PATH_COLS * PATH_CELL, PATH_MAX_Z = PATH_MIN_Z + PATH_ROWS * PATH_CELL;
    var WALLS = ${JSON.stringify(walls)}, worldObstacles = ${JSON.stringify(solids)};   // solids: { x, z, hw, hd }
    function obstacleProbe(o, x, z) { return { d: Math.hypot(Math.max(0, Math.abs(x - o.x) - o.hw), Math.max(0, Math.abs(z - o.z) - o.hd)) }; }
    function pathOffGrid(p) { return p.x < PATH_MIN_X + 0.5 || p.x > PATH_MAX_X - 0.5 || p.z < PATH_MIN_Z + 0.5 || p.z > PATH_MAX_Z - 0.5; }
    function getAnalyticalGroundHeight() { return 0; }
    function tripOnRoad() { return false; }
    function obstacleHoldsTarget() { return false; }
    function walkGiveUp() {}
    function pathBlockedGrid() {
      const g = new Uint8Array(PATH_COLS * PATH_ROWS);
      for (const [x0, z0, x1, z1] of WALLS) for (let r = 0; r < PATH_ROWS; r++) for (let c = 0; c < PATH_COLS; c++) {
        const x = PATH_MIN_X + (c + 0.5) * PATH_CELL, z = PATH_MIN_Z + (r + 0.5) * PATH_CELL;
        if (x >= x0 && x <= x1 && z >= z0 && z <= z1) g[r * PATH_COLS + c] = 1;
      }
      return g;
    }
  `);
  runInCtx(ctx, src('driving.js'));
  runInCtx(ctx, src('manoeuvre.js'));
  const ll = src('lowloader.js');
  runInCtx(ctx, ll.slice(ll.indexOf('const DUBINS_MOD'), ll.indexOf("// The rig's route from where")));
  runInCtx(ctx, src('rigplan.js'));
  // the wrecker, 16.4 u long, turning circle 10.17
  runInCtx(ctx, `
    var W = { id: 'w', name: 'A tow truck', kind: 'wrecker', x: 0, z: -50, rotY: 0 };
    state.vehicles = [W]; vehicleMeshes.w = { position: { x: 0, y: 0, z: -50 }, rotation: { y: 0 } };
    drvDims.w = { v: W, kind: 'wrecker', len: 16.4, wid: 4, half: 2, tracked: false, turnR: 10.17, cx: 0 };
    var ME = drvDims.w, LOAD = { hinge: 10.3, len: 7.47, half: 1.35, swing: 0.65 };
  `);
  return ctx;
}
const get = (ctx, code) => JSON.parse(runInCtx(ctx, `JSON.stringify((() => { ${code} })())`));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

describe('past the route grid', () => {
  it('a truck in the open yard at x 115 turns round in one forward loop (no plan at all before)', () => {
    const r = get(load(), `return manPlan({ x: 115, z: -98, h: Math.PI / 2 }, { x: 95, z: -90, h: -Math.PI / 2 }, ME, { tol: 1.5, tolH: 0.45 });`);
    assert.ok(r && r.length > 10);
    assert.ok(r.every(q => !q.rev), 'forward only');
    assert.ok(Math.abs(wrap(r[r.length - 1].h + Math.PI / 2)) < 0.45);
  });
  it('with something solid in the yard it goes round it, its whole body clear', () => {
    const solids = [{ x: 118, z: -86, hw: 3, hd: 3 }];
    const r = get(load([], solids), `const p = manPlan({ x: 115, z: -100, h: Math.PI / 2 }, { x: 95, z: -92, h: -Math.PI / 2 }, ME, { tol: 1, tolH: 0.3 });
      if (!p) return null; const fit = rigFit(ME, null, (x, z) => worldObstacles.some(o => obstacleProbe(o, x, z).d < 0.05), []);
      return { n: p.length, hits: p.reduce((a, q) => a + fit(q), 0) };`);
    assert.ok(r, 'a plan'); assert.equal(r.hits, 0);
  });
  it('a goal shut in on all sides is given up at after 4,000 places at the most, not after 20,000 (he stood 12 to 31 s, BUG-377)', () => {
    const solids = [[86.5, -90, 1, 5], [109.5, -90, 1, 5], [98, -95, 12, 1], [98, -85, 12, 1]].map(([x, z, hw, hd]) => ({ x, z, hw, hd }));
    const r = get(load([], solids), `const p = manPlan({ x: 140, z: -100, h: 0 }, { x: 98, z: -90, h: Math.PI / 2 }, ME, { tol: 1, tolH: 0.3 }); return { p: Boolean(p), exp: manStats.lastExp };`);
    assert.equal(r.p, false); assert.ok(r.exp <= 4100, r.exp + ' places');
  });
  it('something stands on his route\'s point by the farm\'s wire: he looks further on along the route, but not through the wire', () => {
    const r = get(load([], [{ x: 96, z: -90, hw: 2, hd: 2 }]), `state.farm = { land: {} }; FARM_BLEND = 4; farmLanePoints = () => []; drvOffGridGrade = () => false; farmSite = () => ({ minX: 92, maxX: 300, minZ: -300, maxZ: 300, y: 0 }); farmInSite = (x, z) => x > 92; const seen = [], ground = rigGroundSteps; rigGroundSteps = (me, from, g, ...a) => { seen.push(g.x); return ground(me, from, g, ...a); };
      manPlan({ x: 130, z: -90, h: -Math.PI / 2 }, { x: 96, z: -90, h: -Math.PI / 2 }, ME, { tol: 1.5, tolH: 0.45, maxExp: 40 }); return seen;`);
    assert.ok(r.length >= 1 && r.every(x => x > 92), JSON.stringify(r));
  });
  it('on the grid a plan js/manoeuvre.js finds is its own; only when it finds none is there a second, closer look here', () => {
    const r = get(load(), `const flat = new Uint8Array(PATH_COLS * PATH_ROWS); drvTerrain = () => flat; drvTerrainWide = () => flat; const p = manPlan({ x: 30, z: -60, h: 0 }, { x: 34, z: -30, h: 0.2 }, ME, { tol: 1.5, tolH: 0.45 }), own = !drvLog.some(e => /^rig-/.test(e.what));
      let looked = 0; const ground = rigGroundSteps; rigGroundSteps = (...a) => { if (a[4]) looked++; return ground(...a); };
      manPlan({ x: 30, z: -60, h: 0 }, { x: 34, z: -30, h: 0.2 }, ME, { tol: 1.5, tolH: 0.45 }); const found = looked; manPlan({ x: 30, z: -60, h: 0 }, { x: 40, z: -80, h: 1 }, ME, { maxExp: 40 });
      return { ok: Boolean(p), own, found, looked };`);
    assert.deepEqual(r, { ok: true, own: true, found: 0, looked: 1 });
  });
});

describe('a load on the tow', () => {
  it('turns round forward only, the load behind it clear of the wall and never folded', async () => {
    const ctx = load([], [{ x: 126, z: -98, hw: 1, hd: 12 }]);
    runInCtx(ctx, `var OUT = null; keloNextFrame = async () => {}; rigPlanTo(ME, { x: 100, z: -98, h: Math.PI / 2, l: Math.PI / 2 }, [{ x: 95, z: -74, h: -Math.PI / 2, run: 8 }], { load: LOAD, deep: true }).then(p => { OUT = p; });`);
    for (let i = 0; i < 200 && !runInCtx(ctx, 'OUT'); i++) await new Promise(r => setTimeout(r, 5));
    const r = get(ctx, `if (!OUT) return null; const fit = rigFit(ME, LOAD, (x, z) => worldObstacles.some(o => obstacleProbe(o, x, z).d < 0.05), []);
      return { hits: OUT.reduce((a, q) => a + fit(q), 0), rev: OUT.some(q => q.rev), end: OUT[OUT.length - 1], swing: Math.max(...OUT.map(q => Math.abs(manWrap(q.h - q.l)))) };`);
    assert.ok(r, 'a way round'); assert.equal(r.hits, 0); assert.equal(r.rev, false);
    assert.ok(Math.hypot(r.end.x - 95, r.end.z + 74) < 0.05, 'dead on the mark');
    assert.ok(r.swing < 0.651, 'within the wheel-lift\'s 37 degrees: ' + r.swing);
    assert.ok(Math.abs(wrap(r.end.l - r.end.h)) < 0.25, 'the load nearly in line after the straight run in');
  });
  it('the truck backs up dead straight to what it lifts', async () => {
    const ctx = load();
    runInCtx(ctx, `var OUT = null; keloNextFrame = async () => {}; rigPlanTo(ME, { x: 100, z: -98, h: Math.PI / 2 }, [{ x: 130, z: -90, h: -Math.PI / 2, back: 8 }], { deep: true }).then(p => { OUT = p; });`);
    for (let i = 0; i < 200 && !runInCtx(ctx, 'OUT'); i++) await new Promise(r => setTimeout(r, 5));
    const r = get(ctx, 'return OUT;'), last = r.slice(-10), end = r[r.length - 1];
    assert.ok(last.every(q => q.rev && Math.abs(wrap(q.h + Math.PI / 2)) < 0.02), 'straight back');
    assert.ok(Math.hypot(end.x - 130, end.z + 90) < 0.05);
  });
});

describe('js/manoeuvre.js', () => {
  it('the distance map takes each cell once: no more taken than the limit, no distance queued twice (BUG-124)', () => {
    const r = get(load(), `const none = new Uint8Array(PATH_COLS * PATH_ROWS); let n = 0; const base = manDistCells;
      manDistCells = (S, k) => { const l = S.left, r = base(S, k); n += l - Math.max(0, S.left); return r; };
      const d = manDistMap({ x: 0, z: -50 }, none, null); manDistCells = base;
      return { taken: n, reached: d.reduce((a, v) => a + (Number.isFinite(v) ? 1 : 0), 0), max: MAN_DIST_CELLS };`);
    assert.ok(r.taken <= r.max + 1);
    assert.ok(r.reached >= r.max, `${r.reached} cells reached with ${r.taken} taken`);
  });
  it('a turn onto a route along a wall ends beside the wall, not in it', () => {
    const r = get(load([[-40, -60, 40, -56]]), `const P = { x: 10, z: -55, h: -Math.PI / 2 }, q = manRouteOpen(P, { x: 30, z: -48 }, Object.assign({}, ME, { len: 7.5, half: 1.35 }));
      return { z: q.z, x: q.x };`);
    assert.ok(r.z > -54.7 && r.z <= -53, 'moved off the wall: ' + r.z); assert.ok(Math.abs(r.x - 10) < 1e-6);
  });
});

describe('places to park', () => {
  it('no trailer row on the post office\'s pickup table or in the lake, no low-loader inside the VS-3 bay', () => {
    const slots = eval(src('trips.js').match(/const TRAILER_SLOTS = (.*);/)[1]), park = eval(src('lowloader.js').match(/const LL_PARK = (\[\[.*?\]\])/)[1]);
    assert.equal(new Set(slots.map(String)).size, 3);
    slots.forEach(([x, z]) => { if (z > 0) assert.ok(x - 8 - 3.6 > 29.5, `room for the truck in front of (${x}, ${z}) before the water at x 29.5`); });
    park.forEach(([x, z]) => assert.ok(x + 6.2 < 32.9 || x - 18.9 > 49.2 || z < -88, `(${x}, ${z}) clear of the bay, x 32.9 to 49.2`));
  });
});

describe('a planned path held up on the way', () => {
  it('waits with the truck at a shut door, and goes on from there without a jump when it opens', () => {
    const ctx = load(), sc = src('scene.js');
    runInCtx(ctx, sc.slice(sc.indexOf('const keloLastSteps'), sc.indexOf('// Run the steps this frame owes')));
    const r = get(ctx, `keloSim = { walking: false }; arrivalRadius = () => 0.1; shut = false;
      wsDoorKeloStepBlocked = () => shut;
      keloLocomote = (d, dt) => { const P = manPose(dt), p = state.botPos, x = p.x, z = p.z; p.x = P.x; p.z = P.z; const l = Math.hypot(p.x - x, p.z - z) || 1e-9; return [(p.x - x) / l, (p.z - z) / l, l]; };
      state.riding = 'w'; state.ridingMode = 'land'; state.ridingSpeed = 1.9; state.botPos = { x: 0, z: -50 }; state.targetPos = { x: 30, z: -50 };
      Object.assign(manState, { traj: Array.from({ length: 61 }, (_, i) => ({ x: i / 2, z: -50, h: Math.PI / 2, rev: false })), i: 0, s: 0, v: 0, pause: 0, rider: 'w' });
      let big = 0, held = 0;
      for (let i = 0; i < 400; i++) { shut = i > 150 && i < 250; const x = state.botPos.x; keloWalkStep(1 / 60, i / 60); const d = Math.abs(state.botPos.x - x); big = Math.max(big, d); if (shut && d < 1e-9) held++; }
      return { big, held, x: state.botPos.x };`);
    assert.equal(r.held, 99, 'stood still while the door was shut');
    assert.ok(r.big < 0.1, 'no jump when it opened: ' + r.big);
    assert.ok(r.x > 5, 'and drove on');
  });
});
