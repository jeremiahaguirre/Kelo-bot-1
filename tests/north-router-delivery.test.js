'use strict';

// The routers' layout (js/workshopnorth.js NORTH_ROWS, long side to the aisle, 2026-12-21) takes the forklift's
// sheet delivery: from the hangar, up the 20 t lift and to each router's P/D with a full 2440 x 1220 sheet across
// the forks (js/forklift.js forkliftNorthBuildingPlan under flUseSheet), its overhang kept 0.5 off the machine
// when it is set down (the rows' back).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('north building: sheet stock reaches every router P/D', () => {
  it('plans the delivery to R1-R5 with the sheet across the forks', async () => {
    const { ctx, run } = loadBundle();
    ctx.setTimeout = setTimeout;
    await run(`(async () => {
      wsGroup = wsGroup || { position: { x: WORKSHOP_SITE.x, y: 0, z: WORKSHOP_SITE.z }, scale: { x: 1, y: 1, z: 1 }, userData: {} };
      workshopTrip.floor = 1;
      const park = FORKLIFT_CHARGER.park;
      vehicleMeshes.fl = { position: { x: park.x, y: 0, z: park.z }, rotation: { y: park.rotY }, userData: {} };
      const v = { id: 'fl', name: 'A forklift', x: park.x, z: park.z, rotY: park.rotY }, out = [];
      for (const pd of northBuildingPD().filter(q => /^R/.test(q.key))) {
        const un = flUseSheet(flSheetSpec({ across: true }));
        try { const plan = await forkliftNorthBuildingPlan(null, v, pd.key, 'plywood sheet stock'); out.push({ key: pd.key, machine: pd.machine, fail: plan.fail || null }); }
        finally { un(); }
      }
      globalThis.__deliv = JSON.stringify(out);
    })()`);
    const out = JSON.parse(ctx.__deliv);
    assert.deepEqual(out.map(o => o.machine).sort(), ['altmill', 'avid4896', 'avid60120', 'laguna', 'shopsaber']);
    out.forEach(o => assert.equal(o.fail, null, `P/D ${o.key} (${o.machine})`));
  });
});
