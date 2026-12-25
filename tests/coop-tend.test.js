'use strict';
// What he does for the hens in the coop (js/farmcoop.js): the turn comes every other day, an old save without it loads and gets it, the follow camera keeps inside the walls, and the hens leave the nests clear of him
const { describe, it } = require('node:test'); const assert = require('node:assert/strict');
const { ctx, run } = require('./bundle-sandbox.js').loadBundle(); ctx.THREE = require('three');
const r = JSON.parse(run(`(() => { const X = { flock: { n: 24 } }; let day = 10; farm2State = () => X; farmDayNow = () => day; const o = {}; o.old = farmCoopTendDue(); X.coopTend = 10; o.done = farmCoopTendDue(); day = 11.9; o.next = farmCoopTendDue(); day = 12; o.due = farmCoopTendDue();
  farmSite = () => ({ id: 'east' }); farmInFlip = () => 1; farmInAt = (k, x, z) => ({ x: x * FARM_U, z: z * FARM_U }); farmInLocal = (k, p, q) => { q.x = p.x / FARM_U; q.z = p.z / FARM_U; return q; }; farmCoopMade = () => ({ position: { x: 0, y: 1, z: 0 } });
  o.box = farmCoopViewBox({ x: 0, y: 2, z: 0 }); o.out = farmCoopViewBox({ x: 0, y: 2, z: 4 }); o.above = farmCoopViewBox({ x: 0, y: 9, z: 0 }); farmBarnSolidsHave = () => null; farm2V.sprites.clear();
  hens.him = null; o.land = henLand({}, HENS.nest.from, -0.5); hens.him = { x: HENS.nest.from, z: -0.5 }; o.side = henLand({}, HENS.nest.from, -0.5); o.acts = [KELO_ACTS.workLow, KELO_ACTS.workMid].every(Boolean); return JSON.stringify(o); })()`));
describe('the coop tended', () => {
  it('every other day, and at once in a save that never did it', () => assert.deepEqual([r.old, r.done, r.next, r.due], [true, false, false, true]));
  it('the camera has a room in the coop, none outside or on its roof', () => { assert.ok(r.box.x1 - r.box.x0 < 6 * 1.6 && r.box.y1 > r.box.y0 + 2.5); assert.equal(r.out, null); assert.equal(r.above, null); });
  it('a hen comes down before her own nest, but never through him', () => { assert.ok(Math.abs(r.land.x + 2.02) < 0.01); assert.equal(r.side, null); });
  it('he bends for the low things', () => assert.ok(r.acts));
});
