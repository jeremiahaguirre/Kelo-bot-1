'use strict';
// The forklift's floor (js/forklift.js flOnFloor, flFloorRects) is the Workshop's areas inside the walls, the
// doorways and the paved ground outside. No floor rectangle but a doorway may cross a wall line of the shop, the
// wing or the hangar: the forklift road ran over the wing's back wall to the hangar's line and joined the wing's
// floor, and a planned run went through the wall (BUG-66)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('forklift floor: only doorways cross a wall', () => {
  it('no floor rectangle but a doorway crosses a wall line of the shop, the wing or the hangar', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      flFloorRects = null; flOnFloor({ x: 1e9, z: 1e9 });
      const S = WORKSHOP_SITE, b = wsWingBounds(), h = wsHangarLocal(), hd = WS_WING.doors.hangar, sd = WS_WING.doors.shop;
      const boxes = { shop: [-S.w / 2, S.w / 2, -S.d / 2, S.d / 2], wing: [b.x0, b.x1, b.z0, b.z1], hangar: [h.x0, h.x1, h.z0, h.z1] };
      // (a doorway: a rectangle that takes in the middle of a door opening)
      const doors = [[h.x1 - 0.2, hd.z], [sd.x, -S.d / 2], [h.doorX, h.z1], [WS_DOORS.vehicle.x, S.d / 2]];
      if (WORKSHOP_HANGAR.rearDoor) doors.push([h.doorX + WORKSHOP_HANGAR.rearDoor.x, h.z0]);
      const isDoor = q => doors.some(([x, z]) => x > q[0] && x < q[1] && z > q[2] && z < q[3]);
      const hits = [];
      flFloorRects.forEach((q, i) => {
        if (isDoor(q)) return;
        for (const [name, [x0, x1, z0, z1]] of Object.entries(boxes)) {
          for (const z of [z0, z1]) if (q[2] < z && z < q[3] && q[0] < x1 && q[1] > x0) hits.push({ i, name, wall: 'z ' + z.toFixed(2), q });
          for (const x of [x0, x1]) if (q[0] < x && x < q[1] && q[2] < z1 && q[3] > z0) hits.push({ i, name, wall: 'x ' + x.toFixed(2), q });
        }
      });
      // (the road still reaches the hangar's rear door, and east of the hangar runs behind the wing)
      const roadBehindWing = flOnFloor({ x: 0, z: b.z0 - FL_MARGIN - 0.3 }), inWingWall = flOnFloor({ x: 0, z: b.z0 - 0.2 }) || flOnFloor({ x: 0, z: b.z0 + 0.05 });
      return JSON.stringify({ hits, n: flFloorRects.length, roadBehindWing, inWingWall });
    })()`));
    assert.deepEqual(r.hits, [], JSON.stringify(r.hits));
    assert.ok(r.roadBehindWing, 'the road behind the wing is floor');
    assert.equal(r.inWingWall, false, 'the wing\'s back wall is not floor');
  });
});
