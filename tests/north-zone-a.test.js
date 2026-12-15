'use strict';

// Layout step 3, zone A's east row (Appendix A of the layout plan, 1.6 units to the metre): the heavy
// additive machines stand in the north building at their real size, side by side along the main aisle,
// each facing it with a P/D spot in front. Measured here: sizes, gaps, walls, aisles, columns, P/D spots.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

// Real W x D x H (m), Appendix A
const REAL = {
  beadblast: [1.42, 1.02, 2.12], depowder: [1.015, 0.61, 1.545], sls: [1.32, 1.067, 2.204],
  mjfstation: [2.99, 0.934, 2.40], mjf: [2.21, 1.268, 1.804], polyjet: [1.40, 1.26, 1.10],
  binder: [1.208, 0.935, 1.434], dmls: [2.50, 1.30, 2.19], ebm: [2.06, 1.066, 2.608]
};

describe('north building zone A, east row (real sizes)', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING;
    const box = d => { const s = d.size, a = d.at.ry, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a));
      const hx = (s.w * c + s.d * sn) / 2, hz = (s.w * sn + s.d * c) / 2;
      return { key: d.key, minX: d.at.x - hx, maxX: d.at.x + hx, minZ: d.at.z - hz, maxZ: d.at.z + hz, size: s, ry: a, zone: d.zone, floor: d.floor, stand: machineStand(d) }; };
    return JSON.stringify({
      B: { w: B.w, d: B.d, aisles: B.aisles, wallT: 0.3 },
      row: northMachinesOn(1).filter(d => d.zone === 'A').map(box),
      onWorkshop: Object.values(WORKSHOP_MACHINES).filter(d => d.zone === 'A' && workshopMachinesOn(1).includes(d)).map(d => d.key),
      cols: northBuildingColumns(),
      pd: northBuildingPD()
    });
  })()`));
  const aisle = r.B.aisles.find(a => a.key === 'main');

  it('every machine of the row is at its real size, 1.6 units to the metre, and not on the Workshop floor', () => {
    assert.deepEqual(r.row.map(m => m.key).sort(), Object.keys(REAL).sort());
    r.row.forEach(m => {
      const [w, d, h] = REAL[m.key];
      assert.ok(Math.abs(m.size.w - w * 1.6) < 0.006 && Math.abs(m.size.d - d * 1.6) < 0.006 && Math.abs(m.size.h - h * 1.6) < 0.006, `${m.key} ${JSON.stringify(m.size)}`);
      assert.equal(m.floor, 1);
    });
    assert.deepEqual(r.onWorkshop, []);
  });

  it('they face the aisle, inside the walls, clear of every aisle and column, at least 0.5 units apart', () => {
    const hx = r.B.w / 2 - r.B.wallT, hz = r.B.d / 2 - r.B.wallT;
    r.row.forEach(m => {
      assert.ok(Math.abs(m.ry - Math.PI / 2) < 1e-9, `${m.key} faces east, the aisle`);
      assert.ok(m.stand.x > m.maxX && m.stand.x < aisle.x - aisle.w / 2, `${m.key} is worked from in front, west of the aisle`);
      assert.ok(m.minX >= -hx + 0.5 - 1e-9 && m.maxX <= hx - 0.5 + 1e-9 && m.minZ >= -hz + 0.5 - 1e-9 && m.maxZ <= hz - 0.5 + 1e-9, `${m.key} inside the walls`);
      r.B.aisles.forEach(a => {
        const e = 1e-9, clear = m.maxX <= a.x - a.w / 2 - 0.5 + e || m.minX >= a.x + a.w / 2 + 0.5 - e || m.maxZ <= a.z - a.d / 2 - 0.5 + e || m.minZ >= a.z + a.d / 2 + 0.5 - e;
        assert.ok(clear, `${m.key} keeps 0.5 units off the ${a.key} aisle`);
      });
      r.cols.forEach(([x, z]) => {
        const dx = Math.max(m.minX - x, 0, x - m.maxX), dz = Math.max(m.minZ - z, 0, z - m.maxZ);
        assert.ok(Math.hypot(dx, dz) > 0.18 + 0.5, `${m.key} clear of the column at ${x}, ${z}`);
      });
    });
    const byZ = [...r.row].sort((a, b) => a.minZ - b.minZ);
    for (let i = 1; i < byZ.length; i++) assert.ok(byZ[i].minZ - byZ[i - 1].maxZ >= 0.5, `${byZ[i - 1].key} to ${byZ[i].key}: ${(byZ[i].minZ - byZ[i - 1].maxZ).toFixed(2)} units`);
  });

  it('each has its own P/D spot in front, beside the aisle, and a pallet there stays 0.5 units off every machine', () => {
    const pdA = r.pd.filter(p => p.zone === 'A');
    assert.equal(pdA.length, r.row.length);
    r.row.forEach(m => assert.equal(pdA.filter(p => p.machine === m.key).length, 1, m.key));
    pdA.forEach(p => {
      // (a 1.2 x 1.0 m pallet, its long side along the forks: 1.92 units across the aisle, 1.6 along it)
      const pal = { minX: p.x - 0.96, maxX: p.x + 0.96, minZ: p.z - 0.8, maxZ: p.z + 0.8 };
      assert.ok(pal.maxX <= aisle.x - aisle.w / 2 + 0.02, `P/D ${p.key} beside the aisle, not in it`);
      const m = r.row.find(q => q.key === p.machine);
      assert.ok(p.z > m.minZ && p.z < m.maxZ, `P/D ${p.key} in front of the ${m.key}`);
      r.row.forEach(q => {
        const dx = Math.max(q.minX - pal.maxX, 0, pal.minX - q.maxX), dz = Math.max(q.minZ - pal.maxZ, 0, pal.minZ - q.maxZ);
        assert.ok(Math.hypot(dx, dz) >= 0.5, `P/D ${p.key} pallet to the ${q.key}: ${Math.hypot(dx, dz).toFixed(2)}`);
      });
    });
  });
});
