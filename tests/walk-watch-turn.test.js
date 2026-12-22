'use strict';
// The stuck watch (js/scene.js walkWatch) and a vehicle turning round on short legs: no nearer to its goal, and not
// stuck; standing still without turning still is (BUG-99, a tractor leaving the spreader's hitch).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

test('turn legs are not stuck, standing still is', () => {
  const { run } = loadBundle();
  const gaveUp = turning => run(`(() => {
    let n = 0; const keep = walkGiveUp; walkGiveUp = () => { n++; };
    state.riding = 'v'; state.botPos = { x: 0, z: 0 }; Object.assign(walkStuck, { key: '', wp: null, fails: 0, secs: 0 });
    drvState.turning = ${turning}; drvState.backoff = null; drvState.pullOn = null;
    for (let i = 0; i < 100; i++) { currentPath = [{ x: 100, z: 0 }]; walkWatch(0, 0, 0.1, 'goal'); }
    walkGiveUp = keep; drvState.turning = false; state.riding = null; return n;
  })()`);
  assert.equal(gaveUp(true), 0);
  assert.ok(gaveUp(false) > 0);
});
