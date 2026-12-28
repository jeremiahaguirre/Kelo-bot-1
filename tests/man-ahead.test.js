'use strict';
// BUG-595: the way along a road past the grid's edge begins where the machine stands. The direction to that point is any direction: no turn is planned for it
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const plan = (len, half) => { const { run } = loadBundle(); return JSON.parse(run(`(() => { worldObstacles.length = 0; drvOtherVehicles = () => []; state.botRotY = 0; let n = 0;
  drvRiding = () => ({ kind: 'truck', len: ${len}, half: ${half}, cx: 0, turnR: ${len * 0.62}, v: { id: 't' } }); manParkingBays = () => []; inParkingArea = () => false; manStart = () => { n++; return true; };
  const at = { x: 0, z: 0 }, go = r => { n = 0; manState.traj = null; manState.tried = null; manConsider(at, r, r[r.length - 1]); return n; };
  return JSON.stringify([go([{ x: 0.02, z: 0 }, { x: 0, z: 60 }]), go([{ x: 0, z: 0 }, { x: -0.4, z: -0.1 }, { x: 0, z: 60 }]), go([{ x: 0.02, z: 0 }, { x: 0, z: -60 }]), go([{ x: 60, z: 0 }]), go([{ x: 0, z: 60 }])]); })()`)); };
it('a way that begins under it and goes straight on is no turn; one that goes back or to the side still is', () => {
  assert.deepEqual(plan(3.75, 0.5), [0, 0, 1, 1, 0]); assert.deepEqual(plan(9, 2), [0, 0, 1, 1, 0]);
});
