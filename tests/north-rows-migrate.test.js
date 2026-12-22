'use strict';

// Old saves from before the routers turned their long sides to the aisle (2026-12-21, js/workshopnorth.js
// northRowsMigrateSave): a pallet left at a router's old P/D goes to that router's P/D now (the AltMill's to floor
// 2), a part waiting at an old P/D key keeps its router, and it runs once (a new game is stamped and left alone).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north rows: old saves', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING, A = B.aisles[0], span = northRowSpan(), r2 = v => Math.round(v * 1.6 * 100) / 100;
    // (the old layout: from the north, 0.8 apart, the routers' short side along the row)
    let z = span.north; const oldZ = {};
    [['avid4896', 2.03], ['avid60120', 2.4], ['altmill', 1.676], ['shopsaber', 2.2], ['laguna', 2.29]].forEach(([k, w]) => { oldZ[k] = z + r2(w) / 2; z += r2(w) + 0.8; });
    const x = A.x - A.w / 2 - 0.95, at = k => northBuildingToWorld(x, oldZ[k]);
    state.workshop = { pallets: [{ what: 'plywood sheet stock', ...at('altmill'), floor: 4 }, { what: 'parts', ...at('avid4896'), floor: 4 }, { what: 'dock', x: 1, z: 2 }],
      downWait: [{ name: 'a sign', pd: 'R1', kept: true }, { name: 'a door', pd: 'R3', kept: true }, { name: 'x', pd: 'E1', kept: true }] };
    const pd = northBuildingPD(), now = k => pd.find(p => p.machine === k);
    const moved = northRowsMigrateSave();
    const w = state.workshop, out = { moved, pallets: JSON.parse(JSON.stringify(w.pallets)), wait: w.downWait.map(d => d.pd),
      want: { altmill: { ...northBuildingToWorld(now('altmill').x, now('altmill').z), floor: now('altmill').floor }, avid4896: northBuildingToWorld(now('avid4896').x, now('avid4896').z),
        laguna: now('laguna').key, altmillKey: now('altmill').key } };
    out.again = northRowsMigrateSave();
    state.workshop = undefined;
    northRowsMigrateSave();
    out.fresh = state.workshop;
    return JSON.stringify(out);
  })()`));

  it("moves an old P/D pallet to its router's P/D now, maps waiting parts' keys, once", () => {
    assert.equal(r.moved, 2);
    const [a, b, c] = r.pallets;
    assert.ok(Math.abs(a.x - r.want.altmill.x) < 1e-6 && Math.abs(a.z - r.want.altmill.z) < 1e-6 && a.floor === 3, JSON.stringify(a));
    assert.ok(Math.abs(b.x - r.want.avid4896.x) < 1e-6 && Math.abs(b.z - r.want.avid4896.z) < 1e-6 && b.floor === 4, JSON.stringify(b));
    assert.deepEqual([c.x, c.z], [1, 2]);
    // old R1 was the Laguna (southmost), old R3 the AltMill; the east row's keys are unchanged
    assert.deepEqual(r.wait, [r.want.laguna, r.want.altmillKey, 'E1']);
    assert.equal(r.again, false);
    assert.deepEqual(r.fresh, { northRows: 3 });
  });

  // (a save of the routers' second layout, northRows 2: the AltMill's P/D was R1 on floor 2; and in either, floor 1's
  // heavy printers and floor 4's east row, all on floor 2 now)
  it('a pallet and a waiting part at every old P/D of both older layouts go to that machine, on its floor now', () => {
    const q = JSON.parse(run(`(() => {
      const B = NORTH_BUILDING, A = B.aisles[0], bad = []; let n = 0;
      for (const ver of [1, 2]) {
        const old = Object.entries(NORTH_PD_OLD[ver]);
        const x = k => k[0] === 'E' ? A.x + A.w / 2 + 0.95 : A.x - A.w / 2 - 0.95;
        state.workshop = { pallets: old.map(([k, [f, z, m]]) => ({ what: m, floor: f === 1 ? undefined : f, ...northBuildingToWorld(x(k), z) })), downWait: old.map(([k, v]) => ({ name: v[2], pd: k })), cycles: [{ key: 'sls', alone: true }, { key: 'altmill', alone: true }, { key: 'haasvs1', alone: true }] };
        if (ver === 2) state.workshop.northRows = 2;
        northRowsMigrateSave();
        const now = northBuildingPD(), w = state.workshop;
        w.pallets.forEach(r => { n++; const p = now.find(o => o.machine === r.what), at = northBuildingToWorld(p.x, p.z);
          if (Math.hypot(r.x - at.x, r.z - at.z) > 1e-6 || (r.floor || 1) !== p.floor) bad.push(ver + ' ' + r.what + ' ' + JSON.stringify(r)); });
        w.downWait.forEach(d => { const p = now.find(o => o.key === d.pd); if (!p || p.machine !== d.name) bad.push(ver + ' waiting ' + d.name + ' at ' + d.pd); });
        if (w.cycles.length !== 3) bad.push('cycles');
      }
      return JSON.stringify({ bad, n });
    })()`));
    assert.deepEqual(q.bad, []);
    assert.equal(q.n, 30);
  });
});
