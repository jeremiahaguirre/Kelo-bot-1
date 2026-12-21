'use strict';

// The north building's NW stair (floors 1 to 4, js/workshopnorth.js northStairGeom/northStairPath): real sizes
// (1.6 units to the metre), clear of the lift shaft, columns and machines, and Kelo's walk up from floor 1 to
// floor 4 and back down: on the treads, never through a deck or under a slab with less than 2.0 m of headroom.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { loadBundle } = require('./bundle-sandbox');

const M = 1.6;
describe('north building stair (real size, walked up and down)', () => {
  const { run } = loadBundle();
  const r = JSON.parse(run(`(() => {
    const B = NORTH_BUILDING;
    return JSON.stringify({ B: { w: B.w, d: B.d, floors: B.floors, lift: B.lift, stair: B.stair }, G: northStairGeom(),
      up: northStairPath(1, 4), down: northStairPath(4, 1), one: northStairPath(2, 3), circles: northStairCircles(),
      cols: northBuildingColumns(),
      machines: northMachinesOn().map(d => ({ key: d.key, floor: d.floor, circles: machineCircles(d) })) });
  })()`));
  const { G, B } = r;

  it('two 1.1 m flights a storey on risers of about 0.222 m, 0.28 m treads, 1.1 m landings, inside the building', () => {
    assert.equal(G.storeys.length, 3);
    G.storeys.forEach(st => {
      assert.ok(Math.abs(st.y0 + 2 * st.n * st.riser - st.y1) < 1e-9, 'the risers make the storey');
      assert.ok(st.riser / M >= 0.215 && st.riser / M <= 0.225, `riser ${(st.riser / M).toFixed(3)} m`);
      assert.ok(st.half - G.z0 >= G.land - 1e-9, `half landing ${((st.half - G.z0) / M).toFixed(2)} m`);
    });
    assert.ok(Math.abs(G.tread - 0.28 * M) < 1e-9 && Math.abs(G.fw - 1.1 * M) < 1e-9 && Math.abs(G.land - 1.1 * M) < 1e-9);
    assert.ok(2 * G.fw <= G.x1 - G.x0, 'two flights side by side');
    assert.ok(G.x0 >= -B.w / 2 + 0.1 && G.z1 <= B.d / 2 - 0.3, 'inside the walls');
    const L = B.lift;
    assert.ok(G.z0 >= L.z + L.d / 2 + 0.2, 'south of the lift shaft and its wall');
  });

  it('clear of the columns and of every machine on every floor; its door spot is free to walk to', () => {
    r.cols.forEach(([x, z]) => assert.ok(x > G.x1 + 0.5 || z > G.z1 + 0.5, `column ${x},${z}`));
    r.machines.forEach(m => m.circles.forEach(c => {
      const dx = Math.max(G.x0 - c.x, 0, c.x - G.x1), dz = Math.max(G.z0 - c.z, 0, c.z - G.z1);
      assert.ok(Math.hypot(dx, dz) >= c.r + 0.3, `${m.key} on floor ${m.floor} at the stair`);
      assert.ok(Math.hypot(c.x - G.door.x, c.z - G.door.z) >= c.r + 0.4, `${m.key} on floor ${m.floor} at the stair's door spot`);
    }));
    r.circles.forEach(c => assert.ok(Math.hypot(c.x - G.door.x, c.z - G.door.z) >= c.r + 0.5, 'door spot clear of the stair sides'));
  });

  // a walk, sampled every 0.1 units along it
  const sample = pts => { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y) / 0.1)); for (let k = 0; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n, y: a.y + (b.y - a.y) * k / n }); } return out; };
  const inWell = p => p.x > G.x0 && p.x < G.x1 && p.z > G.z0 && p.z < G.landZ;
  // the tread top under a point on a flight (null off the flights)
  const treadTop = p => {
    for (const st of G.storeys) {
      const yh = st.y0 + st.n * st.riser;
      if (p.z <= G.landZ && p.z >= st.half && Math.abs(p.x - G.westX) < G.fw / 2 && p.y >= st.y0 - 1e-6 && p.y <= yh + 1e-6) return st.y0 + Math.min(st.n, Math.ceil((G.landZ - p.z) / G.tread)) * st.riser;
      if (p.z <= G.landZ && p.z >= st.half && Math.abs(p.x - G.eastX) < G.fw / 2 && p.y >= yh - 1e-6 && p.y <= st.y1 + 1e-6) return yh + Math.min(st.n, Math.ceil((p.z - st.half) / G.tread)) * st.riser;
    }
    return null;
  };

  it('Kelo walks up from floor 1 to floor 4: from door to door, always climbing, his feet on the treads', () => {
    const up = r.up;
    assert.equal(up[0].y, B.floors[0]);
    assert.equal(up[up.length - 1].y, B.floors[3]);
    assert.deepEqual([up[0].x, up[0].z], [G.door.x, G.door.z]);
    for (let i = 1; i < up.length; i++) assert.ok(up[i].y >= up[i - 1].y - 1e-9, `step ${i} goes down`);
    sample(up).forEach(p => {
      const t = treadTop(p);
      if (t !== null) assert.ok(Math.abs(p.y - t) <= Math.max(...G.storeys.map(st => st.riser)) / 2 + 1e-6, `foot ${p.y.toFixed(2)} vs tread ${t.toFixed(2)} at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
      // (off the flights: on a floor's landing or the half landing, within half a riser where he steps on)
      else if (!inWell(p)) assert.ok(B.floors.some(f => Math.abs(p.y - f) <= Math.max(...G.storeys.map(st => st.riser)) / 2 + 1e-6), `off the flights at a floor: ${JSON.stringify(p)}`);
      else assert.ok(G.storeys.some(st => Math.abs(p.y - (st.y0 + st.n * st.riser)) <= st.riser / 2 + 1e-6), `on the half landing: ${JSON.stringify(p)}`);
    });
  });

  it('he never goes through a deck and has 2.0 m of headroom all the way', () => {
    const slabs = p => {
      const out = [];
      B.floors.slice(1).forEach(f => {
        const inShaft = Math.abs(p.x - B.lift.x) < B.lift.w / 2 && Math.abs(p.z - B.lift.z) < B.lift.d / 2;
        if (!inWell(p) && !inShaft) out.push([f - 0.3, f]);
      });
      G.storeys.forEach(st => { const yh = st.y0 + st.n * st.riser; if (p.x > G.x0 && p.x < G.x1 && p.z > G.z0 && p.z < st.half) out.push([yh - 0.2, yh]); });
      return out;
    };
    [...sample(r.up), ...sample(r.down)].forEach(p => slabs(p).forEach(([b, t]) => {
      // (stepping onto a landing he is at most half a riser under its top, the tread line's error)
      assert.ok(!(p.y > b + 1e-6 && p.y < t - Math.max(...G.storeys.map(st => st.riser)) / 2 - 1e-6), `inside a slab at ${JSON.stringify(p)}`);
      if (b > p.y) assert.ok(b - p.y >= 2.0 * M, `headroom ${((b - p.y) / M).toFixed(2)} m at ${p.x.toFixed(2)},${p.z.toFixed(2)},${p.y.toFixed(2)}`);
    }));
  });

  it('and back down from floor 4 to floor 1 by the same treads; one floor at a time works too', () => {
    assert.deepEqual(r.down.map(p => [p.x, p.z, p.y]), [...r.up].reverse().map(p => [p.x, p.z, p.y]));
    assert.equal(r.one[0].y, B.floors[1]);
    assert.equal(r.one[r.one.length - 1].y, B.floors[2]);
  });
});
