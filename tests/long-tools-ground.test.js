'use strict';
// A long tool off the ground, down onto it, and off the Storehouse belt (js/longtools.js, js/kelo-handoff.js): both
// palms on its handle, no jumps, nothing through the ground, arms never crossed.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { kelo, SHOVEL, RAKE, BROOM, ROD, PICK, AXE, SNOW, SKIS } = require('./long-tools-kelo');

describe('laid down on the ground and taken up again (js/kelo-handoff.js, BUG-111)', () => {
  // Before: he stopped at a half squat with his hands 36 cm above it, and it stood up straight in one frame
  const go = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM, PICK, AXE, ROD]) it(spec[0], () => {
    const r = go.lay(spec), what = JSON.stringify(r);
    assert.ok(r.laid && r.flat < 6 && Math.abs(r.lies.low) < 0.5, 'flat on the ground: ' + what);
    for (const k of ['down', 'up', 'held']) assert.ok(r[k].palms < 15 && r[k].step < 9 && r[k].low > -5, k + ': ' + what);
    assert.equal(r.crossed, 0);
  });
});
describe('taken off the Storehouse belt (BUG-102)', () => {
  // Before: a rake stood head down on the belt and was turned end over end through it, his palms up to 74 cm off
  const go = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM]) it(spec[0], () => {
    const r = go.belt(spec), what = JSON.stringify(r);
    assert.ok(r.turn < 45 && r.low > -4 && r.palms < 18 && r.step < 9 && r.crossed === 0, what);
  });
});
