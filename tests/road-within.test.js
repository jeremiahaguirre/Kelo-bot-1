'use strict';
// js/roads.js roadWithin: the quick answer is the same as the distance to the centre line, at every point and reach.
const { it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
it('roadWithin says what roadCentreDistance says, for every road', () => {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js']);
  loadScript(ctx, 'js/roads.js');
  const r = JSON.parse(runInCtx(ctx, `(() => {
    let s = 7, n = 0, near = 0, wrong = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const r of KELO_ROADS) for (let i = 0; i < 400; i++) {
      const p = r.pts[Math.floor(rnd() * r.pts.length)], x = p[0] + (rnd() - 0.5) * 40, z = p[1] + (rnd() - 0.5) * 40, reach = r.w / 2 + [0, 0.4, 0.6][i % 3];
      const a = roadCentreDistance(r, x, z) < reach; n++; if (a) near++; if (a !== roadWithin(r, x, z, reach)) wrong++;
    }
    return JSON.stringify({ n, near, wrong });
  })()`));
  assert.equal(r.wrong, 0); assert.ok(r.near > 500 && r.near < r.n, JSON.stringify(r));
});
