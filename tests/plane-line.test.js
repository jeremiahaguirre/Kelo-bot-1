'use strict';
// The airplane's line (js/assembly.js planeLinePoints, js/flight.js): no turn tighter than its circle, whatever places the
// tour picks; it ends in line with the strip; a go-around carries on from where it is and the way it heads.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');
const { ctx, run } = loadBundle();
run(`getIslandGroundHeight = () => 0; flyTopAt = () => 0; buildFootprint = () => ({ width: 16 });
  var bendOf = plan => { // the sharpest turn over any 4 units of the way, as a radius; the largest gap between samples
    let r = Infinity, gap = 0; const n = plan.X.length, K = 8, H = i => Math.atan2(plan.X[i + 2] - plan.X[i], plan.Z[i + 2] - plan.Z[i]);
    for (let i = 1; i < n; i++) gap = Math.max(gap, Math.hypot(plan.X[i] - plan.X[i - 1], plan.Z[i] - plan.Z[i - 1]));
    for (let i = 0; i + K + 2 < n - 2; i++) { const t = Math.abs(manWrap(H(i + K) - H(i))); if (t > 1e-3) r = Math.min(r, K * plan.STEP / t); }
    return { r, gap };
  };`);

test('sixty tours: every turn at its circle or wider, lined up with the strip at the end', () => {
  const out = JSON.parse(run(`(() => { let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, out = [];
    for (let k = 0; k < 60; k++) {
      const start = { x: 30, z: -5 }, u = { x: 0, z: 1 }, tour = Array.from({ length: 1 + k % 4 }, () => ({ name: 'p', x: -250 + rnd() * 600, z: -300 + rnd() * 380 }));
      const plan = planeCircuitFor(start, u, tour), b = bendOf(plan), n = plan.X.length;
      out.push({ ...b, near: Math.max(...tour.map(p => { let d = Infinity; for (let i = 0; i < n; i++) d = Math.min(d, Math.hypot(plan.X[i] - p.x, plan.Z[i] - p.z)); return d; })),
        end: Math.hypot(plan.X[n - 1] - start.x, plan.Z[n - 1] - start.z - PLANE_FLIGHT.stopAt), side: Math.max(...Array.from({ length: 100 }, (_, i) => Math.abs(plan.X[n - 1 - i] - start.x))) });
    } return JSON.stringify(out); })()`));
  out.forEach((o, k) => {
    assert.ok(o.r > 14, `tour ${k}: a turn of ${o.r.toFixed(1)} u`);
    assert.ok(o.gap < 0.75, `tour ${k}: ${o.gap} u between samples`);
    assert.ok(o.near < 1, `tour ${k}: ${o.near} u past a place on it`);
    assert.ok(o.end < 0.6 && o.side < 0.1, `tour ${k}: ends ${o.end} u off, ${o.side} u beside the strip`);
  });
});

test('going round: on from the same spot and heading', () => {
  const o = JSON.parse(run(`(() => {
    const start = { x: 30, z: -5 }, u = { x: 0, z: 1 }, plan = planeCircuitFor(start, u, [{ name: 'a', x: -100, z: -120 }]);
    const f = { plan, s: 0, pitch: 0, bank: 0, heading: 0, done: false }; let turn = 0, step = 0, dy = 0, went = 0, last = null;
    flyStripClear = () => ({ clear: went++ > 0, why: 'a deer' });
    for (let i = 0; i < 200000 && !f.done; i++) { planeFlightAdvance(f, 1 / 60); const p = planePoseAt(f.plan, f.s);
      if (last) { turn = Math.max(turn, Math.abs(manWrap(f.heading - last.h))); step = Math.max(step, Math.hypot(p.x - last.x, p.z - last.z)); dy = Math.max(dy, Math.abs(p.y - last.y)); } last = { ...p, h: f.heading }; }
    return JSON.stringify({ done: f.done, round: f.goneRound, turn, step, dy, longer: f.plan.sEnd > plan.sEnd + 100 }); })()`));
  assert.ok(o.done && o.round && o.longer);
  assert.ok(o.turn < 0.06, `${o.turn} rad in a step`); assert.ok(o.step < 0.3, `${o.step} u in a step`); assert.ok(o.dy < 0.3, `${o.dy} u up or down in a step`);
});
