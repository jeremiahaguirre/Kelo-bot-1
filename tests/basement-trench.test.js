'use strict';
// The soil faces of a basement's cut (js/basements.js buildTrench) are made a few ms a frame before the cut opens, and
// each ground height is asked for once (in one go, asking up to 18 times a column, they held a frame for 75 ms).
// The faces are the same as before, point for point: __oldTrench is the code as it was on main fc909ab.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const OLD = `function __oldTrench(cut) {
      const { minX, maxX, backZ, frontZ, bottom, s } = cut;
      const ground = (x, z) => getIslandGroundHeight(x, z) + 0.02;
      const lower = z => Math.max(bottom, bottom + s * (z - frontZ));
      const zs = [];
      for (let z = backZ; z < frontZ + 40; z += 0.4) {
        zs.push(z);
        if (lower(z) > Math.max(ground(minX, z), ground(maxX, z), ground((minX + maxX) / 2, z)) + 0.3) break;
      }
      const xs = [];
      for (let x = minX; x < maxX; x += 0.5) xs.push(x);
      xs.push(maxX);
      const positions = [], colors = [], index = [];
      const soil = [[0, 0x4a2f17], [0.45, 0x6b4423], [1.6, 0x8a6a45], [3.2, 0x7d7464], [5.5, 0x5b5f66]];
      const col = new THREE.Color(), colB = new THREE.Color();
      const colourAt = depth => {
        let i = 0;
        while (i < soil.length - 1 && depth > soil[i + 1][0]) i++;
        const [d0, c0] = soil[i], [d1, c1] = soil[Math.min(soil.length - 1, i + 1)];
        const k = d1 > d0 ? Math.max(0, Math.min(1, (depth - d0) / (d1 - d0))) : 0;
        return col.setHex(c0).lerp(colB.setHex(c1), k);
      };
      // A grid face: rows go from fn(i, 0) to fn(i, 1), split so the colour bands show
      const face = (cols, fn) => {
        const rows = 8, start = positions.length / 3;
        for (let i = 0; i < cols; i++) {
          for (let j = 0; j <= rows; j++) {
            const p = fn(i, j / rows);
            positions.push(p.x, p.y, p.z);
            const c = colourAt(Math.max(0, ground(p.x, p.z) - p.y) + Math.sin(p.x * 3.1 + p.z * 2.3) * 0.08);
            colors.push(c.r, c.g, c.b);
          }
        }
        for (let i = 0; i < cols - 1; i++) {
          for (let j = 0; j < rows; j++) {
            const a = start + i * (rows + 1) + j, b = a + rows + 1;
            index.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }
      };
      const vert = (x, z, k) => { const lo = lower(z), hi = Math.max(lo, ground(x, z)); return { x, z, y: lo + (hi - lo) * k }; };
      face(zs.length, (i, k) => vert(minX, zs[i], k));
      face(zs.length, (i, k) => vert(maxX, zs[i], k));
      face(xs.length, (i, k) => vert(xs[i], backZ, k));
      // The floor of the cut, across from side to side
      face(zs.length, (i, k) => { const x = minX + (maxX - minX) * k, z = zs[i]; return { x, z, y: Math.min(lower(z), ground(x, z)) }; });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setIndex(index);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.userData.basementTrench = true;
      return mesh;
    }`;

function load() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/itemuse.js'], { THREE });
  loadScript(ctx, 'js/basements.js');
  runInCtx(ctx, OLD);
  runInCtx(ctx, `
    var __asked = new Map(), __n = 0;
    getIslandGroundHeight = (x, z) => { __n++; const k = x + ',' + z; __asked.set(k, (__asked.get(k) || 0) + 1); return Math.sin(x * 0.7) * 0.4 + Math.cos(z * 0.31) * 0.6 + x * z * 0.001; };
    var __site = { group: new THREE.Group(), w: 9, d: 7, cutFlat: 6 }; __site.group.position.set(12.3, 0.4, -21.7);
    siteScale = () => 1.15; levelFloorY = (s, l) => -4.2 * l;
    var __same = (a, b) => JSON.stringify([a.geometry.attributes.position.array, a.geometry.attributes.color.array, a.geometry.attributes.normal.array, a.geometry.index.array].map(v => Array.from(v))) === JSON.stringify([b.geometry.attributes.position.array, b.geometry.attributes.color.array, b.geometry.attributes.normal.array, b.geometry.index.array].map(v => Array.from(v)));
  `);
  return ctx;
}

describe('basement cut: the soil faces', () => {
  it('are the same as before, each height asked for once', () => {
    const ctx = load();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const out = [];
      for (const level of [1, 2, 3]) {
        const cut = earthCutBox(__site, level);
        __n = 0; __asked.clear(); const now = buildTrench(cut), n = __n, most = Math.max(...__asked.values());
        __n = 0; const was = __oldTrench(cut);
        out.push({ same: __same(now, was), points: now.geometry.attributes.position.count, n, most, old: __n });
      }
      return JSON.stringify(out);
    })()`));
    for (const c of r) { assert.ok(c.same && c.points > 500, JSON.stringify(r)); assert.equal(c.most, 1); assert.ok(c.n * 3 < c.old, JSON.stringify(c)); }
  });
  it('made ahead over several frames they are the same, and only used for that very cut', async () => {
    const ctx = load();
    runInCtx(ctx, `
      var __t = 0, __frames = 0, __warmed = 0;
      performance = { now: () => (__t += 1) };
      shaderWarmPause = async () => { __frames++; };
      shaderWarmModel = async () => { __warmed++; return []; };
      var __p = earthTrenchReady(__site, 2);`);
    await runInCtx(ctx, '__p');
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify({ frames: __frames, warmed: __warmed, same: __same(trenchReady.mesh, __oldTrench(earthCutBox(__site, 2))),
      key: trenchReady.key === trenchKey(earthCutBox(__site, 2)), other: trenchReady.key === trenchKey(earthCutBox(__site, 1)) })`));
    assert.ok(r.frames > 3, JSON.stringify(r));
    assert.deepEqual([r.warmed, r.same, r.key, r.other], [1, true, true, false]);
  });
});
