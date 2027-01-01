'use strict';
// js/pushtools.js pushWalkOn: a walk that did not get there is walked again, the job with the barrow is not over with it (BUG-805); after some tries it says so, and when he
// has let go of what he pushed meanwhile it does not go on without it
const { it } = require('node:test'), assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
it('a job\'s walk that was stopped is tried again, a few times', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { let n = 0, no = 2; sleep = async () => {}; pushWalk = async () => ++n > no; const out = [[await pushWalkOn(1, 2), n]];
    n = 0; no = 99; out.push([await pushWalkOn(1, 2), n]); n = 0; pushHeld = { key: 'barrow' }; pushWalk = async () => { n++; pushHeld = null; return false; }; out.push([await pushWalkOn(1, 2), n]); return JSON.stringify(out); })()`));
  assert.deepEqual(r, [[true, 3], [false, 4], [false, 1]]);
});
