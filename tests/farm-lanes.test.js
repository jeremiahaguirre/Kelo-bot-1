'use strict';

// Travel on the farm keeps off the crop: the farm lane, and every trip machines and Kelo make between the valley,
// the yard (shed, bins, dryer, fuel tank, implements) and the fields (pass starts on both sides, the scouting
// spot, the combine's unload spot on the field road), sampled every 0.5 u against the crop fields on both sites.
// (findPath is the farm's own: js/farmland.js wraps the valley's, here a straight line, with no obstacles.)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function measure(site, laid = true) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js'],
    { findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false });
  return JSON.parse(runInCtx(ctx, `(() => {
    globalThis.getAnalyticalGroundHeight = () => 0;
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
    state.farm.land.lane = 1; state.farm.land.fenced = 1;
    if (${laid}) farmMakeFields();
    // (the route through the gate when it is open; tests/farm-gate.test.js: it is shut, and opened by hand)
    farmGateSetK(1);
    const fields = FARM_FIELDS_LAYOUT.map(L => ({ id: L.id, ...farmFieldRect(L) }));
    const inF = p => fields.find(f => p.x > f.x0 && p.x < f.x1 && p.z > f.z0 && p.z < f.z1);
    const lane = farmLanePoints().map(([x, z]) => ({ x, z }));
    // (the gate: where the lane meets the fence; a crossing of the fence line anywhere else goes through the fence)
    const S0 = farmSite(), gateP = lane[lane.length - 1], inSite = p => p.x > S0.minX && p.x < S0.maxX && p.z > S0.minZ && p.z < S0.maxZ;
    const sample = (P, skip) => {
      let n = 0, inside = 0, fence = 0, was = null;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = 0; s <= L; s += 0.5) {
          const t = L ? s / L : 0, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, f = inF(p), now = inSite(p);
          n++; if (f && f.id !== skip) inside++;
          if (was !== null && now !== was && Math.hypot(p.x - gateP.x, p.z - gateP.z) > 5) fence++;
          was = now;
        }
      }
      return { n, inside, fence };
    };
    const valley = { x: lane[0].x - 3, z: lane[0].z + 3 }, R = r => ({ x: r.x, z: r.z + r.hd + 2 }), dr = farmBuildingRect('dryer');
    const places = { shed: R(farmBuildingRect('shed')), bins: R(farmBuildingRect('bins')), fueltank: R(farmBuildingRect('fueltank')), implements: farmImplParkSpot('plow'),
      dryer: { x: dr.x + 1.2 * FARM_U + 5, z: dr.z + dr.hd + 3.5 * FARM_U + 2 } };
    const starts = {};
    fields.forEach(f => {
      const road = farmWorld(FARM_FIELD_ROAD_XM, farmLocalOf((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2).dm);
      Object.assign(starts, { [f.id + ' pass west']: { x: f.x0 - 3, z: f.z0 + 2 }, [f.id + ' pass east']: { x: f.x1 + 3, z: f.z0 + 2 }, [f.id + ' scout']: { x: f.x0 - 3, z: (f.z0 + f.z1) / 2 },
        [f.id + ' unload']: { x: road.x + (farmSite().id === 'west' ? -5 : 5), z: road.z + 3 } });
      Object.keys(starts).forEach(k => { if (k.startsWith(f.id)) starts[k].f = f.id; });
    });
    const path = (a, b) => [a, ...findPath(a, b)], trips = {};
    for (const [k, p] of Object.entries(places)) { trips['valley > ' + k] = sample(path(valley, p)); trips[k + ' > valley'] = sample(path(p, valley)); }
    for (const [k, p] of Object.entries(starts)) { trips['valley > ' + k] = sample(path(valley, p), p.f); trips['shed > ' + k] = sample(path(places.shed, p), p.f); trips[k + ' > shed'] = sample(path(p, places.shed), p.f); }
    // a field to the next one (the last pass of the south field to the north field's first)
    trips['f1 > f3'] = sample(path(starts['f1 pass east'], starts['f3 pass west']));
    const S = farmSite(), sweep = farmPathInside({ x: S.minX + 4, z: S.maxZ - 40 }, { x: S.maxX - 4, z: S.maxZ - 40 });
    return JSON.stringify({ site: S.id, lane: sample(lane), trips, sweepLegs: sweep.length, gate: farmLocalOf(gateP.x, gateP.z) });
  })()`));
}

describe('farm travel keeps off the crop fields (both sites)', () => {
  for (const site of [0, 1]) {
    it(`site ${site ? 'west' : 'east'}: the lane and every trip between the valley, the yard and the fields: 0 samples inside a crop field it is not working`, (t) => {
      const r = measure(site);
      const n = Object.values(r.trips).reduce((s, x) => s + x.n, 0), bad = Object.entries(r.trips).filter(([, x]) => x.inside).map(([k, x]) => `${k}: ${x.inside}`);
      t.diagnostic(`${r.site}: lane ${r.lane.n} samples, ${Object.keys(r.trips).length} trips, ${n} samples`);
      assert.ok(Object.keys(r.trips).length >= 45 && n > 15000);
      assert.equal(r.lane.inside, 0, 'the lane');
      assert.deepEqual(bad, []);
    });
    it(`site ${site ? 'west' : 'east'}: every trip between the valley and the farm goes through the gate (0 fence crossings anywhere else)`, (t) => {
      const r = measure(site);
      const through = Object.entries(r.trips).filter(([k]) => k.includes('valley')), bad = through.filter(([, x]) => x.fence).map(([k, x]) => `${k}: ${x.fence}`);
      t.diagnostic(`${r.site}: gate at ${Math.round(r.gate.xm)} m, ${Math.round(r.gate.dm)} m in; ${through.length} valley trips`);
      assert.ok(through.length >= 22);
      assert.deepEqual(bad, []);
      if (site) assert.deepEqual([Math.round(r.gate.xm), Math.round(r.gate.dm)], [200, 3], 'the west gate is at the lane end, the south-west corner');
    });
  }
  it('before the fields are laid out (clearing, grading) the site is open ground: a sweep drives straight across', () => {
    for (const site of [0, 1]) assert.equal(measure(site, false).sweepLegs, 1);
  });
  it('the hauler goes in and out through the gate on both sites (truck front, hitch and trailer rear every 0.5 u)', () => {
    for (const site of [0, 1]) {
      const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2models.js', 'js/farmhaul.js'], {});
      const r = JSON.parse(runInCtx(ctx, `(() => {
        globalThis.getAnalyticalGroundHeight = () => 0;
        state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
        const S = farmSite(), lane = farmLanePoints(), g = { x: lane[lane.length - 1][0], z: lane[lane.length - 1][1] };
        const inSite = p => p.x > S.minX && p.x < S.maxX && p.z > S.minZ && p.z < S.maxZ, legs = farmHaulLegs(), R = farmHaulRoads();
        let fence = 0;
        for (const [P, rev] of [[R ? R.into.concat(legs.into.slice(1)) : legs.into, false], [legs.back, true], [farmHaulOutPath(legs), false]]) {
          const L = farmHaulLen(P), was = {};
          for (let s = 0; s <= L; s += 0.5) { const T = farmHaulPose(P, s, rev); for (const k of ['f', 'h', 'r']) { const now = inSite(T[k]); if (k in was && now !== was[k] && Math.hypot(T[k].x - g.x, T[k].z - g.z) > 5) fence++; was[k] = now; } }
        }
        return JSON.stringify({ fence });
      })()`));
      assert.equal(r.fence, 0, `site ${site}: hauler fence crossings away from the gate`);
    }
  });
});

describe('the west site\'s headland track has no ditch under it', () => {
  it('from the gate to the field road along the south fence: ditch depth 0; the ditch is still dug elsewhere', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js'], {});
    const r = JSON.parse(runInCtx(ctx, `(() => {
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[1] };
      const S = farmSite(); let track = 0, n = 0;
      for (let xm = FARM_FIELD_ROAD_XM; xm <= 200; xm += 0.5) for (const dm of [1.5, 3, 4.5]) { const p = farmWorld(xm, dm); n++; track = Math.max(track, farmDitchDepth(S, p.x, p.z, 1)); }
      const n2 = farmWorld(197, 100), e2 = farmWorld(3, 100);
      return JSON.stringify({ n, track, west: farmDitchDepth(S, n2.x, n2.z, 1), east: farmDitchDepth(S, e2.x, e2.z, 1) });
    })()`));
    assert.ok(r.n > 700);
    assert.equal(r.track, 0);
    assert.ok(r.west > 0 && r.east > 0, 'the other fences keep their ditch');
  });
});

describe('an old save (west site, fenced, dryer built, grain in it) loads onto the new gate and dryer', () => {
  it('nothing positional is saved: the gate, fence, lane and dryer come from the layout; the save keeps its state', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js'],
      { findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false });
    const r = JSON.parse(runInCtx(ctx, `(() => {
      globalThis.getAnalyticalGroundHeight = () => 0;
      // (as a save made before this change wrote it: fields with their world rectangles, the dryer done with wet grain)
      const S = { ...FARM_SITE_CANDIDATES[1], y: 0.4, surveyedAt: 1 };
      const old = { v: 1, startedAt: 1, site: S, surveyed: true, land: { cleared: 1, graded: 1, drained: 1, fenced: 1, lane: 1, stones: 1 },
        buildings: { shed: { stage: 'done', prog: 1 }, bins: { stage: 'done', prog: 1 }, dryer: { stage: 'done', prog: 1 } },
        fields: FARM_FIELDS_LAYOUT.map(L => { state.farm = { site: S }; return { id: L.id, name: L.name, ...farmFieldRect(L) }; }),
        wet: { wheat: { t: 6.5, m: 19 } }, bins: { wheat: { t: 12, m: 13.5 } } };
      state.farm = JSON.parse(JSON.stringify(old));
      const F = farmState(), shutOnLoad = farmGateRt.k === 0; farmGateSetK(1);
      const dr = farmBuildingRect('dryer'), l = farmLocalOf(dr.x, dr.z), g = farmGatePoint(), run = farmFenceRun();
      const lane = farmLanePoints(), end = lane[lane.length - 1];
      const hop = { x: dr.x + 1.2 * FARM_U + 5, z: dr.z + dr.hd + 3.5 * FARM_U + 2 }, from = { x: lane[0][0] - 3, z: lane[0][1] + 3 };
      const P = [from, ...findPath(from, hop)], inSite = p => p.x > S.minX && p.x < S.maxX && p.z > S.minZ && p.z < S.maxZ;
      let fence = 0, field = 0, was = null;
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z); for (let s = 0; s <= L; s += 0.5) { const q = { x: a.x + (b.x - a.x) * s / (L || 1), z: a.z + (b.z - a.z) * s / (L || 1) }, now = inSite(q); if (was !== null && now !== was && Math.hypot(q.x - g.x, q.z - g.z) > 5) fence++; was = now; if (farmFieldIndexAt(q.x, q.z) >= 0) field++; } }
      return JSON.stringify({ dryer: F.buildings.dryer, wet: F.wet.wheat, bins: F.bins.wheat, fields: F.fields.length, dryerAt: [Math.round(l.xm * 10) / 10, Math.round(l.dm * 10) / 10],
        shutOnLoad, laneEndAtGate: Math.hypot(end[0] - g.x, end[1] - g.z) < 0.01, fenceStart: [run[0][0] - g.x, Math.round((run[0][1] - g.z) / FARM_U * 10) / 10], fence, field, legs: P.length });
    })()`));
    assert.deepEqual(r.dryer, { stage: 'done', prog: 1 });
    assert.deepEqual(r.wet, { t: 6.5, m: 19 });
    assert.deepEqual(r.bins, { t: 12, m: 13.5 });
    assert.equal(r.fields, 3);
    assert.deepEqual(r.dryerAt, [66, 74.5]);
    assert.equal(r.laneEndAtGate, true);
    assert.equal(r.shutOnLoad, true, 'the gate is shut when a save loads');
    assert.deepEqual(r.fenceStart, [0, -3], 'the fence starts at the gate\'s north post, 3 m in from the gate');
    assert.equal(r.fence, 0, 'the trip to the dryer goes through the gate');
    assert.equal(r.field, 0, 'and not over a field');
  });
});

describe('the farm lane and tracks face up (they show from above)', () => {
  it('every face of the lane mesh has an upward normal, on both sites', () => {
    const THREE = require('three');
    for (const site of [0, 1]) {
      const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js'], { THREE });
      const r = JSON.parse(runInCtx(ctx, `(() => {
        globalThis.getAnalyticalGroundHeight = () => 0; farmGroup = new THREE.Group();
        state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.land.lane = 1;
        farmBuildLane();
        const g = farmLaneMesh.geometry, P = g.attributes.position, I = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
        let up = 0, down = 0;
        for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); const n = b.sub(a).cross(c.sub(a)); if (n.y > 0) up++; else if (n.y < 0) down++; }
        return JSON.stringify({ up, down });
      })()`));
      assert.ok(r.up > 50, `site ${site}: ${r.up} faces`);
      assert.equal(r.down, 0, `site ${site}: faces pointing down`);
    }
  });
});

describe('the farm lane takes over from Farm Road without a seam', () => {
  it('starts in the colours of the road\'s own end and goes over into its own', () => {
    const THREE = require('three');
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/roads.js', 'js/farmland.js'], { THREE });
    const r = JSON.parse(runInCtx(ctx, `(() => {
      state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'east') }; state.farm.land.lane = 1; farmGroup = new THREE.Group();
      const x0 = farmLanePoints()[0][0]; globalThis.getAnalyticalGroundHeight = x => (x <= x0 ? 0.12 : Math.min(1.5, (x - x0) * 0.3 - 0.05)); farmRampRoom = () => 14;
      farmBuildLane(); const g = farmLaneMesh.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, at = i => ({ x: P.getX(i) - x0, y: P.getY(i), up: N.getY(i), c: C.getX(i) });
      return JSON.stringify({ first: at(8), side: at(3), edge: at(0), far: Array.from({ length: P.count }, (_, i) => at(i)).filter(q => q.x > 7.5 && q.x < 8.5).map(q => q.c), worn: new THREE.Color(ROAD_STRIP_LOOK.worn[1]).r, gravel: new THREE.Color(ROAD_STRIP_LOOK.gravel[1]).r, verge: new THREE.Color(ROAD_STRIP_LOOK.verge[1]).r });
    })()`));
    for (const [k, v] of [['first', r.worn], ['side', r.gravel], ['edge', r.verge]]) assert.ok(Math.abs(r[k].c - v) < 1e-3, k + ' is another colour than the road');
    assert.ok(r.far.length && r.far.every(c => Math.abs(c - r.worn) < 1e-3), 'not all of it its own gravel 7 u on');
  });
});

describe('the grain dryer stands in the yard by the bins (both sites)', () => {
  it('not in a field, not on another building, the stage-2 layout, a farm road or the hauler\'s yard path; its hopper and work spots are clear', () => {
    for (const site of [0, 1]) {
      const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2models.js', 'js/farmhaul.js'], {});
      const r = JSON.parse(runInCtx(ctx, `(() => {
        globalThis.getAnalyticalGroundHeight = () => 0;
        state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
        const loc = (x0, x1, d0, d1) => ({ x0, x1, d0, d1 }), B = FARM_BUILDINGS.dryer;
        const D = loc(B.at[0] - B.w / 2, B.at[0] + B.w / 2, B.at[1] - B.d / 2, B.at[1] + B.d / 2);
        const over = (a, b, m = 0) => a.x0 < b.x1 + m && a.x1 > b.x0 - m && a.d0 < b.d1 + m && a.d1 > b.d0 - m;
        const hits = [];
        FARM_FIELDS_LAYOUT.forEach(f => { if (over(D, f, 2)) hits.push('field ' + f.id); });
        Object.entries(FARM_BUILDINGS).forEach(([k, b]) => { if (k !== 'dryer' && over(D, loc(b.at[0] - b.w / 2, b.at[0] + b.w / 2, b.at[1] - b.d / 2, b.at[1] + b.d / 2), 1)) hits.push('building ' + k); });
        ['orchard', 'pasture', 'pen', 'run'].forEach(k => { if (over(D, FARM2_LAYOUT[k], 1)) hits.push(k); });
        FARM2_LAYOUT.plots.forEach(p => { if (over(D, p, 1)) hits.push(p.id); });
        // the farm roads: the field road, the gate track, the west headland track (half widths 2.5 m)
        if (over(D, loc(FARM_FIELD_ROAD_XM - 2.5, FARM_FIELD_ROAD_XM + 2.5, 0, 218))) hits.push('field road');
        if (over(D, loc(0, FARM_FIELD_ROAD_XM, FARM_GATE_DM - 2.5, FARM_GATE_DM + 2.5))) hits.push('gate track');
        if (over(D, loc(FARM_FIELD_ROAD_XM, 200, FARM_HEADLAND_DM - 2.5, FARM_HEADLAND_DM + 2.5))) hits.push('headland track');
        // the hauler's yard legs (rig points every 0.5 u, 2 m clear)
        const legs = farmHaulLegs();
        for (const [P, rev] of [[legs.into, false], [legs.back, true], [legs.out, false]]) {
          const L = farmHaulLen(P);
          for (let s = 0; s <= L; s += 0.5) { const T = farmHaulPose(P, s, rev); for (const k of ['f', 'h', 'r']) { const l = farmLocalOf(T[k].x, T[k].z); if (l.xm > D.x0 - 2 && l.xm < D.x1 + 2 && l.dm > D.d0 - 2 && l.dm < D.d1 + 2) { hits.push('hauler'); s = L; break; } } }
        }
        // the cart's hopper spot and where he stands to run it: on open ground (no building, no field)
        const dr = farmBuildingRect('dryer'), hop = { x: dr.x + 1.2 * FARM_U, z: dr.z + dr.hd + 3.5 * FARM_U };
        const spots = { cart: { x: hop.x + 5, z: hop.z + 2 }, hopper: hop, kelo: { x: dr.x + dr.hw + 3, z: dr.z + dr.hd + 2 } };
        Object.entries(spots).forEach(([k, p]) => {
          if (farmFieldIndexAt(p.x, p.z) >= 0 || !farmInSite(p.x, p.z)) hits.push(k + ' spot: field or outside');
          Object.keys(FARM_BUILDINGS).forEach(b => { const q = farmBuildingRect(b); if (Math.abs(p.x - q.x) < q.hw && Math.abs(p.z - q.z) < q.hd) hits.push(k + ' spot: in ' + b); });
        });
        // by the bins: within 5 m of them
        const bn = FARM_BUILDINGS.bins, gap = Math.max(bn.at[0] - bn.w / 2 - D.x1, D.x0 - bn.at[0] - bn.w / 2, bn.at[1] - bn.d / 2 - D.d1, D.d0 - bn.at[1] - bn.d / 2);
        return JSON.stringify({ hits, gap, yard: D.x1 <= FARM_STEAD.x1 && D.d1 <= FARM_STEAD.d1 });
      })()`));
      assert.deepEqual(r.hits, [], `site ${site}`);
      assert.ok(r.yard, 'in the farmyard');
      assert.ok(r.gap <= 5, `by the bins (${r.gap} m)`);
    }
  });
});

describe('nothing stands on a farm road (both sites)', () => {
  it('no building, stage-2 building or stage-2 enclosure footprint overlaps the lane or a farm track', () => {
    for (const site of [0, 1]) {
      const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js'], {});
      const r = JSON.parse(runInCtx(ctx, `(() => {
        state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.land.lane = 1;
        const lane = farmLanePoints(), segs = farmTrackSegs();
        for (let i = 1; i < lane.length; i++) segs.push([...lane[i - 1], ...lane[i], 4.8]);
        const W = (xm, dm) => farmWorld(xm, dm), rects = {};
        Object.entries(FARM_BUILDINGS).forEach(([k, b]) => { rects[k] = [b.at[0] - b.w / 2, b.at[0] + b.w / 2, b.at[1] - b.d / 2, b.at[1] + b.d / 2]; });
        ['pen', 'run', 'pasture', 'orchard'].forEach(k => { const a = FARM2_LAYOUT[k]; rects[k] = [a.x0, a.x1, a.d0, a.d1]; });
        const hits = [];
        for (const [k, [x0, x1, d0, d1]] of Object.entries(rects)) {
          const a = W(x0, d0), b = W(x1, d1), R = { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) };
          for (const [ax, az, bx, bz, w] of segs) {
            const L = Math.hypot(bx - ax, bz - az), hw = w / 2;
            // (the road's footprint: points along its centre line every 0.5 u, each with its half width round it)
            for (let s = 0; s <= L; s += 0.5) { const x = ax + (bx - ax) * s / L, z = az + (bz - az) * s / L; if (x > R.x0 - hw && x < R.x1 + hw && z > R.z0 - hw && z < R.z1 + hw) { hits.push(k); s = L; } }
          }
        }
        return JSON.stringify({ segs: segs.length, hits: [...new Set(hits)] });
      })()`));
      assert.ok(r.segs >= 3);
      assert.deepEqual(r.hits, [], `site ${site}`);
    }
  });
});
