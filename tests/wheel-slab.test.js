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
});
