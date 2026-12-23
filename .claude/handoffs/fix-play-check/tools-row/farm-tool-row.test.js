'use strict';

// The compact tractor's tools and its bay (BUG-380): there is room before the row to line up square to every tool (else he sets it down
// crosswise and it jumps round into its place), and the bay lies straight up the gap from the row, not in or beside anything.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const TOOLS = ['tiller', 'planter', 'cultivator', 'digger', 'airblast', 'mower'];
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
    it(`site ${site ? 'east' : 'west'}: 8 m from each tool to the sheds before the row, 2 m to the machine shed behind it, 3 m from one to the next`, () => {
      const { tools, rects } = places(site);
      for (const t of tools) {
        assert.ok(Math.min(rects.packshed.d0, rects.hayshed.d0) - t.dm >= 7.9, `${t.k}: ${(rects.packshed.d0 - t.dm).toFixed(1)} m to turn in`);
        assert.ok(t.dm - rects.shed.d1 >= 2, `${t.k}: ${(t.dm - rects.shed.d1).toFixed(1)} m from the machine shed`);
      }
      for (let i = 1; i < tools.length; i++) assert.ok(tools[i].xm - tools[i - 1].xm >= 3, `${tools[i - 1].k} to ${tools[i].k}`);
    });
    it(`site ${site ? 'east' : 'west'}: its bay is on the strip behind the hay shed, 4 m from every building and from the orchard`, () => {
      const { bay, rects, orchard } = places(site);
      for (const [k, r] of Object.entries(rects)) {
        const d = Math.hypot(Math.max(r.x0 - bay.xm, 0, bay.xm - r.x1), Math.max(r.d0 - bay.dm, 0, bay.dm - r.d1));
        assert.ok(d >= 4, `${k}: ${d.toFixed(1)} m`);
      }
      assert.ok(orchard.d0 - bay.dm >= 4);
    });
  }
});
