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
  for (const k of [...Object.keys(SPEC), 'airtools']) {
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
    assert.equal(r.length, 11);
    for (const m of r) {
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
      const f = vehicleSizeOf; vehicleSizeOf = v => v.s; const o = [['truck', { x: 7.5, y: 2.6, z: 2.9 }, 'tires'], ['truck', { x: 7.5, y: 2.6, z: 2.9 }, 'oil'], ['excavator', { x: 8, y: 4, z: 4 }, 'tires']].map(([kind, s, svc]) => garageLiftFor({ kind, s }, svc)); vehicleSizeOf = f; return { W, o }; })()`);
    assert.ok(r.W > 2.9 + 0.6, 'gap ' + r.W);
    assert.deepEqual(r.o, ['lift2', 'lift4', 'columns']);
  });
  it('no garage machine is left on Workshop floor 2 but the welder and the plasma table', () => {
    assert.deepEqual(J(`Object.values(WORKSHOP_MACHINES).filter(d => d.kind === 'garage' && !d.building).map(d => d.key).sort()`), ['migtig', 'plasma']);
  });
  it('old saves: a vehicle inside the Workshop comes out on the yard, a running job goes on in the hall, others stay', () => {
    const r = J(`(() => { const keep = [state.vehicles, state.workshop]; const S = WORKSHOP_SITE;
      state.vehicles = [{ id: 'a', kind: 'truck', name: 'A pickup', x: S.x + 5.8, z: S.z - 2.6 }, { id: 'b', kind: 'bike', name: 'A bike', x: S.x + 4, z: S.z + 2 }, { id: 'c', kind: 'bike', name: 'A bike', x: 3, z: 4 }];
      state.workshop = { cycles: [{ id: '1', key: 'garage', stopKey: 'migtig', stopIdx: 1, floor: 2, doneMs: 77, job: { service: 'body', vehicle: { id: 'c' } } }, { id: '2', key: 'garage', stopKey: 'lift2', stopIdx: 1, floor: 2, doneMs: 5, job: { service: 'oil', vehicle: { id: 'c' } } }] };
      garageMigrateSave(); const o = { v: state.vehicles.map(v => [v.x, v.z]), c: state.workshop.cycles.map(c => [c.stopKey, c.floor, c.doneMs, c.stopIdx]), h: GARAGE_HALL }; [state.vehicles, state.workshop] = keep; return o; })()`);
    for (const p of r.v.slice(0, 2)) assert.ok(p[1] > r.h.z + r.h.d / 2 + 5 && Math.abs(p[0] - r.h.x) < 16, 'on the yard: ' + p);
    assert.notDeepEqual(r.v[0], r.v[1]);
    assert.deepEqual(r.v[2], [3, 4]);
    assert.deepEqual(r.c, [['hallmig', 1, 77, 1], ['lift4', 1, 5, 1]]);
  });
  it('the plan keeps its steps in the old order, so saved step numbers still mean the same step', () => {
    const r = J(`(() => { const f = vehicleSizeOf; vehicleSizeOf = () => ({ x: 7.5, y: 2.6, z: 2.9 }); const v = { id: 't', kind: 'truck', name: 'A pickup' }, o = {};
      ['tires', 'brakes', 'oil', 'engine', 'body', 'hydraulics', 'battery'].forEach(s => { o[s] = WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }).stops.map(q => q.key); }); vehicleSizeOf = f; return o; })()`);
    assert.deepEqual(r.tires, ['lift2', 'compressor', 'airtools', 'tirechanger', 'balancer', 'airtools', 'lift2']);
    assert.deepEqual(r.engine, ['lift2', 'hoist', 'partswasher', 'press', 'hoist', 'lift2']);
    assert.deepEqual(r.oil, ['lift4', 'lift4', 'lift4']);
    assert.deepEqual(r.body, ['lift4', 'hallmig', 'lift4']);
  });
});
