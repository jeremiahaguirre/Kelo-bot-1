'use strict';
// What his card says he is up to must mean something: "Experiment with the plan for an expert on analyst (journal)" did not (BUG-316)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('the titles of his own ideas mean something', () => {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/procbrain.js']);
  it('a goal is named as a plan for doing it, a page by what it is', () => {
    assert.equal(runInCtx(c, 'pbPlanName("Become an expert on analyst (journal)")'), 'the plan for becoming an expert on the journal analyst');
    assert.equal(runInCtx(c, 'pbPlanName("Learn the night sky")'), 'the plan for learning the night sky');
    assert.equal(runInCtx(c, 'keloTopicName("Mercury (planet)")'), 'the planet Mercury');
    assert.equal(runInCtx(c, 'keloTopicName("Heat (1995 film)")'), 'Heat');
    assert.equal(runInCtx(c, 'keloTopicName("bird feeder")'), 'bird feeder');
  });
  it('and what he does with a thing is something one can do with it', () => {
    const all = JSON.parse(runInCtx(c, `JSON.stringify([...FREE_SUBJECTS.map(text => ({ text, cat: 'free' })), ...Object.values(PB_SEASON_SUBJECTS).flat().map(text => ({ text, cat: 'nature' })), ...PB_NIGHT_SUBJECTS.map(text => ({ text, cat: 'nature' }))]
      .flatMap(s => PB_VERBS[pbVerbKind(s)].map(v => v + ' ' + s.text)))`));
    const bad = all.filter(t => /^(photograph|sketch|measure|study).*\b(smell|sound|echo|hum|wind)\b/.test(t) || /^listen to .*(shadow|reflection|cloud|stones|buds|moss|pipe)/.test(t) || /^(take apart|race across|dig under|rewire|tidy up|repair|measure).*(sky|stars|echo|ripples|shimmer)/.test(t));
    assert.deepEqual(bad, []);
    assert.ok(all.length > 150);
  });
});
