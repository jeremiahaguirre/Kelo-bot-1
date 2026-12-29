'use strict';

// Layout steps 3 and 5 (Appendix A of the layout plan, 1.6 units to the metre): the north building's
// machine rows at real size, side by side along the main aisle on floors 1 and 4, each facing it with a
// P/D spot in front. Measured here: sizes, gaps, walls, aisles, columns, P/D spots, the floor each is on.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// Real W x D x H (m), Appendix A
const REAL = {
  // the glove boxes on their post and the bin (js/nitrilegloves.js), the heat and cut gloves on their stands (js/workgloves.js); est.
  glovesN: [0.55, 0.2625, 0.80625, 2], glovesN2: [0.55, 0.2625, 0.80625, 2], glovesN3: [0.55, 0.2625, 0.80625, 2],
  glovesHotN: [0.66, 0.33125, 0.75, 2], glovesCutN: [0.66, 0.33125, 0.75, 1],
  // floor 1: the Haas GM-2-5AX (shipping size), the VS-1, and the VS-3 in its bay at the back (both est.)
  taurus: [5.74, 3.63, 3.48, 1], haasvs1: [6.706, 6.731, 3.886, 1], haasvs3: [10.1875, 6.78125, 4.24375, 1],
  // floor 2: all industrial 3D printing and its finishing
  edm: [2.115, 2.5, 2.23, 2], mjfstation: [2.99, 0.934, 2.40, 2], mjf: [2.21, 1.268, 1.804, 2],
  binder: [1.208, 0.935, 1.434, 2], dmls: [2.50, 1.30, 2.19, 2], ebm: [2.06, 1.066, 2.608, 2],
  beadblast: [1.42, 1.02, 2.12, 2], depowder: [1.015, 0.61, 1.545, 2], sls: [1.32, 1.067, 2.204, 2],
  polyjet: [1.40, 1.26, 1.10, 2], furnace: [0.89, 1.18, 1.47, 2],
  // floor 3: the face shield on its post beside the lathe (js/facegear.js)
  gearLathe: [0.3875, 0.5, 1.7, 3],
  // floor 3 the AltMill; floor 4 the routers, their long side along the row facing the aisle, and the dust collector
  altmill: [2.896, 1.676, 0.975, 3],
  avid4896: [3.66, 2.03, 2.03, 4], avid60120: [4.3, 2.4, 2.03, 4], shopsaber: [3.2, 2.2, 1.8, 4], laguna: [4.06, 2.29, 2.03, 4],
  dust: [1.07, 0.64, 1.73, 4]
};

describe('north building machine rows (real sizes)', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING;
    const box = d => { const s = d.size, a = d.at.ry, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const hx = (s.w * c + s.d * sn) / 2, hz = (s.w * sn + s.d * c) / 2;
      return { key: d.key, side: d.side, noPD: d.noPD, minX: d.at.x - hx, maxX: d.at.x + hx, minZ: d.at.z - hz, maxZ: d.at.z + hz, size: s, ry: a, zone: d.zone, floor: d.floor, stand: machineStand(d) }; };
    return JSON.stringify({
      B: { w: B.w, d: B.d, h: B.h, aisles: B.aisles, wallT: 0.3, lift: B.lift, dock: B.doors.dock, stair: B.stair, deck: B.deck }, car: northLiftCar(),
      row: northMachinesOn().filter(d => d.kind !== 'wood').map(box),   // (the woodshop on floor 3: tests/north-woodshop.test.js)
      onWorkshop: northMachinesOn().filter(d => [1, 2, 3].some(f => workshopMachinesOn(f).includes(d))).map(d => d.key),
      floors: B.floors,
      cols: northBuildingColumns(), beams: northDeckBeams(), bay: { ...B.bay, door: B.doors.bay },
      pd: northBuildingPD().filter(p => p.machine !== 'lumberrack')
    });
  })()`));
  const aisle = r.B.aisles.find(a => a.key === 'main');

  it('every machine is at its real size, 1.6 units to the metre, on its floor, and not on the Workshop floors', () => {
    assert.deepEqual(r.row.map(m => m.key).sort(), Object.keys(REAL).sort());
    r.row.forEach(m => {
      const [w, d, h, floor] = REAL[m.key];
      assert.ok(Math.abs(m.size.w - w * 1.6) < 0.006 && Math.abs(m.size.d - d * 1.6) < 0.006 && Math.abs(m.size.h - h * 1.6) < 0.006, `${m.key} ${JSON.stringify(m.size)}`);
      assert.equal(m.floor, floor, m.key);
    });
    assert.deepEqual(r.onWorkshop, []);
  });

  it('they face the aisle, inside the walls, clear of every aisle and column, at least 0.5 units apart', () => {
    assert.equal(r.floors.length, 4, 'four storeys');
    const hx = r.B.w / 2 - r.B.wallT, hz = r.B.d / 2 - r.B.wallT;
    r.row.filter(m => m.side !== 'bay').forEach(m => {
      if (m.side === 'west') {
        assert.ok(Math.abs(m.ry - Math.PI / 2) < 1e-9, `${m.key} faces east, the aisle`);
        assert.ok(m.stand.x > m.maxX && m.stand.x < aisle.x - aisle.w / 2, `${m.key} is worked from in front, west of the aisle`);
      } else {
        assert.ok(Math.abs(m.ry + Math.PI / 2) < 1e-9, `${m.key} faces west, the aisle`);
        assert.ok(m.stand.x < m.minX && m.stand.x > aisle.x + aisle.w / 2, `${m.key} is worked from in front, east of the aisle`);
      }
      assert.ok(m.minX >= -hx + 0.5 - 1e-9 && m.maxX <= hx - 0.5 + 1e-9 && m.minZ >= -hz + 0.5 - 1e-9 && m.maxZ <= hz - 0.5 + 1e-9, `${m.key} inside the walls`);
      r.B.aisles.filter(a => m.floor === 1 || a.key !== 'dock').forEach(a => {
        const e = 1e-9, clear = m.maxX <= a.x - a.w / 2 - 0.5 + e || m.minX >= a.x + a.w / 2 + 0.5 - e || m.maxZ <= a.z - a.d / 2 - 0.5 + e || m.minZ >= a.z + a.d / 2 + 0.5 - e;
        assert.ok(clear, `${m.key} keeps 0.5 units off the ${a.key} aisle`);
      });
      // (the columns stand on floors 1 to 3; floor 4 spans wall to wall)
      if (m.floor < 4) r.cols.forEach(([x, z]) => {
        const dx = Math.max(m.minX - x, 0, x - m.maxX), dz = Math.max(m.minZ - z, 0, z - m.maxZ);
        assert.ok(Math.hypot(dx, dz) > 0.18 + 0.5, `${m.key} clear of the column at ${x}, ${z}`);
      });
    });
    const rows = {};
    r.row.filter(m => m.side !== 'bay').forEach(m => { (rows[m.floor + m.side] = rows[m.floor + m.side] || []).push(m); });
    Object.values(rows).forEach(list => {
      const byZ = [...list].sort((a, b) => a.minZ - b.minZ);
      for (let i = 1; i < byZ.length; i++) assert.ok(byZ[i].minZ - byZ[i - 1].maxZ >= 0.5, `${byZ[i - 1].key} to ${byZ[i].key}: ${(byZ[i].minZ - byZ[i - 1].maxZ).toFixed(2)} units`);
    });
  });

  it('the routers: long side to the aisle, the gantry along it, at least 1 unit (0.6 m) to walk round each end and behind', () => {
    const ROUTERS = ['avid4896', 'avid60120', 'altmill', 'shopsaber', 'laguna'];
    ROUTERS.forEach(k => {
      const m = r.row.find(q => q.key === k);
      // (west row, ry pi/2: W runs along z, the aisle's direction)
      assert.ok(m.size.w > m.size.d, `${k} long side along the row`);
      assert.ok(m.maxZ - m.minZ > m.maxX - m.minX, `${k} long side along the aisle`);
      // nothing within 1 unit of either end or of its back, on its floor (machines, columns, stair, lift shaft, walls)
      const others = r.row.filter(q => q.floor === m.floor && q.key !== k);
      const ends = [{ minX: m.minX, maxX: m.maxX, minZ: m.minZ - 1, maxZ: m.minZ }, { minX: m.minX, maxX: m.maxX, minZ: m.maxZ, maxZ: m.maxZ + 1 }, { minX: m.minX - 1, maxX: m.minX, minZ: m.minZ - 1, maxZ: m.maxZ + 1 }];
      const hit = (a, b) => a.minX < b.maxX - 1e-9 && b.minX < a.maxX - 1e-9 && a.minZ < b.maxZ - 1e-9 && b.minZ < a.maxZ - 1e-9;
      const L = r.B.lift, st = r.B.stair;
      const solids = [...others, { key: 'lift', minX: L.x - L.w / 2, maxX: L.x + L.w / 2, minZ: L.z - L.d / 2 - 0.2, maxZ: L.z + L.d / 2 + 0.2 },
        { key: 'stair', minX: st.x - st.w / 2, maxX: st.x + st.w / 2, minZ: st.z - st.d / 2, maxZ: st.z + st.d / 2 },
        ...(m.floor < 4 ? r.cols.map(([x, z]) => ({ key: 'column', minX: x - 0.18, maxX: x + 0.18, minZ: z - 0.18, maxZ: z + 0.18 })) : [])];
      ends.forEach(e => {
        solids.forEach(o => assert.ok(!hit(e, o), `${k}: ${o.key} within 1 unit of it`));
        assert.ok(e.minX >= -r.B.w / 2 + r.B.wallT && e.minZ >= -r.B.d / 2 + r.B.wallT && e.maxZ <= r.B.d / 2 - r.B.wallT, `${k}: a wall within 1 unit`);
      });
    });
  });

  it('each has its own P/D spot in front, beside the aisle, and a pallet there stays 0.5 units off every machine', () => {
    const pdM = r.pd.filter(p => p.machine);
    const withPD = r.row.filter(m => !m.noPD);
    assert.equal(pdM.length, withPD.length);
    withPD.forEach(m => assert.equal(pdM.filter(p => p.machine === m.key).length, 1, m.key));
    pdM.forEach(p => {
      // (a 1.2 x 1.0 m pallet, its long side along the forks: 1.92 units across the aisle, 1.6 along it)
      const pal = { minX: p.x - 0.96, maxX: p.x + 0.96, minZ: p.z - 0.8, maxZ: p.z + 0.8 };
      const m = r.row.find(q => q.key === p.machine);
      assert.equal(p.floor, m.floor, `P/D ${p.key} on the ${m.key}'s floor`);
      if (m.side === 'bay') { assert.ok(Math.abs(p.x - aisle.x) < 1e-9 && p.z + 0.96 < -r.B.d / 2, 'at the end of the main aisle, just inside the bay'); return; }
      if (m.side === 'west') assert.ok(pal.maxX <= aisle.x - aisle.w / 2 + 0.02, `P/D ${p.key} beside the aisle, not in it`);
      else assert.ok(pal.minX >= aisle.x + aisle.w / 2 - 0.02, `P/D ${p.key} beside the aisle, not in it`);
      assert.ok(p.z > m.minZ && p.z < m.maxZ, `P/D ${p.key} in front of the ${m.key}`);
      if (m.floor < 4) r.cols.forEach(([x, z]) => {
        const dx = Math.max(pal.minX - x, 0, x - pal.maxX), dz = Math.max(pal.minZ - z, 0, z - pal.maxZ);
        assert.ok(Math.hypot(dx, dz) >= 0.18 + 0.5, `P/D ${p.key} clear of the column at ${x}, ${z}`);
      });
      r.row.filter(q => q.floor === m.floor).forEach(q => {
        const dx = Math.max(q.minX - pal.maxX, 0, pal.minX - q.maxX), dz = Math.max(q.minZ - pal.maxZ, 0, pal.minZ - q.maxZ);
        assert.ok(Math.hypot(dx, dz) >= 0.5, `P/D ${p.key} pallet to the ${q.key}: ${Math.hypot(dx, dz).toFixed(2)}`);
      });
    });
  });

  it('each machine stands under the deck above it with room to work; the 20 t lift takes the forklift and its load; the dock door takes the GM-2-5AX', () => {
    r.row.forEach(m => {
      const ceiling = m.floor < r.floors.length ? r.floors[m.floor] - 0.3 : r.B.h;
      if (/^haasvs/.test(m.key)) return;   // (their own clearances, below)
      assert.ok(r.floors[m.floor - 1] + m.size.h + 0.6 <= ceiling, `${m.key}: ${m.size.h} units under ${(ceiling - r.floors[m.floor - 1]).toFixed(2)}`);
    });
    // Jeremiah: "The lift should take 20tons" (Lödige OLYMPUS class: to 20,000 kg, 0.15-0.6 m/s)
    assert.equal(r.B.lift.kg, 20000);
    assert.ok(r.B.lift.mps >= 0.15 && r.B.lift.mps <= 0.6);
    // the 2 t forklift in service (Toyota 8FBE20U class: 2,450 kg + a 955 kg battery), a full sheet pallet, Kelo
    assert.ok(2450 + 955 + 1000 + 100 <= r.B.lift.kg);
    // the car: 2.01 m to the fork face + a 1.2 m pallet drives straight in (with 0.3 m to spare), 1.09 m wide
    // inside 4.5 m; its 2.17 m overhead guard under the car's roof
    assert.ok(r.car.x1 - r.car.x0 >= (2.01 + 1.2 + 0.3) * 1.6, `car depth ${(r.car.w / 1.6).toFixed(2)} m`);
    assert.ok(r.car.d >= 4.5 * 1.6 - 1e-9 && r.car.h >= 2.17 * 1.6 + 0.5);
    // the GM-2-5AX (5.74 x 3.63 x 3.48 m shipping size) does not fit the car: it is taller than 3.0 m and longer
    // than its 4.5 m width (it stays on floor 1, through the dock door)
    const gmFits = (gm0 => (gm0[0] * 1.6 <= r.car.d && gm0[1] * 1.6 <= r.car.w || gm0[0] * 1.6 <= r.car.w && gm0[1] * 1.6 <= r.car.d) && gm0[2] * 1.6 <= r.car.h)(REAL.taurus);
    assert.equal(gmFits, false);
    // the shaft (walls 0.1 outside it) is inside the walls, clear of the stair and of every machine on every floor
    const L = r.B.lift, sh = { minX: L.x - L.w / 2, maxX: L.x + L.w / 2, minZ: L.z - L.d / 2 - 0.2, maxZ: L.z + L.d / 2 + 0.2 };
    assert.ok(sh.minX >= -r.B.w / 2 + 0.3 && sh.minZ >= -r.B.d / 2 + 0.1, 'inside the walls');
    const st = r.B.stair;
    assert.ok(st.z - st.d / 2 - sh.maxZ >= 0, `stair ${st.z - st.d / 2} vs shaft ${sh.maxZ}`);
    r.row.forEach(m => assert.ok(m.minZ - sh.maxZ >= 0.3 || m.minX - sh.maxX >= 0.3, `${m.key} clear of the shaft`));
    r.cols.forEach(([x, z]) => assert.ok(!(x > sh.minX - 0.3 && x < sh.maxX + 0.3 && z > sh.minZ - 0.3 && z < sh.maxZ + 0.3), `column ${x},${z} in the shaft`));
    // Deck wheel loads (decks assumed designed to EN 1991-1-1 forklift class FL3, Qk 63 kN an axle): even with the
    // whole forklift, its rated 2 t and Kelo on the front axle, 53 kN < 63 kN (the real share is lower)
    assert.equal(r.B.deck.flClass, 'FL3');
    assert.equal(r.B.deck.assumed, true);
    const worstAxleKN = (2450 + 955 + 2000 + 100) * 9.81 / 1000;
    assert.ok(worstAxleKN < r.B.deck.axleKN, `${worstAxleKN.toFixed(1)} kN`);
    // the GM-2-5AX's shipping size on skates (about 0.1 m) through the dock door, 0.3 m each side
    const gm = REAL.taurus;
    assert.ok(r.B.dock.h >= (gm[2] + 0.1) * 1.6 && r.B.dock.w >= (gm[1] + 0.6) * 1.6, `dock door ${r.B.dock.w} x ${r.B.dock.h}`);
    assert.ok(r.B.dock.h <= r.floors[1] - 0.3 - 0.4, 'the door head under floor 2\'s deck');
  });

  it('the VS-1 on floor 1: no column in it, at least 0.30 m under the deck\'s beams, 0.5 m or more behind it and off the stair', () => {
    const m = r.row.find(q => q.key === 'haasvs1'), top = r.floors[0] + m.size.h, st = r.B.stair;
    r.beams.forEach(b => {
      if (b.x + b.w / 2 > m.minX && b.x - b.w / 2 < m.maxX && b.z1 > m.minZ && b.z0 < m.maxZ) assert.ok(r.floors[1] - 0.3 - b.t - top >= 0.3 * 1.6 - 1e-9, `${((r.floors[1] - 0.3 - b.t - top) / 1.6).toFixed(3)} m under the beam`);
    });
    assert.ok(m.minX + r.B.w / 2 - r.B.wallT >= 0.8, 'behind it');
    assert.ok(m.minZ - (st.z + st.d / 2) >= 0.5 * 1.6, 'off the stair');
    // (each column row: a beam from column to column, the longest 7.6 m on the west side)
    r.cols.forEach(([x, z]) => assert.ok(r.beams.some(b => b.x === x && (b.z0 === z || b.z1 === z)), `a beam on the column at ${x}, ${z}`));
  });

  it('the VS-3 in the bay: inside its walls with 1 unit or more round it, 3.5 in front, 0.3 m under the roof beams', () => {
    const m = r.row.find(q => q.key === 'haasvs3'), Y = r.bay;
    assert.ok(m.minX - Y.x0 >= 1.2 && Y.x1 - m.maxX >= 1.2 && m.minZ - Y.z0 >= 1.2, JSON.stringify(m));
    assert.ok(Y.z1 - m.maxZ >= 3.5 - 1e-9, 'room in front');
    assert.ok(Y.h - 0.65 - (r.floors[0] + m.size.h) >= 0.3 * 1.6, 'under the beams');
    // the way in from the main aisle is as wide as the aisle; the bay is no wider than the building's plot
    assert.ok(Y.door.w >= 5.6 - 1e-9 && Math.abs(Y.door.x - aisle.x) < 1e-9 && Y.x1 <= r.B.w / 2 && Y.z1 === -r.B.d / 2);
  });

  it('every machine here whose jobs need heavy stock has a P/D (only the forklift brings such stock, so without one the job never starts)', () => {
    const q = JSON.parse(run(`JSON.stringify(northMachinesOn().filter(d => [{}, { make: 'brass gear' }, { make: 'steel bracket' }].some(j => jobNeeds(d, j).some(wsHeavySupply))).map(d => [d.key, Boolean(wsHeavyPD(d.key))]))`));
    assert.ok(q.length > 8);
    q.forEach(([k2, ok]) => assert.ok(ok, `${k2} has no P/D`));
  });
});
