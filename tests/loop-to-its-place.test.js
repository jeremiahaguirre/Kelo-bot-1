'use strict';
// Past the route grid a machine turning round for a place close behind it comes out of its loop at the place, not beyond it (BUG-279, 288)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const end = target => { const { run } = loadBundle(); return JSON.parse(run(`(() => { worldObstacles.length = 0; drvOtherVehicles = () => []; rigGroundSteps = function* () { return {}; }; rigFit = () => () => 0; rigClear = () => () => true;
  state.targetPos = ${JSON.stringify(target)}; const me = { kind: 'pickup', len: 9, half: 1.7, turnR: 9, front: 4.5, rear: 4.5 };
  const r = manPlanJob({ x: -120, z: -60, h: Math.PI / 2 }, { x: -128, z: -60, h: -Math.PI / 2 }, me, { tol: 1.5, tolH: 0.45 }).step(Infinity), e = r.traj[r.traj.length - 1];
  return JSON.stringify([e.x, e.z]); })()`)); };
describe('a loop round to a place close behind', () => {
  it('ends at the place where that is where it is going', () => { const [x, z] = end({ x: -128, z: -60 }); assert.ok(Math.hypot(x + 128, z + 60) < 1.5, `it ends at ${x}, ${z}`); });
  it('ends further along the way where the way goes on', () => { const [x, z] = end({ x: -220, z: -60 }); assert.ok(x < -134 && Math.abs(z + 60) < 1.5, `it ends at ${x}, ${z}`); });
});
