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

describe('voice: keloVoiceMoodParams & keloSpeak mood modulation', () => {
  it('defaults cleanly to rate 1.0 and pitch 1.05 when state is unavailable', () => {
    const ctx = createGameContext(['js/voice.js']);
    const params = runInCtx(ctx, 'keloVoiceMoodParams()');
    assert.equal(params.rate, 1.0);
    assert.equal(params.pitch, 1.05);
  });

  it('modulates rate and pitch by moodTitle, calmLevel, and health within safe bounds', () => {
    const ctx = createGameContext(['js/voice.js']);

    runInCtx(ctx, 'globalThis.state = { moodTitle: "Excited and curious", calmLevel: 50, health: 90 }');
    const excited = runInCtx(ctx, 'keloVoiceMoodParams()');
    assert.ok(excited.rate > 1.0 && excited.rate <= 1.12);
    assert.ok(excited.pitch > 1.05 && excited.pitch <= 1.15);

    runInCtx(ctx, 'globalThis.state = { moodTitle: "Exhausted and sleepy", calmLevel: 85, health: 10 }');
    const tired = runInCtx(ctx, 'keloVoiceMoodParams()');
    assert.equal(tired.rate, 0.88);
    assert.equal(tired.pitch, 0.95);

    runInCtx(ctx, 'globalThis.state = { moodTitle: "Peaceful stroll by the shore", calmLevel: 80, health: 70 }');
    const calm = runInCtx(ctx, 'keloVoiceMoodParams()');
    assert.ok(calm.rate >= 0.88 && calm.rate < 1.0);
    assert.ok(calm.pitch >= 0.95 && calm.pitch < 1.05);
  });

  it('applies modulated rate/pitch to SpeechSynthesisUtterance and honors explicit opts', () => {
    const ctx = createGameContext(['js/voice.js']);
    runInCtx(ctx, `
      globalThis.state = { soundMuted: false, voiceEnabled: true, moodTitle: 'Happy discovery', calmLevel: 50, health: 90 };
      globalThis.spokenUtterances = [];
      globalThis.SpeechSynthesisUtterance = function(text) { this.text = text; };
      globalThis.window.speechSynthesis = {
        getVoices: () => [],
        cancel: () => {},
        speak: u => globalThis.spokenUtterances.push(u)
      };
    `);

    const ok1 = runInCtx(ctx, 'keloSpeak("Hello valley!", { force: true })');
    assert.equal(ok1, true);
    const u1 = runInCtx(ctx, 'globalThis.spokenUtterances[0]');
    assert.ok(u1.rate > 1.0 && u1.rate <= 1.12);
    assert.ok(u1.pitch > 1.05 && u1.pitch <= 1.15);

    const ok2 = runInCtx(ctx, 'keloSpeak("Override test", { force: true, rate: 0.92, pitch: 1.01 })');
    assert.equal(ok2, true);
    const u2 = runInCtx(ctx, 'globalThis.spokenUtterances[1]');
    assert.equal(u2.rate, 0.92);
    assert.equal(u2.pitch, 1.01);
  });
});
