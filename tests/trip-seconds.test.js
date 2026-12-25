'use strict';
// The dump truck lost its seconds in the north yard: long legs of a turn at a crawl, and 12 s of planning and shuffling 2.5 u from its place.
// And the abutments under the rail bridge, which neither its plans nor the last check knew: its side went 27 cm into one
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const SETUP = `
  const V = { id: 'dt', name: 'A dump truck', kind: 'dumptruck', x: 0, z: 0, rotY: 0 }; state.vehicles = [V]; state.riding = 'dt'; state.ridingMode = 'land'; state.targetPos = { x: 0, z: 90 }; state.botPos = { x: 0, z: 0 };
  vehicleMeshes.dt = { parent: {}, position: { x: 0, y: 0, z: 0 }, rotation: { y: 0 }, userData: {} };
  const me = drvDims.dt = { v: V, kind: 'dumptruck', len: 11.66, wid: 5, half: 2.5, tracked: false, turnR: 7.23, cx: 0 };`;
const get = code => { const { run } = loadBundle(); return JSON.parse(run(`(() => { ${SETUP} ${code} })()`)); };
describe('a turn of several legs', () => {
  it('goes its long legs at the pace of a loop, its short ones and a parking bay as slowly as before', () => {
    const r = get(`vsAheadCap = () => Infinity; state.ridingSpeed = 1; const drive = (len, rev, close) => { const T = []; for (let i = 0; i <= len; i++) T.push({ x: 0, z: rev ? -i : i, h: 0, rev }); if (close) T.close = true;
        Object.assign(manState, { traj: T, i: 0, s: 0, v: 0, pause: 0, goal: null, rider: 'dt' }); let most = 0, end = null, n = 0; while (manState.traj && n++ < 9000) { const q = manPose(1 / 60); if (!q) break; most = Math.max(most, q.v); end = q; } return [+most.toFixed(2), end.z]; };
      return JSON.stringify({ on: drive(30, false), back: drive(30, true), short: drive(8, false), shortBack: drive(8, true), bay: drive(30, false, true) });`);
    assert.deepEqual(r, { on: [2.4, 30], back: [1.4, -30], short: [1.4, 8], shortBack: [0.9, -8], bay: [1.4, 30] });
  });
  it('is over a quarter of its length from a place that asks for no heading; a short machine at 2.4 u as before', () => {
    const r = get(`const long = driveNearUnposed(); me.len = 7; const short = driveNearUnposed(); me.len = 20; me.tracked = true; return JSON.stringify([long, short, driveNearUnposed()]);`);
    assert.ok(Math.abs(r[0] - 2.915) < 1e-6); assert.deepEqual(r.slice(1), [2.4, 2.4]);
    assert.ok(get(`me.len = 20; me.tracked = false; return JSON.stringify([driveNearUnposed()]);`)[0] < get(`return JSON.stringify([DRIVE_ARRIVE_TOLERANCE]);`)[0], 'a long one stops nearer than what counts as there');
  });
});
describe('under the rail bridge', () => {
  it('an abutment is in the way of who is on the ground, not of who is on the road over it', () => {
    const r = get(`laExpansionOn = () => true; worldObstacles = railBridgeUnderObstacles(); const f = railBridgeOpenings()[1][1], body = y => [{ x: f - 2, z: RAIL_BRIDGE.z, ux: 0, uz: 1, hl: 5.8, hw: 2.5, y0: y + 0.3, y1: y + 4 }];
      solid.pass = 9; rayFastBuild = () => {}; window.KELO_SOLID_OFF = false; vsTile = () => null; const top = railBridgeRawSurfaceAt(f + 0.4, RAIL_BRIDGE.z);
      return JSON.stringify({ ready: vsReady(), faces: vsFaces().length, low: vsInDrawn(body(0.1)).max, high: vsInDrawn(body(top)).max, clear: vsInDrawn([{ ...body(0.1)[0], x: f - 4 }]).max, cells: vsFaceCells().reduce((a, c) => a + c, 0), top });`);
    assert.ok(r.ready); assert.ok(r.faces >= 6, r.faces + ' faces'); assert.ok(r.top > 6, 'the road is over it: ' + r.top);
    assert.ok(r.low > 0.5, 'in it by ' + r.low); assert.equal(r.high, 0); assert.equal(r.clear, 0); assert.ok(r.cells > 40, r.cells + ' cells');
  });
});
describe('a tow with LA', () => {
  it('pulls on along the hall, clear of the railway, and says where the load then stands', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP} let asked = null, drove = null; const load = { hinge: 10.3, len: 7.47, half: 1.35 }, from = { x: 113.5, z: -123.8, h: Math.PI };
      rigGround = () => () => false; rigPlanTo = async (m, s, goals, o) => { if (goals[0].h !== Math.PI) return null; asked = { goals, load: o.load }; return [s, goals.slice().sort((a, b) => a.cost - b.cost)[0]]; }; rigFollow = async (v, path) => { drove = path; return true; };
      const to = { x: 112, z: -110 }, ok = await maintTowClear({ tow: V, v: { x: 110.2, z: -134 } }, to, load, from, me);
      const B = { broken: { towed: true, towedTo: { x: 110.2, z: -134 } }, x: 110.2, z: -134 }, door = { x: 86, z: -104 }, near = maintCrawlOk(B, door); B.broken.towedTo.lane = true;
      return JSON.stringify({ ok, to, load: asked.load === load, east: Math.max(...asked.goals.map(g => g.x)) + me.half, west: Math.min(...asked.goals.map(g => g.x)) - me.half, end: drove[1], near, lane: maintCrawlOk(B, door), spot: 0 }); })()`));
    assert.ok(r.ok && r.load); assert.deepEqual(r.to, { x: 110.2, z: -134, lane: true });
    assert.ok(r.east < 116 - 2.32 - 0.5, 'beside the train: ' + r.east); assert.ok(r.west > 106.8, 'beside the hall: ' + r.west); assert.ok(r.end.z < -135);
    assert.equal(r.near, false); assert.equal(r.lane, true);
  });
  it('better round behind the hall, a metre from any train, where a towed pickup may still drive to the door from; a long machine stays in the lane', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => { ${SETUP} const load = { hinge: 10.3, len: 7.47, half: 1.35 }, from = { x: 113.5, z: -123.8, h: Math.PI }; let asked = [];
      rigGround = () => () => false; rigPlanTo = async (m, s, goals) => { asked.push(goals); return [s, goals[0]]; }; rigFollow = async () => true;
      const T = { tow: V, v: { x: 106.7, z: -159 } }, to = { x: 112, z: -110 }; await maintTowClear(T, to, load, from, me);
      const B = { broken: { towed: true, towedTo: { x: to.x, z: to.z, lane: to.lane } }, x: to.x, z: to.z }, door = garageHallBays().find(b => b.key === 'g4').front, first = asked[0];
      asked = []; await maintTowClear(T, { x: 112, z: -110 }, { ...load, len: 14 }, from, me);
      return JSON.stringify({ east: Math.max(...first.map(g => g.x)) + load.hinge + load.len, h: first.map(g => g.h), south: Math.max(...first.map(g => g.z)) + me.half, crawl: maintCrawlOk(B, door), long: asked.map(g => g[0].h) }); })()`));
    assert.ok(r.east <= 116 - 2.32 - 1.05 - 1.6, 'its load a metre from the train, tail and all: ' + r.east); assert.ok(r.h.every(h => h === -Math.PI / 2)); assert.ok(r.south < -140, 'behind the hall: ' + r.south);
    assert.equal(r.crawl, true); assert.deepEqual(r.long, [Math.PI]);
  });
});
describe('the only way on leads by a place its front was stopped at', () => {
  it('those places are forgotten, twice a minute at most, and only when there are any', () => {
    const r = get(`let t = 1000; performance = { now: () => t }; drvState.backoffs = 0; const let0 = drvStuckLet(); drvState.stuckLet = null; drvStuckAt(3, 4); const had = drvStuckSpots().length, a = drvStuckLet(), left = drvStuckSpots().length;
      drvStuckAt(3, 4); const b = drvStuckLet(); drvStuckAt(3, 4); const c = drvStuckLet(); t += DRV_STUCK_MS + 1; drvStuckAt(3, 4); return JSON.stringify({ let0, had, a, left, b, c, later: drvStuckLet() });`);
    assert.deepEqual(r, { let0: false, had: 1, a: true, left: 0, b: true, c: false, later: true });
  });
});
