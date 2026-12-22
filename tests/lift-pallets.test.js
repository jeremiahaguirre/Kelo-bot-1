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
      const m = forkliftModel(), v = { id: 'fl', name: 'An electric forklift' }; scene.add(m); vehicleMeshes.fl = m; state.vehicles = [v];
      const pal = palletModel('glass batch'); pal.scale.setScalar(FORKLIFT_SCALE);
      // picked up off the floor with the mast tilted a little, then carried up
      m.position.set(WORKSHOP_SITE.x + WS_LIFT.x, wsGroup.position.y + WS_F1, WORKSHOP_SITE.z + WS_LIFT.z); m.rotation.y = Math.PI / 2;
      forkliftMast(v, 0, 0.03); m.updateMatrixWorld(true);
      const p = m.localToWorld(new THREE.Vector3(FL_SIZE.load, 0, 0)); pal.position.copy(p); scene.add(pal); m.userData.load.attach(pal);
      forkliftMast(v, 0.25, 0.08); m.position.y = wsGroup.position.y + WS_F3; m.rotation.order = 'YXZ'; m.rotation.z = 0.04;   // (leaning from braking)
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
    assert.equal(r.recs.length, 6);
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
      forkliftMast(v, 0, 0.03); m.updateMatrixWorld(true);
      pal.position.copy(m.localToWorld(new THREE.Vector3(FL_SIZE.load, 0, 0))); scene.add(pal); m.userData.load.attach(pal);
      forkliftMast(v, 0.25, 0.08); m.position.y = wsGroup.position.y + WS_F2;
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

  it('the lift\'s cross beam is higher than the forklift', () => {
    const r = J(`(() => { const f = forkliftModel(); f.userData.mini.scale.setScalar(1); const b = new THREE.Box3().setFromObject(f); const hits = new THREE.Raycaster(new THREE.Vector3(WS_LIFT.x + wsGroup.position.x, wsGroup.position.y + WS_F3 + 0.1, wsGroup.position.z + WS_LIFT.z - (WS_LIFT.d / 2 - 0.2)), new THREE.Vector3(0, 1, 0)); wsGroup.updateMatrixWorld(true); const h = hits.intersectObject(wsGroup, true).find(x => x.distance > 0.5); return { top: b.max.y, beam: h ? h.distance + 0.1 : 99 }; })()`);
    assert.ok(r.beam > r.top + 0.1, `beam ${r.beam.toFixed(2)}, truck ${r.top.toFixed(2)}`);
  });
});
