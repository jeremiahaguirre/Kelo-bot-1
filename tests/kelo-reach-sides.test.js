'use strict';
// His hands reach from their own side (js/kelo-ik.js keloReachSides) and set off gently (BUG-86).
// Live: at the picnic table, the forklift's sheet and the wood bench his arms were crossed (keloLeftArm hangs at his own
// -x, his right as he faces), up to 67 cm short of the work. A hand sent from a thing he put down to an open lid stepped
// 15 cm in one frame and trailed a moving lid; an arm let go of its thing in mid walk swung out in one frame.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function world() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js', 'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true }); scene = new THREE.Scene(); scene.add(keloGroup); keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    var T = 0, U = 1.6, V = (x, y, z) => new THREE.Vector3(x, y, z), W = o => o.getWorldPosition(new THREE.Vector3());
    state.isWalking = false; state.botPos = { x: 0, z: 0 }; state.botRotY = 0; state.botAltitudeY = 0;
    var frame = (dt, ry = 0, walk = false) => { T += dt; state.isWalking = walk; if (walk) state.botPos = { x: 0, z: state.botPos.z + 2.2 * dt };
      beginKeloPose(T); keloAnim.mode = walk ? 'walk' : 'idle'; keloGroup.position.set(0, 0, state.botPos.z); keloGroup.rotation.set(0, ry, 0); if (!walk) keloAnim.yaw = ry;
      finishKeloPose(T); keloGroup.updateMatrixWorld(true); };
    var own = h => keloGroup.worldToLocal(W(h));`);
  return ctx;
}

describe('his hands reach from their own side', () => {
  for (const ry of [0, Math.PI / 2, Math.PI, -2]) it(`facing ${ry.toFixed(2)}: two points, given either way round, are each held by the arm on that side`, () => {
    const ctx = world();
    for (const crossed of [false, true]) {
      const r = JSON.parse(runInCtx(ctx, `(() => {
        const ry = ${ry}, at = x => V(x, 1.4, 0.6).applyAxisAngle(V(0, 1, 0), ry), a = at(-0.25), b = at(0.25);
        setKeloReach(() => (${crossed} ? { l: b, r: a } : { l: a, r: b }), 1e6);
        for (let i = 0; i < 120; i++) frame(1 / 60, ry);
        const t = keloReachTargets(), out = { l: own(keloLeftHand).x, r: own(keloRightHand).x, near: t.l.distanceTo(a) < 1e-9 && t.r.distanceTo(b) < 1e-9 };
        clearKeloReach(); return JSON.stringify(out); })()`));
      assert.ok(r.near, `${crossed ? 'given crossed' : 'given right'}: each point to the nearer shoulder`);
      assert.ok(r.l < -0.1 && r.r > 0.1, `${crossed ? 'given crossed' : 'given right'}: hands at ${r.l.toFixed(2)} and ${r.r.toFixed(2)} across him`);
    }
  });
  it('points one behind the other keep their hands (no changing over back and forth)', () => {
    const n = runInCtx(world(), `(() => { let k = 0, n = 0, was = null; setKeloReach(() => { k++; return { l: V(0.04 * Math.sin(k), 1.4, 0.5), r: V(-0.04 * Math.sin(k), 1.4, 0.7) }; }, 1e6);
      for (let i = 0; i < 100; i++) { const z = keloReachTargets().l.z; if (was !== null && z !== was) n++; was = z; } return n; })()`);
    assert.equal(n, 0);
  });
});

describe('BUG-86: a hand sets off gently', () => {
  it('sent from one thing to another 70 cm off: at most 5 cm in a frame at 60 fps, there within 0.4 s', () => {
    const r = JSON.parse(runInCtx(world(), `(() => { const tg = V(0.2, 1.1, 0.5), dt = 1 / 60; setKeloReach(() => ({ l: null, r: tg }), 1e6);
      for (let i = 0; i < 90; i++) frame(dt);
      let step = 0, last = W(keloRightHand), first = null, there = null; tg.set(0.3, 1.9, 0.5);
      for (let i = 0; i < 60; i++) { frame(dt); const p = W(keloRightHand), d = p.distanceTo(last) / U * 100; if (first === null) first = d; step = Math.max(step, d); last = p; if (there === null && keloIK.reachPosR.distanceTo(tg) < 0.05) there = (i + 1) * dt; }
      return JSON.stringify({ step, first, there }); })()`));
    console.log('# SWITCH', JSON.stringify(r));
    assert.ok(r.step < 5 && r.first < 2.5, `first ${r.first} cm, most ${r.step} cm`);
    assert.ok(r.there !== null && r.there < 0.4, `there after ${r.there}`);
  });
  it('on a lid that is already swinging: his target stays on it, no trail', () => {
    const cm = runInCtx(world(), `(() => { const tg = V(0.2, 1.0, 0.55), dt = 1 / 60; let worst = 0;
      setKeloReach(() => ({ l: null, r: tg }), 1e6);
      for (let i = 0; i < 60; i++) { tg.y += 1.2 * dt; frame(dt); if (i > 20) worst = Math.max(worst, keloIK.reachPosR.distanceTo(tg) / U * 100); }
      return worst; })()`);
    assert.ok(cm < 1, `trails ${cm} cm`);
  });
  it('a thing out of his arms, or into them, in mid walk: no arm swings out in one frame', () => {
    const r = JSON.parse(runInCtx(world(), `(() => { const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.3)), out = [];
      carriedObject = null; const dt = 1 / 60;
      for (let run = 0; run < 24; run++) {
        const start = run % 2 === 0;   // (into his arms, out of them)
        if (start) { keloGroup.remove(box); carriedObject = null; } else { keloGroup.add(box); carriedObject = box; }
        for (let i = 0; i < 60 + run * 5; i++) frame(dt, 0, true);
        let last = [own(keloLeftHand), own(keloRightHand)];
        if (start) { keloGroup.add(box); carriedObject = box; } else { keloGroup.remove(box); carriedObject = null; }
        frame(dt, 0, true);
        out.push(Math.max(own(keloLeftHand).distanceTo(last[0]), own(keloRightHand).distanceTo(last[1])) / U * 100);
      }
      return JSON.stringify(out.map(v => +v.toFixed(1))); })()`));
    console.log('# CARRY CHANGE cm in one frame', JSON.stringify(r));
    assert.ok(Math.max(...r) < 5, `worst ${Math.max(...r)} cm`);
  });
});
