'use strict';
// Nothing at the concrete and asphalt plants hangs in the air (js/plantsite.js). Measured live before (whole-
// object float scan, scripts/soak/float-scan.cjs): seen from over 30 units away, the far stand-ins drew the
// raised parts without their legs, the batch plant's mixer tower 7.52 m and the asphalt plant's hot silo
// 6.32 m clear of the ground (the close-up models have them); the weighbridge readout hung 2.62 m up with no
// post. Every object (pieces within 3 cm of each other) must now reach the ground under it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function game() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js', 'js/perf.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, 'var GROUND_JOBS = {};');   // (js/groundwork.js: plants.js adds its jobs to it)
  ['js/plants.js', 'js/plantmodels.js', 'js/plantsite.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `scene = new THREE.Scene();
    // Objects: boxes of every mesh and instance, joined when within 3 cm; each one's lowest point vs the
    // ground under its footprint (the highest of a 4 x 4 grid of samples)
    function __objects(root, ground) {
      root.updateMatrixWorld(true);
      const B = [], M = new THREE.Matrix4();
      root.traverse(o => { if (!o.isMesh) return;
        if (o.isInstancedMesh) { const gb = new THREE.Box3().setFromBufferAttribute(o.geometry.attributes.position);
          for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M); B.push(gb.clone().applyMatrix4(M.premultiply(o.matrixWorld))); } }
        else B.push(new THREE.Box3().setFromObject(o)); });
      const par = B.map((_, i) => i), f = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
      for (let a = 0; a < B.length; a++) for (let c = a + 1; c < B.length; c++) if (B[a].clone().expandByScalar(0.03).intersectsBox(B[c])) par[f(a)] = f(c);
      const groups = new Map();
      B.forEach((b, i) => { let hi = -Infinity;
        for (let u = 0; u <= 3; u++) for (let v = 0; v <= 3; v++) hi = Math.max(hi, ground(b.min.x + (b.max.x - b.min.x) * u / 3, b.min.z + (b.max.z - b.min.z) * v / 3));
        const g = groups.get(f(i)) || { gap: Infinity, box: new THREE.Box3() }; g.gap = Math.min(g.gap, b.min.y - hi); g.box.union(b); groups.set(f(i), g); });
      return [...groups.values()].map(g => ({ gap: +g.gap.toFixed(3), x: +((g.box.min.x + g.box.max.x) / 2).toFixed(1), z: +((g.box.min.z + g.box.max.z) / 2).toFixed(1), y: +g.box.min.y.toFixed(2) }));
    }`);
  return ctx;
}

describe('aggregate plants: nothing hangs in the air', () => {
  for (const kind of ['batch', 'asphalt']) {
    it(`the ${kind} plant's far stand-ins stand on their legs`, () => {
      const ctx = game();
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const o = plantSiteLocal('${kind}'), s = plantStandIns('${kind}');
        s.position.set(o.x, aggregatePlantSite().y, o.z); scene.add(s);
        // (the plant's ground is a concrete slab on the site's level: its top over the site level)
        const y = aggregatePlantSite().y;
        return JSON.stringify({ raised: PLANT_SOLIDS['${kind}'].filter(q => (q.y0 || 0) > 1.5 && !q.frame).length, objects: __objects(s, () => y) });
      })()`));
      assert.ok(r.raised >= 1, 'the case being tested: a raised part');
      const floating = r.objects.filter(o => o.gap > 0.01);
      assert.deepEqual(floating, [], `stand-in objects clear of the ground: ${JSON.stringify(floating)}`);
    });
  }

  it('the weighbridge readout stands on a post into the ground', () => {
    const ctx = game();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const g = buildAggregatePlantGround(); scene.add(g);
      const W = SITE.plants.weighbridge, x = W.x + W.l / 2 + 2, z = W.z - 4.2;
      const objs = __objects(g, (a, b) => getAnalyticalGroundHeight(a, b));
      return JSON.stringify(objs.filter(o => Math.abs(o.x - x) < 0.5 && Math.abs(o.z - z) < 0.5));
    })()`));
    assert.equal(r.length, 1, JSON.stringify(r));
    assert.ok(r[0].gap <= -0.1, `the readout's lowest point vs the ground: ${r[0].gap} (it must go 10 cm in)`);
  });
});
