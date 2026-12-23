'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

describe('parking: pickFreeParkingSlot, parkingSlotOccupied, homeBayFor', () => {
  function setup() {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    runInCtx(ctx, `
      var getAnalyticalGroundHeight = () => 0.5;
      var townBuildingAt = () => false;
      var mapLayoutCovers = () => false;
      var keloRoadAt = () => ({ through: false });
      var onRunwayReserve = () => false;
      var PATH_MIN_X = -120, PATH_MAX_X = 120, PATH_MIN_Z = -60, PATH_MAX_Z = 60;
    `);
    return ctx;
  }

  it('parkingSlotsFor routes water, air, balloon, and land vehicles to their proper slot pools', () => {
    const ctx = setup();
    assert.deepEqual(
      runInCtx(ctx, `parkingSlotsFor({ mode: 'water' }, 'kayak')`),
      runInCtx(ctx, `DOCK_SLOTS`)
    );
    assert.deepEqual(
      runInCtx(ctx, `parkingSlotsFor({ mode: 'air' }, 'helicopter')`),
      runInCtx(ctx, `AIR_SLOTS`)
    );
    assert.deepEqual(
      runInCtx(ctx, `parkingSlotsFor({ mode: 'air' }, 'hot-air balloon')`),
      runInCtx(ctx, `BALLOON_SLOTS`)
    );
    assert.deepEqual(
      runInCtx(ctx, `parkingSlotsFor({ mode: 'land' }, 'dump truck')`),
      runInCtx(ctx, `YARD_SLOTS`)
    );
  });

  it('parkingSlotOccupied checks minDist (2.2 for land/water, PAD_RADIUS 4.8 for air)', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `parkingSlotOccupied(21.4, -4.6, { kind: 'truck', mode: 'land' }, [{ x: 22.0, z: -4.6 }])`), true);
    assert.equal(runInCtx(ctx, `parkingSlotOccupied(21.4, -4.6, { kind: 'truck', mode: 'land' }, [{ x: 25.0, z: -4.6 }])`), false);

    // Air vehicles require PAD_RADIUS (4.8) clearance
    assert.equal(runInCtx(ctx, `parkingSlotOccupied(0, 0, { kind: 'air', mode: 'air' }, [{ x: 4.0, z: 0 }])`), true);
    assert.equal(runInCtx(ctx, `parkingSlotOccupied(0, 0, { kind: 'air', mode: 'air' }, [{ x: 5.5, z: 0 }])`), false);
  });

  it('pickFreeParkingSlot picks the first unoccupied slot and excludes the vehicle itself', () => {
    const ctx = setup();
    const state = getState(ctx);
    // (yard option B, 2026-12-15: two bays, at 24.2 and 31.95 along the south strip)
    const v1 = { id: 'v1', name: 'dump truck', kind: 'truck', x: 24.2, z: -4.6 };
    const v2 = { id: 'v2', name: 'excavator', kind: 'excavator', x: 21.4, z: -1.2 };
    state.vehicles = [v1, v2];

    const nextSlot = runInCtx(ctx, `pickFreeParkingSlot(YARD_SLOTS, { kind: 'bike', mode: 'land' }, 'bicycle')`);
    assert.deepEqual([...nextSlot], [31.95, -4.6]);

    // Excluding v1 allows v1 to reclaim its own slot
    const selfSlot = runInCtx(ctx, `pickFreeParkingSlot(YARD_SLOTS, { kind: 'truck', mode: 'land' }, 'dump truck', state.vehicles[0])`);
    assert.deepEqual([...selfSlot], [24.2, -4.6]);
  });

  it('nothing is parked where the ferry pier comes to the shore, and what an old save has there is moved', () => {
    const ctx = setup();
    const far = runInCtx(ctx, `(() => { const others = YARD_SLOTS.map(([x, z], i) => ({ id: 'y' + i, kind: 'pickup', x, z, rotY: 0 })), got = []; for (let i = 0; i < 25; i++) { const [x, z] = overflowParkingSlot([[13, 8, 0]], { kind: 'bike', mode: 'land' }, others); others.push({ id: 'b' + i, kind: 'bike', x, z, rotY: 0 }); got.push([x, z]); } return JSON.stringify(got); })()`);
    for (const [x, z] of JSON.parse(far)) assert.ok(!(x > 6 && x < 15 && z > 6), `a bicycle at ${x}, ${z}`);
    assert.equal(runInCtx(ctx, `onPierFoot(10.3, 9.8)`), true); assert.equal(runInCtx(ctx, `onPierFoot(24.2, -4.6, 1.5)`), false); assert.equal(runInCtx(ctx, `onPierFoot(16.5, 9.8, 1.5)`), false);
    assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/vehicles.js'), 'utf8').match(/function reparkOldVehicles[\s\S]*?\n    }\n/)[0], /onPierFoot\(v\.x, v\.z/);
  });

  it('pickFreeParkingSlot falls back to overflowParkingSlot when all yard slots are occupied', () => {
    const ctx = setup();
    const state = getState(ctx);
    const yard = runInCtx(ctx, `YARD_SLOTS`);
    state.vehicles = yard.map(([x, z], i) => ({ id: 'v' + i, name: 'bicycle', kind: 'bike', x, z }));

    const overflow = runInCtx(ctx, `pickFreeParkingSlot(YARD_SLOTS, { kind: 'bike', mode: 'land' }, 'scooter')`);
    assert.equal(Array.isArray(overflow), true);
    assert.equal(overflow.length, 3);
    // Must not collide with any existing vehicle
    const occupied = runInCtx(ctx, `parkingSlotOccupied(${overflow[0]}, ${overflow[1]}, { kind: 'bike', mode: 'land' }, state.vehicles, ${overflow[2]})`);
    assert.equal(occupied, false);
  });

  it('homeBayFor keeps a parked vehicle in its current bay or assigns a free one', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.vehicles = [
      { id: 'b1', name: 'kayak', kind: 'boat', x: 2.2, z: 18.2 },
      { id: 'b2', name: 'canoe', kind: 'boat', x: 2.2, z: 18.2 }
    ];
    // b1 is at DOCK_SLOTS[0], but b2 is colliding at the exact same spot, so homeBayFor(b1) moves b1 to DOCK_SLOTS[1]
    const bay = runInCtx(ctx, `homeBayFor(state.vehicles[0])`);
    assert.deepEqual({ ...bay }, { x: 5.4, z: 18.2, rotY: -Math.PI / 2 });
  });
});

// The boats' berths (js/vehicles.js DOCK_SLOTS): the real hulls clear of the dock and of each other, near enough to step
// over the stern; a boat from an older save, its stern inside the dock, goes out to a berth once.
describe('the boats at the dock', () => {
  const fs = require('node:fs'), path = require('node:path');
  const { loadBundle } = require('./bundle-sandbox');
  const hull = file => {
    const d = fs.readFileSync(path.join(__dirname, '../assets/models/vehicles', file)), n = d.readUInt32LE(12), j = JSON.parse(d.subarray(20, 20 + n).toString());
    let half = 0;
    const walk = (i, x0) => { const q = j.nodes[i], x = x0 + ((q.translation || [0])[0]); if (/^(oar|paddle)/.test(q.name)) return;
      if (q.mesh !== undefined) j.meshes[q.mesh].primitives.forEach(p => { const a = j.accessors[p.attributes.POSITION]; half = Math.max(half, Math.abs(x + a.min[0]), Math.abs(x + a.max[0])); });
      (q.children || []).forEach(c => walk(c, x)); };
    j.scenes[0].nodes.forEach(i => walk(i, 0));
    return half * 1.6;
  };
  it('no stern in the dock, and he can step on and off', () => {
    const { run } = loadBundle();
    for (const [name, file] of [['A rowboat', 'rowboat.glb'], ['A kayak', 'kayak.glb'], ['A canoe', 'canoe.glb']]) {
      const half = hull(file), r = JSON.parse(run(`(() => { dockGroup = {}; const type = vehicleTypeFor('${name}');
        getAnalyticalGroundHeight = (x, z) => z < 8.4 ? 0.2 : -2;
        return JSON.stringify(parkingSlotsFor(type, '${name}').map(([x, z]) => { const b = { name: '${name}', x, z }; state.botPos = { x, z }; const p = boardingSpot(b);
          return { stern: z - ${half} - DOCK_DECK.z1, on: dockDeckTopAt(p.x, p.z) !== null, off: boatStepOff(b, p) }; })); })()`));
      assert.equal(r.length, 3);
      r.forEach(s => { assert.ok(s.stern > 0.1 && s.stern < 0.6, `${name}: stern ${s.stern.toFixed(2)} u off the dock`); assert.ok(s.on && s.off, name); });
    }
  });
  it('an old save\'s boat goes out to a berth, one out on the lake stays', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => { state.vehicles = [{ id: 'a', name: 'A rowboat', kind: 'boat', x: 2.2, z: 11.6, rotY: BOAT_ROT_Y }, { id: 'b', name: 'A canoe', kind: 'boat', x: -12, z: 24, rotY: 1 }];
      reparkOldVehicles(); reparkOldVehicles(); return JSON.stringify(state.vehicles.map(v => [v.x, v.z, v.rotY])); })()`));
    assert.deepEqual(r, [[2.2, 18.2, -Math.PI / 2], [-12, 24, 1]]);
  });
});
