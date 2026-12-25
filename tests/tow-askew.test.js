'use strict';
// Where there is no room straight behind a broken machine the tow truck stands a little askew, about the end it takes hold of
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./bundle-sandbox').loadBundle();
describe('the tow truck in a narrow place', () => {
  const ends = fit => run(`(async () => { const keep = [parkBody, drvSize, manHardGrid, rigGround, rigFit, drvOtherVehicles, rigRouteAs];
    const v = { id: 'v', kind: 'pickup', name: 'A pickup truck', x: 40, z: -100, rotY: 0 }, tow = { id: 't', kind: 'wrecker', name: 'A tow truck', x: 0, z: 0, rotY: 0 };
    parkBody = q => ({ cx: 0, len: q.id === 'v' ? 9 : 16, half: 2 }); drvSize = q => ({ cx: 0, len: 9, half: 2, turnR: 10 }); manHardGrid = () => null; rigGround = () => null; drvOtherVehicles = () => []; rigRouteAs = () => null;
    rigFit = () => ${fit};
    try { const E = await maintTowEnds(v, tow, { x: 0, z: -100 }, true); return JSON.stringify(E.map(e => ({ rear: e.rear, x: e.spot.x, z: e.spot.z, face: e.faceA, d: e.askew || 0, score: e.score, goal: e.opts.rig.goals[0].h - Math.PI / 2 }))); }
    finally { [parkBody, drvSize, manHardGrid, rigGround, rigFit, drvOtherVehicles, rigRouteAs] = keep; } })()`).then(JSON.parse);
  it('stands straight in line where it fits', async () => { for (const e of await ends('q => 0')) { assert.equal(e.d, 0); assert.ok(e.score < 5000); } });
  it('is turned about the end it takes hold of where it does not, and no more than the hook-up allows', async () => {
    for (const e of await ends('q => (Math.abs(q.z + 100) < 0.5 ? 3 : 0)')) {
      assert.ok(Math.abs(e.d) > 0 && Math.abs(e.d) < run('MAINT_REACH_TURN')); assert.ok(Math.abs(e.goal - e.face) < 1e-9); assert.ok(e.score < 5000);
      const gap = Math.hypot(e.x - Math.cos(e.face) * 8 - 40, e.z + Math.sin(e.face) * 8 + 100);   // its back, to the pickup's middle
      assert.ok(Math.abs(gap - 4.5 - run('MAINT_LIFT_GAP')) < 0.01, 'its back is ' + gap);
    }
  });
  it('nowhere any room: the straight place, marked as without room', async () => { for (const e of await ends('q => 9')) { assert.equal(e.d, 0); assert.ok(e.score >= 5000); } });
});
