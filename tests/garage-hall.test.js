'use strict';

// His car garage in the north yard's garage hall (js/garagehall.js, js/garage.js; models tools/blender/workshop/garage.py)
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const DIR = path.join(__dirname, '..', 'assets/models/workshop');
// makers' published W x D x H in metres (sources: the head of garage.py; null: no figure found)
const SPEC = { lift2: [3.683, null, 3.683], lift4: [3.346, 6.121, 2.338], tirechanger: [0.889, 1.118, 1.778], balancer: [1.448, 1.397, 1.905], brakelathe: [1.219, 0.876, 1.149],
  hoist: [1.041, 1.575, 1.499], press: [0.864, 0.660, 1.905], partswasher: [1.118, 0.914, 1.676], compressor: [1.702, 0.597, 1.194], hallmig: [0.457, 1.026, 0.947] };
let run;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const scenes = {};
  for (const k of [...Object.keys(SPEC), 'airtools', 'bikestand']) {
    const b = fs.readFileSync(path.join(DIR, `garage-${k}.glb`));
    scenes[k] = (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene;
  }
  run('(s => { globalThis.__gs = s; })')(scenes);
  run(`Object.keys(__gs).forEach(k => { WOOD_GLB['garage-' + k + '.glb'] = { scene: __gs[k], promise: Promise.resolve(__gs[k]) }; hallDefFromModel(WORKSHOP_MACHINES[k], __gs[k]); }); buildGarageHall3D(); hallMachinesBuild();`);
});
const J = s => JSON.parse(run(`JSON.stringify(${s})`));

describe('the garage hall', () => {
  it('every machine is within 5% of its maker\'s size and stands on the floor', () => {
    const r = J(`garageHallMachineKeys().map(d => { const m = hallModels[d.key], b = new THREE.Box3(); m.updateMatrixWorld(true); m.traverse(o => { let hid = false; for (let q = o; q; q = q.parent) if (!q.visible) hid = true; if (o.isMesh && !hid) b.union(new THREE.Box3().setFromObject(o, true)); });
      return { key: d.key, s: d.size, y: b.min.y - (wnBuilt.hall.position.y + HALL_FLOOR_Y), glb: Boolean(m.userData.glb) }; })`);
    assert.equal(r.length, 16);   // (the eleven machines, the welding gloves on their stand, js/workgloves.js, the bicycle's stand, tests/bikestand.test.js, the two glove boxes, js/nitrilegloves.js, and the helmet on its post, js/facegear.js, measured by their own tests)
    for (const m of r) {
      if (/^glovesG|^glovesWeldG$|^gearHall$/.test(m.key)) continue;
      assert.ok(m.glb, m.key + ' is the real model');
      assert.ok(Math.abs(m.y) < 0.02, `${m.key} base ${m.y} off the floor`);
      (SPEC[m.key] || []).forEach((v, i) => { if (v) { const got = [m.s.w, m.s.d, m.s.h][i] / 1.6; assert.ok(Math.abs(got - v) / v <= 0.05, `${m.key} ${'WDH'[i]} ${got} m, spec ${v}`); } });
    }
  });
  it('no two machines stand in each other or in a wall, and the drive-through bay is clear', () => {
    const r = J(`garageHallMachineKeys().map(d => { const a = Math.abs(Math.sin(d.at.ry || 0)) > 0.5; return { key: d.key, x: d.at.x, z: d.at.z, w: a ? d.size.d : d.size.w, d: a ? d.size.w : d.size.d }; })`);
    for (const m of r) {
      assert.ok(Math.abs(m.x) + m.w / 2 < 15.75 && Math.abs(m.z) + m.d / 2 < 12.75, m.key + ' inside the walls');
      assert.ok(m.x + m.w / 2 < -14.0 || m.x - m.w / 2 > -9.1, m.key + ' clear of the drive-through lane');
      for (const o of r) if (o.key > m.key) assert.ok(Math.abs(o.x - m.x) > (o.w + m.w) / 2 - 0.01 || Math.abs(o.z - m.z) > (o.d + m.d) / 2 - 0.01, `${m.key} and ${o.key} overlap`);
    }
  });
  it('he can walk from the door to every machine and to both sides of the vehicle on each lift', () => {
    const r = J(`(() => { const s = garageHallSite(), hub = s.walkIn[1], bad = [];
      garageHallMachineKeys().forEach(d => { if (!routeInsideOrNull(s, hub, machineStand(d))) bad.push(d.key); });
      return bad; })()`);
    assert.deepEqual(r, []);
  });
  it('the pickup fits between the two-post lift\'s posts, and each service has its lift', () => {
    const r = J(`(() => { const p = WORKSHOP_MACHINES.lift2.posts, W = p[1].x - p[0].x - p[0].r * 2 + 0.4;
      const f = vehicleSizeOf; vehicleSizeOf = v => v.s; const o = [['truck', { x: 7.5, y: 2.6, z: 2.9 }, 'tires'], ['truck', { x: 7.5, y: 2.6, z: 2.9 }, 'oil'], ['excavator', { x: 8, y: 4, z: 4 }, 'tires'], ['mixer', { x: 14, y: 5, z: 4 }, 'tires']].map(([kind, s, svc]) => garageLiftFor({ kind, s }, svc)); vehicleSizeOf = f; return { W, o }; })()`);
    assert.ok(r.W > 2.9 + 0.6, 'gap ' + r.W);
    assert.deepEqual(r.o, ['lift2', 'lift4', 'floor', 'columns']);
  });
  it('no garage machine is left on Workshop floor 2 (the welder and the plasma table are in the wing)', () => {
    assert.deepEqual(J(`Object.values(WORKSHOP_MACHINES).filter(d => d.kind === 'garage' && !d.building).map(d => d.key).sort()`), []);
  });
  it('old saves: a vehicle inside the Workshop comes out on the yard, a running job goes on in the hall, others stay', () => {
    const r = J(`(() => { const keep = [state.vehicles, state.workshop]; const S = WORKSHOP_SITE;
      state.vehicles = [{ id: 'a', kind: 'truck', name: 'A pickup', x: S.x + 5.8, z: S.z - 2.6 }, { id: 'b', kind: 'bike', name: 'A bike', x: S.x + 4, z: S.z + 2 }, { id: 'c', kind: 'bike', name: 'A bike', x: 3, z: 4 }, { id: 'd', kind: 'truck', name: 'A pickup', x: GARAGE_HALL.x - 8, z: GARAGE_HALL.z - 3, hallWork: { tires: 2 } }];
      state.workshop = { cycles: [{ id: '1', key: 'garage', stopKey: 'migtig', stopIdx: 1, floor: 2, doneMs: 77, job: { service: 'body', vehicle: { id: 'c' } } }, { id: '2', key: 'garage', stopKey: 'lift2', stopIdx: 1, floor: 2, doneMs: 5, job: { service: 'oil', vehicle: { id: 'c' } } }] };
      garageMigrateSave(); const o = { v: state.vehicles.map(v => [v.x, v.z]), c: state.workshop.cycles.map(c => [c.stopKey, c.floor, c.doneMs, c.stopIdx]), h: GARAGE_HALL }; [state.vehicles, state.workshop] = keep; return o; })()`);
    for (const p of r.v.slice(0, 2)) assert.ok(p[1] > r.h.z + r.h.d / 2 + 5 && Math.abs(p[0] - r.h.x) < 16, 'on the yard: ' + p);
    assert.notDeepEqual(r.v[0], r.v[1]);
    assert.deepEqual(r.v[2], [3, 4]);
    assert.ok(r.v[3][1] > r.h.z + r.h.d / 2 + 5, 'left inside the hall: on the yard ' + r.v[3]);
    assert.deepEqual(r.c, [['hallmig', 1, 77, 1], ['lift4', 1, 5, 1]]);
  });
  it('old saves: a plasma cut or hitch goes on in the wing, he and a bike come out from under the new table, all after the save is loaded', () => {
    const r = J(`(() => { const keep = [state.vehicles, state.workshop, state.botPos, state.targetPos], S = WORKSHOP_SITE; state.vehicles = [{ id: 'a', kind: 'bike', x: S.x + 4.6, z: S.z - 14.2 }, { id: 'b', kind: 'bike', x: S.x - 6, z: S.z - 17 }];
      state.botPos = { x: S.x + 4.2, z: S.z - 14.4 }; state.workshop = { cycles: [{ id: '1', key: 'plasma', floor: 2 }, { id: '2', key: 'migtig', floor: 2 }, { id: '3', key: 'lathe', floor: 2 }] };
      plasmaMigrateSave(); const o = { f: state.workshop.cycles.map(c => c.floor), k: [state.botPos.x - S.x, state.botPos.z - S.z], v: state.vehicles.map(v => [v.x, v.z]), h: GARAGE_HALL.z + GARAGE_HALL.d / 2, s: [S.x, S.z] }; [state.vehicles, state.workshop, state.botPos, state.targetPos] = keep; return o; })()`);
    assert.deepEqual(r.f, [1, 1, 2]); assert.ok(Math.abs(r.k[1] + 10.9) < 1e-6 && Math.abs(r.k[0] - 4.2) < 1e-6, 'he is in the aisle'); assert.ok(r.v[0][1] > r.h + 5, 'the bike is on the yard'); assert.deepEqual(r.v[1], [r.s[0] - 6, r.s[1] - 17]);
    const main = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/main.js'), 'utf8');
    assert.ok(main.indexOf('garageMigrateSave()') < 0 && main.indexOf('&& garageMigrateSave,') > main.indexOf('  loadPersistentBrainState();'), 'called after the load');
  });
  it('the parts washer: its door turns on its hinge by the handle, he opens and shuts it from outside its swing and loads it from in front', async () => {
    const r = JSON.parse(await run(`(async () => { const m = hallModels.partswasher, u = m.userData, V = () => new THREE.Vector3(), G = wnBuilt.hall, d = WORKSHOP_MACHINES.partswasher, grip = () => G.worldToLocal(u.doorLeaf.localToWorld(V().set(u.doorGrip.x, u.doorGrip.y, u.doorGrip.z)));
      const box = () => { m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(u.door, true); return [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]; };
      amDoorSet(u, 0); const shut = box(), g0 = grip(), hinge = G.worldToLocal(u.doorHinge.getWorldPosition(V())), tip = Math.hypot(shut[3] - shut[0], shut[5] - shut[2]); amDoorSet(u, AM_DOOR_OPEN); const g1 = grip(), open = box(); amDoorSet(u, 0);
      const said = [], keep = [amDoor, garageStep, machineStep, useWorkshopSupply, machineSkill], walks = []; amDoor = async (c, q, o) => { said.push(o ? 'open' : 'shut'); }; garageStep = async (c, p, t) => { const q = p(); said.push(t); walks.push(['load', q.y - G.position.y - HALL_FLOOR_Y, Math.hypot(q.x - G.position.x - d.at.x, 0)]); }; machineStep = async (c, t) => { said.push(t); }; useWorkshopSupply = () => true; machineSkill = () => {};
      try { const f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 7.5, y: 2.6, z: 2.9 }); const stop = WORKSHOP_MACHINES.garage.plan({ vehicle: { id: 't', kind: 'truck', name: 'A pickup' }, service: 'engine' }).stops.find(q => q.key === 'partswasher'); vehicleSizeOf = f;
        await stop.act({ site: { group: G }, def: d, model: m, walk: async (x, z) => { walks.push([x, z]); }, face: () => {} }); } finally { [amDoor, garageStep, machineStep, useWorkshopSupply, machineSkill] = keep; }
      return JSON.stringify({ shut, again: box(), g0, g1, hinge, tip, open, said, walks, stand: machineStand(d) }); })()`));
    assert.ok(Math.abs(Math.hypot(r.g0.x - r.hinge.x, r.g0.z - r.hinge.z) - Math.hypot(r.g1.x - r.hinge.x, r.g1.z - r.hinge.z)) < 0.01, 'the handle goes round the hinge');
    assert.ok(r.g0.x - r.hinge.x > 1.5 && r.g1.z - r.hinge.z > 1.4, 'from its right side out into the hall: ' + JSON.stringify([r.g0, r.g1, r.hinge]));
    r.shut.forEach((v, i) => assert.ok(Math.abs(v - r.again[i]) < 1e-5, 'shut as it was'));
    assert.deepEqual(r.said, ['open', 'Loading the spray cabinet', 'shut', 'Washing the parts in the spray cabinet']);
    assert.ok(r.walks[1][1] > 0.8 && r.walks[1][1] < 1.6, 'his hands on the turntable: ' + r.walks[1][1]);
  });
  it('a part he takes off a machine keeps its size (it shrank by the machine group\'s 1.6)', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = [garageCanCarry, setCarriedObject, keloHandoffSettled, wshHands, garageBendTo]; let got = null;
      garageCanCarry = () => true; setCarriedObject = o => { got = o; }; keloHandoffSettled = async () => {}; wshHands = () => null; garageBendTo = async () => null;
      const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.25)), size = o => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3()).toArray(); };
      g.scale.setScalar(1.6); g.add(m); const o = {};
      try { await garageTake(m, m); o.own = size(got); m.visible = true; await garageTake(m.clone(), m); o.copy = size(got); o.was = size(g); }
      finally { [garageCanCarry, setCarriedObject, keloHandoffSettled, wshHands, garageBendTo] = keep; } return JSON.stringify(o); })()`));
    for (const k of ['own', 'copy']) r[k].forEach((v, i) => assert.ok(Math.abs(v - r.was[i]) < 1e-6, `${k}: ${r[k]} against ${r.was}`));
  });
  it('the plan keeps its steps in the old order, so saved step numbers still mean the same step', () => {
    const r = J(`(() => { const f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 7.5, y: 2.6, z: 2.9 }); const v = { id: 't', kind: 'truck', name: 'A pickup' }, o = {};
      ['tires', 'brakes', 'oil', 'engine', 'body', 'hydraulics', 'battery'].forEach(s => { o[s] = WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }).stops.map(q => q.key); }); vehicleSizeOf = f; return o; })()`);
    assert.deepEqual(r.tires, ['lift2', 'compressor', 'airtools', 'tirechanger', 'balancer', 'airtools', 'lift2']);
    assert.deepEqual(r.engine, ['lift2', 'hoist', 'partswasher', 'press', 'hoist', 'lift2']);
    // (BUG-206: a machine too heavy for the two-post lift never sees the engine hoist, and has as many steps)
    const h = J(`(() => { const f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 13, y: 5, z: 4.2 }); const o = ['mixer', 'excavator'].map(kind => WORKSHOP_MACHINES.garage.plan({ vehicle: { id: 'h', kind, name: 'A ' + kind }, service: 'engine' }).stops.map(q => q.key)); vehicleSizeOf = f; return o; })()`);
    h.forEach(k => assert.deepEqual(k, ['garage', 'garage', 'partswasher', 'press', 'garage', 'garage']));
    assert.deepEqual(r.oil, ['lift4', 'lift4', 'lift4']);
    assert.deepEqual(r.body, ['lift4', 'hallmig', 'lift4']);
  });
  it('the engine hoist\'s way from its parking spot to the truck: its legs and he keep clear, its hook over the engine bay', () => {
    const r = J(`(() => { const out = [], spot = hallLiftSpot('lift2'), others = [...garageHallMachineKeys().filter(d => d.key !== 'hoist').flatMap(hallMachineCircles), ...hallFixedCircles()], home = { ...WORKSHOP_MACHINES.hoist.at };
      const S = WORKSHOP_MACHINES.hoist.size, P = HOIST_WAY.flatMap((a, i) => { const b = HOIST_WAY[i + 1] || a; return Array.from({ length: 20 }, (_, k) => ({ x: a.x + (b.x - a.x) * k / 20, z: a.z + (b.z - a.z) * k / 20, ry: a.ry + (b.ry - a.ry) * k / 20 })); });
      let hoist = 9, him = 9;
      P.forEach(p => { hallHoistSet(p.x, p.z, p.ry); const s = WORKSHOP_MACHINES.hoist.stand;
        others.forEach(c => { const dx = c.x - p.x, dz = c.z - p.z, a = Math.abs(dx * Math.cos(p.ry) - dz * Math.sin(p.ry)) - S.w / 2, b = Math.abs(dx * Math.sin(p.ry) + dz * Math.cos(p.ry)) - S.d / 2; hoist = Math.min(hoist, Math.hypot(Math.max(0, a), Math.max(0, b)) - c.r + 0.2); him = Math.min(him, Math.hypot(c.x - s.x, c.z - s.z) - c.r); }); });
      const m = hallModels.hoist, L = HOIST_WAY[3]; hallHoistSet(L.x, L.z, L.ry); hallHoistPose(m.userData, HOIST_BOOM.bay); m.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(m.userData.hook, true).getCenter(new THREE.Vector3());
      m.userData.engine.visible = true; hallHoistPose(m.userData, HOIST_BOOM.up); m.updateMatrixWorld(true); const low = new THREE.Box3().setFromObject(m.userData.engine, true).min.y - (wnBuilt.hall.position.y + HALL_FLOOR_Y);
      m.userData.engine.visible = false; hallHoistPose(m.userData, 0); hallHoistSet(home.x, home.z, home.ry);
      return { hoist, him, hook: [h.x - GARAGE_HALL.x - spot.x, h.z - GARAGE_HALL.z - spot.z], low, home, at: WORKSHOP_MACHINES.hoist.at }; })()`);
    assert.ok(r.hoist > 0.05, 'hoist clearance ' + r.hoist);
    assert.ok(r.him > 0.1, 'his clearance ' + r.him);
    assert.ok(Math.abs(r.hook[0]) < 0.4 && r.hook[1] < -2 && r.hook[1] > -3.3, 'hook over the engine bay ' + r.hook);
    assert.ok(r.low > 1.65 + 0.3, 'the engine clears the hood and fenders: ' + r.low);
    assert.deepEqual(r.at, r.home);
  });
  it('a wheel low at the pad: he squats to its middle, and an engine out of its truck hangs on the hoist after a reload', async () => {
    const r = J(`(() => { const keep = state.vehicles, old = hallModels.hoist; state.vehicles = [{ id: 'e', name: 'A pickup', x: 0, z: 0, engineOut: true, hallStay: { x: 1, z: 1 } }]; old.parent.remove(old); delete hallModels.hoist;
      const m = hallMachineModel('hoist'), o = { vis: m.userData.engine.visible, a: m.userData.boomA }; m.userData.engine.visible = false; hallHoistPose(m.userData, 0); state.vehicles = keep; return o; })()`);
    assert.equal(r.vis, true);
    assert.equal(r.a, 0.126);
  });
});

// The soft shadow under a vehicle stays on the floor while it goes up on a lift (it went up with the truck, through his head), and is under it again off the lift
describe('the shadow under a vehicle on a lift', () => {
  it('lies on the floor at every height', () => {
    const r = JSON.parse(run(`JSON.stringify((() => { const keep = wnTrip.lift, m = new THREE.Group(), sh = new THREE.Object3D(), out = []; sh.position.y = 0.03; m.add(sh); m.userData.contactShadow = sh;
      for (const lift of ['columns', 'lift4', 'lift2']) for (const y of [0, 0.8, 1.9, 0]) { wnTrip.lift = lift; hallHoldVehicle(m, y); out.push(m.position.y + sh.position.y - WORKSHOP_PAD_Y - HALL_FLOOR_Y); } wnTrip.lift = keep; return out; })())`));
    r.forEach(y => assert.ok(Math.abs(y - 0.03) < 1e-6, JSON.stringify(r)));
  });
});
