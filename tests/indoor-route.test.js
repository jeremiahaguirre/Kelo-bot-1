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
      let differ = 0, same = 0, none = 0, oldChecks = 0, newChecks = 0, handed = 0, firstDiff = null;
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
          handed += circles.length;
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
      return JSON.stringify({ same, differ, none, oldChecks, newChecks, handed, firstDiff });
    })()`));
    console.log(`circle checks: ${r.newChecks} (${r.handed} gone through) vs ${r.oldChecks} before`);
    assert.equal(r.differ, 0, 'every route as before: ' + JSON.stringify(r.firstDiff));
    assert.equal(r.same, 300);
    assert.ok(r.none < 150, `most walks find a way (${300 - r.none})`);
    assert.ok(r.newChecks * 5 < r.oldChecks, `at least 5x fewer circle checks (${r.newChecks} vs ${r.oldChecks})`);
    // (only the circles in the line's own direction are handed to the check: 150 ms in one go for a walk out before)
    assert.ok(r.handed * 20 < r.oldChecks, `at least 20x fewer circles gone through (${r.handed} vs ${r.oldChecks})`);
  });
});

// Walking out of the Workshop looks for a way to four doors in one go (wsWalkOut): the lines between its spots
// are looked at once, not again for every door (150 ms measured once in the running game). Same routes as with
// nothing remembered, also when something was moved in between.
describe('indoor routes: what was found out for one walk serves the next', () => {
  it('finds the ways out of the Workshop with far fewer checks the second time, and the same routes', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const site = workshopSite(), base = wsObstacles(1), h = wsHangarLocal();
      let moved = 0;
      site.obstacles = () => moved ? base.concat([{ x: 0, z: 0, r: 1.2 }]) : base;
      const inside = site.walkIn[site.walkIn.length - 1];
      const goals = [inside, ...[-3, 0, 3].map(d => ({ x: h.doorX + d, z: h.z1 - 0.7 }))];
      const starts = workshopMachinesOn(1).map(m => m.stand || m.local).filter(p => p && Number.isFinite(p.x)).slice(0, 6).concat([{ x: 0, z: 0.5 }, { x: 3, z: -17 }]);
      const clear0 = indoorSegmentClear;
      let lines = 0;
      indoorSegmentClear = (p, q, c) => { lines++; return clear0(p, q, c); };
      const walk = (a, fresh) => goals.map(g => { if (fresh && typeof indoorSeenTables !== 'undefined') indoorSeenTables = []; return routeInsideOrNull(site, a, g); });
      let differ = 0, found = 0;
      starts.forEach((a, i) => { moved = i % 3 === 2 ? 1 : 0; const p = walk(a, false), q = walk(a, true); if (JSON.stringify(p) !== JSON.stringify(q)) differ++; found += p.filter(Boolean).length; });
      moved = 0;
      const count = f => { lines = 0; f(); return lines; };
      if (typeof indoorSeenTables !== 'undefined') indoorSeenTables = [];
      const four = count(() => walk(starts[0], false)), again = count(() => walk(starts[0], false)), fresh = count(() => walk(starts[0], true));
      indoorSegmentClear = clear0;
      return JSON.stringify({ differ, found, n: starts.length * 4, four, again, fresh });
    })()`));
    assert.equal(r.differ, 0);
    assert.ok(r.found > r.n / 2, `ways found: ${r.found} of ${r.n}`);
    // (against the same four walks with nothing remembered: how much the first of them costs depends on the floor)
    // (what is left the second time are the lines from where he starts and to the doors. With floor 1 at real size the whole search costs a quarter
    // less, 176 instead of 236 thousand lines, and those stay about the same, 10 for 9 thousand: 1 in 17 instead of 1 in 25)
    // (11500 since 2026-12-29, 11000 before: the count is how much stands on floor 1, and the welding helmet's post at the robot cell is one thing more: 10814 lines without
    // it, 11243 with it; no place within reach of the cell that is clear of the aisle, door 4 and the pallet truck's ways costs less than 11072. The 15 times below guard the rule)
    assert.ok(r.again <= 11500, `the second search looks at ${r.again} lines`);
    assert.ok(r.four * 2 < r.fresh && r.again * 15 < r.fresh, `lines checked for the four doors: ${r.four}, a second time ${r.again}, with nothing remembered ${r.fresh}`);
  });
});

// Jeremiah (2026-12-16, "did you check and fix the work bench and welding station?"): the welding table
// and the work bench stand in the Workshop's north wing (WORKSHOP_STATIONS.weld (-2.8, -17.6) and .bench
// (2.8, -17.6), floor 1). Their footprints were two small circles each, which left the welder's cart, the
// stock rack and the table's corners out. Every walk to them (from the staff door, the freight elevator's gate
// and door 5 from the hangar), and between the spots he works from at the welder, keeps his body clear of
// the measured footprint boxes; no stand is inside one; every box corner is inside the circles that stand for it.
describe('indoor routes: the welding table and the work bench in the north wing', () => {
  it('reaches the weld stand, the welder spots and the bench from every door, clear of their real footprints', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      const site = workshopSite();
      workshopTrip.floor = 1;
      const boxes = [];
      ['weld', 'bench'].forEach(k => { const st = WORKSHOP_STATIONS[k]; st.foot.forEach(([x0, x1, z0, z1]) => boxes.push({ k, x0: st.local.x + x0, x1: st.local.x + x1, z0: st.local.z + z0, z1: st.local.z + z1 })); });
      // every corner of a box is inside one of the circles that stand for it
      const circles = wsObstacles(1).filter(c => c.station);
      const uncovered = [];
      boxes.forEach(b => [[b.x0, b.z0], [b.x0, b.z1], [b.x1, b.z0], [b.x1, b.z1]].forEach(([x, z]) => {
        if (!circles.some(c => c.station === b.k && Math.hypot(x - c.x, z - c.z) <= c.r + 1e-6)) uncovered.push(b.k + ':' + x.toFixed(2) + ',' + z.toFixed(2));
      }));
      const wl = (s) => { const st = WORKSHOP_STATIONS.weld; return { x: st.local.x + WELD_SPOTS[s].x, z: st.local.z + WELD_SPOTS[s].z }; };
      const wi = site.walkIn[site.walkIn.length - 1], hd = WS_WING.doors.hangar, wb = wsWingBounds();
      const from = { door: { x: wi.x, z: wi.z }, liftgate: { x: WS_LIFT.x, z: WS_LIFT_GATE }, door5: { x: wb.x0 + 0.7, z: hd.z } };
      const to = { weld: weldStandLocal(), weldFront: wl('front'), weldSide: wl('side'), bench: workshopStationStandLocal('bench') };
      const BODY = 0.4;   // half his width (he is about 0.8 wide)
      const gap = (p, b) => Math.hypot(Math.max(0, b.x0 - p.x, p.x - b.x1), Math.max(0, b.z0 - p.z, p.z - b.z1));
      // (a spot he works from is right up to the thing, the welder's front panel 0.23 from its cart: outside
      // every footprint, and a body's width from every other one)
      const own = (p) => boxes.filter(b => gap(p, b) < BODY);
      const standIn = Object.entries(to).filter(([, p]) => boxes.some(b => gap(p, b) < 0.15) || own(p).length > 1).map(([n]) => n);
      const noRoute = [], hits = [];
      let minGap = Infinity;
      const walk = (n, a, b, body = BODY) => {
        const route = routeInsideOrNull(site, a, b);
        if (!route) { noRoute.push(n); return; }
        const path = [a, ...route];
        for (let s = 0; s < path.length - 1; s++) {
          const p = path[s], q = path[s + 1], L = Math.hypot(q.x - p.x, q.z - p.z), m = Math.max(1, Math.ceil(L / 0.05));
          for (let i = 0; i <= m; i++) {
            const pt = { x: p.x + (q.x - p.x) * i / m, z: p.z + (q.z - p.z) * i / m };
            // (within a body's width of a spot he works from, the thing he works at may be as close as it is there)
            const near = [a, b].filter(e => Math.hypot(pt.x - e.x, pt.z - e.z) < BODY);
            boxes.forEach(bx => {
              const g = gap(pt, bx), need = near.length ? Math.min(body, ...near.map(e => gap(e, bx))) : body;
              minGap = Math.min(minGap, g);
              if (g < need - 1e-6) hits.push(n + ' ' + bx.k + ' ' + pt.x.toFixed(2) + ',' + pt.z.toFixed(2));
            });
          }
        }
      };
      Object.entries(from).forEach(([fn, a]) => Object.entries(to).forEach(([tn, b]) => { walk(fn + '>' + tn, a, b); walk(tn + '>' + fn, b, a); }));
      // (from spot to spot at the welder, js/welding.js weldWalkTo: the side spot is 0.42 from the cart, so
      // these short steps keep at least 0.25 from it, his trunk, his arms in)
      walk('weld>weldFront', to.weld, to.weldFront, 0.25); walk('weldFront>weldSide', to.weldFront, to.weldSide, 0.25); walk('weldSide>weld', to.weldSide, to.weld, 0.25);
      walk('weldSide>weldFront', to.weldSide, to.weldFront, 0.25);
      walk('weld>bench', to.weld, to.bench); walk('bench>weld', to.bench, to.weld);
      return JSON.stringify({ uncovered, standIn, noRoute, hits: [...new Set(hits)].slice(0, 8), nHits: hits.length, minGap, wings: Object.values(to).map(p => workshopAreaAt(p.x + WORKSHOP_SITE.x, p.z + WORKSHOP_SITE.z)) });
    })()`));
    console.log(`weld/bench routes: closest approach to a footprint ${r.minGap.toFixed(2)} u`);
    assert.deepEqual(r.uncovered, [], 'every footprint corner covered');
    assert.deepEqual(r.wings, ['wing', 'wing', 'wing', 'wing'], 'the stands are in the north wing');
    assert.deepEqual(r.standIn, [], 'no stand inside a footprint (with his body)');
    assert.deepEqual(r.noRoute, [], 'a way to every stand and back');
    assert.equal(r.nHits, 0, 'no walk through the table, the welder, the racks or the bench: ' + r.hits.join('; '));
  });
});
