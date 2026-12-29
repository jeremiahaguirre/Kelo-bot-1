'use strict';

// The compact tractor's tools and its bay (BUG-380): there is room before the row to line up square to every tool (else he sets it down
// crosswise and it jumps round into its place), and the bay lies straight up the gap from the row, not in or beside anything.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

const TOOLS = ['tiller', 'planter', 'cultivator', 'digger', 'airblast'];
// The wide ones, and the big tractor's: along the front yard, from its west to the field road, how far each reaches to its left and right of its hitch (m; the west site is a mirror, the tools are not)
const FRONT = { tedder: [2.7, 2.7], rake: [3.4, 3.4], drill: [4.7, 4.7], disc: [3.9, 3.9] };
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
    it(`site ${site ? 'west' : 'east'}: 7.7 m from each tool to the sheds before the row, 2 m to the machine shed behind it, 3 m from one to the next`, () => {
      const { tools, rects } = places(site); tools.sort((a, b) => a.xm - b.xm);
      assert.ok(Math.min(...tools.map(t => t.xm)) - 0.9 >= 9.5, 'none in the mouth of the lane beside the machine shed (to 8.75 m, BUG-490)');
      for (const t of tools) {
        assert.ok(Math.min(rects.packshed.d0, rects.hayshed.d0) - t.dm >= 7.7, `${t.k}: ${(rects.packshed.d0 - t.dm).toFixed(1)} m to turn in`);
        assert.ok(t.dm - rects.shed.d1 >= 2, `${t.k}: ${(t.dm - rects.shed.d1).toFixed(1)} m from the machine shed`);
      }
      for (let i = 1; i < tools.length; i++) assert.ok(tools[i].xm - tools[i - 1].xm >= 3, `${tools[i - 1].k} to ${tools[i].k}`);
    });
    it(`site ${site ? 'west' : 'east'}: its bay is on the strip behind the packing shed, 4 m from every building and 4 m from the orchard`, () => {
      const { bay, rects, orchard } = places(site);
      for (const [k, r] of Object.entries(rects)) {
        const d = Math.hypot(Math.max(r.x0 - bay.xm, 0, bay.xm - r.x1), Math.max(r.d0 - bay.dm, 0, bay.dm - r.d1));
        assert.ok(d >= 3.95, `${k}: ${d.toFixed(1)} m`);
      }
      assert.ok(orchard.d0 - bay.dm >= 4);
    });
  }
  for (const site of [0, 1]) it(`site ${site ? 'west' : 'east'}: the mower, the square baler and the hay wagon before the shed with 14 m to turn in, the wide tools in one row along the front yard, the plough behind the bins, nose to the field road`, () => {
    const r = JSON.parse(runInCtx(ctx, `(() => { state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; const L = k => { const p = farmImplParkSpot(k); return farmLocalOf(p.x, p.z); }, R = k => { const r = farmBuildingRect(k), m = farmLocalOf(r.x, r.z); return { x0: m.xm - r.hw / FARM_U, x1: m.xm + r.hw / FARM_U, d0: m.dm - r.hd / FARM_U, d1: m.dm + r.hd / FARM_U }; };
      const a = farmLocalOf(0, 0), h = farmImplFacing('balewagon'), b = farmLocalOf(Math.sin(h), Math.cos(h)); return JSON.stringify({ baler: L('squarebaler'), mower: L('mower'), front: Object.fromEntries(['tedder', 'rake', 'drill', 'disc'].map(k => [k, L(k)])), plough: L('plough'), header: L('header'), nose: Math.sin(farmImplFacing('plough')), barn: R('barn'), tank: R('fueltank'), bay: { d: 51.4 - 4.5 }, wagon: L('balewagon'), west: b.xm - a.xm, pack: R('packshed'), hay: R('hayshed'), bins: R('bins'), shed: R('shed'), run: FARM2_LAYOUT.run }); })()`));
    for (const k of ['baler', 'mower', 'wagon']) assert.ok(r.shed.d0 - r[k].dm >= 14, k + ': room before the machine shed: ' + JSON.stringify(r[k]));
    // (the disc lies over the lane from them, by the south fence: where it lay the livestock hauler backs up to the pen, BUG-621)
    { const d = r.front.disc; assert.ok(d.dm - 3.3 > 3.5 && d.dm < 8 && d.xm + 3.9 < 72, 'disc: clear of the south fence, the lane and the field road'); }
    let end = 32; for (const k of ['tedder', 'rake', 'drill']) { const x = r.front[k].xm, [lo, hi] = site ? FRONT[k].slice().reverse() : FRONT[k]; assert.ok(x - lo - end >= 0.35, k + ' beside the one before it: ' + (x - lo - end).toFixed(1) + ' m'); end = x + hi; assert.ok(r.front[k].dm < r.barn.d0 - 14 && r.front[k].dm - 6.2 > 14, k + ': 14 m before the barn, clear of the lane behind it'); }
    assert.ok(r.baler.xm - r.mower.xm > 6 && r.wagon.xm - r.baler.xm > 4, 'side by side');
    assert.ok(end <= 72.5, 'clear of the field road');
    { const lo = r.plough.dm - (site ? 0.5 : 2.7), hi = r.plough.dm + (site ? 2.7 : 0.5); assert.ok(lo - r.bins.d1 >= 0.8 && r.header.dm - 4.6 - hi >= 2.9, `the plough between the bins and the header: ${lo} ${hi}`); assert.ok(r.nose * (site ? -1 : 1) > 0.9, 'nose to the field road'); }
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
