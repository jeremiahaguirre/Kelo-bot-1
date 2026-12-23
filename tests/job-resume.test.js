'use strict';
// A reload part-way through a painting or an LA sit carries the same job on (Jeremiah 2026-12-21 via the
// coordinator): the easel time and the time sat are in the save, never done again from the start.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, loadScript, runInCtx } = require('./harness');
const { loadBundle } = require('./bundle-sandbox');

function laCtx() {
  const ctx = createGameContext([]);
  runInCtx(ctx, `
    var state = {}, LA_BUILDERS = [], LA_CURB = 0.15, laTrip = {}, indoorTrip = { pos: { x: 0, y: 0, z: 0 } };
    var KELO_LEG_Y = 0.5, KELO_THIGH_R = 0.05;
    globalThis.LA_ORIGIN = { x: 0, z: 0 }; globalThis.LA_TIME_SCALE = 1;
    function laOnReady() {} function laSheet(x, z) { return { x, z }; } function laShopToLocal() {}
    function laPenthouseOwned() { return true; } function laShowRoomOf() {} function walletCanAfford() {}
    function keloAction() {} function savePersistentBrainState() {}
    var __sat = [];
    function laDefault() { return { v: 1, trips: 0 }; }
    function laState() { return state.la || (state.la = laDefault()); }
    function laTween() { return Promise.resolve(); }
    function laWait(ms) { __sat.push(ms); return Promise.resolve(); }
  `);
  for (const f of ['lalife', 'ladowntown']) loadScript(ctx, 'js/' + f + '.js');
  runInCtx(ctx, require('./la-seat.js'));
  runInCtx(ctx, `laTween = () => Promise.resolve(); laWait = ms => { __sat.push(ms); return Promise.resolve(); }; savePersistentBrainState = () => {};`);
  return ctx;
}

test('an LA sit cut off by a reload sits only the rest of its time', async () => {
  const ctx = laCtx();
  // the save: 10 of the 30 min Sky Lounge sit already sat
  runInCtx(ctx, `state.la = JSON.parse(JSON.stringify({ ...laDefault(), sit: { key: 'la.skylounge', doneMs: 10 * 30000 } }));`);
  await runInCtx(ctx, `laSitFor({ x: 0, z: 0, y: 0 }, 30 * 30000, 'la.skylounge')`);
  const sat = runInCtx(ctx, '__sat.reduce((a, b) => a + b, 0)');
  assert.equal(sat, 20 * 30000);
  assert.equal(runInCtx(ctx, 'state.la.sit'), null);
  // a sit with no saved time is its whole length
  runInCtx(ctx, '__sat.length = 0');
  await runInCtx(ctx, `laSitFor({ x: 0, z: 0, y: 0 }, 5 * 30000, 'la.penthouse.visit')`);
  assert.equal(runInCtx(ctx, '__sat.reduce((a, b) => a + b, 0)'), 5 * 30000);
});

test('a painting in progress is a saved state field', () => {
  const { run } = loadBundle();
  assert.equal(run(`Object.prototype.hasOwnProperty.call(state, 'paintWork')`), true);
  assert.equal(run(`typeof TRANSIENT_STATE_KEYS === 'undefined' || !TRANSIENT_STATE_KEYS.has('paintWork')`), true);
});
