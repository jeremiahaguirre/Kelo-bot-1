'use strict';

// The north building's lights while he drives the forklift in it (js/workshopnorth.js wnForkliftLampTick): the
// building's lamp (a real PointLight, wnLampAt) is on over the truck on its floor while the forklift is inside, and
// off again once it has left, unless his own visit holds it. Measured on the real built north building.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('north building: lights on while the forklift is inside', () => {
  it('the lamp is on over the truck inside, follows it, and goes off when it leaves', () => {
    const { run } = loadReal();
    const r = JSON.parse(run(`JSON.stringify((() => {
      const g = wnBuilt.north, B = NORTH_BUILDING, S = WORKSHOP_SITE, lamp = g.userData.lamp, out = [];
      const pd = northBuildingPD().find(p => p.key === 'A1');
      const at = (lx, lz, y) => { workshopTrip.forkliftPose = { x: B.x + lx - S.x, z: B.z + lz - S.z, ry: 0 }; workshopTrip.forkliftLeg = { y }; wnForkliftLampTick(); return { on: lamp.intensity > 0, x: +lamp.position.x.toFixed(2), z: +lamp.position.z.toFixed(2), y: +lamp.position.y.toFixed(2) }; };
      wnLampAt(null);
      out.push(at(pd.x, pd.z, undefined));
      out.push(at(pd.x - 3, pd.z - 2, undefined));
      out.push(at(0, B.d / 2 + 6, undefined));
      const up = at(0, 0, WORKSHOP_PAD_Y + B.floors[3]);
      wnJobTrip.active = true; wnLampAt(1, { x: 5, z: 5 });
      const held = at(0, B.d / 2 + 6, undefined);
      wnJobTrip.active = false;
      return { out, up, held, f1: B.floors[0], f4: B.floors[3], pd };
    })())`));
    const [a, b, c] = r.out;
    assert.ok(a.on && Math.abs(a.x - r.pd.x) < 0.01 && Math.abs(a.z - r.pd.z) < 0.01, 'on over the truck at P/D A1: ' + JSON.stringify(a));
    assert.ok(a.y > r.f1 && a.y < r.f1 + 5, 'on floor 1, under deck 2');
    assert.ok(b.on && Math.abs(b.x - (r.pd.x - 3)) < 0.01, 'it follows the truck');
    assert.equal(c.on, false, 'off once the forklift has left the building');
    assert.ok(r.up.on && r.up.y > r.f4, 'on floor 4 when the truck is up there: ' + JSON.stringify(r.up));
    assert.ok(r.held.on && r.held.x === 5, 'his own visit keeps the lamp where it put it');
  });
});
