'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

// BUG-17, 18: these two asked hasAIKey, a function that exists nowhere (it is hasLLMKey)
function setup(key) {
  const ctx = createGameContext(['js/sitedata.js', 'js/braincharter.js', 'js/agent.js', 'js/readydeeds.js', 'js/memory.js'], { lakeFrozen: () => false, isRaining: () => false, setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0 });
  runInCtx(ctx, `
    apiKey = ${JSON.stringify(key)};
    var asked = [];
    callLLMJSON = async parts => { asked.push(parts[0].text); return { facts: ['The lake freezes in January'], entities: [{ name: 'Ann', note: 'likes bread' }], intent: 'Rest', plan: 'sit down' }; };
    state.diaryEntries = [{ location: 'the lake', text: 'It froze.' }, { location: 'home', text: 'Ann came by.' }];
  `);
  return ctx;
}

describe('with an AI key', () => {
  it('a night in bed turns the day into lasting facts, once per sleep', async () => {
    const ctx = setup('a-key');
    assert.equal(await runInCtx(ctx, 'consolidateMemoriesOnSleep()'), true);
    assert.equal(runInCtx(ctx, 'state.consolidatedFacts[0].fact'), 'The lake freezes in January');
    assert.equal(runInCtx(ctx, 'state.entityMemory.Ann.notes[0]'), 'likes bread');
    assert.equal(await runInCtx(ctx, 'consolidateMemoriesOnSleep()'), false);
    assert.equal(runInCtx(ctx, 'asked.length'), 1);
  });
  it('he picks an intent first on his own impulse', async () => {
    const ctx = setup('a-key');
    assert.equal((await runInCtx(ctx, `selectBrainIntent(null, '')`)).intent, 'rest');
    assert.equal(await runInCtx(ctx, `selectBrainIntent('a gift', '')`), null);
  });
});

describe('without a key', () => {
  it('neither asks an AI, and he still decides and does something', async () => {
    const ctx = setup('');
    assert.equal(await runInCtx(ctx, 'consolidateMemoriesOnSleep()'), false);
    assert.equal(await runInCtx(ctx, `selectBrainIntent(null, '')`), null);
    runInCtx(ctx, `var did = null; applyDecision = d => { did = d; }; state.isBusy = state.isBuilding = state.isPracticing = false;`);
    await runInCtx(ctx, 'decideNextAction()');
    assert.ok(runInCtx(ctx, 'did.actionTitle'));
    assert.equal(runInCtx(ctx, 'asked.length'), 0);
  });
});
