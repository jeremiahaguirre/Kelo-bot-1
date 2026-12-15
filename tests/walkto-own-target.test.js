'use strict';

// walkTo (js/landscape.js) counts arrival only at the spot this walk set: a walk whose target another routine
// took over (a NetNode visit, a mail run) and who then stood at that other place did not "arrive" (it used to:
// it checked state.targetPos against itself).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('walkTo: arrival only at its own spot', () => {
  it('a takeover that walks him somewhere else is not an arrival', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      waitForArrival = async () => { state.targetPos = { x: 1.3, z: 6.4 }; state.botPos = { x: 1.3, z: 6.4 }; return true; };
      const ok = await walkTo({ x: 40, z: -30 }, 2);
      return JSON.stringify({ ok });
    })()`));
    assert.equal(r.ok, false);
  });
  it('a walk that gets to its own spot arrives', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
      const ok = await walkTo({ x: 40, z: -30 }, 2);
      return JSON.stringify({ ok });
    })()`));
    assert.equal(r.ok, true);
  });
});
