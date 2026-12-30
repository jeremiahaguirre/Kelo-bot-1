'use strict';
// BUG-588: a low-loader in a blind lane goes back along its tracks to where it can turn, plans over what stands there now, and never blocks a road job
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const play = body => { const { run } = loadBundle(); return run(`(async () => { ${body} })()`).then(r => JSON.parse(JSON.stringify(r))); };
const RIG = `const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader', x: 0, z: 0, rotY: 0 }, U = { llArtic: 0 }; vehicleMeshes.rig = { userData: U }; worldObstacles.length = 0;
  drvBadGround = () => false; drvOffGridGrade = () => false; drvInTown = () => false; llDrawnNear = () => false;`;
describe('a low-loader that has no way on ahead', () => {
  it('knows its tracks, and goes straight on back from where they begin', async () => {
    const r = await play(`${RIG} state.botPos = { x: 3, z: 0 }; state.botRotY = Math.PI / 2; const A = LL_KINGPIN * LL_U - 14; U.llAxle = { x: 3 + A, z: 0 };
      drvState.articTrail = Object.assign([0, 1, 2, 3].map(x => ({ x, z: 0, h: Math.PI / 2, ax: x + A, az: 0 })), { id: 'rig' });
      const W = articTracks(V, 30), e = W[W.length - 1]; return [W.length, e.d, e.x, e.ax - e.x, W.every((q, i) => !i || q.d > W[i - 1].d)];`);
    assert.ok(r[0] > 20); assert.ok(r[1] >= 30, `back ${r[1]}`); assert.ok(Math.abs(r[2] + r[1] - 3) < 0.01); assert.ok(Math.abs(r[3] + 14.96) < 0.01); assert.equal(r[4], true);
  });
  it('from a blind lane, open to one side at its mouth, it backs to where there is a way, not further than its tail has room', async () => {
    const r = await play(`${RIG} const box = (a, b, c, d) => worldObstacles.push({ x: (a + b) / 2, z: (c + d) / 2, hw: (b - a) / 2, hd: (d - c) / 2, rot: 0, building: true });
      box(36, 80, -40, -6); box(0, 80, 6, 40); box(80, 84, -40, 40); state.riding = 'rig'; state.botPos = { x: 40, z: 0 }; state.botRotY = Math.PI / 2; U.llAxle = { x: 40 + LL_KINGPIN * LL_U - (LL_KINGPIN - LL_AXLE) * LL_U, z: 0 };
      findPath = () => { currentPathPartial = true; return [{ x: 39, z: 0 }]; }; drvState.articTrail = null; let by = 0; tripReverse = async (v, to, s, own, way) => { by = 40 - (way ? way.at(1).x : to.x); return true; }; requestAnimationFrame = f => setTimeout(f, 0);
      const w = await articWholeWay(V, LL_ARTIC, { x: -90, z: 0 }, Math.PI); return [Boolean(w && w.length), by];`);
    assert.equal(r[0], true, 'a way, though the route planner gets only part of it'); assert.ok(r[1] >= 4 && r[1] <= 40, `back by ${r[1]}`);
  });
  it('the road shut by what shuts it from everywhere: one look says so, not one for every step back (BUG-657)', async () => {
    const r = await play(`${RIG} const box = (a, b, c, d) => worldObstacles.push({ x: (a + b) / 2, z: (c + d) / 2, hw: (b - a) / 2, hd: (d - c) / 2, rot: 0, building: true });
      box(-70, -66, -400, 400); state.riding = 'rig'; state.botPos = { x: 40, z: 0 }; state.botRotY = Math.PI / 2; U.llAxle = { x: 40 + LL_KINGPIN * LL_U - (LL_KINGPIN - LL_AXLE) * LL_U, z: 0 };
      findPath = () => { currentPathPartial = true; return [{ x: 39, z: 0 }]; }; drvState.articTrail = null; tripReverse = async () => true; requestAnimationFrame = f => setTimeout(f, 0);
      const j = articWayJob; let n = 0; articWayJob = function* (...a) { n++; return yield* j(...a); };
      const w = await articWholeWay(V, LL_ARTIC, { x: -120, z: 0 }, Math.PI); return [w === null || !w.length, n];`);
    assert.equal(r[0], true); assert.equal(r[1], 1, `looks: ${r[1]}`);
  });
  it('a way over ground that has changed since is planned anew, and none that keeps changing is taken', async () => {
    const r = await play(`${RIG} let n = 0, same = [false, false, true]; articLookAlong = async () => same[n - 1] !== undefined ? same[n - 1] : false; const plan = function* () { n++; return [{ x: n, z: 0 }]; };
      const a = await articWayLooked(plan), at = n; n = 10; const b = await articWayLooked(plan); return [a[0].x, at, b.length, n - 10, LL_LOOKS_AGAIN];`);
    assert.deepEqual(r.slice(0, 3), [3, 3, 0]); assert.equal(r[3], r[4]);
  });
  it('stands clear only off every road and away from the works', async () => {
    const r = await play(`${RIG} drvRoads = () => []; state.worldEdits = [{ id: 'r', type: 'road', x: 0, z: 0, toX: 40, toZ: 0, width: 5.6 }];
      return [llStandsClear(V, 20, 6, 0), llStandsClear(V, 20, 40, 0), llStandsClear(V, 60, 0, Math.PI / 2)];`);
    assert.deepEqual(r, [false, true, false]);
  });
});
describe('a road job held by another of his machines', () => {
  const HELD = `const a = { id: 'mix', name: 'A concrete mixer truck', kind: 'mixer', x: 0, z: 0 }, b = { id: 'doz', name: 'A bulldozer', kind: 'dozer', x: 9, z: 0 }; state.vehicles = [a, b]; const went = [];
    rwHeldBy = v => (b.x < 20 ? b : null); homeBayFor = () => ({ x: 90, z: 0, rotY: 0 });
    driveVehicle = async (v, to) => { went.push(v.id); if (v === a && b.x < 20) return false; if (v === b && STUCK) return false; v.x = to.x; v.z = to.z; return true; };`;
  it('that one goes home first, then once more', async () => {
    assert.deepEqual(await play(`const STUCK = false; ${HELD} return [await rwDrive(a, { x: 50, z: 0 }, 'x'), went];`), [true, ['mix', 'doz', 'mix']]);
  });
  it('and where that one can not go either it is left at one try, not for ever', async () => {
    assert.deepEqual(await play(`const STUCK = true; ${HELD} return [await rwDrive(a, { x: 50, z: 0 }, 'x'), went];`), [false, ['mix', 'doz']]);
  });
});
describe('sent to a place it can\'t stand on (BUG-751)', () => {
  // a building over the goal, x 90 to 130: no pose of the rig ends there
  const go = (goal, room) => { const { run } = require('./bundle-sandbox').loadBundle(); return JSON.parse(run(`(() => { const V = { id: 'rig', kind: 'lowloader', name: 'A low-loader' }, from = { x: 0, z: 0, h: Math.PI / 2 }, room = ${room}; drvRoads = () => null; let n = 0, q;
    const j = articWayJob(V, LL_ARTIC, from, ${JSON.stringify(goal)}, [{ x: 100, z: 0 }], room); do { q = j.next(); n++; } while (!q.done); const w = q.value, e = w[w.length - 1]; return JSON.stringify({ n, len: w.length, beside: w.beside, end: e && [e.x, e.z], last: e && e.last }); })()`)); };
  const wall = '(x, z) => (x > 90 && x < 130 && Math.abs(z) < 60 ? 0 : 2)';
  it('it goes as near as it can stand, and finds that at once', () => {
    const r = go({ x: 92, z: 0, beside: 10, taken: true }, wall);
    assert.ok(r.len && r.beside <= 10 && r.end[0] <= 90 && r.last === true, JSON.stringify(r)); assert.ok(r.n < 60000, `${r.n} looks`);
  });
  it('further in than it may stand beside: none', () => assert.equal(go({ x: 108, z: 0, beside: 10, taken: true }, '(x, z) => (Math.abs(x) < 70 && Math.abs(z) < 40 ? 2 : 0)').len, 0));
  it('a free place is driven to itself', () => { const r = go({ x: 80, z: 0, beside: 10, taken: false }, wall); assert.ok(r.len && r.beside === undefined && Math.abs(r.end[0] - 80) < 1.5, JSON.stringify(r)); });
});
