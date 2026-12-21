'use strict';

// He is not free while he drives or rides: free-time whims (js/agent.js runAutonomousLifeTick, directKeloToActivity
// via keloExploreToDiscover) set his target in the middle of a snowmobile drive and sent it the other way, 2026-12-15.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('free time while riding', () => {
  it('keloIsFree is false at the wheel and true once he climbs out', () => {
    const { run } = loadBundle();
    const r = run(`(() => {
      Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isCollectingMail: false, isSleeping: false });
      state.riding = 'sled'; const riding = keloIsFree();
      state.riding = null; const out = keloIsFree();
      return { riding, out };
    })()`);
    assert.equal(r.riding, false);
    assert.equal(r.out, true);
  });
  it('the life tick does not take over his target while he rides', () => {
    const { run } = loadBundle();
    const r = run(`(() => {
      Object.assign(state, { isBusy: false, isBuilding: false, isPracticing: false, isCollectingMail: false, isSleeping: false });
      state.riding = 'sled'; state.targetPos = { x: 64.2, z: 3.3 };
      globalThis.hasQueuedFreeJob = () => false;
      try { runAutonomousLifeTick(); } catch (e) {}
      return [state.targetPos.x, state.targetPos.z];
    })()`);
    assert.deepEqual([...r], [64.2, 3.3]);
  });
});
