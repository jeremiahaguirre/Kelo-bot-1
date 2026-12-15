'use strict';

// AAA criterion 1 (smooth frame rate): planning Kelo's walk inside the Workshop (js/basements.js
// routeInsideWith over the Workshop's node grid, about 600 spots and its machines) took 75-110 ms in one
// go when a Workshop walk started (CPU profile, scripts/perf-paths.mjs --cpu-profile). The search now
// skips the wall check for a step that would not be shorter, and indoorSegmentClear skips circles that
// cannot reach the segment. The routes must be exactly the old ones; the work must be far less.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('indoor routes: same routes, far less work', () => {
  it('gives the old route for 300 random walks round random machines, with far fewer circle checks', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      let seed = 5;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      let checks = 0;
      // The old way (main 074d7a2), with a count of circles looked at
      const oldClear = (a, b, circles) => {
        const dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1e-9;
        return circles.every(c => {
          checks++;
          const u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / len2));
          return Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) >= c.r - 1e-6;
        });
      };
      const oldRoute = (site, a, b, room) => {
        const circles = site.obstacles().map(c => {
          const near = Math.min(Math.hypot(a.x - c.x, a.z - c.z), Math.hypot(b.x - c.x, b.z - c.z));
          return { x: c.x, z: c.z, r: near > c.r ? Math.min(c.r + room, near - 0.02) : 0 };
        }).filter(c => c.r > 0);
        if (oldClear(a, b, circles)) return [b];
        const pts = [a, b, ...site.nodes.filter(n => circles.every(c => Math.hypot(n.x - c.x, n.z - c.z) > c.r))];
        const dist = pts.map(() => Infinity), prev = pts.map(() => -1), done = pts.map(() => false);
        dist[0] = 0;
        for (;;) {
          let u = -1;
          pts.forEach((_, i) => { if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i; });
          if (u < 0 || u === 1) break;
          done[u] = true;
          pts.forEach((p, v) => {
            if (done[v] || !oldClear(pts[u], p, circles)) return;
            const nd = dist[u] + Math.hypot(p.x - pts[u].x, p.z - pts[u].z);
            if (nd < dist[v]) { dist[v] = nd; prev[v] = u; }
          });
        }
        if (prev[1] < 0) return null;
        const out = [];
        for (let i = 1; i > 0; i = prev[i]) out.unshift(pts[i]);
        return out;
      };
      // The new way, counting the circles it looks at past the quick box test
      const clear0 = indoorSegmentClear;
      let differ = 0, same = 0, none = 0, oldChecks = 0, newChecks = 0, firstDiff = null;
      for (let k = 0; k < 300; k++) {
        const W = 8 + rnd() * 10, D = 6 + rnd() * 8;
        const nodes = [];
        for (let x = -W + 0.6; x <= W - 0.5; x += 0.9) for (let z = -D + 0.6; z <= D - 0.5; z += 0.9) nodes.push({ x, z });
        const machines = [];
        for (let i = 0; i < 10 + rnd() * 30; i++) machines.push({ x: -W + rnd() * 2 * W, z: -D + rnd() * 2 * D, r: 0.3 + rnd() * 1.6 });
        const site = { nodes, obstacles: () => machines };
        const a = { x: -W + rnd() * 2 * W, z: -D + rnd() * 2 * D }, b = { x: -W + rnd() * 2 * W, z: -D + rnd() * 2 * D };
        const room = [0.55, 0.42, 0.25, 0][k % 4];
        checks = 0; const o = oldRoute(site, a, b, room); oldChecks += checks;
        checks = 0;
        indoorSegmentClear = (p, q, circles) => {
          const minX = Math.min(p.x, q.x), maxX = Math.max(p.x, q.x), minZ = Math.min(p.z, q.z), maxZ = Math.max(p.z, q.z);
          circles.forEach(c => { if (!(c.x < minX - c.r || c.x > maxX + c.r || c.z < minZ - c.r || c.z > maxZ + c.r)) checks++; });
          return clear0(p, q, circles);
        };
        const n = routeInsideWith(site, a, b, room);
        indoorSegmentClear = clear0;
        newChecks += checks;
        if (JSON.stringify(o) === JSON.stringify(n)) same++; else { differ++; if (!firstDiff) firstDiff = { o, n }; }
        if (!o) none++;
      }
      return JSON.stringify({ same, differ, none, oldChecks, newChecks, firstDiff });
    })()`));
    console.log(`circle checks: ${r.newChecks} vs ${r.oldChecks} before`);
    assert.equal(r.differ, 0, 'every route as before: ' + JSON.stringify(r.firstDiff));
    assert.equal(r.same, 300);
    assert.ok(r.none < 150, `most walks find a way (${300 - r.none})`);
    assert.ok(r.newChecks * 5 < r.oldChecks, `at least 5x fewer circle checks (${r.newChecks} vs ${r.oldChecks})`);
  });
});
