'use strict';

// The Haas VS-1 and VS-3 as they stand in the north building (fix/north-ceiling, 2026-12-22): drawn at their footprint
// and height at 1.6 units a metre, the same every way (js/machinemodels.js haasVsModel), the work where he can reach it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadReal } = require('./north-real');

describe('Haas VS-1 and VS-3: real size in the north building', () => {
  const { run } = loadReal();
  const r = JSON.parse(run(`JSON.stringify(['haasvs1', 'haasvs3'].map(k => {
    const def = WORKSHOP_MACHINES[k], m = northMachineModel(k), u = m.userData, B = NORTH_BUILDING;
    const raw = new THREE.Box3().setFromObject(haasVsModel(k)).getSize(new THREE.Vector3());
    wnBuilt.north.updateMatrixWorld(true);
    const loc = o => m.worldToLocal(o.getWorldPosition(new THREE.Vector3())).toArray();
    const wb = new THREE.Box3().setFromObject(m);
    // (where he stands at the doors, js/cnc.js atDoor)
    return { k, size: def.size, raw: raw.toArray(), scale: m.scale.toArray(), vise: loc(u.vise), btn: loc(u.startBtn), front: u.d / 2 + 0.12, rack: loc(u.rack), billets: Object.keys(u.billets || {}),
      box: { minX: wb.min.x - B.x, maxX: wb.max.x - B.x, minZ: wb.min.z - B.z, maxZ: wb.max.z - B.z, minY: wb.min.y - wnBuilt.north.position.y }, at: def.at, floor: B.floors[0],
      reach: KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM, shoulder: KELO_SHOULDER, doorsMove: u.doors.every(d => d.parent === m), table: loc(u.table) };
  }))`));

  for (const m of r) {
    it(`${m.k}: drawn at its size, nothing stretched, standing on the floor inside its footprint`, () => {
      [m.size.w, m.size.h, m.size.d].forEach((v, i) => assert.ok(Math.abs(m.raw[i] - v) < 0.02, `${['w', 'h', 'd'][i]} drawn ${m.raw[i].toFixed(3)}, footprint ${v}`));
      m.scale.forEach(s => assert.ok(Math.abs(s - 1) < 0.003, `scale ${m.scale}`));
      assert.ok(Math.abs(m.box.minY - m.floor) < 0.01, `foot ${m.box.minY} floor ${m.floor}`);
      const across = Math.abs(Math.sin(m.at.ry)) > 0.7, hx = (across ? m.size.d : m.size.w) / 2, hz = (across ? m.size.w : m.size.d) / 2;
      assert.ok(m.box.minX > m.at.x - hx - 0.03 && m.box.maxX < m.at.x + hx + 0.03 && m.box.minZ > m.at.z - hz - 0.03 && m.box.maxZ < m.at.z + hz + 0.03, JSON.stringify(m.box));
    });
    it(`${m.k}: the vise is within a lean of the open doors, Cycle Start and the billets at the front`, () => {
      assert.ok(m.front - m.vise[2] < 0.9 && m.front - m.vise[2] > 0.5, `the vise ${(m.front - m.vise[2]).toFixed(2)} in front of him`);
      assert.ok(Math.abs(m.vise[1] - 0.88 * 1.6) < 0.01, `table ${m.vise[1]}`);
      assert.ok(m.btn[1] > 0.9 && m.btn[1] < 1.8 && m.front - m.btn[2] < 0.5, `button ${m.btn}`);
      assert.deepEqual(m.billets.sort(), ['alu', 'steel']);
      assert.ok(m.front - m.rack[2] < 0.75);
    });
  }

  it('the wire EDM and the furnace on floor 2: drawn at their published size too, the work within a lean of where he stands', () => {
    const q = JSON.parse(run(`JSON.stringify(['edm', 'furnace'].map(k => { const def = WORKSHOP_MACHINES[k], raw = def.model(), b = new THREE.Box3().setFromObject(raw).getSize(new THREE.Vector3());
      const m = northMachineModel(k); return { k, size: def.size, raw: b.toArray(), scale: m.scale.toArray(), plate: raw.userData.plate, stand: def.size.d / 2 + 0.6 }; }))`));
    for (const m of q) {
      [m.size.w, m.size.h, m.size.d].forEach((v, i) => assert.ok(Math.abs(m.raw[i] - v) < 0.03, `${m.k} ${['w', 'h', 'd'][i]} drawn ${m.raw[i].toFixed(3)}, footprint ${v}`));
      m.scale.forEach(s => assert.ok(Math.abs(s - 1) < 0.02, `${m.k} scale ${m.scale}`));
      assert.ok(m.stand - m.plate.z < 1.1 && m.plate.y > 0.9 && m.plate.y < 1.7, `${m.k} work ${JSON.stringify(m.plate)} from ${m.stand}`);
    }
  });
});

describe('the north building\'s work light', () => {
  it('hangs in front of a big mill, not inside its enclosure, in the bay too', () => {
    const { run } = loadReal();
    const q = JSON.parse(run(`JSON.stringify(['taurus', 'haasvs1', 'haasvs3'].map(k => { const d = WORKSHOP_MACHINES[k], s = machineStand(d), a = Math.abs(Math.sin(d.at.ry || 0)) > 0.7;
      const w = wnLampSpot(s.x, s.z, 1); return { k, in: Math.abs(w.x - d.at.x) < (a ? d.size.d : d.size.w) / 2 && Math.abs(w.z - d.at.z) < (a ? d.size.w : d.size.d) / 2, bay: w.z < -20 }; }))`));
    q.forEach(m => { assert.equal(m.in, false, m.k); assert.equal(m.bay, m.k === 'haasvs3', m.k); });
  });
});
