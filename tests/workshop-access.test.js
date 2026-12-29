'use strict';

// Jeremiah (2026-12-07): Kelo reaches every Workshop machine and station through the doors and aisles,
// never through a machine. Every route he walks inside (from the staff door and from the freight elevator's
// gate to each machine's and station's stand, and back) is checked against every footprint on that floor.
// (about a minute and a half: the route finder is run 232 times over the whole main bundle)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('Workshop access: no route goes through a machine, every stand is reachable', () => {
  it('floors 1-3: stands outside other footprints, every route found and clear of every footprint but its own', () => {
    const { run } = loadBundle();
    const res = JSON.parse(run(`(() => {
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      const site = workshopSite();
      const out = [];
      for (const f of [1, 2, 3]) {
        workshopTrip.floor = f;
        const pts = workshopMachinesOn(f).map(d => ({ name: d.key, ...machineStand(d), own: machineCircles(d) }));
        if (f === 1) {
          // the welding table: where he really stands to weld (js/welding.js weldStandLocal, in front of the
          // table); the work bench: its station stand
          pts.push({ name: 'station:weld', ...weldStandLocal() });
          pts.push({ name: 'station:bench', ...workshopStationStandLocal('bench') });
          const wi = site.walkIn[site.walkIn.length - 1];
          pts.push({ name: 'door', x: wi.x, z: wi.z });
        }
        pts.push({ name: 'liftgate', x: WS_LIFT.x, z: WS_LIFT_GATE });
        const raw = wsObstacles(f);
        const isOwn = (c, p) => (p.own || []).some(o => o.x === c.x && o.z === c.z);
        const standInside = pts.filter(p => raw.some(c => !isOwn(c, p) && Math.hypot(p.x - c.x, p.z - c.z) < c.r - 1e-6)).map(p => p.name);
        const hubs = pts.map((p, k) => k).filter(k => pts[k].name === 'door' || pts[k].name === 'liftgate');
        const todo = [];
        hubs.forEach(h => pts.forEach((_, k) => { if (k !== h) { todo.push([h, k]); todo.push([k, h]); } }));
        const noRoute = [], hits = [];
        let minClear = Infinity;
        for (const [i, j] of todo) {
          const found = routeInsideOrNull(site, pts[i], pts[j]);
          if (!found) { noRoute.push(pts[i].name + '>' + pts[j].name); continue; }
          const path = [pts[i], ...found];
          for (let s = 0; s < path.length - 1; s++) {
            const a = path[s], b = path[s + 1], dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1e-9;
            raw.forEach(c => {
              if (isOwn(c, pts[i]) || isOwn(c, pts[j])) return;
              const u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / L2));
              const d = Math.hypot(a.x + dx * u - c.x, a.z + dz * u - c.z) - c.r;
              minClear = Math.min(minClear, d);
              if (d < -1e-6) hits.push(pts[i].name + '>' + pts[j].name);
            });
          }
        }
        out.push({ f, routes: todo.length, standInside, noRoute, hits: [...new Set(hits)], minClear });
      }
      return JSON.stringify(out);
    })()`));
    for (const f of res) {
      assert.deepEqual(f.standInside, [], `floor ${f.f}: stands inside another footprint`);
      assert.deepEqual(f.noRoute, [], `floor ${f.f}: no route`);
      assert.deepEqual(f.hits, [], `floor ${f.f}: routes through a footprint`);
      assert.ok(f.minClear >= -1e-6, `floor ${f.f}: min clearance ${f.minClear}`);
    }
  });

  it('with the way blocked he does not walk through: he looks again for minutes, says so, and only then is the walk refused', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      WAY.LONG_MS = 10000; let T = performance.now(); performance.now = () => T; setTimeout = (f, ms = 0) => { T += ms; Promise.resolve().then(f); return 1; };   // (it searches one amount of room a frame; he looks again for WAY.LONG_MS, js/findaway.js, on this clock)
      wsGroup = wsGroup || { position: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      const site = workshopSite();
      workshopTrip.floor = 1;
      // a ring of things round the target: no way in
      const to = { x: 0, z: 0 };
      const ring = []; for (let a = 0; a < Math.PI * 2; a += 0.3) ring.push({ x: Math.cos(a) * 1.2, z: Math.sin(a) * 1.2, r: 0.5 });
      const s2 = { ...site, obstacles: () => ring, nodes: site.nodes };
      const route = routeInsideOrNull(s2, { x: 5, z: 5 }, to);
      let refused = false, walked = 0;
      tripWalk = () => { walked++; return Promise.resolve(); }; renderAllUI = () => {};
      await wsWalkTo(s2, { x: 5, z: 5 }, to).then(() => {}, () => { refused = true; });
      return JSON.stringify({ route, speech: state.speechBubble, refused, walked });
    })()`));
    assert.equal(r.route, null);
    assert.equal(r.refused, true); assert.equal(r.walked, 0, 'not a step');
    assert.match(r.speech, /in the way/);
  });
});
