'use strict';
// Long tools at their real length in his hands (js/longtools.js, BUG-79). Before, everything over 0.87 m was shrunk to
// 0.87 m, and standing still a shovel, rake or broom hovered 10-30 cm from his palms.
// Replays the real pose code at 60 fps with box-built tools of the real sizes, standing, walking and working: both palms
// on the handle, the head off the ground while carried and on it while he works, narrow enough for a 0.9 m doorway.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { createGameContext, runInCtx, loadScript } = require('./harness');
const { loadReal } = require('./north-real');
const { ARMS_CROSSED } = require('./arms-crossed');
const THREE = require('../node_modules/three');

const CANVAS = `(() => { const ce = document.createElement.bind(document);
  document.createElement = t => { const e = ce(t); if (t === 'canvas') e.getContext = () => { const p = new Proxy({}, { get: (t, k) => k === 'data' ? new Uint8ClampedArray(4) : () => p, set: () => true }); return p; }; return e; }; })()`;


function kelo() {
  const ctx = createGameContext(['js/sitedata.js', 'js/agent.js'], { THREE, location: { protocol: 'https:', href: 'https://localhost/', hostname: 'localhost', pathname: '/', search: '' } });
  runInCtx(ctx, CANVAS);
  ['js/kelo-body.js', 'js/skins.js', 'js/animations.js', 'js/kelo-mocap-data.js', 'js/kelo-mocap.js', 'js/kelo-clips.js',
    'js/motion.js', 'js/kelo-ik.js', 'js/kelo-handoff.js', 'js/longtools.js'].forEach(f => loadScript(ctx, f));
  runInCtx(ctx, `buildKelo1Character3D({ skin: 'classic', detached: true });
    scene = new THREE.Scene(); scene.add(keloGroup);
    keloFloorAt = () => 0;
    var carriedObject = null, T = 0, U = 1.6;
    Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // [name, length m, head width m, long axis, head at the far end]
    function tool(name, L, w, ax, far) {
      const g = new THREE.Group(), add = (sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); g.add(m); };
      if (ax === 'y') { add(0.03, L, 0.03, 0.1, L / 2, 0); add(w, 0.12, 0.03, 0.1, far ? L - 0.06 : 0.06, 0); }
      else { add(L, 0.03, 0.03, 0, 0.04, -0.1); add(0.12, 0.03, w, far ? L / 2 - 0.06 : -L / 2 + 0.06, 0.04, -0.1); }
      g.userData.itemName = name; g.scale.setScalar(U); return g;
    }
    function run(spec, act) {
      if (carriedObject) keloGroup.remove(carriedObject);
      const o = carriedObject = tool(...spec), L = spec[1]; keloGroup.add(o);
      let z = 0; const r = { l: 0, r: 0, lo: 99, hi: -99, hw: 0, bite: 99 }, a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i < 420; i++) {
        T += 1 / 60; if (act === 'walk') z += 2.2 / 60;
        state.isWalking = act === 'walk'; state.riding = null; state.botPos = { x: 0, z };
        keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
        beginKeloPose(T); keloAnim.mode = act === 'walk' ? 'walk' : 'idle';
        if (act === 'work' || (act === 'turns' && i % 210 < 120)) keloAction(keloDigActFor(o));
        finishKeloPose(T);
        if (i < 60) continue;
        keloGroup.updateMatrixWorld(true);
        const S = keloLongShape(o); o.localToWorld(a.copy(S.pt(0))); o.localToWorld(b.copy(S.pt(L)));
        const gap = h => { keloGroup.localToWorld(keloPalmLocal(h, v)); return new THREE.Line3(a, b).closestPointToPoint(v, true, new THREE.Vector3()).distanceTo(v) / U * 100; };
        r.l = Math.max(r.l, gap(keloLeftHand)); r.r = Math.max(r.r, gap(keloRightHand));
        const box = new THREE.Box3().setFromObject(o, true), low = box.min.y / U * 100;
        r.top = Math.max(r.top || 0, box.max.y / U);
        const hp = keloGroup.worldToLocal(a.clone()); if (r.was) r.step = Math.max(r.step || 0, hp.distanceTo(r.was) / U * 100); Object.defineProperty(r, 'was', { value: hp, configurable: true });
        r.lo = Math.min(r.lo, low); r.hi = Math.max(r.hi, low); r.hw = Math.max(r.hw, box.max.x / U, -box.min.x / U); r.len = a.distanceTo(b) / U;
        // how far the handle and head of the tool stay from his head (a ball as wide as his helmet), cm
        const hb = new THREE.Box3(); keloHead.traverse(m => { if (m.isMesh && m.visible) hb.expandByObject(m); });
        const hc = keloHead.localToWorld(new THREE.Vector3(0, 0.36, 0)), hd = new THREE.Line3(a, b).closestPointToPoint(hc, true, new THREE.Vector3()).distanceTo(hc);
        r.head = Math.min(r.head ?? 99, (hd - 0.46) / U * 100);
        const X = keloArmsCrossed(); r.crossed = (r.crossed || 0) + X.crossed; r.swap = Math.max(r.swap ?? -9, X.swap); r.gap = Math.min(r.gap ?? 9, X.gap);
      }
      return r;
    }`);
  runInCtx(ctx, ARMS_CROSSED);
  const go = (spec, act) => JSON.parse(runInCtx(ctx, `JSON.stringify(run(${JSON.stringify(spec)}, '${act}'))`));
  // the shovel at work with a fault put in: each arm is sent to a grip on the other side of him
  go.swapped = spec => JSON.parse(runInCtx(ctx, `(() => { const was = keloLongReach; keloLongReach = () => { const g = was(); if (g) { const p = new THREE.Vector3(0.25, 1.3, 0.45), q = new THREE.Vector3(-0.25, 1.3, 0.45); g.l = keloGroup.localToWorld(p); g.r = keloGroup.localToWorld(q); } return g; };
    try { return JSON.stringify(run(${JSON.stringify(spec)}, 'work').crossed); } finally { keloLongReach = was; } })()`));
  // laid down on the ground in front of him, and taken up again from there a step to the side
  go.lay = (spec, floor = 0) => JSON.parse(runInCtx(ctx, `(() => { run(${JSON.stringify(spec)}, 'stand'); keloFloorAt = () => ${floor}; const o = carriedObject, L = ${spec[1]}, U = 1.6, a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), r = {}; let px = 0, pz = 0;
    const phase = name => { const q = r[name] = { palms: 0, low: 99, step: 0, n: 0 }; let was = null; return on => {
      T += 1 / 60; state.isWalking = false; keloGroup.position.set(px, 0, pz); keloGroup.rotation.set(0, 0, 0); beginKeloPose(T); keloAnim.mode = 'idle'; finishKeloPose(T); q.n++;
      scene.updateMatrixWorld(true); const S = keloLongShape(o); o.localToWorld(a.copy(S.pt(0))); o.localToWorld(b.copy(S.pt(L)));
      const line = new THREE.Line3(a, b), gap = h => { keloGroup.localToWorld(keloPalmLocal(h, v)); return line.closestPointToPoint(v, true, new THREE.Vector3()).distanceTo(v) / U * 100; };
      if (on()) q.palms = Math.max(q.palms, gap(keloLeftHand), gap(keloRightHand));
      q.low = Math.min(q.low, (new THREE.Box3().setFromObject(o, true).min.y - ${floor}) / U * 100);
      const m = a.clone().add(b).multiplyScalar(0.5); if (was) q.step = Math.max(q.step, m.distanceTo(was) / U * 100); was = m; }; };
    let f = phase('down'), laid = null; carriedObject = null; keloHandoffSwap(o, null, { placed: g => { laid = g; } });
    for (let i = 0; i < 200 && keloHand.down; i++) f(() => keloHand.down);
    r.laid = laid === o; r.flat = new THREE.Box3().setFromObject(o, true).getSize(v).y / U * 100; f = phase('lies'); for (let i = 0; i < 60; i++) f(() => false);
    f = phase('up'); px = 0.1; pz = -0.08; keloGroup.position.set(px, 0, pz); keloGroup.updateMatrixWorld(true); carriedObject = o; keloHandoffSwap(null, o, { lies: true });
    let crossed = 0; for (let i = 0; i < 200 && keloHand.up; i++) { f(() => keloHand.up && keloHand.up.attached); if (keloHand.up && keloHand.up.attached) crossed += keloArmsCrossed().crossed ? 1 : 0; }
    r.crossed = crossed; f = phase('held'); for (let i = 0; i < 60; i++) f(() => true); keloFloorAt = () => 0; return JSON.stringify(r); })()`));
  // off a belt 0.84 units high in front of him: how far its head turns, how low it dips under the belt's top, his palms
  go.belt = spec => JSON.parse(runInCtx(ctx, `(() => { run(${JSON.stringify(spec)}, 'stand'); const L = ${spec[1]}, U = 1.6, v = new THREE.Vector3(); keloGroup.remove(carriedObject); const o = carriedObject = tool(...${JSON.stringify(spec)}), r = { low: 99, palms: 0, turn: 0, step: 0, crossed: 0 };
    keloHandoffSwap(null, o, { from: { x: 0, y: 0.84, z: 0.78 } }); let up0 = null, was = null;
    for (let i = 0; i < 200 && keloHand.up; i++) { T += 1 / 60; state.isWalking = false; keloGroup.position.set(0, 0, 0); keloGroup.rotation.set(0, 0, 0); beginKeloPose(T); keloAnim.mode = 'idle'; finishKeloPose(T); scene.updateMatrixWorld(true);
      const S = keloLongShape(o), a = o.localToWorld(S.pt(0).clone()), b = o.localToWorld(S.pt(L).clone()), dir = a.clone().sub(b).normalize(), line = new THREE.Line3(a, b), mid = a.clone().add(b).multiplyScalar(0.5);
      up0 = up0 || dir.clone(); r.turn = Math.max(r.turn, dir.angleTo(up0) * 180 / Math.PI); if (was) r.step = Math.max(r.step, mid.distanceTo(was) / U * 100); was = mid;
      if (keloHand.up && keloHand.up.attached) { for (const h of [keloLeftHand, keloRightHand]) { keloGroup.localToWorld(keloPalmLocal(h, v)); r.palms = Math.max(r.palms, line.closestPointToPoint(v, true, new THREE.Vector3()).distanceTo(v) / U * 100); } r.crossed += keloArmsCrossed().crossed ? 1 : 0; if (keloHand.up.k < 0.3) r.low = Math.min(r.low, (new THREE.Box3().setFromObject(o, true).min.y - 0.84) / U * 100); } }
    return JSON.stringify(r); })()`));
  go.ride = spec => JSON.parse(runInCtx(ctx, `(() => { const r = { jump: 0 }; run(${JSON.stringify(spec)}, 'stand'); const o = carriedObject; let was = o.scale.x;
    for (let i = 0; i < 240; i++) { T += 1 / 60; state.riding = i < 120 ? 'v' : null; state.isWalking = false; beginKeloPose(T); keloAnim.mode = i < 120 ? 'ride' : 'idle'; finishKeloPose(T);
      if (i === 100) r.on = o.visible; r.jump = Math.max(r.jump, Math.abs(o.scale.x - was) / 1.6); was = o.scale.x; }
    r.off = o.scale.x; r.vis = o.visible; return JSON.stringify(r); })()`));
  return go;
}
const SHOVEL = ['A sturdy shovel', 1.3, 0.23, 'y', false], RAKE = ['A landscape rake', 1.695, 0.61, 'y', false],
  BROOM = ['A broom', 1.53, 0.26, 'x', true], ROD = ['A fishing rod', 2.1, 0.12, 'x', false],
  PICK = ['A pickaxe', 0.92, 0.69, 'y', true], AXE = ['An axe', 0.76, 0.19, 'y', true],
  SNOW = ['A snow shovel', 1.64, 0.46, 'y', false], SKIS = ['A pair of cross-country skis', 1.97, 0.12, 'y', false];

describe('laid down on the ground and taken up again (js/kelo-handoff.js, BUG-111)', () => {
  // Before: he stopped at a half squat with his hands 36 cm above it, and it stood up straight in one frame
  const go = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM, PICK, AXE, ROD]) it(spec[0], () => {
    const r = go.lay(spec), what = JSON.stringify(r);
    assert.ok(r.laid && r.flat < 6 && Math.abs(r.lies.low) < 0.5, 'flat on the ground: ' + what);
    for (const k of ['down', 'up', 'held']) assert.ok(r[k].palms < 15 && r[k].step < 9 && r[k].low > -5, k + ': ' + what);
    assert.equal(r.crossed, 0);
  });
});
describe('taken off the Storehouse belt (BUG-102)', () => {
  // Before: a rake stood head down on the belt and was turned end over end through it, his palms up to 74 cm off
  const go = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM]) it(spec[0], () => {
    const r = go.belt(spec), what = JSON.stringify(r);
    assert.ok(r.turn < 45 && r.low > -4 && r.palms < 18 && r.step < 9 && r.crossed === 0, what);
  });
});
describe('Long tools at their real length, both hands on the handle', () => {
  const run = kelo();
  for (const spec of [SHOVEL, RAKE, BROOM, ROD, PICK, AXE]) for (const act of ['stand', 'walk']) {
    it(`${spec[0]}, ${act}`, () => {
      const r = run(spec, act), at = JSON.stringify(r);
      assert.ok(Math.abs(r.len - spec[1]) < 0.02, `its real length: ${at}`);
      assert.ok(r.l < (spec === RAKE || spec === ROD ? 6 : 3) && r.r < 3, `palms on the handle, cm: ${at}`);   // (carried head up his left hand gives a little)
      if (process.env.SHOW) console.log(spec[0], act, at);
      assert.ok(r.lo > 1, `clear of the ground: ${at}`);
      assert.equal(r.crossed, 0, `his arms never cross: ${at}`);
    });
  }
  it('a shovel bites the ground and is lifted out of it', () => {
    const r = run(SHOVEL, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 3 && r.r < 3, at);
    assert.ok(r.lo < -3 && r.lo > -20, `the blade goes in a hand's depth: ${at}`);
    assert.ok(r.hi > 25, `and comes up with its load: ${at}`);
  });
  it('through a 0.9 m door: everything within 0.45 m of his middle, and under a 2.13 m head as he stands', () => {
    for (const spec of [SHOVEL, RAKE, SNOW, BROOM, PICK, AXE, SKIS, ROD]) { const r = run(spec, 'walk'); if (process.env.SHOW) console.log('door', spec[0], r.hw, r.top, r.head);  assert.ok(r.hw < 0.445 && r.top < 2.13, `${spec[0]}: ${JSON.stringify(r)}`); assert.ok(r.l < 6 && r.r < 3 && r.lo > 1 && !r.crossed && r.head > 0, `${spec[0]}: ${JSON.stringify(r)}`); }
  });
  it('turning a rake over, from carrying it to raking and back, it never goes through his head or into the ground', () => {
    const r = run(RAKE, 'turns'), at = JSON.stringify(r);
    // (his left hand lets go and takes it again as it goes over; the ball is up to 8 cm wider than his helmet)
    assert.ok(r.head > -9 && r.lo > -12 && r.l < 16 && r.r < 3 && !r.crossed, at);
    assert.ok(r.step < 40, `its head moves on frame by frame, no jump, cm a frame: ${at}`);
  });
  it('riding he has put it away, and it is back at its full length once he is off', () => {
    const r = run.ride(SHOVEL);
    assert.deepEqual([r.on, r.off, r.jump < 0.12], [false, 1.6, true], JSON.stringify(r));
  });
  it('a rake stays at the ground, both ways', () => {
    const r = run(RAKE, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 3 && r.r < 3, at);
    assert.ok(r.lo > -12 && r.hi < 15, at);
  });
  it('his arms never cross while he works (BUG-85), and the check does see crossed arms', () => {
    for (const spec of [SHOVEL, RAKE, BROOM, PICK, AXE]) { const r = run(spec, 'work'); assert.equal(r.crossed, 0, `${spec[0]}: ${JSON.stringify(r)}`);
      // (the ball is up to 8 cm wider than his helmet in front; with the axe's handle through his head this read -11)
      assert.ok(r.head > -9 && r.l < (spec === PICK ? 8 : 4), `${spec[0]} clear of his head, both hands on it: ${JSON.stringify(r)}`); }
    assert.ok(run.swapped(SHOVEL) > 100, 'grips handed to the wrong arms are caught');
  });
  it('a pickaxe reaches the ground with both hands on it', () => {
    const r = run(PICK, 'work'), at = JSON.stringify(r);
    assert.ok(r.l < 8 && r.r < 3, at);
    // (its point goes in, straight ahead of him: flat across, as it was, half its 0.69 m head swung 0.65 m out to his side, 4 cm up)
    assert.ok(r.lo < -2 && r.lo > -15 && r.hw < 0.45, at);
  });
});

describe('Which things are held that way', () => {
  it('setCarriedObject keeps a long tool at real size, and still shrinks an armful', () => {
    const { run } = loadReal();
    const held = n => run(`(() => { const m = buildItemModel3D(${JSON.stringify(n)}, { label: false }); const g = keloGroup; keloGroup = null; try { setCarriedObject(m); } finally { keloGroup = g; } carriedObject = null; return [m.scale.x, itemModelSize(m) * m.scale.x / 1.6, keloLongKind(m)]; })()`);
    for (const [n, L] of [['A sturdy shovel', 1.3], ['A landscape rake', 1.695], ['An asphalt rake', 1.858], ['A fishing rod', 2.1], ['A pair of cross-country skis', 1.97], ['A pickaxe', 0.92], ['A snow shovel', 1.64], ['A push broom', 1.34]]) {
      const [s, len, kind] = held(n);
      assert.ok(kind, `${n} is a long tool`);
      assert.equal(s, 1.6, n); assert.ok(Math.abs(len - L) < 0.03, `${n}: ${len} m`);
    }
    for (const n of ['Pine planks', 'A sand bucket and spade', 'Ski boots', 'A tool rack', 'Shovel, pickaxe and rake']) assert.equal(held(n)[2], null, n);
    assert.ok(held('Pine planks')[1] < 0.89);
  });
});

describe('Setting a long tool down', () => {
  it('a broom does not bend over his hands, and a pickaxe is laid down flat on the ground', () => {
    const { run } = loadReal();
    const r = run(`(() => { const out = {}; for (const n of ['A broom', 'A pickaxe']) { const m = buildItemModel3D(n, { label: false }); lifeSize(m); out[n] = { long: keloLongKind(m), soft: typeof softPrepare === 'function' && Boolean(softPrepare(m)) };
      const d = keloHandoffDownPlan(m, {}); out[n].lay = d; } return out; })()`);
    assert.equal(r['A broom'].soft, false); assert.equal(r['A pickaxe'].lay, true, JSON.stringify(r)); assert.equal(r['A broom'].lay, false, 'its model lies along x already');
  });
});

describe('The e-scooter', () => {
  it('its two grips are for the arm on their own side (keloLeftArm hangs at his -x, js/gearmodels.js)', () => {
    const { run } = loadReal();
    const [l, r] = run(`(() => { const m = electricScooterModel(); m.updateMatrixWorld(true); const at = o => m.worldToLocal(o.getWorldPosition(new THREE.Vector3())).z; return [at(m.userData.gripL), at(m.userData.gripR)]; })()`);
    // (he faces the model's +x, so his own +x is its -z; the model is built small and scaled up in the world)
    assert.ok(l > 0.05 && r < -0.05, `grips at z ${l} and ${r}`);
  });
});
