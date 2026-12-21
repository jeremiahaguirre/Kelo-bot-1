'use strict';

// Sleep takes a night of game time (js/jobtimes.js home.sleep, 8 h) and a reload part-way through carries the
// same sleep on instead of losing it or starting a fresh full night (js/needs.js goToSleep, state.sleepRec)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/jobtimes.js']);
  runInCtx(ctx, `
    globalThis.__now = 1e12;
    globalThis.Date = class extends Date { static now() { return __now; } };
    // a fake clock: every timer moves time on by its delay at once
    globalThis.setTimeout = (f, ms) => { __now += Number(ms) || 0; Promise.resolve().then(f); return 0; };
    globalThis.TOWN_LOCATIONS = { bed: { x: 0, z: 0 } };
    globalThis.waitForArrival = async () => true;
    globalThis.renderAllUI = () => {};
    globalThis.savePersistentBrainState = () => {};
    globalThis.needsVitalsText = () => '';
    globalThis.currentPlaceLabel = () => 'here';
    globalThis.showToast = () => {};
    state.diaryEntries = [];
    state.health = 20;
  `);
  const fs = require('node:fs'), path = require('node:path');
  runInCtx(ctx, fs.readFileSync(path.join(__dirname, '../js/needs.js'), 'utf8'));
  runInCtx(ctx, `globalThis.knows = () => true;`);
  return ctx;
}
const GAME_H = 30 * 60 * 1000;

describe('sleep time', () => {
  it('a night in bed is eight game hours, health back over the whole of it', async () => {
    const ctx = setup();
    // go to bed at 10:00 game time (day, so he gets up once the 8 h are slept)
    runInCtx(ctx, `ensureCalendar(); state.calendar.startHour = 10; state.calendar.epoch = __now;`);
    const t0 = runInCtx(ctx, '__now');
    const ok = await runInCtx(ctx, `goToSleep('Sleepy', 'bed')`);
    assert.equal(ok, true);
    const slept = runInCtx(ctx, '__now') - t0;
    assert.ok(slept >= 8 * GAME_H && slept < 8 * GAME_H + 10000, `slept ${slept / GAME_H} game h`);
    assert.ok(runInCtx(ctx, 'state.health') >= 98);
    assert.equal(runInCtx(ctx, 'state.sleepRec'), null);
  });

  it('a reload part-way through carries the same sleep on (no fresh night)', async () => {
    const ctx = setup();
    runInCtx(ctx, `ensureCalendar(); state.calendar.startHour = 10; state.calendar.epoch = __now;`);
    // the save holds a sleep with 6 of its 8 hours slept; isSleeping itself is not saved
    runInCtx(ctx, `state.sleepRec = JSON.parse(JSON.stringify({ where: 'bed', ...jobWorkRec('home.sleep'), doneMin: 360 })); state.isSleeping = false; state.health = 80;`);
    const t0 = runInCtx(ctx, '__now');
    runInCtx(ctx, 'globalThis.lastNeedsTick = __now; needsTick()');
    assert.equal(runInCtx(ctx, 'state.isSleeping'), true);
    for (let i = 0; i < 2000 && runInCtx(ctx, 'state.isSleeping'); i++) await new Promise(r => setImmediate(r));
    const slept = runInCtx(ctx, '__now') - t0;
    assert.ok(slept >= 2 * GAME_H && slept < 2 * GAME_H + 10000, `slept ${slept / GAME_H} game h`);
    assert.equal(runInCtx(ctx, 'state.sleepRec'), null);
  });
});

describe('sleep record in the save', () => {
  it('is a saved state field (restore only keeps fields the state has)', () => {
    const ctx = setup();
    assert.ok(runInCtx(ctx, `Object.prototype.hasOwnProperty.call(state, 'sleepRec')`));
    assert.equal(runInCtx(ctx, `TRANSIENT_STATE_KEYS.has('sleepRec')`), false);
  });
});
