'use strict';

// js/maintenance.js on top of the real garage.js wear and services (the parts of garage.js that need no 3D
// models are taken from the file itself, so the test follows the game's own code)
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript, ROOT } = require('./harness');

const GARAGE_SRC = fs.readFileSync(path.join(ROOT, 'js/garage.js'), 'utf8');
function garageSlice(from, to) {
  const a = GARAGE_SRC.indexOf(from), b = GARAGE_SRC.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `garage.js has "${from}" before "${to}"`);
  return GARAGE_SRC.slice(a, b);
}

function setup() {
  const ctx = createGameContext([
    'js/sitedata.js',
    'js/agent.js',
    'js/worldclock.js',
    'js/vehicles.js',
    'js/knowhow.js'
  ]);
  runInCtx(ctx, garageSlice('const GARAGE_PARTS', 'function gh('));
  runInCtx(ctx, garageSlice('// The garage itself', 'function garageConditionHtml'));
  runInCtx(ctx, garageSlice('function garageServiceFor', '// --- The garage job'));
  runInCtx(ctx, `
    VEHICLE_TYPES.unshift({ kind: 'dozer', re: /dozer/i, mode: 'land', speed: 1.2, scale: 1, seatY: 1 });
    VEHICLE_TYPES.unshift({ kind: 'grader', re: /grader/i, mode: 'land', speed: 1.3, scale: 1, seatY: 1 });
    state.vehicles = [];
    state.requestsToUser = [];
    state.serviceParts = {};
    state.speechBubble = '';
    state.riding = null;
    state.knowHow = {};
    function plainItem(n) { return String(n || '').replace(/^(an?|the|some|my)\\s+/i, ''); }
    function renderAllUI() {}
    function renderVehicles3D() {}
    function showToast() {}
    function savePersistentBrainState() {}
    // the garage hall: its bays' line-up spots in front of the doors (js/workshopnorth.js)
    function garageHallWanted(v) { return ['dozer', 'excavator'].includes(v.kind); }
    function garageHallBays() { return [{ key: 'g1', front: { x: 80, z: -100 } }, { key: 'g2', front: { x: 90, z: -100 } }, { key: 'g3', front: { x: 100, z: -100 } }]; }
    var drives = [];
    driveVehicle = async function (v, target) { drives.push({ id: v.id, x: target.x, z: target.z }); v.x = target.x; v.z = target.z; return true; };
    var jobsRun = [];
    async function runMachineJob(key, job) { jobsRun.push({ key, service: job.service, id: job.vehicle && job.vehicle.id }); if (key === 'garage') maintPartsUsed(job.vehicle, job.service); return true; }   // (booked, as the garage plan's finish does)
  `);
  loadScript(ctx, 'js/towtruck.js');
  loadScript(ctx, 'js/maintenance.js');
  return ctx;
}
const add = (ctx, v) => runInCtx(ctx, `(() => { const v = ${JSON.stringify(v)}; state.vehicles.push(v); return v; })()`);

describe('maintenance: which machines can break down', () => {
  it('a kayak, a helicopter, the e-scooter and a bicycle never break down; a dozer does', () => {
    const ctx = setup();
    for (const [id, name, kind] of [['k', 'A kayak', 'boat'], ['h', 'A helicopter', 'air'], ['s', 'A stand-up electric scooter', 'scooter'], ['b', 'A bicycle', 'bike'], ['d', 'A bulldozer', 'dozer']]) {
      add(ctx, { id, name, kind, x: 0, z: 0, service: { oil: 100, tires: 100, engine: 100, brakes: 0, body: 0 } });
    }
    const out = runInCtx(ctx, `state.vehicles.map(v => { wearVehicle(v, 5); return [v.id, !!v.broken, maintStatus(v).faults.length]; })`);
    assert.deepEqual(JSON.parse(JSON.stringify(out)), [['k', false, 0], ['h', false, 0], ['s', false, 0], ['b', false, 0], ['d', true, 2]]);   // oil and engine (a dozer has tracks, not tyres)
  });

  it('a breakdown an earlier build saved on a kayak is cleared, and the kayak drives again', async () => {
    const ctx = setup();
    add(ctx, { id: 'k', name: 'A kayak', kind: 'boat', x: 0, z: 0, broken: { why: 'low oil pressure', part: 'oil' } });
    const ok = await runInCtx(ctx, `driveVehicle(state.vehicles[0], { x: 5, z: 0 })`);
    assert.equal(ok, true);
    assert.equal(runInCtx(ctx, `state.vehicles[0].broken`), null);
  });

  it('a bicycle wears tires, brakes and frame, never an engine or oil: no engine rebuild on a mountain bike, also in an old save; a motorbike has both', () => {
    const ctx = setup();
    add(ctx, { id: 'b', name: 'A mountain bike', kind: 'bike', x: 0, z: 0, service: { oil: 100, engine: 90, tires: 10, brakes: 5, body: 0 } });
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
    assert.deepEqual(JSON.parse(JSON.stringify(runInCtx(ctx, `(() => { const v = state.vehicles[0]; wearVehicle(v, 50); return [Object.keys(v.service).sort(), vehicleCondition(v) > 80]; })()`))), [['body', 'brakes', 'tires'], true]);
    assert.deepEqual(JSON.parse(JSON.stringify(runInCtx(ctx, `['oil', 'engine', 'battery', 'tires', 'brakes'].map(s => maintServiceLines(state.vehicles[0], s).length)`))), [0, 0, 0, 1, 1]);
    add(ctx, { id: 'm', name: 'A motorbike', kind: 'bike', x: 0, z: 0 });
    assert.ok(runInCtx(ctx, `'engine' in vehicleService(state.vehicles[1])`));
  });

  it('new tires are new from the last step on: on the ride home he does not say they are getting bald', () => {
    const ctx = setup();
    add(ctx, { id: 'p', name: 'A pickup truck', kind: 'truck', x: 0, z: 0, service: { tires: 95, oil: 5, engine: 5, brakes: 5, body: 5 } });
    const r = JSON.parse(runInCtx(ctx, `(() => { const v = state.vehicles[0], R = Math.random; Math.random = () => 0.1; wearVehicle(v, 5); const before = state.speechBubble; state.speechBubble = ''; garagePartsNew(v, 'tires'); maintAfterService(v, 'tires'); state.speechBubble = ''; wearVehicle(v, 5); Math.random = R; return JSON.stringify([before, state.speechBubble, v.service.tires < 1]); })()`));
    assert.match(r[0], /getting bald/); assert.deepEqual(r.slice(1), ['', true]);
    assert.match(fs.readFileSync(path.join(ROOT, 'js/garagehall.js'), 'utf8'), /v\.hallDone = service; garagePartsNew\(v, service\);/);
  });

  it('a tracked machine has no tyres to go flat', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 0, z: 0, service: { tires: 100, oil: 0, engine: 0, brakes: 0, body: 0 } });
    const parts = runInCtx(ctx, `maintStatus(state.vehicles[0]).faults.map(f => f.part)`);
    assert.ok(!parts.includes('tires'));
  });
});

describe('maintenance: battery and hydraulics have a repair, with parts from the Post Office', () => {
  it('a new dump truck has its oil changed after about 25 engine hours, not within one road (BUG-587), and short drives count', () => {
    const ctx = setup();
    const r = JSON.parse(runInCtx(ctx, `(() => { const v = { id: 'dt', name: 'A dump truck', kind: 'truck', x: 0, z: 0, load: 1 }; state.vehicles.push(v);
      const go = u => { for (let d = 0; d < u; d += 5) wearVehicle(v, 5); return [Math.round(vehicleService(v).oil), Math.round(maintService(v).oilFilter), maintStatus(v).level, Math.round(maintService(v).hours)]; };
      return JSON.stringify([go(1500), go(3500)]); })()`));
    assert.ok(r[0][0] > 25 && r[0][0] < 45, 'oil after one road ' + r[0]); assert.equal(r[0][2], 'ok'); assert.ok(r[0][1] > 0);
    assert.notEqual(r[1][2], 'ok'); assert.ok(r[1][3] >= 24 && r[1][3] <= 32, 'hours ' + r[1]);
  });

  it('a lamp on the hydraulics sends the parts list it promises', () => {
    const ctx = setup();
    add(ctx, { id: 'x', name: 'An excavator', kind: 'excavator', x: 0, z: 0, maint: { hydraulics: 86 } });
    runInCtx(ctx, `wearVehicle(state.vehicles[0], 1)`);
    const r = runInCtx(ctx, `({ say: state.speechBubble, reqs: state.requestsToUser.map(q => ({ kind: q.svcKind, lines: q.lines.map(l => l.name) })) })`);
    assert.match(r.say, /warning lamp/i);
    assert.match(r.say, /sent you the parts list/);
    assert.equal(r.reqs.length, 1);
    assert.equal(r.reqs[0].kind, 'hydraulics');
    assert.deepEqual([...r.reqs[0].lines], ['A 20 L pail of ISO 46 hydraulic oil', 'A KX308 hydraulic return filter']);
  });

  it('a flat battery: parts asked for, the job waits for them, then the battery job clears the breakdown', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 100, z: -95, maint: { battery: 101 } });
    runInCtx(ctx, `wearVehicle(state.vehicles[0], 1)`);
    assert.equal(runInCtx(ctx, `state.vehicles[0].broken.part`), 'battery');
    assert.equal(runInCtx(ctx, `state.requestsToUser[0].svcKind`), 'battery');
    // waiting for the parts: not picked again and again
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
    // the parts reach the shop
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1`);
    const due = runInCtx(ctx, `garageServiceDue()`);
    assert.equal(due.job.service, 'battery');
    assert.equal(due.job.vehicle.id, 'd');
    // the garage's own services know the job (and "hydraulic oil" is the hydraulic job, not an oil change)
    assert.equal(runInCtx(ctx, `garageServiceFor({ service: 'battery' })`), 'battery');
    assert.equal(runInCtx(ctx, `garageServiceFor({ make: 'top up the hydraulic oil' })`), 'hydraulics');
    assert.equal(runInCtx(ctx, `'battery' in GARAGE_PARTS || 'hydraulics' in GARAGE_PARTS`), false);
    runInCtx(ctx, `maintAfterService(state.vehicles[0], 'battery')`);
    assert.equal(runInCtx(ctx, `state.vehicles[0].broken`), null);
    assert.equal(runInCtx(ctx, `state.vehicles[0].maint.battery`), 0);
  });

  it('with two broken parts, a repair leaves it waiting for the other one', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 0, z: 0, maint: { battery: 101, hydraulics: 101 } });
    runInCtx(ctx, `wearVehicle(state.vehicles[0], 1)`);
    const first = runInCtx(ctx, `state.vehicles[0].broken.part`);
    runInCtx(ctx, `maintAfterService(state.vehicles[0], ${JSON.stringify(first)})`);
    const b = runInCtx(ctx, `state.vehicles[0].broken`);
    assert.ok(b);
    assert.notEqual(b.part, first);
    assert.equal(runInCtx(ctx, `maintBrokenService(state.vehicles[0])`), b.part);
  });
});

describe('maintenance: a broken-down machine at the shop', () => {
  it('towed in: moves the last metres into the bay, nothing further', async () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 100, z: -92, broken: { why: 'a hydraulic leak', part: 'hydraulics', towed: true, towedTo: { x: 100, z: -94 } } });
    assert.equal(await runInCtx(ctx, `driveVehicle(state.vehicles[0], { x: 100, z: -100 })`), true);
    assert.equal(await runInCtx(ctx, `driveVehicle(state.vehicles[0], { x: 0, z: 0 })`), false);
    assert.match(runInCtx(ctx, `state.speechBubble`), /has to be repaired first/);
  });

  it('broken down far from the shop and not towed: it will not drive anywhere', async () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 0, z: 0, broken: { why: 'a hydraulic leak', part: 'hydraulics' } });
    assert.equal(await runInCtx(ctx, `driveVehicle(state.vehicles[0], { x: 3, z: 0 })`), false);
    assert.match(runInCtx(ctx, `state.speechBubble`), /or towed to the shop/);
  });

  it('a machine that broke down on the shop apron counts as at the shop', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 100, z: -80, broken: { why: 'a flat battery', part: 'battery' } });
    assert.equal(runInCtx(ctx, `maintAtShop(state.vehicles[0], 'battery')`), true);
    assert.equal(runInCtx(ctx, `state.vehicles[0].broken.towed`), true);
  });

  it('breaks down far from the shop with nothing to tow it: he asks for a machine that can', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A motor grader', kind: 'grader', x: 0, z: 0, maint: { battery: 101 } });
    runInCtx(ctx, `wearVehicle(state.vehicles[0], 1)`);
    const r = runInCtx(ctx, `({ gear: state.requestsToUser.filter(q => q.requestedGear).map(q => q.requestedGear), say: state.speechBubble, type: vehicleTypeFor(WRECKER_ASK).kind, know: knowHowRule(WRECKER_ASK) })`);
    // the tow truck, not a dozer or a dump truck: a vehicle he can drive, learn, and that runs on diesel
    assert.deepEqual([...r.gear], [runInCtx(ctx, 'WRECKER_ASK')]);
    assert.equal(r.type, 'wrecker');
    assert.equal(r.know.key, 'wrecker');
    assert.equal(r.know.fuel, 'diesel');
    assert.match(r.say, /asked you for a machine to tow it in/);
  });

  it('nothing to tow it with: no garage job is picked for it (it waits for a tow machine)', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A motor grader', kind: 'grader', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1`);
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
  });
});

describe('maintenance: towing in, when the tow machine is not ready or the tow fails', () => {
  it('only a tow machine he has not learned yet: the garage job is picked, he sees to it, then waits a while', async () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A motor grader', kind: 'grader', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 5, z: 5 });
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1; var learnQueued = []; doWhenFree = (fn, o) => learnQueued.push(o && o.key);`);
    assert.equal(runInCtx(ctx, `!!maintTowerFor(state.vehicles[0])`), false, 'the truck is not ready to tow');
    const due = runInCtx(ctx, `garageServiceDue()`);
    assert.ok(due && due.job.vehicle.id === 'd', 'the broken grader is picked');
    assert.match(due.why, /has to be ready to tow it in/);
    const r = await runInCtx(ctx, `runMachineJob('garage', garageServiceDue().job)`);
    assert.equal(r, 'no-tow');
    assert.ok(runInCtx(ctx, `learnQueued.some(k => /^learn:/.test(k))`), 'learning the truck is queued');
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null, 'not picked again straight away');
    runInCtx(ctx, `state.vehicles[0].broken.towRetryAt = Date.now() - 1`);
    assert.ok(runInCtx(ctx, `garageServiceDue()`), 'picked again once the wait is over');
  });

  it('only a tow machine with an empty tank: the garage job is picked and he asks for its fuel', async () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A motor grader', kind: 'grader', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 5, z: 5 });
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1; state.knowHow.truck = true; fuelLeft = () => 0; var fuelAsked = []; requestFuel = (f, why) => fuelAsked.push(f);`);
    assert.equal(runInCtx(ctx, `knowHowRule('A diesel dump truck').key`), 'truck');
    assert.equal(runInCtx(ctx, `!!maintTowerFor(state.vehicles[0])`), false, 'the truck is not ready to tow');
    assert.ok(runInCtx(ctx, `garageServiceDue()`));
    assert.equal(await runInCtx(ctx, `runMachineJob('garage', garageServiceDue().job)`), 'no-tow');
    assert.ok(runInCtx(ctx, `fuelAsked.length`) >= 1, 'its fuel is asked for');
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
  });

  it('a tow that failed is not picked again until the wait is over', () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 5, z: 5 });
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1; state.knowHow.truck = true; readyToOperate = () => true;`);
    assert.ok(runInCtx(ctx, `garageServiceDue()`));
    runInCtx(ctx, `maintTowLater(state.vehicles[0])`);
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
    runInCtx(ctx, `state.vehicles[0].broken.towRetryAt = Date.now() - 1`);
    assert.ok(runInCtx(ctx, `garageServiceDue()`));
  });
});

describe('garage: which job the words name', () => {
  it('a motorbike battery is the battery job, not an engine pull; won’t start with either apostrophe', () => {
    const ctx = setup();
    const f = t => runInCtx(ctx, `garageServiceFor({ make: ${JSON.stringify(t)} })`);
    assert.equal(f('change the motorbike battery'), 'battery');
    assert.equal(f('the truck won’t start'), 'battery');
    assert.equal(f("the truck won't start"), 'battery');
    assert.equal(f('weld the motorbike frame'), 'body');
    assert.equal(f('pull the engine on the truck'), 'engine');
    assert.equal(f('change the hydraulic oil'), 'hydraulics');
  });
});

describe('maintenance: the tow truck', () => {
  it('maintTowerFor prefers the tow truck over the dozer and the dump truck; without it they still tow, the one on tracks last (BUG-745)', () => {
    const ctx = setup();
    add(ctx, { id: 'c', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 5, z: 0 });
    add(ctx, { id: 'w', name: runInCtx(ctx, 'WRECKER_ASK'), kind: 'wrecker', x: 9, z: 0 });
    runInCtx(ctx, `readyToOperate = () => true`);
    assert.equal(runInCtx(ctx, `maintTowerFor(state.vehicles[0]).id`), 'w');
    runInCtx(ctx, `state.vehicles.pop()`);
    assert.equal(runInCtx(ctx, `maintTowerFor(state.vehicles[0]).id`), 'd');
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 9, z: 0 });
    assert.equal(runInCtx(ctx, `maintTowerFor(state.vehicles[0]).id`), 't');
    assert.match(runInCtx(ctx, `maintTowIn.toString()`), /Object\.assign\(\{ ownPower: true \}, maintTowRig\(/, 'with a load on the chain it never goes up on the low-loader');
    assert.match(runInCtx(ctx, `maintTowIn.toString()`), /chain\.userData\.solidPass = true/, 'their own chain is nothing in their way');
  });

  it("while he works at the wheel-lift the arm that stands out of the parked tow truck does not shut the levers to him", () => {
    const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/machinepark.js'), 'utf8'), i = src.indexOf('let parkObs = []'), j = src.indexOf('\nif (typeof', i), cut = src.slice(i, j > 0 ? j : undefined);
    const vm = require('node:vm'), mesh = {}, ctx = vm.createContext({ Math, Number, Object, state: { vehicles: [{ id: 'w', kind: 'wrecker', x: 0, z: 0, rotY: 0 }], riding: null }, worldObstacles: [], obstacleVersion: 0, vehicleMeshes: { w: mesh }, PARK_HEAVY: new Set(['wrecker']),
      parkLastRiding: null, parkBodies: {}, parkPoseKeys: {}, parkMoving: () => false, parkPoseKey: () => 'p', parkBody: () => ({ cx: 0, len: 10, half: 2 }), parkStandsOut: () => [{ x: -7, z: 0, a: 0, hl: 1, hw: 1.9 }], obstacleBox: (x, z, hl, hw, o) => ({ x, z, hl, hw, ...o }), addObstacle: l => ctx.worldObstacles.push(...[].concat(l)), maintLiftHold: null, invalidateParkBody: () => {} });
    vm.runInContext(cut.slice(0, cut.indexOf('\n    }') + 7), ctx); const n = () => { vm.runInContext('parkObstaclesFrame()', ctx); return ctx.worldObstacles.filter(o => o.parkedMachine === 'w').length; };
    assert.equal(n(), 2, 'its body and its arm'); ctx.maintLiftHold = { id: 'w', work: null }; assert.equal(n(), 1, 'its body alone while he hooks something on'); ctx.maintLiftHold = null; assert.equal(n(), 2, 'and both again');
  });

  it('the tow truck has its own parts and is serviced like the other machines', () => {
    const ctx = setup();
    const v = add(ctx, { id: 'w', name: runInCtx(ctx, 'WRECKER_ASK'), kind: 'wrecker', x: 0, z: 0 });
    assert.equal(runInCtx(ctx, `maintCovered(state.vehicles[0])`), true);
    assert.match(runInCtx(ctx, `maintParts(state.vehicles[0]).oilFilter`), /tow truck/);
    assert.equal(runInCtx(ctx, `MAINT_HYD.has('wrecker')`), true);
    assert.ok(v);
  });

  it('a wheeled machine goes on the wheel-lift (not the chain), parked the lift\'s reach ahead of it', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      readyToOperate = () => true;
      var meshes = vehicleMeshes;
      const mk = (len, lift) => ({ position: { x: 0, y: 0, z: 0 }, rotation: { y: 0, z: 0 }, userData: lift ? { lift: { rotation: { z: -WRECKER_LIFT.stowed } } } : {} });
      function parkBody(v) { return { len: v.kind === 'wrecker' ? 10 : 7, cx: 0 }; }
      function boardingSpot(v) { return { x: v.x, z: v.z + 2 }; }
      async function waitForArrival() { state.botPos = { ...state.targetPos }; return true; }
      function setCarriedObject() {}
      function getIslandGroundHeight() { return 0; }
      var lifted = [];
      maintLiftArm = (tow, to) => { lifted.push(to); vehicleMeshes[tow.id].userData.lift.rotation.z = -WRECKER_LIFT[to]; return Promise.resolve(); };
      maintTowSpot = () => ({ x: 100, z: -100, name: 'the Workshop' });
      // (the frame hook that keeps the lifted one behind the truck does not run here: move it along with the tow)
      const towDrive = driveVehicle;
      driveVehicle = async (v, t, l) => { const r = await towDrive(v, t, l); if (maintTow && maintTow.tow === v) { maintTow.v.x = t.x - 9; maintTow.v.z = t.z; } return r; };
      state.vehicles.push({ id: 'c', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0, rotY: 0, broken: { why: 'a flat battery', part: 'battery' } });
      state.vehicles.push({ id: 'w', name: WRECKER_ASK, kind: 'wrecker', x: 30, z: 0, rotY: 0 });
      meshes.c = mk(7, false); meshes.w = mk(10, true);
    `);
    const r = await runInCtx(ctx, `maintTowIn(state.vehicles[0], 'battery')`);
    assert.equal(r, 'towed');
    assert.deepEqual([...runInCtx(ctx, 'lifted')], ['down', 'up', 'down', 'stowed']);
    // the tow truck parked in front of it, the wheel-lift's reach (not the chain) from its front
    assert.equal(runInCtx(ctx, `drives[0].x`), 3.5 + runInCtx(ctx, 'MAINT_LIFT_GAP') + 5);
    assert.equal(runInCtx(ctx, `state.vehicles[0].broken.towed`), true);
    assert.equal(runInCtx(ctx, `meshes.c.rotation.z`), 0, 'set back down level');
    // the same tow when he cannot get to the controls, or to the wheels: nothing is lifted, the arm folds away, tried later
    for (const [reached, arm] of [[0, ['stowed']], [1, ['down', 'stowed']]]) {
      runInCtx(ctx, `lifted = []; var walks = 0; const c = state.vehicles[0], w = state.vehicles[1];
        Object.assign(c, { x: 0, z: 0, rotY: 0, broken: { why: 'a flat battery', part: 'battery' } }); Object.assign(w, { x: 30, z: 0, rotY: 0 });
        waitForArrival = async () => { if (walks++ < ${reached}) { state.botPos = { ...state.targetPos }; return true; } return false; };`.replace(/const c = /, 'var c = ').replace(/, w = /, '; var w = '));
      assert.equal(await runInCtx(ctx, `maintTowIn(state.vehicles[0], 'battery')`), 'tow-failed');
      assert.deepEqual([...runInCtx(ctx, 'lifted')], arm);
      assert.equal(runInCtx(ctx, `Boolean(state.vehicles[0].broken.towed)`), false);
      assert.ok(runInCtx(ctx, `state.vehicles[0].broken.towRetryAt`) > Date.now());
    }
  });

  it('not enough fuel for the tow there and back: he does not set out, and asks for fuel', async () => {
    const ctx = setup();
    runInCtx(ctx, `
      readyToOperate = () => true;
      var fuelAsked = []; requestFuel = (f, why) => fuelAsked.push(f);
      maintTowSpot = () => ({ x: 100, z: -100, name: 'the Workshop' });
      state.vehicles.push({ id: 'c', name: 'A diesel dump truck', kind: 'truck', x: -300, z: 0, rotY: 0, broken: { why: 'a flat battery', part: 'battery' } });
      state.vehicles.push({ id: 'w', name: WRECKER_ASK, kind: 'wrecker', x: 30, z: 0, rotY: 0, fuel: 3 });
    `);
    // there (330) + to the shop (about 418) + home: about 1,050 units by road, at the wrecker's real-size rate
    // (js/vehicles.js VEHICLE_FUEL: 600 L, 50 L/100 km at 1.6 u/m), plus the tow's 5 % margin: 3 % is not enough
    assert.ok(Math.abs(runInCtx(ctx, `fuelPerUnit(state.vehicles[1])`) - 50 / 100000 / 1.6 / 600 * 100) < 1e-12);
    const r = await runInCtx(ctx, `maintTowIn(state.vehicles[0], 'battery')`);
    assert.equal(r, 'no-fuel');
    assert.equal(runInCtx(ctx, 'drives.length'), 0, 'he does not set out');
    assert.deepEqual([...runInCtx(ctx, 'fuelAsked')], ['diesel']);
    assert.ok(runInCtx(ctx, `state.vehicles[0].broken.towRetryAt`) > Date.now());
    // a full tank is plenty
    runInCtx(ctx, `state.vehicles[1].fuel = 100; delete state.vehicles[0].broken.towRetryAt`);
    assert.equal(await runInCtx(ctx, `maintTowFuel(state.vehicles[1], state.vehicles[0], { x: 100, z: -100 })`), null);
  });
});

describe('maintenance: a tracked machine is not towed', () => {
  it('a broken-down dozer away from the shop: no tow, no tow truck asked for, he says why and leaves it a day', async () => {
    const ctx = setup();
    add(ctx, { id: 'd', name: 'A bulldozer', kind: 'dozer', x: 0, z: 0, broken: { why: 'a flat battery', part: 'battery' } });
    add(ctx, { id: 'w', name: 'A heavy wrecker tow truck', kind: 'wrecker', x: 5, z: 5 });
    runInCtx(ctx, `maintLedgerOf(maintParts(state.vehicles[0]).battery).owned = 1; readyToOperate = () => true;`);
    assert.equal(runInCtx(ctx, `maintAskForTower(state.vehicles[0])`), false);
    const due = runInCtx(ctx, `garageServiceDue()`);
    assert.match(due.why, /runs on tracks/);
    assert.equal(await runInCtx(ctx, `runMachineJob('garage', garageServiceDue().job)`), 'no-tow');
    assert.equal(runInCtx(ctx, 'drives.length'), 0);
    assert.match(runInCtx(ctx, 'state.speechBubble'), /low-loader/);
    // (LOW-6) one WORLD day (12 real hours), game time, not 24 wall-clock hours
    const retry = runInCtx(ctx, `state.vehicles[0].broken.towRetryAt`) - Date.now();
    assert.ok(retry > 11.9 * 3600000 && retry <= 12 * 3600000, String(retry));
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null);
  });
});

describe('maintenance: a tracked machine goes on the low-loader', () => {
  it('with no low-loader: he asks for one at the Post Office (once), says why, no tow truck, and it waits a day', async () => {
    const ctx = setup();
    loadScript(ctx, 'js/lowloader.js');
    add(ctx, { id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 0, z: 0, broken: { why: 'a burst hydraulic hose', part: 'hydraulics' } });
    add(ctx, { id: 'w', name: 'A heavy wrecker tow truck', kind: 'wrecker', x: 5, z: 5 });
    runInCtx(ctx, `VEHICLE_TYPES.unshift({ kind: 'excavator', re: /excavator/i, mode: 'land', speed: 0.8, scale: 1, seatY: 1 }); readyToOperate = () => true; ['hydraulics', 'hydFilter'].forEach(k => { maintLedgerOf(maintParts(state.vehicles[0])[k]).owned = 1; });`);
    assert.match(runInCtx(ctx, `garageServiceDue().why`), /has to come in on a low-loader/);
    assert.equal(await runInCtx(ctx, `runMachineJob('garage', garageServiceDue().job)`), 'no-tow');
    const asks = runInCtx(ctx, `state.requestsToUser.filter(r => r.requestedGear).map(r => r.requestedGear)`);
    assert.deepEqual([...asks], [runInCtx(ctx, 'LOWLOADER_ASK')]);
    assert.match(runInCtx(ctx, 'state.speechBubble'), /low-loader/);
    assert.equal(runInCtx(ctx, 'drives.length'), 0, 'the wrecker does not go for it');
    assert.equal(runInCtx(ctx, `garageServiceDue()`), null, 'it waits');
    const wait = runInCtx(ctx, `state.vehicles[0].broken.towRetryAt`) - Date.now();
    assert.ok(wait > 11.9 * 3600000 && wait <= 12 * 3600000, 'one world day (LOW-6): ' + wait);
    // asked once only
    runInCtx(ctx, `delete state.vehicles[0].broken.towRetryAt`);
    await runInCtx(ctx, `runMachineJob('garage', garageServiceDue().job)`);
    assert.equal(runInCtx(ctx, `state.requestsToUser.filter(r => r.requestedGear === LOWLOADER_ASK).length`), 1);
    // the low-loader is a diesel machine he learns, not a trailer
    assert.equal(runInCtx(ctx, `vehicleTypeFor(LOWLOADER_ASK).kind`), 'lowloader');
    assert.equal(runInCtx(ctx, `knowHowRule(LOWLOADER_ASK).fuel`), 'diesel');
  });
});

describe('maintenance: how a towed machine follows', () => {
  const frameSetup = ctx => runInCtx(ctx, `
    parkBody = v => ({ len: v.kind === 'wrecker' ? 10 : 7, cx: 0 });
    vehicleGroundY = () => 0;
    var wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
    var mkMesh = (x, rotY) => ({ position: { x, y: 0, z: 0 }, rotation: { y: rotY, z: 0 }, userData: {} });
  `);
  it('on the wheel-lift it never swings more than 37° off the truck, front or back wheels lifted', () => {
    const ctx = setup();
    frameSetup(ctx);
    for (const rear of [false, true]) {
      const r = runInCtx(ctx, `(() => {
        const T = { v: { id: 'c', kind: 'truck', rotY: ${rear ? 'Math.PI' : '0'} }, rear: ${rear} }, vm = mkMesh(0, 0);
        maintLiftFrame(T, vm, 0, 0, 0);               // the truck facing +x, the load straight behind it
        const straight = wrap(T.v.rotY - ${rear ? 'Math.PI' : '0'});
        maintLiftFrame(T, vm, 0, 0, Math.PI / 2);     // the truck turned a right angle in one go
        return { straight, swing: T.swing, off: Math.abs(wrap(T.v.rotY - Math.PI / 2 - ${rear ? 'Math.PI' : '0'})) };
      })()`);
      assert.ok(Math.abs(r.straight) < 1e-9, 'lined up to start with');
      assert.ok(Math.abs(r.swing - 0.65) < 1e-9, 'held at the limit');
      assert.ok(Math.abs(r.off - 0.65) < 1e-6, `${rear ? 'back' : 'front'} lifted: 0.65 rad off the truck's line (${r.off})`);
    }
  });
  it('on the chain, backing up leaves it where it is (the chain goes slack); going on pulls it again', () => {
    const ctx = setup();
    frameSetup(ctx);
    const r = runInCtx(ctx, `(() => {
      // tow machine 10 long at x 10 facing +x (its back at 5); the towed one 7 long with its front 3 behind, at 2
      const tow = { id: 'w', kind: 'truck', x: 10, z: 0, rotY: 0 }, v = { id: 'c', kind: 'truck', x: -1.5, z: 0, rotY: 0 };
      vehicleMeshes.w = mkMesh(10, 0); vehicleMeshes.c = mkMesh(-1.5, 0);
      maintTow = { tow, v, trail: [], chain: null, following: true, hitchOff: -5 };
      const out = [];
      for (let x = 10; x <= 20; x += 0.5) { vehicleMeshes.w.position.x = x; maintTowFrame(); }
      out.push(+v.x.toFixed(2));
      for (let x = 20; x >= 17; x -= 0.5) { vehicleMeshes.w.position.x = x; maintTowFrame(); }
      out.push(+v.x.toFixed(2));
      for (let x = 17; x <= 26; x += 0.5) { vehicleMeshes.w.position.x = x; maintTowFrame(); }
      out.push(+v.x.toFixed(2), maintTow.trail.length);
      maintTow = null;
      return out;
    })()`);
    assert.equal(r[0], 8.5, 'pulled along: its front 3 behind the hitch (20 - 5 - 3 - 3.5)');
    assert.equal(r[1], 8.5, 'backing up 3 units did not push it');
    assert.equal(r[2], 14.5, 'pulled again once the chain was taut');
    assert.ok(r[3] < 40, 'the trail behind it is dropped');
  });
});

describe('maintenance: the air filter is part of the oil service', () => {
  it('a clogged air filter is the oil service; the oil service asks for and resets it, the engine job does not', () => {
    const ctx = setup();
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0, maint: { airFilter: 90 } });
    assert.equal(runInCtx(ctx, `MAINT_FAULT_SERVICE.airFilter`), 'oil');
    const oil = runInCtx(ctx, `maintServiceLines(state.vehicles[0], 'oil').map(l => l.name)`);
    assert.ok(oil.includes('A KT12 dump truck air filter element'));
    assert.ok(!runInCtx(ctx, `maintServiceLines(state.vehicles[0], 'engine').map(l => l.name)`).includes('A KT12 dump truck air filter element'));
    runInCtx(ctx, `maintAfterService(state.vehicles[0], 'oil')`);
    assert.equal(runInCtx(ctx, `maintService(state.vehicles[0]).airFilter`), 0);
  });

  it('an oil parts list saved before the move gets the air filter line once and is shown again', () => {
    const ctx = setup();
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0 });
    runInCtx(ctx, `state.requestsToUser.push({ id: 'old', category: 'joblist', service: true, svcVehicle: 't', svcKind: 'oil', fulfilled: true, declined: false,
      lines: maintServiceLines(state.vehicles[0], 'oil').filter(l => l.id !== 'svc-airFilter').map(l => ({ ...l, sent: 1, got: 0 })) })`);
    const req = runInCtx(ctx, `maintListRequest(state.vehicles[0], 'oil')`);
    assert.ok(req.lines.some(l => l.id === 'svc-airFilter' && l.sent === 0));
    assert.equal(req.fulfilled, false);
    const n = req.lines.length;
    runInCtx(ctx, `maintListRequest(state.vehicles[0], 'oil')`);
    assert.equal(runInCtx(ctx, `maintListRequest(state.vehicles[0], 'oil').lines.length`), n, 'only once');
  });

  it('an engine parts list saved before the move drops an air filter nothing sent yet, keeps one already sent', () => {
    const ctx = setup();
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0 });
    const old = (sentAir) => `state.requestsToUser = [{ id: 'old', category: 'joblist', service: true, svcVehicle: 't', svcKind: 'engine', fulfilled: false, declined: false,
      lines: ['oil', 'oilFilter', 'airFilter'].map(k => ({ id: 'svc-' + k, fk: 'svc', key: maintParts(state.vehicles[0])[k], name: maintParts(state.vehicles[0])[k], qty: 1, sent: k === 'airFilter' ? ${sentAir} : 0, got: 0 })) }]`;
    runInCtx(ctx, old(0));
    assert.deepEqual([...runInCtx(ctx, `maintListRequest(state.vehicles[0], 'engine').lines.map(l => l.id)`)], ['svc-oil', 'svc-oilFilter']);
    runInCtx(ctx, old(1));
    assert.ok(runInCtx(ctx, `maintListRequest(state.vehicles[0], 'engine').lines.some(l => l.id === 'svc-airFilter')`));
    // and the engine job no longer waits for it
    assert.equal(runInCtx(ctx, `maintPartsMissing(state.vehicles[0], 'engine').some(l => l.id === 'svc-airFilter')`), false);
  });

  it('the air filter already sent on the engine list is not asked for again on the oil list', () => {
    const ctx = setup();
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0 });
    runInCtx(ctx, `state.requestsToUser = [{ id: 'eng', category: 'joblist', service: true, svcVehicle: 't', svcKind: 'engine', fulfilled: true, declined: false,
      lines: ['oil', 'oilFilter', 'airFilter'].map(k => ({ id: 'svc-' + k, fk: 'svc', key: maintParts(state.vehicles[0])[k], name: maintParts(state.vehicles[0])[k], qty: 1, sent: 1, got: 0 })) }]`);
    // a new oil list: oil and oil filter, no air filter
    const req = runInCtx(ctx, `maintSendList(state.vehicles[0], 'oil')`);
    assert.deepEqual([...req.lines.map(l => l.id)], ['svc-oil', 'svc-oilFilter']);
    // an older oil list without it is not given it either
    runInCtx(ctx, `state.requestsToUser = state.requestsToUser.filter(r => r.svcKind !== 'oil'); state.requestsToUser.push({ id: 'oldoil', category: 'joblist', service: true, svcVehicle: 't', svcKind: 'oil', fulfilled: true, declined: false,
      lines: maintServiceLines(state.vehicles[0], 'oil').filter(l => l.id !== 'svc-airFilter').map(l => ({ ...l, sent: 1, got: 0 })) })`);
    const old = runInCtx(ctx, `maintListRequest(state.vehicles[0], 'oil')`);
    assert.ok(!old.lines.some(l => l.id === 'svc-airFilter'));
    assert.equal(old.fulfilled, true);
    // nor one he is carrying to the shop
    runInCtx(ctx, `state.requestsToUser = []; maintLedgerOf(maintParts(state.vehicles[0]).airFilter).carrying = 1`);
    assert.ok(!runInCtx(ctx, `maintSendList(state.vehicles[0], 'oil')`).lines.some(l => l.id === 'svc-airFilter'));
  });

  it('after the job the used parts are not asked for again', async () => {
    const ctx = setup();
    add(ctx, { id: 't', name: 'A diesel dump truck', kind: 'truck', x: 0, z: 0 });
    runInCtx(ctx, `const req = maintSendList(state.vehicles[0], 'oil'); req.lines.forEach(l => { l.sent = 1; }); req.fulfilled = true;
      maintServiceLines(state.vehicles[0], 'oil').forEach(l => { maintLedgerOf(l.key).owned = 1; })`);
    const r = await runInCtx(ctx, `runMachineJob('garage', { vehicle: state.vehicles[0], service: 'oil' })`);
    assert.equal(r, true);
    const req = runInCtx(ctx, `state.requestsToUser.find(r => r.svcKind === 'oil')`);
    assert.equal(req.used, true);
    assert.equal(req.fulfilled, true);
    assert.ok(req.lines.every(l => l.sent > 0), 'no unsent line added back');
    assert.equal(runInCtx(ctx, `maintListRequest(state.vehicles[0], 'oil')`), null);
  });
});

describe('maintenance: the lifted machine sits on the cradles', () => {
  it('its lifted tyres rise to the cradles\' tops and its other axle stays on the ground, front or back', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      // a dump truck's axles (units): steer +4.72, tandem -2.11 and -4.29
      const wheel = x => ({ userData: { wheelRadius: 0.83 }, position: { x } });
      const vm = { traverse(fn) { [4.72, -2.11, -4.29].forEach(x => fn(wheel(x))); } };
      const out = {};
      for (const rear of [false, true]) {
        const p = maintLiftPose({}, vm, rear), y = x => x * Math.sin(p.pitch) + p.rise;
        out[rear ? 'rear' : 'front'] = { lifted: y(rear ? -4.29 : 4.72), ground: y(rear ? 4.72 : -4.29) };
      }
      return { out, top: WRECKER_LIFT_TOP };
    })()`);
    for (const k of ['front', 'rear']) {
      assert.ok(Math.abs(r.out[k].lifted - r.top) < 1e-9, `${k}: lifted axle up ${r.out[k].lifted}`);
      assert.ok(Math.abs(r.out[k].ground) < 1e-9, `${k}: other axle on the ground`);
    }
  });
});

describe('low-loader: review fixes', () => {
  const llSetup = () => {
    const ctx = setup();
    loadScript(ctx, 'js/lowloader.js');
    runInCtx(ctx, `VEHICLE_TYPES.unshift({ kind: 'excavator', re: /excavator/i, mode: 'land', speed: 0.8, scale: 1, seatY: 1 }); readyToOperate = () => true;`);
    return ctx;
  };
  it('#2: a machine still chained on the low-loader is not at the shop, however close the rig stopped', () => {
    const ctx = llSetup();
    add(ctx, { id: 'L', name: 'A low-loader', kind: 'lowloader', x: 80, z: -95, load: 'x' });
    add(ctx, { id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 80, z: -100, broken: { why: 'a burst hydraulic hose', part: 'hydraulics', onLowloader: 'L' } });
    const r = runInCtx(ctx, `(() => { const v = state.vehicles[1]; return { at: maintAtShop(v, 'hydraulics'), towed: Boolean(v.broken.towed) }; })()`);
    assert.deepEqual({ ...r }, { at: false, towed: false });
    // without the low-loader flag the same spot counts as the shop (the check before this fix)
    const r2 = runInCtx(ctx, `(() => { const v = state.vehicles[1]; delete v.broken.onLowloader; return maintAtShop(v, 'hydraulics'); })()`);
    assert.equal(r2, true);
  });
  it('#3: a loaded rig is not sent for a second machine; it is for the one it carries', () => {
    const ctx = llSetup();
    add(ctx, { id: 'L', name: 'A low-loader', kind: 'lowloader', x: 0, z: 0, load: 'a' });
    add(ctx, { id: 'a', name: 'A KX308 excavator', kind: 'excavator', x: 0, z: 0, broken: { onLowloader: 'L' } });
    add(ctx, { id: 'b', name: 'A crawler bulldozer', kind: 'dozer', x: 50, z: 50, broken: {} });
    const r = runInCtx(ctx, `({ forB: lowloaderFor(state.vehicles[2]), forA: lowloaderFor(state.vehicles[1]) && lowloaderFor(state.vehicles[1]).id, any: lowloaderFor() && lowloaderFor().id })`);
    assert.deepEqual({ ...r }, { forB: null, forA: 'L', any: 'L' });
  });
  it('#4: after a reload part way up the ramps, the machine is put back where it stood; part way down, at the foot', () => {
    const ctx = llSetup();
    add(ctx, { id: 'L', name: 'A low-loader', kind: 'lowloader', x: 0, z: 0, load: null });
    add(ctx, { id: 'up', name: 'A KX308 excavator', kind: 'excavator', x: -12, z: 0.4, rotY: 0, broken: { loadingOnto: 'L', loadFrom: { x: -30, z: 0, rotY: 3.1 } } });
    add(ctx, { id: 'down', name: 'A crawler bulldozer', kind: 'dozer', x: -14, z: 0, broken: { onLowloader: 'L', unloadTo: { x: -26, z: 1, rotY: 0.2 } } });
    const r = runInCtx(ctx, `(() => { llResumeLoads(); const [, a, b] = state.vehicles; return { a: [a.x, a.z, a.rotY], ab: Object.keys(a.broken).sort(), b: [b.x, b.z, b.rotY], bb: Object.keys(b.broken).sort() }; })()`);
    assert.deepEqual(JSON.parse(JSON.stringify(r)), { a: [-30, 0, 3.1], ab: [], b: [-26, 1, 0.2], bb: [] });
  });
});

// The recovery itself, step by step, with the 3D and the walking stubbed: what it does in which order
describe('low-loader: the recovery sequence (re-review)', () => {
  const recSetup = () => {
    const ctx = setup();
    loadScript(ctx, 'js/lowloader.js');
    runInCtx(ctx, `
      VEHICLE_TYPES.unshift({ kind: 'excavator', re: /excavator/i, mode: 'land', speed: 0.8, scale: 1, seatY: 1 });
      readyToOperate = () => true;
      var order = []; globalThis.HV_U = 1.6;
      var mk = () => ({ position: { x: 0, y: 0, z: 0, copy() {} }, rotation: { y: 0, z: 0, set() {} }, userData: { boom: { rotation: { z: 0.75 } }, stick: { rotation: { z: -1.5 } }, bucket: { rotation: { z: 0.3 } }, chains: { visible: false }, trailer: { updateMatrixWorld() {} } }, updateMatrixWorld() {} });
      Object.assign(vehicleMeshes, { L: mk(), x: mk() });
      parkBody = () => ({ len: 7, cx: 0, half: 1.5 });
      maintTowSpot = () => ({ x: 94, z: -103, name: 'the garage hall' });
      maintTowFuel = async () => null;
      boardingSpot = v => ({ x: v.x, z: v.z });
      waitForArrival = async () => { state.botPos = { ...state.targetPos }; return true; };
      // (his walks at the rig wait in game time, js/lowloader.js llGo: here they are the stubbed walk)
      waitForDriveArrival = (...a) => waitForArrival(...a);
      articRoute = () => [];
      lowloaderRampsTo = async (ll, dir) => { order.push('ramps ' + dir); };
      lowloaderMove = async (ll, cargo) => { order.push('move ' + (llHaulSaved[cargo.id] ? 'stowed' : 'work-pose')); };
      lowloaderRampPath = () => [{ x: 0, z: 0, y: 0 }, { x: 0, z: 0, y: 0 }];
      lowloaderGroundEnd = () => ({ x: 0, z: 0, y: 0 });
      tripReverse = async (v, to) => { order.push('reverse'); v.x = to.x; v.z = to.z; };
      vehicleTypeFor = name => /low-?loader/i.test(name) ? { kind: 'lowloader', speed: 1.5, articulated: LL_ARTIC } : { kind: 'excavator', speed: 0.8 };
      setTimeout = (f) => { f(); return 0; };
    `);
    add(ctx, { id: 'L', name: 'A heavy-haul low-loader', kind: 'lowloader', x: 40, z: -86, rotY: 0 });
    add(ctx, { id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 20, z: -60, rotY: 0, broken: { why: 'a burst hydraulic hose', part: 'hydraulics' } });
    return ctx;
  };
  it('#5: a drive to the run-in point that stopped off its line is not reversed sideways into place', async () => {
    const ctx = recSetup();
    // the drive "arrives" (returns true) but stops 6 units off the run-in line
    runInCtx(ctx, `driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z + 6; v.rotY = 0; return true; }`);
    const r = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, order: order.slice(), notes: maintLog.map(n => n.what) }))`);
    assert.equal(r.res, 'tow-failed');
    assert.equal([...r.order].includes('reverse'), false, 'no reverse from off the line');
    assert.ok([...r.notes].includes('lowloader-offline'));
  });
  it('#9 and #3: the boom is stowed before it goes up the ramps; a reload between loading and chaining chains it before the haul', async () => {
    const ctx = recSetup();
    runInCtx(ctx, `driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z; v.rotY = 0; if (v.kind === 'lowloader' && order.includes('ramps up')) order.push('haul ' + (state.vehicles[1].broken.tied ? 'tied' : 'loose')); return true; }`);
    const r = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, order: order.slice(), notes: maintLog.map(n => JSON.stringify(n)), say: state.speechBubble }))`);
    assert.ok([...r.order].includes('move stowed'), JSON.stringify(r));
    assert.equal([...r.order].includes('move work-pose'), false);
    // loaded, not chained (a reload after the loading): the chaining runs first, then the haul, tied
    const ctx2 = recSetup();
    runInCtx(ctx2, `state.vehicles[0].load = 'x'; state.vehicles[1].broken.onLowloader = 'L';
      driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z; v.rotY = 0; if (v.kind === 'lowloader') order.push('haul ' + (state.vehicles[1].broken.tied ? 'tied' : 'loose')); return true; }`);
    const r2 = await runInCtx(ctx2, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, order: order.slice(), tied: state.vehicles[1].broken.tied }))`);
    assert.equal([...r2.order][0], 'ramps up', 'chained and ramps up before anything else');
    assert.ok([...r2.order].includes('haul tied'));
    assert.equal([...r2.order].includes('haul loose'), false);
  });
  it('LOW-5: if he never reaches the lever, the ramps stay up and the machine is not loaded', async () => {
    const ctx = recSetup();
    // he gets back into the cab, but every other walk gives up (as waitForArrival does on its timeout)
    runInCtx(ctx, `driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z; v.rotY = 0; return true; };
      state.botPos = { x: 500, z: 500 };
      waitForArrival = async () => { const L = state.vehicles[0]; if (state.targetPos.x === L.x && state.targetPos.z === L.z) state.botPos = { ...state.targetPos }; };`);
    const r = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, order: order.slice(), notes: maintLog.map(n => n.what), b: Object.keys(state.vehicles[1].broken), live: llLive.has('x') }))`);
    assert.equal(r.res, 'tow-failed');
    assert.equal([...r.order].some(o => /^ramps|^move/.test(o)), false, JSON.stringify(r.order));
    assert.ok([...r.notes].includes('lowloader-not-there'));
    assert.equal([...r.b].includes('loadingOnto'), false);
    assert.equal(r.live, false);
  });
  it('LOW-5: a reload with the machine on the deck but chains he cannot reach: not tied, no haul', async () => {
    const ctx = recSetup();
    runInCtx(ctx, `state.vehicles[0].load = 'x'; state.vehicles[1].broken.onLowloader = 'L'; var hauled = 0;
      driveVehicle = async (v, target) => { if (v.kind === 'lowloader') hauled++; v.x = target.x; v.z = target.z; return true; };
      state.botPos = { x: 500, z: 500 }; waitForArrival = async () => undefined;`);
    const r = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, tied: !!state.vehicles[1].broken.tied, hauled, order: order.slice() }))`);
    assert.equal(r.res, 'tow-failed');
    assert.equal(r.tied, false);
    assert.equal(r.hauled, 0);
    assert.equal([...r.order].includes('ramps up'), false);
  });
  it('#4-resume: a haul that stops short leaves it chained on the deck; the next try carries on from there and delivers it', async () => {
    const ctx = recSetup();
    runInCtx(ctx, `state.vehicles[0].load = 'x'; Object.assign(state.vehicles[1].broken, { onLowloader: 'L', tied: true });
      var hauls = 0, short = true;
      driveVehicle = async (v, target) => { if (v.kind === 'lowloader') hauls++; v.x = target.x - (short ? 30 : 0); v.z = target.z; v.rotY = 0; return true; };`);
    const first = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, load: state.vehicles[0].load, b: { ...state.vehicles[1].broken }, order: order.slice() }))`);
    assert.equal(first.res, 'tow-failed');
    assert.equal(first.load, 'x', 'still on the deck');
    assert.equal(first.b.onLowloader, 'L');
    assert.equal(first.b.tied, true, 'still chained');
    assert.equal([...first.order].includes('ramps down'), false, 'nothing unloaded short of the shop');
    runInCtx(ctx, `short = false; order.length = 0; delete state.vehicles[1].broken.towRetryAt;`);
    const second = await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics').then(res => ({ res, load: state.vehicles[0].load, order: order.slice() }))`);
    assert.equal([...second.order][0] === 'ramps up', false, 'not chained again: it already was');
    assert.equal(second.load, null, JSON.stringify(second));
    assert.ok([...second.order].includes('ramps down'));
  });
  it('the live run: he is not free during the recovery, so the rig is not taken home between the drive and the levers', async () => {
    const ctx = recSetup();
    runInCtx(ctx, `var freeSeen = [];
      driveVehicle = async (v, target) => { v.x = target.x; v.z = target.z; v.rotY = 0; freeSeen.push(keloIsFree()); return true; };
      lowloaderRampsTo = async (ll, dir) => { order.push('ramps ' + dir); freeSeen.push(keloIsFree()); };`);
    await runInCtx(ctx, `lowloaderRecover(state.vehicles[1], 'hydraulics')`);
    const seen = runInCtx(ctx, 'freeSeen.slice()');
    assert.ok(seen.length >= 2 && seen.every(f => f === false), JSON.stringify(seen));
    assert.equal(runInCtx(ctx, 'llRecovering'), false, 'the hold ends with the recovery');
  });
  it('NEW-2: a low-loader with a machine on its deck is never driven home', async () => {
    const ctx = recSetup();
    runInCtx(ctx, `state.vehicles[0].load = 'x'; homeBayFor = () => ({ x: 0, z: 0, rotY: 0 }); var drove = 0; driveVehicle = async () => { drove++; return true; };`);
    assert.equal(await runInCtx(ctx, `returnVehicleHome(state.vehicles[0])`), false);
    assert.equal(runInCtx(ctx, 'drove'), 0);
    // (MED-3) a dump truck with a load in its box still goes home: only a loaded low-loader stays
    add(ctx, { id: 'd', name: 'A dump truck', kind: 'truck', x: 30, z: 30, load: 3 });
    runInCtx(ctx, `keloIsFree = () => true; canDriveThere = () => true; homeBayFor = () => ({ x: 0, z: 0, rotY: 0 });`);
    await runInCtx(ctx, `returnVehicleHome(state.vehicles.find(v => v.id === 'd'))`);
    assert.equal(runInCtx(ctx, 'drove'), 1, 'the loaded dump truck drove home');
  });
});
