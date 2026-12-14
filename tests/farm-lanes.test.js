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
