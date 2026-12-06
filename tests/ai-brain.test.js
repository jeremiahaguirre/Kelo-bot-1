'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, getState } = require('./harness');

describe('ai-brain: model routing, outcome retrieval, goal scratchpad, and semantic memory', () => {
  function setup() {
    const ctx = createGameContext([
      'js/sitedata.js',
      'js/agent.js',
      'js/memory.js',
      'js/outcomes.js',
      'js/goals.js',
      'js/brainrank.js'
    ]);
    runInCtx(ctx, `
      function savePersistentBrainState() {}
      function renderAllUI() {}
      function showToast() {}
      function currentPlaceLabel() { return 'Valley'; }
    `);
    return ctx;
  }

  it('selectModelTier routes routine free-will ticks to fast and deep tasks/vision to deep', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `selectModelTier(null, {})`), 'fast');
    assert.equal(runInCtx(ctx, `selectModelTier('A visitor asked about your codeUpgrade', {})`), 'deep');
    assert.equal(runInCtx(ctx, `selectModelTier(null, { image: { base64: 'abc' } })`), 'deep');
    assert.equal(runInCtx(ctx, `selectModelTier(null, { forceDeep: true })`), 'deep');
  });

  it('outcomeRecordReflection stores causal takeaways and outcomeRelevantForAI retrieves matching lessons', () => {
    const ctx = setup();
    runInCtx(ctx, `
      outcomeRecordReflection('workshop', { whatFailed: 'missing welding wire', nextStep: 'check storehouse stock first' });
      outcomeRecordReflection('paint', { whatWorked: 'morning light by the lake looked vivid', nextStep: 'paint at the east dock' });
    `);
    const paintHits = runInCtx(ctx, `outcomeRelevantForAI('paint lake dock', 2)`);
    assert.ok(paintHits.length >= 1);
    assert.match(paintHits[0], /east dock|lake/i);
  });

  it('goalUpdatePlanNote persists bounded scratchpad notes on active goals and surfaces in goalsSummaryForAI', () => {
    const ctx = setup();
    const state = getState(ctx);
    state.goals = {
      list: [{ id: 'g1', title: 'Build a Telescope', status: 'active', stage: 0, stages: [{ name: 'Prep', tasks: [{ do: 'research', status: 'todo' }] }], planNotes: [] }],
      history: [],
      lastPickAt: 0
    };
    runInCtx(ctx, `
      applyGoalDecision({ goalProgressNote: 'Need brass tube from Post Office' });
      applyGoalDecision({ goalProgressNote: 'Wait for clear night sky' });
    `);
    const summary = runInCtx(ctx, `goalsSummaryForAI()`);
    assert.match(summary, /Need brass tube from Post Office/);
    assert.match(summary, /Wait for clear night sky/);
  });

  it('recordConsolidatedFact and recordEntityFact feed consolidatedMemoriesForAI and brainCandidates', () => {
    const ctx = setup();
    runInCtx(ctx, `
      recordConsolidatedFact('Jeremiah loves modern architecture', 'preference');
      recordEntityFact('Sunset Threads', 'Sells hats and sunglasses');
    `);
    const mems = runInCtx(ctx, `consolidatedMemoriesForAI()`);
    assert.equal(mems.length, 2);
    assert.match(mems[0], /modern architecture/);
    assert.match(mems[1], /Sunset Threads/);
    const cands = runInCtx(ctx, `brainCandidates().filter(c => c.cat === 'fact')`);
    assert.equal(cands.length, 2);
  });
});
