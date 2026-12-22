'use strict';
// Kelo's soles stand on what is drawn (Jeremiah, 2026-12-15: his feet sank into the ground; GEMINI.md
// Blender rule 3: the gap must be about 0). Measured on the old code: on every road and path his floor
// was the bare ground under them, on average 3.7 cm (0.059 units) below the drawn asphalt, paint, gravel
// and pavers, and 13 cm (0.21 units) below a curb top. Now his root (js/scene.js keloFloorAt) and each
// foot (js/kelo-ik.js keloIkGroundAt) use the road mesh's own top (js/roads.js roadSurfaceTopAt).
// The reference here is independent: a three.js raycast straight down onto the drawn road mesh.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

describe('Kelo\'s soles on the drawn surface', () => {
  [['', 'classic'], ['?keloadult=1', 'adult']].forEach(([search, name]) => it(`${name}: standing, his lowest sole is exactly at his root (the floor he stands on)`, () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
    runInCtx(ctx, CANVAS);
    ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-clips.js'].forEach(f => loadScript(ctx, f));
    runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true })`);
    const r = JSON.parse(runInCtx(ctx, `(() => {
      keloGroup.position.set(3, 1.25, -7); keloGroup.updateMatrixWorld(true);
      const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
      const low = f => { const b = new THREE.Box3(); f.traverse(o => { if (o.isMesh && shown(o)) b.expandByObject(o); }); return b.min.y - 1.25; };
      const all = new THREE.Box3(); keloGroup.traverse(o => { if (o.isMesh && shown(o)) all.expandByObject(o); });
      return JSON.stringify({ L: low(keloLeftFoot), R: low(keloRightFoot), body: all.min.y - 1.25, ik: KELO_LEG_Y - KELO_THIGH - KELO_SHIN, ankle: keloLeftFoot.getWorldPosition(new THREE.Vector3()).y - 1.25 });
    })()`));
    for (const k of ['L', 'R', 'body']) assert.ok(Math.abs(r[k]) < 0.001, `${name}: ${k} sole ${(r[k] / 1.6 * 100).toFixed(2)} cm from the floor`);
    // the foot IK puts the ankle this high over the floor: the model's own ankle height
    assert.ok(Math.abs(r.ik - r.ankle) < 1e-6, `${name}: IK ankle ${r.ik} vs model ${r.ankle}`);
  }));

  it('on the valley\'s ground tiles drawn over the main ground: his floor is the tile\'s drawn top, within 1 mm', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // one tile, 2.5 cm over the ground on a bumpy patch, its near level shown (3-unit cells, a short last cell)
      const x0 = 10, x1 = 131, z0 = -100, z1 = 20, h = (x, z) => getAnalyticalGroundHeight(x, z) + 0.025 + 0.4 * Math.sin(x * 0.7) * Math.cos(z * 0.5);
      const m = new THREE.Mesh(siteValleyTileGeometry(x0, x1, z0, z1, 3, h), new THREE.MeshBasicMaterial());
      m.updateMatrixWorld(true);
      siteValleyTiles.push({ x0, x1, z0, z1, levels: [m, null, null], shown: 0 });
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      let n = 0, worst = 0, under = 0;
      for (let x = x0 + 0.37; x < x1; x += 1.13) for (let z = z0 + 0.41; z < z1; z += 1.07) {
        ray.set(from.set(x, 200, z), down);
        const hit = ray.intersectObject(m, false)[0];
        if (!hit) continue;
        n++;
        const top = Math.max(hit.point.y, getIslandGroundHeight(x, z));
        if (Math.abs(keloFloorAt(x, z) - top) > Math.abs(worst)) worst = keloFloorAt(x, z) - top;
        if (getIslandGroundHeight(x, z) < top - 0.01) under++;
      }
      return JSON.stringify({ n, worst, under });
    })()`));
    assert.ok(r.n > 8000, 'points: ' + r.n);
    assert.ok(r.under > r.n / 4, 'the bare ground is under the tile at ' + r.under + ' points');
    assert.ok(Math.abs(r.worst) <= 0.001, 'worst gap ' + r.worst);
  });

  it('on every road and path (asphalt, paint, curbs, gravel, pavers): his floor and each foot\'s floor are the drawn top, within 1 mm', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js', 'js/kelo-body.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      scene = new THREE.Scene();
      buildRoadSurfaces3D();
      const m = roadSurfaceMesh; m.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      // (the mesh's own faces, sorted into 8-unit squares so each ray meets a few hundred of them, not all)
      const squares = new Map(), G = m.geometry, I = G.index.array, P = G.attributes.position;
      for (let i = 0; i < I.length; i += 3) { const X = [0, 1, 2].map(k => P.getX(I[i + k])), Z = [0, 1, 2].map(k => P.getZ(I[i + k])); for (let q = Math.floor(Math.min(...X) / 8); q <= Math.floor(Math.max(...X) / 8); q++) for (let r = Math.floor(Math.min(...Z) / 8); r <= Math.floor(Math.max(...Z) / 8); r++) { const k = q + ',' + r; if (!squares.has(k)) squares.set(k, []); squares.get(k).push(I[i], I[i + 1], I[i + 2]); } }
      squares.forEach((l, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', P); g.setIndex(l); squares.set(k, new THREE.Mesh(g, new THREE.MeshBasicMaterial())); });
      const rayTop = (x, z) => { const s = squares.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)); if (!s) return -Infinity; ray.set(from.set(x, 200, z), down); const h = ray.intersectObject(s, false)[0]; return h ? h.point.y : -Infinity; };
      // (the drawn top at the point and 1 mm round it: a point on a strip's very edge may count either way)
      // (only asked where the floor and the drawn top at the point disagree)
      const around = (x, z) => { const v = [[0, 0], [1e-3, 0], [-1e-3, 0], [0, 1e-3], [0, -1e-3]].map(([a, b]) => topAt(x + a, z + b)); return [Math.min(...v), Math.max(...v)]; };
      // (on a road the drawn ground lies under it at every point, tests/roads-ground.test.js: the road's own top is what is seen)
      const topAt = (x, z) => { const t = rayTop(x, z), g = getIslandGroundHeight(x, z); return t > g - 0.05 ? t : g; };
      const S = { bare: { n: 0, worst: 0, sum: 0 }, root: { n: 0, worst: 0, sum: 0 }, foot: { n: 0, worst: 0, sum: 0 } };
      const add = (s, y, top, x, z) => { let gap = 0; if (Math.abs(y - top) > 1e-4) { const R = around(x, z); gap = y < R[0] ? y - R[0] : y > R[1] ? y - R[1] : 0; } s.n++; s.sum += Math.abs(gap); if (Math.abs(gap) > Math.abs(s.worst)) { s.worst = gap; s.at = [x, z]; } };
      for (const r of KELO_ROADS) roadSamples(r, 3.1).forEach(p => {
        for (let o = -r.w / 2 - 1.0; o <= r.w / 2 + 1.0; o += 0.41) {
          const x = p.x + p.nx * o, z = p.z + p.nz * o, R = topAt(x, z);
          const bare = getIslandGroundHeight(x, z) - R; S.bare.n++; S.bare.sum += Math.abs(bare); if (bare < -0.01) S.bare.under = (S.bare.under || 0) + 1; if (bare < S.bare.worst) S.bare.worst = bare;
          add(S.root, keloFloorAt(x, z), R, x, z);
          add(S.foot, keloIkGroundAt(x, z, 0), R, x, z);
        }
      });
      for (const k in S) S[k].mean = S[k].sum / S[k].n;
      return JSON.stringify(S);
    })()`));
    assert.ok(r.root.n > 4000, 'points measured: ' + r.root.n);
    // the bare ground really is under the drawn roads (what the feet used to stand on): over 1 cm below the drawn top
    // at a third of the points at least, 15 cm at the worst. (Measured 2026-12-15: before fix/station-roads 63 % of
    // 20681 points, mean 0.045 u; with its 8 m lanes and bridge roads on main 49 % of 25232, mean 0.034 u, worst
    // -0.324 u both times: the wider lanes add points where the road lies flush, so the mean alone fell under the old 0.04)
    // (2026-12-22, fix/signs-roads: a road is one surface now, its lanes lower and its edges flush: 47 %, mean 0.020 u)
    assert.ok((r.bare.under || 0) > r.bare.n / 3 && r.bare.mean > 0.015 && r.bare.worst < -0.15,
      `bare ground below the roads: ${r.bare.under || 0} of ${r.bare.n} points over 1 cm under, mean ${r.bare.mean.toFixed(4)}, worst ${r.bare.worst.toFixed(3)}`);
    for (const k of ['root', 'foot']) {
      assert.ok(Math.abs(r[k].worst) <= 0.001, `${k}: worst gap ${(r[k].worst / 1.6 * 100).toFixed(2)} cm at ${JSON.stringify(r[k].at)}`);
      assert.ok(r[k].mean <= 0.0002, `${k}: mean gap ${r[k].mean}`);
    }
  });
});
