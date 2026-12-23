'use strict';

// No grass on the farm's gravel: the grass tufts and meadow flowers (js/realism.js grassBlockedAt, also used by
// js/scatter.js) keep off the farm lane and the tracks inside the fence, measured along every drawn segment on
// both sites, and the lay is redone as the lane is laid (the signature changes with its progress).
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

function cut(file, from, to) {
  const s = fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8');
  const a = s.indexOf(from), b = s.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `${file}: ${from}`);
  return s.slice(a, b);
}
function ctxFor(site, lane) {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/worldclock.js', 'js/seasons.js', 'js/agenda.js', 'js/farmdata.js', 'js/farmland.js', 'js/farmmodels.js', 'js/farm.js'],
    { findPath: (a, b) => [{ x: b.x, z: b.z }], segmentClear: () => true, worldObstacles: [], obstacleProbe: () => ({ d: 99 }), KELO_RADIUS: 0.6, currentPathPartial: false });
  runInCtx(ctx, `globalThis.getAnalyticalGroundHeight = () => 0; var grassState = { floors: [], near: [] };
    state.farm = farmDefaultState(); state.farm.site = { ...FARM_SITE_CANDIDATES[${site}] }; state.farm.land.lane = ${lane};`);
  runInCtx(ctx, cut('realism.js', '// --- Bare soil:', 'function updateGrassTufts('));
  return ctx;
}
// samples on each segment's centre line and 0.2 m inside each edge, and 1.5 m outside each edge
function samples(ctx) {
  return JSON.parse(runInCtx(ctx, `(() => {
    const on = [], off = [];
    farmGravelSegs().forEach(([ax, az, bx, bz, w]) => {
      const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len, nx = -uz, nz = ux;
      for (let s = 0.5; s < len - 0.5; s += 2) {
        const x = ax + ux * s, z = az + uz * s;
        for (const o of [0, w / 2 - 0.2 * FARM_U, -(w / 2 - 0.2 * FARM_U)]) on.push(grassBlockedAt(x + nx * o, z + nz * o));
        for (const o of [w / 2 + 1.5 * FARM_U, -(w / 2 + 1.5 * FARM_U)]) { const px = x + nx * o, pz = z + nz * o;
          if (!farmGravelAt(px, pz, 0.5) && !farmOnRoad(px, pz)) off.push(grassBlockedAt(px, pz)); }
      }
    });
    return JSON.stringify({ on: on.length, onBlocked: on.filter(Boolean).length, off: off.length, offBlocked: off.filter(Boolean).length });
  })()`));
}

describe('no grass on the farm lane and tracks', () => {
  for (const [site, name] of [[0, 'east'], [1, 'west']]) {
    it(`${name} site: every sample on the gravel is bare, the verge beside it keeps grass`, () => {
      const r = samples(ctxFor(site, 1));
      assert.ok(r.on > 100, `samples on the gravel: ${r.on}`);
      assert.equal(r.onBlocked, r.on, `grass on the gravel at ${r.on - r.onBlocked} of ${r.on} samples`);
      assert.ok(r.off > 20, `samples beside it: ${r.off}`);
      assert.equal(r.offBlocked, 0, `grass kept off the verge at ${r.offBlocked} of ${r.off} samples`);
    });
  }
  it('a lane only part laid is bare only where laid, and the grass is laid again as it grows', () => {
    const ctx = ctxFor(0, 0.5);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const P = farmLanePoints(), end = P[P.length - 1], start = P[0];
      const sig0 = bareSoilSignature(), a = grassBlockedAt(start[0], start[1]), b = grassBlockedAt(end[0], end[1]);
      state.farm.land.lane = 1;
      return JSON.stringify({ a, b, b2: grassBlockedAt(end[0], end[1]), changed: bareSoilSignature() !== sig0 });
    })()`));
    assert.equal(r.a, true, 'the laid end of the lane is bare');
    assert.equal(r.b, false, 'the far end, not laid yet, keeps its grass');
    assert.equal(r.b2, true, 'bare once laid');
    assert.equal(r.changed, true, 'the grass signature changes as the lane is laid');
  });
});

describe('the lane begins as wide as the road it leaves, and stubble grows no wild flowers (BUG-285)', () => {
  it('8 u wide at Farm Road\'s end, its own 4.8 at the gate; the grass keeps off both', () => {
    const ctx = ctxFor(0, 1), r = JSON.parse(runInCtx(ctx, `(() => { globalThis.KELO_ROADS = SITE.roads; farmGravelCache.key = '';
      const [ax, az, bx, bz, w, m] = farmGravelSegs()[0], len = Math.hypot(bx - ax, bz - az), road = SITE.roads.find(q => q.id === 'farm_road');
      return JSON.stringify({ road: road.w, from: m && farmGravelHalf(w, m, 0) * 2, to: farmGravelHalf(w, m, len) * 2, on: farmGravelAt(ax + m.nx * 3.8, az + m.nz * 3.8, 0), off: farmGravelAt(bx + m.nx * 3.8, bz + m.nz * 3.8, 0) }); })()`));
    assert.deepEqual([r.from, r.to, r.on], [r.road, 4.8, true]);
  });
  it('a harvested field is bare to the grass, sod is not', () => {
    const ctx = ctxFor(0, 1), at = soil => runInCtx(ctx, `state.farm.fields = [{ ...farmNewField('f1', 'South field', farmFieldRect(FARM_FIELDS_LAYOUT[0])), soil: '${soil}' }]; bareSoilAt(500, -60)`);
    assert.equal(at('stubble'), true); assert.equal(at('sod'), false);
  });
});
