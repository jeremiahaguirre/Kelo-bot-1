'use strict';

// AAA criterion 1 (smooth frame rate): straightening Kelo's long routes (js/scene.js segmentClear) probed
// every obstacle in the valley at every sample of every leg; a walk to the quarry took 356 ms in one frame
// (measured in the built site). segmentClear now probes only the obstacles that can reach the segment.
// It must give exactly the old answer for every segment, target and obstacle shape, and do far less work.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('segmentClear: same answers, far fewer obstacle probes', () => {
  it('matches testing every obstacle at every sample on 4000 random segments', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      footLakeOff = true;   // (obstacles only: the lake's rule is tests/foot-lake.test.js)
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      const obs = [];
      for (let i = 0; i < 260; i++) {
        const x = -150 + rnd() * 300, z = -150 + rnd() * 300;
        if (rnd() < 0.5) obs.push({ x, z, r: rnd() * 3 });
        else obs.push({ x, z, hw: 0.3 + rnd() * 8, hd: 0.3 + rnd() * 8, rot: rnd() < 0.5 ? 0 : rnd() * Math.PI });
      }
      worldObstacles.length = 0;
      obs.forEach(o => worldObstacles.push(o));
      // The old way: every obstacle at every sample
      const oldClear = (ax, az, bx, bz, target) => {
        const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          if (pointBlocked(ax + (bx - ax) * t, az + (bz - az) * t, target)) return false;
        }
        return true;
      };
      let probes = 0;
      const probe0 = obstacleProbe;
      let same = 0, differ = [], clear = 0, oldProbes = 0, newProbes = 0;
      for (let k = 0; k < 4000; k++) {
        const ax = -160 + rnd() * 320, az = -160 + rnd() * 320;
        const len = k % 4 === 0 ? rnd() * 3 : rnd() * 120, ang = rnd() * Math.PI * 2;
        const bx = ax + Math.cos(ang) * len, bz = az + Math.sin(ang) * len;
        // the target: the end point, or (sometimes) a spot inside a round obstacle, which it then ignores
        const o = obs[k % obs.length];
        const target = k % 3 === 0 && o.hw === undefined ? { x: o.x, z: o.z } : { x: bx, z: bz };
        obstacleProbe = (...a) => { probes++; return probe0(...a); };
        probes = 0; const a = oldClear(ax, az, bx, bz, target); oldProbes += probes;
        probes = 0; const b = segmentClear(ax, az, bx, bz, target); newProbes += probes;
        obstacleProbe = probe0;
        if (a === b) same++; else differ.push([ax, az, bx, bz, a, b]);
        if (b) clear++;
      }
      return JSON.stringify({ same, differ: differ.slice(0, 3), clear, oldProbes, newProbes });
    })()`));
    assert.deepEqual(r.differ, [], 'every answer as before');
    assert.equal(r.same, 4000);
    assert.ok(r.clear > 400 && r.clear < 3600, `a mix of clear and blocked segments (${r.clear} clear)`);
    assert.ok(r.newProbes * 10 < r.oldProbes, `at least 10x fewer probes (${r.newProbes} vs ${r.oldProbes})`);
  });
});
