'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

// Older saves restored by loadPersistentBrainState (js/agent.js)
describe('save migrations: followCam and life.harvests for older saves', () => {
  function loadWith(saved) {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/farmdata.js']);
    runInCtx(ctx, `keloStore.setItem(BRAIN_KEY, ${JSON.stringify(JSON.stringify(saved))}); loadPersistentBrainState();`);
    return getState(ctx);
  }

  it('a save with the free camera and no followCam keeps the free camera', () => {
    assert.equal(loadWith({ cameraMode: 'explore' }).followCam, false);
    assert.equal(loadWith({ cameraMode: 'follow' }).followCam, true);
    assert.equal(loadWith({ cameraMode: 'explore', followCam: true }).followCam, true);
  });

  it('life.harvests starts at the logged harvests and never goes down', () => {
    const logs = (n) => Array.from({ length: n }, () => ({ crop: 'wheat' }));
    assert.equal(loadWith({ life: { bornAt: 1 }, farm: { harvests: logs(30), mixed: { harvests: logs(4) } } }).life.harvests, 34);
    assert.equal(loadWith({ life: { bornAt: 1, harvests: 80 }, farm: { harvests: logs(30) } }).life.harvests, 80);
    assert.equal(loadWith({}).life.harvests, 0);
  });
});
