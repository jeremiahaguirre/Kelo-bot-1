'use strict';
// The lakeside stones (js/scene.js, the pebble strip along the shore) are stood on as drawn: groundDrawnAt
// is the stone's own top under (x, z) (addWalkMesh), also after its shape is swapped for the Blender rock
// (js/naturemodels.js natureRock). Measured live before (clip scan, 2026-12-15): 18-26 cm of stone over the
// ground he stood on, at x -34..24 along z 6.8-8.3, reachable, with no collider and no floor.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

describe('lakeside stones as drawn', () => {
  it('his floor is the stone\'s top over it, before and after its shape changes, and the ground beside it', () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
    runInCtx(ctx, CANVAS);
    ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
    const r = JSON.parse(runInCtx(ctx, `(() => {
      scene = new THREE.Scene(); const g = new THREE.Group(); scene.add(g);
      const x0 = 4, z0 = SITE.lake.shoreZ, gy = getIslandGroundHeight(x0, z0, true);
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial());
      peb.scale.set(1.4, 0.45, 1.1); peb.position.set(x0, gy + 0.04, z0); g.add(peb); addWalkMesh(peb); scene.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
      const measure = () => { let n = 0, worst = 0, over = 0;
        for (let x = x0 - 1.2; x < x0 + 1.2; x += 0.07) for (let z = z0 - 1.2; z < z0 + 1.2; z += 0.07) {
          ray.set(from.set(x, 20, z), down); const h = ray.intersectObject(peb, false)[0];
          const want = Math.max(getIslandGroundHeight(x, z, true), h ? h.point.y : -1e9);
          if (h) { n++; over = Math.max(over, h.point.y - getIslandGroundHeight(x, z, true)); }
          worst = Math.max(worst, Math.abs(keloFloorAt(x, z) - want)); }
        return { n, worst, over }; };
      const a = measure();
      peb.geometry = new THREE.IcosahedronGeometry(0.5, 1); peb.rotation.y = 0.7; scene.updateMatrixWorld(true);
      const b = measure();
      g.remove(peb); const gone = keloFloorAt(x0, z0) - getIslandGroundHeight(x0, z0, true);
      return JSON.stringify({ a, b, gone, left: walkMeshes.length });
    })()`));
    assert.ok(r.a.n > 50 && r.a.over > 0.1, `${r.a.n} samples; the stone stands ${r.a.over.toFixed(3)} over the ground (the case being tested)`);
    assert.ok(r.a.worst < 0.001, `his floor is ${r.a.worst.toFixed(4)} off the stone as drawn`);
    assert.ok(r.b.n > 50 && r.b.worst < 0.001, `after the shape changed: ${r.b.worst.toFixed(4)} off`);
    assert.ok(Math.abs(r.gone) < 1e-9 && r.left === 0, 'a stone that left the scene still counts');
  });
});
