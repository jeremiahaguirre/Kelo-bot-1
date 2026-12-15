'use strict';

// Layout step 4 (real sizes): door 4, between the shop and the wing, is 4.2 m (6.72 units) wide, with a
// clear 5.6 x 5.6-unit turning box on each side. The drive-through still runs on the car elevator's line
// inside the opening. Measured against the forklift's own obstacle list (wsObstacles, floor 1).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('door 4 and its turning boxes', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    workshopTrip.floor = 1; wsContentsCache.t = -1e9;
    const obs = wsObstacles(1).filter(o => !o.lift && !o.wall4);
    const sd = WS_WING.doors.shop, boxes = wsDoor4Boxes();
    // the routers still on the shop floor (zone B, waiting on Jeremiah's choice of where they go)
    const routerCircles = workshopMachinesOn(1).filter(d => d.kind === 'cnc' && /avid|shopsaber|altmill|laguna/.test(d.key)).flatMap(d => machineCircles(d).map(c => ({ ...c, key: d.key })));
    const isRouter = o => routerCircles.find(c => Math.abs(c.x - o.x) < 1e-6 && Math.abs(c.z - o.z) < 1e-6);
    return JSON.stringify({
      door: sd, lane: WS_LIFT.x, inX: WS_IN.x, boxes,
      hits: boxes.map(b => obs.filter(o => {
        const dx = Math.max(b.x0 - o.x, 0, o.x - b.x1), dz = Math.max(b.z0 - o.z, 0, o.z - b.z1);
        return Math.hypot(dx, dz) < o.r;
      }).map(o => isRouter(o) ? 'router:' + isRouter(o).key : JSON.stringify(o)))
    });
  })()`));

  it('is 4.2 m wide, inside the shop\'s walls, with the drive-through line inside the opening', () => {
    assert.ok(Math.abs(r.door.w / 1.6 - 4.2) < 1e-9, `${r.door.w} units`);
    assert.ok(r.door.x + r.door.w / 2 <= r.inX + 1e-9, 'the opening ends at the shop\'s east wall');
    // the drive-through's widest vehicle (the elevator platform, 4.0) fits inside the opening on its line
    assert.ok(r.lane - 2.0 >= r.door.x - r.door.w / 2 && r.lane + 2.0 <= r.door.x + r.door.w / 2, 'the car elevator\'s line runs through the door');
  });

  it('has a 5.6 x 5.6 turning box each side, centred on the door', () => {
    assert.deepEqual(r.boxes.map(b => b.key), ['wing', 'shop']);
    r.boxes.forEach(b => {
      assert.ok(Math.abs(b.x1 - b.x0 - 5.6) < 1e-9 && Math.abs(b.z1 - b.z0 - 5.6) < 1e-9, b.key);
      assert.ok(Math.abs((b.x0 + b.x1) / 2 - r.door.x) < 1e-9, b.key);
    });
  });

  it('the wing box is clear; the shop box holds only the two routers that wait for zone B', () => {
    assert.deepEqual(r.hits[0], []);
    assert.deepEqual([...new Set(r.hits[1])].sort(), ['router:avid60120', 'router:shopsaber']);
  });
});
