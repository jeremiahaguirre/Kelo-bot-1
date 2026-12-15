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
      { id: 'b1', name: 'kayak', kind: 'boat', x: 2.2, z: 11.6 },
      { id: 'b2', name: 'canoe', kind: 'boat', x: 2.2, z: 11.6 }
    ];
    // b1 is at DOCK_SLOTS[0], but b2 is colliding at the exact same spot, so homeBayFor(b1) moves b1 to DOCK_SLOTS[1]
    const bay = runInCtx(ctx, `homeBayFor(state.vehicles[0])`);
    assert.deepEqual({ ...bay }, { x: 5.4, z: 11.6, rotY: -Math.PI / 2 });
  });
});
