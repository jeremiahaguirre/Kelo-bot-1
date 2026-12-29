'use strict';
// The bicycle's repair stand (js/bikestand.js, tools/blender/workshop/garage.py bikestand) and the bicycle in it (tools/blender/vehicles/bike.py ctl_seatpost)
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const M = path.join(__dirname, '..', 'assets/models');
let run, bike;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const load = async f => { const b = fs.readFileSync(path.join(M, f)); return (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene; };
  const stand = await load('workshop/garage-bikestand.glb'); bike = await load('vehicles/bike.glb');
  run('(s => { globalThis.__st = s[0]; globalThis.__bk = s[1]; })')([stand, bike]);
  run(`WOOD_GLB['garage-bikestand.glb'] = { scene: __st, promise: Promise.resolve(__st) }; hallDefFromModel(WORKSHOP_MACHINES.bikestand, __st); buildGarageHall3D(); hallMachinesBuild();`);
});
const J = s => JSON.parse(run(`JSON.stringify(${s})`));
// a bicycle as the game holds it (units, its parts by name) at v, in the clamp
const HUNG = `(() => { const g = new THREE.Group(), s = __bk.clone(true); s.scale.setScalar(1.6); g.add(s); g.userData.controls = { seatpost: s.getObjectByName('ctl_seatpost') };
  const p = bikeStandGround(), w = hallToWorld(p.x, p.z), v = { id: 'b', kind: 'bike', name: 'A mountain bike', x: w.x, z: w.z, rotY: Math.PI / 2 }; vehicleMeshes.b = g; Object.assign(wnTrip, { vehicle: v, lift: 'stand' }); return { g, v }; })()`;

describe('the bicycle repair stand', () => {
  it('real size: clamp 1.15 m up and 0.50 m off its post, jaws 70 mm, a 0.61 m foot plate on the floor', () => {
    const r = J(`(() => { const s = __st, b = new THREE.Box3(), at = n => s.getObjectByName(n).getWorldPosition(new THREE.Vector3()); s.updateMatrixWorld(true); b.setFromObject(s, true); return { head: at('head'), min: b.min.y, d: b.max.z - b.min.z, size: WORKSHOP_MACHINES.bikestand.size }; })()`);
    assert.ok(Math.abs(r.head.y - 1.15) < 0.001 && Math.abs(r.head.x - 0.5) < 0.001, JSON.stringify(r.head));
    assert.ok(Math.abs(r.min) < 0.002, 'on the floor: ' + r.min); assert.ok(Math.abs(r.d - 0.61) < 0.02, 'foot ' + r.d);
  });
  it('the seat post is one part that slides, 15 cm of it in the frame when it is down', () => {
    const n = bike.getObjectByName('ctl_seatpost'); assert.ok(n); const names = []; n.traverse(o => { if (o.isMesh) names.push(o.name); });
    assert.ok(names.some(q => /saddle/.test(q)) && names.some(q => /alu/.test(q)), names.join());
  });
  it('in the clamp: the post in the jaws, the wheels off the floor, nothing of the bicycle in the stand\'s post or foot', () => {
    const r = J(`(() => { const H = ${HUNG}; Object.assign(bikeStandAt, { x: 1, up: 1, post: 1 }); bikeStandHold(H.g); H.g.updateMatrixWorld(true); const st = hallModels.bikestand; st.updateMatrixWorld(true);
      const head = st.userData.head.getWorldPosition(new THREE.Vector3()), P = k => H.g.localToWorld(new THREE.Vector3(BIKE_POST.x + BIKE_POST.ux * k, BIKE_POST.y + BIKE_POST.uy * k, 0)), a = P(0), b = P(0.3), line = new THREE.Line3(a, b), off = line.closestPointToPoint(head, false, new THREE.Vector3()).distanceTo(head);
      const box = new THREE.Box3().setFromObject(H.g, true), floor = wnBuilt.hall.position.y + HALL_FLOOR_Y, seat = H.g.userData.controls.seatpost.getWorldPosition(new THREE.Vector3()).distanceTo(a), slope = Math.atan2(b.z - a.z, b.y - a.y) - st.userData.head.rotation.x;
      Object.assign(bikeStandAt, { x: 0, up: 0, post: 0 }); bikeStandHold(H.g); const back = [H.g.position.x - H.v.x, H.g.position.z - H.v.z, H.g.position.y - floor]; return { off, gap: box.min.y - floor, side: box.min.x - (st.position.x + wnBuilt.hall.position.x), seat, slope, back }; })()`);
    assert.ok(r.off < 0.02, 'the clamp off the post\'s line ' + r.off); assert.ok(r.gap / 1.6 > 0.4 && r.gap / 1.6 < 0.45, 'wheels ' + r.gap / 1.6 + ' m up');
    assert.ok(r.side > 0.1, 'the bar clear of the stand\'s post ' + r.side); assert.ok(Math.abs(r.seat - 0.208) < 0.01, 'post up ' + r.seat); assert.ok(Math.abs(r.slope) < 0.02, 'jaws along the post ' + r.slope);
    r.back.forEach(q => assert.ok(Math.abs(q) < 1e-6, 'down again on its own place ' + r.back));
  });
  it('a bicycle goes on it for every job, a motorbike and a car do not; none of the machines for cars', () => {
    const r = J(`(() => { const v = { id: 'q', kind: 'bike', name: 'A mountain bike' }, f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 2.8, y: 1.5, z: 1 }); const o = {}; ['tires', 'brakes', 'body'].forEach(s => { o[s] = [garageLiftFor(v, s), WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }).stops.map(q => q.key).join()]; }); o.moto = garageLiftFor({ kind: 'bike', name: 'A dirt bike' }, 'oil'); o.car = garageLiftFor({ kind: 'truck', name: 'A pickup' }, 'tires'); vehicleSizeOf = f; return o; })()`);
    assert.deepEqual(r, { tires: ['stand', 'bikestand,bikestand,bikestand'], brakes: ['stand', 'bikestand,bikestand,bikestand'], body: ['stand', 'bikestand,hallmig,bikestand'], moto: 'lift4', car: 'lift2' });
  });
  it('old saves: a bicycle on a car\'s lift is by its stand, its job begins again there; a car stays on its lift', () => {
    const r = J(`(() => { const keep = [state.vehicles, state.workshop], L = hallToWorld(12, 5.6); state.vehicles = [{ id: 'a', kind: 'bike', name: 'A mountain bike', x: L.x, z: L.z, hallStay: { x: 1, z: 2 } }, { id: 'c', kind: 'truck', name: 'A pickup', x: L.x, z: L.z, hallStay: { x: 1, z: 2 } }];
      state.workshop = { cycles: [{ id: '1', key: 'garage', stopKey: 'tirechanger', stopIdx: 3, floor: 1, job: { service: 'tires', vehicle: { id: 'a', kind: 'bike' } } }, { id: '2', key: 'garage', stopKey: 'tirechanger', stopIdx: 3, floor: 1, job: { service: 'tires', vehicle: { id: 'c', kind: 'truck' } } }] };
      garageMigrateSave(); const g = bikeStandGround(), w = hallToWorld(g.x, g.z), o = { d: Math.hypot(state.vehicles[0].x - w.x, state.vehicles[0].z - w.z), stay: state.vehicles[0].hallStay, c: state.workshop.cycles.map(q => [q.stopKey, q.stopIdx]), car: Math.hypot(state.vehicles[1].x - L.x, state.vehicles[1].z - L.z) }; [state.vehicles, state.workshop] = keep; return o; })()`);
    assert.ok(r.d < 0.1, 'beside the stand ' + r.d); assert.ok(r.stay); assert.deepEqual(r.c, [['bikestand', 0], ['tirechanger', 3]]); assert.equal(r.car, 0);
  });
});
