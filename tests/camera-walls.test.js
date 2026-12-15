'use strict';

// AAA criterion 3: the camera never goes through walls or buildings (Explore and Follow, js/explore.js).
// exploreHardPull draws the lens in along its line to what it looks at, to just in front of the first
// building box the line enters below its roof. Checked on random boxes (turned, of every size, with
// their roofs) and random camera lines: the lens left by the rule is never inside a box, below its roof,
// unless what the camera looks at is inside that box (an indoor trip); a line that clears every box
// keeps its whole length; a line over a roof is left alone. Without the rule (main) every line through
// a wall kept its full length, with the lens inside the building.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('camera against walls: exploreHardPull', () => {
  it('leaves the lens outside every building box on 3000 random camera lines', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      if (typeof exploreHardPull !== 'function') return JSON.stringify({ missing: true });
      // (the test sandbox's Vector3 is a stub: the offset's scaling, and plain points)
      exploreHardOff.multiplyScalar = function (k) { this.x *= k; this.y *= k; this.z *= k; return this; };
      const V = (x, y, z) => ({ x, y, z });
      const offOf = s => { const cp = Math.cos(s.pitch); return V(Math.sin(s.yaw) * cp * s.dist, Math.sin(s.pitch) * s.dist, Math.cos(s.yaw) * cp * s.dist); };
      const along = (T, o, k) => V(T.x + o.x * k, T.y + o.y * k, T.z + o.z * k);
      let seed = 11;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      globalThis.getAnalyticalGroundHeight = () => 0;
      const boxes = [];
      for (let i = 0; i < 60; i++) {
        const b = { x: -60 + rnd() * 120, z: -60 + rnd() * 120, hw: 0.5 + rnd() * 9, hd: 0.5 + rnd() * 9, rot: rnd() < 0.4 ? 0 : rnd() * Math.PI, r: 0 };
        boxes.push(b);
        exploreRoofs.set(b, 2 + rnd() * 12);
      }
      worldObstacles.length = 0;
      boxes.forEach(b => worldObstacles.push(b));
      const inside = (b, x, y, z, m) => {
        const cs = Math.cos(b.rot), sn = Math.sin(b.rot), lx = (x - b.x) * cs - (z - b.z) * sn, lz = (x - b.x) * sn + (z - b.z) * cs;
        return Math.abs(lx) < b.hw + m && Math.abs(lz) < b.hd + m && y < exploreRoofs.get(b) + m;
      };
      let lensInside = 0, pulled = 0, kept = 0, visits = 0, clearCut = 0, n = 0, worst = null;
      while (n < 3000) {
        const T = V(-70 + rnd() * 140, 0.4 + rnd() * 3, -70 + rnd() * 140);
        const holders = boxes.filter(b => inside(b, T.x, T.y, T.z, 0));
        const shown = { target: T, yaw: rnd() * Math.PI * 2, pitch: 0.12 + rnd() * 1.2, dist: 5 + rnd() * 40 };
        const f = exploreHardPull(shown);
        const off = offOf(shown);
        const L = along(T, off, f);
        n++;
        if (holders.length) visits++;
        if (f < 1) pulled++; else kept++;
        // (0.1 units: the closest the rule ever draws the lens in, right up against what it looks at)
        const bad = boxes.find(b => !holders.includes(b) && inside(b, L.x, L.y, L.z, 0) && f * shown.dist > 0.1 + 1e-6);
        if (bad) { lensInside++; if (!worst) worst = { T, f, dist: shown.dist }; }
        // a line that never comes near a box (sampled every few cm) keeps its full length
        let meets = false;
        for (let s = 0; s <= 800 && !meets; s++) { const P = along(T, off, s / 800); meets = boxes.some(b => !holders.includes(b) && inside(b, P.x, P.y, P.z, EXPLORE_WALL_ROOM + 0.1)); }
        if (!meets && f < 1) clearCut++;
      }
      return JSON.stringify({ lensInside, pulled, kept, visits, clearCut, worst });
    })()`));
    assert.ok(!r.missing, 'exploreHardPull exists');
    assert.equal(r.lensInside, 0, 'the lens is never left inside a building box: ' + JSON.stringify(r.worst));
    assert.equal(r.clearCut, 0, 'a line that meets no box keeps its full length');
    assert.ok(r.pulled > 300 && r.kept > 300, `a fair mix of lines through walls (${r.pulled}) and clear lines (${r.kept})`);
  });

  it('a camera above a roof is left alone; the same line below the roof is drawn in to the wall', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      globalThis.getAnalyticalGroundHeight = () => 0;
      exploreHardOff.multiplyScalar = function (k) { this.x *= k; this.y *= k; this.z *= k; return this; };
      const b = { x: 0, z: 10, hw: 5, hd: 3, rot: 0, r: 0 };
      exploreRoofs.set(b, 6);
      worldObstacles.length = 0; worldObstacles.push(b);
      // looking from the south (z -), the camera behind the house to the north (yaw 0: +z)
      const T = { x: 0, y: 1, z: 0 };
      const low = exploreHardPull({ target: T, yaw: 0, pitch: 0.15, dist: 20 });
      const high = exploreHardPull({ target: T, yaw: 0, pitch: 1.2, dist: 20 });
      return JSON.stringify({ low, lowDist: low * 20, high });
    })()`));
    assert.equal(r.high, 1);
    // the wall is at z 7; with 0.45 room the lens stops about 6.55 along (cos 0.15 of the line is flat)
    assert.ok(r.lowDist > 6.3 && r.lowDist < 6.7, `drawn in to just before the wall (${r.lowDist.toFixed(2)})`);
  });
});
