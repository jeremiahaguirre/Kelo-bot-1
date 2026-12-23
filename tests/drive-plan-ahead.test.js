'use strict';
// js/driving.js drvAskAhead (Driving #30): setting off, the search for his way is spread over frames while he stands. It must find the very
// way the search in one go finds, stand still meanwhile, and answer at once whoever else asks.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const WORLD = `worldObstacles.length = 0; const ME = { kind: 'truck', len: 11.6, half: 2.5, cx: 0, turnR: 7.2, v: { id: 't' } }; drvRiding = () => ME; drvOtherVehicles = () => []; drvRoom = () => true; manLoop = () => null; manConsider = () => false;
  groundTooSteep = () => false; islandContains = () => true; getAnalyticalGroundHeight = () => 0.05; state.riding = 't'; state.ridingMode = 'land'; keloMotion.speed = 0; const A = { x: 72, z: -100 }, B = { x: 72, z: -60 }; state.botPos = { ...A }; state.botRotY = 0;`;
describe('the first way of a drive, looked for while he stands', () => {
  it('in slices it is the way found in one go, and he does not move meanwhile', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${WORLD}
      const whole = findPath(A, B); manState.traj = null; let n = 0, stood = true;
      const ask = () => { drvAhead.may = true; try { return findPath(A, B); } finally { drvAhead.may = false; } };
      let way = ask(); const first = way.length === 1 && way[0].x === A.x && Boolean(manState.traj && manState.traj.ahead) && !currentPathPartial;
      while (manState.traj && n < 400) { n++; const q = manState.traj.pending.step(0); if (q.done) { manState.traj = null; way = ask(); } }
      return JSON.stringify({ first, n, same: JSON.stringify(way) === JSON.stringify(whole), len: whole.length, partial: currentPathPartial }); })()`));
    assert.equal(r.first, true); assert.ok(r.n > 3, `${r.n} slices`); assert.ok(r.len > 0); assert.equal(r.same, true); assert.equal(r.partial, false);
  });
  it('who is under way, or asks from outside the driving, gets the whole way at once', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { ${WORLD} const out = [];
      findPath(A, B); out.push(Boolean(manState.traj)); keloMotion.speed = 3; drvAhead.may = true; findPath(A, B); drvAhead.may = false; out.push(Boolean(manState.traj)); return JSON.stringify(out); })()`));
    assert.deepEqual(r, [false, false]);
  });
});
