'use strict';
// AAA criterion 4 (GEMINI.md section 3, Jeremiah 2026-12-15): smooth animation changes, no snapping between
// poses. Measured live in the built game (Playwright, every frame, joint world positions) before the fix:
//  - setting off: the start clip handed over to the walk cycle with his right foot mid-swing while the foot
//    IK still held it planted, then let go in one frame: the foot jumped 35-38 cm (neighbouring frames 6-8 cm);
//  - stopping: the settle step restarted a foot that was already in the air from its old lift-off spot
//    behind him: 48-54 cm in one frame;
//  - climbing out of a cab (the getOut clip glides his body down to the ground): both feet stayed locked to
//    the ground and re-planted every few frames, 10-15 cm jumps each time.
// This replays the same sequences through the real pose code (js/animations.js, kelo-mocap.js,
// kelo-clips.js, kelo-ik.js) on a flat floor, frame by frame at 60 fps, and counts the snaps: a frame where
// a foot or hand moves more than 3 times as far as in any of the 2 frames either side, and more than 6 cm.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;

function kelo(search = '') {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/' + search, hostname: 'localhost', pathname: '/', search } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;   // a flat floor at y 0
    Math.random = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    var REC = [], T = 0, PU = SITE.unitsPerMetre || 1.6;
    function frame(setup) {
      T += 1 / 60;
      setup && setup.before && setup.before();
      beginKeloPose(T);
      setup && setup.pose && setup.pose();
      finishKeloPose(T);
      keloGroup.updateMatrixWorld(true);
      const w = o => o.getWorldPosition(new THREE.Vector3()).toArray();
      REC.push({ tag: setup && setup.tag, root: keloGroup.position.toArray(), j: { lFoot: w(keloLeftFoot), rFoot: w(keloRightFoot), lHand: w(keloLeftHand), rHand: w(keloRightHand) } });
    }
    // snaps: a joint's one-frame move > 3x its largest in the 2 frames either side, and > 6 cm
    function snaps(tag) {
      const R = REC, out = [], d = (i, k) => { const a = R[i - 1].j[k], b = R[i].j[k]; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / PU * 100; };
      let worst = 0;
      for (let i = 3; i < R.length - 2; i++) {
        if (tag && R[i].tag !== tag) continue;
        for (const k in R[i].j) {
          const s = d(i, k), nb = Math.max(d(i - 2, k), d(i - 1, k), d(i + 1, k), d(i + 2, k));
          if (s > 6 && s > 3 * nb) out.push(k + '@' + i + ' ' + s.toFixed(1) + ' cm (next to ' + nb.toFixed(1) + ')');
          worst = Math.max(worst, s);
        }
      }
      return { out, worst, n: R.length };
    }`);
  return ctx;
}

describe('Smooth pose changes: no snapping (AAA criterion 4)', () => {
  it('setting off at a brisk pace, walking and stopping: feet never jump', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // he stands, sets off and speeds up to 4.6 units/s (about his walk-to-run blend), walks on, then brakes to a stop
      let z = 0, v = 0, ph = 0, tStop = null;
      const walkFrame = (tag, want, acc) => frame({ tag, before() {
        v = want > v ? Math.min(want, v + acc / 60) : Math.max(want, v - acc / 60);
        z += v / 60;
        state.isWalking = v > 0 || want > 0; state.riding = null;
        state.botPos = { x: 0, z }; keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
      }, pose() { keloAnim.mode = state.isWalking ? 'walk' : 'idle'; } });
      for (let i = 0; i < 60; i++) walkFrame('stand', 0, 0);
      for (let i = 0; i < 150; i++) walkFrame('go', 4.6, 5);
      for (let i = 0; i < 120; i++) walkFrame('stop', 0, 7);
      for (let i = 0; i < 90; i++) walkFrame('still', 0, 0);
      return JSON.stringify(snaps());
    })()`));
    assert.ok(r.n === 420, 'frames ' + r.n);
    assert.ok(r.worst > 3, 'he really walked: worst one-frame foot move ' + r.worst.toFixed(1) + ' cm');
    assert.deepEqual(r.out, [], 'snaps');
  });

  it('several set-offs and stops at walking speeds: feet never jump', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      let z = 0, v = 0;
      const f = (want, acc) => frame({ before() {
        v = want > v ? Math.min(want, v + acc / 60) : Math.max(want, v - acc / 60);
        z += v / 60; state.isWalking = v > 0 || want > 0; state.riding = null;
        state.botPos = { x: 0, z }; keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
      }, pose() { keloAnim.mode = state.isWalking ? 'walk' : 'idle'; } });
      for (const sp of [1.4, 2.6, 3.6, 4.2, 5.2]) {
        for (let i = 0; i < 45; i++) f(0, 0);
        for (let i = 0; i < 100; i++) f(sp, 5);
        for (let i = 0; i < 80; i++) f(0, 7);
      }
      return JSON.stringify(snaps());
    })()`));
    assert.deepEqual(r.out, [], 'snaps');
  });

  it('climbing out of a cab (the getOut clip glides him from the seat to the ground): feet never jump', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // seated in the cab 1 m up for 3 s, then he gets out beside the door, 1.5 units to his left
      const seat = () => frame({ tag: 'seat', before() { state.riding = 'truck'; state.isWalking = false; state.botPos = { x: 0, z: 0 }; keloGroup.position.set(0, 1.6, 0); keloGroup.rotation.set(0, 0, 0); },
        pose() { keloAnim.mode = 'other'; keloAction('drive'); } });
      const out = () => frame({ tag: 'out', before() { state.riding = null; state.isWalking = false; state.botPos = { x: 1.5, z: 0 }; keloGroup.position.set(1.5, 0, 0); keloGroup.rotation.set(0, 0, 0); },
        pose() { keloAnim.mode = 'idle'; } });
      for (let i = 0; i < 180; i++) seat();
      for (let i = 0; i < 150; i++) out();
      const s = snaps('out');
      // the glide really happened: his feet came down from the cab
      const y0 = REC[180].j.lFoot[1], y1 = REC[REC.length - 1].j.lFoot[1];
      return JSON.stringify(Object.assign(s, { y0, y1 }));
    })()`));
    assert.ok(r.y0 - r.y1 > 0.8, `his feet came down from the cab: ${r.y0.toFixed(2)} -> ${r.y1.toFixed(2)}`);
    assert.deepEqual(r.out, [], 'snaps');
  });
  // Live (trial build, 2026-12-15): getting on the e-scooter he moved 54.6 cm in one frame (then 26.4), getting off
  // up to 47.7 cm: stepOnScooter/stepOffScooter had no root keys (a clip-level root flag is not read), so the
  // step from the kerb to the deck had no glide.
  it('stepping on and off the e-scooter: his body glides between the kerb and the deck, no jump', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      // standing at the boarding spot, then on the deck 0.9 u ahead and 0.2 u up, then off again
      const stand = tag => frame({ tag, before() { state.riding = null; state.isWalking = false; state.botPos = { x: 0, z: 0 }; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); },
        pose() { keloAnim.mode = 'idle'; } });
      const ride = () => frame({ tag: 'ride', before() { state.riding = 'scooter'; state.isWalking = false; state.botPos = { x: 0.9, z: 0 }; keloGroup.position.set(0.9, 0.2, 0); keloGroup.rotation.set(0, 0, 0); },
        pose() { keloAnim.mode = 'other'; keloAction('scoot'); } });
      for (let i = 0; i < 60; i++) stand('before');
      for (let i = 0; i < 150; i++) ride();
      for (let i = 0; i < 90; i++) stand('after');
      const PU2 = PU, mv = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / PU2 * 100;
      let on = 0, off = 0;
      for (let i = 1; i < REC.length; i++) { const d = mv(REC[i - 1].root, REC[i].root); if (REC[i].tag === 'ride') on = Math.max(on, d); else if (REC[i].tag === 'after') off = Math.max(off, d); }
      return JSON.stringify({ on, off, end: REC[REC.length - 1].root, top: REC[209].root });
    })()`));
    assert.ok(r.on < 5, `largest one-frame move getting on: ${r.on.toFixed(1)} cm`);
    assert.ok(r.off < 5, `largest one-frame move getting off: ${r.off.toFixed(1)} cm`);
    // every riding action's way on and off glides his body (the root channel), not only the e-scooter's
    const noGlide = JSON.parse(runInCtx(ctx, `JSON.stringify(Object.entries(KELO_ACTS).filter(([, A]) => A.ride)
      .flatMap(([n, A]) => [A.in, A.out].filter(c => c && !KELO_CLIPS[c].root).map(c => n + ':' + c)))`));
    assert.deepEqual(noGlide, [], 'riding clips with no root glide');
    assert.ok(Math.abs(r.top[0] - 0.9) < 0.01 && Math.abs(r.end[0]) < 0.01, `he ends on the deck, then on the kerb: ${r.top[0].toFixed(2)}, ${r.end[0].toFixed(2)}`);
  });
});
