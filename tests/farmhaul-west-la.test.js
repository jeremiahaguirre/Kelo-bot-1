'use strict';

// The cattle hauler to the west (benchland) farm site with the LA expansion on (js/farmhaul.js farmHaulRoads).
// Helipad Lane is gone with LA on (js/sitedata.js helipad_lane laOff; Jeremiah, 2026-12-15) and its level crossing
// with it, so the rig comes by Bridge Lane, over the rail bridge and down its east ramp, along the Helipad link,
// and leaves the link before it reaches the pad, round it on a 15 m and a 12.5 m bend into the lane start
// (182, -170). Before, it drove the LA-off lane across the rail at ground level. It rides on the bridge deck and
// ramps, not through them. With LA off it is the Helipad Lane as before.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

function measure(la) {
  const { run } = loadBundle();
  return JSON.parse(run(`(() => {
    state.unlockedFeatures = state.unlockedFeatures || {}; state.unlockedFeatures.laExpansion = ${la};
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES.find(s => s.id === 'west') };
    const R = farmHaulRoads();
    if (!R) return JSON.stringify({ none: true });
    const on = SITE.roads.filter(r => keloRoadActive(r)), off = SITE.roads.filter(r => !keloRoadActive(r));
    const segD = (p, pts) => { let b = Infinity; for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)); b = Math.min(b, Math.hypot(p.x - ax - dx * t, p.z - az - dz * t)); } return b; };
    const H = SITE.helipad, P = R.into, s = [];
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      for (let d = 0; d < L; d += 0.5) s.push({ x: a.x + (b.x - a.x) * d / L, z: a.z + (b.z - a.z) * d / L }); }
    s.push(P[P.length - 1]);
    // (on an active road: within its half width; else off-road)
    const onRoad = p => on.some(r => segD(p, r.pts) <= r.w / 2);
    let offRoad = 0, lastOn = -1, onOffOnly = 0, padMin = Infinity, inRail = 0;
    s.forEach((p, i) => {
      if (onRoad(p)) lastOn = i; else offRoad++;
      // (on an LA-off road and not on an active one; the old lane's last 20 units, by the lane start, are shared ground)
      if (!onRoad(p) && off.some(r => segD(p, r.pts) <= r.w / 2) && Math.hypot(p.x - P[P.length - 1].x, p.z - P[P.length - 1].z) > 20) onOffOnly++;
      padMin = Math.min(padMin, Math.hypot(p.x - H.x, p.z - H.z));
    });
    // the connector: the samples after the last one on a road
    const conn = s.slice(lastOn + 1);
    // tightest bend along the whole way (three points 3 units apart)
    let rMin = Infinity;
    for (let i = 6; i < s.length - 6; i += 1) { const a = s[i - 6], b = s[i], c = s[i + 6];
      const ab = Math.hypot(b.x - a.x, b.z - a.z), bc = Math.hypot(c.x - b.x, c.z - b.z), ca = Math.hypot(a.x - c.x, a.z - c.z);
      const ar = Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) / 2; if (ar > 1e-6) rMin = Math.min(rMin, ab * bc * ca / (4 * ar)); }
    // the rig's height over the rail (deck centre) and on the east ramp halfway down
    farmHaulV.truck = { position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { set() {} } };
    farmHaulV.trailer = { position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } }, rotation: { set() {} } };
    let sDeck = 0, acc = 0;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], L = Math.hypot(b.x - a.x, b.z - a.z);
      if (a.z === -94 && b.z === -94 && a.x <= 116 && b.x >= 116) { sDeck = acc + (116 - a.x); break; } acc += L; }
    farmHaulPlace(P, sDeck, false);
    const deckY = farmHaulV.truck.position.y;
    const end = P[P.length - 1], lane0 = farmLanePoints()[0];
    return JSON.stringify({ first: P[0], end, lane0, n: s.length, offRoad, onOffOnly, connLen: conn.length * 0.5, padMin, rMin, deckY: sDeck ? deckY : null,
      top: RAIL_BRIDGE.top, outRev: JSON.stringify(R.out) === JSON.stringify(R.into.slice().reverse()) });
  })()`));
}

describe('farm haul, west site, LA expansion on', () => {
  const r = measure(true);
  it('ends at the lane start and comes off Bridge Lane', () => {
    assert.ok(!r.none, 'has a road');
    assert.deepEqual([r.end.x, r.end.z], r.lane0);
    assert.deepEqual([r.first.x, r.first.z], [4, -106], JSON.stringify(r.first));
  });
  it('keeps to LA roads (no LA-off road, so not Helipad Lane over the rail) except the link-to-lane connector', () => {
    assert.equal(r.onOffOnly, 0, JSON.stringify(r));
    assert.ok(r.connLen < 125, 'only the connector is off a road: ' + r.connLen);
    assert.equal(r.offRoad * 0.5, r.connLen, 'every off-road sample is the connector at the end');
  });
  it('clear of the helipad pad (r 7.5) by the rig\'s half width and more', () => {
    assert.ok(r.padMin >= 12, String(r.padMin));
  });
  it('no bend tighter than 12 m (19 units) at the centre line', () => {
    assert.ok(r.rMin >= 19, String(r.rMin));
  });
  it('rides on the bridge deck over the rail, not through it', () => {
    assert.ok(r.deckY !== null, 'crosses the deck ' + JSON.stringify(r));
    assert.ok(Math.abs(r.deckY - r.top) < 0.01, JSON.stringify(r));
  });
  it('leaves the same way back', () => {
    assert.equal(r.outRev, true);
  });
});

describe('farm haul, west site, LA expansion off', () => {
  it('still Helipad Lane', () => {
    const r = measure(false);
    assert.deepEqual([r.first.x, r.first.z], [106, -106]);
    assert.equal(r.offRoad, 0);
    assert.equal(r.onOffOnly, 0);
  });
});
