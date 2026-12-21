'use strict';

// H3 (Jeremiah, 2026-12-07): the home 3D printer prints on the world clock (12 g an hour, 1 world hour =
// 30 real minutes), by itself, while he does other things; a reload neither loses nor finishes the print;
// he goes back for it only once it has got as far as it will.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('home printer on the world clock', () => {
  it('print time from the grams, within half an hour and 12 hours of game time', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify({ h: printWorldHourMs(), g: PRINT_GRAMS_PER_HOUR, min: PRINT_GAME_HOURS.min, max: PRINT_GAME_HOURS.max })`));
    assert.equal(r.h, 30 * 60000);
    assert.equal(r.g, 12);
    assert.equal(r.min, 0.5);
    assert.equal(r.max, 12);
  });

  it('a running print grows on the clock, survives a save and reload, and is collected only when done', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      const now = Date.now();
      state.printer = { skill: 0, spools: [{ id: 's1', grams: 500, color: '#f00', material: 'PLA' }], lessons: {}, history: [], setUp: true, prints: 1,
        running: { what: 'A 3D-printed gear', defKey: PRINTABLES[0].key, grams: 24, spoolId: 's1', color: '#f00', startAt: now - 30 * 60000, durMs: 2 * 30 * 60000, stopAt: 1, fail: null, runsOutAt: 1, failAt: 1 } };
      // (the bed and model are drawn in the browser; here only the clock and the decisions)
      let mounted = 0, collects = 0;
      mountRunningPrint = () => { mounted++; printJob = { object: {}, idea: runningPrintIdea(state.printer.running) }; return printJob; };
      showPrintProgress = () => {};
      doWhenFree = fn => { collects++; };
      state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = false;
      // a reload: the save keeps 'running', the page has no printJob
      const saved = JSON.parse(JSON.stringify(state.printer));
      printJob = null;
      state.printer = saved;
      const half = runningPrintProgress(state.printer.running);
      printerTick();
      const afterHalf = { mounted, collects };
      // a second print can't start while this one runs
      printerName = () => 'A 3D printer';
      const second = (await printSomething()) === false ? 'blocked' : 'started';
      // an hour of world time later it has finished: he goes back for it
      state.printer.running.startAt -= 60 * 60000;
      printerTick();
      return JSON.stringify({ half, afterHalf, second, done: runningPrintProgress(state.printer.running), collects, idea: printJob.idea.what });
    })()`));
    assert.ok(Math.abs(r.half - 0.5) < 0.01, `half way after one of two world hours (${r.half})`);
    assert.deepEqual(r.afterHalf, { mounted: 1, collects: 0 }, 'rebuilt on the bed after the reload, not collected half done');
    assert.equal(r.second, 'blocked');
    assert.equal(r.done, 1);
    assert.equal(r.collects, 1);
    assert.equal(r.idea, 'A 3D-printed gear');
  });
  it('unattended: his own time is only the set-up and the unload (jobSplit), the print runs on its own', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      const waits = [], st = setTimeout; renderAllUI = () => {};
      globalThis.setTimeout = (fn, ms) => { waits.push(ms); return st(fn, 0); };
      await printKeloTime('setup', 'x'); await printKeloTime('unload', 'y');
      globalThis.setTimeout = st;
      return JSON.stringify({ waits, split: jobSplit('additive.print.small') });
    })()`));
    assert.equal(r.split.mode, 'U');
    assert.deepEqual(r.waits, [r.split.setupMin * 30000, r.split.unloadMin * 30000]);
  });
});
