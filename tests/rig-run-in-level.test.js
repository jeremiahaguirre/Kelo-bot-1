'use strict';
// BUG-785: the loaded low-loader was sent to a place in the quarry whose straight run-in began up on the rock west of the pit, and dropped 2.2 u
// off it in one frame. js/lowloader.js llUnloadPoses, llRunLevel
const { describe, it } = require('node:test'), assert = require('node:assert/strict'), { loadBundle } = require('./bundle-sandbox');
const { run } = loadBundle();
const ask = body => JSON.parse(run(`(() => { const ll = { id: 'L', kind: 'lowloader', x: -45, z: -140, rotY: 0 }, v = { id: 'x', kind: 'excavator', x: 0, z: 0, rotY: 0 };
  state.vehicles = [ll, v]; worldObstacles = []; inTownNoVehicles = () => false; llOffRunway = () => true; llRunClear = () => true; llHighWith = () => 3;
  const heads = LL_TRANSPORT_HEADS, at = { x: -225.4, z: -225.4 }, H0 = getAnalyticalGroundHeight, poses = (H, foot = at) => { getAnalyticalGroundHeight = H; try { return llUnloadPoses(ll, foot, 6, heads, LL_RUN_IN, true, v); } finally { getAnalyticalGroundHeight = H0; } };
  return JSON.stringify((() => { ${body} })()); })()`));
describe('the run-in of a loaded rig', () => {
  it('never begins or ends on the rock: beyond the route grid only the headings whose run stays on the floor', () => {
    const r = ask(`const flat = poses(() => 0), rock = x => (x < -240 ? 12 : 0), cut = poses((x, z) => rock(x)); return [drvCell(-250, -225) < 0, flat.length, cut.length, cut.every(q => [q.w.x, q.d.x, q.d.x + Math.cos(q.h) * LL_NOSE].every(x => x > -241)), cut.some(q => Math.abs(q.h - Math.PI / 2) < 0.01 || Math.abs(q.h + Math.PI / 2) < 0.01)];`);
    assert.equal(r[0], true); assert.equal(r[1], 8); assert.ok(r[2] > 0 && r[2] < 8, `${r[2]} headings left`); assert.equal(r[3], true); assert.equal(r[4], true);
  });
  it('a step anywhere across it shuts it, a slope he drives does not', () => {
    const r = ask(`const at0 = { x: -225, z: -225 }, run = H => { getAnalyticalGroundHeight = H; try { return llRunLevel(at0, 0, 58); } finally { getAnalyticalGroundHeight = H0; } };
      return [run(x => (x > -200 ? 1.5 : 0)), run((x, z) => (z > -224 ? 1.5 : 0)), run(x => x * 0.12), run((x, z) => (z > -220 ? 9 : 0))];`);
    assert.deepEqual(r, [false, false, true, true]);
  });
});
