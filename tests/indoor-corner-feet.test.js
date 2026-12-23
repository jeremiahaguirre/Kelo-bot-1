'use strict';
// BUG-160 (measured live on the Workshop's floors, 2026-12-22): indoors he went round a corner at full speed while his
// body was still turning, so a planted foot was left up to 57 cm behind him and his hips sank up to 29 cm to reach it;
// and by a machine a foot was put on the machine's bed, 27 cm up. The real walk (js/basements.js updateIndoorTrip) and
// pose code (js/animations.js, motion.js, kelo-ik.js) on a flat floor, frame by frame.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, `(() => { const ce = document.createElement.bind(document);
    document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js', 'js/basements.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    Math.random = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    var T = 0, HIP = 0;
    Object.assign(indoorTrip, { active: true, site: null, pos: { x: 0, y: 0, z: 0 }, rotY: 0 });
    function one(dt) { T += dt; beginKeloPose(T); updateIndoorTrip(T); finishKeloPose(T); keloGroup.updateMatrixWorld(true); HIP = Math.max(HIP, -keloGroup.position.y / 1.6 * 100); }
    function go(turns, dt, len = 3) {
      let y = indoorTrip.rotY, p = indoorTrip.pos, done = false, n = 0;
      const pts = turns.map(a => { y += a; return p = { x: p.x + Math.sin(y) * len, y: 0, z: p.z + Math.cos(y) * len }; });
      HIP = 0;
      Object.assign(indoorTrip, { path: pts, speed: 1.8, walkStarted: Date.now(), resolve: () => { done = true; } });
      const end = pts[pts.length - 1];
      while (!done && n++ < 60 / dt) one(dt);
      for (let i = 0; i < 1 / dt; i++) one(dt);
      return { hip: HIP, done, s: n * dt, off: Math.hypot(indoorTrip.pos.x - end.x, indoorTrip.pos.z - end.z) };
    }
    for (let i = 0; i < 60; i++) one(1 / 60);`);
  return ctx;
}

// BUG-256: he stopped, or slowed before a corner, and in one frame his hips went 12 cm to the side or his back twisted by 15 degrees, his hands with them
describe('Stops and corners: his hands never jump (BUG-256)', () => {
  it('no palm more than 12 cm in a frame (it was 19), seen from his own body, wherever in a step he stops', () => {
    const ctx = kelo();
    const cm = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { let most = 0, was = null; const v = [new THREE.Vector3(), new THREE.Vector3()], inner = one;
      one = dt => { inner(dt); const now = [keloLeftHand, keloRightHand].map((h, i) => keloGroup.worldToLocal(h.getWorldPosition(v[i])).clone()); if (was) now.forEach((q, i) => { most = Math.max(most, q.distanceTo(was[i]) * keloGroup.scale.x * 100); }); was = now; };
      for (let len = 2; len < 4; len += 0.17) go([0, len > 3 ? 0.8 : 1.57], 1 / 60, len);
      return most; })())`));
    assert.ok(cm < 12, `${cm.toFixed(1)} cm in one frame`);
  });
});

describe('Indoor corners: his hips stay up and he arrives (BUG-160)', () => {
  it('his hips never sink more than a normal stride at any corner, at 60 and 25 frames a second', () => {
    const ctx = kelo();
    for (const dt of [1 / 60, 1 / 25]) for (const turns of [[0, 0], [0, 0.8], [0, 1.57], [1.57, 0], [2.4, -1.57], [3.14, 0], [0, -2.6]]) {
      const r = JSON.parse(runInCtx(ctx, `JSON.stringify(go(${JSON.stringify(turns)}, ${dt}))`));
      assert.ok(r.done && r.off < 0.01, `${turns}: he arrives (${JSON.stringify(r)})`);
      assert.ok(r.hip < 12, `${turns} at ${Math.round(1 / dt)} fps: hips ${r.hip.toFixed(1)} cm down`);
      assert.ok(r.s < 7, `${turns}: ${r.s.toFixed(1)} s for 6 units`);
    }
  });

  it('a body that never turns does not keep him standing for good', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => { const f = finishKeloPose; const y0 = keloAnim.yaw; finishKeloPose = t => { f(t); keloAnim.yaw = y0; }; return go([3.14], 1 / 30); })())`));
    assert.ok(r.done, 'he gets there');
  });

  it('on a level floor a foot goes on a mat but not on a machine bed; on stairs it takes the step', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `JSON.stringify((() => {
      const g = new THREE.Group(), box = (x, h) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, h, 1), new THREE.MeshBasicMaterial()); m.position.set(x, h / 2, 0); g.add(m); };
      const fl = new THREE.Mesh(new THREE.BoxGeometry(20, 0.2, 20), new THREE.MeshBasicMaterial()); fl.position.y = -0.1; g.add(fl);
      box(3, 0.03); box(6, 0.43); scene.add(g); g.updateMatrixWorld(true);
      indoorTrip.site = { group: g }; indoorTrip.pos = { x: 0, y: 0, z: 0 };
      const at = x => +keloIkGroundAt(x, 0, 0).toFixed(3);
      indoorTrip.path = null; const still = [at(0), at(3), at(6)];
      indoorTrip.path = [{ x: 9, y: 0, z: 0 }]; const level = at(6);
      indoorTrip.path = [{ x: 5, y: 0, z: 0 }, { x: 6, y: 0.43, z: 0 }]; const stairs = at(6);
      return { still, level, stairs };
    })())`));
    assert.deepEqual(r, { still: [0, 0.03, 0], level: 0, stairs: 0.43 });
  });
});
