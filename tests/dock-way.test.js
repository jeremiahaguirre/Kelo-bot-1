'use strict';
// js/vehicles.js, js/scene.js, js/solid.js: the way from the beach onto the dock, and where he rows.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const { run } = loadBundle();
describe('the boards from the beach to the dock', () => {
  it('begin on dry ground and rise without a step to the deck, no steeper than 15 degrees', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; const W = DOCK_WAY, D = DOCK_DECK, ys = []; for (let z = W.z0; z <= D.z0 + 0.2; z += 0.1) ys.push(dockDeckTopAt(D.x, z));
      return JSON.stringify({ ys, ground: getAnalyticalGroundHeight(D.x, W.z0), before: keloFloorAt(D.x, W.z0 - 0.05), water: WATER_LEVEL, beside: dockDeckTopAt(D.x + W.half + 0.1, 11) }); })()`));
    assert.ok(r.ground > r.water + 0.1, 'its foot is dry: ' + r.ground);
    assert.ok(r.ys[0] - r.before >= 0 && r.ys[0] - r.before < 0.1, 'onto it: ' + (r.ys[0] - r.before));
    for (let i = 1; i < r.ys.length; i++) { const up = (r.ys[i] - r.ys[i - 1]) / 0.1; assert.ok(up >= -1e-9 && up < Math.tan(15 * Math.PI / 180), 'at ' + i + ': ' + up); }
    assert.equal(r.beside, null);
  });
  it('his way onto the dock leads over them, not through the water and up its side', () => {
    const r = JSON.parse(run(`(() => { dockGroup = {}; worldObstacles = []; const to = { x: 2.2, z: DOCK_DECK.z1 - 0.52 }, out = [];
      for (const from of [{ x: 14, z: 4 }, { x: -9, z: 5 }]) { const way = [from, ...findPath(from, to)]; let deep = 0, end = way[way.length - 1];
        for (let i = 1; i < way.length; i++) for (let k = 0; k <= 40; k++) { const x = way[i - 1].x + (way[i].x - way[i - 1].x) * k / 40, z = way[i - 1].z + (way[i].z - way[i - 1].z) * k / 40; if (dockDeckTopAt(x, z) === null) deep = Math.max(deep, WATER_LEVEL - getAnalyticalGroundHeight(x, z)); }
        out.push([deep, Math.hypot(end.x - to.x, end.z - to.z)]); } return JSON.stringify(out); })()`));
    for (const [deep, off] of r) { assert.ok(deep < 0.2, 'wades ' + deep); assert.ok(off < 0.5, 'ends ' + off + ' u short'); }
  });
});
describe('where he rows', () => {
  const next = (from, to, things) => JSON.parse(run(`JSON.stringify(boatRoundPoint(${JSON.stringify(from)}, ${JSON.stringify(to)}, ${JSON.stringify(things)}, () => true))`));
  const buoy = { x0: -14.4, x1: -13.6, z0: 23.6, z1: 24.4 }, wide = { x0: 0, x1: 12, z0: 26, z1: 28 };
  it('straight on with nothing in the way, round a buoy or Ogopogo, and there all the same', () => {
    assert.deepEqual(next({ x: 0, z: 20 }, { x: -20, z: 20 }, [buoy]), { x: -20, z: 20 });
    for (const [from, to, t] of [[{ x: -2, z: 22 }, { x: -22, z: 26 }, buoy], [{ x: -13.9, z: 12 }, { x: -13.9, z: 36 }, buoy], [{ x: 3, z: 19 }, { x: 8, z: 36 }, wide]]) {
      let p = { ...from }, least = 99, n = 0;
      for (; n < 2000 && Math.hypot(p.x - to.x, p.z - to.z) > 0.2; n++) { const q = next(p, to, [t]), L = Math.hypot(q.x - p.x, q.z - p.z) || 1, d = Math.min(0.1, L); p = { x: p.x + (q.x - p.x) / L * d, z: p.z + (q.z - p.z) / L * d }; least = Math.min(least, Math.hypot(Math.max(t.x0 - p.x, 0, p.x - t.x1), Math.max(t.z0 - p.z, 0, p.z - t.z1))); }
      assert.ok(n < 2000, 'there'); assert.ok(least > 3.2, 'clear of it by ' + least);
    }
  });
  it('the dock beside his berth is nothing to go round', () => assert.deepEqual(next({ x: 2.2, z: 16.4 }, { x: -12, z: 23 }, [{ x0: -2.1, x1: 6.3, z0: 13, z1: 14.9 }]), { x: -12, z: 23 }));
});
