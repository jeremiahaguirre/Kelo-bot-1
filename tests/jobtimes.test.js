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
    assert.ok(m('woodshop.lathe.bowl') >= 3 && m('woodshop.lathe.bowl') <= 10);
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
    assert.equal(runInCtx(ctx, `jobLabel('woodshop.lathe.bowl')`), 'about 5 min');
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
  it('is short: minutes at benches and machines, days only for big builds (Jeremiah 2026-12-21)', () => {
    const ctx = setup();
    const m = k => runInCtx(ctx, `jobMinutes('${k}')`);
    assert.equal(m('woodshop.lathe.bowl'), 5);
    assert.equal(m('welding.joint'), 2);
    assert.equal(m('woodshop.tablesaw.crosscut'), 1);
    assert.equal(m('electronics.gadget'), 20);
    assert.equal(m('woodshop.furniture.small'), 60);
    assert.equal(m('garage.engine.rebuild'), 180);
    assert.equal(m('garage.tyre.swap'), 10);
    assert.equal(m('assembly.step'), 10);
    assert.equal(m('assembly.inspect'), 5);
    assert.equal(m('paint.canvas'), 60);
    assert.equal(m('la.office.shift'), 7);
    assert.equal(m('la.shop.browse'), 4);
    // LA (Jeremiah 2026-12-29): at one spot 4 at most, things that move 8, surfing 12, a studio day 20
    for (const k of ['cafe.meal', 'cafe.coffee', 'stall.meal', 'snack', 'park', 'viewpoint', 'penthouse.rest', 'audition', 'costume', 'dealer.lounge', 'atm']) assert.ok(m('la.' + k) <= 4, k);
    for (const k of ['shop.browse', 'arcade', 'ride.wheel', 'ride.coaster', 'ride.carousel', 'bike.rental', 'beach.swim', 'pier.stroll', 'dealer.testdrive', 'walkoffame', 'penthouse.visit', 'skylounge']) assert.ok(m('la.' + k) <= 8, k);
    assert.equal(m('la.surf.session'), 12); assert.equal(m('la.studio.day'), 20);
    assert.equal(m('quarry.strip'), 20);
    assert.equal(m('quarry.load.truck'), 3);
    assert.equal(m('home.sleep'), 5);   // a robot's sleep (Jeremiah 2026-12-21)
    assert.equal(m('home.doze'), 2);
    const t = runInCtx(ctx, 'JSON.parse(JSON.stringify(JOB_TIMES))'), U = runInCtx(ctx, 'JSON.parse(JSON.stringify(JOB_UNATTENDED))');
    const bigBuild = /^(build\.|farm\.(build|barn|house|shed|small)|dig\.basement|assembly\.vehicle)/;
    for (const [k, v] of Object.entries(t)) {
      if (k in U || bigBuild.test(k)) continue;
      assert.ok(v <= 3 * 60, `${k}: ${v} min of Kelo's own time`);
    }
  });

  it('splits attended and unattended jobs: Kelo only sets up and unloads a machine that runs on its own', () => {
    const ctx = setup();
    const s = k => runInCtx(ctx, `JSON.stringify(jobSplit('${k}'))`);
    const print = JSON.parse(s('additive.print.small'));
    assert.equal(print.mode, 'U');
    assert.equal(print.machineMin, 120);
    assert.equal(print.keloMin, print.setupMin + print.unloadMin);
    assert.ok(print.keloMin <= 10);
    assert.deepEqual(JSON.parse(s('woodshop.lathe.bowl')), { mode: 'A', keloMin: 5, machineMin: 5, setupMin: 0, unloadMin: 0 });
    assert.deepEqual(JSON.parse(s('home.cook.meal')), { mode: 'A', keloMin: 6, machineMin: 0, setupMin: 0, unloadMin: 0 });
    for (const k of ['cnc.carve', 'additive.print.large', 'electronics.pcb.mill', 'electronics.pickplace', 'electronics.reflow',
      'glass.anneal', 'home.oven.bake', 'home.laundry', 'crop.grow', 'hay.dry', 'concrete.cure', 'home.charge.full', 'farm.dryer.run'])
      assert.equal(runInCtx(ctx, `jobIsUnattended('${k}')`), true, k);
    for (const k of runInCtx(ctx, 'Object.keys(JOB_UNATTENDED)')) assert.ok(runInCtx(ctx, `'${k}' in JOB_TIMES`), k);
    for (const k of runInCtx(ctx, 'JOB_AT_MACHINE.slice()')) assert.ok(runInCtx(ctx, `'${k}' in JOB_TIMES`), k);
    assert.equal(runInCtx(ctx, `jobSetupMs('farm.dryer.run')`), 5 * GAME_MIN_MS);
    assert.equal(runInCtx(ctx, `jobUnloadMs('home.cook.meal')`), 0);
    runInCtx(ctx, `globalThis.__m = jobMachineStart('farm.dryer.run', 1, 1, 60000)`);
    const left = runInCtx(ctx, 'jobMachineLeftMs(__m)');
    assert.ok(left > 59000 && left <= 60000);
    assert.equal(runInCtx(ctx, 'jobMachineReady(__m)'), false);
    runInCtx(ctx, '__m.readyAt = Date.now() - 1');
    assert.equal(runInCtx(ctx, 'jobMachineReady(__m)'), true);
    assert.equal(runInCtx(ctx, 'jobMachineReady(null)'), false);
  });
});
