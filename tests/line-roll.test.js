'use strict';
// Floor 2's three small machines on the hand pallet truck (js/electronicsroll.js): the way ends with the machine in its place to the
// millimetre, the truck only rolls along its forks or turns about its rollers, and the forks go in between the feet.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

const { run } = loadReal(); run('renderAllUI = () => {}; savePersistentBrainState = () => {};');
const J = c => JSON.parse(run(`JSON.stringify(${c})`));

describe('The small machines on the pallet truck', () => {
  for (const key of ['aoi', 'pcbmill', 'laser']) it(key, () => {
    const { way, end, at, start, L } = J(`(() => { const w = lineRollWay('${key}'); return { way: w, end: lineRollAt('${key}', w[w.length - 1]), start: lineRollAt('${key}', w[0]), at: smtAt('${key}'), L: WS_LIFT }; })()`);
    const off = Math.hypot(end.machine.x - at.x, end.machine.z - at.z) / 1.6, turn = Math.abs(Math.atan2(Math.sin(end.ry - at.ry), Math.cos(end.ry - at.ry)));
    assert.ok(off < 0.001 && turn < 1e-6, `${(off * 1000).toFixed(1)} mm from its place`);
    for (const p of [start.machine, start.he]) assert.ok(Math.abs(p.x - L.x) < L.w / 2 && Math.abs(p.z - L.z) < L.d / 2, 'it starts on the platform, he too');
    for (let i = 1; i < way.length; i++) {
      const a = way[i - 1], b = way[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d < 1e-6) continue;
      assert.ok(Math.abs(b.h - a.h) < 1e-6 && Math.abs(dx * Math.cos(a.h) - dz * Math.sin(a.h)) < 1e-3 * d, `leg ${i} runs along the forks`);
    }
  });
});
