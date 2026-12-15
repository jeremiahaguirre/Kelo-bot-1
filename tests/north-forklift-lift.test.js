'use strict';

// The forklift on the north building's upper floors (js/forklift.js forkliftNorthUpperPlan, js/workshopnorth.js
// northFloorObstacles/northFloorOn): the loaded truck fits in the 20 t lift's car with the 0.5-unit margin at
// the back of the car, every upper P/D pallet keeps that margin from the machine it serves (its real
// footprint), and the floor test keeps the truck off the stair, the open shaft and the walls.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: the forklift up the freight lift', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING, on4 = northFloorOn(4), L = B.lift, S = B.stair, car = northLiftCar();
    const at = (x, z) => on4(B.x + x, B.z + z);
    return JSON.stringify({ B: { x: B.x, z: B.z, w: B.w, d: B.d }, L, car, FL_SIZE, FL_MARGIN,
      obst: northFloorObstacles(4), cw: northLiftCounterweight(),
      pds: northBuildingPD().filter(p => p.floor > 1),
      m4: northMachinesOn(4).map(m => ({ key: m.key, at: m.at, size: m.size })),
      on: { carMid: at(car.cx, L.z), stairMid: at(S.x, S.z), behindCar: at(L.x - L.w / 2 + 0.2, L.z), shaftWallN: at(L.x, L.z - L.d / 2 + 0.05),
        middle: at(4.65, 0), nearWestWall: at(-B.w / 2 + 0.5, 0), outside: at(B.w / 2 + 1, 0) } });
  })()`));
  const { FL_SIZE: F, FL_MARGIN: M, car, B } = r;
  const boxGap = (o, x0, x1, z0, z1) => {
    const dx = Math.max(o.x - o.hw - x1, 0, x0 - (o.x + o.hw)), dz = Math.max(o.z - o.hd - z1, 0, z0 - (o.z + o.hd));
    return Math.hypot(dx, dz);
  };

  it('the loaded truck fits in the car: 0.5 off the back, its counterweight end inside the opening', () => {
    const len = F.load + F.loadHalf.x - F.back;
    assert.ok(len + M <= car.w, `truck with pallet ${len.toFixed(2)} + margin ${M} in a ${car.w.toFixed(2)}-unit car`);
    assert.ok(2 * F.halfW + 2 * M <= car.d, 'and across it');
    assert.ok(Math.abs(r.cw.x - B.x - (r.L.x - r.L.w / 2 + r.L.cw / 2)) < 1e-9 && r.cw.hw * 2 === r.L.cw, 'the counterweight screen at the back');
  });

  it('upstairs the floor is the deck and the car: not the stair, the shaft behind the car, the walls', () => {
    assert.deepEqual(r.on, { carMid: true, stairMid: false, behindCar: false, shaftWallN: false, middle: true, nearWestWall: false, outside: false });
  });

  it('every floor-4 machine is in the obstacles by its real footprint; shaft walls, counterweight, stair, columns too', () => {
    r.m4.forEach(m => assert.ok(r.obst.some(o => o.hw && Math.abs(o.x - B.x - m.at.x) < 1e-9 && Math.abs(o.z - B.z - m.at.z) < 1e-9
      && Math.abs(o.hw * 2 - m.size.d) < 1e-9 && Math.abs(o.hd * 2 - m.size.w) < 1e-9), m.key));
    ['the lift shaft wall', 'the back of the lift car', 'the stair', 'a column'].forEach(w => assert.ok(r.obst.some(o => o.flWhat === w), w));
    assert.equal(r.obst.filter(o => o.flWhat === 'the lift shaft wall').length, 2);
  });

  it('each upper P/D pallet keeps 0.5 off every machine and is on the deck', () => {
    assert.ok(r.pds.length >= 9, `${r.pds.length} upper P/D points`);
    r.pds.forEach(p => {
      const x = B.x + p.x, z = B.z + p.z, hx = F.loadHalf.x, hz = F.loadHalf.z;
      r.obst.filter(o => o.hw && /^the /.test(o.flWhat) && !/lift|stair/.test(o.flWhat)).forEach(o => {
        const g = boxGap(o, x - hx, x + hx, z - hz, z + hz);
        assert.ok(g >= M - 1e-9, `P/D ${p.key}: ${g.toFixed(2)} from ${o.flWhat}`);
      });
    });
  });
});
