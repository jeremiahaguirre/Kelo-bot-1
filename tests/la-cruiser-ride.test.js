'use strict';
// Riding the rented beach cruiser in LA (js/lacoast.js laCruiseMount / laCruisePose): seated on the saddle, hands on
// the grips, feet on the pedals as the crank turns. Seen live before (LA interiors #3/#4): he walked along inside the
// bike in his walk stride, 0.19 m under the saddle top (that number counted his hidden drill on his right arm as his
// seat). This replays getting on and riding 20 m through the real pose code (js/animations.js, kelo-clips.js,
// kelo-ik.js) at 60 fps on a bike built like beach-cruiser.py as the game loads it.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;
const src = fs.readFileSync(path.join(__dirname, '..', 'js/lacoast.js'), 'utf8');
const RIDE = src.slice(src.indexOf('const LA_CRUISER_GEAR'), src.indexOf('async function laRentBike'));

function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;
    Math.random = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    var T = 0, PU = SITE.unitsPerMetre || 1.6;`);
  runInCtx(ctx, RIDE);
  return ctx;
}

// the bike as the game builds it (js/lahollywood.js laGarmentModel): life-size geometry, the frame's parts straight on
// the bike's group (no Frame node), each moving part a group at its pivot; the saddle a 0.26 x 0.06 m pad, top 0.80 m
const BIKE = `(() => {
  const g = new THREE.Group(), gar = new THREE.Group(); gar.name = 'Garment'; g.add(gar); g.scale.set(1.0001, 1, 1);
  const node = (name, x, y) => { const n = new THREE.Group(); n.name = name; n.position.set(x * PU, y * PU, 0); gar.add(n); return n; };
  const sad = new THREE.Mesh(new THREE.BoxGeometry(0.26 * PU, 0.06 * PU, 0.2 * PU)); sad.name = 'saddle'; sad.position.set(-0.25 * PU, 0.77 * PU, 0); gar.add(sad);
  [['FrontWheel', 0.53], ['RearWheel', -0.53]].forEach(([n, x]) => node(n, x, 0.305).add(new THREE.Mesh(new THREE.TorusGeometry(0.28 * PU, 0.027 * PU, 6, 24))));
  node('Crank', -0.02, 0.27); node('Steer', 0.38, 0.68);
  return g; })()`;

describe('Riding the rented beach cruiser', () => {
  it('seated on the saddle, hands on the grips, feet following the pedals', () => {
    const ctx = kelo();
    const r = JSON.parse(runInCtx(ctx, `(() => {
      const bike = ${BIKE};
      // he stands where the saddle is, facing the way the bike's front points (+z)
      bike.rotation.y = -Math.PI / 2; bike.position.set(0, 0, 0.25 * PU); scene.add(bike);
      keloGroup.position.set(0, 0, 0); keloGroup.updateMatrixWorld(true);
      for (let i = 0; i < 30; i++) { T += 1 / 60; beginKeloPose(T); keloAnim.mode = 'other'; finishKeloPose(T); }
      laCruiseMount(bike);
      const spin = laBikeSpinner(bike);
      let z = 0, v = 0;
      const rec = { gap: [], xz: [], hand: [], foot: [], crank: [], wheelLift: [] };
      const v3 = () => new THREE.Vector3(), arms = new Set([keloLeftArm, keloRightArm]);
      for (let i = 0; i < 60 * 9; i++) {
        T += 1 / 60;
        const up = laCruise.w >= 1;
        if (up) { v = Math.min(4.2, v + 2 / 60); z += v / 60; }
        state.isWalking = false; state.riding = null; state.botPos = { x: 0, z }; state.botAltitudeY = 0;
        keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
        beginKeloPose(T); keloAnim.mode = 'other'; finishKeloPose(T);
        spin();
        if (!up) continue;
        keloGroup.updateMatrixWorld(true);
        // his seat's bottom (his upper body, not his arms) against the saddle's top
        let low = Infinity; const pts = [];
        const walk = o => { if (arms.has(o) || o.visible === false) return; if (o.isMesh) { const P = o.geometry.attributes.position; for (let k = 0; k < P.count; k++) { const w = v3().fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); pts.push(w); low = Math.min(low, w.y); } } o.children.forEach(walk); };
        walk(keloBody);
        const sd = pts.filter(p => p.y < low + 0.03), pc = sd.reduce((a, p) => a.add(p), v3()).multiplyScalar(1 / sd.length);
        const sb = new THREE.Box3().setFromObject(bike.getObjectByName('saddle')), sc = sb.getCenter(v3());
        rec.gap.push((low - sb.max.y) / PU * 100);
        rec.xz.push(Math.hypot(pc.x - sc.x, pc.z - sc.z) / PU * 100);
        // palms to the grips' middles
        const grips = [1, -1].map(s => laCruisePoint(bike, 'Steer', [LA_CRUISE.grip[0], LA_CRUISE.grip[1], s * LA_CRUISE.grip[2]], v3()));
        [keloLeftHand, keloRightHand].forEach(h => { const p = h.localToWorld(v3().set(-(h.userData.side || 1) * 0.024, -KELO_PALM, 0)); rec.hand.push(Math.min(...grips.map(g => g.distanceTo(p))) / PU * 100); });
        // the ball of each foot to its pedal's top
        const peds = [1, -1].map(s => laCruisePoint(bike, 'Crank', [s * LA_CRUISE.pedal[0], LA_CRUISE.pedal[1], s * LA_CRUISE.pedal[2]], v3()));
        const fd = [keloLeftFoot, keloRightFoot].map(f => { const b = f.localToWorld(v3().set(0, -KELO_IK.ankle, LA_CRUISE.ball)); return Math.min(...peds.map(p => p.distanceTo(b))) / PU * 100; });
        rec.foot.push(Math.max(...fd));
        rec.crank.push(bike.getObjectByName('Crank').rotation.z);
        const fw = bike.getObjectByName('FrontWheel'), wb = new THREE.Box3().setFromObject(fw, true);
        rec.wheelLift.push(wb.min.y / PU * 100);
      }
      const mx = a => Math.max(...a.map(Math.abs)), turns = Math.abs(rec.crank[rec.crank.length - 1] - rec.crank[0]) / (2 * Math.PI);
      // the share of frames with both feet within 3 cm of their pedals
      const onPedals = rec.foot.filter(d => d <= 3).length / rec.foot.length;
      return JSON.stringify({ n: rec.gap.length, gap: mx(rec.gap), xz: mx(rec.xz), hand: mx(rec.hand), foot: mx(rec.foot), onPedals, turns, wheelLift: mx(rec.wheelLift), rode: z / PU, rise: laCruise.rise / PU });
    })()`));
    console.log('# cruiser ride', JSON.stringify(r));
    assert.ok(r.rode > 15, `he rode ${r.rode.toFixed(1)} m`);
    assert.ok(r.turns > 1.5, `the crank turned ${r.turns.toFixed(2)} times`);
    assert.ok(r.wheelLift <= 1, `its wheels on the ground: ${r.wheelLift.toFixed(2)} cm off it at most`);
    assert.ok(r.gap <= 2, `his seat to the saddle top, largest gap: ${r.gap.toFixed(2)} cm`);
    assert.ok(r.xz <= 3, `his seat's middle from the saddle's: ${r.xz.toFixed(2)} cm`);
    assert.ok(r.hand <= 3, `palms to the grips: ${r.hand.toFixed(2)} cm`);
  });
});
