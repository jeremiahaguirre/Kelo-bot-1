'use strict';
// Nothing at the concrete and asphalt plants hangs in the air (js/plantsite.js). Measured live before (whole-
// object float scan, scripts/soak/float-scan.cjs): the weighbridge readout hung 2.62 m up with no post. Far
// away the plants are the Blender far files (assets/models/plant/*-far.glb, plantStandIns): placed as the game
// places them, their lowest point must rest on the drawn concrete slab under them (within 3 cm), and the slab
// must cover the ground there.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');
const fs = require('node:fs');
const path = require('node:path');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function game() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js', 'js/perf.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, 'var GROUND_JOBS = {};');   // (js/groundwork.js: plants.js adds its jobs to it)
  ['js/plants.js', 'js/plantmodeldata.js', 'js/plantmodels.js', 'js/plantsite.js'].forEach(f => loadScript(ctx, f));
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

// The far file as the game loads it (three's GLTFLoader), handed to the game's own cache
async function farFile(file) {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const buf = fs.readFileSync(path.join(__dirname, '..', 'assets/models/plant', file));
  const g = await new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej));
  return g.scene;
}

describe('aggregate plants: nothing hangs in the air', () => {
  for (const kind of ['batch', 'asphalt']) {
    it(`the ${kind} plant's far file rests on the drawn slab`, async () => {
      const ctx = game();
      const file = runInCtx(ctx, `PLANT_MODEL_DATA['${kind}'].far`);
      assert.equal(file, `${kind}-far.glb`);
      ctx.__far = await farFile(file);
      const r = JSON.parse(runInCtx(ctx, `(() => {
        plantGlbCache.set('${file}', { scene: __far, failed: false, promise: Promise.resolve(__far) });
        const ground = buildAggregatePlantGround(); scene.add(ground);
        const o = plantSiteLocal('${kind}'), s = plantStandIns('${kind}');
        s.position.set(o.x, aggregatePlantSite().y, o.z); scene.add(s);
        scene.updateMatrixWorld(true);
        const far = new THREE.Box3(); let meshes = 0;
        s.traverse(m => { if (m.isMesh) { meshes++; far.expandByObject(m); } });
        // the drawn slab under the far version (the one whose box holds its middle)
        const cx = (far.min.x + far.max.x) / 2, cz = (far.min.z + far.max.z) / 2;
        const slabs = [], M = new THREE.Matrix4();
        ground.traverse(m => { if (!m.isInstancedMesh) return;
          const own = new THREE.Box3().setFromBufferAttribute(m.geometry.attributes.position);
          (m.userData.labels || []).forEach((l, i) => { if (l !== 'Concrete slab') return;
            m.getMatrixAt(i, M); const b = own.clone().applyMatrix4(M.premultiply(m.matrixWorld));
            if (b.min.x <= cx && cx <= b.max.x && b.min.z <= cz && cz <= b.max.z) slabs.push(b); }); });
        const slab = slabs[0];
        // the ground under the far version's footprint (8 x 8 samples): the slab covers it
        let hi = -Infinity;
        for (let u = 0; u <= 7; u++) for (let v = 0; v <= 7; v++) hi = Math.max(hi, getAnalyticalGroundHeight(far.min.x + (far.max.x - far.min.x) * u / 7, far.min.z + (far.max.z - far.min.z) * v / 7));
        const inSlab = slab && far.min.x >= slab.min.x - 0.01 && far.max.x <= slab.max.x + 0.01 && far.min.z >= slab.min.z - 0.01;
        return JSON.stringify({ meshes, low: far.min.y, slabTop: slab ? slab.max.y : null, ground: hi, inSlab });
      })()`));
      assert.ok(r.meshes >= 1, `the far file's meshes in the far version: ${r.meshes}`);
      assert.ok(r.slabTop !== null, 'a drawn slab under the far version');
      assert.ok(r.inSlab, 'the far version stands inside its slab');
      assert.ok(Math.abs(r.low - r.slabTop) <= 0.03, `the far version's lowest point ${r.low.toFixed(3)} vs the slab top ${r.slabTop.toFixed(3)}`);
      assert.ok(r.slabTop >= r.ground, `the slab top ${r.slabTop.toFixed(3)} vs the ground under it ${r.ground.toFixed(3)} (the slab must not be buried)`);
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
