'use strict';
// The Post Office's front step (js/scene.js buildPostOffice3D, drawn until its Blender model shows) on the
// ground as drawn. Measured live before (2026-12-15, probe at x 8.8-13.4, z to 6.49): the step's top stood
// 0.34 over the road in front and was no floor, so his feet passed into it; its front edge stood 4 cm over
// the road. Its top is a walk surface now (dropped while the drawn shell is hidden for the model, whose own
// concrete step is one: js/scene.js addModelStepSurfaces), and it reaches into the ground.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function postOffice() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js', 'js/roads.js'], { THREE });
  runInCtx(ctx, CANVAS);
  ['js/siteterrain.js', 'js/scene.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `scene = new THREE.Scene(); buildPostOffice3D(); scene.updateMatrixWorld(true);
    var __step = null;
    scene.traverse(o => { if (o.isMesh && o.geometry.parameters && o.geometry.parameters.width === 1.9 && o.geometry.parameters.depth === 0.65) __step = o; });`);
  return ctx;
}
const MEASURE = `(() => {
  const b = new THREE.Box3().setFromObject(__step), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  let n = 0, off = 0, gap = -1e9;
  for (let x = b.min.x + 0.05; x < b.max.x; x += 0.2) for (let z = b.min.z + 0.05; z < b.max.z; z += 0.1) {
    ray.set(from.set(x, 50, z), down);
    const h = ray.intersectObject(__step, false)[0]; if (!h) continue;
    n++; off = Math.max(off, Math.abs(keloFloorAt(x, z) - h.point.y));
    gap = Math.max(gap, b.min.y - getIslandGroundHeight(x, z));
  }
  return JSON.stringify({ n, off, gap, top: b.max.y - getIslandGroundHeight((b.min.x + b.max.x) / 2, b.max.z - 0.01) });
})()`;

describe('the Post Office front step', () => {
  it('is stood on at its drawn top and reaches into the ground', () => {
    const ctx = postOffice();
    assert.ok(runInCtx(ctx, '!!__step'), 'the step is drawn');
    const r = JSON.parse(runInCtx(ctx, MEASURE));
    assert.ok(r.n > 50, `${r.n} samples`);
    assert.ok(r.top > 0.2, `its top is ${r.top.toFixed(3)} over the ground in front (the case being tested)`);
    assert.ok(r.off < 0.001, `Kelo stands ${r.off.toFixed(3)} off the step's drawn top`);
    assert.ok(r.gap < 0, `its foot is ${r.gap.toFixed(3)} over the ground somewhere`);
  });

  it('is not stood on while the drawn shell is hidden (the model shows its own step)', () => {
    const ctx = postOffice();
    const r = JSON.parse(runInCtx(ctx, `(() => { let shell = __step; while (shell.parent && !(shell.userData && shell.userData.buildingShell)) shell = shell.parent;
      const host = shell.userData && shell.userData.buildingShell ? shell : __step.parent; host.visible = false; scene.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(__step), x = (b.min.x + b.max.x) / 2, z = (b.min.z + b.max.z) / 2;
      return JSON.stringify({ d: groundDrawnAt(x, z) - Math.max(getIslandGroundHeight(x, z, true), typeof roadSurfaceTopAt === 'function' ? (roadSurfaceTopAt(x, z) || -1e9) : -1e9) }); })()`));
    assert.ok(Math.abs(r.d) < 1e-9, `a hidden step still raises the ground by ${r.d}`);
  });
});
