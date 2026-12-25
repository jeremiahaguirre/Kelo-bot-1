'use strict';
// The tow truck's two steps are straight over each other: with his feet in their middle his shins went through the upper one, 1.3 s getting in
// and 1.5 s getting out. His foot marks are far enough out that a shin over them passes the upper tread, and near enough that he stands on it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

// a canvas that takes any drawing (the decals are not looked at)
const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

describe('the steps of the tow truck', () => {
  it('his feet stand on both treads, and his shins pass the upper one', async () => {
    const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/vehicles.js'], { THREE });
    runInCtx(ctx, CANVAS + `; var KELO_SIT_OFFSET = 0, vehicleGraphicsLow = () => true, miniature = (g, d) => { Object.assign(g.userData, d); return g; };`);
    for (const f of ['js/heavykit.js', 'js/heavymodels.js', 'js/towtruck.js']) loadScript(ctx, f);
    const r = JSON.parse(await runInCtx(ctx, `(async () => {
      const m = wreckerModel(); m.updateMatrixWorld(true);
      let w = null; m.traverse(o => { if (!w && o.userData.anchors) w = o; });
      const A = w.userData.anchors, inv = new THREE.Matrix4().copy(w.matrixWorld).invert(), M = new THREE.Matrix4(), p = new THREE.Vector3(), at = {};
      // each tread's outer edge, from what is drawn within 3 cm of its top, beside the mark
      for (const n of ['step_1', 'step_2']) at[n] = { out: -A[n].z / HV_U, y: A[n].y / HV_U, edge: 0 };
      m.traverse(o => { const pos = o.isMesh && o.geometry && o.geometry.attributes.position; if (!pos) return; M.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0; i < pos.count; i++) { p.fromBufferAttribute(pos, i).applyMatrix4(M); for (const n in at) if (p.z < 0 && Math.abs(p.y - A[n].y) < 0.03 * HV_U && Math.abs(p.x - A[n].x) < 0.25 * HV_U) at[n].edge = Math.max(at[n].edge, -p.z / HV_U); } });
      return JSON.stringify(at);
    })()`));
    for (const n of ['step_1', 'step_2']) {
      const s = r[n], over = s.out - s.edge;
      assert.ok(s.edge > 1.3 && s.edge < 1.4, n + ': its edge ' + s.edge);
      assert.ok(over > 0.03, n + ': his ankle is ' + (over * 100).toFixed(1) + ' cm outside its edge (a shin is 5 cm thick each way)');
      assert.ok(over < 0.07, n + ': ' + (over * 100).toFixed(1) + ' cm outside, his toes hardly on it');
    }
  });
});
