'use strict';

// The compact tractor's tools and its bay (BUG-380): there is room before the row to line up square to every tool (else he sets it down
// crosswise and it jumps round into its place), and the bay lies straight up the gap from the row, not in or beside anything.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const TOOLS = ['tiller', 'planter', 'cultivator', 'digger', 'mower', 'airblast'];
const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js', 'js/farm2.js'],
  { parkingSlotsFor: () => [], findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false });

function places(site) {
  return JSON.parse(runInCtx(ctx, `(() => {
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] };
    const L = p => farmLocalOf(p.x, p.z), R = k => { const r = farmBuildingRect(k), m = L(r); return { x0: m.xm - r.hw / FARM_U, x1: m.xm + r.hw / FARM_U, d0: m.dm - r.hd / FARM_U, d1: m.dm + r.hd / FARM_U }; };
    const b = parkingSlotsFor({ kind: 'farmcompact' })[0];
    return JSON.stringify({ tools: ${JSON.stringify(TOOLS)}.map(k => ({ k, ...L(farmImplParkSpot(k)) })), bay: L({ x: b[0], z: b[1] }), orchard: FARM2_LAYOUT.orchard,
      rects: Object.fromEntries(['shed', 'packshed', 'hayshed', 'bins', 'well', 'coop'].map(k => [k, R(k)])) });
  })()`));
}

describe('the compact tractor and its row of tools', () => {
  for (const site of [0, 1]) {
    it(`site ${site ? 'east' : 'west'}: 7.7 m from each tool to the sheds before the row, 2 m to the machine shed behind it, 3 m from one to the next`, () => {
      const { tools, rects } = places(site);
      for (const t of tools) {
        assert.ok(Math.min(rects.packshed.d0, rects.hayshed.d0) - t.dm >= 7.7, `${t.k}: ${(rects.packshed.d0 - t.dm).toFixed(1)} m to turn in`);
        assert.ok(t.dm - rects.shed.d1 >= 2, `${t.k}: ${(t.dm - rects.shed.d1).toFixed(1)} m from the machine shed`);
      }
      for (let i = 1; i < tools.length; i++) assert.ok(tools[i].xm - tools[i - 1].xm >= 3, `${tools[i - 1].k} to ${tools[i].k}`);
    });
    it(`site ${site ? 'east' : 'west'}: its bay is on the strip behind the packing shed, 4 m from every building and 4 m from the orchard`, () => {
      const { bay, rects, orchard } = places(site);
      for (const [k, r] of Object.entries(rects)) {
        const d = Math.hypot(Math.max(r.x0 - bay.xm, 0, bay.xm - r.x1), Math.max(r.d0 - bay.dm, 0, bay.dm - r.d1));
        assert.ok(d >= 3.95, `${k}: ${d.toFixed(1)} m`);
      }
      assert.ok(orchard.d0 - bay.dm >= 4);
    });
  }
  for (const site of [0, 1]) it(`site ${site ? 'east' : 'west'}: the square baler is backed straight in through the gap between the packing shed and the hay shed, the hay wagon drawn in behind the bins, nose west`, () => {
    const r = JSON.parse(runInCtx(ctx, `(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; const L = k => { const p = farmImplParkSpot(k); return farmLocalOf(p.x, p.z); }, R = k => { const r = farmBuildingRect(k), m = farmLocalOf(r.x, r.z); return { x0: m.xm - r.hw / FARM_U, x1: m.xm + r.hw / FARM_U, d0: m.dm - r.hd / FARM_U, d1: m.dm + r.hd / FARM_U }; };
      const a = farmLocalOf(0, 0), h = farmImplFacing('balewagon'), b = farmLocalOf(Math.sin(h), Math.cos(h)); return JSON.stringify({ baler: L('squarebaler'), wagon: L('balewagon'), west: b.xm - a.xm, pack: R('packshed'), hay: R('hayshed'), bins: R('bins'), shed: R('shed'), run: FARM2_LAYOUT.run }); })()`));
    assert.ok(r.baler.xm - r.pack.x1 >= 2 && r.hay.x0 - r.baler.xm >= 2, 'the tractor, 2 m to either side of its middle, fits the gap: ' + JSON.stringify(r.baler));
    assert.ok(r.baler.dm - r.shed.d1 >= 5.2, 'its 5 m stand clear of the machine shed');
    assert.ok(r.wagon.dm - 1.3 > r.bins.d1 && r.run.d0 - r.wagon.dm - 1.3 >= 4, 'behind the bins, a way of 4 m left beside it');
    assert.ok(r.west < 0, 'nose west');
  });
  it('every turn in the orchard is one alley left out: wider than the turning circle of the compact tractor (5 m), with room for it before the rows', () => {
    const r = JSON.parse(runInCtx(ctx, 'JSON.stringify({ L: FARM2_LAYOUT.orchard, E: FARM_ORCHARD })'));
    assert.ok(2 * r.L.rowM > 2 * 4.02 / 1.6);
    assert.ok(r.E.west - 4.02 / 1.6 >= 5.25 && r.E.east + 4.02 / 1.6 <= 38.5, 'where it can stand at the ditch and at the pasture (looked at live, 2026-12-24)');
    assert.ok(r.E.west < r.L.x0 + 0.5 && r.E.east > r.L.x1 - 0.5, 'round before the first post');
  });
  it('the orchard is sprayed along its alleys, half way between two rows, not along the rows', () => {
    const r = JSON.parse(runInCtx(ctx, `(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[1] }; const L = FARM2_LAYOUT.orchard, f = { use: 'orchard', ...farm2RectWorld(L) }, n = farmStrips(f, 'orchardspray'), rows = Array.from({ length: L.rows.apple + L.rows.cherry }, (_, r) => L.d0 + 1.75 + r * L.rowM);
      return JSON.stringify(Array.from({ length: n }, (_, i) => { const dm = farmLocalOf(f.x0, farmStripZ(f, n, i)).dm; return [Math.min(...rows.map(q => Math.abs(q - dm))), L.d1 - dm]; })); })()`));
    assert.equal(r.length, 14); r.forEach(([d, end]) => assert.ok(Math.abs(d - 1.75) < 1e-6 && end > 2, d + ' ' + end));
  });
});
