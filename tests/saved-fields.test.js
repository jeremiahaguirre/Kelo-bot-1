'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, createGameContext, runInCtx } = require('./harness');

// The loader restores only fields that are in the initial state (js/agent.js). A field that is only ever
// assigned later is written to the save and then dropped on every load, without a word (BUG-11 to 14).
const NO_TIMERS = { setInterval: () => 0, clearInterval: () => {}, setTimeout: () => 0 };

describe('saved fields: everything assigned on state survives a reload', () => {
  it('every state.field the game assigns is in the initial state, or listed as transient', () => {
    // (js/farmdata.js sets state.farm while the scripts load, before the save is read)
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/farmdata.js'], NO_TIMERS);
    const known = new Set(runInCtx(ctx, 'Object.keys(state).concat([...TRANSIENT_STATE_KEYS])'));
    const missing = new Map();
    let seen = 0;
    for (const file of fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js'))) {
      fs.readFileSync(path.join(ROOT, 'js', file), 'utf8').split('\n').forEach((line, i) => {
        const code = line.replace(/^\s*\/\/.*$|\s\/\/ .*$/, '');
        for (const m of code.matchAll(/(?<![\w.$])state\.([A-Za-z_$][\w$]*)\s*(?:=(?![=>])|\+=|-=|\|\|=|\?\?=|\+\+|--)/g)) {
          seen++;
          if (!known.has(m[1])) missing.set(m[1], `${file}:${i + 1}`);
        }
      });
    }
    assert.ok(seen > 500, `the scan found only ${seen} assignments`);
    assert.deepEqual([...missing].map(([f, at]) => `${f} (${at})`), [], 'add these to the initial state in js/agent.js');
  });

  it('a crate on the Post Office pad, a parked trolley and the Machine Park stamp come back after a reload', () => {
    const first = createGameContext(['js/sitedata.js', 'js/agent.js'], NO_TIMERS);
    runInCtx(first, `
      state.poCrate = { what: 'machine parts', at: 5 };
      state.trolleyAt = { north: { x: 1, z: 2, ry: 0.5 } };
      state.machineParkV = 4;
      savePersistentBrainStateNow();
    `);
    const second = createGameContext(['js/sitedata.js', 'js/agent.js'], NO_TIMERS);
    second.saved = runInCtx(first, `localStorage.getItem('kelo1_brain_v4')`);
    runInCtx(second, `localStorage.setItem('kelo1_fresh_world_2026_11_17', '1'); localStorage.setItem('kelo1_brain_v4', saved); loadPersistentBrainState();`);
    assert.deepEqual(JSON.parse(runInCtx(second, 'JSON.stringify([state.poCrate, state.trolleyAt, state.machineParkV])')),
      [{ what: 'machine parts', at: 5 }, { north: { x: 1, z: 2, ry: 0.5 } }, 4]);
  });
});
