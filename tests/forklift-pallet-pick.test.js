'use strict';
// A pallet standing at a Workshop floor-1 spot (a heavy welded piece built on one, for WS welding) picked up by the
// forklift and taken out of the hangar door (js/forklift.js forkliftPalletPickPlan): every pose clear of walls,
// doors and machines (inside) and of the world (outside), the truck stops loaded on the apron, not plugged in.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('Forklift: a pallet at a floor-1 spot, out of the hangar door', () => {
  it('plans a clear run to the pallet, picks it up, backs out and drives it out loaded', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      setTimeout = f => Promise.resolve().then(f);
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const site = workshopSite(), S = WORKSHOP_SITE;
      const park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      state.vehicles = [{ id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }];
      const bay = workshopHangarBays('parking')[0], spot = { x: bay.x - S.x, z: bay.z - S.z };
      const plan = await forkliftPalletPickPlan(site, state.vehicles[0], spot, { pallet: { tag: 'mine' } });
      if (plan.fail) return JSON.stringify({ fail: plan.fail });
      const base = wsObstacles(1).filter(c => Math.hypot(c.x - spot.x, c.z - spot.z) > FL_SIZE.loadHalf.x * 0.9 || c.wall);
      const hit = flSiteHit(base, flWorldPrep(flWorldObstacles(state.vehicles[0])), true);
      let hits = [], jumps = 0;
      plan.legs.filter(l => l.poses).forEach(l => l.poses.forEach((q, i) => {
        const h = l.outside ? flSiteHit(base, flWorldPrep(flWorldObstacles(state.vehicles[0])), l.loaded)(q) : forkliftPoseHit(q, base, l.loaded);
        if (h && i) hits.push(l.say + ': ' + h);
        if (i && Math.hypot(q.x - l.poses[i - 1].x, q.z - l.poses[i - 1].z) > 0.6) jumps++;
      }));
      const last = plan.legs[plan.legs.length - 1], end = last.poses[last.poses.length - 1];
      const door = workshopAssemblyBay(1).outside;
      return JSON.stringify({ kinds: plan.legs.map(l => l.kind + (l.loaded ? '+' : '')), keep: plan.keepLoaded, pallet: plan.pallet && plan.pallet.tag,
        stage: [plan.stage.x - spot.x, plan.stage.z - spot.z].map(v => Math.abs(v)), hits, jumps, n: plan.legs.filter(l => l.poses).map(l => l.poses.length), end: [S.x + end.x, S.z + end.z].map(v => +v.toFixed(2)),
        endFromDoor: Math.hypot(S.x + end.x - door.x, S.z + end.z - door.z), endInside: workshopAreaAt(S.x + end.x, S.z + end.z) ? true : false });
    })()`));
    console.log('# PALLET PICK', JSON.stringify(r));
    assert.ok(!r.fail, r.fail);
    assert.deepEqual(r.kinds, ['drive', 'lift', 'back+', 'drive+']);
    assert.equal(r.keep, true);
    assert.equal(r.pallet, 'mine');
    assert.ok(r.stage.every(v => v < 0.3), `forks under the pallet: off by ${r.stage}`);
    assert.deepEqual(r.hits, []);
    assert.equal(r.jumps, 0);
    assert.ok(r.endFromDoor < 0.5, `stops ${r.endFromDoor} u from the apron point`);
    assert.equal(r.endInside, false);
  });
  it('with a snowmobile in its bay before the door it goes out beside it, not never', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      setTimeout = f => Promise.resolve().then(f);
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const S = WORKSHOP_SITE, park = FORKLIFT_CHARGER.park, bay = workshopHangarBays('parking')[0], door = workshopAssemblyBay(1).outside;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      state.vehicles = [{ id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }];
      worldObstacles.push({ x: YARD_SLOTS[1][0], z: YARD_SLOTS[1][1], hw: 2.35, hd: 1.2, rot: 0, flWhat: 'the parked snowmobile' });
      const plan = await forkliftPalletPickPlan(workshopSite(), state.vehicles[0], { x: bay.x - S.x, z: bay.z - S.z }, { pallet: { tag: 'mine' } });
      if (plan.fail) return JSON.stringify({ fail: plan.fail });
      const last = plan.legs[plan.legs.length - 1], q = last.poses[last.poses.length - 1];
      return JSON.stringify({ hit: flSiteHit([], flWorldPrep(flWorldObstacles(state.vehicles[0])), true)(q) || null, moved: Math.hypot(S.x + q.x - door.x, S.z + q.z - door.z), inside: Boolean(workshopAreaAt(S.x + q.x, S.z + q.z)) });
    })()`));
    assert.ok(!r.fail, r.fail); assert.equal(r.hit, null); assert.equal(r.inside, false); assert.ok(r.moved < 4, `stands ${r.moved} u from the door's middle`);
  });
});
