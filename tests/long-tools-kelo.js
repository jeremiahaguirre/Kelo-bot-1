'use strict';
// Kelo with a box-built long tool in his hands, posed by the real code at 60 fps (tests/long-tools.test.js, tests/long-tools-ground.test.js)
const { createGameContext, runInCtx, loadScript } = require('./harness');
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
      const g = new THREE.Group(); if (ax === 'slab') far = Number(far); const add = (sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), new THREE.MeshBasicMaterial()); m.position.set(x, y, z); g.add(m); };
      if (ax === 'y') { add(0.03, L, 0.03, 0.1, L / 2, 0); add(w, 0.12, 0.03, 0.1, far ? L - 0.06 : 0.06, 0); }
      else if (ax === 'slab') { g.userData.realSize = true; add(L, far, w, 0, far / 2, 0); }   // (one flat or thick piece: far: its thickness)
      else { add(L, 0.03, 0.03, 0, 0.04, -0.1); add(0.12, 0.03, w, far ? L / 2 - 0.06 : -L / 2 + 0.06, 0.04, -0.1); }
      g.userData.itemName = name; g.scale.setScalar(U); return g;
    }
    if (typeof indoorTrip === 'undefined') globalThis.indoorTrip = { active: false, site: null };
    function run(spec, act) {
      if (carriedObject) keloGroup.remove(carriedObject);
      const o = carriedObject = tool(...spec), L = spec[1]; keloGroup.add(o);
      let z = 0; const r = { l: 0, r: 0, lo: 99, hi: -99, hw: 0, bite: 99 }, a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3();
      const stops = act === 'stops'; let left = 40, going = false, stint = 0;
      for (let i = 0; i < (stops ? 3600 : 420); i++) {
        // ('stops': to work and off again at ever other moments of the stroke, now and then a walk of one frame)
        if (stops && !left--) { going = !going; stint++; left = going ? (stint % 4 === 1 ? 0 : 50) : 45 + stint * 37 % 90; }
        const walks = act === 'walk' || going;
        T += 1 / 60; if (walks) z += 2.2 / 60;
        state.isWalking = walks; state.riding = null; state.botPos = { x: 0, z };
        keloGroup.position.set(0, 0, z); keloGroup.rotation.set(0, 0, 0);
        beginKeloPose(T); keloAnim.mode = walks ? 'walk' : 'idle';
        if (act === 'work' || (stops && !walks) || (act === 'turns' && i % 210 < 120)) keloAction(keloDigActFor(o));
        finishKeloPose(T);
        if (i < 60) continue;
        keloGroup.updateMatrixWorld(true);
        const S = keloLongShape(o); o.localToWorld(a.copy(S.pt(0))); o.localToWorld(b.copy(S.pt(L)));
        const gap = h => { keloGroup.localToWorld(keloPalmLocal(h, v)); return new THREE.Line3(a, b).closestPointToPoint(v, true, new THREE.Vector3()).distanceTo(v) / U * 100; };
        r.l = Math.max(r.l, gap(keloLeftHand)); r.r = Math.max(r.r, gap(keloRightHand));
        const box = new THREE.Box3().setFromObject(o, true), low = box.min.y / U * 100;
        r.top = Math.max(r.top || 0, box.max.y / U);
        // (how deep it comes into his chest: the part of it in front of his middle, half his chest wide, between hip and shoulder, cm)
        if (spec[3] === 'slab') { const inv = o.matrixWorld.clone().invert(); r.chest = r.chest || 0; for (let y = 1.1; y <= 1.7; y += 0.1) for (const x of [-0.2, -0.1, 0, 0.1, 0.2]) for (let q = 0.02; q < 0.3; q += 0.02) { const c = keloGroup.localToWorld(v.set(x, y, q)).applyMatrix4(inv); if (Math.abs(c.x) < L / 2 && Math.abs(c.z) < spec[2] / 2 && c.y > 0 && c.y < spec[4]) r.chest = Math.max(r.chest, (0.3 - q) / U * 100); }
          r.skin = Math.max(r.skin || 0, ...[keloLeftHand, keloRightHand].map(h => { const c = o.worldToLocal(keloGroup.localToWorld(keloPalmLocal(h, v))); return Math.max(Math.abs(Math.abs(c.y - spec[4] / 2) - spec[4] / 2), Math.abs(c.z) - spec[2] / 2, 0) * 100; })); }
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
  const go = (spec, act, indoors = false) => JSON.parse(runInCtx(ctx, `(() => { const was = keloLongIndoors; if (${indoors}) keloLongIndoors = () => true; try { return JSON.stringify(run(${JSON.stringify(spec)}, '${act}')); } finally { keloLongIndoors = was; } })()`));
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
module.exports = { kelo, THREE, SHOVEL, RAKE, BROOM, ROD, PICK, AXE, SNOW, SKIS };
