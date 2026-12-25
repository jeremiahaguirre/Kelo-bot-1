'use strict';

// The North Yard fuel depot (js/fueldepot.js): two 30,000 L tanks, refuelling from them, tanker requests
const { describe, it, after } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

after(() => { setTimeout(() => process.exit(process.exitCode || 0), 200).unref(); });
function ctx() {
  const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/postoffice.js', 'js/vehicles.js', 'js/knowhow.js', 'js/fueldepot.js'], { agendaRegisterKind: () => {}, keloClock: () => { const t = performance.now(); return () => performance.now() - t; } });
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

  it('a long truck stops with its nose short of the pump, room for him at the nozzle', async () => {
    const r = await run(ctx(), `
      vehicleSizeOf = () => ({ x: 12.85, y: 5.6, z: 5 }); readyToOperate = () => true; state.knowHow = new Proxy({}, { get: () => ({ at: 1 }) }); keloIsFree = () => true;
      const t = { id: 'd', name: 'A dump truck', kind: 'truck', x: 0, z: -140, fuel: 40 }; state.vehicles.push(t);
      const ok = await fuelDepotRefuel(t); return { ok, gap: FUEL_DEPOT.pumps.diesel.z - t.z - 12.85 / 2 };`);
    assert.equal(r.ok, true); assert.ok(r.gap > 2.5, 'its nose ' + r.gap.toFixed(1) + ' u from the pump');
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
      state.knowHow = { truck: 1 };   // (he has learned to drive it)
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

// BUG-297: he climbed into an empty vehicle to drive it to the pump, sat there, climbed out, and again, for minutes
describe('an empty tank is known before he climbs in', () => {
  // (the game's own drive does not move an empty vehicle; the walks and the cans are written down in order)
  const empty = c => (runInCtx(c, `
    state.activityCooldowns = {}; state.knowHow = { truck: 1, pickup: 1, excavator: 1, snowmobile: 1 };
    if (!GEAR_KNOWHOW.some(r => r.key === 'pickup')) GEAR_KNOWHOW.push({ key: 'pickup', re: /pickup/i, label: 'a pickup', fuel: 'gasoline' });
    var doing = [], baseSay = fuelSay; fuelSay = (t, s) => { if (t) doing.push(t); baseSay(t, s); };
    var drive0 = driveVehicle; driveVehicle = async (v, p, l) => { drives.push({ v: v.name, fuel: fuelLeft(v) }); if (!(fuelLeft(v) > 0)) return true; v.x = p.x; v.z = p.z; state.botPos = boardingSpot(v); return true; };
    var jobs = []; doWhenFree = (fn, o) => { if (jobs.some(j => j.key === o.key)) return false; jobs.push({ fn, key: o.key }); return true; };
    var runJobs = async () => { const j = jobs.splice(0); for (const x of j) await x.fn(); return j.length; };
    coolDownActivity = (k, ms = 900000) => { state.activityCooldowns[k] = Date.now() + ms; };
    activityCoolingDown = k => (state.activityCooldowns[k] || 0) > Date.now();
  `), c);
  for (const [name, fuel, tank] of [['A pickup truck', 'gasoline', 80], ['A dump truck', 'diesel', 350]]) it(`${name}: a can by hand first, then the pump`, async () => {
    const r = await run(empty(ctx()), `
      const t = { id: 't', name: '${name}', x: 30, z: 0, rotY: 0, fuel: 0 }; state.vehicles.push(t);
      const ok = await fuelDepotRefuel(t);
      return { ok, pct: Math.round(fuelLeft(t)), drives, doing, tank: fuelDepotLevel('${fuel}') };
    `);
    assert.equal(r.ok, true); assert.equal(r.pct, 100);
    assert.equal(r.drives.length, 1); assert.ok(r.drives[0].fuel > 0, 'he never climbs in with an empty tank');
    assert.ok(r.doing.findIndex(d => /^Pouring/.test(d)) < r.doing.findIndex(d => /^Driving/.test(d)) && r.doing.some(d => /^Pouring/.test(d)), r.doing.join(' | '));
    assert.equal(r.tank, 30000 - tank);
  });
  it('a snowmobile is filled by the can where it stands, never driven to the pump', async () => {
    const r = await run(empty(ctx()), `
      const t = { id: 's', name: 'A snowmobile', x: 30, z: 0, rotY: 0, fuel: 0 }; state.vehicles.push(t);
      return { ok: await fuelDepotRefuel(t), pct: Math.round(fuelLeft(t)), drives: drives.length, at: [t.x, t.z] };
    `);
    assert.deepEqual(r, { ok: true, pct: 100, drives: 0, at: [30, 0] });
  });
  it('one that cannot be filled is left alone for a while, whoever asks; no fuel at all: one request', async () => {
    const r = await run(empty(ctx()), `
      const t = { id: 't', name: 'A dump truck', x: 30, z: 0, rotY: 0, fuel: 0 }; state.vehicles.push(t);
      waitForArrival = async () => false;              // (he cannot get to the pump)
      fuelDepotTick(); const first = await runJobs();
      let more = 0; for (let i = 0; i < 20; i++) { readyToOperate(t.name, t); fuelDepotTick(); more += await runJobs(); }
      state.activityCooldowns = {}; fuelRestUntil = 0; fuelDepotState().diesel = 0;
      for (let i = 0; i < 20; i++) { readyToOperate(t.name, t); fuelDepotTick(); more += await runJobs(); }
      return { first, more, drives: drives.length, asks: state.requestsToUser.map(q => q.requestedGear) };
    `);
    assert.deepEqual(r, { first: 1, more: 0, drives: 0, asks: ['A tanker load of diesel (25,000 L)'] });
  });
  it('many empty ones: one, then something else for a while; the one a job waits for goes at once', async () => {
    const r = await run(empty(ctx()), `
      for (let i = 0; i < 6; i++) state.vehicles.push({ id: 't' + i, name: 'A dump truck', x: 30 + i * 9, z: 0, rotY: 0, fuel: 0 });
      let auto = 0; for (let i = 0; i < 20; i++) { fuelDepotTick(); auto += await runJobs(); }
      // (one queued while he was at the first is left too)
      fuelRestUntil = 0; fuelDepotTick(); fuelRestUntil = Date.now() + 1000; await runJobs(); fuelRestUntil = Date.now() + FUEL_REST_MS;
      const v = state.vehicles[4]; readyToOperate(v.name, v); await runJobs();
      return { auto, full: state.vehicles.filter(x => fuelLeft(x) > 99).length, wanted: Math.round(fuelLeft(v)) };
    `);
    assert.deepEqual(r, { auto: 1, full: 2, wanted: 100 });
  });
  it('a new vehicle comes with enough in the tank for the way to the pump; an aircraft and the balloon empty', async () => {
    const r = await run(empty(ctx()), `
      const out = {}; for (const n of ['A dump truck', 'A snowmobile', 'A helicopter']) { state.belongings = (state.belongings || []).concat({ name: n, category: 'vehicle' }); const v = registerVehicle(n); out[n] = v && v.fuel; if (v && /truck/.test(n)) out[n + ' far'] = fuelReaches(Object.assign({}, v, { x: 400, z: 0 }), FUEL_DEPOT.pumps.diesel); }
      return out;
    `);
    assert.deepEqual(r, { 'A dump truck': 12, 'A dump truck far': true, 'A snowmobile': 12, 'A helicopter': 0 });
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
      var pathCellsKept = { of: new WeakMap(), probe: null };
      ${fn('pathByTheBridge')}
      ${fn('pathCellsOf')}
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

// Hitching up (js/fueldepot.js fuelHitchUp): the truck backed up in line (posed as the live drive left it: hitch
// 0.3 u short of the coupling, heading within 0.02 rad); the spot he walks to by the drawbar must be clear of the
// truck's own parked box (js/machinepark.js parkObstaclesFrame: obstacleBox at the body's middle, rot = its heading)
// by more than his radius, or the walk's goal becomes the box's edge where he stands and the walk "arrives" at once
// (live 2026-12-21: 8.5 u away, hitch given up twice in 1 s). Fails on the old spot (1.4 u to the side of the coupling,
// 0.3 u from the truck's back, inside the box).
describe('hitching the fuel bowser', () => {
  const fs = require('node:fs'), path = require('node:path');
  const SRC = fs.readFileSync(path.join(__dirname, '..', 'js/scene.js'), 'utf8');
  const fn = name => { const a = SRC.indexOf('function ' + name + '('); assert.ok(a >= 0, name); const b = SRC.indexOf('\n    }\n', a); return SRC.slice(a, b + 7); };
  for (const rot of [0, 0.8, -2.2]) it(`he walks to a spot by the drawbar clear of the truck's box and the bowser (bowser heading ${rot})`, async () => {
    const c = ctx();
    runInCtx(c, `var KELO_RADIUS = 0.55; var obstacleProbeOut = { d: 0, nx: 1, nz: 0 }; ${fn('obstacleProbe')} var worldObstacles = [];`);
    const r = await run(c, `
      const pos = (x, z) => ({ x, y: 0, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
      fuelDepotBowser = { position: pos(-15.5, -149.5), rotation: { y: ${rot} }, userData: {} };
      const tr = { id: 't', name: 'Dump truck', x: 0, z: -150, rotY: 0, fuel: 90 }; state.vehicles.push(tr);
      vehicleMeshes.t = { position: pos(0, -150), rotation: { y: 0 }, userData: {} };
      const PB = { cx: 0, len: 12.18, half: 1.9 }; parkBody = () => PB;   // (the live dump truck: back -6.09 u)
      driveVehicle = async (v, p, label, o) => {
        const m = vehicleMeshes[v.id]; v.x = m.position.x = p.x; v.z = m.position.z = p.z; v.rotY = m.rotation.y = o.rotY + 0.02;
        worldObstacles = [obstacleBox(v.x + Math.cos(v.rotY) * PB.cx, v.z - Math.sin(v.rotY) * PB.cx, PB.len / 2, PB.half, { rot: v.rotY, parkedMachine: v.id })];
        state.botPos = boardingSpot(v); return true; };
      const walks = []; fuelWalkTo = async p => { walks.push(p); state.botPos = { x: p.x, z: p.z }; return true; };
      function obstacleBox(x, z, hw, hd, extra = {}) { return { x, z, hw, hd, rot: 0, r: Math.hypot(hw, hd), ...extra }; }
      const [cx, cz] = fuelBowserCoupling();
      const ok = await fuelHitchUp(tr);
      const w = walks[0], b = fuelDepotBowser, U = 1.6, ux = Math.cos(${rot}), uz = -Math.sin(${rot});
      const bx = cx - ux * FUEL_BOWSER.hitchM * U, bz = cz - uz * FUEL_BOWSER.hitchM * U, dx = w.x - bx, dz = w.z - bz;
      const along = Math.max(0, Math.abs(dx * ux + dz * uz) - FUEL_BOWSER.lenM * U / 2), across = Math.max(0, Math.abs(dx * -uz + dz * ux) - FUEL_BOWSER.wM * U / 2);
      return { ok, towed: fuelBowserTow, truckGap: obstacleProbe(worldObstacles[0], w.x, w.z).d, bowserGap: Math.hypot(along, across), reach: Math.hypot(w.x - cx, w.z - cz) };
    `);
    assert.equal(r.ok, true); assert.equal(r.towed, 't');
    assert.ok(r.truckGap >= 0.55, 'inside the truck box: ' + r.truckGap.toFixed(2));
    assert.ok(r.bowserGap >= 0.55, 'inside the bowser: ' + r.bowserGap.toFixed(2));
    assert.ok(r.reach <= 2.4, 'out of reach of the coupling: ' + r.reach.toFixed(2));
  });
});

// Towing out to the machine: the bowser trails the truck's hitch (fuelBowserFollow every frame), so where the truck
// stops decides where the bowser ends. Here the truck drives each leg in a straight line in 0.3 u steps, heading
// the way it moves, with the real follow after each step. The bowser must end within its hose (6 m) of where he
// stands to fuel the machine (live 2026-12-21: 13.2 u off, "The fuel trailer's hose doesn't reach"). Fails on the
// old single stop 9 u from the spot, which left the bowser trailing back the way the truck came.
describe('towing the fuel bowser out', () => {
  for (const [ex, ez, er] of [[40, -150, 0], [54.2, -161, 1.2], [54.2, -161, -Math.PI / 2], [20, -110, -2.0]]) it(`the bowser ends within hose reach of the machine at (${ex}, ${ez})`, async () => {
    const r = await run(ctx(), `
      const pos = (x, z) => ({ x, y: 0, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
      const exv = { id: 'e', name: 'Excavator', x: ${ex}, z: ${ez}, rotY: ${er}, fuel: 30 }, tr = { id: 't', name: 'Dump truck', x: -3.5, z: -149.5, rotY: Math.PI, fuel: 90 };
      state.vehicles.push(exv, tr);
      fuelDepotBowser = { position: pos(FUEL_DEPOT.bowserPark.x, FUEL_DEPOT.bowserPark.z), rotation: { y: 0 }, userData: {} };
      vehicleMeshes.t = { position: pos(tr.x, tr.z), rotation: { y: tr.rotY }, userData: {} };
      fuelDepotState().bowserL = 1000;
      let hose = null; const outside = [];
      driveVehicle = async (v, p, label, o) => {
        const m = vehicleMeshes[v.id];
        if (!(p.x > WORLD_MIN_X + 3 && p.x < WORLD_MAX_X - 3 && p.z > WORLD_MIN_Z + 3 && p.z < WORLD_MAX_Z - 3)) outside.push([p.x, p.z]);
        const straight = q => { for (;;) {
          const dx = q.x - v.x, dz = q.z - v.z, d = Math.hypot(dx, dz);
          if (d < 0.05) break;
          const k = Math.min(0.3, d) / d; v.x += dx * k; v.z += dz * k; m.position.x = v.x; m.position.z = v.z;
          v.rotY = m.rotation.y = Math.atan2(-dz, dx);
          if (fuelBowserTow) fuelBowserFollow();
        } };
        // (the hitch's posed back-up: put there; a forward route through a pose (towArtic, via): straight to the
        // pose's point, then on)
        if (o && Number.isFinite(o.rotY) && !o.towArtic) { v.x = m.position.x = p.x; v.z = m.position.z = p.z; v.rotY = m.rotation.y = o.rotY; }
        else { if (o && o.via) straight(o.via); straight(p); }
        state.botPos = boardingSpot(v); return true; };
      fuelWalkTo = async p => { state.botPos = { x: p.x, z: p.z }; return true; };
      // (where it stands while the machine is filled)
      fuelPumpWait = async () => { if (fuelBowserTow) { const b = fuelDepotBowser.position, s = boardingSpot(exv); hose = Math.hypot(b.x - s.x, b.z - s.z); } };
      const ok = await fuelDepotRefuel(exv);
      return { ok, hose, outside, pct: Math.round(fuelLeft(exv)), exAt: [exv.x, exv.z] };
    `);
    assert.deepEqual(r.outside, [], 'driven past the world edge (z -172; the live excavator at (54.2,-161) facing south)');
    assert.ok(r.hose !== null && r.hose <= 6 * 1.6, 'bowser to the fuelling spot ' + r.hose);
    assert.equal(r.ok, true); assert.equal(r.pct, 100);
    assert.deepEqual(r.exAt, [ex, ez]);
  });
});

// The depot's litres are saved and come back on a reload (BUG-40): loadPersistentBrainState (js/agent.js) restores only
// fields the initial state has, and state.fuelDepot is made on first use, so without "fuelDepot: null" there a
// half-empty depot was full again after every reload. Fails on the old initial state.
// BUG-473: the truck stopped in the gap beside the excavator, he got out into it and there was no way on foot to the nozzle on the trailer's back
describe('he can walk to the nozzle from where he parks', () => {
  // (the walk's own functions, js/scene.js)
  const SRC = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'js/scene.js'), 'utf8');
  const fn = name => { const a = SRC.search(new RegExp('^function\\*? ' + name + '\\(', 'm')); assert.ok(a >= 0, name); return SRC.slice(a, SRC.indexOf('\n    }\n', a) + 7); };
  const world = () => { const c = ctx(); runInCtx(c, `var KELO_RADIUS = 0.55, PATH_CELL = 0.75, PATH_MARGIN = 0.18, PATH_FINE = 0.375, PATH_LEG_MAX_CELLS = 160000, pathArea = { seen: null, list: null }, obstacleProbeOut = { d: 0, nx: 1, nz: 0 }, worldObstacles = [];
      footWetLimit = () => Infinity; segmentInLake = () => false;
      ${['obstacleProbe', 'obstacleHoldsTarget', 'pointBlocked', 'segmentTouches', 'segmentClear', 'pathNearestReached', 'pathLegSearch', 'pathLegSteps'].map(fn).join('\n')}`); return c; };
  const at = walls => run(world(), `
      const pos = (x, z) => ({ x, y: 0, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
      const ex = { id: 'e', name: 'Excavator', x: 40, z: -130, rotY: 0, fuel: 30 }, tr = { id: 't', name: 'Dump truck', x: 0, z: -110, rotY: 0, fuel: 90 };
      state.vehicles.push(ex, tr);
      fuelDepotBowser = { position: pos(-7, -110), rotation: { y: 0 }, userData: {} };
      vehicleMeshes.t = { position: pos(0, -110), rotation: { y: 0 }, userData: {} }; vehicleMeshes.e = { position: pos(40, -130), rotation: { y: 0 }, userData: {} };
      // (what fuelhose.js and the drawn bodies give in the game, as plain boxes)
      const box = (x, z, r, hw, hd, cx) => ({ x: x + Math.cos(r) * cx, z: z - Math.sin(r) * cx, hw, hd, rot: r });
      fuelDrawnBoxes = (id, m, x, z, r) => [id === 'bowser' ? box(x, z, r, 2.5, 1.4, 0.6) : box(x, z, r, 3.6, 1.6, 0)];
      fuelRigs = { bowser: { hook: { x: -2, z: 0 }, reel: { x: -1.9, z: 0 }, out: { x: -1, z: 0 } } };
      fuelPumpSpot = (h, o) => ({ x: h.x + o.x * 0.85, z: h.z + o.z * 0.85 });
      fuelFillers = () => [{ at: { x: 40, z: -132 }, stand: { x: 40, z: -133.6 }, n: { x: 0, z: -1 }, face: 0 }];
      fuelHoseWay = (a, b) => [a, b]; fuelRoundBox = () => null; fuelBefore = p => p;
      worldObstacles = [{ x: 40, z: -130, hw: 5, hd: 2, rot: 0, parkedMachine: 'e' }, ...${JSON.stringify(walls)}];
      const was = worldObstacles, stop = z => ({ x: 44, z, rotY: 0, bowser: { x: 37, z, rotY: 0 } });
      const near = Boolean(fuelFootWay(ex, tr, stop(-136.2), fuelRound(ex, tr))), wide = Boolean(fuelFootWay(ex, tr, stop(-140), fuelRound(ex, tr))), kept = worldObstacles === was;
      const L = (await fuelTowLines(ex, tr))[0], field = L && onRunwayReserve(L.goal.x, L.goal.z, 1);
      return { near, wide, kept, foot: Boolean(L), again: L && Boolean(fuelFootWay(ex, tr, { ...L.goal, rotY: L.rotY, bowser: { ...L.bowser, rotY: L.rotY } }, fuelRound(ex, tr))), field };
    `);
  it('open ground: a stop with a way is found, off the runway field, and the list of obstacles is left as it was', async () => {
    const r = await at([]);
    assert.deepEqual({ ...r, near: 0 }, { near: 0, wide: true, kept: true, foot: true, again: true, field: false });
  });
  it('a wall across the end of the trailer shuts the way there: that stop is known for one without a way', async () => {
    // (walls at both ends of the lane he gets out into, from the machine to beyond the truck)
    const r = await at([{ x: 34, z: -138, hw: 0.3, hd: 14, rot: 0 }, { x: 40, z: -152, hw: 14, hd: 0.3, rot: 0 }, { x: 36, z: -143, hw: 0.3, hd: 9, rot: 0 }]);
    assert.equal(r.wide, false); assert.equal(r.kept, true);
  });
});

describe('fuel depot levels across a reload', () => {
  it('a saved half-empty depot loads with the same litres', () => {
    const c = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/fueldepot.js'], { agendaRegisterKind: () => {}, keloClock: () => { const t = performance.now(); return () => performance.now() - t; } });
    const r = runInCtx(c, `
      const fresh = Object.prototype.hasOwnProperty.call(state, 'fuelDepot') ? state.fuelDepot : 'absent';   // (as the page starts)
      fuelDepotDraw('diesel', 14000); fuelDepotState().bowserL = 300;
      savePersistentBrainStateNow();
      const saved = keloStore.getItem(BRAIN_KEY);
      if (fresh === 'absent') delete state.fuelDepot; else state.fuelDepot = fresh;   // (a fresh page, as it starts)
      keloStore.setItem(BRAIN_KEY, saved); loadPersistentBrainState();
      JSON.stringify({ diesel: fuelDepotLevel('diesel'), gasoline: fuelDepotLevel('gasoline'), bowserL: fuelDepotState().bowserL });
    `);
    assert.deepEqual(JSON.parse(r), { diesel: 16000, gasoline: 30000, bowserL: 300 });
  });
});

// BUG-302: he stood with his back to the truck, the can upright in his hands
it('the can tips over the filler in both his hands: its spout there, his hands on its sides, his head clear of it', () => {
  const { loadReal } = require('./north-real'), { run } = loadReal();
  const r = JSON.parse(run(`(() => { const g = new THREE.Group(), m = (w, h, d, x, y, n) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial()); b.material.name = n; b.position.set(x, y, 0); g.add(b); }; m(0.35, 0.47, 0.17, 0, 0.235, 'paint'); m(0.07, 0.07, 0.05, 0.15, 0.44, 'cap'); g.scale.setScalar(1.6);
    const S = fuelCanShape(g); return JSON.stringify({ spout: S.spout.toArray(), along: S.along.toArray(), hands: S.hands.map(h => h.toArray()) }); })()`));
  assert.ok(Math.abs(r.spout[0] - 0.15) < 0.01 && Math.abs(r.spout[1] - 0.44) < 0.01, 'the spout is its cap: ' + r.spout);
  assert.deepEqual(r.along, [1, 0, 0]);
  assert.ok(r.hands[0][2] * r.hands[1][2] < 0 && Math.abs(r.hands[0][2]) > 0.085 && Math.abs(r.hands[0][2]) < 0.12, 'a hand on each side: ' + JSON.stringify(r.hands));
});
