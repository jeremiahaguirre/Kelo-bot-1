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

  it('the lift\'s cross beam is higher than the forklift', () => {
    const r = J(`(() => { const b = new THREE.Box3().setFromObject(forkliftModel()); const hits = new THREE.Raycaster(new THREE.Vector3(WS_LIFT.x + wsGroup.position.x, wsGroup.position.y + WS_F3 + 0.1, wsGroup.position.z + WS_LIFT.z - (WS_LIFT.d / 2 - 0.2)), new THREE.Vector3(0, 1, 0)); wsGroup.updateMatrixWorld(true); const h = hits.intersectObject(wsGroup, true).find(x => x.distance > 0.5); return { top: b.max.y, beam: h ? h.distance + 0.1 : 99 }; })()`);
    assert.ok(r.beam > r.top + 0.1, `beam ${r.beam.toFixed(2)}, truck ${r.top.toFixed(2)}`);
  });
});
