'use strict';

// Tracked machines in the garage hall (js/trackservice.js, BUG-186): on the floor of bay 2 for every job, no wheel or lift step in
// any of them, the shoe where the track is, things at their real size, the machine through the door and clear of the floor.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { loadReal } = require('./north-real');
const ROOT = path.join(__dirname, '..');
let run;
before(async () => {
  ({ run } = loadReal());
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js'), M = {};
  for (const f of ['dozer', 'excavator']) { const b = fs.readFileSync(path.join(ROOT, `assets/models/vehicles/${f}.glb`)); M[f] = (await new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j))).scene; }
  run('(s => { globalThis.__veh = s; })')(M);
  run(`buildGarageHall3D(); oilKit = { root: new THREE.Group() }; scene.add(oilKit.root); oilKit.root.position.copy(wnBuilt.hall.position); oilKit.root.position.y += HALL_FLOOR_Y; trackKit = trackKitMake(oilKit);`);
});
const J = s => JSON.parse(run(`JSON.stringify(${s})`));

describe('tracked machines in the garage hall', () => {
  it('every job on the floor, and none of them has a wheel, a lift or a rotor in it', () => {
    const r = J(`(() => { const o = {}; for (const kind of ['excavator', 'dozer']) for (const s of Object.keys(GARAGE_SERVICES)) { const v = { id: 't', kind, name: 'A ' + kind }, p = WORKSHOP_MACHINES.garage.plan({ vehicle: v, service: s }); o[kind + ' ' + s] = [garageLiftFor(v, s), p.stops.map(q => q.key), p.title]; } return o; })()`);
    for (const [k, [lift, keys]] of Object.entries(r)) {
      assert.equal(lift, 'floor', k);
      assert.ok(!keys.some(q => /^(lift2|lift4|tirechanger|balancer|brakelathe)$/.test(q)), `${k}: ${keys}`);
    }
    assert.deepEqual(r['dozer tires'][1], ['garage', 'compressor', 'airtools', 'garage', 'airtools', 'garage', 'garage']);
    assert.match(r['dozer tires'][2], /track service/i);
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'js/garage.js'), 'utf8'), /[Uu]nder the track frames/);
  });
  it('a track service needs no tires and no wheel weights; hydraulics asks for the oil and the filter', () => {
    const r = J(`(() => { const v = { id: 't', kind: 'dozer', name: 'A bulldozer' }; return { n: WORKSHOP_MACHINES.garage.needsFor({ vehicle: v, service: 'tires' }), h: maintServiceLines(v, 'hydraulics').map(l => l.name), t: maintServiceLines(v, 'tires').map(l => l.name) }; })()`);
    assert.ok(!r.n.includes('wheelWeights') && !r.n.includes('tires') && r.n.includes('airToolOil'), String(r.n));
    assert.equal(r.h.length, 2);
    assert.match(r.t.join(), /shoes/);
  });
  it('the shoes are their real size and a weight he may carry, on the shelf\'s lowest board', () => {
    const r = J(`(() => { const S = OIL_HOME.shelf, o = {}; for (const k in TRACK_SHOE) { const g = trackKit.shoes[k]; g.updateWorldMatrix(true, true); const b = new THREE.Box3().setFromObject(g, true), G = oilKit.root.position; o[k] = [(b.max.z - b.min.z) / 1.6, (b.max.y - b.min.y) / 1.6, b.min.y - G.y, b.min.z - G.z - S.z, b.max.z - G.z - S.z, b.max.x - G.x - S.x, TRACK_SHOE[k] * 0.17 * 0.02 * 7850]; } const b = new THREE.Box3().setFromObject(trackKit.gun, true); o.gun = [b.min.z - oilKit.root.position.z - S.z, b.max.z - oilKit.root.position.z - S.z, b.min.x - oilKit.root.position.x - S.x]; return o; })()`);
    for (const k of ['excavator', 'dozer']) {
      const [w, h, y, z0, z1, x1, kg] = r[k];
      assert.ok(Math.abs(w - { excavator: 0.45, dozer: 0.61 }[k]) < 0.01 && Math.abs(h - 0.17) < 0.01, `${k} ${w} ${h}`);
      assert.ok(Math.abs(y - 0.47) < 0.02 && z0 > -0.86 && z1 < 0.4 && kg < 25, `${k} ${r[k]}`);
      assert.ok(z1 < r.gun[0] || x1 < r.gun[2], `clear of the grease gun: ${r[k]} ${r.gun}`);
    }
    assert.ok(r.gun[1] < 0.86, String(r.gun));
  });
  it('hydraulics done half way goes on where it was, apart from the oil change', () => {
    const r = J(`(() => { const v = { hydDone: { drained: 1 }, oilDone: { filter: 1 } }; return [oilDone(v, true), oilDone(v)]; })()`);
    assert.deepEqual(r, [{ drained: 1 }, { filter: 1 }]);
  });
  it('an old save with one on the column lifts: it stands in bay 2, its tire step becomes the track step', () => {
    const r = J(`(() => { const keep = state.vehicles, w = workshopState(), kc = w.cycles, at = hallToWorld(4, 1.2), v = { id: 'd', kind: 'dozer', name: 'A bulldozer', x: at.x, z: at.z, hallStay: { x: 1, z: 2, rotY: 0 } };
      state.vehicles = [v]; w.cycles = [{ key: 'garage', stopKey: 'tirechanger', stopIdx: 3, job: { vehicle: v, service: 'tires' } }]; garageMigrateSave(); const s = hallToWorld(hallLiftSpot('floor').x, hallLiftSpot('floor').z), o = { d: Math.hypot(v.x - s.x, v.z - s.z), key: w.cycles[0].stopKey, stay: Boolean(v.hallStay) }; state.vehicles = keep; w.cycles = kc; return o; })()`);
    assert.deepEqual(r, { d: 0, key: 'garage', stay: true });
  });
});
