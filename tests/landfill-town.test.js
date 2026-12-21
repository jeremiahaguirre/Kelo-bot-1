'use strict';

// The lake fill and the town no vehicle drives in. Live trial (2026-12-15): 4 loads loaded, then the haul's
// landfill branch picked a column off the town's beach (x -24 or -18): the truck's tipping spot (z 5.4) is in the
// town's no-vehicle zone, the route planner refused it ('The way is blocked') and nothing was tipped. Live, the
// planner found a way to the shore at x -38 and 24 only (js/landfill.js LAND_FILL_COLUMNS).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

// The zone as js/roads.js has it (SITE.townNoVehicles on the branch that brings it)
const TOWN = `
  var inTownNoVehicles = (x, z, pad = 0) => x > -34 - pad && x < 14.1 + pad && z > -24 - pad && z < 7.8 + pad;
`;

function setup() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/vehicles.js', 'js/landfill.js']);
  runInCtx(ctx, TOWN + `
    state.landFills = []; var PILE_FLUFF = 2.7;
    savePersistentBrainState = () => {};
    totalVolumeNeeded = f => { f.needed = 10; return 10; };
    bedWithoutFills = () => -1.3;
  `);
  return ctx;
}

describe('lake fill: the truck tips it from outside the town', () => {
  it('every column he picks on his own has its tipping spot outside the town', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => {
      const out = [];
      // (each of the old picks, and the reachable ones, in turn)
      for (const want of [-24, -18, 24, 30, -38]) {
        state.landFills = [];
        Math.random = () => LAND_FILL_COLUMNS.includes(want) ? LAND_FILL_COLUMNS.indexOf(want) / LAND_FILL_COLUMNS.length : [-24, -18, 24, 30].indexOf(want) / 4;
        const f = startLandFill(null, 'test');
        out.push({ want, x: f.x, tip: landFillTipSpot(f), inTown: inTownNoVehicles(landFillTipSpot(f).x, landFillTipSpot(f).z, 2.5) });
      }
      return out;
    })()`);
    for (const o of r) assert.equal(o.inTown, false, `column ${o.x} (asked ${o.want}): tip spot ${JSON.stringify(o.tip)} is in the town`);
  });
  it('a column asked for off the town (an expandLand x) moves to the nearest reachable one', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `[-20, 0, 12, -30].map(x => { state.landFills = []; return startLandFill(x, 'test').x; })`);
    assert.deepEqual(Array.from(r), [-38, 24, 24, -38]);
  });
  it('a fill outside the town is kept where it was asked', () => {
    const ctx = setup();
    const r = runInCtx(ctx, `(() => { state.landFills = []; return startLandFill(24, 'test').x; })()`);
    assert.equal(r, 24);
  });
  it("an old save's fill off the town's beach: the haul takes the dirt to the pit, and it is tipped", async () => {
    const ctx = setup();
    const r = await runInCtx(ctx, `(async () => {
      state.vehicles.push({ id: 't', name: 'A dump truck', kind: 'truck', x: 0, z: -40, rotY: 0, load: 0 });
      state.vehicles.push({ id: 'x', name: 'A KX308 excavator', kind: 'excavator', x: 0, z: -40, rotY: 0 });
      readyToOperate = () => true;
      renderAllUI = () => {}; renderVehicles3D = () => {}; updateDirtPile3D = () => {};
      manOpenPoseNear = null; globalThis.DISPOSAL_PIT = { x: 0, z: -35, r: 2.3 };
      tipDugAggregateAtPlant = undefined;
      state.landFills = [{ id: 'old', x: -18, z: 10.6, r: 2, volume: 3, done: false }];
      const drives = [];
      driveVehicle = async (v, target, label) => {
        if (inTownNoVehicles(target.x, target.z)) { drives.push('blocked ' + label); return false; }
        v.x = target.x; v.z = target.z; drives.push(label); return true;
      };
      let tipped = 0;
      tipDirtIntoPit = async t => { tipped += t.load; t.load = 0; };
      const hauled = await haulDirt({ x: 0, z: -45, dirt: 6 });
      return { hauled, tipped, drives };
    })()`);
    assert.ok(r.hauled > 0, JSON.stringify(r));
    assert.ok(r.tipped > 0, JSON.stringify(r));
    assert.ok(!r.drives.some(d => /^blocked/.test(d)), JSON.stringify(r.drives));
  });
});
