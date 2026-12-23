'use strict';

// Kelo walks over to a new place he has noticed (js/plants.js noticeNewPlaces) only when he is free: never while
// he drives or rides (it set his target in the middle of a drive and turned the pickup round, 2026-12-15).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('noticing new places', () => {
  it('does not take over his target while he rides', async () => {
    const { run } = loadBundle();
    const r = await run(`(async () => {
      state.placesNoticed = {}; state.isBusy = false; state.isBuilding = false; state.isCollectingMail = false;
      state.isPracticing = false; state.isSleeping = false; state.riding = 'pk';
      globalThis.hasQueuedFreeJob = () => false;
      state.targetPos = { x: 215, z: -183 };
      const went = await noticeNewPlaces();
      return { went, t: [state.targetPos.x, state.targetPos.z], busy: state.isBusy };
    })()`);
    assert.equal(r.went, false);
    assert.deepEqual([...r.t], [215, -183]);
    assert.equal(r.busy, false);
  });
  it('nor while he walks to a vehicle he was sent for', async () => {
    const { run } = loadBundle();
    const r = await run(`(async () => {
      state.placesNoticed = {}; state.isBusy = false; state.isBuilding = false; state.isCollectingMail = false;
      state.isPracticing = false; state.isSleeping = false; state.riding = null; vehDriveRunning = 'll';
      globalThis.hasQueuedFreeJob = () => false;
      state.targetPos = { x: 215, z: -183 };
      const went = await noticeNewPlaces(); vehDriveRunning = null;
      return { went, t: [state.targetPos.x, state.targetPos.z] };
    })()`);
    assert.equal(r.went, false);
    assert.deepEqual([...r.t], [215, -183]);
  });
});
