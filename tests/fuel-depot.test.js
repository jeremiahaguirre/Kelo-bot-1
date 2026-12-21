'use strict';

// The North Yard fuel depot (js/fueldepot.js): two 30,000 L tanks, refuelling from them, tanker requests
const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

after(() => { setTimeout(() => process.exit(process.exitCode || 0), 200).unref(); });
function ctx() {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/vehicles.js', 'js/knowhow.js', 'js/fueldepot.js'], { agendaRegisterKind: () => {} });
  runInCtx(c, `
    Object.assign(globalThis, { renderAllUI() {}, renderVehicles3D() {}, savePersistentBrainState() {}, showToast() {}, setCarriedObject() {}, getIslandGroundHeight: () => 0.5 });
    state.vehicles = []; state.requestsToUser = []; state.mailbox = []; state.diaryEntries = []; state.speechBubble = '';
    state.riding = null; state.botPos = { x: 0, z: 0 }; state.targetPos = { x: 0, z: 0 };
    state.isBusy = state.isBuilding = state.isPracticing = state.isSleeping = state.isCollectingMail = false;
    fuelDepotGroup = {};                                   // (built: the world model is not needed here)
    fuelPause = () => Promise.resolve();
    // walking: he gets where he is sent
    waitForArrival = async () => { state.botPos = { x: state.targetPos.x, z: state.targetPos.z }; return true; };
    var drives = [];
    driveVehicle = async (v, p, label) => { drives.push({ v: v.name, to: [p.x, p.z] }); v.x = p.x; v.z = p.z; state.botPos = boardingSpot(v); return true; };
  `);
  return c;
}
const run = async (c, code) => JSON.parse(await runInCtx(c, `(async () => JSON.stringify(await (async () => { ${code} })()))()`));

describe('fuel depot', () => {
  it('a draw never takes more than the tank holds; a fill never goes past 30,000 L', async () => {
    const r = await run(ctx(), `
      fuelDepotState().diesel = 100;
      const got = fuelDepotDraw('diesel', 250), left = fuelDepotLevel('diesel');
      fuelDepotState().gasoline = 29000;
      const put = fuelDepotFill('gasoline', 25000);
      return { got, left, put, gas: fuelDepotLevel('gasoline'), none: fuelDepotDraw('jet fuel', 10) };
    `);
    assert.deepEqual(r, { got: 100, left: 0, put: 1000, gas: 30000, none: 0 });
  });

  it('a low tank (20 %) asks for one tanker load through the Post Office; above it, nothing', async () => {
    const r = await run(ctx(), `
      fuelDepotState().gasoline = 6500; fuelDepotCheck();
      const before = state.requestsToUser.length;
      fuelDepotState().diesel = 6000; fuelDepotCheck(); fuelDepotCheck();
      return { before, asks: state.requestsToUser.map(q => [q.requestedGear, q.category]) };
    `);
    assert.equal(r.before, 0);
    assert.deepEqual(r.asks, [['A tanker load of diesel (25,000 L)', 'fuel']]);
  });

  it('the tanker delivery fills the tank (and is not left as an item)', async () => {
    const r = await run(ctx(), `
      let forgot = null; forgetItem = n => { forgot = n; };
      fuelDepotState().diesel = 4000;
      receiveFuel('A tanker load of diesel (25,000 L)');
      return { level: fuelDepotLevel('diesel'), forgot };
    `);
    assert.deepEqual(r, { level: 29000, forgot: 'A tanker load of diesel (25,000 L)' });
  });

  it('a road vehicle is driven to its pump and filled from the tank, litre for litre', async () => {
    const r = await run(ctx(), `
      const t = { id: 't', name: 'Dump truck', x: 30, z: 0, rotY: 0, fuel: 20 }; state.vehicles.push(t);
      const ok = await fuelDepotRefuel(t);
      const P = FUEL_DEPOT.pumps.diesel;
      return { ok, pct: Math.round(fuelLeft(t)), tank: fuelDepotLevel('diesel'), drove: drives.map(d => d.v), atBay: Math.hypot(t.x - P.x, t.z - (P.z - 4.5)) < 0.1 };
    `);
    // (a 350 L dump truck tank, js/vehicles.js VEHICLE_FUEL.truck: 80 % of it is 280 L)
    assert.deepEqual(r, { ok: true, pct: 100, tank: 30000 - 280, drove: ['Dump truck'], atBay: true });
  });

  it('a tracked machine is never driven to the depot: with a truck the trailer comes to it, without one jerry cans', async () => {
    const r = await run(ctx(), `
      const ex = { id: 'e', name: 'Excavator', x: 40, z: -150, rotY: 0, fuel: 30 }, tr = { id: 't', name: 'Dump truck', x: 0, z: -150, rotY: 0, fuel: 90 };
      state.vehicles.push(ex, tr);
      const ok1 = await fuelDepotRefuel(ex);
      const r1 = { ok: ok1, pct: Math.round(fuelLeft(ex)), drove: [...new Set(drives.map(d => d.v))], exAt: [ex.x, ex.z], bowser: fuelDepotState().bowserL };
      state.vehicles = [ex]; drives.length = 0; ex.fuel = 50;
      const ok2 = await fuelDepotRefuel(ex);
      return { r1, cans: { ok: ok2, pct: Math.round(fuelLeft(ex)), drove: drives.length }, tank: fuelDepotLevel('diesel') };
    `);
    assert.equal(r.r1.ok, true); assert.equal(r.r1.pct, 100);
    assert.deepEqual(r.r1.drove, ['Dump truck']);            // only the tow vehicle moved
    assert.deepEqual(r.r1.exAt, [40, -150]);
    assert.ok(r.r1.bowser >= 0 && r.r1.bowser <= 20.5, 'bowser left ' + r.r1.bowser);
    assert.deepEqual(r.cans, { ok: true, pct: 100, drove: 0 });
    // litres out of the tank (a 400 L excavator tank, VEHICLE_FUEL.excavator): 70 % is 280 L + up to 20 L kept in
    // the trailer, then 50 % is 200 L by cans (ten 20 L trips)
    assert.ok(r.tank <= 30000 - 280 - 200 && r.tank >= 30000 - 280 - 20 - 200 - 0.5, 'tank ' + r.tank);
  });
});
