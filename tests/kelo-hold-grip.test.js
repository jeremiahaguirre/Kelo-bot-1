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

describe('Two-handed things: clear of his chest, between his palms, not lifted by a wave', () => {
  // [w, h, d in m, the middle's offset from the model's origin]
  const hold = (w, h, d, ox, oz, emote) => JSON.parse(runInCtx(kelo(), `(() => {
    const obj = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(${w} * PU, ${h} * PU, ${d} * PU), new THREE.MeshBasicMaterial());
    m.position.set(${ox} * PU, ${h / 2} * PU, ${oz} * PU); obj.add(m); carriedObject = obj; keloGroup.add(obj);
    const r = { back: 9, palms: 0, high: 0 }, b = new THREE.Box3(), v = new THREE.Vector3();
    for (let i = 0; i < 300; i++) {
      T += 1 / 60; if (i === 60 && ${Boolean(emote)}) playEmote('wave', 3000);
      state.isWalking = false; state.riding = null; state.botPos = { x: 0, z: 0 }; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0);
      beginKeloPose(T); keloAnim.mode = 'idle'; finishKeloPose(T); keloGroup.updateMatrixWorld(true); if (i < 50) continue;
      b.setFromObject(obj, true); r.back = Math.min(r.back, b.min.z); r.high = Math.max(r.high, b.max.y / PU);
      for (const h of [keloLeftHand, keloRightHand]) r.palms = Math.max(r.palms, b.distanceToPoint(keloGroup.localToWorld(keloPalmLocal(h, v))) / PU * 100);
    }
    return JSON.stringify(r); })()`));
  it('a lamp whose origin is behind it, a deep box, a bundle of stakes lengthwise', () => {
    // Before: its origin went between his palms, and up to half of it was in his chest
    for (const a of [[0.27, 0.36, 0.32, 0, -0.17], [0.5, 0.2, 0.5, 0, 0], [0.2, 0.16, 0.62, 0, 0]]) {
      const r = hold(...a);
      assert.ok(r.back > 0.27 && r.palms < 12, a + ': ' + JSON.stringify(r));
    }
  });
  it('a wave does not take it up over his head', () => {
    const still = hold(0.4, 0.4, 0.3, 0, 0), wave = hold(0.4, 0.4, 0.3, 0, 0, true);
    assert.ok(wave.high < still.high + 0.05, `${wave.high} m against ${still.high} m`);
  });
});

describe('a sheet of paper unpinned high up on a board (the casting notice, BUG-740)', () => {
  it('comes down to where he carries things, his palms on it all the way, not held over his eyes', () => {
    const r = JSON.parse(runInCtx(kelo(), `(() => {
      const obj = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(0.216 * PU, 0.279 * PU, 0.002 * PU), new THREE.MeshBasicMaterial());
      m.position.y = 0.14 * PU; obj.add(m); obj.userData.inFist = false; carriedObject = obj; let z = 0, gap = 0, before = 0, step = 0, was = null; const b = new THREE.Box3(), v = new THREE.Vector3();
      // (both hands: his arms are apart as he leans in to the board, js/garage.js garageBendTo)
      keloHandoffSwap(null, obj, { from: new THREE.Vector3(0, 1.45 * PU, 0.35 * PU) });
      for (let i = 0; i < 480; i++) {
        T += 1 / 60; const walking = i > 150; if (walking) z += 2 / 60;
        state.isWalking = walking; state.riding = null; state.botPos = { x: 0, z }; keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
        beginKeloPose(T); keloAnim.mode = walking ? 'walk' : 'idle'; finishKeloPose(T); keloGroup.updateMatrixWorld(true);
        b.setFromObject(obj, true); if (i === 60) before = b.max.y; if (i > 60) { if (was !== null) step = Math.max(step, Math.abs(b.max.y - was)); was = b.max.y; }
        if (i > 200) for (const h of [keloLeftHand, keloRightHand]) gap = Math.max(gap, b.distanceToPoint(keloGroup.localToWorld(keloPalmLocal(h, v))) / PU * 100);
      }
      return JSON.stringify({ top: b.max.y, eyes: keloHead.getWorldPosition(v).y, shoulder: KELO_SHOULDER.y, before, gap, step }); })()`));
    assert.ok(r.top < r.shoulder + 0.02, 'its top is no higher than his shoulders: ' + JSON.stringify(r));
    assert.ok(r.top > r.shoulder - 0.5, 'and not down at his knees: ' + JSON.stringify(r));
    assert.ok(r.gap < 7, 'his palms stay on it: ' + JSON.stringify(r)); assert.ok(r.step < 0.05, 'and it comes down smoothly: ' + JSON.stringify(r));
  });
});
