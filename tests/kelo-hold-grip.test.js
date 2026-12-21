'use strict';
// Small things he picks up (a snow globe off a shelf at Star Lane, a vase at Casa Luz) are in his hand when
// he walks off and sit in his grip while he carries them. Seen live (LA interiors #4, sl3 samples): he set
// off 2.25 s after the take with the globe still 1.23 m up and 0.71 m from his hand (keloHandoffBusy let him
// go once it was attached, before it had eased into his hands), and once settled its middle sat on the hand
// pivot, half below his fist (keloHoldInHands' small-thing branch).
// This replays the pick-up through the real pose code (js/animations.js, kelo-clips.js, kelo-ik.js,
// kelo-handoff.js) at 60 fps: he takes a 0.11 m thing off a shelf 1.27 m up and walks off the first frame
// keloClipHolds() lets him. Every frame from then on its nearest point is at most 3 cm from his palm.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js', 'js/kelo-handoff.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;
    var carriedObject = null;
    Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    var T = 0, PU = SITE.unitsPerMetre || 1.6;
    // the gap from his right palm to the nearest point of the thing, in cm
    function palmGap(obj) {
      keloGroup.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(obj);
      const palm = keloRightHand.localToWorld(new THREE.Vector3(-(keloRightHand.userData.side || 1) * 0.024, -KELO_PALM, 0));
      return box.distanceToPoint(palm) / PU * 100;
    }
    function centreDrop(obj) {   // how far its middle is below his palm's middle, in cm
      const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3());
      const palm = keloRightHand.localToWorld(new THREE.Vector3(-(keloRightHand.userData.side || 1) * 0.024, -KELO_PALM, 0));
      return (palm.y - c.y) / PU * 100;
    }`);
  return ctx;
}

// a small round-ish thing (a snow globe): 0.09 m wide, 0.11 m tall, its origin at its bottom
const GLOBE = `(() => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.09 * PU, 0.11 * PU, 0.09 * PU), new THREE.MeshBasicMaterial());
  m.position.y = 0.055 * PU; g.add(m); g.name = 'globe'; return g; })()`;

describe('Small things picked up sit in his grip (globe, vase)', () => {
  it('he walks off only once it is in his hand, and it stays within 3 cm of his palm every frame', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const obj = ${GLOBE};
      let z = 0, v = 0, walking = false, startAt = -1, gapAtStart = null, upAtStart = null, worst = 0, worstDrop = -99, worstRise = -99, held = 0;
      const shelf = new THREE.Vector3(0, 1.27 * PU, 0.45 * PU);
      carriedObject = obj;
      keloHandoffSwap(null, obj, { from: shelf });
      for (let i = 0; i < 600; i++) {
        T += 1 / 60;
        if (!walking && i > 2 && !keloClipHolds()) { walking = true; startAt = i; gapAtStart = palmGap(obj); upAtStart = Boolean(keloHand.up); }
        if (walking) { v = Math.min(2.4, v + 5 / 60); z += v / 60; }
        state.isWalking = walking; state.riding = null;
        state.botPos = { x: 0, z }; keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
        beginKeloPose(T);
        keloAnim.mode = walking ? 'walk' : 'idle';
        finishKeloPose(T);
        if (walking) { const g = palmGap(obj); worst = Math.max(worst, g); const cd = centreDrop(obj); worstDrop = Math.max(worstDrop, cd); worstRise = Math.max(worstRise, -cd); held++; }
      }
      return JSON.stringify({ startAt, gapAtStart, upAtStart, worst, worstDrop, worstRise, held, parent: obj.parent === keloGroup, walked: z / PU });
    })()`));
    assert.ok(r.startAt > 0, 'he set off: ' + r.startAt);
    assert.equal(r.upAtStart, false, 'the pick-up had finished when he set off');
    assert.ok(r.parent, 'it is his');
    assert.ok(r.walked > 3, `he walked ${r.walked.toFixed(1)} m with it`);
    assert.ok(r.gapAtStart <= 3, `palm to globe when he set off: ${r.gapAtStart.toFixed(2)} cm`);
    assert.ok(r.worst <= 3, `largest palm-to-globe gap over ${r.held} walking frames: ${r.worst.toFixed(2)} cm`);
    // (not hanging below his fist: its middle within 3 cm of his palm's height)
    assert.ok(r.worstDrop <= 3 && r.worstRise <= 3, `its middle below / above his palm's: ${r.worstDrop.toFixed(2)} / ${r.worstRise.toFixed(2)} cm`);
  });
});
