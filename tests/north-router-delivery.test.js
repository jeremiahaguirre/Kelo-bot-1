'use strict';

// The routers' layout (js/workshopnorth.js NORTH_ROWS, long side to the aisle, 2026-12-21) takes the forklift's
// sheet delivery: from the hangar, up the 20 t lift and to each router's P/D with a full 2440 x 1220 sheet across
// the forks (js/forklift.js forkliftNorthBuildingPlan under flUseSheet), its overhang kept 0.5 off the machine
// when it is set down (the rows' back). In three files (north-router-delivery, -2, -3), which run side by side.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const deliveries = require('./router-delivery-plan');

describe('north building: sheet stock reaches every router P/D', () => {
  it('plans the delivery to the AltMill and PRO4896 with the sheet across the forks', async () => {
    const want = ['altmill', 'avid4896'];
    const { out, all } = await deliveries(want);
    // (these files cover every router there is)
    assert.deepEqual(all.sort(), ['altmill', 'avid4896', 'avid60120', 'laguna', 'shopsaber']);
    assert.deepEqual(out.map(o => o.machine).sort(), want);
    out.forEach(o => assert.equal(o.fail, null, `P/D ${o.key} (${o.machine})`));
  });
});
