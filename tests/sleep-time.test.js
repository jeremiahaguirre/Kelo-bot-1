'use strict';

// Sleep is a few game minutes (js/jobtimes.js home.sleep, 5 min: a robot) and a reload part-way through carries the
// same sleep on instead of losing it or starting a fresh one (js/needs.js goToSleep, state.sleepRec)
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
const GAME_MIN = 30 * 1000;

describe('sleep time', () => {
  for (const hour of [10, 23]) it(`a sleep in bed is five game minutes, health back over it (bed at ${hour}:00, up again even at night)`, async () => {
    const ctx = setup();
    runInCtx(ctx, `ensureCalendar(); state.calendar.startHour = ${hour}; state.calendar.epoch = __now;`);
    const t0 = runInCtx(ctx, '__now');
    const ok = await runInCtx(ctx, `goToSleep('Sleepy', 'bed')`);
    assert.equal(ok, true);
    const slept = runInCtx(ctx, '__now') - t0;
    assert.ok(slept >= 5 * GAME_MIN && slept < 5 * GAME_MIN + 10000, `slept ${slept / GAME_MIN} game min`);
    assert.ok(runInCtx(ctx, 'state.health') >= 98);
    assert.equal(runInCtx(ctx, 'state.sleepRec'), null);
  });

  it('a reload part-way through carries the same sleep on (no fresh sleep)', async () => {
    const ctx = setup();
    runInCtx(ctx, `ensureCalendar(); state.calendar.startHour = 10; state.calendar.epoch = __now;`);
    // the save holds a sleep with 3 of its 5 minutes slept; isSleeping itself is not saved
    runInCtx(ctx, `state.sleepRec = JSON.parse(JSON.stringify({ where: 'bed', ...jobWorkRec('home.sleep'), doneMin: 3 })); state.isSleeping = false; state.health = 80;`);
    const t0 = runInCtx(ctx, '__now');
    runInCtx(ctx, 'globalThis.lastNeedsTick = __now; needsTick()');
    assert.equal(runInCtx(ctx, 'state.isSleeping'), true);
    for (let i = 0; i < 2000 && runInCtx(ctx, 'state.isSleeping'); i++) await new Promise(r => setImmediate(r));
    const slept = runInCtx(ctx, '__now') - t0;
    assert.ok(slept >= 2 * GAME_MIN && slept < 2 * GAME_MIN + 10000, `slept ${slept / GAME_MIN} game min`);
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
