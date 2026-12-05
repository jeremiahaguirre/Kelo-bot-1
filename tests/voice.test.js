'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('voice: keloShouldSpeakBubble', () => {
  const ctx = createGameContext(['js/voice.js']);
  const shouldSpeak = text => runInCtx(ctx, `keloShouldSpeakBubble(${JSON.stringify(text)})`);

  it('rejects empty, whitespace-only, and very short strings (< 4 chars)', () => {
    assert.equal(shouldSpeak(''), false);
    assert.equal(shouldSpeak('   '), false);
    assert.equal(shouldSpeak(null), false);
    assert.equal(shouldSpeak(undefined), false);
    assert.equal(shouldSpeak('hi'), false);
    assert.equal(shouldSpeak('ok!'), false);
    assert.equal(shouldSpeak('🌅'), false);
  });

  it('rejects live coding ticks with keyboard emoji', () => {
    assert.equal(shouldSpeak('⌨️ Writing upgrade JSON...'), false);
    assert.equal(shouldSpeak('⌨️ Hello world'), false);
  });

  it('rejects rapid progress counters and step/batch/percentage ticks', () => {
    assert.equal(shouldSpeak('3/10'), false);
    assert.equal(shouldSpeak('[4 / 12]'), false);
    assert.equal(shouldSpeak('(2/5) parts'), false);
    assert.equal(shouldSpeak('Step 3 of 10'), false);
    assert.equal(shouldSpeak('Pass 2/4'), false);
    assert.equal(shouldSpeak('Batch 5'), false);
    assert.equal(shouldSpeak('45% done'), false);
    assert.equal(shouldSpeak('100% complete'), false);
    assert.equal(shouldSpeak('Building... 60%'), false);
    assert.equal(shouldSpeak('Loading... 10%'), false);
  });

  it('accepts normal spoken sentences and strips emojis cleanly', () => {
    assert.equal(shouldSpeak('Hello! I just woke up.'), true);
    assert.equal(shouldSpeak('🌅 Good morning Okanagan Valley!'), true);
    assert.equal(shouldSpeak('I finished welding the frame and it looks sturdy.'), true);
  });

  it('allows long sentences (>= 80 chars) even if they mention a step number', () => {
    const longMsg = 'I just finished step 3 of 10 on the airplane wing and now I am going to check the alignment carefully.';
    assert.ok(longMsg.length >= 80);
    assert.equal(shouldSpeak(longMsg), true);
  });
});
