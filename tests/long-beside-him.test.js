'use strict';
// What is longer than he is tall goes beside him, never through him; what stands before him is taken without bending into it; his palms are on
// the faces of a wide open thing (BUG-746: js/longtools.js, js/kelo-handoff.js). Replayed through the real pose code, 60 frames a second.
const { test } = require('node:test'), assert = require('node:assert/strict'), { createGameContext, runInCtx, loadScript } = require('./harness'), THREE = require('../node_modules/three');
const CANVAS = `(() => { const ce = document.createElement.bind(document); document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js', 'js/kelo-grip.js', 'js/kelo-handoff.js', 'js/longtools.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0; var carriedObject = null, T = 0;
    // how deep a thing's points (one every 4 cm of its length, on its own middle line) are in the oval of his chest and hips, in cm
    function inHim(obj, len) { keloGroup.updateMatrixWorld(true); const v = new THREE.Vector3(), inv = keloBody.matrixWorld.clone().invert(); let worst = 0;
      for (let i = -50; i <= 50; i++) { v.set(0, i / 100 * len + len / 2, 0).applyMatrix4(obj.children[0].userData.line).applyMatrix4(obj.matrixWorld).applyMatrix4(inv); if (v.y < -0.1 || v.y > keloLeftArm.position.y + 0.1) continue; const r = Math.hypot(v.x / 0.28, v.z / 0.24); if (r < 1) worst = Math.max(worst, (1 - r) * 0.24); } return worst / 1.6 * 100; }
    function bar(name, len, r) { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), new THREE.MeshBasicMaterial()); m.position.y = len / 2; m.userData.line = new THREE.Matrix4(); g.add(m); g.userData.itemName = name; g.userData.realSize = true; return g; }
    function frame(walk = false) { T += 1 / 60; state.isWalking = walk; state.riding = null; state.botPos = { x: 0, z: 0 }; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); beginKeloPose(T); keloAnim.mode = walk ? 'walk' : 'idle'; finishKeloPose(T); }`);
  return ctx;
}
test('a pipe of 3 m and a bundle of 2.6 m: held and walked with, not through his chest or hips', () => {
  for (const [name, len, r] of [['A steel pipe', 3, 0.02], ['A curtain pole', 2.6, 0.03]]) {
    const w = runInCtx(kelo(), `(() => { const o = bar('${name}', ${len} * 1.6, ${r} * 1.6); carriedObject = o; keloGroup.add(o); let worst = 0; for (let i = 0; i < 360; i++) { frame(i > 150); if (i > 90) worst = Math.max(worst, inHim(o, ${len} * 1.6)); } return worst; })()`);
    assert.ok(w < 1.5, `${name}: ${w.toFixed(1)} cm in him`);
  }
});
test('a pipe that stands before him: taken standing, his head never at it', () => {
  const r = JSON.parse(runInCtx(kelo(), `(() => { const o = bar('A steel pipe', 3 * 1.6, 0.032); for (let i = 0; i < 40; i++) frame(); carriedObject = o; keloHandoffSwap(null, o, {}); const clip = keloHand.up && keloHand.up.clip; let head = 9; const h = new THREE.Vector3();
    for (let i = 0; i < 80; i++) { frame(); keloGroup.updateMatrixWorld(true); keloHead.getWorldPosition(h); h.y += 0.35; const v = new THREE.Vector3(); for (let k = 0; k <= 60; k++) { v.set(0, k / 60 * 4.8, 0).applyMatrix4(o.matrixWorld); head = Math.min(head, v.distanceTo(h)); } } return JSON.stringify({ clip, head }); })()`));
  assert.equal(r.clip, 'pickHigh'); assert.ok(r.head > 0.35, JSON.stringify(r));
});
test('an open frame wide as his arms: a palm on each of its bars', () => {
  const r = JSON.parse(runInCtx(kelo(), `(() => { const g = new THREE.Group(); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.3, 0.05), new THREE.MeshBasicMaterial()); m.position.set(s * 0.22, 0.65, 0.3); g.add(m); } const t = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.05), new THREE.MeshBasicMaterial()); t.position.set(0, 1.3, -0.3); g.add(t);
    g.userData.ownSize = true; carriedObject = g; keloGroup.add(g); let worst = 0; const v = new THREE.Vector3(); for (let i = 0; i < 240; i++) { frame(); if (i < 120) continue; keloGroup.updateMatrixWorld(true); for (const h of [keloLeftHand, keloRightHand]) { keloGroup.localToWorld(keloPalmLocal(h, v)); worst = Math.max(worst, Math.min(...[0, 1].map(k => new THREE.Box3().setFromObject(g.children[k]).distanceToPoint(v)))); } } return JSON.stringify({ worst: worst / 1.6 * 100 }); })()`));
  assert.ok(r.worst < 6, JSON.stringify(r));
});
test('an easel: its two front legs towards him, a palm on each; a bench open at the height he likes: held where it has sides', () => {
  const ctx = kelo(); runInCtx(ctx, `function leg(g, x, y, z, w, h, d) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); g.add(m); }
    function held(g, from) { g.userData.ownSize = true; carriedObject = g; keloHandoffSwap(null, g, {}); let worst = 0; const v = new THREE.Vector3(); for (let i = 0; i < 300; i++) { frame(); if (i < 180) continue; keloGroup.updateMatrixWorld(true); for (const h of [keloLeftHand, keloRightHand]) { keloGroup.localToWorld(keloPalmLocal(h, v)); worst = Math.max(worst, Math.min(...g.children.map(m => new THREE.Box3().setFromObject(m).distanceToPoint(v)))); } } return JSON.stringify({ worst: worst / 1.6 * 100, turn: g.userData.carryTurn, y: g.userData.handGrips && g.userData.handGrips.hold.y }); }`);
  const easel = JSON.parse(runInCtx(ctx, `(() => { const g = new THREE.Group(); leg(g, -0.4, 1.4, 0.45, 0.06, 2.8, 0.06); leg(g, 0.4, 1.4, 0.45, 0.06, 2.8, 0.06); leg(g, 0, 1.4, -0.45, 0.06, 2.8, 0.06); return held(g); })()`));
  const flipped = JSON.parse(runInCtx(kelo2(ctx), `(() => { const g = new THREE.Group(); leg(g, -0.4, 1.4, 0.45, 0.06, 2.8, 0.06); leg(g, 0.4, 1.4, 0.45, 0.06, 2.8, 0.06); leg(g, 0, 1.4, -0.45, 0.06, 2.8, 0.06); g.children.forEach(m => { m.position.z *= -1; }); return held(g); })()`));
  assert.ok(easel.worst < 6 && flipped.worst < 6, JSON.stringify([easel, flipped])); assert.ok(Math.abs(Math.abs(easel.turn - flipped.turn) - Math.PI) < 1e-6, 'one of the two is turned round');
  // (at a third of its height nothing but a middle post; its seat, higher up, has sides)
  const bench = JSON.parse(runInCtx(kelo2(ctx), `(() => { const g = new THREE.Group(); leg(g, 0, 0.35, 0, 0.1, 0.7, 0.1); leg(g, 0, 0.75, 0, 0.9, 0.12, 0.4); return held(g); })()`));
  assert.ok(bench.worst < 6 && bench.y > 0.68, JSON.stringify(bench));
});
function kelo2(ctx) { runInCtx(ctx, `carriedObject = null; if (keloHand.up) keloHand.up = null; keloHand.keep = null; for (let i = 0; i < 60; i++) frame();`); return ctx; }
test('walking, his palms go out with a low thing that is held further off his knees', () => {
  const r = JSON.parse(runInCtx(kelo(), `(() => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.3, 0.4), new THREE.MeshBasicMaterial()); m.position.y = 0.65; g.add(m); g.userData.ownSize = true; carriedObject = g; keloGroup.add(g); let worst = 0, zs = [9, -9]; const v = new THREE.Vector3();
    for (let i = 0; i < 600; i++) { frame(i > 200); if (i > 350) { zs = [Math.min(zs[0], g.position.z), Math.max(zs[1], g.position.z)]; keloGroup.updateMatrixWorld(true); for (const h of [keloLeftHand, keloRightHand]) worst = Math.max(worst, new THREE.Box3().setFromObject(m).distanceToPoint(keloGroup.localToWorld(keloPalmLocal(h, v)))); } } return JSON.stringify({ cm: worst / 1.6 * 100, zs, stride: g.userData.stride }); })()`));
  assert.ok(r.stride > 0.9 && r.cm < 4, JSON.stringify(r)); assert.ok(r.zs[1] - r.zs[0] < 0.06, 'it does not run off before them: ' + JSON.stringify(r));
});
