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
});
