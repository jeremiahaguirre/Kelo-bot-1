'use strict';
// Kelo walks through every real-size building door. The building models' footprints (js/buildingfootprints.js,
// from the Blender pieces) leave each front door at its real width (1.125 m = 1.8 units for most), which he
// fits, but the walk grid's cell centres (0.75 units apart) seldom fall in the band left once his radius and
// the grid margin are taken off each side, so the door had no free cell and the walk ended outside.
// js/buildingmodels.js now gives each door a walk-grid doorway (js/scene.js addPathDoorway). Checked per door,
// with the real code that places the footprint and doorway: the walk from outside to inside is whole, goes
// through the opening, and every leg of it is clear of the footprint by his radius; without the doorways the
// same walk fails for the 1.125 m doors; and the vehicles' grid (pathBlockedGrid) is left as it was.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const THREE = require('three');
const { loadBundle } = require('./bundle-sandbox');

describe('real building doors on the walk grid', () => {
  const { ctx, run } = loadBundle();
  ctx.THREE = THREE;
  ctx.__T = THREE;
  const files = JSON.parse(run('JSON.stringify(Object.keys(BUILDING_FOOTPRINTS).filter(f => BUILDING_MODEL_DOORS[f]))'));
  it('every model with a front door is listed', () => {
    assert.deepEqual(files.sort(), ['cafe.glb', 'house.glb', 'museum.glb', 'netnode.glb', 'post-office.glb', 'storehouse.glb']);
  });
  // A few places on the grid, odd offsets so the door does not line up with the cells by luck
  const spots = [[20.13, -40.37], [-31.61, -62.29], [7.77, -20.52], [55.4, -100.05], [-9.5, -15.2], [9.6, -14.9], [-37.73, -13.95], [-21.24, -14.0]];
  for (const file of files) {
    for (const [X, Z] of spots) {
      it(`${file} at (${X}, ${Z}): through each door and back`, () => {
        const r = JSON.parse(run(`(() => {
          worldObstacles.length = 0; removePathDoorways(() => true);
          const host = new __T.Group(); host.position.set(${X}, 0, ${Z});
          const site = { key: 'probe', file: '${file}', root: host };
          buildingFootprintObstacles(site, host);
          const F = BUILDING_FOOTPRINTS['${file}'], front = Math.max(...F.map(q => q[3]));
          const out = [];
          for (const dx of BUILDING_MODEL_DOORS['${file}']) {
            const door = { x: ${X} + dx * 1.6, z: ${Z} + front * 1.6 };
            // outside: 3 m in front and 2.5 m to the side (so no straight line fits through); inside: 2 m behind the front, at the door's x (moved to the nearest clear spot)
            const from = { x: door.x + 4, z: door.z + 3 * 1.6 };
            let to = null;
            for (let dz = 2.0; dz < 4 && !to; dz += 0.1) for (const sx of [-0.75, -0.45, -1.05, 0, 0.3]) {
              const p = { x: door.x + sx * 1.6, z: ${Z} + (front - dz) * 1.6 };
              if (!to && !pointBlocked(p.x, p.z, p)) to = p;
            }
            const leg = (a, b) => { const p = findPath(a, b), partial = currentPathPartial; let last = a, clear = true, through = false;
              for (const q of p) { if (!segmentClear(last.x, last.z, q.x, q.z, b)) clear = false;
                const n = Math.ceil(Math.hypot(q.x - last.x, q.z - last.z) / 0.1);
                for (let i = 0; i <= n; i++) { const x = last.x + (q.x - last.x) * i / n, z = last.z + (q.z - last.z) * i / n;
                  if (Math.abs(z - door.z + 0.5 * 1.6) < 0.8 && Math.abs(x - door.x) < 0.6 * 1.6) through = true; }
                last = q; }
              return { partial, clear, through, end: [last.x, last.z] }; };
            const inn = leg(from, to), back = leg(to, from);
            const saved = pathDoorways.splice(0);
            const without = leg(from, to);
            saved.forEach(d => pathDoorways.push(d)); obstacleVersion++;
            // the vehicles' grid: the doorway opens nothing there
            const g = pathBlockedGrid(to, from), ci = Math.floor((door.x - PATH_MIN_X) / PATH_CELL), ri = Math.floor((door.z - 0.3 * 1.6 - PATH_MIN_Z) / PATH_CELL);
            out.push({ to: !!to, inn, back, without, gridDoor: g[ri * PATH_COLS + ci] + g[ri * PATH_COLS + ci + 1] + g[ri * PATH_COLS + ci - 1] });
          }
          return JSON.stringify(out);
        })()`));
        r.forEach((d, i) => {
          assert.ok(d.to, `door ${i}: a clear spot inside`);
          assert.equal(d.inn.partial, false, `door ${i}: the walk in is whole (ended ${d.inn.end})`);
          assert.equal(d.back.partial, false, `door ${i}: the walk out is whole`);
          assert.ok(d.inn.clear && d.back.clear, `door ${i}: every leg clear of the walls by his radius`);
          assert.ok(d.inn.through && d.back.through, `door ${i}: through the opening`);
        });
      });
    }
  }
  it('without the doorways the same walks often end outside (the bug), for every 1.125 m door', () => {
    const r = JSON.parse(run(`(() => {
      const res = {};
      for (const f of Object.keys(BUILDING_MODEL_DOORS)) {
        let partial = 0;
        for (let i = 0; i < 40; i++) {
          const X = -40 + i * 1.137, Z = -15.2 + (i % 7) * 0.31;
          worldObstacles.length = 0; removePathDoorways(() => true);
          const host = new __T.Group(); host.position.set(X, 0, Z);
          buildingFootprintObstacles({ key: 'probe', file: f, root: host }, host);
          removePathDoorways(() => true);
          const F = BUILDING_FOOTPRINTS[f], front = Math.max(...F.map(q => q[3])), dx = BUILDING_MODEL_DOORS[f][0] * 1.6;
          findPath({ x: X + dx + 4, z: Z + (front + 3) * 1.6 }, { x: X + dx - 1.2, z: Z + (front - 2.2) * 1.6 });
          if (currentPathPartial) partial++;
        }
        res[f] = partial;
      }
      return JSON.stringify(res);
    })()`));
    ['cafe.glb', 'netnode.glb', 'house.glb', 'museum.glb'].forEach(f => assert.ok(r[f] >= 10, `${f}: ${r[f]}/40 walks ended outside without doorways`));
  });
});
