'use strict';
// BUG-159: the forklift's trip upstairs never set its pallet down (it vanished from the forks when the trip ended, and the
// truck was put back where it had been fetched). js/liftpallets.js: a pallet that stands in the hangar goes up, is set
// down north of the platform, level and on the deck, stays in the save and is drawn again after a load.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('Pallets upstairs in the Workshop (BUG-159)', () => {
  const { run } = loadReal();
  run(`renderAllUI = () => {}; savePersistentBrainState = () => {}; state.workshop = state.workshop || {};
    var PARK = workshopHangarBays('parking')[0];`);
  const J = c => JSON.parse(run(`JSON.stringify(${c})`));

  it('only a pallet that stands in the hangar goes up, glass to floor 3, small parts to floor 2, an engine nowhere', () => {
    assert.deepEqual(J(`['glass batch', 'machine parts', 'a truck engine', 'maple lumber'].map(liftPalletFloorFor)`), [3, 2, 0, 0]);
    run(`state.workshop.pallets = [];`);
    assert.equal(J(`liftPalletNext()`), null, 'nothing out of thin air');
    run(`state.workshop.pallets = [{ what: 'glass batch', x: PARK.x, z: PARK.z, at: 1 }];`);
    assert.equal(J(`liftPalletNext()`), null, 'a record alone is no pallet');
    assert.equal(J(`liftPalletsRestore()`), 1, 'drawn again after a load');
    assert.equal(J(`liftPalletNext().floor`), 3);
    assert.equal(J(`liftPalletsRestore()`), 0, 'once');
  });

  it('set down upstairs: level, on the deck, through the open gate, saved, the forks empty', async () => {
    const r = JSON.parse(await run(`(async () => {
      const m = forkliftModel(), v = { id: 'fl', name: 'An electric forklift' }; m.userData.mini.scale.setScalar(1); scene.add(m); vehicleMeshes.fl = m; state.vehicles = [v];
      const pal = palletModel('glass batch'); pal.scale.setScalar(FORKLIFT_SCALE);
      // on the forks as they carry it, the mast tilted back
      m.position.set(WORKSHOP_SITE.x + WS_LIFT.x, wsGroup.position.y + WS_F1, WORKSHOP_SITE.z + WS_LIFT.z); m.rotation.y = Math.PI / 2;
      flOnForks(v, pal); forkliftMast(v, FL_CARRY_H, 0.08); m.position.y = wsGroup.position.y + WS_F3; m.rotation.order = 'YXZ'; m.rotation.z = 0.04;   // (leaning from braking)
      let lo = 9, gateAtCross = [], low = 9; const deck = wsGroup.position.y + WS_F3;
      const see = () => { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(pal); low = Math.min(low, b.min.y - deck); if (b.min.z - WORKSHOP_SITE.z < LIFT_NORTH_GATE.z && b.max.z - WORKSHOP_SITE.z > LIFT_NORTH_GATE.z) gateAtCross.push(liftNorthGates[3].k); };
      const steps = async (n, fn) => { for (let i = 1; i <= n; i++) { m.rotation.z *= 0.97; fn(i / n); see(); } };   // (coming level while the forks move)
      wsAnimate = (ms, fn) => steps(20, fn); forkliftAnim = (ms, fn) => steps(20, fn); setTimeout = f => Promise.resolve().then(f);
      let wheels = 9; wsDriveAlong = async (site, vv, pts) => { const z0 = m.position.z, z1 = WORKSHOP_SITE.z + pts[0].z; await steps(20, k => { m.position.z = z0 + (z1 - z0) * k; wheels = Math.min(wheels, m.position.z - WORKSHOP_SITE.z - FL_SIZE.axle); }); };
      state.workshop.pallets = Array.from({ length: 6 }, (_, i) => ({ what: 'maple lumber', x: 0, z: i, at: i }));
      const ok = await liftPalletSetDown(workshopSite(), v, 3, pal, 'glass batch');
      wsFloor3.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(pal), S = WORKSHOP_SITE, up = new THREE.Vector3(0, 1, 0).applyQuaternion(pal.getWorldQuaternion(new THREE.Quaternion()));
      return JSON.stringify({ ok, on: pal.parent === wsFloor3, under: b.min.y - deck, up: up.y, low, x: [b.min.x - S.x, b.max.x - S.x], z: [b.min.z - S.z, b.max.z - S.z], wheels, edge: WS_LIFT.z - WS_LIFT.d / 2,
        gate: Math.min(...gateAtCross), shut: liftNorthGates[3].k, forks: m.userData.load.children.length, recs: state.workshop.pallets, room: liftPalletRoom(3), G: LIFT_NORTH_GATE });
    })()`));
    assert.ok(r.ok && r.on && r.forks === 0, 'off the forks, on floor 3');
    assert.ok(Math.abs(r.under) < 0.01 && r.low > -0.01, `on the deck, never in it: ${r.under}, lowest ${r.low}`);
    assert.ok(r.up > 0.99999, 'level');
    assert.ok(r.wheels > r.edge, 'the front wheels stay on the platform');
    assert.ok(r.z[1] < r.G.z && r.x[0] > r.G.x0 && r.x[1] < r.G.x1, 'behind the gate, inside its width');
    assert.equal(r.gate, 1, 'the gate is open while it goes through');
    assert.equal(r.shut, 0, 'and shut after');
    assert.equal(r.recs.length, 7, 'and none of the others forgotten');
    assert.ok(r.recs[0].lift && r.recs[0].floor === 3, 'in the save');
    assert.equal(r.room, false, 'one place, one pallet');
  });

  it('after a load it stands there again, and he walks round it', () => {
    run(`wsFloor3.children.filter(o => o.userData.liftPallet).forEach(o => wsFloor3.remove(o));`);
    assert.equal(J(`liftPalletsRestore()`), 1);
    const r = J(`(() => { const o = wsFloor3.children.find(o => o.userData.liftPallet), r = o.userData.liftPallet; return { y: o.position.y, dx: o.position.x + wsGroup.position.x - r.x, dz: o.position.z + wsGroup.position.z - r.z,
      round: wsObstacles(3).some(c => /pallet/.test(c.what || '') && Math.hypot(c.x + WORKSHOP_SITE.x - r.x, c.z + WORKSHOP_SITE.z - r.z) < 0.5) }; })()`);
    assert.ok(Math.abs(r.y) < 1e-6 && Math.hypot(r.dx, r.dz) < 1e-6 && r.round);
  });

  it('left to himself he takes the one that waits, or moves one to the hangar when none does; never one out of thin air', async () => {
    const r = JSON.parse(await run(`(async () => {
      const got = [], trip = liftPalletTrip, move = forkliftMovePallet; liftPalletTrip = async n => { got.push('up ' + n.rec.what + ' ' + n.floor); return true; }; forkliftMovePallet = async () => { got.push('move'); return true; };
      const v = theForklift(); v.charge = 100; state.isBusy = state.isPracticing = state.isBuilding = state.isSleeping = false; readyToOperate = () => true;
      await forkliftDeliverUpstairs(2, 'a truck engine');
      state.workshop.pallets.unshift({ what: 'machine parts', x: PARK.x + 3, z: PARK.z, at: 2 }); liftPalletsRestore();
      await forkliftDeliverUpstairs(3, 'glass batch');
      liftPalletTrip = trip; forkliftMovePallet = move; return JSON.stringify(got);
    })()`));
    assert.deepEqual(r, ['move', 'up machine parts 2']);
  });

  // BUG-177: the board line's oven stands where floor 2's pallet stood: it goes on a shelf over the way in front of it
  it('floor 2: up onto the shelf over the walkway, level, clear of the railing, the posts and the oven under it', async () => {
    const r = JSON.parse(await run(`(async () => {
      const m = forkliftModel(), v = { id: 'fl2', name: 'An electric forklift' }; scene.add(m); vehicleMeshes.fl2 = m; m.userData.mini.scale.setScalar(1);
      const pal = palletModel('machine parts'), S = WORKSHOP_SITE; pal.scale.setScalar(FORKLIFT_SCALE);
      m.position.set(S.x + WS_LIFT.x, wsGroup.position.y + WS_F1, S.z + WS_LIFT.z); m.rotation.y = Math.PI / 2;
      flOnForks(v, pal); forkliftMast(v, FL_CARRY_H, 0.08); m.position.y = wsGroup.position.y + WS_F2;
      const deck = wsGroup.position.y + WS_F2; let past = 99, top = 0, wheels = 9;
      const see = () => { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(pal); if (b.min.z - S.z < LIFT_NORTH_GATE.z + 0.1) past = Math.min(past, b.min.y - deck); top = Math.max(top, m.userData.carriage.position.y); };
      const steps = async (n, fn) => { for (let i = 1; i <= n; i++) { fn(i / n); see(); } };
      forkliftAnim = (ms, fn) => steps(20, fn); wsAnimate = (ms, fn) => steps(20, fn); setTimeout = f => Promise.resolve().then(f);
      wsDriveAlong = async (site, vv, pts) => { const z0 = m.position.z, z1 = S.z + pts[0].z; await steps(20, k => { m.position.z = z0 + (z1 - z0) * k; wheels = Math.min(wheels, m.position.z - S.z - FL_SIZE.axle); }); };
      state.workshop.pallets = [];
      const room = liftPalletRoom(2), ok = await liftPalletSetDown(workshopSite(), v, 2, pal, 'machine parts');
      wsFloor2.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(pal), K = LIFT_SHELF, o = smtAt('reflow'), os = smtSize('reflow');
      return JSON.stringify({ room, ok, on: pal.parent === wsFloor2, y: b.min.y - deck, x: [b.min.x - S.x, b.max.x - S.x], z: [b.min.z - S.z, b.max.z - S.z], past, top, wheels, edge: WS_LIFT.z - WS_LIFT.d / 2, K,
        oven: os.h, way: (LIFT_NORTH_GATE.z - (o.z + os.d / 2)) / 1.6, body: FL_SIZE.halfW, rec: state.workshop.pallets[0], again: liftPalletRoom(2), low: m.userData.carriage.position.y,
        round: wsObstacles(2).some(c => /pallet/.test(c.what || '')) });
    })()`));
    assert.ok(r.room && r.ok && r.on, 'there is room, and it is set down');
    assert.ok(Math.abs(r.y - r.K.y) < 0.01, `on the shelf: ${r.y}`);
    assert.ok(r.past > r.K.y - 0.005, `never through the railing or the beams: ${r.past}`);
    assert.ok(r.wheels > r.edge, 'the front wheels stay on the platform');
    assert.ok(r.x[0] > r.K.x0 + 0.1 && r.x[1] < r.K.x1 - 0.1 && r.K.x0 + 0.1 < 5.85 - r.body, 'between the posts, the truck too');
    assert.ok(r.z[0] < r.K.z - 0.67 && r.z[1] > r.K.z + 0.67, 'both beams under it');
    assert.ok(r.K.y - r.K.beam * 2 > 2.0 * 1.6 && r.K.y - r.K.beam * 2 > r.oven + 0.3, 'he walks under it, the oven stands under it');
    assert.ok(r.way >= 0.91, `the way in front of the oven: ${r.way.toFixed(2)} m`);
    assert.ok(r.top < 2.4, `the forks stay on the mast: ${r.top}`);
    assert.ok(r.rec.floor === 2 && r.rec.lift && r.again === false && r.low < 0.2 && !r.round);
  });

  it('a pallet an older save has on floor 2\'s deck stands on the shelf once loaded, still in the save, once', () => {
    const r = J(`(() => {
      wsFloor2.children.filter(o => o.userData.liftPallet).forEach(o => wsFloor2.remove(o));
      state.workshop.pallets = [{ what: 'machine parts', x: WORKSHOP_SITE.x + 5.85, z: WORKSHOP_SITE.z - 3.6, ry: Math.PI / 2, at: 5, floor: 2, lift: true }];
      const n = liftPalletsRestore(), again = liftPalletsRestore(), o = wsFloor2.children.filter(q => q.userData.liftPallet);
      return { n, again, len: o.length, y: o[0].position.y, z: o[0].position.z, recs: state.workshop.pallets, K: LIFT_SHELF, S: { z: WORKSHOP_SITE.z } };
    })()`);
    assert.deepEqual([r.n, r.again, r.len, r.recs.length], [1, 0, 1, 1]);
    assert.ok(r.y === r.K.y && Math.abs(r.z - r.K.z) < 1e-6 && r.recs[0].at === 5 && Math.abs(r.recs[0].z - r.S.z - r.K.z) < 1e-6);
  });

  it('a pallet of machine parts is eight cartons under 25 kg; the save keeps how many are left, never more than there were', () => {
    const r = J(`(() => {
      const p = palletModel('machine parts'), c = liftPalletCartons(p), b = new THREE.Box3(); p.updateMatrixWorld(true); c.forEach(m => b.expandByObject(m));
      const e = palletModel('an empty pallet'), eb = new THREE.Box3().setFromObject(e);
      wsFloor2.children.filter(o => o.userData.liftPallet).forEach(o => wsFloor2.remove(o));
      state.workshop.pallets = [{ what: 'machine parts', x: WORKSHOP_SITE.x + LIFT_SHELF.x, z: WORKSHOP_SITE.z + LIFT_SHELF.z, y: LIFT_SHELF.y, ry: Math.PI / 2, at: 5, floor: 2, lift: true, left: 3 }];
      liftPalletsRestore(); const o = wsFloor2.children.find(q => q.userData.liftPallet);
      return { n: c.length, w: b.max.x - b.min.x, d: b.max.z - b.min.z, low: b.min.y, empty: eb.max.y, left: liftPalletCartons(o).length, more: liftCartonsLeft({ left: 40 }), old: liftCartonsLeft({}), bad: liftCartonsLeft({ left: -2 }) };
    })()`);
    assert.deepEqual([r.n, r.left, r.more, r.old, r.bad], [8, 3, 8, 8, 0]);
    assert.ok(r.w <= 1.2 && r.d <= 1.0 && r.low >= 0.15 && r.low < 0.16, 'inside the pallet, on its boards');
    assert.ok(r.empty < 0.16, 'an empty pallet carries nothing');
  });

  it('he fetches parts only while the shelving has room; the pallet on the shelf is then the next trip', async () => {
    const r = J(`(() => {
      state.workshop.partsStock = 2; const full = liftPalletNext(); state.workshop.partsStock = 1.5; const half = liftPalletNext();
      state.workshop.partsStock = 1; const one = liftPalletNext(); liftPartsUse(); const used = state.workshop.partsStock; state.workshop.partsStock = 0; liftPartsUse();
      return { full, half, one: Boolean(one && one.parts && one.floor === 2 && one.rec.left === 3), used, none: state.workshop.partsStock };
    })()`);
    assert.deepEqual(r, { full: null, half: null, one: true, used: 0.5, none: 0 });
  });

  it('an empty pallet still on the forks goes to its place before any other trip', () => {
    const r = J(`(() => { const v = theForklift(); v.flCrate = 'an empty pallet'; const a = liftPalletNext(); v.flCrate = 'glass batch'; const b = liftPalletNext(); v.flCrate = null; return [a, b]; })()`);
    assert.deepEqual(r, [{ empty: true, floor: 1 }, null]);
  });

  it('cartons go from the pallet to the shelving one for one, he takes them at hand height, and the pallet goes back up', async () => {
    const r = JSON.parse(await run(`(async () => {
      const S = WORKSHOP_SITE, m = forkliftModel(), v = { id: 'fl3', name: 'An electric forklift' }; scene.add(m); vehicleMeshes.fl3 = m; m.userData.mini.scale.setScalar(1);
      m.position.set(S.x + WS_LIFT.x, wsGroup.position.y + WS_F2, S.z + WS_LIFT.z); m.rotation.y = Math.PI / 2; m.updateMatrixWorld(true);
      wsBuildUpperAhead && workshopShowFloor(2, true); state.workshop.partsStock = 0;
      const rec = state.workshop.pallets[0], obj = wsFloor2.children.find(o => o.userData.liftPallet === rec) || (liftPalletsRestore(), wsFloor2.children.find(o => o.userData.liftPallet === rec));
      const steps = async (n, fn) => { for (let i = 1; i <= n; i++) fn(i / n); }; forkliftAnim = wsAnimate = (ms, fn) => steps(10, fn); setTimeout = f => Promise.resolve().then(f);
      wsDriveAlong = async (site, vv, pts) => { m.position.z = S.z + pts[0].z; m.updateMatrixWorld(true); };
      indoorTrip.pos = { x: m.position.x, y: m.position.y + 1, z: m.position.z }; wsSeatKelo = () => { indoorTrip.pos = { x: m.position.x, y: m.position.y + 1, z: m.position.z }; };
      let at = null; tripWalk = async p => { at = p[p.length - 1]; Object.assign(indoorTrip.pos, at); }; wsWalkTo = async () => {}; tripFace = () => {}; const took = [], total = [];
      garageTake = async o => { const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); took.push([c.y - at.y, Math.hypot(Math.max(b.min.x - at.x, 0, at.x - b.max.x), Math.max(b.min.z - at.z, 0, at.z - b.max.z))]); return true; };
      garageSetDown = async o => { o.visible = true; }; const save = savePersistentBrainState; savePersistentBrainState = () => total.push(rec.left + state.workshop.partsStock);
      const ok = await liftPartsTake(workshopSite(), v, rec, obj), back = await liftPalletSetDown(workshopSite(), v, 2, obj, rec.what, rec); savePersistentBrainState = save;
      const recs = state.workshop.pallets.filter(q => q.lift && q.floor === 2); wsFloor2.updateMatrixWorld(true);
      return JSON.stringify({ ok, back, took, total, left: recs.map(q => q.left), on: obj.parent === wsFloor2, y: obj.position.y, K: LIFT_SHELF.y, cartons: liftPalletCartons(obj).length, stock: state.workshop.partsStock, shown: liftShelfCartons().map(c => c.visible) });
    })()`));
    assert.ok(r.ok && r.back && r.on && Math.abs(r.y - r.K) < 0.01, JSON.stringify(r));
    assert.deepEqual([r.left, r.cartons, r.stock, r.shown], [[1], 1, 2, [true, true]]);
    assert.ok(r.total.every(n => n === 3), 'none lost or doubled in any save: ' + r.total);
    assert.ok(r.took.length === 2 && r.took.every(([h, d]) => h > 0.6 && h < 2.3 && d < 0.8), `at hand height, in reach: ${JSON.stringify(r.took)}`);
  });

  it('facing away from the way home it still gets a road route, not a spot to turn at; he faces as before after it', () => {
    const r = J(`(() => {
      const find = drvFindPath, out = [], v = { id: 'x' }, to = { x: 33, z: -6 };
      const ask = open => { drvFindPath = (a, b) => { const ok = open(state.botRotY); drvLastRoute = { turnSpot: !ok }; if (!ok) drvState.turnSpot = { x: 65, z: 4 }; return ok ? [a, b] : [{ x: 65, z: 4 }]; };
        state.botRotY = 3; drvState.turnSpot = null; state.riding = null; const p = flRoadRoute(v, { x: 59, z: 4 }, to); out.push([p && p.length, state.botRotY, drvState.turnSpot, state.riding]); };
      ask(() => true); ask(ry => Math.abs(ry - Math.PI) < 0.01); ask(() => false);
      drvFindPath = () => { state.botRotY = 9; throw new Error('x'); }; state.botRotY = 3; out.push([flRoadRoute(v, to, to), state.botRotY, drvState.turnSpot, state.riding]);
      drvFindPath = find; drvLastRoute = null; return out;
    })()`);
    assert.deepEqual(r, [[2, 3, null, null], [2, 3, null, null], [null, 3, null, null], [null, 3, null, null]]);
  });

  it('the circles laid round drawn things for his own walk are no walls for the truck, the listed things are', () => {
    const r = J(`(() => {
      const was = worldObstacles, S = WORKSHOP_SITE; worldObstacles = [...was, { x: S.x + 7.8, z: S.z + 12.5, r: -0.25, drawn: true }, { x: S.x - 30, z: S.z + 12.5, r: 0.5 }];
      const l = flWorldObstacles({ id: 'x' }); worldObstacles = was; return { drawn: l.filter(o => o.drawn).length, rest: l.filter(o => o.r === 0.5 && Math.abs(o.x - S.x + 30) < 0.01).length };
    })()`);
    assert.deepEqual(r, { drawn: 0, rest: 1 });
  });

  it('a road route it has no room to swing on: home from door 1 by its own planner, onto its charger', async () => {
    const r = JSON.parse(await run(`(async () => {
      const S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, m = forkliftModel(), v = { id: 'fl9', name: 'An electric forklift', charge: 90 }; scene.add(m); vehicleMeshes.fl9 = m; m.userData.mini.scale.setScalar(1);
      const keep = { warn: console.warn, forkliftAnim, wsAnimate, setTimeout, wsDoorRouteSet: typeof wsDoorRouteSet === 'function' ? wsDoorRouteSet : null, wsSeatKelo, wsHoldVehicle, flRoadPoses, forkliftDrivePoses }, why = []; console.warn = (...a) => why.push(a.join(' '));
      const steps = async (n, fn) => { for (let i = 1; i <= n; i++) fn(i / n); }; forkliftAnim = wsAnimate = (ms, fn) => steps(10, fn); setTimeout = f => { Promise.resolve().then(f); return 0; };
      if (keep.wsDoorRouteSet) wsDoorRouteSet = () => null; wsSeatKelo = wsHoldVehicle = () => {};
      let asked = 0, gap = 0, last = null; flRoadPoses = () => { asked++; return { fail: 'off the paved ground' }; };
      forkliftDrivePoses = async (vv, poses, ...a) => { if (last) gap = Math.max(gap, Math.hypot(poses[0].x - last.x, poses[0].z - last.z)); const ok = await keep.forkliftDrivePoses(vv, poses, ...a); last = poses[poses.length - 1]; return ok; };
      m.position.set(S.x + WS_DOORS.vehicle.x, wsGroup.position.y + WS_F1, S.z + S.d / 2 + 4.2); m.rotation.set(0, Math.PI / 2, 0); m.updateMatrixWorld(true);
      const ok = await liftPalletHome(workshopSite(), v), home = Math.hypot(m.position.x - C.x, m.position.z - C.z);
      console.warn = keep.warn; ({ forkliftAnim, wsAnimate, setTimeout, wsSeatKelo, wsHoldVehicle, flRoadPoses, forkliftDrivePoses } = keep); if (keep.wsDoorRouteSet) wsDoorRouteSet = keep.wsDoorRouteSet; scene.remove(m); delete vehicleMeshes.fl9;
      return JSON.stringify({ ok, asked, home, gap, plugged: v.plugged, why });
    })()`));
    assert.ok(r.ok && r.asked === 1 && r.home < 0.3 && r.plugged, JSON.stringify(r)); assert.ok(r.gap < 0.05, `no step between two drives: ${r.gap}`);
  });

  it('the way the planner gives begins at its first bend: the truck goes by that one too, not across the corner behind it', () => {
    const r = J(`(() => {
      const S = WORKSHOP_SITE, find = flRoadRoute, W = q => ({ x: S.x + flAxle(q).x, z: S.z + flAxle(q).z }), a = flSnap({ x: 6, z: 11.7 }, Math.PI), b = flSnap({ x: -20, z: 1 }, Math.PI / 2);
      const bend = { x: S.x - 10, z: W(a).z }; flRoadRoute = (v, p, q) => [bend, q];
      const way = flRoadPoses({ id: 'x' }, a, W(a), W(b), flAxle(b), Math.PI / 2, () => null, null); flRoadRoute = find;
      return { fail: way.fail || null, by: Math.min(...way.poses.map(q => Math.hypot(W(q).x - bend.x, W(q).z - bend.z))) };
    })()`);
    assert.equal(r.fail, null); assert.ok(r.by < 0.05, `${r.by} from the bend`);
  });

  it('the empty pallet comes home on the forks: into bay 1 as one of the stack\'s own, or the hangar\'s place; from door 1 and from the charger', async () => {
    const r = JSON.parse(await run(`(async () => {
      const S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, m = forkliftModel(), v = { id: 'fl4', name: 'An electric forklift', charge: 90 }, out = []; scene.add(m); vehicleMeshes.fl4 = m; m.userData.mini.scale.setScalar(1);
      const why = []; console.warn = (...a) => why.push(a.join(' ')); const steps = async (n, fn) => { for (let i = 1; i <= n; i++) fn(i / n); }; forkliftAnim = wsAnimate = (ms, fn) => steps(10, fn); setTimeout = f => { Promise.resolve().then(f); return 0; };
      if (typeof wsDoorRouteSet === 'function') wsDoorRouteSet = () => null; wsSeatKelo = wsHoldVehicle = () => {}; theForklift = () => v; savePersistentBrainState = () => {};
      flRoadRoute = (vv, a, b) => [a, b];   // (no roads are laid here; the poses on it are checked as ever)
      const drive = forkliftDrivePoses; let gap = 0, last = null; forkliftDrivePoses = async (vv, poses, ...a) => { if (last) gap = Math.max(gap, Math.hypot(poses[0].x - last.x, poses[0].z - last.z)); await drive(vv, poses, ...a); last = poses[poses.length - 1]; };
      const load = () => { flOnForks(v, palletModel(FL_EMPTY)); v.flCrate = FL_EMPTY; forkliftMast(v, FL_CARRY_H, 0.08); };
      state.workshop.pallets = []; state.workshop.ownPallets = [];
      for (let i = 0; i < 2; i++) {
        last = null; load(); m.position.set(S.x + WS_DOORS.vehicle.x, wsGroup.position.y + WS_F1, S.z + S.d / 2 + 4.2); m.rotation.set(0, Math.PI / 2, 0); m.updateMatrixWorld(true);
        const ok = await liftPalletHome(workshopSite(), v), o = flOwnPallets().pop(), T = i ? flHangarPlace() : flBayStage();
        out.push({ ok, n: flOwnPallets().length, recs: state.workshop.ownPallets.length, forks: m.userData.load.children.length, crate: v.flCrate, d: o && Math.hypot(o.position.x - S.x - T.x, o.position.z - S.z - T.z), y: o && o.position.y - wsGroup.position.y - WS_F1,
          home: Math.hypot(m.position.x - C.x, m.position.z - C.z), inBay: Boolean(flOwnInBay()) });
      }
      load(); const ok = await liftPalletHome(workshopSite(), v); out.push({ ok, crate: v.flCrate });   // (no place left: it stays on the forks)
      flOwnPallets().forEach(o => { scene.remove(o); flOwnDrawn.delete(o); }); state.workshop.ownPallets = []; forkliftPartsPallet = null;
      m.position.set(C.x, wsGroup.position.y + WS_F1, C.z); m.rotation.y = C.rotY; m.updateMatrixWorld(true); const got = [];
      forkliftCarryBuildParts = async (p, sub, planFn) => { const plan = await planFn(workshopSite(), v); if (plan.fail) return plan.fail; got.push(...plan.legs.map(l => l.kind)); await forkliftRunPlan(v, plan, p, 'empty pallet', () => {}); return true; };
      const again = await liftEmptyDown(v);
      return JSON.stringify({ why, out, gap, again, got, bay: Boolean(flOwnInBay()), crate: v.flCrate, n: flOwnPallets().length });
    })()`));
    const [bay, hangar, none] = r.out;
    assert.equal(r.why.length, 1, r.why.join(' | '));   // (the third has no place left)
    for (const q of [bay, hangar]) assert.ok(q.ok && q.forks === 0 && q.crate === null && q.d < 0.15 && Math.abs(q.y) < 0.01 && q.home < 0.3, JSON.stringify(q));
    assert.ok(bay.n === 1 && bay.recs === 1 && bay.inBay && hangar.n === 2 && hangar.recs === 2, 'one record each, none made twice');
    assert.ok(none.ok === false && none.crate, 'no free place: kept on the forks');
    assert.ok(r.gap < 0.05, `no step between two drives: ${r.gap}`);
    assert.deepEqual([r.again, r.got, r.bay, r.crate, r.n], [true, ['drive', 'lower', 'back', 'drive'], true, null, 1]);
  });

  it('the lift\'s cross beam is higher than the forklift', () => {
    const r = J(`(() => { const f = forkliftModel(); f.userData.mini.scale.setScalar(1); const b = new THREE.Box3().setFromObject(f); const hits = new THREE.Raycaster(new THREE.Vector3(WS_LIFT.x + wsGroup.position.x, wsGroup.position.y + WS_F3 + 0.1, wsGroup.position.z + WS_LIFT.z - (WS_LIFT.d / 2 - 0.2)), new THREE.Vector3(0, 1, 0)); wsGroup.updateMatrixWorld(true); const h = hits.intersectObject(wsGroup, true).find(x => x.distance > 0.5); return { top: b.max.y, beam: h ? h.distance + 0.1 : 99 }; })()`);
    assert.ok(r.beam > r.top + 0.1, `beam ${r.beam.toFixed(2)}, truck ${r.top.toFixed(2)}`);
  });
});

describe('The forklift is brought home from a big project\'s site (BUG-300)', () => {
  const { run } = loadReal();
  it('left at the site it is asked home once he is free; at its charger, loaded or at work it is not; after a reload he goes for it himself', async () => {
    const r = JSON.parse(await run(`(async () => {
      renderAllUI = () => {}; savePersistentBrainState = () => {}; keloIsFree = () => true; readyToOperate = () => true;
      const C = FORKLIFT_CHARGER.park, v = { id: 'fl2', name: 'An electric forklift', kind: 'forklift', x: 120, z: 40, rotY: 0, charge: 80 }, asked = [], drives = [], out = {};
      state.vehicles = [v]; state.riding = null; theForklift = () => v; vehicleMeshes.fl2 = { userData: { load: { children: [] } } };
      doWhenFree = (fn, o) => { asked.push([o.key, fn]); return true; };
      driveVehicle = async (w, to) => { drives.push([to.x, to.z]); w.x = to.x; w.z = to.z; return true; };
      out.away = forkliftAway(v); out.chance = forkliftChance();
      v.flCrate = 'machine parts'; out.loaded = forkliftAway(v); v.flCrate = null;
      forkliftBusy = true; out.busy = forkliftAway(v); forkliftBusy = false;
      megaHaulLoads = async () => 'stopped for now';
      await megaHaul({}, {}, {}, 0, {}); out.keys = asked.map(q => q[0]);
      out.came = await asked[0][1](); out.to = [v.x === C.x, v.z === C.z, v.plugged, drives.length];
      await megaHaul({}, {}, {}, 0, {}); out.again = asked.length; out.home = forkliftAway(v);
      return JSON.stringify(out); })()`));
    assert.deepEqual(r, { away: true, chance: 0.5, loaded: false, busy: false, keys: ['forklift-home'], came: true, to: [true, true, true, 2], again: 1, home: false });   // (to the hangar's door first, BUG-513; here there is no way in from it, so by the road after all)
  });
});

describe('Back on the forklift on floor 2', () => {
  const { run } = loadReal();
  it('he is let into the seat as he climbs on, and is held off the truck again once he is down', async () => {
    const r = JSON.parse(await run(`(async () => {
      keloSitPose = () => 0; const seen = [], mesh = new THREE.Group(); mesh.userData.seat = { x: 0, y: 1, z: 0 }; mesh.position.set(59.35, 5.45, -4);
      Object.assign(indoorTrip, { active: true, pos: { x: 58.2, y: 5.5, z: -4 }, rotY: 0, path: null, pose: null, seated: false });
      wsAnimate = async (ms, fn) => { for (const k of [0, 0.5, 1]) { fn(k); seen.push([Boolean(indoorTrip.pose), indoorTrip.seated]); } };
      await liftSeatMove(mesh, null, true); const on = [+indoorTrip.pos.x.toFixed(2), Boolean(indoorTrip.pose), indoorTrip.seated];
      await liftSeatMove(mesh, { x: 58.2, y: 5.5, z: -4 }, false);
      return JSON.stringify({ seen, on, off: [+indoorTrip.pos.x.toFixed(2), Boolean(indoorTrip.pose), indoorTrip.seated] }); })()`));
    assert.deepEqual(r, { seen: [[true, true], [true, true], [true, true], [false, false], [false, false], [false, false]], on: [59.35, true, true], off: [58.2, false, false] });
  });
});
