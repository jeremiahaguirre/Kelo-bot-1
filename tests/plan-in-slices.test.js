'use strict';
// A long truck's turn is planned a slice a frame, the ground there and the curves it begins with as well (they were 113 to 201 ms of
// one frame, js/rigplan.js rigBeginSteps, rigGroundSteps): the same plan as in one piece, and the same as before they were cut up
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const SETUP = `
  const V = { id: 'dt', name: 'A dump truck', kind: 'dumptruck', x: 0, z: 0, rotY: 0 }; state.vehicles = [V]; state.riding = 'dt'; state.targetPos = { x: -400, z: -60 };
  vehicleMeshes.dt = { parent: {}, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 } };
  const me = drvDims.dt = { v: V, kind: 'dumptruck', len: 15.3, wid: 4, half: 2, tracked: false, turnR: 9.49, cx: -1.88 };
  drvTerrain = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvTerrainWide = () => new Uint8Array(PATH_COLS * PATH_ROWS); drvOffGridGrade = () => false; drvInTown = () => false; inTownNoVehicles = () => false; drvTownKeepOut = () => null; drvOtherVehicles = () => [];
  worldObstacles = [[-120, -60, 6, 0.5], [-131, -78, 0.4, 9], [-100, -82, 5, 5], [-112, -40, 9, 0.5], [-152, -48, 3, 3]].map(([x, z, hw, hd]) => ({ x, z, hw, hd, r: Math.hypot(hw, hd) }));
  const STARTS = [[-105, -70, 0], [-105, -70, 1.6], [-105, -70, 3.1], [-118, -66, -1.6], [-124, -50, 1.5], [-140, -75, 0.4], [-110, -52, 3], [-125, -90, 2.4]];
  let T = 0; const tick = d => { performance.now = () => (T += d); };
  const sum = p => p && [p.length, ...[p[p.length >> 1], p[p.length - 1]].flatMap(q => [q.x, q.z, q.h].map(v => +v.toFixed(3))), p.filter(q => q.rev).length];
  const plan = (s, opts, ms, slow) => { tick(slow ? 0.01 : 0); const job = manPlanJob({ x: s[0], z: s[1], h: s[2] }, { x: -138, z: -60, h: -Math.PI / 2 }, me, opts); let n = 0, r; do { r = job.step(ms); n++; } while (!r.done && n < 1e6); return { p: sum(r.traj), n }; };
`;
const get = code => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${SETUP} ${code} })()`)); };
describe('a turn planned in slices', () => {
  it('is the turn planned in one piece', () => {
    const r = get(`return JSON.stringify(STARTS.flatMap(s => [{ tol: 1.5, tolH: 0.45 }, { tol: 1.2, tolH: 0.25, rig: true, fine: true }].map(o => [plan(s, o, Infinity), plan(s, o, 0.3, true), plan(s, o, 2, true)])));`);
    let many = 0;
    for (const [one, small, big] of r) { assert.equal(one.n, 1); assert.deepEqual(small.p, one.p); assert.deepEqual(big.p, one.p); if (small.n > 10) many++; }
    assert.ok(many >= 8, many + ' of 16 took more than ten slices'); assert.ok(r.filter(q => q[0].p).length >= 12, 'most starts have a way');
  });
  it('the ground is the same, cell by cell', () => {
    const r = get(`const a = rigGround(me, { x: -105, z: -70 }, { x: -138, z: -60 }, [], RIG_FINE); tick(0.01); const slice = { until: 0 }, G = rigGroundSteps(me, { x: -105, z: -70 }, { x: -138, z: -60 }, [], RIG_FINE, slice); let q, n = 0; do { slice.until = T + 0.05; q = G.next(); n++; } while (!q.done);
      let bad = 0, solid = 0; for (let x = -170; x < -75; x += 0.25) for (let z = -115; z < -30; z += 0.25) { const v = a(x, z); if (v) solid++; if (v !== q.value(x, z)) bad++; } return JSON.stringify({ n, bad, solid });`);
    assert.equal(r.bad, 0); assert.ok(r.n > 10 && r.solid > 1000, JSON.stringify(r));
  });
  it('and it is the plan from before', () => {
    const r = get(`return JSON.stringify(STARTS.map(s => plan(s, { tol: 1.5, tolH: 0.45 }, Infinity).p));`);
    assert.deepEqual(r, BEFORE);
    assert.deepEqual(get(`return JSON.stringify(STARTS.map(s => plan(s, { tol: 1.2, tolH: 0.25, rig: true, fine: true }, Infinity).p));`), BEFORE_CLOSE);
  });
});
// (made with the code of 7abd39c6, where all of it was one piece)
const BEFORE = [[39, -117.59, -55.38, -1.507, -137.955, -58.823, -1.855, 0], [75, -111.231, -52.27, -1.796, -146, -60, -1.571, 0], [51, -117.043, -71.002, 4.891, -138, -60, 4.712, 9], [31, -132.618, -62.889, -1.34, -146, -60, -1.571, 0], [71, -105.558, -64.302, 3.881, -138, -60, 4.712, 1], [27, -143.375, -63.477, -0.97, -154, -60, -1.571, 0], [46, -120.312, -70.303, 4.718, -138, -60, 4.712, 0], [89, -146.94, -91.609, 5.673, -174, -60, 4.712, 0]],
  BEFORE_CLOSE = [[44, -119.172, -54.035, -1.623, -138, -60, -1.571, 0], [71, -105.629, -51.006, -1.435, -138, -60, -1.571, 5], [46, -119.279, -69.397, 5.239, -138, -60, 4.712, 6], [20, -128.773, -64.044, -1.252, -138.109, -60.787, -1.368, 0], [62, -111.504, -66.746, 4.124, -138, -60, 4.712, 0], [20, -138.073, -64.483, -0.295, -139.011, -60.621, -1.339, 3], [45, -119.122, -68.225, 4.781, -138, -60, 4.712, 0], [57, -116.281, -75.328, -0.624, -138, -60, -1.571, 3]];
describe('the grid he looks for his way on', () => {
  it('has the same cells shut as when every cell round each thing is asked for its distance', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { worldObstacles = [];
      for (let i = 0; i < 40; i++) { const hw = 0.3 + i * 0.6, hd = 0.3 + (i % 5), x = PATH_MIN_X + 10 + i * 31 % 120, z = PATH_MIN_Z + 10 + i * 47 % 200; worldObstacles.push(i % 4 ? { x, z, hw, hd, rot: i * 0.37, r: Math.hypot(hw, hd), overhead: i % 3 === 0 } : { x, z, r: 1 + i / 20, overhead: true }); }
      pathByTheBridge = () => true; railBridgeColliderOnTop = () => false; const R = KELO_RADIUS + PATH_MARGIN, to = { x: 1e4, z: 1e4 }; let bad = 0, shut = 0;
      const g = pathBlockedGrid(to); for (let i = 0; i < g.length; i++) { const x = PATH_MIN_X + (i % PATH_COLS + 0.5) * PATH_CELL, z = PATH_MIN_Z + (Math.floor(i / PATH_COLS) + 0.5) * PATH_CELL, v = worldObstacles.some(o => obstacleProbe(o, x, z).d < R) ? 1 : 0; shut += v; if (v !== g[i]) bad++; }
      return JSON.stringify({ bad, shut }); })()`));
    assert.equal(r.bad, 0); assert.ok(r.shut > 3000, r.shut + ' shut');
  });
});
