'use strict';
// BUG-481: a truck in the Workshop hangar's mouth stood 12 cm down in the drawn floor: its wheels knew the ground and the roads only
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('what wheels stand on by the buildings (js/vehicles.js wheelFloorAt)', () => {
  it('the hangar floor, its apron and the north halls are their floor; elsewhere the ground', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`getIslandGroundHeight = () => 0.05; roadSurfaceTopAt = () => null;
      const H = WORKSHOP_HANGAR, F = H.z + H.d / 2, N = NORTH_HANGAR;
      JSON.stringify({ hangar: wheelFloorAt(H.x, H.z), sill: wheelFloorAt(H.x, F + 0.5), apron: wheelFloorAt(H.x, F + 4), hall: wheelFloorAt(N.x, N.z), field: wheelFloorAt(H.x, F + 30), slab: workshopSlabTopAt(H.x, F + 4) })`));
    assert.ok(Math.abs(r.hangar - 0.17) < 1e-9 && Math.abs(r.sill - 0.17) < 1e-9 && Math.abs(r.hall - 0.17) < 1e-9, JSON.stringify(r));
    assert.ok(r.apron > 0.1 && r.apron === r.slab, JSON.stringify(r)); assert.equal(r.field, 0.05);
  });
  it("the quarry's weighbridge lies flush in the level yard, clear of the bank, and wheels and he stand on its deck (BUG-558: they went through it)", () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { Object.assign(quarryState(), { stage: 5, face: 4, benches: 3, shifts: 12 });   // (worked: the yard round it stripped)
      const W = SITE.quarry.weighbridge, y = getAnalyticalGroundHeight(W.x, W.z), g = []; quarryScale = { x: W.x, z: W.z, y };
      for (let x = -3; x <= 3; x += 1) for (let z = -15; z <= 15; z += 1) g.push(getAnalyticalGroundHeight(W.x + x, W.z + z) - y);
      return JSON.stringify({ bank: Math.max(...[-20, -18, 18, 22, 25, 28, 31].map(z => Math.abs(getAnalyticalGroundHeight(W.x, W.z + z + 1) - getAnalyticalGroundHeight(W.x, W.z + z - 1)) / 2)), lo: Math.min(...g), hi: Math.max(...g), deck: wheelFloorAt(W.x + 1.8, W.z - 10) - y, he: keloFloorAt(W.x, W.z) - y, rim: wheelFloorAt(W.x + 2.7, W.z) - y, off: wheelFloorAt(W.x + 6, W.z) - y }); })()`));
    assert.ok(r.lo > -0.005 && r.hi < 0.005, 'level under all of it: ' + JSON.stringify(r)); assert.ok(r.bank < 0.2, 'no steep edge at its ends: ' + JSON.stringify(r));
    assert.ok(r.deck > 0.02 && r.deck < 0.08 && Math.abs(r.he - r.deck) < 1e-6, JSON.stringify(r)); assert.ok(r.rim < r.deck && r.rim >= 0 && Math.abs(r.off) < 0.005, JSON.stringify(r));
  });
});
