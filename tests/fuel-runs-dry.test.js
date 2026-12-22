// A machine runs dry where its tank empties, not at the end of the drive (coordinator, 2026-12-21). The tank was
// charged once, when the drive ended, for the straight line from where he climbed in: live, a dump truck drove
// 269 u from Bridge Lane to the plants on a 100-unit tank, then said "coughed and stopped. Out of diesel" there,
// and its saved place moved 269 u in one step. js/vehicles.js vehOdoStart / vehOdoStep / vehOdoTaken.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadBundle } = require('./bundle-sandbox');

test('the tank empties on the way: he stops there, and the drive is charged for the way it went', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const v = { id: 'veh-t', name: 'A dump truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 0 };
    const type = vehicleTypeFor(v.name), rate = fuelPerUnit(v), need = fuelNeededBy(v);
    v.fuel = 300 * rate;   // (enough for 300 u)
    state.vehicles = [v]; state.riding = v.id; state.botPos.x = 0; state.botPos.z = 0;
    state.targetPos = { x: 1000, z: 0 }; vehClimb = null;
    const gave = []; walkGiveUp = why => { gave.push({ why, x: state.botPos.x }); state.targetPos = { x: state.botPos.x, z: state.botPos.z }; };
    vehOdoStart(v);
    // a winding way: out along x and back half way, 0.5 u a frame
    let stopAt = null;
    for (let i = 0; i < 4000 && !gave.length; i++) { state.botPos.x += i < 2000 ? 0.5 : -0.5; vehOdoStep(v, type); }
    const odo = vehOdo.d, taken = vehOdoTaken(v);
    return { need, rate, gave, odo, taken, dryAt: v.fuel / rate };
  })())`));
  assert.ok(r.need && r.rate > 0, JSON.stringify(r));
  assert.strictEqual(r.gave.length, 1, 'he stopped once, out of fuel');
  assert.strictEqual(r.gave[0].why, 'out-of-fuel');
  // where the tank ran dry: within a frame's step of the distance a full tank goes
  assert.ok(Math.abs(r.odo - r.dryAt) <= 0.5 + 1e-9, `stopped after ${r.odo} u; the tank goes ${r.dryAt} u`);
  assert.ok(Math.abs(r.taken - r.odo) < 1e-9, 'charged for the way it went');
});

test('a winding drive is charged for its whole way, not the straight line', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`JSON.stringify((() => {
    const v = { id: 'veh-t', name: 'A dump truck', kind: 'truck', x: 0, z: 0, rotY: 0, fuel: 100 };
    const type = vehicleTypeFor(v.name);
    state.vehicles = [v]; state.riding = v.id; state.botPos.x = 0; state.botPos.z = 0; state.targetPos = { x: 0, z: 0 }; vehClimb = null;
    vehOdoStart(v);
    for (let i = 0; i < 20; i++) { state.botPos.x += 1; vehOdoStep(v, type); }
    for (let i = 0; i < 20; i++) { state.botPos.z += 1; vehOdoStep(v, type); }
    const before = v.fuel; burnFuel(v, vehOdoTaken(v));
    return { used: before - v.fuel, rate: fuelPerUnit(v) };
  })())`));
  assert.ok(Math.abs(r.used - 40 * r.rate) < 1e-4, `used ${r.used}, for 40 u at ${r.rate}`);
});
