'use strict';
// The welding gloves he really puts on (js/weldgloves.js, BUG-78; assets/models/items/welding-gloves.glb). Measured on
// the real model and his hand built as js/kelo-body.js builds it: the model and the game's numbers agree, a glove lying
// is exactly the model, a worn one covers his hand and fingers in every grip, nothing jumps between one state and the
// next, and wherever a job is cut short both gloves are in one place.
const { describe, it, before } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const { createGameContext, runInCtx } = require('./harness');
const ROOT = path.join(__dirname, '..');
let ctx, THREE;
const run = s => runInCtx(ctx, s);

before(async () => {
  THREE = await import('three');
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
  const load = f => { const buf = fs.readFileSync(path.join(ROOT, f)); return new Promise((res, rej) => new GLTFLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', res, rej)); };
  const gltf = await load('assets/models/items/welding-gloves.glb'), kelo = await load('assets/models/kelo/kelo.glb'), PALMS = {};
  kelo.scene.traverse(o => { if (o.isMesh && /Handpalmcover$/.test(o.name)) PALMS[o.name[0]] = o.geometry; });   // (the palm the game draws: squarer than the built one)
  const body = fs.readFileSync(path.join(ROOT, 'js/kelo-body.js'), 'utf8');
  const cut = (a, b) => body.slice(body.indexOf(a), body.indexOf(b, body.indexOf(a)));
  ctx = createGameContext([], { THREE, GLOVES: gltf.scene, PALMS, performance });
  run(`var KELO_ADULT = false, KELO_PROPS = { hand: 1 }, KELO_REST_GRIP = 0.3, KELO_PALM = 0.055, ITEM_LIFE_SCALE = 1.6, keloPartTags = new WeakMap(), keloBuiltParts = new WeakSet(), keloAnim = { dt: 1 / 60 };
    function keloMesh(geo, mat, o = {}) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial()); if (o.pos) m.position.set(...o.pos); return m; }`);
  run(cut('function keloCapsuleProfile', '\n    }') + '\n    }'); run(cut('function keloRoundedBox', '\n    }') + '\n    }');
  run(cut('let _keloHandParts', '// The middle of a palm'));
  run(fs.readFileSync(path.join(ROOT, 'js/weldgloves.js'), 'utf8'));
  run(`var state = { weldSetup: { glovesAt: 'cart' } }, weldRig = { group: new THREE.Group() };
    function weldMat() { return new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); } function weldSetupState() { return state.weldSetup; }
    function weldMark(n, out = new THREE.Vector3()) { return out.set(3, 1, -2); }
    function weldPalmWorld(out, hand) { return hand.localToWorld(out.set(-hand.userData.side * 0.024, -KELO_PALM - 0.02, 0)); }
    var keloGroup = new THREE.Group(); var keloLeftHand, keloRightHand; const arms = [-1, 1].map(s => { const e = new THREE.Group(), h = new THREE.Group(); e.position.set(s * 0.33, 1.5, 0.1); e.rotation.x = -1.4; h.position.y = -0.32; e.add(h); buildKeloHand(h, s, {});
      e.add(new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.05, 0.27, 16).translate(0, -0.16, 0))); return h; });
    keloLeftHand = arms[0]; keloRightHand = arms[1];
    const Pts = g => { weldRig.group.updateMatrixWorld(true); return g.parts.map(p => { const a = p.mesh.geometry.attributes.position, o = []; for (let i = 0; i < a.count; i++) o.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(p.mesh.matrixWorld)); return o; }).flat(); };
    const bend = () => { arms.forEach(h => h.parent.updateMatrixWorld(true)); weldGlovesFrame(1 / 60); };
    weldGlovesFrom(GLOVES);`);
});

describe('the welding gloves', () => {
  it('a lying glove is the model itself: what he set down is what he picks up', () => {
    const r = run(`(() => { weldGlovesSettle('cart'); bend(); let worst = 0, low = 9; const src = {};
      GLOVES.traverse(o => { if (o.isMesh) src[o.material.name] = o.geometry.attributes.position; });
      for (const k of ['left', 'right']) { const g = weldGloves[k]; Pts(g).forEach(p => { low = Math.min(low, p.y - 0.993); });
        // every point of it is a point of the model (1.6 to the metre, the pair's middle on the mark)
        for (const part of g.parts) { const P = src[part.mesh.name], a = part.mesh.geometry.attributes.position, zMid = (WELD_GLOVE.mouth + WELD_GLOVE.tip) / 2;
          const set = new Set(); for (let i = 0; i < P.count; i++) set.add([P.getX(i) * 1.6, P.getY(i) * 1.6, P.getZ(i) * 1.6 - zMid].map(v => Math.round(v * 250)).join());
          for (let i = 0; i < a.count; i += 7) { const q = new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(part.mesh.matrixWorld).sub(new THREE.Vector3(3, 0.993, -2)); let hit = false;
            for (let x = -1; x < 2 && !hit; x++) for (let y = -1; y < 2 && !hit; y++) for (let z = -1; z < 2 && !hit; z++) hit = set.has([q.x * 250, q.y * 250, q.z * 250].map((v, j) => Math.round(v) + [x, y, z][j]).join()); if (!hit) worst++; } } }
      return { worst, low }; })()`);
    assert.equal(r.worst, 0, 'points off the model'); assert.ok(Math.abs(r.low) < 0.006, `on the welder: ${r.low}`);
  });

  it('worn, every finger is inside its own glove finger and the palm is covered, open hand to fist', () => {
    const r = run(`(() => { state.weldSetup.glovesAt = 'hands'; weldGlovesSettle('hands'); let least = 9, where = '';
      for (const grip of [0, 0.3, 0.6, 0.87, 1]) { [keloLeftHand, keloRightHand].forEach(h => setKeloGrip(h, grip)); bend();
        for (const k of ['left', 'right']) { const g = weldGloves[k], u = weldGloveHand(k).userData, part = g.parts.find(p => p.mesh.name === 'hide'), hide = part.mesh; weldRig.group.updateMatrixWorld(true); hide.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2);
          // (every point of his palm: leather outside it, seen from the palm's middle line)
          { const palm = weldGloveHand(k), P = PALMS[k[0]].attributes.position; for (let i = 0; i < P.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i).multiplyScalar(1.6); if (v.y > -0.014) continue; const from = palm.localToWorld(new THREE.Vector3(0, Math.max(-0.068, v.y), 0)), to = palm.localToWorld(v.clone()), far = from.distanceTo(to);
            const hits = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 0.15).intersectObject(hide), room = hits.length ? hits[hits.length - 1].distance - far : -1; if (room < least) { least = room; where = [k, 'palm', grip, v.x, v.y, v.z].join(); } } }
          [...u.fingers.map(f => [f.base, f.tip, 0.032, 0.0145]), [u.thumb, u.thumbTip, 0.028, 0.015]].forEach(([a, b, lb, rad], i) => {
            [...(i === 3 ? [[a, 0.012], [a, 0.0225]] : []), [b, lb * 0.4], [b, lb - 0.0135]].forEach(([o, l]) => { const c = o.localToWorld(new THREE.Vector3(0, -l, 0));
              for (let q = 0; q < 8; q++) { const d = new THREE.Vector3(Math.cos(q * Math.PI / 4), 0, Math.sin(q * Math.PI / 4)).transformDirection(o.matrixWorld);
                // (at the tip its own glove finger's leather, not its neighbour's; nearer the hand the skins join)
                const hits = new THREE.Raycaster(c, d, 0, o === a || l < lb * 0.5 ? 0.13 : 0.06).intersectObject(hide).filter(x => o === a || l < lb * 0.5 || part.fin[x.face.a] === i), room = hits.length ? hits[hits.length - 1].distance - rad * 0.92 : -1;
                if (room < least) { least = room; where = [k, i, grip, q, l].join(); } } }); }); } }
      return { least, where }; })()`);
    assert.ok(r.least > 0, `a finger shows by ${r.least} at ${r.where}`);
  });

  it('each finger is a piece of its own, round in a closed fist, and the hem lies close round the cuff', () => {
    const r = run(`(() => { weldGlovesSettle('hands'); setKeloGrip(keloRightHand, 1); bend(); const g = weldGloves.right, hide = g.parts.find(p => p.mesh.name === 'hide'), u = keloRightHand.userData, P = hide.mesh.geometry.attributes.position; weldRig.group.updateMatrixWorld(true);
      const n = [0, 0, 0, 0], wide = [0, 1, 2].map(k => { const lo = [9, 9], v = new THREE.Vector3(); let z0 = 9, z1 = -9; for (let i = 0; i < P.count; i++) if (hide.fin[i] === k) { u.fingers[k].tip.worldToLocal(v.fromBufferAttribute(P, i).applyMatrix4(hide.mesh.matrixWorld)); if (v.y < -0.005 && v.y > -0.02) { z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } } return z1 - z0; });
      hide.fin.forEach(k => { if (k >= 0) n[k]++; }); const welt = g.parts.find(p => p.mesh.name === 'welt'); return { sewn: Boolean(hide.sewn), n, wide, off: Math.max(...welt.off) }; })()`);
    assert.ok(r.sewn); r.n.forEach(k => assert.ok(k > 100)); r.wide.forEach(w => assert.ok(w > 0.026 && w < 0.036, `finger ${w} wide`)); assert.ok(r.off < 0.006, `hem ${r.off} off the leather`);
  });

  it('the cuff goes over his wrist and up the forearm, clear of it all round', () => {
    const r = run(`(() => { weldGlovesSettle('hands'); setKeloGrip(keloRightHand, 0.3); bend(); const g = weldGloves.right, e = keloRightHand.parent; let min = 9, top = -9;
      const cuff = g.parts.find(p => p.mesh.name === 'cuff').mesh, a = cuff.geometry.attributes.position; weldRig.group.updateMatrixWorld(true);
      for (let i = 0; i < a.count; i++) { const v = e.worldToLocal(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(cuff.matrixWorld)), y = v.y + 0.32; top = Math.max(top, y); if (y > 0.03) min = Math.min(min, Math.hypot(v.x, v.z) - (0.05 + 0.014 * Math.min(1, (y - 0.025) / 0.27))); }
      return { min, top }; })()`);
    assert.ok(r.top > 0.22, `cuff reaches ${r.top}`); assert.ok(r.min > 0.002, `cuff ${r.min} off his arm`);
  });

  it('from the welder to his hand and back nothing jumps, whatever is mixed with what', () => {
    const r = run(`(() => { const g = weldGloves.right; weldGlovesSettle('cart'); g.rest = { o: new THREE.Vector3(0, 0.96, 0.75), yaw: Math.PI };   // (in front of him, the cuffs his way)
      let most = 0, where = '', last = null;
      const at = (o, n) => { Object.assign(g, o); g.key = ''; bend(); const p = Pts(g); if (last) for (let i = 0; i < p.length; i += 5) { const d = p[i].distanceTo(last[i]); if (d > most) { most = d; where = n; } } last = p; };
      const seq = (n, N, f) => { for (let i = 0; i <= N; i++) at(f(i / N), n + ' ' + i); };
      // (his other palm stays on what it holds: the test hand is put there)
      const put = v => { const h = keloLeftHand, e = h.parent; e.updateMatrixWorld(true); const off = weldPalmWorld(new THREE.Vector3(), h).sub(e.position); e.position.copy(v).sub(off); e.updateMatrixWorld(true); };
      put(weldGloveLyingAt(g, WELD_GLOVE.grab)); g.grab = 'cuff'; g.d = WELD_GLOVE.over; g.at = 'cart'; at({}, 'lying');
      Object.assign(g, { at: 'held', by: 'left' }); seq('grip', 10, k => ({ hold: k })); seq('lift', 40, k => ({ lie: 1 - k }));
      const from = weldPalmWorld(new THREE.Vector3(), keloLeftHand), to = weldGloveHoldAt(g, g.d); seq('bring', 120, k => { put(from.clone().lerp(to, k)); return { sl: k }; });
      seq('on', 80, k => { put(weldGloveHoldAt(g, WELD_GLOVE.over * (1 - k))); return { d: WELD_GLOVE.over * (1 - k) }; });
      at({ at: 'on', d: 0 }, 'worn'); seq('let go', 10, k => ({ hold: 1 - k })); at({ by: null, sl: 0 }, 'free');
      return { most, where }; })()`);
    assert.ok(r.most < 0.032, `${(r.most / 1.6 * 100).toFixed(1)} cm in one step at ${r.where}`);
  });

  it('fetched, both hang by their cuffs from his fist, not stiff between his hands, and lie down where he puts them', () => {
    const r = run(`(() => { state.weldSetup.glovesAt = null; weldGlovesSettle(null); const arm = keloRightHand.parent; arm.parent && arm.parent.remove(arm);
      globalThis.carriedObject = new THREE.Group(); carriedObject.userData.itemName = 'A pair of leather welding gloves'; keloGroup.add(carriedObject); carriedObject.position.set(0.33, 1.2, 0.5); keloGroup.updateMatrixWorld(true);
      let step = 0, last = null; for (let i = 0; i < 60; i++) { bend(); const p = Pts(weldGloves.left); if (last) for (let k = 0; k < p.length; k += 9) step = Math.max(step, p[k].distanceTo(last[k])); last = p; }
      const palm = weldPalmWorld(new THREE.Vector3(), keloRightHand), out = ['left', 'right'].map(k => { const p = Pts(weldGloves[k]); return { near: Math.min(...p.map(v => v.distanceTo(palm))), low: palm.y - Math.min(...p.map(v => v.y)), wide: Math.max(...p.map(v => Math.hypot(v.x - palm.x, v.z - palm.z))) }; });
      const hidden = !carriedObject.visible, obj = carriedObject; keloGroup.remove(obj); obj.position.set(3, 0.993, -2); globalThis.carriedObject = null; weldGlovesLaid(obj); state.weldSetup.glovesAt = 'cart'; bend();
      return { out, step, hidden, at: ['left', 'right'].map(k => weldGloves[k].at).join(), x: weldGloves.left.rest.o.x }; })()`);
    assert.ok(r.hidden); r.out.forEach(g => { assert.ok(g.near < 0.03, `palm to leather ${g.near}`); assert.ok(g.low > 0.3, `hangs ${g.low} below the fist`); assert.ok(g.wide < 0.2, `${g.wide} out to the side`); });
    assert.ok(r.step < 0.06, `${r.step} in a frame`); assert.equal(r.at, 'cart,cart'); assert.equal(r.x, 3);
  });

  it('a job cut short: both gloves in one place, and no save knows a third', () => {
    const r = run(`(() => { Object.assign(weldGloves.left, { at: 'held', by: 'right', hold: 1, d: 0.2, sl: 0.5 }); weldGlovesSettle('cart'); const a = ['left', 'right'].map(k => [weldGloves[k].at, weldGloves[k].by, weldGloves[k].hold]); weldGlovesSettle('hands'); return JSON.stringify([a, ['left', 'right'].map(k => weldGloves[k].at)]); })()`);
    assert.equal(r, '[[["cart",null,0],["cart",null,0]],["on","on"]]');
    const src = fs.readFileSync(path.join(ROOT, 'js/welding.js'), 'utf8');
    assert.deepEqual([...new Set([...src.matchAll(/glovesAt = '(\w+)'/g)].map(m => m[1]))].sort(), ['cart', 'hands']);
  });
  it('inside a glove that is on, his own fingers are not drawn (the thumb came through in a tight fist), and are again once it is off', () => {
    const r = JSON.parse(run(`(() => { const o = [], look = () => o.push(['left', 'right'].map(k => { const u = weldGloveHand(k).userData; return [u.thumb.visible, u.fingers.every(q => q.base.visible)]; }));
      state.weldSetup = { ...(state.weldSetup || {}), glovesAt: 'hands' }; weldGlovesSettle('hands'); weldGlovesFrame(1 / 60); look(); state.weldSetup.glovesAt = 'cart'; weldGlovesSettle('cart'); weldGlovesFrame(1 / 60); look(); return JSON.stringify(o); })()`));
    assert.deepEqual(r, [[[false, false], [false, false]], [[true, true], [true, true]]]);
  });
  it('nor his palm and wrist, of whichever skin he has on: another skin brings its own to the same hand; what he holds stays (BUG-520)', () => {
    const r = JSON.parse(run(`(() => { const o = [], hand = weldGloveHand('left'), part = own => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); hand.add(m); if (own) keloBuiltParts.add(m); return m; };
      const first = part(true), rod = part(false); let now = first; const look = () => { weldGlovesFrame(1 / 60); o.push([now.visible, rod.visible]); }, wear = at => { state.weldSetup.glovesAt = at; weldGlovesSettle(at); };
      wear('hands'); look(); hand.remove(first); now = part(true); look(); wear('cart'); look(); hand.remove(now, rod); return JSON.stringify(o); })()`));
    assert.deepEqual(r, [[false, true], [false, true], [true, true]]);
  });
});
