'use strict';

// The excavator's tracking fuel against a real machine: KX080 class, ~9 L/h from ~115 L, tracking ~4.5 km/h
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('fuel: excavator tracking burn is real', () => {
  it('a 170 u drive (north yard to the dig) uses well under 1 % of the excavator tank; other machines are unchanged', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js', 'js/knowhow.js']);
    const r = JSON.parse(runInCtx(ctx, `
      state.speechBubble = '';
      const ex = { id: 'ex', name: 'Excavator', fuel: 100 }, tr = { id: 'tr', name: 'Dump truck', fuel: 100 };
      burnFuel(ex, 170); burnFuel(tr, 10);
      JSON.stringify({ ex: ex.fuel, tr: tr.fuel, tankKm: 100 / EXCAVATOR_FUEL_PER_UNIT / 1.6 / 1000 })
    `));
    assert.ok(r.ex >= 99.8, 'excavator fuel after 170 u: ' + r.ex);
    assert.ok(Math.abs(r.tankKm - 57.5) < 0.5, 'tank range km: ' + r.tankKm);
    assert.equal(r.tr, 91);
  });
});
