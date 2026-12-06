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
    // Outdoor dock sits cleanly east of house east wall (-5.3) and north of Main Street (-9.6)
    assert.ok(res.dock.x > -5.3, 'dock should be east of house wall');
    assert.ok(res.dock.z < -9.6, 'dock should be north of Main Street');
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
