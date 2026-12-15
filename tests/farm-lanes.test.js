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
    const sample = (P, skip) => {
      let n = 0, inside = 0;
      for (let i = 1; i < P.length; i++) {
        const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
        for (let s = 0; s <= L; s += 0.5) { const t = L ? s / L : 0, f = inF({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); n++; if (f && f.id !== skip) inside++; }
      }
      return { n, inside };
    };
    const lane = farmLanePoints().map(([x, z]) => ({ x, z }));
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
    return JSON.stringify({ site: S.id, lane: sample(lane), trips, sweepLegs: sweep.length });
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
  }
  it('before the fields are laid out (clearing, grading) the site is open ground: a sweep drives straight across', () => {
    for (const site of [0, 1]) assert.equal(measure(site, false).sweepLegs, 1);
  });
});
