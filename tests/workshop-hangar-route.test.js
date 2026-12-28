'use strict';

// Jeremiah (2026-12-08): the hangar is part of Kelo's indoor routes. From the welding table, the bench
// or the staff door to a hangar build bay he goes through door 5 (never through the wall between the
// hangar and the wing or the shop), round what stands on the floor; on the way out he takes the nearest
// door with a clear way, and with none he says so and stays put (no straight-line walk out).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const SETUP = `
  wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
  workshopTrip.floor = 1;
  const site = workshopSite();
  const S = WORKSHOP_SITE, hl = wsHangarLocal(), wb = wsWingBounds(), hd = WS_WING.doors.hangar, wallX = (hl.x1 + wb.x0) / 2;
  const toLocal = p => ({ x: p.x - S.x, z: p.z - S.z });
`;

describe('Workshop hangar: routes go through door 5', () => {
  it('weld table, bench and staff door to the hangar bays and back: found, through door 5 only, clear of every wall and machine', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      ${SETUP}
      const bay1 = workshopAssemblyBay(1), bay2 = workshopAssemblyBay(2);
      const hub = site.walkIn[site.walkIn.length - 1];
      const ends = [
        { name: 'weld', ...weldStandLocal() },
        { name: 'bench', ...workshopStationStandLocal('bench') },
        { name: 'door', x: hub.x, z: hub.z }
      ];
      const bays = [
        { name: 'bay1-side', ...toLocal({ x: bay1.x, z: bay1.z + bay1.d / 2 - 0.8 }) },
        { name: 'bay1-back', ...toLocal({ x: bay1.x + 3, z: bay1.z - bay1.d / 2 + 0.9 }) },
        { name: 'bay2', ...toLocal({ x: bay2.x, z: bay2.z }) }
      ];
      const raw = wsObstacles(1);
      const out = { noRoute: [], wrongCrossing: [], hits: [], crossings: 0, areas: {} };
      bays.forEach(b => { out.areas[b.name] = workshopAreaAt(S.x + b.x, S.z + b.z); });
      ends.forEach(e => { out.areas[e.name] = workshopAreaAt(S.x + e.x, S.z + e.z); });
      for (const e of ends) for (const b of bays) for (const [a, z] of [[e, b], [b, e]]) {
        const found = routeInsideOrNull(site, a, z);
        const tag = a.name + '>' + z.name;
        if (!found) { out.noRoute.push(tag); continue; }
        const path = [a, ...found];
        for (let s = 0; s < path.length - 1; s++) {
          const p = path[s], q = path[s + 1];
          if ((p.x - wallX) * (q.x - wallX) < 0) {
            out.crossings++;
            const zc = p.z + (q.z - p.z) * (wallX - p.x) / (q.x - p.x);
            if (Math.abs(zc - hd.z) > hd.w / 2) out.wrongCrossing.push(tag + '@' + zc.toFixed(2));
          }
          const dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz || 1e-9;
          raw.forEach(c => {
            if (Math.hypot(a.x - c.x, a.z - c.z) < c.r || Math.hypot(z.x - c.x, z.z - c.z) < c.r) return;
            const u = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.z - p.z) * dz) / L2));
            if (Math.hypot(p.x + dx * u - c.x, p.z + dz * u - c.z) < c.r - 1e-6) out.hits.push(tag);
          });
        }
      }
      out.hits = [...new Set(out.hits)];
      return JSON.stringify(out);
    })()`));
    assert.deepEqual(r.noRoute, []);
    assert.deepEqual(r.wrongCrossing, [], 'every crossing of the hangar wall is through door 5');
    assert.deepEqual(r.hits, [], 'no route touches a wall or a machine');
    assert.equal(r.crossings, 18, 'each of the 18 routes crosses the wall exactly once');
    assert.equal(r.areas['bay1-side'], 'hangar');
    assert.equal(r.areas.bay2, 'hangar');
    assert.equal(r.areas.weld, 'wing');
    assert.equal(r.areas.door, 'shop');
  });

  it('the straight line from the welding table to the hangar is blocked by the wall', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      ${SETUP}
      const a = weldStandLocal(), b = { x: hl.x1 - 3, z: a.z + 1 };
      return JSON.stringify({ clear: indoorSegmentClear(a, b, wsObstacles(1)) });
    })()`));
    assert.equal(r.clear, false);
  });

  it('walking out from the hangar takes the nearest clear door; with none he says so and does not walk', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      ${SETUP}
      WAY.LONG_MS = 10000; let T = performance.now(); performance.now = () => T; setTimeout = (f, ms = 0) => { T += ms; Promise.resolve().then(f); return 1; };   // (it pauses between searches, one a frame; he looks again for WAY.LONG_MS, js/findaway.js, on this clock)
      const walks = [];
      tripWalk = pts => { walks.push(pts.map(p => ({ x: +(p.x - S.x).toFixed(2), z: +(p.z - S.z).toFixed(2) }))); return Promise.resolve(); };
      renderAllUI = () => {};
      getIslandGroundHeight = () => 0;
      // from build bay 2 in the hangar: the hangar door is nearer than the staff door
      const from = toLocal({ x: workshopAssemblyBay(2).x, z: workshopAssemblyBay(2).z });
      indoorTrip.pos = { x: S.x + from.x, y: 0, z: S.z + from.z };
      const out1 = await wsWalkOut(site, from);
      const by = workshopTrip.exitBy;
      const end1 = walks[0][walks[0].length - 1];
      // now everything boxed in: no way out
      const ring = []; for (let a = 0; a < Math.PI * 2; a += 0.25) ring.push({ x: from.x + Math.cos(a) * 0.8, z: from.z + Math.sin(a) * 0.8, r: 0.3 });
      const s2 = { ...site, obstacles: () => ring };
      const before = walks.length;
      const out2 = await wsWalkOut(s2, from);
      return JSON.stringify({ out1, by, end1, out2, walked2: walks.length - before, speech: state.speechBubble, hz1: hl.z1 });
    })()`));
    assert.equal(r.by, 'the hangar door');
    assert.ok(r.out1 && r.end1.z > r.hz1 + 1, 'he ends outside the hangar door');
    assert.equal(r.out2, null);
    assert.equal(r.walked2, 0, 'no walk at all when there is no clear way');
    assert.match(r.speech, /can't find a clear way out/);
  });

  it('one search between pauses, the same door and way as searching them all at once, and none for a door that cannot win', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      ${SETUP}
      getIslandGroundHeight = () => 0;
      let sinceP = 0, worst = 0, n = 0;
      setTimeout = f => { sinceP = 0; Promise.resolve().then(f); return 1; };
      const search = routeInsideWith; routeInsideWith = (...a) => { n++; worst = Math.max(worst, ++sinceP); return search(...a); };
      const len = (a, r) => r.reduce((q, p, i) => q + Math.hypot(p.x - (i ? r[i - 1] : a).x, p.z - (i ? r[i - 1] : a).z), 0);
      const starts = workshopMachinesOn(1).map(m => m.stand || m.local).filter(p => p && Number.isFinite(p.x)).slice(0, 5).concat([{ x: hl.x1 - 3, z: hl.z1 - 6 }]);
      const bad = []; let mine = 0, all = 0;
      for (const here of starts) {
        const exits = wsExits(site), crow = e => Math.hypot(e.hub.x - here.x, e.hub.z - here.z);
        const a0 = n, best = await wsShortestWayOut(site, here, exits, len); mine += n - a0;
        const b0 = n, ways = exits.slice().sort((p, q) => crow(p) - crow(q)).slice(0, 4).map(e => ({ e, route: routeInsideOrNull(site, here, e.hub) })).filter(w => w.route).sort((p, q) => len(here, p.route) - len(here, q.route)); all += n - b0;
        if (JSON.stringify([best && best.e.name, best && best.route]) !== JSON.stringify([ways[0] && ways[0].e.name, ways[0] && ways[0].route])) bad.push(here);
        sinceP = 0;
      }
      // (the comparison's own searches go in one frame: counted apart)
      worst = 0; sinceP = 0; await wsShortestWayOut(site, starts[0], wsExits(site), len);
      return JSON.stringify({ bad, worst, mine, all, starts: starts.length });
    })()`));
    assert.deepEqual(r.bad, []);
    assert.equal(r.worst, 1, 'one search a frame');
    assert.ok(r.starts > 3 && r.mine < r.all, `fewer searches: ${r.mine} against ${r.all}`);
  });
});
