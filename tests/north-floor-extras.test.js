'use strict';
// Things standing on a north-building floor that are not machines (the parked MJF unit, js/additive.js) join the
// walk's obstacles (amSiteExtras(floor): building-local circles) and the forklift's (amFloorExtras(floor): world
// boxes), so he walks round them and the truck keeps off them (js/workshopnorth.js northBuildingSite,
// northFloorObstacles)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: extra things on a floor are in the walk and forklift obstacles', () => {
  it('a stub extra is in both lists; his walk goes round it and a truck pose on it is refused', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      wnBuilt.north = wnBuilt.north || { position: { x: NORTH_BUILDING.x, y: 0, z: NORTH_BUILDING.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      wnJobTrip.floor = 1;
      const site0 = northBuildingSite(), a = { x: 6, z: 2 }, b = { x: 6, z: -2 };
      const before = { site: site0.obstacles().length, fl: northFloorObstacles(1).length, route: routeInsideOrNull(site0, a, b) };
      const B = NORTH_BUILDING;
      amSiteExtras = f => (f === 1 ? [{ x: 6, z: 0, r: 0.8 }] : []);
      amFloorExtras = f => (f === 1 ? [{ x: B.x + 6, z: B.z, hw: 0.8, hd: 0.8, rot: 0, flWhat: 'the parked MJF unit' }] : []);
      const site = northBuildingSite(), obs = site.obstacles(), fl = northFloorObstacles(1);
      const route = routeInsideOrNull(site, a, b) || [];
      const pts = [a, ...route];
      let minD = Infinity;
      for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) {
        const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k / 20, z = pts[i - 1].z + (pts[i].z - pts[i - 1].z) * k / 20;
        minD = Math.min(minD, Math.hypot(x - 6, z - 0) - 0.8);
      }
      const S = WORKSHOP_SITE, prep = flWorldPrep(fl), on = northFloorOn(1);
      // a truck pose with its body over the box
      const q = { x: B.x + 6 - S.x, z: B.z - S.z, ry: 0 };
      const hit = forkliftWorldHit(q, prep, false, () => true);
      const other = northFloorObstacles(2).some(o => o.flWhat === 'the parked MJF unit');
      return JSON.stringify({ before: { site: before.site, fl: before.fl, straight: Boolean(before.route) && before.route.length === 1 },
        site: obs.length, inSite: obs.some(o => o.x === 6 && o.z === 0 && o.r === 0.8), fl: fl.length, inFl: fl.some(o => o.flWhat === 'the parked MJF unit'),
        routeLen: route.length, minD, hit: hit ? String(hit) : null, other });
    })()`));
    assert.equal(r.site, r.before.site + 1);
    assert.equal(r.inSite, true);
    assert.equal(r.fl, r.before.fl + 1);
    assert.equal(r.inFl, true);
    assert.equal(r.other, false, 'only on its own floor');
    assert.ok(r.routeLen > 1, `his walk goes round it (${r.routeLen} legs)`);
    assert.ok(r.minD > 0, `and stays off it (${r.minD.toFixed(2)})`);
    assert.match(r.hit || '', /MJF/, 'the forklift is refused on it');
  });
});
