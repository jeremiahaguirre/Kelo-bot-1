'use strict';

// runA5 (2026-12-14): Jeremiah's "Run" on the 3D printer (queued with doWhenFree while Kelo was busy) was lost.
// The free queue ran it the moment his busy flags cleared, while an indoor trip was still going (he was inside
// looking at the printer); fetchFromStorehouse refuses during another indoor trip, wsFetchSupplies gave up and
// runMachineJob returned false: the job was used up and never ran. A queued job waits for the trip to end.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('free queue: a job waits while he is on an indoor trip', () => {
  it('not run during an indoor trip; run once the trip is over', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = state.isSleeping = false;
      let ran = 0;
      doWhenFree(() => { ran++; return true; }, { key: 'test-job', delayMs: 0 });
      freeQueue.forEach(j => { j.notBefore = 0; });
      indoorTrip.active = true;
      runFreeQueue();
      const during = { ran, queued: freeQueue.some(j => j.key === 'test-job') };
      indoorTrip.active = false;
      runFreeQueue();
      return JSON.stringify({ during, after: { ran, queued: freeQueue.some(j => j.key === 'test-job') } });
    })()`));
    assert.deepEqual(r.during, { ran: 0, queued: true }, 'it waits while the trip is on');
    assert.deepEqual(r.after, { ran: 1, queued: false }, 'and runs once he is out');
  });
});
