'use strict';

// js/jobtimes.js: one table of game-time durations, turned into real ms on the world clock (js/worldclock.js)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  return createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/jobtimes.js']);
}
const GAME_MIN_MS = 30000; // 1 game hour = 30 real minutes

describe('job times', () => {
  it('turns game minutes into real ms on the world clock', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, 'worldHoursMs(1)'), 60 * GAME_MIN_MS);
    assert.equal(runInCtx(ctx, `jobMs('woodshop.lathe.bowl')`), runInCtx(ctx, `JOB_TIMES['woodshop.lathe.bowl']`) * GAME_MIN_MS);
    assert.equal(runInCtx(ctx, `jobMs('woodshop.lathe.bowl', 0.5)`), runInCtx(ctx, `JOB_TIMES['woodshop.lathe.bowl']`) * GAME_MIN_MS / 2);
    assert.equal(runInCtx(ctx, `jobMs('farm.fence.per', 1, 10)`), 10 * runInCtx(ctx, `JOB_TIMES['farm.fence.per']`) * GAME_MIN_MS);
  });

  it('keeps every value a sane game duration', () => {
    const ctx = setup();
    const t = runInCtx(ctx, 'JSON.parse(JSON.stringify(JOB_TIMES))');
    assert.ok(Object.keys(t).length > 50);
    for (const [k, v] of Object.entries(t)) {
      assert.ok(typeof v === 'number' && v > 0 && isFinite(v), k);
      assert.match(k, /^[a-z0-9]+(\.[a-z0-9]+)+$/, k);
    }
    assert.ok(Object.isFrozen(runInCtx(ctx, 'JOB_TIMES')));
  });

  it('matches Jeremiah\'s examples: lathe minutes, farm build days, crops weeks', () => {
    const ctx = setup();
    const m = k => runInCtx(ctx, `jobMinutes(${JSON.stringify(k)})`);
    assert.ok(m('woodshop.lathe.bowl') >= 15 && m('woodshop.lathe.bowl') <= 45);
    assert.ok(m('woodshop.tablesaw.rip') <= 5);
    assert.ok(m('additive.print.small') >= 60);
    assert.ok(m('farm.build') >= 2 * 24 * 60);
    assert.ok(m('crop.grow') >= 14 * 24 * 60);
    assert.ok(m('la.shop.tryon') <= 15);
  });

  it('never returns NaN for unknown keys or bad arguments', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `jobMinutes('no.such.key')`), 1);
    assert.equal(runInCtx(ctx, `jobMs('no.such.key')`), GAME_MIN_MS);
    assert.equal(runInCtx(ctx, `jobMs('woodshop.lathe.bowl', 'x', -3)`), 0);
  });

  it('splits a job over visible steps so they fill the whole time', () => {
    const ctx = setup();
    const steps = runInCtx(ctx, `jobStepsMs('woodshop.lathe.bowl', [1, 3, 1])`);
    const total = runInCtx(ctx, `jobMs('woodshop.lathe.bowl')`);
    assert.equal(steps.length, 3);
    assert.ok(Math.abs(steps.reduce((a, b) => a + b, 0) - total) < 1e-6);
    assert.ok(Math.abs(steps[1] - 3 * steps[0]) < 1e-6);
  });

  it('labels durations in plain words', () => {
    const ctx = setup();
    assert.equal(runInCtx(ctx, `jobLabel('woodshop.lathe.bowl')`), 'about 30 min');
    assert.equal(runInCtx(ctx, `jobLabel('additive.print.small')`), 'about 2 h');
    assert.equal(runInCtx(ctx, `jobLabel('farm.build')`), 'about 5 days');
  });

  it('keeps long-job work in a save-safe record that only grows with work', () => {
    const ctx = setup();
    runInCtx(ctx, `globalThis.__r = jobWorkRec('farm.build')`);
    assert.equal(runInCtx(ctx, 'jobWorkFrac(__r)'), 0);
    // a game day of work = 1/5 of a five-day build
    runInCtx(ctx, 'jobWorkAdd(__r, worldHoursMs(24))');
    assert.ok(Math.abs(runInCtx(ctx, 'jobWorkFrac(__r)') - 0.2) < 1e-9);
    assert.equal(runInCtx(ctx, 'jobWorkStage(__r, 5)'), 1);
    // save/load: through JSON and back, nothing lost
    runInCtx(ctx, 'globalThis.__r = JSON.parse(JSON.stringify(__r))');
    assert.ok(Math.abs(runInCtx(ctx, 'jobWorkFrac(__r)') - 0.2) < 1e-9);
    assert.equal(runInCtx(ctx, 'jobWorkLeftMs(__r)'), 4 * 24 * 60 * GAME_MIN_MS);
    // never past done; broken old records repaired
    runInCtx(ctx, 'jobWorkAdd(__r, worldHoursMs(24 * 99))');
    assert.equal(runInCtx(ctx, 'jobWorkFrac(__r)'), 1);
    runInCtx(ctx, `globalThis.__b = { key: 'farm.build', doneMin: 'junk' }`);
    assert.equal(runInCtx(ctx, 'jobWorkFrac(__b)'), 0);
    assert.ok(runInCtx(ctx, 'jobWorkAdd(__b, -5)') === 0);
  });
});

describe('job fill', () => {
  it('reports the real ms left to fill a short job, never below zero', () => {
    const ctx = setup();
    const total = runInCtx(ctx, `jobMs('la.shop.tryon')`);
    const left = runInCtx(ctx, `jobFillLeftMs('la.shop.tryon', Date.now() - 60000)`);
    assert.ok(Math.abs(left - (total - 60000)) < 50);
    assert.equal(runInCtx(ctx, `jobFillLeftMs('la.shop.tryon', Date.now() - 1e9)`), 0);
  });
});
