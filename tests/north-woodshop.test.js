'use strict';

// The woodshop on floor 3 of the north building (Jeremiah's floor plan, 2026-12-21; js/woodshop.js WOOD_FLOOR), at real
// size, 1.6 units a metre: each model against its published size, the registered footprint against the model, the room a
// sawyer needs, a way to walk to every machine, dust collection to each, and the lumber by the forklift to the rack.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadBundle } = require('./bundle-sandbox');

const ROOT = path.join(__dirname, '..'), IN = 0.0254, U = 1.6;
// published W x D x H, metres, in the maker's terms (tools/blender/workshop/wood_shop.py); est: none found
const REAL = {
  woodbandsaw: [30 * IN, 36 * IN, 77.75 * IN], drillpress: [19 * IN, 28.5 * IN, 65 * IN], routertable: [36 * IN, 24 * IN, null],
  sanders: [51 * IN, 26.5 * IN, 44 * IN], woodbench: [1.945, 0.74, 0.90], wooddust: [47 * IN, 30 * IN, 87 * IN]
};
async function glb(file) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const b = fs.readFileSync(path.join(ROOT, 'assets/models/workshop', file));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res, rej));
  g.scene.updateMatrixWorld(true);
  return { scene: g.scene, box: new THREE.Box3().setFromObject(g.scene, true) };
}

describe('the woodshop on north floor 3', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING, defs = northMachinesOn(3);
    const box = d => { const a = d.at.ry || 0, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), hx = (d.size.w * c + d.size.d * s) / 2, hz = (d.size.w * s + d.size.d * c) / 2;
      return { key: d.key, kind: d.kind, at: d.at, size: d.size, stand: machineStand(d), minX: d.at.x - hx, maxX: d.at.x + hx, minZ: d.at.z - hz, maxZ: d.at.z + hz }; };
    return JSON.stringify({ B: { w: B.w, d: B.d, floors: B.floors, aisles: B.aisles }, m: defs.map(box), cols: northBuildingColumns(), door: northStairGeom().door,
      files: Object.fromEntries([...Object.entries(WOOD_MILL), ...Object.entries(WOOD_FIT)].map(([k, v]) => [k, v.file])), runs: northWoodDuctRuns(), pd: northBuildingPD().filter(p => p.floor === 3),
      left: Object.values(WORKSHOP_MACHINES).filter(d => d.at && !d.building && d.floor === 3).map(d => d.kind), jobs: ['woodshop', 'woodturning'].map(k => WORKSHOP_MACHINES[k].building) });
  })()`));
  const by = k => r.m.find(q => q.key === k), wood = r.m.filter(q => q.kind === 'wood');

  it('all seventeen stand here, and only glass is left on the Workshop floor 3', () => {
    assert.equal(wood.length, 16);
    assert.ok(by('altmill'));
    assert.deepEqual([...new Set(r.left)].filter(k => k !== 'post'), ['glass']);   // (post: the Kevlar gloves on their stand, js/workgloves.js)
    assert.deepEqual(r.jobs, ['north', 'north']);
  });

  it('real size: every model within 5% of its published size, on the floor, and the footprint kept is the model\'s', async () => {
    for (const m of wood) {
      const file = r.files[m.key] || (m.key === 'woodlathe' ? 'wood-lathe.glb' : null);
      assert.ok(file, `${m.key} has a model`);
      const { box, scene } = await glb(file), w = box.max.x - box.min.x, h = box.max.y - box.min.y, d = box.max.z - box.min.z;
      if (m.key !== 'clamprack') assert.ok(Math.abs(box.min.y) < 0.005, `${m.key} on the floor: ${box.min.y}`);
      [[m.size.w, w], [m.size.h, h], [m.size.d, d]].forEach(([a, b], i) => assert.ok(Math.abs(a - b * U) <= 0.05 * b * U, `${m.key} ${'whd'[i]}: ${a} for ${(b * U).toFixed(3)}`));
      if (REAL[m.key]) [w, d, h].forEach((v, i) => { const q = REAL[m.key][i]; if (q) assert.ok(Math.abs(v - q) <= 0.05 * q, `${m.key} ${'wdh'[i]}: ${v.toFixed(3)} m for ${q.toFixed(3)}`); });
      const st = scene.getObjectByName('mark_stand');
      if (st) { const a = m.at.ry || 0, X = st.position.x * U, Z = st.position.z * U; assert.ok(Math.hypot(m.at.x + X * Math.cos(a) + Z * Math.sin(a) - m.stand.x, m.at.z - X * Math.sin(a) + Z * Math.cos(a) - m.stand.z) < 0.02, `${m.key} stand`); }
    }
  });

  it('inside the walls, off the aisles and the columns, 0.6 m or more to walk between any two', () => {
    wood.forEach(m => {
      assert.ok(m.minX >= -r.B.w / 2 + 0.3 && m.maxX <= r.B.w / 2 - 0.3 && m.minZ >= -r.B.d / 2 + 0.3 && m.maxZ <= r.B.d / 2 - 0.3, `${m.key} inside the walls ${JSON.stringify(m)}`);
      r.B.aisles.filter(a => a.key !== 'dock').forEach(a => assert.ok(m.maxX <= a.x - a.w / 2 - 0.5 || m.minX >= a.x + a.w / 2 + 0.5 || m.maxZ <= a.z - a.d / 2 - 0.5 || m.minZ >= a.z + a.d / 2 + 0.5, `${m.key} off the ${a.key} aisle`));
      r.cols.forEach(([x, z]) => assert.ok(Math.hypot(Math.max(m.minX - x, 0, x - m.maxX), Math.max(m.minZ - z, 0, z - m.maxZ)) > 0.18 + 0.3, `${m.key} off the column ${x},${z}`));
      assert.ok(m.size.h + 0.3 <= r.B.floors[3] - 0.3 - r.B.floors[2], `${m.key} under the deck`);
      r.m.filter(q => q.key !== m.key).forEach(q => assert.ok(Math.hypot(Math.max(m.minX - q.maxX, 0, q.minX - m.maxX), Math.max(m.minZ - q.maxZ, 0, q.minZ - m.maxZ)) >= 0.6 * U, `${m.key} to ${q.key}`));
    });
  });

  it('the feed: an 8 ft (2.44 m) board clear in and out of the saws and tables, 1 m at each side of the table saw, 1 m round the bench', () => {
    const hit = (z, not) => [...r.m.filter(q => !not.includes(q.key)), ...r.cols.map(([x, y]) => ({ key: 'column', minX: x - 0.18, maxX: x + 0.18, minZ: y - 0.18, maxZ: y + 0.18 }))]
      .filter(q => q.minX < z.x1 && q.maxX > z.x0 && q.minZ < z.z1 && q.maxZ > z.z0).map(q => q.key);
    const L = 2.44 * U, T = by('tablesaw');
    const zone = { x0: T.minX - U, x1: T.maxX + U, z0: T.minZ - L, z1: T.maxZ + L };
    assert.deepEqual(hit(zone, ['tablesaw']), []);
    // (the others feed along their own length: a 0.6 m wide lane either end of them)
    ['routertable', 'woodbandsaw', 'mitresaw'].forEach(k => { const m = by(k); assert.deepEqual(hit({ x0: m.at.x - 0.3 * U, x1: m.at.x + 0.3 * U, z0: m.minZ - L, z1: m.maxZ + L }, [k]), [], k); assert.ok(m.minZ - L > -r.B.d / 2 && m.maxZ + L < r.B.d / 2, k); });
    // (the jointer and the planer take the 3 ft boards of the shop's jobs)
    ['jointer', 'planer'].forEach(k => { const m = by(k); assert.deepEqual(hit({ x0: m.minX - 0.95 * U, x1: m.maxX + 0.95 * U, z0: m.at.z - 0.2, z1: m.at.z + 0.2 }, [k]), [], k); });
    const b = by('woodbench');
    assert.deepEqual(hit({ x0: b.minX - U, x1: b.maxX + U, z0: b.minZ - U, z1: b.maxZ + U }, ['woodbench']), []);
  });

  it('he can walk from the stair to every machine and on from each to the next', () => {
    const bad = JSON.parse(run(`(() => {
      const was = { g: wnBuilt.north, f: wnJobTrip.floor };
      wnBuilt.north = { position: { x: 0, y: 0, z: 0 }, scale: { x: 1 }, userData: {} }; wnJobTrip.floor = 3;
      const site = northBuildingSite(), out = [], keys = northMachinesOn(3).map(d => d.key);
      let at = northStairGeom().door;
      keys.forEach(k => { const s = machineStand(WORKSHOP_MACHINES[k]); if (!routeInsideOrNull(site, at, s)) out.push(k); at = s; });
      if (!routeInsideOrNull(site, at, northStairGeom().door)) out.push('back to the stair');
      wnBuilt.north = was.g; wnJobTrip.floor = was.f;
      return JSON.stringify(out);
    })()`));
    assert.deepEqual(bad, []);
  });

  it('dust collection: a pipe ends within 0.35 m of every machine that makes chips, over his head on the way', () => {
    ['jointer', 'planer', 'tablesaw', 'mitresaw', 'woodbandsaw', 'routertable', 'drillpress', 'woodlathe', 'sanders', 'altmill'].forEach(k => {
      const q = r.runs.find(x => x.key === k), m = by(k), [x, y, z] = q.pts[q.pts.length - 1];
      const top = k === 'altmill' ? 1.88 * U : m.size.h;   // (its size is the table's: the hose hangs on the boom of its gantry, 1.88 m, tools/blender/workshop/machines/marks.json)
      assert.ok(Math.hypot(Math.max(m.minX - x, 0, x - m.maxX), Math.max(m.minZ - z, 0, z - m.maxZ)) < 0.35 * U && y < top + 0.3, `${k}: ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
      q.pts.slice(0, -1).forEach(p => assert.ok(p[1] > 3 * U && p[1] < r.B.floors[3] - r.B.floors[2] - 0.45, `${k} main at ${p[1]}`));
      // (its drop stands in no column and in no other machine)
      r.cols.forEach(([cx, cz]) => assert.ok(Math.hypot(cx - x, cz - z) > 0.3, `${k} drop in a column`));
      r.m.filter(o => o.key !== k).forEach(o => assert.ok(!(x > o.minX && x < o.maxX && z > o.minZ && z < o.maxZ), `${k} drop in ${o.key}`));
    });
  });

  it('a stack of lumber goes up by the forklift; a bowl blank, a box and a side table by hand; a dining table down by the forklift', () => {
    const q = JSON.parse(run(`JSON.stringify({ lumber: wsHeavySupply('roughLumber'), blank: wsHeavySupply('bowlBlank'), pd: wsHeavyPD('woodshop'), box: wsHeavyMade(WORKSHOP_MACHINES.woodshop, { make: 'dovetail box' }),
      side: wsHeavyMade(WORKSHOP_MACHINES.woodshop, { product: 'A handmade maple side table' }), dining: wsHeavyMade(WORKSHOP_MACHINES.woodshop, { product: 'A handmade oak dining table' }) })`));
    assert.deepEqual([q.lumber, q.blank, q.box, q.side, q.dining], [true, false, false, false, true]);
    assert.equal(q.pd.machine, 'lumberrack');
    const P = { minX: q.pd.x - 0.96, maxX: q.pd.x + 0.96, minZ: q.pd.z - 0.8, maxZ: q.pd.z + 0.8 };
    r.m.forEach(m => assert.ok(Math.hypot(Math.max(P.minX - m.maxX, 0, m.minX - P.maxX), Math.max(P.minZ - m.maxZ, 0, m.minZ - P.maxZ)) >= 0.5, `pallet to ${m.key}`));
    // (he takes boards off the rack beside the pallet, not through it)
    const s = by('lumberrack').stand;
    assert.ok(Math.hypot(Math.max(P.minX - s.x, 0, s.x - P.maxX), Math.max(P.minZ - s.z, 0, s.z - P.maxZ)) > 0.4, 'his spot clear of the pallet');
  });

  it('an old save\'s half-done sanding goes on at its new place in the job, once', () => {
    const q = JSON.parse(run(`(() => { const was = state.workshop;
      state.workshop = { cycles: [{ key: 'woodshop', stopKey: 'sanders', stopIdx: 7, floor: 3 }, { key: 'woodturning', stopKey: 'woodlathe', stopIdx: 0 }] };
      const n = [northWoodMigrateSave(), northWoodMigrateSave()], c = state.workshop.cycles, st = WORKSHOP_MACHINES.woodshop.plan({ make: 'box' }).stops;
      state.workshop = was; return JSON.stringify({ n, idx: c.map(o => o.stopIdx), at: st[6].key }); })()`));
    assert.deepEqual(q, { n: [1, 0], idx: [6, 0], at: 'sanders' });
  });
});
