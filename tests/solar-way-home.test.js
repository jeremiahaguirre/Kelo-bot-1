'use strict';
// js/solarwork.js solarBringHome: the way home with the roof washing kit led over the yard's first bay (BUG-364): with a vehicle
// in it he stopped there, "way blocked".
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

describe('the roof washing kit comes home', () => {
  it('past the bays of the yard and the parcel pad, a vehicle in every bay or not', () => {
    const { run } = loadBundle();
    const r = JSON.parse(run('JSON.stringify({ way: SOLAR_HOME_WAY, from: [19.2, SOLAR_POST.z], bays: YARD_SLOTS, pad: SITE.poCratePad })'));
    const legs = [r.from, ...r.way];
    for (let i = 1; i < legs.length; i++) for (let k = 0; k <= 40; k++) {
      const x = legs[i - 1][0] + (legs[i][0] - legs[i - 1][0]) * k / 40, z = legs[i - 1][1] + (legs[i][1] - legs[i - 1][1]) * k / 40;
      // (a parked pickup stands 3.7 u to each side of its bay, measured live)
      for (const [bx, bz] of r.bays) assert.ok(Math.abs(x - bx) > 4 || Math.abs(z - bz) > 1.6 + 0.35, `(${x.toFixed(1)}, ${z.toFixed(1)}) is in the bay at ${bx}`);
      assert.ok(Math.abs(x - r.pad.x) > 1.28 + 0.35 || Math.abs(z - r.pad.z) > 1.25 + 0.35, `(${x.toFixed(1)}, ${z.toFixed(1)}) is on the parcel pad`);
    }
  });
});
