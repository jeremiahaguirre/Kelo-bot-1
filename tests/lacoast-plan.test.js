'use strict';

// The L-102 coast checked on the real plans (js/lamap.js, js/lacity.js, js/laboulevard.js, js/lapier.js, js/lacoast.js,
// js/lalook.js loaded together, as the LA bundle has them): the beach walk's slabs, its links and the props round it,
// the pier's real footprint, the promenade's flags
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { createGameContext, runInCtx, loadScript } = require('./harness');

function laCtx() {
  const ctx = createGameContext([]);
  runInCtx(ctx, 'var LA_ACTIVITIES = [], LA_U = 1.6;');
  for (const f of ['lamap', 'lacity', 'lamotors', 'laboulevard', 'lapier', 'lacoast', 'lalook']) loadScript(ctx, `js/${f}.js`);
  // the pier as the world keeps it (W.pier), from its real layout and ramp
  runInCtx(ctx, 'var PIER = laPierRecord(laPierPlan(), laPierRampPlan()), FOOT = laPierFootprint({ pier: PIER }), BW = laBeachWalkPlan();');
  return ctx;
}

describe('LA beach walk (L-102) on the real plan', () => {
  const ctx = laCtx();

  it('is 3 m wide, its links 2 m', () => {
    const r = runInCtx(ctx, '({ w: BW.w / 1.6, lw: BW.lw / 1.6 })');
    assert.ok(Math.abs(r.w - 3) < 1e-9 && Math.abs(r.lw - 2) < 1e-9, JSON.stringify(r));
  });

  it('each slab lies on the sand: its top at both ends 0.09 above it, within 0.02 of where he walks (0.1 above)', () => {
    // (the slab's own pose through three's YXZ rotation, as the scene turns it)
    const THREE = require(path.join(__dirname, '..', 'node_modules', 'three', 'build', 'three.cjs'));
    const segs = runInCtx(ctx, `(() => { const out = [];
      BW.runs.forEach(r => { for (let i = 1; i < r.length; i++) out.push([r[i - 1], r[i]]); });
      BW.links.forEach(l => out.push(l));
      return out.map(([a, b]) => { const ya = laGroundLocal(a.x, a.z), yb = laGroundLocal(b.x, b.z); return { ya, yb, P: laWalkSlabPose(a, b, ya, yb) }; });
    })()`);
    let worst = 0, n = 0;
    for (const { ya, yb, P } of segs) {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(P.rx, P.ry, 0, 'YXZ'));
      // (the top's middle line, at the horizontal distance of each end: along the slab's slope)
      const s = (P.l / 2) / Math.cos(P.rx);
      for (const [k, y] of [[-1, ya], [1, yb]]) {
        const v = new THREE.Vector3(0, 0.05, k * s).applyQuaternion(q);
        worst = Math.max(worst, Math.abs(P.y + v.y - (y + 0.1)));
        n++;
      }
    }
    assert.ok(n > 100, `${n} ends`);
    assert.ok(worst <= 0.02, `worst ${worst.toFixed(3)}`);
  });

  it('never on or beside the turned pier: every run and link, all along (each 0.5 units), clear of its real footprint by its half width', () => {
    const r = runInCtx(ctx, `(() => { let bad = 0, n = 0;
      const along = (a, b, hw) => { const l = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(1, Math.ceil(l / 0.5));
        for (let i = 0; i <= k; i++) { n++; if (laInBoxes(FOOT, a.x + (b.x - a.x) * i / k, a.z + (b.z - a.z) * i / k, hw)) bad++; } };
      BW.runs.forEach(rr => { for (let i = 1; i < rr.length; i++) along(rr[i - 1], rr[i], BW.w / 2); });
      BW.links.forEach(([a, b]) => along(a, b, BW.lw / 2));
      return { bad, n }; })()`);
    assert.ok(r.n > 500, `${r.n}`);
    assert.equal(r.bad, 0);
  });

  it("its links end at the boardwalk's west edge: none on the boardwalk or across its bike path", () => {
    const r = runInCtx(ctx, `(() => { const pr = laPromenadePlan(), B = laBikePathPlan(pr);
      return { tops: BW.links.map(([, b]) => b.x - pr.x0), east: Math.max(...BW.links.map(([a, b]) => Math.max(a.x, b.x))), x0: pr.x0, bikeX0: B.x0 }; })()`);
    assert.ok(r.tops.every(d => Math.abs(d) < 1e-9), JSON.stringify(r.tops));
    assert.ok(r.east <= r.x0 + 1e-9 && r.east < r.bikeX0);
  });

  it('every prop (courts, towers, racks, umbrellas) clear of the walk and its links by a metre past its size, and off the pier', () => {
    const r = runInCtx(ctx, `(() => { const P = laBeachPropPlan(BW), bad = [];
      P.towers.concat(P.racks, P.umbrellas).forEach(q => { const g = laBeachWalkGap(BW, q.x, q.z) - q.r; if (g < LA_BEACH_PROP_GAP - 1e-9 || laInBoxes(FOOT, q.x, q.z, q.r)) bad.push([q.x, q.z, g]); });
      P.courts.forEach(ct => laCourtEdge(ct).forEach(q => { if (laBeachWalkGap(BW, q.x, q.z) < LA_BEACH_PROP_GAP - 1e-9 || laInBoxes(FOOT, q.x, q.z, 0)) bad.push([q.x, q.z]); }));
      return { bad, n: { towers: P.towers.length, racks: P.racks.length, umbrellas: P.umbrellas.length, courts: P.courts.length } }; })()`);
    assert.equal(r.bad.length, 0, JSON.stringify(r.bad));
    assert.ok(r.n.towers === 3 && r.n.racks === 2 && r.n.courts === 2 && r.n.umbrellas >= 10, JSON.stringify(r.n));
  });
});

describe('LA pier (L-102) on the real plan', () => {
  const ctx = laCtx();
  it("the far end's deck is out at sea: all four of its turned corners well west of the waterline", () => {
    const r = runInCtx(ctx, `(() => { const E = laPierEndPlan(PIER), d = E.deck;
      return [[d.x0, d.z0], [d.x1, d.z0], [d.x1, d.z1], [d.x0, d.z1]].map(([x, z]) => { const p = laPierPt({ x, z }); return laBeachEdge(p.z) - p.x; }); })()`);
    assert.ok(r.every(d => d > 50), JSON.stringify(r));
  });
});

describe('LA promenade flags', () => {
  const ctx = laCtx();
  it('stand on the boardwalk, off its bike path and out of every street', () => {
    const r = runInCtx(ctx, `(() => { const pr = laPromenadePlan(), B = laBikePathPlan(pr), S = laStreetsPlan();
      return laPromenadeFlagSpots(pr).map(q => ({ on: q.x > pr.x0 && q.x < pr.x1 && q.z > pr.z0 && q.z < pr.z1, offBike: q.x < B.x0 - 0.3,
        offStreet: !S.hs.some(h => q.x > h.a - LA_WALK_W && q.x < h.b && Math.abs(q.z - h.z) < LA_ROAD_HALF) && !S.vs.some(v => Math.abs(q.x - v.x) < LA_ROAD_HALF && q.z > v.a && q.z < v.b) })); })()`);
    assert.equal(r.length, 4);
    assert.ok(r.every(q => q.on && q.offBike && q.offStreet), JSON.stringify(r));
  });
});
