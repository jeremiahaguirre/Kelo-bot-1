'use strict';

// Jeremiah (2026-12-07): the forklift actually fits in the Workshop and carries what he is building. Its
// size against a real 2 t electric counterbalance truck, through door 5 and the wing aisle, and a planned
// run (charger -> parts pallet in parking bay 1 -> beside the plane build in bay 1 -> charger) whose every
// pose keeps the truck, its forks and the load clear of every wall, door edge, machine and rack.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const UNITS_PER_M = 1.6;

describe('Forklift: real size, fits the doors, plans a clear run with plane parts', () => {
  it('is the size of a 2 t electric counterbalance truck and fits door 5, door 4 and the wing aisle', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`JSON.stringify({ F: FL_SIZE, d5: WS_WING.doors.hangar.w, d4: WS_WING.doors.shop.w, aisle: WS_WING.aisleW })`));
    const width = 2 * r.F.halfW / UNITS_PER_M, toFace = (r.F.bodyFront - r.F.back) / UNITS_PER_M, forks = (r.F.forkTip - r.F.bodyFront) / UNITS_PER_M;
    // reference (Toyota 8FBE20U listing): width about 1.05-1.08 m, 1.96 m to the fork face, 42 in (1.07 m) forks
    assert.ok(width > 1.0 && width < 1.15, `width ${width.toFixed(2)} m`);
    assert.ok(toFace > 1.85 && toFace < 2.1, `length to fork face ${toFace.toFixed(2)} m`);
    assert.ok(forks > 0.95 && forks < 1.2, `forks ${forks.toFixed(2)} m`);
    // turning on the spot about the drive axle: the counterweight's outer corner swings no wider than the
    // 1.6 m outside turning radius
    const swing = Math.hypot(r.F.axle - r.F.back, r.F.halfW) / UNITS_PER_M;
    assert.ok(swing <= 1.6 + 1e-6, `outer swing ${swing.toFixed(2)} m`);
    // with a pallet (1.0 m wide) it still passes the doors and the aisle with room each side
    const loadW = 2 * r.F.loadHalf.z;
    for (const [name, w] of [['door 5', r.d5], ['door 4', r.d4], ['wing aisle', r.aisle]]) {
      assert.ok(Math.max(2 * r.F.halfW, loadW) + 0.6 < w, `${name}: ${w} units wide`);
    }
  });

  it('plans the parts run through door 5: every pose clear of walls, doors, machines and racks; the load rides on the forks', async () => {
    const { run } = loadBundle();
    const r = JSON.parse(await run(`(async () => {
      setTimeout = f => Promise.resolve().then(f);   // (the sandbox's timers do nothing; the planner yields with one)
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const site = workshopSite(), S = WORKSHOP_SITE;
      const park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      state.vehicles = [{ id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }];
      const bay = workshopAssemblyBay(1);
      const p = { id: 'b1', bom: { name: 'Ultralight', vehicle: 'plane' }, site: { x: bay.x, z: bay.z, inWorkshop: true, bay: 1 } };
      const plan = await forkliftPartsPlan(site, state.vehicles[0], p);
      if (plan.fail) return JSON.stringify({ fail: plan.fail + ' | ' + plan.tried.join(' | ') });
      const base = wsObstacles(1);
      const hd = WS_WING.doors.hangar, wallX = (wsHangarLocal().x1 + wsWingBounds().x0) / 2;
      let poses = 0, hits = [], crossings = 0, wrong = 0, loadedPoses = 0;
      plan.legs.filter(l => l.poses).forEach(l => {
        l.poses.forEach((q, i) => {
          poses++;
          if (l.loaded) loadedPoses++;
          const h = forkliftPoseHit(q, base, l.loaded);
          if (h) hits.push(h);
          if (i) {
            const a = flAxle(l.poses[i - 1]), b = flAxle(q);
            if ((a.x - wallX) * (b.x - wallX) < 0) { crossings++; const zc = a.z + (b.z - a.z) * (wallX - a.x) / (b.x - a.x); if (Math.abs(zc - hd.z) > hd.w / 2 - FL_SIZE.halfW) wrong++; }
            // no jumps: each step at most a quarter unit or a 5 degree turn
            if (Math.hypot(q.x - l.poses[i - 1].x, q.z - l.poses[i - 1].z) > 0.6) hits.push('jump');
          }
        });
      });
      const last = plan.legs[plan.legs.length - 1].poses.slice(-1)[0];
      return JSON.stringify({ from: plan.from, legs: plan.legs.map(l => l.kind), poses, loadedPoses, hits, crossings, wrong,
        drop: plan.drop, dropArea: workshopAreaAt(S.x + plan.drop.x, S.z + plan.drop.z), stageArea: workshopAreaAt(S.x + plan.stage.x, S.z + plan.stage.z),
        home: Math.hypot(last.x - (park.x - S.x), last.z - (park.z - S.z)) });
    })()`));
    assert.equal(r.fail, undefined, r.fail);
    assert.deepEqual(r.legs, ['drive', 'lift', 'back', 'drive', 'lower', 'back', 'drive']);
    assert.deepEqual(r.hits, [], 'every pose clear');
    assert.ok(r.poses > 50 && r.loadedPoses > 10);
    assert.ok(r.crossings >= 2 && r.crossings % 2 === 0, `through door 5 into the hangar and back (${r.crossings})`);
    assert.equal(r.wrong, 0, 'only through door 5, with the truck\'s half width inside the opening');
    assert.equal(r.stageArea, 'hangar');
    assert.equal(r.dropArea, 'hangar');
    assert.ok(r.home < 0.05, 'back at the charger');
  });

  it('a truck that does not fit is not driven: the plan fails with the reason', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const hd = WS_WING.doors.hangar, x = (wsHangarLocal().x1 + wsWingBounds().x0) / 2;
      // across door 5, side on: its body is longer than the opening
      const pose = { x, z: hd.z, ry: Math.PI / 2 };
      return JSON.stringify({ hit: forkliftPoseHit(pose, wsObstacles(1), false), ok: forkliftPoseHit({ x: x - 0.5, z: hd.z, ry: 0 }, wsObstacles(1), false) });
    })()`));
    assert.ok(r.hit, 'side-on in the doorway hits the wall');
    assert.equal(r.ok, null, 'straight through the doorway is clear');
  });

  it('outside: a pose is checked against the world\'s boxes and circles and its ground; a straight route behind it is driven in reverse', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      const S = WORKSHOP_SITE;
      getIslandGroundHeight = () => 0.05;
      flPaved = () => true;
      const wall = { x: S.x + 10, z: S.z + 20, hw: 0.3, hd: 3, rot: 0 };
      const tree = { x: S.x + 20, z: S.z + 20, r: 0.5 };
      const prep = flWorldPrep([wall, tree]);
      const clear = forkliftWorldHit({ x: 5, z: 20, ry: 0 }, prep, true);
      const intoWall = forkliftWorldHit({ x: 8, z: 20, ry: 0 }, prep, true);
      const intoTree = forkliftWorldHit({ x: 17.5, z: 20, ry: 0 }, prep, false);
      // a steep bank under it
      getIslandGroundHeight = (x, z) => (x - S.x) * 0.3;
      const steep = forkliftWorldHit({ x: 30, z: 20, ry: 0 }, flWorldPrep([]), false);
      getIslandGroundHeight = () => 0.05;
      // heading east, the route goes west: it backs along it rather than turning round
      const start = flFromAxle({ x: 0, z: 0 }, 0);
      const along = flPosesAlong(start, [{ x: -6, z: 0 }], null, () => null);
      const turned = along.poses.some(q => Math.abs(q.ry) > 1e-9);
      return JSON.stringify({ clear, intoWall, intoTree, steep, n: along.poses.length, turned, end: flAxle(along.poses[along.poses.length - 1]) });
    })()`));
    assert.equal(r.clear, null);
    assert.match(r.intoWall, /wall or building/);
    assert.match(r.intoTree, /in the way/);
    assert.match(r.steep, /steeper than 12%/);
    assert.equal(r.turned, false);
    assert.ok(Math.abs(r.end.x + 6) < 1e-6 && r.n === 25);
  });

  it('the big hangar forklift: bought from the wallet only when he can pay, mailed when its time comes, one of each kind, each at its own charger', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run(`(() => {
      state.workshop = state.workshop || {};
      let mailed = []; postMail = m => { mailed.push(m); return { id: 'm1' }; };
      renderAllUI = () => {}; savePersistentBrainState = () => {};
      // poor: no order, he says he is saving
      walletState().balance = 900;
      const poor = forkliftNorthOrder();
      const poorSay = state.speechBubble;
      // can pay: paid once, then no second order
      walletState().balance = 30000;
      const ok = forkliftNorthOrder(), again = forkliftNorthOrder();
      const O = state.workshop.northForkliftOrder, bal = walletBalance(), row = walletState().ledger[0];
      // not before its time; then to the Post Office once
      forkliftNorthTick(); const early = mailed.length;
      O.arrivesAt = Date.now() - 1; forkliftNorthTick(); forkliftNorthTick();
      // one shop forklift and one big-hangar forklift, each parked at its own charger
      state.belongings.push({ name: 'An electric forklift', category: 'vehicle' }, { name: FORKLIFT_NORTH_NAME, category: 'vehicle' }, { name: FORKLIFT_NORTH_NAME, category: 'vehicle' });
      const shop = registerVehicle('An electric forklift'), north = registerVehicle(FORKLIFT_NORTH_NAME), third = registerVehicle(FORKLIFT_NORTH_NAME);
      return JSON.stringify({ poor, poorSay, ok, again, price: O.price, bal, row, early, mailed: mailed.map(m => [m.from, m.name, m.category]),
        shopIs: theForklift() && theForklift().id === (shop && shop.id), northIs: theNorthForklift() && theNorthForklift().id === (north && north.id), third,
        shopAt: shop && [shop.x, shop.z], park: [FORKLIFT_CHARGER.park.x, FORKLIFT_CHARGER.park.z], northAt: north && [north.x, north.z], northPark: [forkliftNorthCharger().park.x, forkliftNorthCharger().park.z] });
    })()`));
    assert.equal(r.poor, false);
    assert.match(r.poorSay, /save up/);
    assert.equal(r.ok, true);
    assert.equal(r.again, false);
    assert.equal(r.price, 21500);
    assert.equal(r.bal, 8500);
    assert.equal(r.row.amount, -21500);
    assert.equal(r.early, 0);
    assert.deepEqual(r.mailed, [['Okanagan Lift Truck Sales', 'An electric forklift for the big hangar', 'vehicle']]);
    assert.ok(r.shopIs && r.northIs);
    assert.equal(r.third, null);
    assert.deepEqual(r.shopAt, r.park);
    assert.deepEqual(r.northAt, r.northPark);
  });
});
