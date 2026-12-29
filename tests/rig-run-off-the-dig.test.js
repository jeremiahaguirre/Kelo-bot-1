'use strict';

// The low-loader's straight run to where it lets a machine down was planned past his dirt piles and holes, and the driving stopped it at them: with the
// excavator on its deck it stood 2 u beside the very pile it was to load, backed out and came again.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const run = site => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/mining.js', 'js/vehicles.js', 'js/lowloader.js']);
  // (north up x 72 from z -10 to -68, the heading PI / 2)
  return runInCtx(ctx, `llDrawnNear = () => false; state.digSites = ${JSON.stringify(site ? [site] : [])}; llRunClear({ id: 'll' }, { x: 72, z: -10 }, Math.PI / 2, 58)`);
};

describe('the low-loader\'s run to where it lets a machine down', () => {
  it('is clear with no dig near it', () => {
    assert.equal(run(null), true);
    assert.equal(run({ id: 'd', x: 80, z: -42, depth: 1.6, dirt: 4, pile: { dx: 4.2, dz: 0.8 } }), true, 'the pile on the far side of the hole');
    assert.equal(run({ id: 'd', x: 76, z: 5, depth: 1.6, dirt: 4, pile: { dx: -4.2, dz: 0.8 } }), true, 'a pile behind where it begins');
  });
  it('is not where a pile or a hole reaches into it', () => {
    assert.equal(run({ id: 'd', x: 80, z: -42, depth: 1.6, dirt: 4, pile: { dx: -4.2, dz: 0.8 } }), false, 'the pile');
    assert.equal(run({ id: 'd', x: 74, z: -42, depth: 2, dirt: 0 }), false, 'the hole');
  });
});
