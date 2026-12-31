'use strict';
// BUG-317: with LA open the rail bridge's ramp leaves a dump truck no room to turn before the garage hall's front doors. Bay 2 has a back door (Jeremiah,
// 2026-12-23): wide and high enough for it, nothing stands in its way through the hall or behind it, and the long vehicles use it.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const U = 1.6;
let run, truck;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), THREE = await import('three');
  const b = fs.readFileSync(path.join(__dirname, '..', 'assets/models/vehicles/dumptruck.glb'));
  const s = (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene, v = new THREE.Box3().setFromObject(s).getSize(new THREE.Vector3());
  truck = { w: Math.min(v.x, v.z), len: Math.max(v.x, v.z), h: v.y };
});
const J = body => JSON.parse(run(`JSON.stringify((() => { ${body} })())`));
describe('the garage hall\'s back door on bay 2', () => {
  it('lets the dump truck through with more than a hand to spare on every side', () => {
    const D = J('return GARAGE_HALL.door;');
    assert.ok(truck.w > 1.5 && truck.h > 2, 'the model is read: ' + JSON.stringify(truck));
    const s = truck.len * U > 9 ? U : 1;   // (the model in metres, the hall in units)
    assert.ok(D.w - truck.w * s > 2 * 0.1 * U * 1.5, `door ${D.w}, truck ${truck.w * s}`); assert.ok(D.h - truck.h * s > 0.15 * U, `door ${D.h}, truck ${truck.h * s}`);
  });
  it('is a roller door like the front ones, with its gap in the wall, its ramp and its own concrete', () => {
    const r = J(`buildGarageHall3D(); const G = GARAGE_HALL, x = G.x + HALL_LIFT_BAY.x, z = G.z - G.d / 2, bays = garageHallBays(), k = wnBuilt.hall.userData.shedLook;
      return { back: bays.filter(b => b.back).map(b => b.key), front: k.fronts.map(d => [d.w, d.h]), backs: k.backs.map(d => [d.w, d.h]), win: k.backWindows, doors: k.backs.map(d => d.c), wall: worldObstacles.some(o => o.hw !== undefined && obstacleProbe(o, x, z).d < 3), apron: [HALL_BACK_APRON.x - HALL_BACK_APRON.w / 2, HALL_BACK_APRON.x + HALL_BACK_APRON.w / 2], x: HALL_LIFT_BAY.x };`);
    assert.deepEqual(r.back, ['g1', 'g2']); assert.deepEqual(r.backs[1], r.front[1]); assert.equal(r.wall, false);
    for (const c of r.doors) assert.ok(r.win.c - r.win.w / 2 > c + 3.5 || r.win.c + r.win.w / 2 < c - 3.5, 'no window over the door at ' + c);
    assert.ok(r.apron[0] < r.x - 3.5 && r.apron[1] > r.x + 3.5);
  });
  it('with LA open the way from the lifts out at the back and to the road is clear for its whole body, and there is a road', () => {
    const r = J(`buildGarageHall3D(); laExpansionOn = () => true; const G = GARAGE_HALL, x = G.x + HALL_LIFT_BAY.x, half = 2.6 + 0.1; let least = 99, at = null;
      for (let z = G.z + 1.2; z > G.z - G.d / 2 - HALL_BACK_GAP - 13; z -= 0.25) for (const dx of [-half, -half / 2, 0, half / 2, half]) for (const o of worldObstacles) { const d = obstacleProbe(o, x + dx, z).d; if (d < least) { least = d; at = [x + dx, z]; } }
      const inside = hallFixedCircles().concat(garageHallMachineKeys().flatMap(hallMachineCircles)).filter(c => c.z < 8 && Math.abs(c.x - HALL_LIFT_BAY.x) - c.r < half);
      return { least, at, inside, road: KELO_ROADS.some(q => roadWithin(q, x, G.z - G.d / 2 - 9, q.w / 2)) };`);
    assert.ok(r.least > 0, `something at ${r.at}: ${r.least}`); assert.deepEqual(r.inside, []); assert.equal(r.road, true);
  });
  it('a long one lines up behind the hall, nose away; a short one, or a long one that does not get there, before the front door', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = [driveVehicle, vehicleSizeOf], bay = garageHallBays().find(b => b.key === 'g2'), out = []; let far = false; const V = { id: 'long' }; vehicleMeshes.long = { rotation: { y: 0 } };
      driveVehicle = async (v, p, t, o) => { out.push([Math.round(p.z), o ? +o.rotY.toFixed(2) : null]); if (far && o) return false; Object.assign(v, { x: p.x, z: p.z, rotY: o ? o.rotY : 1 }); return true; };
      keep.push(keloAtVehicle); keloAtVehicle = () => true; const go = async L => { vehicleSizeOf = () => ({ x: L, y: 5, z: 5 }); out.length = 0; const w = await hallDriveUp(V, bay, ''); return [w && w.back, out.slice()]; };
      const a = [await go(12.8), await go(9.4)]; far = true; a.push(await go(12.8)); [driveVehicle, vehicleSizeOf, keloAtVehicle] = keep; return JSON.stringify(a); })()`));
    assert.deepEqual(r, [[true, [[-149, 1.57]]], [false, [[-104, null]]], [false, [[-149, 1.57], [-103, null]]]]);
  });
  it('out of the cab a step or two from its door he goes up to it again before the hall\'s steps begin; where he can\'t, the other way (BUG-789)', async () => {
    const r = JSON.parse(await run(`(async () => { const keep = [driveVehicle, vehicleSizeOf, keloAtVehicle, keloWalkUpTo], bay = garageHallBays().find(b => b.key === 'g2'), V = { id: 'long' }, a = []; let at = false, ups = 0, can = true; vehicleMeshes.long = { rotation: { y: 0 } }; vehicleSizeOf = () => ({ x: 12.8, y: 5, z: 5 });
      driveVehicle = async (v, p, t, o) => { at = !o; Object.assign(v, { x: p.x, z: p.z, rotY: o ? o.rotY : 1 }); return true; }; keloAtVehicle = () => at; keloWalkUpTo = async () => { ups++; at = can; return can; };
      const go = async () => { ups = 0; const w = await hallDriveUp(V, bay, ''); return [w && w.back, ups, at]; }; a.push(await go()); can = false; a.push(await go()); [driveVehicle, vehicleSizeOf, keloAtVehicle, keloWalkUpTo] = keep; return JSON.stringify(a); })()`));
    assert.deepEqual(r, [[true, 1, true], [false, 1, true]]);
  });
  it('an old save: a truck left on the column lifts in bay 3 is on them in bay 2', () => {
    const r = J(`const keep = [state.vehicles, state.workshop]; state.vehicles = [{ id: 't', kind: 'truck', name: 'A dump truck', x: GARAGE_HALL.x + 4, z: GARAGE_HALL.z + 1.2, hallStay: { x: 1, z: 1, rotY: 0 } }];
      state.workshop = { cycles: [{ id: '1', key: 'garage', stopKey: 'tirechanger', stopIdx: 1, floor: 1, doneMs: 5, job: { service: 'tires', vehicle: { id: 't' } } }] }; garageMigrateSave(); const v = state.vehicles[0], o = [v.x - GARAGE_HALL.x, +(v.z - GARAGE_HALL.z).toFixed(2), Boolean(v.hallStay)]; [state.vehicles, state.workshop] = keep; return o;`);
    assert.deepEqual(r, [-4, 1.2, true]);
  });
  it('his hands find the truck\'s side also where the first look goes through a gap in its body', () => {
    const r = J(`const m = new THREE.Group(), part = y => { const q = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 6), new THREE.MeshBasicMaterial()); q.position.set(0, y, 0); m.add(q); }; part(0.25); part(1.63); part(3); m.updateMatrixWorld(true);
      const keep = [garageTripVehicle, vehicleMeshes.gap]; garageTripVehicle = () => ({ id: 'gap' }); vehicleMeshes.gap = m; const him = keloGroup; keloGroup = { position: new THREE.Vector3(-3, 0, 0) };
      const p = garageCarSide(1.35); keloGroup = him; garageTripVehicle = keep[0]; delete vehicleMeshes.gap; return p;`);
    assert.ok(Math.abs(r.x + 1) < 0.01 && r.y > 1.36 && r.y < 1.5, JSON.stringify(r));
  });
  it('nothing that stands in the hall stands in the lane of the widest machine, the combine (BUG-445)', () => {
    const r = J(`buildGarageHall3D(); hallColumnsRoll(0); const L = HALL_LIFT_BAY.x, half = PARK_ROOM.combine[1] / 2, G = wnBuilt.hall.position, out = [];
      for (const c of hallFixedCircles().concat(garageHallMachineKeys().flatMap(hallMachineCircles))) if (Math.abs(c.x - L) - c.r < half) out.push(c);
      let con = null; wnBuilt.hall.traverse(o => { if (o.position.z === -5.2 && Math.abs(o.position.x - L) < 5) con = o.position.x - L; });
      return { out, con, half };`);
    assert.deepEqual(r.out, []); assert.ok(r.con !== null && Math.abs(r.con) - 0.25 > r.half + 0.3, 'the console as drawn: ' + JSON.stringify(r));
  });
});
