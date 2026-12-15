'use strict';

// Kelo machine's live trial (2026-12-15): a 4WD parked at (51.6, 3.9) by the overflow slot search, which looked
// for water only under the slot's middle; its boarding spot (49.8, 0.4) was in deep lake water ("Blub! The water's
// over my head"). The whole footprint and the boarding points on both sides must be dry.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx } = require('./harness');

describe('overflow parking: no water under the vehicle or where he climbs in', () => {
  it('the slot found near a shore has dry ground under its corners and at both boarding points', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js']);
    const r = runInCtx(ctx, `(() => {
      // (a shore along z = -2.5: lake water north of it; the first slot tried, middle at z -3.6, is dry under its middle only)
      getAnalyticalGroundHeight = (x, z) => (z > -2.5 ? -1.5 : 0.3);
      const others = [];
      const s = overflowParkingSlot([[40, 0, 0]], { kind: 'pickup', mode: 'land' }, others);
      const wet = (x, z) => getAnalyticalGroundHeight(x, z) < WATER_LEVEL + 0.1;
      const c = Math.cos(s[2]), n = Math.sin(s[2]);
      // the boarding points on both sides (js/vehicles.js boardingSpot: 1.9 u out from the seat)
      const sides = [-1.9, 1.9].map(b => ({ x: s[0] + n * b, z: s[1] + c * b }));
      return { s: Array.from(s), wetMid: wet(s[0], s[1]), wetSide: sides.some(p => wet(p.x, p.z)), sides };
    })()`);
    assert.equal(r.wetMid, false);
    assert.equal(r.wetSide, false, JSON.stringify(r));
  });
});
