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

  it('in his chair at NetNode: he gets up for what is due elsewhere, looks up there what is next', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.isBusy = state.isBuilding = state.isPracticing = state.isCollectingMail = state.isSleeping = state.isBrowsing = false; state.riding = null;
      const pin = TOWN_LOCATIONS.cyber, v = { key: 'cyber', startedAt: Date.now(), readyAt: Date.now(), leaving: false, flags: [], freeSince: 0, temps: [] };
      state.targetPos = { x: pin.x, z: pin.z }; freeQueue.length = 0; indoorTrip.active = true; interiorVisitNow = v; let ran = '';
      const due = key => { doWhenFree(() => { ran += key + ' '; return true; }, { key, delayMs: 0 }); freeQueue.forEach(j => { j.notBefore = 0; }); };
      const sits = !interiorShouldLeave(v);
      due('research-job:paving'); const staysToRead = !interiorShouldLeave(v); runFreeQueue(); const read = ran;
      due('deed:shore-sit:Sitting by the lake'); const goes = interiorShouldLeave(v); runFreeQueue(); const after = ran;
      freeQueue.length = 0; doWhenFree(() => {}, { key: 'later', delayMs: 600000 }); const waits = !interiorShouldLeave(v);
      v.key = 'cafe'; const p2 = TOWN_LOCATIONS.cafe; state.targetPos = { x: p2.x, z: p2.z }; freeQueue.length = 0; due('research-job:paving'); const cafeGoes = interiorShouldLeave(v);
      return JSON.stringify({ sits, staysToRead, read, goes, after, waits, cafeGoes });
    })()`));
    assert.deepEqual(r, { sits: true, staysToRead: true, read: 'research-job:paving ', goes: true, after: 'research-job:paving ', waits: true, cafeGoes: true });
  });
});
