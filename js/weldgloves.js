// Kelo-bot-1 — js/weldgloves.js
// Loaded after js/welding.js. His leather welding gloves (assets/models/items/welding-gloves.glb), really put on and
// taken off (BUG-78): he picks a glove up off the welder by its cuff, it hangs slack from his fist, he holds the cuff
// open over the fingers of the other hand and pulls it down over them to past the wrist, every finger in its own
// glove finger; then the second one with the gloved hand. Off: pulled by the fingertips and laid back on the welder.
// The glove he picks up is the glove he wears: one mesh each, bent every frame along its length (a row of frames from
// the fingertips to the cuff) and along each finger. Where a hand is in it, it follows that hand's own bones; where
// nothing is in it, it hangs as leather does. Nothing is worked out while they lie on the welder.
// Lengths in the hand's own units (1.6 to the metre): y from the wrist, + toward the elbow, the fingers at -y; z across
// the hand, + at the thumb; h through it, + on the back. The same numbers as tools/blender/items/models/welding-gloves.py.
const WELD_GLOVE = {
  H: 0.022, apart: 0.121, mouth: 0.2385, tip: -0.163, knuckle: -0.083,
  fingers: [{ z: 0.034, out: 0.24 }, { z: 0, out: 0 }, { z: -0.034, out: -0.24 }], thumb: { y: -0.032, z: 0.046, out: 0.75 },
  half: [[-0.165, 0.046, 0.012], [-0.094, 0.046, 0.012], [-0.083, 0.057, 0.0165], [-0.06, 0.06, 0.0185], [-0.03, 0.062, 0.0185], [0, 0.069, 0.017], [0.03, 0.079, 0.018], [0.08, 0.09, 0.02], [0.14, 0.1, 0.021], [0.24, 0.1155, 0.022]],   // slack: y, half width, half height
  round: [[-0.165, 0.046, 0.026], [-0.094, 0.047, 0.026], [-0.083, 0.05, 0.029], [-0.06, 0.054, 0.031], [-0.03, 0.055, 0.035], [0, 0.056, 0.048], [0.03, 0.064, 0.06], [0.08, 0.069, 0.067], [0.14, 0.074, 0.073], [0.24, 0.083, 0.082]],   // with a hand and forearm in it
  knots: 26, grab: 0.19, pull: -0.125, over: 0.42,          // he takes the cuff here, the fingertips there; how far a glove slides on
  arm: { on: [-0.22, 0, -1.5, -0.5], off: [0.15, 0.05, -1.8, -0.5] }   // the arm that gets the glove: shoulder x, z, elbow x, shoulder y (his +x arm; mirrored)
};
const weldGloves = { left: null, right: null, asked: false, ms: 0 };
const _wglA = new THREE.Vector3(), _wglB = new THREE.Vector3(), _wglC = new THREE.Vector3(), _wglQ = new THREE.Quaternion(), _wglQ2 = new THREE.Quaternion(), _wglM = new THREE.Matrix4(), _wglE = new THREE.Euler();
const wgLerp = (a, b, k) => a + (b - a) * k, wgStep = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
function wgHalf(table, y) {
      let i = 0; while (i < table.length - 2 && table[i + 1][0] < y) i++;
      const a = table[i], b = table[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
      return [wgLerp(a[1], b[1], t), wgLerp(a[2], b[2], t)];
    }
const weldGloveHand = side => side === 'left' ? keloLeftHand : keloRightHand;
const weldGloveSide = side => side === 'left' ? -1 : 1;

// The real model, once: each glove's points and where each of them belongs (which finger, how far along it)
function weldGlovesLoad() {
      if (weldGloves.asked || typeof loadRealModelFile !== 'function' || typeof REAL_MODELS === 'undefined') return;
      const entry = REAL_MODELS.find(e => /welding-gloves/.test(e.file));
      if (!entry) return;
      weldGloves.asked = true;
      loadRealModelFile(entry).then(root => { if (root) { weldGlovesFrom(root); syncWeldRig(); } });
    }
function weldGlovesFrom(root) {
      const meshes = []; root.traverse(o => { if (o.isMesh) meshes.push(o); });
      for (const side of ['left', 'right']) {
        const s = weldGloveSide(side), g = { side, s, group: new THREE.Group(), parts: [], at: 'cart', by: null, grab: 'cuff', lie: 1, sl: 0, d: 0, hold: 0, fit: 0, rest: null, P: [], Q: [], fill: [], tail: null, key: '' };
        for (let i = 0; i < WELD_GLOVE.knots; i++) { g.P.push(new THREE.Vector3()); g.Q.push(new THREE.Quaternion()); g.fill.push(0); }
        g.group.name = 'weldGlove ' + side;
        meshes.forEach(m => { const p = weldGlovePart(m, s); if (p) { g.parts.push(p); g.group.add(p.mesh); } });
        weldRig.group.add(g.group);
        weldGloves[side] = g;
      }
      weldGlovesSettle(weldSetupState().glovesAt);   // (loaded late, he may have them on already)
    }
function weldGlovePart(m, s) {
      const G = m.geometry, P = G.attributes.position, uv = G.attributes.uv, ix = G.index, W = WELD_GLOVE, U = typeof ITEM_LIFE_SCALE === 'number' ? ITEM_LIFE_SCALE : 1.6;
      const at = i => ix ? ix.getX(i) : i, n = ix ? ix.count : P.count, name = m.material.name || '';
      const own = new Map(), src = [], idx = [];
      for (let t = 0; t + 2 < n; t += 3) {
        if (P.getX(at(t)) * s < 0) continue;
        for (let k = 0; k < 3; k++) { const i = at(t + k); let q = own.get(i); if (q === undefined) { q = src.length; src.push(i); own.set(i, q); } idx.push(q); }
      }
      if (!src.length) return null;
      const c = src.length, same = new Uint32Array(c), spots = new Map();
      const L = new Float32Array(c * 3), fin = new Int8Array(c).fill(-1), F = new Float32Array(c * 4), D = W.fingers.map(f => ({ y: W.knuckle, z: f.z, out: f.out, reach: 0.034, from: -0.006, to: 0.014 }));
      D.push({ y: W.thumb.y, z: W.thumb.z, out: W.thumb.out, reach: 0.03, from: 0.0, to: 0.03 });
      src.forEach((i, q) => {
        const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i), id = Math.round(X * 2e4) + ',' + Math.round(Y * 2e4) + ',' + Math.round(Z * 2e4);
        if (!spots.has(id)) spots.set(id, q); same[q] = spots.get(id);
        const h = Y * U - W.H, z = s * X * U - W.apart, y = Z * U;
        L[q * 3] = h; L[q * 3 + 1] = y; L[q * 3 + 2] = z;
        if (!/hide/.test(name)) return;
        // (the thumb first: its root lies beside the palm, clear of the fingers)
        let best = -1, bw = 9, bl = 0, bk = 0;
        for (const k of [3, 0, 1, 2]) {
          const d = D[k], dz = z - d.z, dy = y - d.y, l = dz * Math.sin(d.out) - dy * Math.cos(d.out), w = dz * Math.cos(d.out) + dy * Math.sin(d.out);
          const kw = wgStep((l - d.from) / (d.to - d.from)) * (k === 3 ? wgStep((z - 0.038) / 0.022) : 1);
          if (kw <= 0 || Math.abs(w) > d.reach || (k < 3 && y > W.knuckle + 0.01)) continue;
          if (Math.abs(w) < bw) { bw = Math.abs(w); best = k; bl = l; bk = kw; F[q * 4 + 2] = w; }
          if (k === 3) break;
        }
        if (best >= 0) { fin[q] = best; F[q * 4] = bk; F[q * 4 + 1] = bl; }
      });
      const geo = new THREE.BufferGeometry(), dyn = a => { const b = new THREE.BufferAttribute(a, 3); b.setUsage(THREE.DynamicDrawUsage); return b; };
      geo.setAttribute('position', dyn(new Float32Array(c * 3))); geo.setAttribute('normal', dyn(new Float32Array(c * 3)));
      if (uv) { const a = new Float32Array(c * 2); src.forEach((i, q) => { a[q * 2] = uv.getX(i); a[q * 2 + 1] = uv.getY(i); }); geo.setAttribute('uv', new THREE.BufferAttribute(a, 2)); }
      geo.setIndex(idx); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0.6);
      const color = /hide/.test(name) ? 0x802b1a : /cuff/.test(name) ? 0x2b2421 : 0xd9ad52;
      const mat = /welt/.test(name) || typeof surfaceMaterial !== 'function' ? weldMat(color, 0.8, 0, { side: THREE.DoubleSide }) : surfaceMaterial('leather', color, { side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.realModel = true;
      return { mesh, L, fin, F, same, idx, n: c };
    }

// Where a glove lies on the welder: palm down, its cuff toward him (at: the model's own middle, on the welder's top)
function weldGloveRest(g) {
      if (g.rest) return g.rest;
      const o = weldMark('glovesRest'); o.y -= 0.007;   // (the mark is a hair over the welder's top)
      return { o, yaw: 0 };
    }
// The pair as it was set down from his hands: it stays lying just there
function weldGlovesLaid(obj) {
      if (!obj) return;
      obj.updateWorldMatrix(true, false);
      const e = _wglE.setFromQuaternion(obj.getWorldQuaternion(_wglQ), 'YXZ'), o = obj.getWorldPosition(new THREE.Vector3()), top = weldMark('glovesRest', _wglA).y - 0.007;
      ['left', 'right'].forEach(k => { const g = weldGloves[k]; if (g) { g.rest = { o: o.clone().setY(top), yaw: e.y }; g.key = ''; } });
    }

// --- Where every part of a glove is ----------------------------------------------------------------------------
// Three ways it can be, as frames along it from fingertips to cuff: lying, hanging from a fist, or on (or on its way
// over) a hand; mixed by how far it is from one to the next, so it never jumps.
const _wglK = [], _wglR = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, _wglT = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
const wgKnotY = i => WELD_GLOVE.tip + (WELD_GLOVE.mouth - WELD_GLOVE.tip) * i / (WELD_GLOVE.knots - 1);
function wgLying(g, y, out) {
      const R = weldGloveRest(g), s = g.s, W = WELD_GLOVE;
      // the hand's x is up (its back), y toward him, z across: the turn the model was laid out with
      _wglM.makeBasis(_wglA.set(0, s, 0), _wglB.set(0, 0, 1), _wglC.set(s, 0, 0)); out.q.setFromRotationMatrix(_wglM);
      _wglQ.setFromAxisAngle(_wglA.set(0, 1, 0), R.yaw); out.q.premultiply(_wglQ);
      out.p.set(s * W.apart, W.H, y - (W.mouth + W.tip) / 2).applyQuaternion(_wglQ).add(R.o);
      return out;
    }
// Hanging: from the cuff the fingers point down, from the fingertips the cuff does; its loose end trails his moves
function wgHangAxis(g, palm, dt) {
      const L = 0.3, T = g.tail || (g.tail = palm.clone().add(_wglA.set(0, -L, 0))), k = 1 - Math.exp(-7 * dt);
      T.x += (palm.x - T.x) * k; T.z += (palm.z - T.z) * k; T.y = palm.y - L;
      const a = _wglA.copy(T).sub(palm); a.x = Math.max(-0.2, Math.min(0.2, a.x)); a.z = Math.max(-0.2, Math.min(0.2, a.z));
      return (g.hangDir || (g.hangDir = new THREE.Vector3())).copy(a.normalize());
    }
function wgHanging(g, y, palm, hand, out) {
      const cuff = g.grab === 'cuff', W = WELD_GLOVE, from = cuff ? W.grab : W.pull, dir = g.hangDir;
      // (its back toward his own palm's side)
      const Y = _wglB.copy(dir).multiplyScalar(cuff ? -1 : 1), X = _wglC.set(-(hand.userData.side || 1), 0, 0).applyQuaternion(hand.getWorldQuaternion(_wglQ)).multiplyScalar(g.s);
      X.addScaledVector(Y, -X.dot(Y)); if (X.lengthSq() < 1e-4) X.set(1, 0, 0).addScaledVector(Y, -Y.x); X.normalize();
      const Z = new THREE.Vector3().crossVectors(X, Y); _wglM.makeBasis(X, Y, Z); out.q.setFromRotationMatrix(_wglM);
      const u = y - from; out.p.copy(palm);
      if (cuff ? u <= 0 : u >= 0) { out.p.addScaledVector(Y, u); return out; }
      // what stands above his fist folds over it
      const t = Math.abs(u), a = Math.min(1.9, t / 0.022 * 0.8), sg = cuff ? 1 : -1, r = 0.022 / 0.8, over = X.clone().multiplyScalar(g.s);
      out.p.addScaledVector(Y, sg * (t < 1.9 * r ? r * Math.sin(a) : r * Math.sin(1.9) + (t - 1.9 * r) * Math.cos(1.9))).addScaledVector(over, t < 1.9 * r ? r * (1 - Math.cos(a)) : r * (1 - Math.cos(1.9)) + (t - 1.9 * r) * Math.sin(1.9));
      _wglQ.setFromAxisAngle(Z, -a * g.s * sg); out.q.premultiply(_wglQ);
      return out;
    }
// On his arm at `a` (0 his wrist, + toward the elbow); past his fingertips there is nothing in it and it droops
function wgOnArm(g, a, hand, out, droop) {
      const elbow = hand.parent, tip = -0.151, k = wgStep((a + 0.03) / 0.06);
      hand.getWorldQuaternion(out.q);
      if (k > 0) out.q.slerp(elbow.getWorldQuaternion(_wglQ), k);
      if (a >= 0) { out.p.set(hand.position.x, hand.position.y + a, hand.position.z); elbow.localToWorld(out.p); return out; }
      out.p.set(0, Math.max(a, tip), 0); hand.localToWorld(out.p);
      if (a >= tip) return out;
      const over = tip - a, dir = _wglA.set(0, -1, 0).applyQuaternion(out.q), dn = _wglB.set(0, -1, 0), full = dir.angleTo(dn), ax = _wglC.crossVectors(dir, dn);
      if (ax.lengthSq() < 1e-6 || droop <= 0) { out.p.addScaledVector(dir, over); return out; }
      ax.normalize(); let turned = 0; const N = 8, d = new THREE.Vector3();
      for (let i = 0; i < N; i++) { const e = over * (i + 0.5) / N; turned = full * droop * 0.94 * (1 - Math.exp(-Math.pow(e / 0.12, 2))); out.p.addScaledVector(d.copy(dir).applyAxisAngle(ax, turned), over / N); }
      out.q.premultiply(_wglQ.setFromAxisAngle(ax, turned));
      return out;
    }
// The point of the glove his other hand holds (on the slack cuff its middle; on the open cuff its palm side)
function weldGloveHoldAt(g, d, out = new THREE.Vector3(), droop = 1) {
      const hand = weldGloveHand(g.side), y = g.grab === 'cuff' ? WELD_GLOVE.grab : WELD_GLOVE.pull;
      wgOnArm(g, y - d, hand, _wglR, g.grab === 'cuff' ? droop : 0);
      const r = g.grab === 'cuff' ? wgHalf(WELD_GLOVE.round, y)[1] : 0;
      return out.set(-g.s * r, 0, 0).applyQuaternion(_wglR.q).add(_wglR.p);
    }
function weldGloveLyingAt(g, y, out = new THREE.Vector3()) { return out.copy(wgLying(g, y, _wglR).p); }

// One glove, bent to where it is now
function weldGloveShape(g, dt) {
      const W = WELD_GLOVE, N = W.knots, hand = weldGloveHand(g.side), by = g.by ? weldGloveHand(g.by) : null, palm = by ? weldPalmWorld(new THREE.Vector3(), by) : null;
      const wear = g.at === 'on' ? 1 : g.sl, lie = g.at === 'cart' ? 1 : g.at === 'on' ? 0 : g.lie, cuff = g.grab === 'cuff', from = cuff ? W.grab : W.pull;
      if (palm && lie < 1 && wear < 1) wgHangAxis(g, palm, dt);
      const droop = cuff ? 1 : 0;
      for (let i = 0; i < N; i++) {
        const y = wgKnotY(i), P = g.P[i], Q = g.Q[i]; let has = false;
        if (palm && lie < 1 && wear < 1) { wgHanging(g, y, palm, by, _wglR); P.copy(_wglR.p); Q.copy(_wglR.q); has = true; }
        if (lie > 0 && wear < 1) { wgLying(g, y, _wglR); if (has) { P.lerp(_wglR.p, lie); Q.slerp(_wglR.q, lie); } else { P.copy(_wglR.p); Q.copy(_wglR.q); has = true; } }
        if (wear > 0) { wgOnArm(g, y - g.d, hand, _wglT, droop); if (has) { P.lerp(_wglT.p, wear); Q.slerp(_wglT.q, wear); } else { P.copy(_wglT.p); Q.copy(_wglT.q); } }
        // how full: round where his arm is in it, half open where it hangs, flat where it lies
        const inIt = wgStep((y - g.d + 0.165) / 0.04), open = cuff ? wgStep((y - 0.12) / 0.09) : 0;
        g.fill[i] = wgLerp(wgLerp(0.3 + 0.12 * Math.sin(y * 31 + g.s), 0, lie), Math.max(inIt, open, 0.3), wear);
      }
      // drawn into his fist: the leather he holds follows his palm exactly, what is on the other hand stays there
      if (palm && g.hold > 0) {
        const f = (from - W.tip) / (W.mouth - W.tip) * (N - 1), i0 = Math.min(N - 2, Math.floor(f)), A = _wglA.copy(g.P[i0]).lerp(g.P[i0 + 1], f - i0);
        if (cuff) A.add(_wglB.set(-g.s * wgHalf(W.round, from)[1] * wear, 0, 0).applyQuaternion(g.Q[i0]));
        const E = palm.clone().sub(A).multiplyScalar(g.hold);
        for (let i = 0; i < N; i++) {
          const y = wgKnotY(i), near = Math.exp(-Math.pow((y - from) / 0.05, 2)), ramp = cuff ? wgStep((y - 0.02) / (from - 0.02)) : wgStep((-0.02 - y) / (-0.02 - from));
          g.P[i].addScaledVector(E, wgLerp(wgLerp(1, near, lie), ramp, wear));
        }
        g.err = E.length();
      }
      weldGloveBend(g, hand, wear, lie);
    }
const _wglF = [0, 1, 2, 3].map(() => ({ b: new THREE.Vector3(), q1: new THREE.Quaternion(), q2: new THREE.Quaternion(), j: 0, bend: 0 }));
function wgFrameAt(g, y, p, q) {
      const N = WELD_GLOVE.knots, f = Math.max(0, Math.min(N - 1.0001, (y - WELD_GLOVE.tip) / (WELD_GLOVE.mouth - WELD_GLOVE.tip) * (N - 1))), i = f | 0;
      p.copy(g.P[i]).lerp(g.P[i + 1], f - i); if (q) q.copy(g.Q[i]).slerp(g.Q[i + 1], f - i);
    }
function weldGloveBend(g, hand, wear, lie) {
      const W = WELD_GLOVE, u = hand.userData, s = g.s, N = W.knots, inF = wear * wgStep(1 - g.d / 0.075), slack = (1 - lie) * (1 - inF);
      // the fingers: his own where they are in, slightly curled and loose where they are empty
      for (let k = 0; k < 4; k++) {
        const f = _wglF[k], t = k === 3, d = t ? W.thumb : W.fingers[k], his = t ? { a: u.thumb, b: u.thumbTip } : { a: u.fingers[k].base, b: u.fingers[k].tip };
        const y0 = t ? W.thumb.y : W.knuckle; wgFrameAt(g, y0, f.b, _wglQ);
        const x = t ? -s * 0.012 * inF : -s * 0.003 * inF, z = wgLerp(d.z, his.a.position.z, inF);
        f.b.add(_wglA.set(x, t ? (his.a.position.y - y0) * inF : 0, z).applyQuaternion(_wglQ));
        const curl = slack * (0.22 + 0.13 * Math.sin(k * 2.1 + s));
        f.q1.setFromEuler(_wglE.set(-d.out * (1 - 0.45 * slack), 0, -s * curl)); f.q2.setFromEuler(_wglE.set(0, 0, -s * curl * 1.4));
        f.q1.slerp(his.a.quaternion, inF); f.q2.slerp(his.b.quaternion, inF);
        f.bend = 2 * Math.acos(Math.min(1, Math.abs(f.q2.w))); f.bend1 = 2 * Math.acos(Math.min(1, Math.abs(f.q1.w)));
        f.q1.premultiply(_wglQ); f.q2.premultiply(f.q1); f.j = t ? 0.03 : 0.036; f.fill = inF;
      }
      // how thick at each knot
      const wide = [], high = [], fore = Math.max(0, weldGloveFore() + 0.012), cuffG = g.grab === 'cuff', from = cuffG ? W.grab : W.pull;
      for (let i = 0; i < N; i++) {
        const y = wgKnotY(i), a = wgHalf(W.half, y), b = wgHalf(W.round, y), k = g.fill[i], more = y > 0 ? Math.max(1, wgLerp(1, fore / b[1], wear * wgStep(y / 0.05) * wgStep(1 - g.d / 0.2))) : 1;
        const fist = g.by && g.hold > 0 ? g.hold * (cuffG ? 1 - wear : 1) * Math.exp(-Math.pow((y - from) / 0.032, 2)) : 0;   // (gathered in his fist)
        wide.push(wgLerp(1, b[0] / a[0] * more, k) * (1 - 0.62 * fist)); high.push(wgLerp(1, b[1] / a[1] * more, k) * (1 + 0.25 * fist));
      }
      const S = 1 / (W.mouth - W.tip) * (N - 1), p = _wglA, q = _wglQ, v = _wglB, centre = _wglC.copy(g.P[N >> 1]);
      g.group.position.copy(centre); g.group.updateMatrixWorld(true);
      const cx = centre.x, cy = centre.y, cz = centre.z, wrist = 2 * Math.acos(Math.min(1, Math.abs(hand.quaternion.w))) * wear;
      for (const part of g.parts) {
        const pos = part.mesh.geometry.attributes.position.array, L = part.L, F = part.F;
        for (let i = 0; i < part.n; i++) {
          const h = L[i * 3], y = L[i * 3 + 1], z = L[i * 3 + 2], k = part.fin[i], kw = k >= 0 ? F[i * 4] : 0;
          let x0 = 0, y1 = 0, z0 = 0;
          if (kw < 1) {
            const f = Math.max(0, Math.min(N - 1.0001, (y - W.tip) * S)), a = f | 0, t = f - a;
            // folds round the wrist and up the loose cuff, deeper as the wrist bends
            const fold = 1 + (y > -0.02 ? (0.035 * slack + 0.03 * wear + 0.1 * wrist * Math.exp(-Math.pow((y - 0.01) / 0.03, 2))) * Math.sin(y * 150 + 2.4 * Math.sin(z * 24 + s) + (h > 0 ? 0 : 2)) : 0);
            p.copy(g.P[a]).lerp(g.P[a + 1], t); q.copy(g.Q[a]).slerp(g.Q[a + 1], t);
            v.set(s * h * wgLerp(high[a], high[a + 1], t) * fold, 0, z * wgLerp(wide[a], wide[a + 1], t) * fold).applyQuaternion(q).add(p);
            x0 = v.x; y1 = v.y; z0 = v.z;
          }
          if (kw > 0) {
            const f = _wglF[k], l = F[i * 4 + 1], w = F[i * 4 + 2], jk = wgStep((l - f.j + 0.011) / 0.022), pd = h < 0 ? 1 : 0;
            // leather folds into the bend of each joint on the palm side and pulls tight over the back of it
            const e1 = Math.exp(-Math.pow((l - f.j) / 0.009, 2)) * f.bend, e0 = Math.exp(-Math.pow((l - 0.004) / 0.011, 2)) * f.bend1, cr = pd * (0.16 * (e1 + e0) - 0.07 * (Math.exp(-Math.pow((Math.abs(l - f.j) - 0.013) / 0.006, 2)) * f.bend)) + (1 - pd) * -0.04 * (e1 + e0);
            const fw = wgLerp(1, k === 3 ? 0.9 : 0.93, f.fill), fh = wgLerp(1 + 0.12 * slack, k === 3 ? 1.28 : 1.3, f.fill);
            q.copy(f.q1).slerp(f.q2, jk);
            p.copy(f.b).add(v.set(0, -Math.min(l, f.j), 0).applyQuaternion(f.q1)); if (l > f.j) p.add(v.set(0, f.j - l, 0).applyQuaternion(f.q2));
            v.set(s * h * fh * (1 - cr), 0, w * fw * (1 + 0.4 * Math.max(0, cr))).applyQuaternion(q).add(p);
            x0 = wgLerp(x0, v.x, kw); y1 = wgLerp(y1, v.y, kw); z0 = wgLerp(z0, v.z, kw);
          }
          pos[i * 3] = x0 - cx; pos[i * 3 + 1] = y1 - cy; pos[i * 3 + 2] = z0 - cz;
        }
        weldGloveNormals(part);
      }
    }
// Smooth shading over the whole skin (points split for the leather's grain count as one)
function weldGloveNormals(part) {
      const G = part.mesh.geometry, P = G.attributes.position.array, M = G.attributes.normal.array, I = part.idx, S = part.same; M.fill(0);
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (let k = 0; k < 3; k++) { const j = S[I[t + k]] * 3; M[j] += nx; M[j + 1] += ny; M[j + 2] += nz; }
      }
      for (let i = 0; i < part.n; i++) { const j = S[i] * 3; if (S[i] !== i) continue; const l = Math.hypot(M[j], M[j + 1], M[j + 2]) || 1; M[j] /= l; M[j + 1] /= l; M[j + 2] /= l; }
      for (let i = 0; i < part.n; i++) { const j = S[i] * 3; if (S[i] !== i) { M[i * 3] = M[j]; M[i * 3 + 1] = M[j + 1]; M[i * 3 + 2] = M[j + 2]; } }
      G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true;
    }
// How thick his forearm is just above the wrist (every skin has its own): the cuff goes over it
function weldGloveFore() {
      const S = typeof keloSkinShape === 'function' && typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinShape(keloSkinBuilt.skin) : null, f = S && S.arm && S.arm.fore;
      return f ? Math.max(f[1] + 0.011, f[0]) : 0.064;
    }

// Every frame, after his pose is final (js/welding.js updateWeldingRigAfterPose)
function weldGlovesFrame(dt) {
      const t0 = performance.now(); let did = false;
      for (const side of ['left', 'right']) {
        const g = weldGloves[side]; if (!g) continue;
        const shown = state.weldSetup && (state.weldSetup.glovesAt === 'cart' || state.weldSetup.glovesAt === 'hands');
        g.group.visible = Boolean(shown);
        if (!shown) continue;
        const hand = weldGloveHand(side); if (!hand) continue;
        if (g.at === 'on' || g.sl > 0) { // (in the glove his fingers stand a little apart, and go in straight)
          const k = g.at === 'on' ? 1 : wgStep(1 - g.d / 0.06), u = hand.userData;
          u.fingers.forEach((f, i) => { f.base.rotation.x = wgLerp(f.base.rotation.x, -(1 - i) * 0.17, k); });
        }
        if (g.at === 'cart') { const R = weldGloveRest(g), key = 'cart' + R.o.toArray().map(v => v.toFixed(4)) + R.yaw.toFixed(4); if (key === g.key) continue; g.key = key; }
        else {
          // (bent again only when something in it moved)
          hand.updateWorldMatrix(true, true); const e = hand.matrixWorld.elements, u = hand.userData; let key = g.at + g.by + [g.lie, g.sl, g.d, g.hold].map(v => v.toFixed(4));
          for (const i of [0, 1, 2, 4, 5, 6, 12, 13, 14]) key += (e[i] * 5000 | 0) + ',';
          key += (u.fingers[1].base.rotation.z * 500 | 0) + ',' + (hand.parent.rotation.x * 500 | 0);
          if (g.by) { const b = weldGloveHand(g.by); b.updateWorldMatrix(true, false); for (const i of [0, 5, 10, 12, 13, 14]) key += ',' + (b.matrixWorld.elements[i] * 5000 | 0); if (g.sl < 1) key += performance.now(); }
          if (key === g.key) continue; g.key = key;
        }
        weldGloveShape(g, dt); did = true;
      }
      if (did) weldGloves.ms = performance.now() - t0;
    }

// --- Putting them on and taking them off -------------------------------------------------------------------------
// His pose while he does (js/welding.js poseKeloForWelding, pose.kind 'glove'): the hand that gets the glove held out
// in front of his chest, the other one going where the glove is held
function weldGlovePose(pose, dt, gy) {
      const o = pose.worn, h = pose.hold, s = weldGloveSide(o), T = WELD_GLOVE.arm[pose.arm];
      keloBody.rotation.x = weldRig.lean += (0.06 - weldRig.lean) * Math.min(1, 3 * dt);
      weldCarryArm(o, dt, [T[0], T[1] * s, T[2], T[3] * s]);
      weldGloveHand(o).userData.grip = pose.gripWorn; weldGloveHand(h).userData.grip = pose.gripHold;
      let at = null; try { at = pose.target(new THREE.Vector3()); } catch (e) { return; }
      pose.err = weldMoveHand(h, at, h === 'left' ? weldLeftPalm : weldRightPalm); pose.there = weldHandArrived(h, at);
      pose.gap = weldRig.hand[h] ? weldRig.hand[h].distanceTo(at) : 0;
      const look = weldPalmWorld(_wglA, weldGloveHand(o)), dx = look.x - state.botPos.x, dz = look.z - state.botPos.z, yaw = Math.atan2(dx, dz) - keloGroup.rotation.y;
      keloHead.rotation.set(0.42, Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(yaw), Math.cos(yaw)))) * 0.6, 0);
    }
// k from 0 to 1 over ms, once a frame
async function weldGloveTween(ms, fn) {
      const t0 = performance.now();
      for (;;) { const k = Math.min(1, (performance.now() - t0) / ms); fn(k); if (k >= 1) return; await keloNextFrame(); }
    }
async function weldGloveWait(pose, ms) { const t0 = Date.now(); while (!pose.there && Date.now() - t0 < ms) await keloNextFrame(); }

async function weldGloveOn(side) {
      const g = weldGloves[side], h = side === 'left' ? 'right' : 'left';
      if (!g || g.at === 'on') return;
      Object.assign(g, { grab: 'cuff', by: null, sl: 0, lie: 1, d: WELD_GLOVE.over, hold: 0 });
      // by the cuff, off the welder
      const pick = await weldReach(v => weldGloveLyingAt(g, WELD_GLOVE.grab, v), 450, { side: h, grip: 0.12, keep: true });
      g.at = 'held'; g.by = h; g.tail = null;
      await weldGloveTween(220, k => { pick.grip = 0.12 + 0.75 * k; g.hold = wgStep(k); });
      // up in front of him, hanging from his fist, and its cuff brought to his fingertips
      const pose = weldRig.pose = { kind: 'glove', worn: side, hold: h, arm: 'on', target: v => weldGloveHoldAt(g, g.d, v), gripWorn: 0.05, gripHold: 0.87, there: false };
      const lifted = weldGloveTween(450, k => { g.lie = 1 - wgStep(k); });
      const t0 = Date.now(); let far = 0;
      while (!pose.there && Date.now() - t0 < 5000) { if (g.lie < 0.02) g.sl = Math.max(g.sl, wgStep(1 - (pose.gap || 9) / 0.3)); far = pose.gap; await keloNextFrame(); }
      await lifted; { const s0 = g.sl; if (s0 < 1) await weldGloveTween(250, k => { g.sl = wgLerp(s0, 1, k); }); }
      // over his fingers and down past the wrist: quick over the hand, slower as each finger finds its place
      await weldGloveTween(1500, k => { const q = k < 0.6 ? 0.8 * wgStep(k / 0.6 * 0.75) / wgStep(0.75) : 0.8 + 0.2 * wgStep((k - 0.6) / 0.4); g.d = WELD_GLOVE.over * (1 - q); });
      await weldGloveWait(pose, 1500);
      // a tug at the cuff, and his fingers worked in
      await weldGloveTween(420, k => { g.d = 0.014 * Math.sin(k * Math.PI); pose.gripWorn = 0.05 + 0.6 * k; });
      g.at = 'on'; g.d = 0;
      await weldGloveTween(260, k => { g.hold = 1 - wgStep(k); pose.gripHold = 0.87 - 0.6 * k; pose.gripWorn = 0.65 + 0.3 * k; });
      g.by = null; g.sl = 0;
      await weldGloveTween(240, k => { pose.gripWorn = 0.95 - 0.65 * k; });
      if (weldRig.pose === pose) weldRig.pose = null;
      await weldWait(220);
    }
async function weldGloveOff(side) {
      const g = weldGloves[side], h = side === 'left' ? 'right' : 'left';
      if (!g || g.at !== 'on') return;
      Object.assign(g, { grab: 'tips', by: null, sl: 1, lie: 0, d: 0, hold: 0 });
      const pose = weldRig.pose = { kind: 'glove', worn: side, hold: h, arm: 'off', target: v => weldGloveHoldAt(g, g.d, v), gripWorn: 0.05, gripHold: 0.15, there: false };
      await weldWait(200); await weldGloveWait(pose, 4000);
      // by the fingertips, and off over his hand
      g.by = h; await weldGloveTween(200, k => { g.hold = wgStep(k); pose.gripHold = 0.15 + 0.72 * k; });
      g.at = 'held'; g.tail = null;
      await weldGloveTween(1300, k => { g.d = WELD_GLOVE.over * wgStep(k); });
      await weldGloveWait(pose, 1500);
      await weldGloveTween(350, k => { g.sl = 1 - wgStep(k); });
      // laid back on the welder: the cuff comes down first, then he lets the fingers go
      weldRig.pose = null;
      const lay = weldReach(v => weldGloveLyingAt(g, WELD_GLOVE.pull, v).add(_wglB.set(0, 0.012, 0)), 500, { side: h, grip: 0.87, keep: true });
      const down = weldRig.pose, t0 = Date.now();
      while (down && !down.there && Date.now() - t0 < 5000) { const at = weldRig.hand[h]; if (at) g.lie = Math.max(g.lie, wgStep(1 - at.distanceTo(weldGloveLyingAt(g, WELD_GLOVE.pull)) / 0.38)); await keloNextFrame(); }
      await lay; { const l0 = g.lie; if (l0 < 1) await weldGloveTween(200, k => { g.lie = wgLerp(l0, 1, k); }); }
      await weldGloveTween(240, k => { g.hold = 1 - wgStep(k); if (down) down.grip = 0.87 - 0.7 * k; });
      g.at = 'cart'; g.by = null; g.key = '';
      if (weldRig.pose === down) weldRig.pose = null;
      await weldWait(150);
    }
// Both, one after the other: the second with the hand that already has its glove
async function weldGlovesOn() {
      weldGloves.busy = true;
      try { await weldGloveOn('left'); await weldGloveOn('right'); } finally { weldGloves.busy = false; }
    }
async function weldGlovesOff() {
      weldGloves.busy = true;
      try { await weldGloveOff('right'); await weldGloveOff('left'); } finally { weldGloves.busy = false; }
    }
// Each glove where the saved setup says it is (a job cut short, a reload): both lie on the welder, or both are on him
function weldGlovesSettle(where) {
      ['left', 'right'].forEach(k => { const g = weldGloves[k]; if (g) Object.assign(g, { at: where === 'hands' ? 'on' : 'cart', by: null, sl: 0, lie: where === 'hands' ? 0 : 1, d: 0, hold: 0, key: '' }); });
    }
