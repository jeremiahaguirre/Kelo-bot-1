'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function makeDiscoveryContext(stateOverrides = {}) {
  return createGameContext(['js/discovery.js'], {
    state: {
      botPos: { x: 0, z: 0 },
      diaryEntries: [],
      belongings: [],
      projects: [],
      discovered: null,
      vorders: { v: 1, open: [], completed: [], earned: 0, lastGenHour: -1, seq: 0 },
      ...stateOverrides
    },
    TOWN_LOCATIONS: {
      bed: { id: 'bed', building: 'Home', x: 0, z: 0 },
      shoreline: { id: 'shoreline', building: 'Okanagan Lake', x: 0, z: 12 },
      workshop: { id: 'workshop', building: 'Workshop', x: 40, z: 0 },
      quarry: { id: 'quarry', building: 'Quarry', x: -60, z: -40 }
    },
    keloEveryFrame: () => {},
    savePersistentBrainState: () => {},
    showToast: () => {}
  });
}

describe('discovery: keloEnsureDiscovered, proximity & feature gating', () => {
  it('fresh world only knows starter places and has not discovered distant sites/features', () => {
    const ctx = makeDiscoveryContext();
    runInCtx(ctx, 'keloEnsureDiscovered();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "bed")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "shoreline")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "workshop")'), false);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "workshop")'), false);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "quarry")'), false);
  });

  it('walking near a landmark discovers the place and unlocks its features', () => {
    const ctx = makeDiscoveryContext();
    runInCtx(ctx, 'keloEnsureDiscovered();');
    runInCtx(ctx, 'state.botPos = { x: 38, z: 2 }; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "workshop")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "workshop")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "shopmaker")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "quarry")'), false);
  });

  it('veteran saves retain discovered places and features on migration', () => {
    const ctx = makeDiscoveryContext({
      belongings: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }]
    });
    runInCtx(ctx, 'keloEnsureDiscovered();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "quarry")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "vorders")'), true);
  });

  it('discoverSummaryForAI reports discovered vs unexplored counts', () => {
    const ctx = makeDiscoveryContext();
    const summary = runInCtx(ctx, 'discoverSummaryForAI()');
    assert.match(summary, /2\/4 valley landmarks discovered \(2 still unexplored\)/);
  });
});
