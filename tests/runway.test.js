'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, getState, ROOT } = require('./harness');

// The runway exists only once his runway job has built it (js/roadworks.js), at 720 m x 45 m
function makeCtx() {
  return createGameContext(['js/sitedata.js', 'js/agent.js', 'js/agenda.js', 'js/roadworks.js'], {
    setInterval: () => 0, clearInterval: () => {}
  });
}

describe('runway: built only through its build stages', () => {
  it('a fresh world has an undeveloped field and the runway job can start', () => {
    const ctx = makeCtx();
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.developed'), false);
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.stage'), 'field');
    assert.equal(runInCtx(ctx, 'runwayFieldReady()'), true);
  });

  it('a save with a half-built runway edit is not developed; a finished one is, after a reload', () => {
    const ctx = makeCtx();
    const state = getState(ctx);
    state.worldEdits = [{ id: 'road-1', type: 'road', pro: true, runway: true, surface: 'works', stage: 'loose', prog: 0.5 }];
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.developed'), false);
    state.worldEdits[0].surface = 'asphalt'; state.worldEdits[0].marked = true;
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.developed'), true);
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.stage'), 'lit');
  });

  it('a save made partway through the runway job reloads at the stage the job reached', () => {
    const ctx = makeCtx();
    const state = getState(ctx);
    const stepOf = key => runInCtx(ctx, `RWY_STEPS.findIndex(s => s[0] === ${JSON.stringify(key)})`);
    state.worldEdits = [{ id: 'road-1', type: 'road', pro: true, runway: true, surface: 'works', stage: 'loose', prog: 0.5 }];
    // Grading done, side drains next (an open job after a reload is paused)
    state.agenda = { tasks: [{ id: 't1', kind: 'roadwork', status: 'paused', step: stepOf('drain'), data: { runway: true } }], focusId: null, migrated: {} };
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.developed'), false);
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.stage'), 'graded');
    state.agenda.tasks[0].step = stepOf('stripe');   // rolled, markings next
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.stage'), 'paved');
    state.agenda.tasks[0].status = 'abandoned';
    runInCtx(ctx, 'runwaySyncFromEdits()');
    assert.equal(runInCtx(ctx, 'RUNWAY_FIELD.stage'), 'field');
  });

  it('the strip the job builds is 720 m long and 45 m wide', () => {
    const ctx = makeCtx();
    const g = runInCtx(ctx, 'runwayStripGeometry()');
    const upm = runInCtx(ctx, 'RUNWAY_FIELD.unitsPerMetre');
    assert.equal(Math.round(Math.hypot(g.toX - g.x, g.toZ - g.z) / upm), 720);
    assert.equal(Math.round(g.width / upm), 45);
  });

  it('nothing outside the runway job marks the field developed at boot', () => {
    const src = fs.readFileSync(path.join(ROOT, 'js/workshopnorth.js'), 'utf8');
    assert.doesNotMatch(src, /\.developed\s*=\s*true/);
    assert.doesNotMatch(src, /buildRunwayField3D/);
  });
});
