// BUG-443: on a flight of stairs his back is the walk's, not the stroll's (which leans back and to one side: his head was in the next flight)
const { describe, it } = require('node:test'), assert = require('node:assert/strict');
const { run } = require('./north-real').loadReal();
describe('his back on the stairs', () => {
  it('upright on a flight and on the landing after it, the stroll as ever on the level', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { const was = keloFlightNow, out = {};
      for (const [name, on] of [['level', () => false], ['flight', () => true], ['landing', i => i < 60]]) {
        const a = { phase: 0 }; let n = 0, x = 0, z = 0;
        for (let i = 0; i < 150; i++) { keloFlightNow = () => (on(i) ? { stride: 0.8 } : null); const P = keloMcPose(a, 1 / 30, 0.8, 1, 0, true, 0); if (i >= 90) { n++; x += P[keloMcI.bodyX]; z += P[keloMcI.bodyZ]; } }
        out[name] = [x / n, z / n]; }
      keloFlightNow = was; return out; })())`));
    assert.ok(r.level[0] < -0.12 && Math.abs(r.level[1]) > 0.06, 'the stroll: ' + JSON.stringify(r));
    for (const k of ['flight', 'landing']) assert.ok(r[k][0] > 0 && Math.abs(r[k][1]) < 0.04, k + ' ' + JSON.stringify(r));
  });
});
