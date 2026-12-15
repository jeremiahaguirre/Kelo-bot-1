'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');

function makeDiscoveryContext(stateOverrides = {}) {
  return createGameContext(['js/sitedata.js', 'js/discovery.js'], {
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
      aggregate_plant: { id: 'aggregate_plant', building: 'Concrete & Asphalt Plant', x: 172, z: -57 }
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
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "aggregate_plant")'), false);
  });

  it('the Concrete & Asphalt Plant (TOWN_LOCATIONS id aggregate_plant) unlocks the plant feature', () => {
    const ctx = makeDiscoveryContext();
    runInCtx(ctx, 'keloEnsureDiscovered();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "plant")'), false);
    runInCtx(ctx, 'state.botPos = { x: 170, z: -50 }; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "aggregate_plant")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "plant")'), true);
  });

  it('a save that already found the plant before the id fix gets the plant feature on load', () => {
    const ctx = makeDiscoveryContext({ discovered: { places: { bed: 1, aggregate_plant: 1700000000000 }, features: {}, la: {} } });
    runInCtx(ctx, 'keloRepairDiscoveredFeatures();');   // what loadPersistentBrainState runs
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "plant")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "roadworks")'), false);
  });

  it('sites that are not TOWN_LOCATIONS (quarry, runway field) are discovered by going near them', () => {
    const ctx = makeDiscoveryContext();
    runInCtx(ctx, 'keloEnsureDiscovered();');
    runInCtx(ctx, 'state.botPos = { x: -160, z: -160 }; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "quarry")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "roadworks")'), false);
    runInCtx(ctx, 'state.botPos = { x: 10, z: -165 }; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "runway")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "roadworks")'), true);
  });

  it('Valley Station (and the la feature) cannot be discovered while the LA expansion is off', () => {
    const ctx = makeDiscoveryContext();
    runInCtx(ctx, 'keloEnsureDiscovered(); var laExpansionOn = () => false;');
    runInCtx(ctx, 'state.botPos = { x: 116, z: SITE.railCorridor.laStop.z + 15 }; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "la")'), false);
    runInCtx(ctx, 'laExpansionOn = () => true; keloDiscoverLastMs = 0; keloDiscoverNearTick();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "la")'), true);
  });

  it('veteran saves retain discovered places and features on migration', () => {
    const ctx = makeDiscoveryContext({
      belongings: [{ name: 'A' }, { name: 'B' }, { name: 'C' }, { name: 'D' }, { name: 'E' }]
    });
    runInCtx(ctx, 'keloEnsureDiscovered();');
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("place", "aggregate_plant")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "plant")'), true);
    assert.equal(runInCtx(ctx, 'keloHasDiscovered("feature", "vorders")'), true);
  });

  it('discoverSummaryForAI reports discovered vs unexplored counts', () => {
    const ctx = makeDiscoveryContext();
    const summary = runInCtx(ctx, 'discoverSummaryForAI()');
    assert.match(summary, /2\/4 valley landmarks discovered \(2 still unexplored\)/);
  });
});
