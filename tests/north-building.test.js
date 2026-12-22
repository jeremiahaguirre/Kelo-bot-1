'use strict';

// Layout step 2 (Jeremiah, 2026-12-08: real sizes): the north building across the forklift road. Its aisles
// are 3.5 m (5.6 units) clear, its south door is straight across the road from the hangar's rear door, it
// stands clear of the road, and every P/D point is inside it, beside an aisle, a pallet's length from the walls.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building (layout step 2)', () => {
  it('aisles 5.6 units, the south door on the rear door\'s line, clear of the road, P/D points inside beside an aisle (the lift\'s on its cab)', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const B = NORTH_BUILDING, H = WORKSHOP_HANGAR, R = WORKSHOP_LAND.road;
      const pd = northBuildingPD();
      const inside = p => p.key === 'A3' ? p.x > B.bay.x0 + 1.2 && p.x < B.bay.x1 - 1.2 && p.z - 0.96 > B.bay.z0 + 1.2 && p.z + 0.96 < B.bay.z1 : Math.abs(p.x) < B.w / 2 - 1.2 && Math.abs(p.z) < B.d / 2 - 1.2;
      const byAisle = p => p.key === 'lift' ? Math.abs(p.x - B.lift.x) < B.lift.w / 2 && Math.abs(p.z - B.lift.z) < B.lift.d / 2 : B.aisles.some(a => Math.abs(p.x - a.x) < a.w / 2 + 2.0 && Math.abs(p.z - a.z) < a.d / 2 + 2.0);
      return JSON.stringify({
        aisles: B.aisles.map(a => Math.min(a.w, a.d)),
        doorLine: [B.x + B.doors.south.x, H.x + H.rearDoor.x],
        southWall: B.z + B.d / 2, roadMinZ: R.minZ,
        pd: pd.length, allInside: pd.every(inside), allByAisle: pd.every(byAisle),
        keys: pd.map(p => p.key), onLand: inWorkshopSite(B.x, B.z) && inWorkshopSite(B.x + B.w / 2 + 1, B.z + B.doors.dock.z)
      });
    })()`));
    r.aisles.forEach(w => assert.ok(w >= 5.6 - 1e-9, `aisle ${w} units`));
    assert.ok(Math.abs(r.doorLine[0] - r.doorLine[1]) < 1e-6, 'south door across from the rear door');
    assert.ok(r.southWall <= r.roadMinZ + 1e-9, 'the building stands north of the road');
    assert.equal(r.pd, 21, 'one for each of 18 machines that take pallets, the lumber rack, the dock and the lift');
    assert.ok(r.allInside && r.allByAisle);
    assert.ok(r.keys.includes('dock') && r.keys.includes('lift'));
    assert.ok(r.onLand, 'on levelled land, and the dock apron too');
  });
});
