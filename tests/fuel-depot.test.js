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
      // (the bowser and the truck's model: the drive stub puts the truck where it was sent, at the heading asked
      // for, and the frame's follow runs after it, as it does every frame in the game)
      const pos = (x, z) => ({ x, y: 0, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
      fuelDepotBowser = { position: pos(FUEL_DEPOT.bowserPark.x, FUEL_DEPOT.bowserPark.z), rotation: { y: 0 }, userData: {} };
      vehicleMeshes.t = { position: pos(0, -150), rotation: { y: 0 }, userData: {} };
      const drive0 = driveVehicle;
      driveVehicle = async (v, p, label, opts) => { const r = await drive0(v, p, label); const m = vehicleMeshes[v.id]; if (m) { m.position.x = v.x; m.position.z = v.z; m.rotation.y = opts && Number.isFinite(opts.rotY) ? opts.rotY : m.rotation.y; } fuelBowserFollow(); return r; };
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

// The walk grid (js/scene.js pathBlockedGrid, the real function) marks the bund's walls and the dispensers, not
// only a patch at the bund's middle (fails on the first collider, a bund box without r: the walls left open)
describe('fuel depot colliders on the walk grid', () => {
  const fs = require('node:fs'), path = require('node:path');
  const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/scene.js'), 'utf8');
  const fn = name => { const a = SRC.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = SRC.indexOf('\n    }\n', a); return SRC.slice(a, b + 7); };
  it("the bund's four walls and both dispensers are blocked; the apron 3 u north of the wall is not", () => {
    const c = ctx();
    runInCtx(c, fs.readFileSync(path.join(__dirname, '..', 'js/buildingfootprints.js'), 'utf8'));
    const r = runInCtx(c, `
      var KELO_RADIUS = 0.55, PATH_MARGIN = 0.18, PATH_CELL = 0.75, PATH_MIN_X = -40, PATH_MIN_Z = -170, PATH_COLS = 80, PATH_ROWS = 80;
      var obstacleProbeOut = { d: 0, nx: 1, nz: 0 };
      ${fn('obstacleProbe')}
      ${fn('obstacleHoldsTarget')}
      ${fn('pathBlockedGrid')}
      var worldObstacles = fuelDepotObstacles();
      const g = pathBlockedGrid({ x: 999, z: 999 }), F = FUEL_DEPOT, cell = (x, z) => g[Math.floor((z - PATH_MIN_Z) / PATH_CELL) * PATH_COLS + Math.floor((x - PATH_MIN_X) / PATH_CELL)];
      let wallCells = 0, open = 0;
      for (let x = F.x - F.bund.hw + 0.2; x < F.x + F.bund.hw; x += 0.75) for (const z of [F.z - F.bund.hd + 0.2, F.z + F.bund.hd - 0.2]) { wallCells++; if (!cell(x, z)) open++; }
      for (let z = F.z - F.bund.hd + 0.2; z < F.z + F.bund.hd; z += 0.75) for (const x of [F.x - F.bund.hw + 0.2, F.x + F.bund.hw - 0.2]) { wallCells++; if (!cell(x, z)) open++; }
      JSON.stringify({ wallCells, open, pumps: FUEL_DEPOT_FUELS.map(f => cell(F.pumps[f].x, F.pumps[f].z)), north: cell(F.x, F.z + F.bund.hd + 3) });
    `);
    const o = JSON.parse(r);
    assert.ok(o.wallCells > 60, 'cells checked ' + o.wallCells);
    assert.equal(o.open, 0, 'wall cells left open: ' + o.open);
    assert.deepEqual(o.pumps, [1, 1]);
    assert.equal(o.north, 0);
  });
});
