'use strict';

// Eyes view (js/eyecam.js), Jeremiah 2026-12-15: in his recording at the wood lathe the machine's name tag
// filled the view and drew its letters through the lathe, and his own arms filled the bottom of the picture.
//   - a label drawn over everything (depthTest off, a machine's hover tag) is hidden while Eyes is on, and comes
//     back on leaving
//   - a part of his own body within 25 cm of the lens is left out of that frame; parts further off stay
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');

async function ctxWithEyes() {
  const THREE = await import('three');
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE });
  runInCtx(ctx, `
    var scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1.5, 0.1, 1000);
    var controls = { target: new THREE.Vector3(), maxPolarAngle: 1.4, minDistance: 2 };
    // Kelo: a body with a head and two arms; each arm an elbow with a forearm and a hand
    var keloGroup = new THREE.Group(), keloBody = new THREE.Group(), keloHead = new THREE.Group();
    var keloLeftArm = new THREE.Group(), keloRightArm = new THREE.Group(), keloLeftElbow = new THREE.Group(), keloRightElbow = new THREE.Group();
    keloGroup.add(keloBody); keloBody.add(keloHead, keloLeftArm, keloRightArm); keloLeftArm.add(keloLeftElbow); keloRightArm.add(keloRightElbow);
    keloHead.position.set(0, 1.9, 0);
    const part = (name, parent, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial()); m.name = name; m.position.set(x, y, z); parent.add(m); return m; };
    var forearmNear = part('forearmNear', keloLeftElbow, 0.1, 2.0, 0.35);   // about 0.2 units off his eye point
    var handFar = part('handFar', keloRightElbow, -0.2, 1.4, 0.9);          // about a metre off
    scene.add(keloGroup);
    var tag = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.32), new THREE.MeshBasicMaterial({ depthTest: false })); scene.add(tag);
    var wall = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial()); wall.position.set(0, 1, 6); scene.add(wall);
    var keloAnim = { stepLift: 0, stepAct: 0, phase: 0, mode: 'idle' };
    var keloDrillToolGroup = null, keloWeldTorchGroup = null, carriedObject = null;
    function dampTo(a, b, k, dt) { return a + (b - a) * (1 - Math.exp(-k * dt)); }
    function exploreEase(u) { return u; }
    function eyeCamRenderHud() {}
    state.cameraMode = 'eyes';
  `);
  runInCtx(ctx, fs.readFileSync(path.join(__dirname, '..', 'js/eyecam.js'), 'utf8'));
  return ctx;
}

describe('eyecam: nothing of his own and no overlay label fills the view', () => {
  it('a hover name tag is hidden through his eyes and shown again after', async () => {
    const ctx = await ctxWithEyes();
    const r = runInCtx(ctx, `
      eyeCam.entered = null;
      eyeCamFrame(0.016); const during = tag.visible, wallShown = wall.visible;
      state.cameraMode = 'follow'; eyeCamFrame(0.016);
      ({ during, wallShown, after: tag.visible })
    `);
    assert.equal(r.during, false, 'the tag is hidden in Eyes view');
    assert.equal(r.wallShown, true, 'ordinary things stay');
    assert.equal(r.after, true, 'the tag is back on leaving');
  });

  it('a forearm within 25 cm of the lens is left out; a hand a metre away stays; both back on leaving', async () => {
    const ctx = await ctxWithEyes();
    const r = runInCtx(ctx, `
      eyeCamFrame(0.016); eyeCam.entered = null; eyeCam.glideClear = false;
      for (let i = 0; i < 5; i++) eyeCamFrame(0.016);
      keloGroup.updateMatrixWorld(true);
      const d = forearmNear.getWorldPosition(new THREE.Vector3()).distanceTo(camera.position);
      const r = { d, near: forearmNear.visible, far: handFar.visible };
      state.cameraMode = 'follow'; eyeCamFrame(0.016);
      r.nearAfter = forearmNear.visible; r.farAfter = handFar.visible;
      r
    `);
    assert.ok(r.d < 0.4, `the forearm is ${r.d.toFixed(2)} units from the lens`);
    assert.equal(r.near, false, 'the forearm at the lens is left out');
    assert.equal(r.far, true, 'the hand further off stays');
    assert.equal(r.nearAfter, true);
    assert.equal(r.farAfter, true);
  });
});
