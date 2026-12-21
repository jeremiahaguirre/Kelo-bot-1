'use strict';

// js/trips.js takeTrip: a helicopter trip that succeeds is only a flight (review #1: it also ran the ground trip)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, ROOT } = require('./harness');

function load() {
  const ctx = createGameContext([]);
  const src = fs.readFileSync(path.join(ROOT, 'js/trips.js'), 'utf8');
  const a = src.indexOf('async function takeTrip('), b = src.indexOf('async function runDirectTrip(');
  runInCtx(ctx, `
    var state = { diaryEntries: [], happiness: 50, vehicles: [], riding: null };
    var calls = [];
    var heli = { id: 'h', name: 'A helicopter' };
    function tripBusy() { return false; }
    function tripStateNow() { return { bogged: {}, researched: {} }; }
    function findTripVehicle() { return heli; }
    function planTrip(v) { return { ok: true, mode: 'fly', key: 'heli', vehicle: v, dest: { label: 'up the valley' }, missing: [], learn: [], fuel: [], route: [] }; }
    function tripPlain(n) { return n; }
    function currentPlaceLabel() { return 'home'; }
    function renderAllUI() {}
    function savePersistentBrainState() {}
    function tripExitVehicle() {}
    var tripRig = {};
    var flyResult = true;
    async function runFlyTrip() { calls.push('fly'); return flyResult; }
    async function runDirectTrip() { calls.push('direct'); }
    async function runHaulTrip() { calls.push('haul'); return true; }
  `);
  runInCtx(ctx, src.slice(a, b));
  return ctx;
}

describe('trips: a helicopter trip', () => {
  it('that succeeds flies there and back only (no ground trip after it)', async () => {
    const ctx = load();
    const r = await runInCtx(ctx, `takeTrip('helicopter').then(r => ({ r, calls: calls.slice() }))`);
    assert.equal(r.r, true);
    assert.deepEqual([...r.calls], ['fly']);
  });
  it('that he could not start turns back, with no ground trip either', async () => {
    const ctx = load();
    const r = await runInCtx(ctx, `(flyResult = false, takeTrip('helicopter').then(r => ({ r, calls: calls.slice() })))`);
    assert.equal(r.r, 'turned-back');
    assert.deepEqual([...r.calls], ['fly']);
  });
});
