'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

function makeEscooterContext() {
  const ctx = createGameContext([
    'js/sitedata.js',
    'js/agent.js',
    'js/vehicles.js',
    'js/knowhow.js',
    'js/escooter.js'
  ]);
  runInCtx(ctx, `
    state.vehicles = [];
    state.belongings = [];
    state.unstoredItems = [];
    state.knowHow = { scooter: true };
    state.requestsToUser = [];
    state.mailbox = [];
    state.speechBubble = '';
    state.riding = null;
    function renderVehicles3D() {}
    function renderAllUI() {}
  `);
  return ctx;
}

describe('escooter: stand-up e-scooter & outdoor house charging dock', () => {
  it('classifies stand-up electric scooter separately from bike with fast speed and standRide', () => {
    const ctx = makeEscooterContext();
    const type = runInCtx(ctx, `vehicleTypeFor('Stand-up electric scooter')`);
    assert.equal(type.kind, 'scooter');
    assert.equal(type.mode, 'land');
    assert.equal(type.standRide, true);
    assert.ok(type.speed > 2.0);
  });

  it('drains v.charge on burnFuel, unplugs, and recharges at SCOOTER_DOCK via scooterChargeTick', () => {
    const ctx = makeEscooterContext();
    const res = runInCtx(ctx, `
      const sc = ensureKeloScooter();
      const before = sc.charge;
      burnFuel(sc, 40);
      const afterDrive = sc.charge;
      const pluggedDuringDrive = sc.plugged;
      sc.plugged = true;
      scooterChargeTick();
      const afterTick = sc.charge;
      ({ before, afterDrive, pluggedDuringDrive, afterTick, dock: SCOOTER_DOCK, kind: sc.kind })
    `);
    assert.equal(res.kind, 'scooter');
    assert.equal(res.before, 100);
    assert.ok(res.afterDrive < 100 && res.afterDrive >= 80);
    assert.equal(res.pluggedDuringDrive, false);
    assert.equal(res.afterTick, Math.round((res.afterDrive + 2) * 10) / 10);
    // The dock stands out of town (no vehicles in town, 2026-12-15: SITE.townNoVehicles ends at x 14.1),
    // at the vehicle yard's west edge (x 17.4 on), south of the Town bypass's start (z -5.6)
    assert.ok(res.dock.x > 14.1 + 0.6, 'dock should be out of town');
    assert.ok(res.dock.x > 17.4 - 0.5 && res.dock.z > -5.6 + 2.8 + 0.6, 'dock should be at the yard, clear of the bypass');
  });

  it('readyToOperate blocks empty battery and queues scooterToDock instead of asking for gas', () => {
    const ctx = makeEscooterContext();
    const ok = runInCtx(ctx, `
      const sc = ensureKeloScooter();
      sc.charge = 0;
      readyToOperate(sc.name, sc, { quiet: false });
    `);
    assert.equal(ok, false);
    assert.match(runInCtx(ctx, `state.speechBubble`), /battery is empty/i);
  });

  it('only rides when the charge covers the trip and the way back to the dock', () => {
    const ctx = makeEscooterContext();
    const res = runInCtx(ctx, `
      const sc = ensureKeloScooter();
      sc.charge = 100;
      const near = { x: SCOOTER_DOCK.x + 40, z: SCOOTER_DOCK.z };
      const far = { x: SCOOTER_DOCK.x + 150, z: SCOOTER_DOCK.z };
      const okNear = scooterRangeOk(sc, near), okFar = scooterRangeOk(sc, far);
      sc.charge = 30;
      ({ okNear, okFar, lowNear: scooterRangeOk(sc, near) })
    `);
    // 40 there and 40 back is 80 units, 48 % with the margin; 300 units is far beyond a full battery
    assert.deepEqual({ ...res }, { okNear: true, okFar: false, lowNear: false });
  });

  it('a flat scooter away from the dock is wheeled home by hand and plugged in', async () => {
    const ctx = makeEscooterContext();
    runInCtx(ctx, `
      function keloIsFree() { return !state.isBusy; }
      function boardingSpot(v) { return { x: v.x - 1, z: v.z }; }
      var walked = [];
      async function waitForArrival() { walked.push({ ...state.targetPos }); state.botPos = { ...state.targetPos }; return true; }
      var sc0 = ensureKeloScooter();
      sc0.x = 30; sc0.z = 5; sc0.charge = 0; sc0.plugged = false;
      state.botPos = { x: 0, z: 0 };
    `);
    const ok = await runInCtx(ctx, `returnVehicleHome(sc0)`);
    const res = runInCtx(ctx, `({ walked, x: sc0.x, z: sc0.z, plugged: sc0.plugged, busy: state.isBusy, dock: SCOOTER_DOCK })`);
    assert.equal(ok, true);
    assert.equal(res.walked.length, 3);                 // to the scooter, then behind the dock in line with it, then in beside it
    assert.ok(Math.abs(res.walked[1].x - res.walked[2].x) < 1e-9 && res.walked[1].z > res.walked[2].z + 2, 'straight in, not round into the post');
    assert.equal(res.walked[0].x, 29);
    assert.equal(res.x, res.dock.x);
    assert.equal(res.z, res.dock.z);
    assert.equal(res.plugged, true);
    assert.equal(res.busy, false);
  });

  it('at the dock the scooter is rolled onto its stand, not dropped there', async () => {
    const ctx = makeEscooterContext();
    runInCtx(ctx, `
      function keloIsFree() { return !state.isBusy; }
      function boardingSpot(v) { return { x: v.x - 1, z: v.z }; }
      function getIslandGroundHeight() { return 0; }
      // (he walks; the scooter rolls at his side, as scooterPushFrame keeps it every frame)
      async function waitForArrival() { state.botPos = { ...state.targetPos }; state.botRotY = Math.PI / 2; scooterTook = null; scooterPushFrame(); return true; }   // (he has long had it in his hand)
      var rolled = [];
      keloTween = async (ms, fn) => { for (const k of [0, 0.5, 1]) { fn(k); rolled.push({ x: sc0.x, z: sc0.z, busy: state.isBusy }); } };
      var sc0 = ensureKeloScooter();
      vehicleMeshes[sc0.id] = { position: { y: 0, set() {} }, rotation: {} };
      sc0.x = 30; sc0.z = 5; sc0.charge = 0; sc0.plugged = false;
      state.botPos = { x: 0, z: 0 };
    `);
    await runInCtx(ctx, `scooterPushHome(sc0)`);
    const r = runInCtx(ctx, `({ rolled, dock: SCOOTER_DOCK, plugged: sc0.plugged })`);
    assert.equal(r.rolled.length, 3);
    assert.ok(Math.hypot(r.rolled[0].x - r.dock.x, r.rolled[0].z - r.dock.z) < 2, 'it starts at his side, by the dock');
    const d = p => Math.hypot(p.x - r.dock.x, p.z - r.dock.z);
    assert.ok(d(r.rolled[0]) > d(r.rolled[1]) && d(r.rolled[1]) > 0.01, 'half way: between where it was and the stand');
    assert.ok(d(r.rolled[2]) < 1e-9);
    assert.ok(r.rolled.every(p => p.busy === true), 'busy all through the roll (nothing else walks him off)');
    assert.equal(r.plugged, true);
    assert.equal(runInCtx(ctx, `state.isBusy`), false);
  });

  it('always knows how to ride his e-scooter even if state.knowHow starts empty', () => {
    const ctx = makeEscooterContext();
    const res = runInCtx(ctx, `
      state.knowHow = {};
      const sc = ensureKeloScooter();
      const ok = readyToOperate(sc.name, sc, { quiet: false });
      ({ ok, known: Boolean(state.knowHow.scooter) })
    `);
    assert.equal(res.ok, true);
    assert.equal(res.known, true);
  });
});
