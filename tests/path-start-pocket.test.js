'use strict';

// A walk can always start from where he stands (js/scene.js findPath). Soak SEED 42, twice in 30 minutes: he
// stood by the dock at (-10.81, 4.97), 0.57 u clear of a round r 1 object and of a prop post (his own radius is
// 0.55), but every grid cell next to his (0.75 u cells) was closer to one of them than that, and the one open
// diagonal was cut off by the no-corner rule. Every walk ended at once ("I can't find a way through there, so I'll
// stop here") and he stood there free for about 10 real minutes while his picks changed every half minute.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// (every obstacle within 6 u of the spot, read live from the game, 2026-12-16)
const OBSTACLES = `[
        { x: -10.7, z: 1.6, r: 1 },
        { x: -8.3, z: 1.6, r: 1 },
        { x: -10.7, z: 3.4, r: 1 },
        { x: -8.3, z: 3.4, r: 1 },
        { x: -15.35, z: 4.34, hw: 0.66, hd: 0.41, r: 0.78, rot: 0 },
        { x: -15.16, z: 3.72, hw: 0.72, hd: 0.14, r: 0.73, rot: 0 },
        { x: -15.76, z: 4, hw: 0.12, hd: 0.1, r: 0.15, rot: 0 },
        { x: -15.02, z: 4.34, hw: 0.41, hd: 0.39, r: 0.56, rot: 0 },
        { x: -14.58, z: 0.5, hw: 0.14, hd: 1.08, r: 1.09, rot: 0 },
        { x: -14.58, z: 2.58, hw: 0.14, hd: 1, r: 1.01, rot: 0 },
        { x: -14.49, z: 3.81, hw: 0.14, hd: 0.14, r: 0.2, rot: 0 },
        { x: -14.29, z: 0.5, hw: 0.24, hd: 1.39, r: 1.41, rot: 0 },
        { x: -14.37, z: 4.03, hw: 0.08, hd: 0.08, r: 0.12, rot: 0 },
        { x: -13.96, z: 2.3, hw: 0.41, hd: 0.96, r: 1.04, rot: 0 },
        { x: -19, z: 0.5, hw: 4.68, hd: 3.48, r: 5.83, rot: 0 },
        { x: -15.16, z: 5.78, hw: 0.48, hd: 0.48, r: 0.68, rot: 0 },
        { x: -10, z: 5.2, hw: 0.24, hd: 0.24, r: 0.34, rot: 0 },
        { x: -5.88, z: -0.2, hw: 0.72, hd: 1.2, r: 1.4, rot: 0 },
        { x: -5.88, z: 2.92, hw: 0.72, hd: 1.2, r: 1.4, rot: 0 },
        { x: -6.96, z: 1.6, hw: 0.08, hd: 1.99, r: 1.99, rot: 0 },
        { x: -6.7, z: 1.6, hw: 0.14, hd: 1.8, r: 1.81, rot: 0 },
        { x: -6.7, z: 4.16, hw: 0.14, hd: 0.76, r: 0.77, rot: 0 },
        { x: -6.48, z: 5.06, hw: 0.36, hd: 0.14, r: 0.39, rot: 0 },
        { x: -6.5, z: 5.15, hw: 0.17, hd: 0.5, r: 0.53, rot: 0 },
        { x: -6.5, z: 5.7, hw: 0.06, hd: 0.07, r: 0.09, rot: 0 },
        { x: -6.22, z: 5.32, hw: 0.1, hd: 0.08, r: 0.13, rot: 0 },
        { x: -2.88, z: 5.25, hw: 3.24, hd: 0.06, r: 3.24, rot: 0 },
        { x: -1.8, z: 1.6, hw: 5.09, hd: 3.65, r: 6.26, rot: 0 },
        { x: -9.5, z: 0.1, r: 0.35 }
      ]`;

describe('a walk out of a tight spot', () => {
  it('from the dock pocket: a path out, not just his own spot', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      worldObstacles.length = 0;
      for (const o of ${OBSTACLES}) worldObstacles.push(o);
      if (typeof invalidatePathCache === 'function') invalidatePathCache();
      const from = { x: -10.81, z: 4.97 }, to = { x: 9.19, z: 24.97 };
      const d0 = Math.min(...worldObstacles.map(o => obstacleProbe(o, from.x, from.z).d));
      const path = findPath(from, to);
      // (each leg of it clear of everything by his own radius)
      let legsClear = true, p = from;
      for (const w of path) { if (!segmentClear(p.x, p.z, w.x, w.z, to)) legsClear = false; p = w; }
      return JSON.stringify({ d0, n: path.length, partial: currentPathPartial, first: path[0], legsClear });
    })()`));
    assert.ok(r.d0 >= 0.55, 'he really fits there: ' + r.d0);
    assert.equal(r.partial, false, 'a way out: ' + JSON.stringify(r));
    assert.ok(r.n > 1, JSON.stringify(r));
    assert.ok(Math.hypot(r.first.x + 10.81, r.first.z - 4.97) > 0.3, 'it leads away from where he stands: ' + JSON.stringify(r));
    assert.equal(r.legsClear, true, 'the first step is one he can take');
  });
});
