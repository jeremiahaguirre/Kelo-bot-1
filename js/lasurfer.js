// Kelo-bot-1 — js/lasurfer.js
// Kelo on the waves of js/lasurf.js (Jeremiah, 2026-12-24: "yes, let him surf by himself"; nobody steers him).
//
// On the water he and the board are placed here, whole, every frame, at the end of finishKeloPose (js/animations.js): first
// the water's own clock is set on to this frame (laSurfStep; js/lasurf.js draws the waves by the same moment), then the board
// is laid on that water, then he is put on the board. Nothing is eased after a target that has moved on meanwhile.
// Places are s (along the coast, north +) and d (out to sea), units, as in js/lasurf.js. q is d with the crests' bend out.
//
// What he does is a script (laSurfSession) of steps: laSurferDo(step) runs step(dt) once a frame until it gives true.
// A pose is his joints (the names of KELO_JOINTS), where his root is in the board's own space (x to its left, y over the deck, z to the
// nose; yaw, pitch, roll) and which of his feet and hands are held to a point of the board (js/kelo-ik.js keloIkSolve).

const LA_SURFER = {
  sIn: 134, dIn: 5,            // where he lies down on it, north of the waves
  out: [[128, 24], [104, 78]], // out through the water that does not break, to the line-up
  sWait: 12,                   // where he sits and waits: just north of the peak
  sEnd: 80,                    // a ride is over here at the latest
  paddle: 3.5, sprint: 4.3,    // u/s (2.2 and 2.7 m/s)
  runup: 13,                   // so far further out than where the wave takes him he begins to paddle for it
  float: 0.07, plane: 0.1, swim: -0.5,     // the deck over the water, lying and riding
  leash: 4.3, home: 175000,    // (ms one more wave, the way in and the board back to the shop take: with less left of his time he takes no other)
  learns: 0.2,                 // less good than this (laSurferSkill) he rides the white water near the sand
  feet: [0.45, -0.62]          // front and back, along the board
};
const laSurfer = { on: false, t: 0, last: 0, step: null, done: null, fail: null, board: null, swim: false, flip: 0, s: 0, d: 0, yaw: 0, v: 0, lean: 0, y: null, pitch: 0, roll: 0, off: null, w: 0, letGo: false,
  tilt: 0, fell: 0, was: null, ease: null, same: false, sit: 0, pose: null, from: null, keys: null, keyT: 0, cyc: 0, stroke: 0, mode: '', ride: null, top: 0.05, view: null, Q: null, P: null };

// --- Poses --------------------------------------------------------------------------------------------------------
const LA_SURF_POSES = (() => {
  const lie = { y: 0.175, z: -1.45, pitch: Math.PI / 2, bodyX: -0.16, headX: -0.75, lLegX: -0.13, rLegX: -0.13, lKneeX: 0.12, rKneeX: 0.12, lFootX: 1.2, rFootX: 1.2 };   // (his belly and shins on the deck)
  const side = { yaw: -1.3, headY: 0.95, headX: 0.05, lGrip: 0.15, rGrip: 0.15, feet: 1 };
  return {
    lie: { ...lie, lArmX: -2.2, rArmX: -2.2, lArmZ: -0.35, rArmZ: 0.35, lElbowX: -0.9, rElbowX: -0.9 },
    // his hands flat on the deck beside his chest, then his chest pushed up off it
    push: { ...lie, y: 0.235, bodyX: -0.5, headX: -0.45, hands: 1, handZ: 0.42, handX: 0.3 },
    // his feet drawn up under him, his hands still down
    tuck: { y: -0.72, z: -0.3, yaw: -0.75, pitch: 0.35, bodyX: 0.75, headX: -0.6, headY: 0.4, hands: 0.85, handZ: 0.62, handX: 0.26, feet: 1 },
    low: { ...side, y: -0.62, z: -0.1, bodyX: 0.45, headX: -0.15, lArmX: -0.4, lArmZ: -0.95, rArmX: -0.55, rArmZ: 0.95, lElbowX: -0.45, rElbowX: -0.35 },
    stand: { ...side, y: -0.3, z: -0.08, bodyX: 0.24, lArmX: -0.25, lArmZ: -0.9, rArmX: -0.4, rArmZ: 1.05, lElbowX: -0.45, rElbowX: -0.3 },
    // sitting astride it, his legs in the water, his palms on the deck before him
    sit: { y: -0.9, z: -0.75, bodyX: 0.36, headX: -0.3, hands: 1, handX: 0.2, handZ: -0.16, lLegX: -1.3, rLegX: -1.3, lLegZ: -1.12, rLegZ: 1.12, lKneeX: 1.25, rKneeX: 1.25, lFootX: 0.35, rFootX: 0.35, lArmX: -0.62, rArmX: -0.62, lArmZ: -0.12, rArmZ: 0.12, lElbowX: -0.5, rElbowX: -0.5, lGrip: 0.2, rGrip: 0.2 },
    // in the water beside it, one hand on it
    tread: { x: 1.0, y: -2.2, z: 0.1, yaw: -1.3, lLegX: -0.5, rLegX: 0.1, lKneeX: 0.7, rKneeX: 0.5, lFootX: 0.5, rFootX: 0.5, lArmX: -1.1, rArmX: -1.1, lArmZ: -0.6, rArmZ: 0.6, lElbowX: -0.7, rElbowX: -0.7, headX: -0.1 },
    haul: { x: 1.3, y: -0.72, z: -0.6, yaw: -0.8, pitch: 0.75, bodyX: 0.5, headX: -0.6, lLegX: 0.1, rLegX: 0.2, lKneeX: 0.3, rKneeX: 0.5, hands: 1, handZ: 0.35, handX: 0.25 },
    // knocked over: arms and legs out
    fall: { lArmX: -2.3, rArmX: -1.7, lArmZ: -1.0, rArmZ: 1.2, lElbowX: -0.4, rElbowX: -0.5, lLegX: -0.7, rLegX: 0.3, lKneeX: 0.8, rKneeX: 0.5, bodyX: 0.3, headX: 0.2 },
    // on his feet beside it in the shallows
    beside: { x: -1.0, y: -0.6, z: -0.35, yaw: 0, lArmZ: -0.1, rArmZ: 0.1, lElbowX: -0.2, rElbowX: -0.2, floor: 1 }
  };
})();
const LA_SURF_CH = (() => { const c = []; ['lArm', 'rArm', 'lLeg', 'rLeg', 'head', 'body', 'lElbow', 'rElbow', 'lHand', 'rHand', 'lKnee', 'rKnee', 'lFoot', 'rFoot'].forEach(j => c.push(j + 'X', j + 'Y', j + 'Z')); return c.concat(['lGrip', 'rGrip', 'x', 'y', 'z', 'yaw', 'pitch', 'roll', 'feet', 'hands', 'handX', 'handZ']); })();
const LA_SURF_UP = [[0.3, 'push'], [1.25, 'tuck'], [0.5, 'low']], LA_SURF_DOWN = [[0.45, 'low'], [0.6, 'tuck'], [0.95, 'push'], [0.5, 'lie']];   // (up on his feet, and down on it again: seconds and pose)
const laSurfPoseOf = p => { const o = {}; for (const c of LA_SURF_CH) o[c] = p[c] !== undefined ? p[c] : c === 'handX' ? 0.3 : c === 'handZ' ? 0.4 : 0; return o; };
const laSurfMix = (a, b, k, out) => { for (const c of LA_SURF_CH) out[c] = a[c] + (b[c] - a[c]) * k; return out; };
// From the pose he is in through these: [seconds, pose name or pose], one after the other
// (the same on the board's other side)
const laSurfMirror = p => { const o = { ...p }; for (const c of ['x', 'yaw', 'roll']) if (o[c]) o[c] = -o[c]; for (const c in p) { const m = /^([lr])([A-Z].*)$/.exec(c); if (m) o[(m[1] === 'l' ? 'r' : 'l') + m[2]] = /[YZ]$/.test(c) ? -p[c] : p[c]; } for (const c of ['headY', 'headZ', 'bodyY', 'bodyZ']) if (o[c]) o[c] = -o[c]; return o; };
function laSurferKeys(...keys) { const S = laSurfer; S.from = { ...S.pose }; S.keys = keys.map(([t, p]) => [t, laSurfPoseOf(typeof p === 'string' ? LA_SURF_POSES[p] : p)]); S.keyT = 0; return S.keys[S.keys.length - 1][1]; }   // (gives the last of them as he will take it: what is changed in that one on the way counts)
const laSurferKeysDone = () => !laSurfer.keys;
function laSurferKeyStep(dt) {
      const S = laSurfer;
      if (!S.keys) return;
      S.keyT += dt;
      while (S.keys && S.keyT >= S.keys[0][0]) { S.keyT -= S.keys[0][0]; S.from = S.keys.shift()[1]; if (!S.keys.length) S.keys = null; }
      if (S.keys) laSurfMix(S.from, S.keys[0][1], laSurfSmooth(0, 1, S.keyT / S.keys[0][0]), S.pose); else Object.assign(S.pose, S.from);
    }

// --- The board on the water -----------------------------------------------------------------------------------------
const _lsrA = {}, _lsrB = {}, _lsrC = {}, _lsrQb = new THREE.Quaternion(), _lsrV = new THREE.Vector3(), _lsrW = new THREE.Vector3(), _lsrN = new THREE.Vector3(), _lsrQ = new THREE.Quaternion(), _lsrQ2 = new THREE.Quaternion(), _lsrQ3 = new THREE.Quaternion(), _lsrE = new THREE.Euler(0, 0, 0, 'YXZ'), _lsrM = new THREE.Matrix4(), _lsrPole = new THREE.Vector3();
const laSurferH = (s, d) => laSurfNow.k > 0 ? laSurfWater(s, laSurfQ(s, d), _lsrA).h : 0;
const laSurferYaw = (ds, dd) => { const P = laSurfPlace(); return Math.atan2(ds * P.tx + dd * P.nx, ds * P.tz + dd * P.nz); };
// Where his feet are when he stands in the shallows: on the sand under the water
const laSurferBedY = () => laGroundLocal(keloGroup.position.x - LA_ORIGIN.x, keloGroup.position.z - LA_ORIGIN.z);
const laSurferWrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// Along the coast and out to sea, per unit of way in the direction yaw
function laSurferDir(yaw, out) { const P = laSurfPlace(), x = Math.sin(yaw), z = Math.cos(yaw); out.s = x * P.tx + z * P.tz; out.d = x * P.nx + z * P.nz; return out; }
function laSurferBoard(dt, first) {
      const S = laSurfer, up = S.mode === 'ride', D = laSurferDir(S.yaw, _lsrB), h = (z, x) => { const s = S.s + D.s * z - D.d * x, d = S.d + D.d * z + D.s * x; return laSurferH(s, d) + 0.6 * laSurfMarkAt(s, laSurfQ(s, d), _lsrC, true).h; };   // (x: to its left; rings rock it too)
      const tail = h(-1.5, 0), mid = h(0, 0), nose = h(1.7, 0), l = h(0, 0.36), r = h(0, -0.36);
      // riding it runs on its back half, the nose clear of the water; lying it swims on all of it
      let pitch = up ? Math.atan2(mid - tail, 1.5) + 0.05 : Math.atan2(nose - tail, 3.2), y = up ? (tail + mid * 2) / 3 + pitch * 0.45 : (tail + mid * 2 + nose) / 4;
      if (up) pitch = Math.max(pitch, Math.atan2(nose + 0.08 - y, 1.7));
      const roll = Math.max(-0.75, Math.min(0.75, Math.atan2(l - r, 0.72) * (up ? 0.4 : 0.8) + S.lean));
      const k = first ? 1 : 1 - Math.exp(-(up ? 14 : 9) * dt);
      S.pitch += (Math.max(-0.8, Math.min(0.8, pitch)) - S.pitch) * k; S.roll += (roll - S.roll) * k;
      // (it lies in the groove it makes; with him gone off it, it is thrown under and shoots up again)
      const f = S.fell ? S.t - S.fell : 9, hop = f < 4 ? Math.exp(-1.6 * f) * Math.sin(5.2 * f) : 0;
      y += LA_SEA_Y + (up ? LA_SURFER.plane : S.swim ? LA_SURFER.swim : LA_SURFER.float) - 0.35 * laSurfMark.dent - 0.45 * hop;
      S.y = y;
      const p = laSurfXZ(S.s, S.d, _lsrA);
      S.P.set(p.x + LA_ORIGIN.x, y, p.z + LA_ORIGIN.z);
      S.Q.setFromEuler(_lsrE.set(-S.pitch - 0.7 * hop, S.yaw, S.roll + 0.5 * hop, 'YXZ'));
      const g = S.board;
      if (!g) return;
      g.quaternion.copy(S.Q).multiply(_lsrQ.setFromAxisAngle(_lsrV.set(0, 1, 0), Math.PI / 2 + S.flip));
      g.position.copy(_lsrV.set(0, -S.top, 0).applyQuaternion(S.Q)).add(S.P);
      g.userData.go();
    }

// Half a turn if it lies on the water with its tail out to sea (its fins tell)
function laSurferFlip(g) {
      const box = new THREE.Box3(), c = new THREE.Vector3(); let at = null;
      g.userData.board.traverse(o => { if (o.isMesh && o.material && o.material.name === 'fin') at = box.setFromObject(o, true).getCenter(c).x; });
      return at !== null && at < g.position.x ? Math.PI : 0;
    }
function laSurferOwns(o) { const b = laSurfer.board && laSurfer.board.userData.board; for (let p = o; b && p; p = p.parent) if (p === b) return true; return false; }

// --- He on the board ------------------------------------------------------------------------------------------------
// What a pose asks for may change from one frame to the next (another pose, a hand that comes down on the board); he does not: such a
// jump is kept as a lead over it that runs out within half a second
const LA_SURF_FAST = c => c === 'x' || c === 'y' || c === 'z' ? 3 : 5;   // (more than this a second, u or rad, is a jump)
function laSurferEase(dt) {
      const S = laSurfer, p = S.pose, was = S.was, o = S.ease, out = S.eased;
      if (S.same) { S.same = false; for (const c of ['x', 'y', 'z', 'yaw', 'pitch', 'roll']) { was[c] = p[c]; o[c] = o[c + 'V'] = 0; } }   // (the same place, told from elsewhere)
      const w = 7.5, e = Math.exp(-w * dt);
      for (const c of LA_SURF_CH) {
        const d = p[c] - was[c], most = LA_SURF_FAST(c) * Math.max(dt, 1 / 120);
        if (Math.abs(d) > most) o[c] -= d - Math.sign(d) * most;
        was[c] = p[c];
        const k = (o[c + 'V'] + w * o[c]) * dt; o[c + 'V'] = (o[c + 'V'] - w * k) * e; o[c] = (o[c] + k) * e;
        out[c] = p[c] + o[c];
      }
      return out;
    }
function laSurferEaseFrom() { const S = laSurfer; S.was = { ...S.pose }; S.eased = { ...S.pose }; S.ease = {}; for (const c of LA_SURF_CH) S.ease[c] = S.ease[c + 'V'] = 0; S.same = false; }
// The board is solid to him: how it is along its length, in its own space (y 0 its deck in the middle, z to the nose), and how the way out of it goes
// for something r thick at p: up off the deck, or out over the rail (side: rather that way, for what hangs beside it)
function laSurferShape() {
      const b = laSurfer.board && laSurfer.board.userData.board, L = b && typeof keloLongShape === 'function' ? keloLongShape(b) : null; if (!L) return null;
      const sc = b.scale.x, len = L.len * sc, n = 24, w = [], y = [], mid = L.bowAt(L.len / 2);
      for (let i = 0; i <= n; i++) { const d = L.len * Math.min(0.985, Math.max(0.015, i / n)); w.push(L.wideAt(d) * sc / 2); y.push((L.bowAt(d) - mid) * sc); }
      return { len, n, w, y, thick: L.thick * sc };
    }
const _lsrOut = new THREE.Vector3();
function laSurferOut(p, r, side, deep) {
      const B = laSurfer.shape, f = (p.z / B.len + 0.5) * B.n; if (f < 0 || f >= B.n) return null;
      const i = Math.floor(f), k = f - i, w = B.w[i] + (B.w[i + 1] - B.w[i]) * k + r, top = B.y[i] + (B.y[i + 1] - B.y[i]) * k + r, x = Math.abs(p.x);
      if (x >= w || p.y >= top || p.y <= top - (deep || B.thick + 2 * r)) return null;   // (deep: he is over it, what is under its belly has gone through it)
      const up = top - p.y, out = w - x;
      return side === 2 || side === true && out < Math.max(up * 1.5, 0.16) ? _lsrOut.set(Math.sign(p.x) * out, 0, 0) : _lsrOut.set(0, up, 0);
    }
// How far each part of him reaches in the skin he wears: its outermost points, in the part's own space (the snout of a dragon, a crown, claws). Once a skin
const laSurfHulls = { skin: null, n: 0 };
function laSurferHull() {
      const H = laSurfHulls, skin = keloSkinBuilt && keloSkinBuilt.skin, parts = { body: keloBody, head: keloHead, lArm: keloLeftArm, rArm: keloRightArm, lElbow: keloLeftElbow, rElbow: keloRightElbow, lHand: keloLeftHand, rHand: keloRightHand, lLeg: keloLeftLeg, rLeg: keloRightLeg, lKnee: keloLeftKnee, rKnee: keloRightKnee, lFoot: keloLeftFoot, rFoot: keloRightFoot };
      const joints = new Set(Object.values(parts)), ways = []; let n = 0; for (const j of joints) n += j.children.length;
      if (H.skin === skin && H.n === n) return H;
      H.skin = skin; H.n = n;
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) ways.push(new THREE.Vector3(x, y, z).normalize());
      for (let i = 0; i < 70; i++) { const y = 1 - 2 * (i + 0.5) / 70, r = Math.sqrt(1 - y * y), a = i * 2.39996; ways.push(new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a))); }
      const v = new THREE.Vector3(), m = new THREE.Matrix4(), fx = typeof skinEffectParts === 'function' ? skinEffectParts() : new Set(); keloGroup.updateMatrixWorld(true);
      for (const k in parts) {
        const inv = parts[k].matrixWorld.clone().invert(), mine = k === 'body' || k === 'head' ? ways : ways.slice(0, 26), best = mine.map(() => ({ d: -1e9, p: new THREE.Vector3() }));
        const go = o => {
          if (o !== parts[k] && joints.has(o) || !o.visible || fx.has(o)) return;
          const P = o.isMesh && !(o.material && o.material.transparent && o.material.opacity < 0.5) && o.geometry.attributes.position;
          if (P) { m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); for (let w = 0; w < mine.length; w++) { const d = v.dot(ways[w]); if (d > best[w].d) { best[w].d = d; best[w].p.copy(v); } } } }
          for (const c of o.children) go(c);
        };
        go(parts[k]); H[k] = best.filter(b => b.d > -1e8).map(b => b.p);
      }
      return H;
    }
// An arm or a leg out of it: turned at the shoulder or the hip as far as that takes. M: from the space it hangs in to the board's
const _lsrC1 = new THREE.Vector3(), _lsrC2 = new THREE.Vector3(), _lsrC3 = new THREE.Vector3(), _lsrCq = new THREE.Quaternion(), _lsrMl = new THREE.Matrix4(), _lsrMi = new THREE.Matrix4(), _lsrMa = new THREE.Matrix4();
function laSurferLimb(names, l1, l2, M, end, side) {
      laSurfJoint = laSurfJoint || Object.fromEntries(KELO_JOINTS); const H = laSurfer.hull, [root, joint, tip] = names.map(n => laSurfJoint[n]());
      // (it hangs beside it: out, not up through it; and a leg that hung there stays out until it is as high as the deck: his foot went from under the rail to over it, 57 cm, in one frame)
      const was = laSurferTurned(names[0]), x = Math.abs(_lsrC2.copy(root.position).applyMatrix4(M).x), leg = names[0][1] === 'L'; _lsrCp.copy(root.quaternion).invert();
      const at = (q, g) => { const p = _lsrC1.copy(q); if (g > 1) p.applyQuaternion(tip.quaternion).y -= l2; if (g > 0) p.applyQuaternion(joint.quaternion).y -= l1; return p.applyQuaternion(root.quaternion); };
      if (x > 0.4) was.out = true;
      else if (was.out) { let low = false; if (leg && !side) for (let g = 0; g < 3 && !low; g++) for (const q of H[names[g]]) { const o = laSurferOut(_lsrC2.copy(at(q, g)).add(root.position).applyMatrix4(M), 0.004, false, 1.2); if (o && o.y > 0.015) { low = true; break; } } was.out = low; }
      side = side || (was.out && leg ? 2 : was.out);
      for (let n = 0; n < 8; n++) {
        let most = 0.003, any = false;
        for (let g = 0; g < (end ? 3 : 2); g++) for (const q of H[names[g]]) {
          const p = at(q, g), o = laSurferOut(_lsrC2.copy(p).add(root.position).applyMatrix4(M), 0.004, side, side === false ? 0.45 : 0);
          if (o && o.length() > most && p.lengthSq() > 0.02) { most = o.length(); any = true; _lsrPa.copy(p); _lsrPo.copy(o); }
        }
        if (!any) break;
        if (side === true) side = _lsrPo.x ? 2 : false;   // (the one way out for all of it: it went to and fro between the two)
        _lsrC3.copy(_lsrPo).transformDirection(_lsrMi.copy(M).invert()).multiplyScalar(most).add(_lsrPa).normalize();
        root.quaternion.premultiply(_lsrCq.setFromUnitVectors(_lsrPa.normalize(), _lsrC3));
      }
      // (turned out of it no faster than this)
      _lsrCq.copy(root.quaternion).multiply(_lsrCp); was.q.rotateTowards(_lsrCq, (leg ? LA_SURF_TURN : 1.5 * LA_SURF_TURN) * laSurfer.dt); root.quaternion.copy(_lsrCp.invert()).premultiply(was.q);
    }
const LA_SURF_TURN = 11, _lsrCp = new THREE.Quaternion(), laSurfTurned = {};   // (rad a second, an arm half as much again; each limb: how far it is turned out of the board just now, and whether it hangs beside it)
const laSurferTurned = n => laSurfTurned[n] || (laSurfTurned[n] = { q: new THREE.Quaternion(), out: false });
const _lsrPa = new THREE.Vector3(), _lsrPo = new THREE.Vector3();
let laSurfJoint = null;
// The turn he stands in on the board: more upright than it
const laSurferStands = () => { const S = laSurfer; return S.stood < 0.001 ? S.Q : _lsrQb.setFromEuler(_lsrE.set(-S.pitch * 0.55, S.yaw, S.tilt, 'YXZ')).slerp(S.Q, 1 - S.stood); };
function laSurferBody(dt) {
      const S = laSurfer, p = laSurferEase(dt), G = keloGroup; S.dt = dt; const W = S.w, soft = laSurfSmooth(0, 1, W);
      const put = (o, x, y, z) => { _lsrQ3.setFromEuler(_lsrE.set(x, y, z, o.rotation.order)); if (W < 1) o.quaternion.slerp(_lsrQ3, soft); else o.quaternion.copy(_lsrQ3); };
      // his root
      const base = S.off || S;   // (thrown off it he has a place of his own)
      // (on his feet he is not stiff with it: his body leans by his own balance, his feet follow the deck)
      const Qb = S.off ? base.Q : laSurferStands();
      _lsrQ2.copy(Qb).multiply(_lsrQ.setFromEuler(_lsrE.set(p.pitch, p.yaw, p.roll, 'YXZ')));
      _lsrV.set(p.x, p.y, p.z).applyQuaternion(Qb).add(base.P);
      if (W < 1) { G.position.lerp(_lsrV, soft); G.quaternion.slerp(_lsrQ2, soft); } else { G.position.copy(_lsrV); G.quaternion.copy(_lsrQ2); }
      KELO_JOINTS.forEach(([n, get]) => put(get(), p[n + 'X'], p[n + 'Y'], p[n + 'Z']));
      if (S.shape && typeof keloLongFront === 'function') keloHead.rotateX(-0.9 * (keloLongFront().r - 0.37) * laSurfSmooth(0.3, 1.2, p.pitch) * soft);   // (a long snout: he lifts his chin over the board)
      setKeloGrip(keloLeftHand, p.lGrip); setKeloGrip(keloRightHand, p.rGrip);
      keloBody.position.set(0, KELO_HIP_Y, 0); keloHipsAt(keloLeftLeg, keloRightLeg, 0);
      const inB = S.shape && _lsrMl.compose(S.P, S.Q, _lsrN.set(1, 1, 1)).invert(), away = S.away || (S.away = new THREE.Vector3());
      if (inB) {
        // (his trunk and head first: all of him goes up over the rail, or stays beside it)
        let want = null; G.updateMatrix(); keloBody.updateMatrix(); keloHead.updateMatrix(); _lsrMa.copy(inB).multiply(G.matrix).multiply(keloBody.matrix);
        const hip = _lsrC3.set(0, 0.3, 0).applyMatrix4(_lsrMa), beside = S.off || Math.abs(hip.x) > 0.62 ? 2 : false, over = !beside && hip.y > 0.02 ? 0.6 : 0;   // (his middle is past the rail: he stays beside it)
        if (p.feet < 0.9) for (const [k, up] of [['body', null], ['head', keloHead.matrix]]) for (const q of S.hull[k]) { _lsrC1.copy(q); if (up) _lsrC1.applyMatrix4(up); const o = laSurferOut(_lsrC1.applyMatrix4(_lsrMa), 0.004, beside, over); if (o && (!want || o.lengthSq() > want.lengthSq())) want = o.clone(); }
        _lsrC2.copy(want || _lsrC1.set(0, 0, 0)).sub(away); const far = _lsrC2.length(), most = 8 * dt; away.addScaledVector(_lsrC2, far > most ? most / far : 1);
        if (away.lengthSq() > 1e-7) G.position.add(_lsrC1.copy(away).applyQuaternion(S.Q));
      } else away.set(0, 0, 0);
      G.updateMatrix(); _lsrM.copy(G.matrix).invert();
      const deck = (x, y, z, out) => out.set(x, y, z).applyQuaternion(S.Q).add(S.P).applyMatrix4(_lsrM);
      // his feet flat on the deck, across it
      const f = p.feet * soft;
      if (f > 0.001) for (const [hip, knee, foot, z, turn] of [[keloRightLeg, keloRightKnee, keloRightFoot, LA_SURFER.feet[0], 0.25], [keloLeftLeg, keloLeftKnee, keloLeftFoot, LA_SURFER.feet[1], -0.05]]) {
        const T = deck(-0.02, KELO_IK.ankle, z, _lsrW), k = laSurfSmooth(0, 0.35, f);
        // (from where his foot is, over the deck, to its place on it)
        if (f < 1) { _lsrV.set(0, -KELO_SHIN, 0).applyQuaternion(knee.quaternion); _lsrV.y -= KELO_THIGH; T.lerp(_lsrV.applyQuaternion(hip.quaternion).add(hip.position), 1 - f); if (inB) { _lsrMa.copy(inB).multiply(G.matrix); const o = laSurferOut(_lsrC1.copy(T).applyMatrix4(_lsrMa), KELO_IK.ankle + 0.16 * Math.sqrt(1 - f), false); if (o) T.add(_lsrC2.copy(o).transformDirection(_lsrMi.copy(_lsrMa).invert()).multiplyScalar(o.length())); } }
        const x = keloIkSolve(hip.position, T, KELO_THIGH, KELO_SHIN, _lsrPole.set(z > 0 ? 0.35 : -0.35, 0, 1), 1, _lsrQ3);
        hip.quaternion.slerp(_lsrQ3, k); knee.rotation.set(knee.rotation.x + (x - knee.rotation.x) * k, 0, 0);
        _lsrQ.copy(G.quaternion).multiply(hip.quaternion).multiply(knee.quaternion).invert().multiply(S.Q).multiply(_lsrQ2.setFromAxisAngle(_lsrN.set(0, 1, 0), p.yaw + turn));
        foot.quaternion.slerp(_lsrQ, f);
      }
      // his palms on it
      const hw = p.hands * soft;
      if (hw > 0.001) {
        keloBody.updateMatrix(); const inv = _lsrM.premultiply(keloBody.matrix.clone().invert());
        for (const [sh, el, s] of [[keloLeftArm, keloLeftElbow, -1], [keloRightArm, keloRightElbow, 1]]) {
          const T = _lsrW.set(s * p.handX, 0.085, p.handZ).applyQuaternion(S.Q).add(S.P).applyMatrix4(inv), k = laSurfSmooth(0, 0.35, hw);
          if (hw < 1) { _lsrV.set(0, -KELO_FOREARM - KELO_PALM, 0).applyQuaternion(el.quaternion); _lsrV.y -= KELO_UPPER_ARM; T.lerp(_lsrV.applyQuaternion(sh.quaternion).add(sh.position), 1 - hw); if (inB) { _lsrMa.copy(inv).invert().premultiply(inB); const o = laSurferOut(_lsrC1.copy(T).applyMatrix4(_lsrMa), 0.08, false); if (o) T.add(_lsrC2.copy(o).transformDirection(_lsrMi.copy(_lsrMa).invert()).multiplyScalar(o.length())); } }
          const x = keloIkSolve(sh.position, T, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _lsrPole.set(s * 0.6, -0.4, -1), -1, _lsrQ3);
          sh.quaternion.slerp(_lsrQ3, k); el.rotation.set(el.rotation.x + (x - el.rotation.x) * k, 0, 0);
        }
      }
      if (inB) {
        G.updateMatrix(); keloBody.updateMatrix(); _lsrMa.copy(inB).multiply(G.matrix); const legs = _lsrMa.clone(), arms = _lsrMa.multiply(keloBody.matrix), astride = S.mode === 'sit';
        for (const s of ['l', 'r']) laSurferLimb([s + 'Leg', s + 'Knee', s + 'Foot'], KELO_THIGH, KELO_SHIN, legs, f < 0.9, astride);
        for (const s of ['l', 'r']) laSurferLimb([s + 'Arm', s + 'Elbow', s + 'Hand'], KELO_UPPER_ARM, KELO_FOREARM, arms, hw < 0.9, true);
      }
      const t = indoorTrip.pos;
      if (t) { t.x = G.position.x; t.y = G.position.y; t.z = G.position.z; indoorTrip.rotY = S.yaw; }
      // (the game's own easing goes on from here when it has him back)
      if (keloMotion.root.prev) { keloMotion.root.prev.copy(G.position); keloMotion.root.corr.set(0, 0, 0); if (keloMotion.root.vel) keloMotion.root.vel.set(0, 0, 0); }
      G.updateMatrixWorld(true);
    }
// His arms in turn through the water while he lies on it; k: how hard
function laSurferStroke(dt, k) {
      const S = laSurfer, p = S.pose;
      S.stroke += (k - S.stroke) * Math.min(1, dt * 4); S.cyc += dt * (2.0 + 2.1 * S.stroke);
      const w = laSurfSmooth(0, 0.35, S.stroke);
      for (const [a, s, ph] of [['l', -1, 0], ['r', 1, Math.PI]]) {
        // (ahead -2.8, straight down -1.57, by his hip -0.2; back over the water with the elbow up and out)
        const c = S.cyc + ph, pull = Math.cos(c), back = Math.max(0, Math.sin(c));
        const X = -1.5 - 1.25 * pull, Z = s * (0.42 + 0.75 * back), E = -0.35 - 0.95 * back;
        p[a + 'ArmX'] += (X - p[a + 'ArmX']) * w; p[a + 'ArmZ'] += (Z - p[a + 'ArmZ']) * w; p[a + 'ElbowX'] += (E - p[a + 'ElbowX']) * w;
      }
      p.roll += (0.07 * Math.sin(S.cyc) - p.roll) * w;
    }

// --- Every frame, from finishKeloPose ----------------------------------------------------------------------------------
function laSurferFrame() {
      const S = laSurfer;
      if (!S.on) { if (laSurfMark.on) laSurferTrail(performance.now() / 1000); return; }
      const now = performance.now() / 1000, gone = now - S.last, dt = Math.max(0, Math.min(0.1, gone));
      S.last = S.t = now; S.dt = dt;
      laSurfStep(now, laSurfNow.k);
      // (the page slept: the wave he was on is long gone)
      if (gone > 1.5 && S.ride) S.ride.lost = true;
      laSurferKeyStep(dt);
      if (!S.ride) S.tilt *= Math.exp(-6 * dt);   // (he comes upright out of his lean; as he fell he was upright from one frame to the next, his head 40 cm further)
      if (S.letGo) { S.w -= dt / 0.35; if (S.w <= 0) { S.w = 0; laSurferOff(); return; } }
      else S.w = Math.min(1, S.w + dt / 0.05);
      if (S.step) {
        let end = true;
        try { end = S.step(dt); } catch (e) { const f = S.fail; S.step = S.done = S.fail = null; if (f) f(e); }
        if (end && S.step) { const d = S.done; S.step = S.done = S.fail = null; if (d) d(); }
      }
      if (!S.on) return;
      S.stood += ((S.mode === 'ride' ? 1 : 0) - S.stood) * (1 - Math.exp(-6 * dt));
      laSurferBoard(dt); laSurferBody(dt); laSurferMarks(dt);
    }
function laSurferDo(step) {
      if (laTrip.abort) throw new Error('aborted');
      const S = laSurfer;
      return new Promise((done, fail) => { S.done = done; S.fail = fail; S.step = dt => { if (laTrip.abort) throw new Error('aborted'); return step(dt); }; });
    }
// He takes the board (laBoardOnWater, js/lacoast.js) from where he stands beside it: his pose now is where the first one starts
function laSurferOn(board, s, d, yaw) {
      const S = laSurfer;
      Object.assign(S, { on: true, last: performance.now() / 1000, board, s, d, yaw, v: 0, lean: 0, pitch: 0, roll: 0, off: null, w: 1, letGo: false, tilt: 0, stood: 0, fell: 0, step: null, keys: null, stroke: 0, mode: 'lie', ride: null });
      S.Q = S.Q || new THREE.Quaternion(); S.P = S.P || new THREE.Vector3();
      S.swim = !board;   // (as he went in: at the end he gives the board out of his hands and is no swimmer for that)
      S.flip = board ? laSurferFlip(board) : 0;
      S.top = board ? board.userData.top - board.userData.y : 0.05;
      S.shape = board ? laSurferShape() : null; S.hull = board ? laSurferHull() : null; if (S.away) S.away.set(0, 0, 0); for (const k in laSurfTurned) { laSurfTurned[k].q.identity(); laSurfTurned[k].out = false; }
      laSurfNow.keen = Boolean(board);   // (js/lasurf.js laSurfHeight)
      laSurfMarkOn();
      laSurfStep(S.last, laSurfNow.k); laSurferBoard(0, true); if (board) laSurfLeashOn(board.userData.board, true);   // (round his ankle since the sand, js/lacoast.js laStrapLeash)
      const p = laSurfPoseOf({}), inv = S.Q.clone().invert(), at = keloGroup.position.clone().sub(S.P).applyQuaternion(inv), e = new THREE.Euler().setFromQuaternion(inv.multiply(keloGroup.quaternion), 'YXZ');
      p.x = at.x; p.y = at.y; p.z = at.z; p.yaw = e.y; p.pitch = e.x; p.roll = e.z;
      KELO_JOINTS.forEach(([n, get]) => { const r = get().rotation; p[n + 'X'] = r.x; p[n + 'Y'] = r.y; p[n + 'Z'] = r.z; });
      p.lGrip = keloLeftHand.userData.grip || 0; p.rGrip = keloRightHand.userData.grip || 0;
      S.pose = p; laSurferEaseFrom();
    }
function laSurferOff() { const S = laSurfer, f = S.fail; S.on = laSurfNow.keen = false; if (f) f(new Error('aborted'));   // (what waits for a step of his ends with it, and cleans up after itself)
      S.step = S.done = S.fail = S.keys = S.ride = S.off = null; S.board = null; keloGroup.rotation.order = 'YXZ'; }

// --- What he does to the water (js/lasurfmark.js) ----------------------------------------------------------------------
const _lsrF = {}, _lsrB2 = { s: 0, d: 0, ds: 0, dd: 1, v: 0, up: false, turn: 0, press: 1 };
function laSurferMarks(dt) {
      const S = laSurfer, D = laSurferDir(S.yaw, _lsrF), up = S.mode === 'ride', R = S.ride, P = laSurfPlace(), B = _lsrB2, turn = up && R ? Math.max(-1, Math.min(1, (R.rate || 0) / 1.5)) : 0;
      B.s = S.s; B.d = S.d; B.ds = D.s; B.dd = D.d; B.v = S.v; B.up = up; B.turn = turn;
      B.press = S.swim ? 0.5 : S.off ? 0.25 : S.mode === 'sit' ? 0.8 : 1;
      laSurfMarkStep(dt, B);
      if (dt <= 0) return;
      // spray from (z along the board, x to its left), thrown along the board by f, to its left by l, up by u
      const throwIt = (z, x, f, l, u, size, mist) => { const s = S.s + D.s * z - D.d * x, d = S.d + D.d * z + D.s * x, p = laSurfXZ(s, d, _lsrA), px = p.x, pz = p.z, vs = D.s * f - D.d * l, vd = D.d * f + D.s * l; laSurfFanOne(px, LA_SEA_Y + laSurferH(s, d) + 0.02, pz, vs * P.tx + vd * P.nx, u, vs * P.tz + vd * P.nz, size, mist, Math.random() * dt); };
      const rnd = Math.random;
      if (up && !S.off) {
        // off tail and fins all the time; in a turn a fan from the rail that digs in, away from the turn
        const fast = laSurfSmooth(3, 9, S.v), hard = laSurfSmooth(0.28, 0.95, Math.abs(turn)) * laSurfSmooth(0.8, 1.6, R ? R.t : 0), out = turn > 0 ? -1 : 1;
        for (let i = laSurfFanDue(90 * fast + 1750 * hard * fast, dt); i > 0; i--) {
          if (rnd() < 90 / (90 + 1750 * hard)) { throwIt(-1.8, (rnd() - 0.5) * 0.5, S.v * 0.25 * rnd(), (rnd() - 0.5) * 1.6, 1.2 + 2.2 * rnd(), 0.014 + 0.022 * rnd(), rnd() < 0.35); continue; }
          const k = rnd(), h = rnd(), hi = 0.4 + 0.6 * Math.sqrt(h), mist = h < 0.55 && rnd() < 0.22;   // (k: from the tail to under his front foot; hi: from its foot to its edge. Thick only near the rail: its rim is single drops)
          throwIt(-1.9 + 2.1 * k * k, out * 0.42, S.v * (0.42 - 0.15 * k) * hi, out * (2.4 + 3.6 * hard) * hi, (2.6 + 4.6 * hard) * hi * (1 - 0.45 * k), mist ? 0.12 + 0.14 * rnd() : (0.012 + 0.036 * rnd() * rnd()) * (1.2 - 0.45 * h), mist);
        }
      } else if (S.mode === 'sit' && !S.off) {
        S.sit -= dt; if (S.sit <= 0) { S.sit = 1.5 + rnd(); laSurfRing(S.s - 0.75 * D.s + (rnd() - 0.5), S.d - 0.75 * D.d + (rnd() - 0.5), 0.035 + 0.02 * rnd()); }
      } else if (!S.off && S.stroke > 0.3) {
        // each hand as it goes in
        const c = S.cyc; for (const [x, ph] of [[1, 0], [-1, Math.PI]]) if (Math.floor((c + ph - 0.5) / 6.2832) !== Math.floor((S.cycWas + ph - 0.5) / 6.2832)) { laSurfRing(S.s + D.s * 0.9 - D.d * x * 0.75, S.d + D.d * 0.9 + D.s * x * 0.75, 0.05 + 0.02 * S.stroke); for (let i = laSurfFan.max / 90; i > 0; i--) throwIt(0.9, x * 0.75, 0.6 * rnd(), x * rnd() * 1.2, 1 + 1.6 * rnd(), 0.012 + 0.016 * rnd(), false); }
        S.cycWas = c;
        if (S.duck > 0.45 && S.t - (S.burst || 0) > 1.2) { S.burst = S.t; laSurfSplash(S.s + D.s * 1.4, S.d + D.d * 1.4, 0.4); }   // (through the white water)
      }
    }
// He is off the water: what he left on it runs out by itself
function laSurferTrail(now) {
      const S = laSurfer, dt = Math.min(0.1, now - S.last); S.last = now; S.gone = (S.gone || 0) + dt;
      _lsrB2.v = 0; _lsrB2.press = 0; laSurfMarkStep(dt, _lsrB2);
      if (S.gone > 4) { S.gone = 0; laSurfMarkOff(); }
    }

// --- On his own way over the water -----------------------------------------------------------------------------------
// Toward (s, d), turning as a board turns; true when he is there
function laSurferTo(s, d, speed, dt, near = 1.6) {
      const S = laSurfer, far = Math.hypot(s - S.s, d - S.d), D = laSurferDir(S.yaw, _lsrB);
      const off = laSurferWrap(laSurferYaw(s - S.s, d - S.d) - S.yaw), want = far < near ? 0 : speed * Math.max(0.25, Math.cos(off));
      if (far > near) S.yaw += Math.max(-1.1 * dt, Math.min(1.1 * dt, off));
      S.v += Math.max(-1.6 * dt, Math.min(1.4 * dt, want - S.v));
      S.s += D.s * S.v * dt; S.d += D.d * S.v * dt;
      return far < near;
    }
// Broken water comes at him as he lies on it: he pushes himself up and lets it through under him
function laSurferDuck(dt) {
      const S = laSurfer, D = laSurferDir(S.yaw, _lsrB), o = laSurfWater(S.s + D.s * 2.5, laSurfQ(S.s + D.s * 2.5, S.d + D.d * 2.5), _lsrA), hit = o.white > 0.3;
      if (hit) S.duck = 0.5; else S.duck = Math.max(0, (S.duck || 0) - dt);
      S.duckK = (S.duckK || 0) + ((S.duck > 0 ? 1 : 0) - (S.duckK || 0)) * Math.min(1, dt * 6);
      if (S.duckK > 0.01) laSurfMix(S.pose, laSurfDuckPose, S.duckK, S.pose);
      return S.duck > 0;
    }
const laSurfDuckPose = laSurfPoseOf(LA_SURF_POSES.push), laSurfLiePose = laSurfPoseOf(LA_SURF_POSES.lie);
function laSurferPaddle(s, d, dt, speed = LA_SURFER.paddle) {
      const S = laSurfer; S.mode = 'lie';
      if (S.keys) { S.v *= Math.exp(-0.8 * dt); return false; }
      Object.assign(S.pose, laSurfLiePose);
      const there = laSurferTo(s, d, laSurferDuckNow() ? 1.2 : speed, dt);
      laSurferStroke(dt, there ? 0 : 1); laSurferDuck(dt);
      return there;
    }
const laSurferDuckNow = () => (laSurfer.duck || 0) > 0;
// How good he is: 0 the first time, towards 1
function laSurferSkill() { const s = typeof skillOf === 'function' && skillOf('surfing'); return 1 - Math.exp(-((s && s.level) || 0) / 2.6); }

// --- A wave ---------------------------------------------------------------------------------------------------------
// The next wave worth taking that he can be in place for: where it takes him (s, q) and when
function laSurferPick(soonest) {
      let best = null;
      for (const w of laSurfNow.waves) {
        if (w.H < 0.72 * laSurfNow.day) continue;
        const s = LA_SURFER.sWait, q = w.B0 - w.kB * (s - 3.5), T = w.T - laSurfT(q);   // (seconds until its crest is there)
        if (T > soonest && (!best || T < best.T)) best = { n: w.n, s, q, T, H: w.H };
      }
      return best;
    }
const laSurferWave = n => laSurfNow.waves.find(w => w.n === n) || null;
const laSurferOutside = () => { let q = 0; const day = laSurfNow.day, k = laSurfSmooth(LA_SURF.day[0] - 0.7, LA_SURF.day[1], day); q = 48 + 66 * k - 0.88 * (LA_SURFER.sWait - 3.5) + LA_SURFER.runup; return Math.min(150, q); };
const laSurferDOf = (s, q) => q - laSurfBend(s, q);
// The ride, one frame: x how far before (-) or behind (+) the crest he is, a how far ahead of the breaking lip; each on a spring to where he
// wants to be, so that he is carried from the paddling into the ride and out of it without a step
function laSurferRideStep(R, dt) {
      const S = laSurfer, w = laSurferWave(R.n);
      if (!w || R.lost) return 'lost';
      R.t += dt;
      const sb = (w.B0 - w.D) / w.kB, spring = (k, want, om) => { const e = Math.exp(-om * dt), c = (R[k + 'V'] + om * (R[k] - want)) * dt; R[k + 'V'] = (R[k + 'V'] - om * c) * e; R[k] = want + (R[k] - want + c) * e; };
      if (R.x === undefined) { R.x = laSurfQ(S.s, S.d) - w.D; R.a = S.s - sb; const D = laSurferDir(S.yaw, _lsrB), c = laSurfSpeed(w.D); R.xV = D.d * S.v + c; R.aV = D.s * S.v - c / w.kB; R.ph = 0; }
      let wantX, wantA;
      if (R.out) { R.outT += dt; wantX = 7; wantA = R.a + 4; }
      else {
        // down the face first, round at the bottom, along and up it, round again under the lip, and so on: fastest along the coast at
        // the bottom, slowest at the top. Longer and higher as he gets better
        const grow = laSurfSmooth(0.6, 2.4, R.t), sk = R.skill, P = 3.3 - 0.4 * sk, A = grow * (1.45 + 0.95 * sk);
        if (R.t > 0.9) R.ph += dt * Math.PI * 2 / P;
        wantX = -3 - A * Math.sin(R.ph + 0.5); if (R.t < 0.9) wantX = -1.4 - 1.9 * laSurfSmooth(0.1, 0.9, R.t);
        wantA = 7.6 - 1.25 * A * Math.cos(R.ph + 0.5);
        // (never into the lip)
        const o = laSurfWater(S.s - 2.2, w.D + R.x, _lsrA); R.push = Math.max(0, (R.push || 0) + (o.broke > -1.5 ? 5 : -1.5) * dt); wantA += Math.min(7, R.push);
      }
      const om = 2.6 + (2 + R.skill) * laSurfSmooth(0.5, 2.5, R.t); spring('x', wantX, R.out ? 1.5 : Math.max(3.4, om)); spring('a', wantA, R.out ? 1.2 : om);
      const s0 = S.s, d0 = S.d, q = w.D + R.x; S.s = sb + R.a;
      // (never back along the coast: too far ahead of the lip he waits for it to come up)
      if (S.s < s0 + 1.5 * dt) { S.s = s0 + 1.5 * dt; R.a = S.s - sb; R.aV = Math.max(R.aV, 1.5 - laSurfSpeed(w.D) / w.kB); }
      S.d = laSurferDOf(S.s, q);
      if (dt > 0) {
        const vs = (S.s - s0) / dt, vd = (S.d - d0) / dt; S.v = Math.hypot(vs, vd);
        // (his nose goes where he goes over the water, and the water of a face is itself on its way to the sand: he points along the wave)
        const was = S.yaw, turn = laSurferWrap(laSurferYaw(vs, vd + 1.35 * laSurfFlow(S.s, q) * laSurfSmooth(0, 1.6, R.t)) - S.yaw), most = (0.5 + 2.3 * laSurfSmooth(0.3, 1.6, R.t)) * dt; S.yaw += Math.max(-most, Math.min(most, turn * (1 - Math.exp(-10 * dt))));
        const rate = laSurferWrap(S.yaw - was) / dt, soft = 1 - Math.exp(-7 * dt);
        R.rate = (R.rate || 0) + (rate - (R.rate || 0)) * soft;
        // (over into the turn as far as speed and turn ask of him, and a little into the face all the time)
        S.lean = -0.62 * Math.tanh(R.rate * 0.55); S.tilt += (-0.95 * Math.atan(S.v * R.rate / 15.7) - 0.1 - S.tilt) * soft;
      }
      if (!R.out && (S.s > LA_SURFER.sEnd || w.D < 30 || w.H * laSurfA(S.s) < 0.9)) { R.out = true; R.outT = 0; }
      if (R.fallAt && !R.out && R.t > R.fallAt) return 'fall';
      return R.out && (R.x > 4.5 || R.outT > 3) ? 'out' : '';
    }
// On his feet: lower at the bottom and in a turn, taller along the top, his weight over into it, his arms with it
const laSurfLowPose = laSurfPoseOf(LA_SURF_POSES.low), laSurfStandPose = laSurfPoseOf(LA_SURF_POSES.stand);
function laSurferStance(R, dt) {
      const S = laSurfer, p = S.pose, rate = Math.max(-1, Math.min(1, (R.rate || 0) / 1.3)), low = Math.min(1, 0.25 + Math.abs(rate) * 0.9);
      R.low = (R.low === undefined ? 0.8 : R.low) + (low - (R.low === undefined ? 0.8 : R.low)) * (1 - Math.exp(-5 * dt));
      laSurfMix(laSurfStandPose, laSurfLowPose, R.low, p);   // (he leans whole, S.tilt; here what his back, head and arms do in it)
      const bal = Math.sin(R.t * 2.3) * 0.07 + Math.sin(R.t * 5.1) * 0.03 * (1 - R.skill);
      // (his front is to the shore: leaning that way is forward for him)
      p.bodyX += -rate * 0.22 + bal * 0.4; p.x += rate * 0.07; p.bodyY += rate * 0.3; p.headY += -rate * 0.18;
      p.lArmZ += -0.3 * rate + bal; p.rArmZ += -0.3 * rate + bal; p.lArmX += 0.35 * rate; p.rArmX += -0.25 * rate;
    }

// One wave from where he sits to the end of the ride. Gives 'rode', 'fell' or 'missed'
async function laSurferTakeWave(pick) {
      const S = laSurfer, q0 = () => pick.q + LA_SURFER.runup, skill = laSurferSkill();
      state.moodTitle = 'Waiting for a wave';
      // to where it will take him, sitting up again if there is time
      const lead = () => { const w = laSurferWave(pick.n); return w ? w.D - laSurfQ(S.s, S.d) : -1; };   // (how far out behind him it still is)
      let sat = S.mode === 'sit';
      await laSurferDo(dt => {
        const far = Math.hypot(pick.s - S.s, laSurferDOf(pick.s, q0()) - S.d);
        if (lead() < 24) return true;
        if (sat && far < 4) { S.v *= Math.exp(-dt); laSurferSitting(dt); return false; }
        if (sat) { sat = false; laSurferKeys([1.1, 'lie']); return false; }
        if (laSurferPaddle(pick.s, laSurferDOf(pick.s, q0()), dt) && lead() > 60 && !S.keys) { sat = true; S.mode = 'sit'; laSurferKeys([0.5, 'push'], [1.3, 'sit']); }
        return false;
      });
      if (lead() < 0) return 'missed';
      // round to the shore and off
      state.moodTitle = 'Paddling for a wave'; state.speechBubble = 'This one!';
      S.view = 'ride';
      if (S.mode === 'sit') { laSurferKeys([1.1, 'lie']); S.mode = 'lie'; }
      const aim = laSurferYaw(0.55, -1);
      const caught = await laSurferDo(dt => {
        const w = laSurferWave(pick.n); if (!w) return true;
        const D = laSurferDir(S.yaw, _lsrB), x = laSurfQ(S.s, S.d) - w.D;
        S.yaw += Math.max(-1.9 * dt, Math.min(1.9 * dt, laSurferWrap(aim - S.yaw)));
        S.v += (LA_SURFER.sprint * (S.keys ? 0.3 : 1) * laSurfSmooth(16, 9, -x) - S.v) * Math.min(1, dt * 1.6);
        S.s += D.s * S.v * dt; S.d += D.d * S.v * dt;
        if (!S.keys) { Object.assign(S.pose, laSurfLiePose); laSurferStroke(dt, -x < 13 ? 1.25 : 0.3); }
        return x > -3.0;
      });
      // it takes him: up on his feet in one movement
      const R = S.ride = { n: pick.n, t: 0, skill, fallAt: 0 };
      const luck = Math.random(); if (luck > 0.12 + 0.86 * skill || laSurferForce.startsWith('fall')) R.fallAt = laSurferForce.startsWith('fall') ? 4.2 : 1.5 + 7 * (0.25 + skill) * Math.random();
      if (laSurferForce === 'ride') R.fallAt = 0;
      state.moodTitle = 'Standing up on the wave';
      S.mode = 'ride'; laSurferKeys(...LA_SURF_UP);
      let how = '', up = false;
      await laSurferDo(dt => {
        how = laSurferRideStep(R, dt);
        if (!S.keys) { if (!up) { up = true; state.moodTitle = 'Riding a wave'; state.speechBubble = skill > 0.5 ? 'Woohoo!' : 'I’m up! I’m up!'; } laSurferStance(R, dt); }
        return Boolean(how);
      });
      R.rode = R.t; S.ride = null; S.lean = 0;
      if (how === 'fall') { await laSurferFall(R); return 'fell'; }
      // off the back of it, and down on the board again
      state.moodTitle = 'Off the back of the wave'; S.view = 'paddle';
      laSurferKeys(...LA_SURF_DOWN);
      await laSurferDo(dt => { const D = laSurferDir(S.yaw, _lsrB); S.v += (1.5 - S.v) * (1 - Math.exp(-1.5 * dt)); S.s += D.s * S.v * dt; S.d += D.d * S.v * dt; if (S.keys && S.keys.length < 3) S.mode = 'lie'; return !S.keys; });
      S.mode = 'lie';
      return how === 'lost' ? 'missed' : 'rode';   // (the page slept: that wave went in without him)
    }
let laSurferForce = '';   // (for a proof: 'ride' never falls, 'fall' always does, 'fall:side', 'fall:back', 'fall:nose' that way)

function laSurferSitting(dt) {
      const S = laSurfer, p = S.pose;
      if (S.keys) return;
      S.cyc += dt;
      Object.assign(p, laSurfSitPose);
      // his legs stir the water, he looks out for what comes; the board turns slowly to the sea
      p.lKneeX += 0.25 * Math.sin(S.cyc * 1.9); p.rKneeX -= 0.25 * Math.sin(S.cyc * 1.9); p.headY = 0.45 * Math.sin(S.cyc * 0.45); p.bodyX += 0.03 * Math.sin(S.cyc * 1.3);
      S.yaw += Math.max(-0.5 * dt, Math.min(0.5 * dt, laSurferWrap(laSurferYaw(0, 1) - S.yaw)));
    }
const laSurfSitPose = laSurfPoseOf(LA_SURF_POSES.sit);

// How he goes off it: over on the side of the shore; sitting down backwards behind it; over its nose, arms first. on: how much of its way he keeps, off: thrown
// to its left (u/s), up: upward
const LA_SURF_FALLS = {
  side: { on: 1, off: 0, up: 1.6, keys: [[0.45, { y: -0.5, yaw: -1.3, pitch: 0.5 }], [0.75, { y: -1.2, yaw: -1.3, pitch: 1.7, roll: 0.5 }]] },
  back: { on: 0.6, off: 1.8, up: 1.1, keys: [[0.5, { y: -0.7, yaw: -1.3, pitch: -0.45, bodyX: 0.6, lLegX: -1.1, rLegX: -0.9, lArmX: -1.5, rArmX: -1.5, lArmZ: -1.3, rArmZ: 1.3 }], [0.7, { y: -1.2, yaw: -1.3, pitch: -0.9, bodyX: 0.5, lLegX: -1.5, rLegX: -1.2, lArmX: -1.9, rArmX: -1.9, lArmZ: -1.1, rArmZ: 1.1 }]] },
  nose: { on: 1.1, off: 0, up: 2.0, keys: [[0.45, { y: -0.3, yaw: -0.7, pitch: 0.7, lArmX: -2.5, rArmX: -2.5, lArmZ: -0.4, rArmZ: 0.4 }], [0.75, { y: -1.2, yaw: -0.35, pitch: 1.75, bodyX: 0.4, lArmX: -2.9, rArmX: -2.9, lArmZ: -0.25, rArmZ: 0.25, lLegX: 0.1, rLegX: 0.3 }]] }
};
// Knocked off: he goes over, under, comes up; the board runs on until the leash holds it; he pulls it in and climbs on
async function laSurferFall(R) {
      const S = laSurfer, D = laSurferDir(S.yaw, _lsrB), O = S.off = { Q: laSurferStands().clone(), P: S.P.clone(), s: S.s, d: S.d, vs: D.s * S.v * 0.9, vd: D.d * S.v * 0.9, y: S.y, vy: 1.6 };
      state.moodTitle = 'Falling off the board'; state.speechBubble = 'Whoa!'; S.view = 'fall';
      const level = new THREE.Quaternion(); let under = false, up = false;
      const as = laSurferForce.split(':')[1] || (Math.abs(R.rate || 0) > 0.7 ? 'side' : ['side', 'back', 'nose'][Math.floor(Math.random() * 3)]), F = LA_SURF_FALLS[as];
      R.fell = as; O.vs = O.vs * F.on - D.d * F.off; O.vd = O.vd * F.on + D.s * F.off; O.vy = F.up;
      laSurferKeys(...F.keys.map(([t, p]) => [t, { ...LA_SURF_POSES.fall, ...p }]), [0.9, { ...LA_SURF_POSES.tread, x: 0, z: 0, y: -1.9 }]);
      S.mode = 'lie';
      const drift = dt => {
        // he: thrown, then in the water and carried a little with it
        const water = LA_SEA_Y + laSurferH(O.s, O.d), wet = O.y < water;
        O.vy = wet ? O.vy * Math.exp(-3 * dt) + (water - O.y) * 9 * dt : O.vy - 15.7 * dt;
        if (wet && !under && S.t - S.fell > 0.4) { under = true; laSurfSplash(O.s, O.d, 1.25); } else if (under && !up && O.vy > 0 && O.y > water - 0.5) { up = true; laSurfRing(O.s, O.d, 0.2); }
        O.y += O.vy * dt; const e = Math.exp(-(wet ? 1.8 : 0.2) * dt); O.vs *= e; O.vd *= e; O.s += O.vs * dt; O.d += O.vd * dt;
        level.setFromAxisAngle(_lsrV.set(0, 1, 0), S.yaw0); O.Q.slerp(level, 1 - Math.exp(-3 * dt));
        const p = laSurfXZ(O.s, O.d, _lsrA); O.P.set(p.x + LA_ORIGIN.x, O.y, p.z + LA_ORIGIN.z);
        // the board: runs on by itself, no further than the leash
        const B = laSurferDir(S.yaw, _lsrB); S.v *= Math.exp(-1.1 * dt); S.s += B.s * S.v * dt; S.d += B.d * S.v * dt;
        const ds = S.s - O.s, dd = S.d - O.d, far = Math.hypot(ds, dd); if (far > LA_SURFER.leash) { const k = (far - LA_SURFER.leash) / far * Math.min(1, dt * 8); S.s -= ds * k; S.d -= dd * k; S.v *= Math.exp(-4 * dt); }
        else if (S.keys && far < 2.9 && S.t - S.fell > 0.5) { const k = (2.9 - far) / Math.max(far, 0.05) * Math.min(1, dt * 3), n = far > 0.05 ? 1 : 0; S.s += (n ? ds : B.s * 0.05) * k; S.d += (n ? dd : B.d * 0.05) * k; }   // (nor on top of him)
      };
      S.yaw0 = S.yaw; S.fell = S.t;
      await laSurferDo(dt => { drift(dt); return !S.keys; });
      state.moodTitle = 'Pulling the board in by its leash'; state.speechBubble = ['Ha! That one got me.', 'Again! I nearly had it.', 'Salt water everywhere!'][Math.floor(Math.random() * 3)];
      S.view = 'paddle';
      // it comes to him until it lies right beside him, and he takes hold of it
      await laSurferDo(dt => {
        drift(dt);
        const B = laSurferDir(S.yaw, _lsrB), by = 0.64 + (typeof keloLongFront === 'function' ? keloLongFront().z : 0.36), ws = O.s + B.d * by, wd = O.d - B.s * by, ds = ws - S.s, dd = wd - S.d, far = Math.hypot(ds, dd), go = Math.min(far, 2.4 * dt);
        if (far > 1e-4) { S.s += ds / far * go; S.d += dd / far * go; }
        S.v = 0; O.vs *= Math.exp(-2 * dt); O.vd *= Math.exp(-2 * dt); S.pose.lKneeX = 0.7 + 0.3 * Math.sin(S.t * 5); S.pose.rKneeX = 0.5 - 0.3 * Math.sin(S.t * 5); S.pose.lArmZ = -0.6 - 0.25 * Math.sin(S.t * 3); S.pose.rArmZ = 0.6 + 0.25 * Math.sin(S.t * 3);
        return far < 0.05;
      });
      // (from his own place to one in the board's space: the same place)
      const inv = S.Q.clone().invert(), at = keloGroup.position.clone().sub(S.P).applyQuaternion(inv), e = new THREE.Euler().setFromQuaternion(inv.multiply(keloGroup.quaternion), 'YXZ');
      Object.assign(S.pose, { x: at.x, y: at.y, z: at.z, yaw: e.y, pitch: e.x, roll: e.z }); S.off = null; S.same = true; if (S.away) S.away.set(0, 0, 0);
      state.moodTitle = 'Climbing back on the board';
      laSurferKeys([0.5, { ...LA_SURF_POSES.tread, x: 1.4, y: -0.95, pitch: 0.05, lArmX: -1.5, rArmX: -1.5, lArmZ: -0.1, rArmZ: 0.1, hands: 1, handX: 0.25, handZ: 0.35 }], [0.6, 'haul'], [0.7, { ...LA_SURF_POSES.haul, x: 1.25, y: -0.2, z: -0.8, pitch: 1.05 }], [0.85, 'lie']);   // (up beside it on his arms first, then over its rail)
      await laSurferDo(() => !S.keys);
    }

// Whether the sea is one to surf now: light, no storm, waves worth it. Otherwise why not
function laSurferNo() {
      const w = typeof worldNow === 'function' ? worldNow() : null, wind = typeof windNow === 'function' ? windNow() : null, rain = typeof rainShown !== 'undefined' ? rainShown : 0;
      if (w && (w.hour < 7 || w.hour > 18.5)) return 'It’s too dark to surf.';
      if (rain > 0.7 || (wind && wind.strength > 0.9)) return 'Not in this storm.';
      return laSurfDay(w, wind, rain) < LA_SURF.day[0] + 0.12 ? 'The sea is flat today. No surfing.' : '';
    }
const laSurferHomeward = () => laCalledHome() || Boolean(laLifeNow.errand) || laTrip.abort || (Number.isFinite(state.energy) && state.energy < 12) || Boolean(laSurferNo());

// His whole time on the water, from lying down on the board (ride: laBoardOnWater's) to where he lay down on it
async function laSurfSession(ride, most = 3, t0 = Date.now()) {
      const more = n => n < 1 || (n < most && laJobLeft('la.surf.session', t0) > LA_SURFER.home);   // (a wave at least, then as many as his time allows)
      const S = laSurfer, L = LA_SURFER, inside = laSurferSkill() < L.learns, tally = { rode: 0, fell: 0, missed: 0, longest: 0 };
      const at = laSurfSD(ride.position.x - LA_ORIGIN.x, ride.position.z - LA_ORIGIN.z, {});
      laSurferOn(ride, at.s, at.d, Number.isFinite(ride.userData.yaw) ? ride.userData.yaw : -Math.PI / 2);
      S.view = 'paddle';
      laSurferKeys([0.85, laSurfMirror({ ...LA_SURF_POSES.haul, x: 0.7, y: -0.6 })], [0.5, laSurfMirror({ ...LA_SURF_POSES.push, x: 0.5, y: 0.12, z: -1.1, yaw: -0.4 })], [0.5, 'push'], [0.4, 'lie']);   // (his hands on the deck, his legs up beside it, and only then over its rail)
      await laSurferDo(() => !S.keys);
      state.moodTitle = 'Paddling out'; state.speechBubble = 'Out past where they break. Long, even strokes.';
      const outside = () => laSurferDOf(L.sWait, laSurferOutside());
      for (const [s, d] of inside ? LA_SURF_INSIDE.out : L.out) { if (laSurferHomeward()) break; await laSurferDo(dt => laSurferPaddle(s, d, dt) || laSurferHomeward()); }
      for (let n = 0, tries = 0; more(n) && tries < 8 && !laSurferHomeward(); tries++) {
        if (inside) { const how = await laSurferWhiteWater(n); if (!how) break; tally[how]++; if (how !== 'missed') { n++; gainSkill('surfing', 'surfing', how === 'rode' ? 6 : 4); } continue; }
        // back to the line-up, on the outside of what breaks
        state.moodTitle = 'Paddling to the line-up';
        let pick = null;
        await laSurferDo(dt => {
          const far = Math.hypot(L.sWait - S.s, outside() - S.d); pick = laSurferPick(far / L.paddle + 5.5);
          if (laSurferHomeward() || (far < 12 && pick && pick.T < 22)) return true;
          if (S.mode === 'sit') { laSurferSitting(dt); return false; }
          // (round the outside: he does not paddle through where it breaks)
          const edge = laSurferOutside() - 0.88 * Math.max(0, S.s - L.sWait), out = S.s > L.sWait + 14 && S.d < edge - 4;
          if (out ? laSurferPaddle(S.s - 6, Math.max(S.d + 10, edge), dt) && false : laSurferPaddle(L.sWait, outside(), dt) && !S.keys) { S.mode = 'sit'; state.moodTitle = 'Waiting for a wave'; state.speechBubble = 'Waiting for a set…'; laSurferKeys([0.5, 'push'], [1.3, 'sit']); }
          return false;
        });
        if (!pick || laSurferHomeward()) break;
        const how = await laSurferTakeWave(pick);
        tally[how]++; if (how !== 'missed') n++;
        if (typeof gainSkill === 'function' && how !== 'missed') gainSkill('surfing', 'surfing', how === 'rode' ? 7 : 4);
      }
      // in again, round the waves, to where he lay down
      state.moodTitle = 'Paddling back in'; S.view = 'paddle';
      if (S.mode === 'sit') { S.mode = 'lie'; laSurferKeys([1.1, 'lie']); }
      for (const [s, d] of [[118, inside ? 20 : 48], [at.s, 14], [at.s, at.d]]) if (S.s < s - 4 || d <= 14) await laSurferDo(dt => laSurferPaddle(s, d, dt, d === at.d ? 1.8 : L.paddle));
      // (its nose to the sand: he stands beside it then as he did when he got on, and wades in with it)
      await laSurferDo(dt => { const left = laSurferWrap(Math.PI / 2 - S.yaw); S.yaw += Math.max(-1.1 * dt, Math.min(1.1 * dt, left)); S.v *= Math.exp(-2 * dt); Object.assign(S.pose, laSurfLiePose); laSurferStroke(dt, Math.abs(left) > 0.3 ? 0.3 : 0); return Math.abs(left) < 0.02; });
      // off it on the side and on his feet
      const beside = laSurferKeys([0.4, 'push'], [0.75, laSurfMirror({ ...LA_SURF_POSES.haul, x: 0.62, y: -0.6 })], [0.8, { ...LA_SURF_POSES.beside, x: -keloLongWadeX(ride.userData.board), z: -KELO_WADE.ahead, y: laSurferBedY() - S.P.y }]);   // (up on his hands, his legs over its rail while they hold him, as he got on, then down: he hung in the air over it for half a second; his feet on the ground under him, wherever that is by then. They stood on the water)
      await laSurferDo(() => { beside.y = laSurferBedY() - S.P.y; return !S.keys; });
      S.board = null; S.letGo = true;
      while (S.on) { await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); }
      return tally;
    }

// --- The first days: in the white water near the sand -------------------------------------------------------------------------
// He waits lying on the board inside of where they break, lets a broken one push him in on his belly, and on the next ones stands up on it.
// n: how many he has had today. Gives 'rode', 'fell', 'missed', or '' (called home)
const LA_SURF_INSIDE = { s: 30, out: [[128, 20], [80, 30]] };
// (how far out: where the big ones of the day have been white for a while)
const laSurferInsideD = () => laSurferDOf(LA_SURF_INSIDE.s, Math.max(34, Math.min(60, laSurferOutside() - LA_SURFER.runup - 0.88 * (LA_SURF_INSIDE.s - LA_SURFER.sWait) - 12)));
async function laSurferWhiteWater(n) {
      const S = laSurfer, C = { s: LA_SURF_INSIDE.s, d: laSurferInsideD() }, skill = laSurferSkill(), out = laSurferYaw(0, 1), aim = laSurferYaw(0.12, -1), turn = (to, rate, dt) => { S.yaw += Math.max(-rate * dt, Math.min(rate * dt, laSurferWrap(to - S.yaw))); };
      const go = dt => { const D = laSurferDir(S.yaw, _lsrB); S.s += D.s * S.v * dt; S.d += D.d * S.v * dt; };
      state.moodTitle = 'Paddling out to the white water'; S.view = 'paddle';
      await laSurferDo(dt => laSurferPaddle(C.s, C.d, dt) || laSurferHomeward());
      state.moodTitle = 'Waiting for white water';
      let id = null;
      await laSurferDo(dt => {
        S.v *= Math.exp(-1.2 * dt); turn(out, 0.8, dt); go(dt);
        if (!S.keys) { Object.assign(S.pose, laSurfLiePose); laSurferStroke(dt, S.d < C.d - 2 ? 0.7 : 0); if (S.d < C.d - 2) S.v += (1.6 - S.v) * dt; laSurferDuck(dt); }
        const q = laSurfQ(S.s, S.d), w = laSurfNow.waves.find(v => v.D > q + 15 && v.D < q + 22 && v.H > 0.8 && laSurfBreak(S.s, v.B0, v.kB, v.B1, v.seed) > q + 4); id = w ? w.n : null;
        return id !== null || laSurferHomeward();
      });
      if (id === null) return '';
      const lead = () => { const v = laSurferWave(id); return v ? v.D - laSurfQ(S.s, S.d) : -9; };
      state.moodTitle = 'Paddling for the white water'; state.speechBubble = n ? 'Now standing up!' : 'Here it comes!'; S.view = 'white';
      await laSurferDo(dt => { turn(aim, 1.7, dt); const near = lead() < 9; S.v += ((near ? 2.8 : 0.3) - S.v) * Math.min(1, dt * 1.6); go(dt); Object.assign(S.pose, laSurfLiePose); laSurferStroke(dt, near ? 1 : 0.3); return lead() < 2.6; });
      if (lead() < -1) return 'missed';
      // it has him: just before it until it has run out
      const R = S.ride = { n: id, t: 0, skill, rate: 0 }, stands = n > 0 || skill > 0.05, luck = Math.random();
      if (stands && laSurferForce !== 'ride' && (laSurferForce.startsWith('fall') || luck > 0.4 + 2 * skill)) R.fallAt = 2 + 1.6 * Math.random();
      state.moodTitle = stands ? 'Standing up on the white water' : 'Riding the white water on his belly'; if (!stands) laSurferKeys([0.6, LA_SURF_BELLY]);
      let k = 0, v0 = S.v, how = '', up = false;
      await laSurferDo(dt => {
        const v = laSurferWave(id); R.t += dt; if (!v || R.lost) { how = 'lost'; return true; }
        if (stands && !up && R.t > 0.7 && !S.keys) { up = true; S.mode = 'ride'; laSurferKeys(...LA_SURF_UP); }
        k = Math.min(1, k + dt / 0.6); v0 += (laSurfSpeed(v.D) - v0) * (1 - Math.exp(-3 * dt));
        // (it shakes him to and fro: he keeps it straight as well as he can)
        const wob = (1 - skill) * Math.sin(R.t * 2.1 + luck * 6); turn(aim + 0.16 * wob, 1.2, dt); R.rate = 0.35 * Math.cos(R.t * 2.1 + luck * 6); S.lean = -0.1 * wob; if (up) S.tilt += (-0.12 * wob - S.tilt) * Math.min(1, 5 * dt);
        if (!up) { if (!S.keys) Object.assign(S.pose, stands ? laSurfLiePose : laSurfBellyPose); } else if (!S.keys) { if (S.mode === 'ride' && !R.said) { R.said = true; state.speechBubble = 'I’m up! I’m up!'; } laSurferStance(R, dt); }
        const far = v.D - laSurfQ(S.s, S.d), D = laSurferDir(S.yaw, _lsrB); S.v = Math.max(0.5, (S.v + ((v0 - Math.max(-2, Math.min(2, (2.2 - far) * -1.4)) * k) / Math.max(0.6, -D.d) - S.v) * (1 - Math.exp(-6 * dt)))); go(dt);
        if (R.fallAt && up && !S.keys && R.t > R.fallAt) { how = 'fell'; return true; }
        return S.d < 13;
      });
      S.ride = null; S.lean = 0; R.rode = R.t;
      if (how === 'fell') { await laSurferFall(R); return 'fell'; }
      S.view = 'paddle'; if (!stands) state.speechBubble = 'All the way in! Again!';
      laSurferKeys(...(up ? LA_SURF_DOWN : [[0.6, 'lie']]));
      await laSurferDo(dt => { S.v *= Math.exp(-1.6 * dt); if (S.d > 7) go(dt); if (S.keys && S.keys.length < 3) S.mode = 'lie'; return !S.keys; });
      S.mode = 'lie';
      return how === 'lost' ? 'missed' : 'rode';
    }
// (on his belly, his hands by his chest and his head up)
const LA_SURF_BELLY = { ...LA_SURF_POSES.push, bodyX: -0.32, y: 0.31 }, laSurfBellyPose = laSurfPoseOf(LA_SURF_BELLY);

// --- Without a board: in the white water ------------------------------------------------------------------------------------
// From where he stands in the shallows he swims out to where the waves come in broken, takes one with a few strokes and goes in before it, arms
// ahead; and again. He ends on his feet in the shallows
const LA_BODY_SURF = { s: 46, out: 30, rides: 3 };
const laSurfGlidePose = laSurfPoseOf({ ...LA_SURF_POSES.lie, lArmX: -2.95, rArmX: -2.95, lArmZ: -0.12, rArmZ: 0.12, lElbowX: -0.1, rElbowX: -0.1, headX: -0.95 });
async function laBodySurfSession(t0) {
      const S = laSurfer, C = LA_BODY_SURF, at = laSurfSD(keloGroup.position.x - LA_ORIGIN.x, keloGroup.position.z - LA_ORIGIN.z, {}), tally = { rode: 0 };
      laSurferOn(null, at.s, at.d, laSurferYaw(0, 1)); S.view = 'paddle';
      for (let n = 0; n < C.rides && (n < 1 || laJobLeft('la.surf.session', t0) > 0) && !laSurferHomeward(); n++) {
        state.moodTitle = 'Swimming out through the surf'; state.speechBubble = 'Out to where the waves come in broken.';
        S.mode = 'lie'; laSurferKeys([0.5, { ...LA_SURF_POSES.push, y: -0.1, z: -0.8, pitch: 0.9, hands: 0 }], [0.6, 'lie']);
        await laSurferDo(dt => laSurferPaddle(C.s, C.out, dt, 2.6));
        state.moodTitle = 'Waiting for white water'; state.speechBubble = 'Treading water till a good one comes.';
        const tread = { ...LA_SURF_POSES.tread, x: 0, y: -1.5, z: 0, yaw: 0 }; laSurferKeys([0.9, tread]); S.mode = 'swim';
        let w = null;
        await laSurferDo(dt => {
          S.v *= Math.exp(-2 * dt); if (!S.keys) { const p = S.pose; p.lKneeX = 0.7 + 0.3 * Math.sin(S.t * 5); p.rKneeX = 0.5 - 0.3 * Math.sin(S.t * 5); p.lArmZ = -0.6 - 0.25 * Math.sin(S.t * 3); p.rArmZ = 0.6 + 0.25 * Math.sin(S.t * 3); }
          const q = laSurfQ(S.s, S.d); w = laSurfNow.waves.find(v => v.D > q + 13 && v.D < q + 20 && v.H > 0.8) || null;
          return Boolean(w) || laSurferHomeward();
        });
        if (!w) break;
        const id = w.n; state.moodTitle = 'Bodysurfing at Pacific Beach'; state.speechBubble = 'Here it comes, riding it in!';
        S.mode = 'lie'; laSurferKeys([0.6, 'lie']);
        const aim = laSurferYaw(0.15, -1), ahead = () => { const v = laSurferWave(id); return v ? v.D - laSurfQ(S.s, S.d) : -9; };
        await laSurferDo(dt => { S.yaw += Math.max(-2.4 * dt, Math.min(2.4 * dt, laSurferWrap(aim - S.yaw))); S.v += (2.6 - S.v) * Math.min(1, dt * 1.6); const D = laSurferDir(S.yaw, _lsrB); S.s += D.s * S.v * dt; S.d += D.d * S.v * dt; if (!S.keys) { Object.assign(S.pose, laSurfLiePose); laSurferStroke(dt, 1.25); } return ahead() < 1.6; });
        // it has him: he goes in just before its crest until it has run out
        let lead = ahead(), k = 0, v0 = S.v;
        await laSurferDo(dt => {
          const v = laSurferWave(id); if (!v || lead < -4) return true;
          k = Math.min(1, k + dt / 0.6); v0 += (laSurfSpeed(v.D) - v0) * (1 - Math.exp(-4 * dt));
          Object.assign(S.pose, laSurfGlidePose); S.pose.roll = 0.12 * Math.sin(S.t * 2.6);
          const d0 = S.d; S.d -= v0 * dt; lead = v.D - laSurfQ(S.s, S.d);
          S.d -= Math.max(-2, Math.min(2, (1.6 - lead) * 1.5)) * k * dt; S.v = (d0 - S.d) / dt || 0; S.s += 0.15 * S.v * dt;
          return S.d < 6;
        });
        tally.rode++; if (typeof gainSkill === 'function') gainSkill('surfing', 'surfing', 2);
      }
      // on his feet
      state.moodTitle = 'Standing up in the shallows'; S.mode = 'lie';
      if (S.d > 7) { await laSurferDo(dt => laSurferPaddle(S.s, 5, dt, 2.6)); }
      const up = laSurferKeys([0.5, { ...LA_SURF_POSES.push, y: -0.1, z: -0.8, pitch: 0.8, hands: 0 }], [0.8, { ...LA_SURF_POSES.beside, x: 0, yaw: 0, y: laSurferBedY() - S.P.y }]);
      await laSurferDo(dt => { const D = laSurferDir(S.yaw, _lsrB); S.v *= Math.exp(-3 * dt); S.s += D.s * S.v * dt; S.d += D.d * S.v * dt; up.y = laSurferBedY() - S.P.y; return !S.keys; });
      S.letGo = true;
      while (S.on) { await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); }
      return tally;
    }

// --- The view (js/followcam.js): behind and beside him; on a wave from the shoulder ahead of him, over the water ------------------
const _laSurfV = { yaw: 0, dist: 0, pitch: 0 };
function laSurferView() {
      const S = laSurfer;
      if (!S.on || laTrip.phase === 'home') return null;
      const v = _laSurfV;
      if (S.view === 'ride') { v.yaw = laSurferYaw(0.45, -0.9); v.dist = 9.6; v.pitch = 0.02; }
      else if (S.view === 'fall') { v.yaw = laSurferYaw(0.45, -0.9); v.dist = 9.6; v.pitch = 0.42; }   // (from above: the wave that knocked him off comes in between)
      else if (S.view === 'white') { v.yaw = laSurferYaw(0.6, -0.8); v.dist = 10.5; v.pitch = 0.2; }   // (from the shore, a little from above: the wave behind him is no higher than he is)
      else { v.yaw = S.yaw + Math.PI - 0.7; v.dist = 8; v.pitch = 0.3; }
      return v;
    }
// The lowest the lens may be there: clear of the waves
function laSurferLensFloor(x, z) {
      if (!laSurfer.on) return -Infinity;
      const o = laSurfSD(x - LA_ORIGIN.x, z - LA_ORIGIN.z, {});
      let h = 0; if (o.s > LA_SURF.s0 && o.s < LA_SURF.s1 && o.d > LA_SURF.q0 && o.d < LA_SURF.q1) for (const e of [-1.5, 0, 2.5, 5, 7.5]) h = Math.max(h, laSurferH(o.s, o.d + e));
      return LA_SEA_Y + h + 0.8 + 0.5 * laSurfSmooth(0.4, 1.6, h) * h;   // (a wave that comes over it from behind throws its lip and its spray higher than it stands: the lens was in the white of it)
    }
