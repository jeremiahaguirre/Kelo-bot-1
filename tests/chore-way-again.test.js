'use strict';
// BUG-529: he could not get to the jackhammer he had left lying, and asked for the same way at every look: 330 searches in 13 s.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
test('a way that is not there is asked for again after a moment, not at every look; one that opens is taken', async () => {
  const { run } = loadBundle();
  const r = JSON.parse(await run(`(async () => { let now = 1e12; const D = Date.now, S = setTimeout; Date.now = () => now; let asked = 0, open = Infinity;
    const walk = () => { const t = state.targetPos, p = state.botPos; if (t.x === p.x && t.z === p.z) return; if (now < open) { asked++; walkGiveUp('no-path'); return; } state.botPos = { x: t.x, z: t.z }; };
    setTimeout = (f, ms) => { for (let i = 0; i < (ms || 0); i += 33) { now += 33; walk(); } Promise.resolve().then(f); return 0; };
    renderAllUI = () => {}; solidShutIn = () => false; solidStandSpot = (x, z) => ({ x, z }); walkGoalFor = q => q; choreRolls = () => false;
    const go = async at => { asked = 0; open = now + at; state.botPos = { x: 9, z: -21.4 }; const t0 = now, there = await choreGo(10.2, -22.4, 0.2); return [there, asked, (now - t0) / 1000]; };
    try { return JSON.stringify([await go(Infinity), await go(5000)]); } finally { Date.now = D; setTimeout = S; } })()`));
  assert.equal(r[0][0], false); assert.ok(r[0][1] >= 3 && r[0][1] <= 6, `${r[0][1]} searches`); assert.ok(r[0][2] > 7 && r[0][2] < 12, `${r[0][2]} s`);
  assert.equal(r[1][0], true); assert.ok(r[1][2] < 7.5, `${r[1][2]} s`);
});
