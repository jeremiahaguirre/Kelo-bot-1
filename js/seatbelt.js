// Kelo-bot-1 — js/seatbelt.js
// Loaded after js/kelo-cab.js. The belt of the seat he flies in (Jeremiah's view "Inside" showed him flying without): over his shoulder and his lap, put on by his own
// hands before the rotor starts, opened after it is down and before he climbs out.
//   - A vehicle has one when its model says where: the marks belt_reel (where it comes out of the wall), belt_low (its bolt beside the seat) and belt_buckle, and the parts
//     ctl_belt (the strap hanging beside the seat, not worn) and ctl_tongue (tools/blender/vehicles/helicopter.py). Another cab needs no more than those.
//   - Worn, the strap is one band from the reel over his shoulder to the tongue and back over his lap, pulled taut over what he looks like: his body and thighs, in the
//     skin he wears, are cut along the strap (its middle and both its edges) and the band lies on the outside of that, never through it.
//   - His outer hand fetches the tongue beside him and brings it before his belly, his other hand takes it over and pushes it into the buckle (his arms are 0.46 m: neither reaches both).
const SEATBELT = {
  half: 0.037, thick: 0.006, off: 0.008,   // half its width, its thickness, how far it lies off him (units)
  steps: 30,                    // pieces along each of its two stretches
  on: 3.1, off_s: 2.6,          // seconds it takes him
  shares: [0.38, 0.26, 0.14, 0.02, -0.1],   // how far in from his shoulder to his neck it crosses it: the first of these where it is clear of his head (big heads rest on the shoulders: there it goes further out)
  clear: 0.04,   // so far off his head at least: he turns it
  again: 0.5                    // a worn one is laid anew over him so often: he breathes, leans, changes his skin
};
const seatbelt = { id: null, k: 0, way: 0, t: 0, C: null, mesh: null, hold: null, hands: null, busy: false, cut: null, cutAt: -1, tongue: null };
const _sbA = new THREE.Vector3(), _sbB = new THREE.Vector3(), _sbU = new THREE.Vector3(), _sbO = new THREE.Vector3(), _sbN = new THREE.Vector3(), _sbP = new THREE.Vector3(), _sbQ = new THREE.Vector3(), _sbM = new THREE.Matrix4(), _sbI = new THREE.Matrix4();

// The cab he sits in, when it has a belt
function seatbeltCab(id = state.riding) {
      const m = id && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[id] : null, C = m && keloCabOf(m), A = C && C.A;
      return A && A.belt_reel && A.belt_low && A.belt_buckle ? C : null;
    }
const seatbeltWorn = id => seatbelt.id === id && seatbelt.k >= 1;
// (its rotor stands still until he is buckled in, js/vehicles.js; no belt in it: at once)
function seatbeltReady(id) { if (seatbelt.id === id) return !seatbelt.busy && seatbelt.k >= 1; const m = seatbeltCab(id) && vehicleMeshes[id]; return !m || (m.userData.alt || 0) > 0.5; }

// Buckled in, by his own hands; true at once in a seat without a belt, or with it on already
async function seatbeltOn(id = state.riding) { return seatbeltGo(id, 1); }
async function seatbeltOff(id = state.riding) { return seatbelt.id === id && seatbelt.k > 0 ? seatbeltGo(id, -1) : true; }
async function seatbeltGo(id, way) {
      const S = seatbelt, C = seatbeltCab(id); if (!C || (way > 0 && seatbeltWorn(id))) return true;
      if (!seatbeltTake(id, C)) return true;
      S.way = way; S.t = 0; S.busy = true; S.k = way > 0 ? 0 : 1;
      const t0 = driveGameMs(), most = (way > 0 ? SEATBELT.on : SEATBELT.off_s) * 1000 + 3000;
      while (S.busy && S.id === id && state.riding === id && vehFramesRunning() && driveGameMs() - t0 < most) await new Promise(r => setTimeout(r, 50));
      if (S.id === id && S.busy) seatbeltSet(way);
      return true;
    }
function seatbeltSet(way) { const S = seatbelt; S.busy = false; S.k = way > 0 ? 1 : 0; S.way = 0; if (way < 0) seatbeltLetGo(); }
function seatbeltTake(id, C) {
      const S = seatbelt; if (S.id === id && S.C === C && S.mesh && S.mesh.parent) return true;
      seatbeltLetGo();
      const hang = C.model.getObjectByName('vglb:ctl_belt'), tongue = C.model.getObjectByName('vglb:ctl_tongue'); let mat = null;
      if (hang) hang.traverse(o => { if (o.isMesh && !mat) mat = [].concat(o.material)[0]; }); if (!hang || !tongue || !mat) return false;
      const W = C.wrap, at = o => W.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
      W.updateWorldMatrix(true, true);
      const n = (SEATBELT.steps + 1) * 2, g = new THREE.BufferGeometry(), idx = [];
      for (const v of ['position', 'normal']) g.setAttribute(v, new THREE.BufferAttribute(new Float32Array(n * 24), 3).setUsage(THREE.DynamicDrawUsage));
      const uv = new Float32Array(n * 16); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (mat.vertexColors) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 24).fill(1), 3));
      for (let r = 0; r < n; r++) { for (let f = 0; f < 4; f++) for (let e = 0; e < 2; e++) { uv[(r * 8 + f * 2 + e) * 2] = e; uv[(r * 8 + f * 2 + e) * 2 + 1] = r / 4; }
        if (r % (SEATBELT.steps + 1) < SEATBELT.steps) for (let f = 0; f < 4; f++) { const a = r * 8 + f * 2, b = a + 8; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
      g.setIndex(idx);
      const mesh = new THREE.Mesh(g, mat); mesh.name = 'keloSeatbelt'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = true; mesh.userData.solidPass = 'the belt he wears';
      W.add(mesh);
      const hands = ['l', 'r'].map(s => { const o = new THREE.Object3D(); o.name = 'keloSeatbelt:' + s; W.add(o); return o; });
      Object.assign(S, { id, C, mesh, hang, tongue, hands: { l: hands[0], r: hands[1] }, use: { l: false, r: false }, from: null, cut: null, cutAt: -1, k: 0, hold: null });
      S.reel = C.A.belt_reel.clone(); S.low = C.A.belt_low.clone(); S.buckle = C.A.belt_buckle.clone().addScaledVector(C.fwd, C.slid ? C.seatBy || 0 : 0); S.rest = tongue.position.clone(); S.stow = at(tongue);
      // (the tongue's head is the point: its plate's length over the buckle's mouth when it is in)
      S.at = S.stow.clone(); hang.visible = false;
      return true;
    }
function seatbeltLetGo() {
      const S = seatbelt; if (!S.id) return; S.shareOf = null; S.share = undefined;
      if (S.hang) S.hang.visible = true; if (S.tongue && S.rest) S.tongue.position.copy(S.rest);
      if (S.mesh) { if (S.mesh.parent) S.mesh.parent.remove(S.mesh); S.mesh.geometry.dispose(); }
      if (S.hands) for (const s in S.hands) if (S.hands[s].parent) S.hands[s].parent.remove(S.hands[s]);
      Object.assign(S, { id: null, C: null, mesh: null, hang: null, tongue: null, hands: null, use: null, from: null, cut: null, k: 0, way: 0, busy: false, hold: null });
    }

// --- His hands -------------------------------------------------------------------------------------------
// (js/kelo-cab.js asks each frame: a grip of the belt's instead of the stick's; s: 'l' his right hand, as there)
function seatbeltGrip(C, s) { const S = seatbelt; return S.busy && S.C === C && S.use && S.use[s] ? S.hands[s] : null; }
const seatbeltEase = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
// Along a way of points, softly begun and ended
function seatbeltAlong(P, u, out) {
      const e = seatbeltEase(u) * (P.length - 1), i = Math.min(P.length - 2, Math.floor(e)), f = e - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], f2 = f * f, f3 = f2 * f;
      for (const k of ['x', 'y', 'z']) out[k] = 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f3);
      return out;
    }
// Where things are for him: before his belly, where one hand takes it from the other; out beside him, clear of his thigh
function seatbeltSpots() {
      const S = seatbelt, C = S.C, W = C.wrap, inv = _sbI.copy(W.matrixWorld).invert(), get = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv), F = C.fwd, R = C.right;
      const neck = get(keloHead), sh = get(keloLeftArm), hip = get(keloBody), p = (o, f, y, r) => o.clone().addScaledVector(F, f).add(_sbQ.set(0, y, 0)).addScaledVector(R, r), side = Math.sign(sh.clone().sub(hip).dot(R)) || 1;
      return { neck, sh, hip, side, mid: p(hip, 0.42, 0.24, -0.07 * side), out: p(hip, 0.27, 0.16, 0.42 * side), near: p(hip, 0.42, 0.24, 0.22 * side), over: sh.clone().lerp(neck, S.share === undefined ? SEATBELT.shares[0] : S.share).add(new THREE.Vector3(0, 0.05, 0)), lap: p(hip, 0.2, 0.15, 0) };
    }
function seatbeltHands(dt) {
      const S = seatbelt, C = S.C, T = S.spots, on = S.way > 0; S.t += dt; const t = S.t, u = (a, b) => (t - a) / (b - a);
      const grip = s => { const g = C.hand[s]; return g ? C.wrap.worldToLocal(g.getWorldPosition(new THREE.Vector3())) : null; }, put = (s, P, k) => { const o = S.hands[s]; seatbeltAlong(P, k, o.position); o.updateMatrixWorld(true); S.use[s] = true; };
      const g = { l: grip('l') || T.near, r: grip('r') || T.mid };
      if (on) {
        if (t < 0.85) put('l', [g.l, T.out, S.stow], u(0, 0.7)); else if (t < 1.7) put('l', [S.stow, T.out, T.near, T.mid], u(0.85, 1.55)); else if (t < 2.4) put('l', [T.mid, T.near, g.l], u(1.75, 2.4)); else S.use.l = false;
        if (t > 0.9 && t < 1.7) put('r', [g.r, T.mid], u(0.9, 1.55)); else if (t >= 1.7 && t < 2.55) put('r', [T.mid, S.buckle], u(1.75, 2.35)); else if (t >= 2.55 && t < SEATBELT.on) put('r', [S.buckle, g.r], u(2.55, 3.05)); else S.use.r = false;
        S.hold = t < 0.72 ? null : t < 1.7 ? 'l' : t < 2.4 ? 'r' : null; S.k = t < 0.72 ? 0 : t < 2.4 ? 0.02 + 0.96 * seatbeltEase(u(0.85, 1.75)) : 1; S.inIt = t >= 2.4;
        if (t >= SEATBELT.on) seatbeltSet(1);
      } else {
        if (t < 0.6) put('r', [g.r, S.buckle], u(0, 0.5)); else if (t < 1.25) put('r', [S.buckle, T.mid], u(0.65, 1.1)); else if (t < 1.8) put('r', [T.mid, g.r], u(1.3, 1.8)); else S.use.r = false;
        if (t > 0.5 && t < 1.25) put('l', [g.l, T.near, T.mid], u(0.5, 1.1)); else if (t >= 1.25 && t < 2.1) put('l', [T.mid, T.near, T.out, S.stow], u(1.3, 2.0)); else if (t >= 2.1) put('l', [S.stow, T.out, g.l], u(2.1, 2.6)); else S.use.l = false;
        S.hold = t < 0.6 ? null : t < 1.25 ? 'r' : t < 2.05 ? 'l' : null; S.inIt = t < 0.6; S.k = t < 0.6 ? 1 : t < 2.05 ? 0.02 + 0.96 * (1 - seatbeltEase(u(1.2, 2.0))) : 0;
        if (t >= SEATBELT.off_s) seatbeltSet(-1);
      }
    }

// --- The strap over him ----------------------------------------------------------------------------------
// The triangles it may lie on: his trunk, the top of his outer arm and both his thighs, each in its own bone's frame
let seatbeltFig = null;
// The triangles of what one of his bones carries, in that bone's frame, without what hangs on the next joint
function seatbeltTris(bone, near) {
      const joints = new Set([keloHead, keloLeftArm, keloRightArm, keloLeftLeg, keloRightLeg, keloLeftKnee, keloRightKnee, keloLeftElbow, keloRightElbow]), pack = typeof keloSkinRig !== 'undefined' && keloSkinRig && keloSkinRig.pack, v = new THREE.Vector3();
        bone.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(bone.matrixWorld).invert(), out = [];
        const go = o => {
          if (o !== bone && (joints.has(o) || o === pack || o.visible === false)) return;
          const G = o.isMesh && o.geometry, m = G && [].concat(o.material)[0];
          if (G && G.attributes.position && m && !(m.transparent && m.opacity < 0.5) && m.blending !== THREE.AdditiveBlending) {
            const P = G.attributes.position, I = G.index, M = _sbM.multiplyMatrices(inv, o.matrixWorld), a = G.drawRange.start, b = Math.min(I ? I.count : P.count, a + G.drawRange.count), q = [];
            for (let i = a; i + 2 < b; i += 3) {
              q.length = 0; for (let e = 0; e < 3; e++) { const k = I ? I.getX(i + e) : i + e; v.fromBufferAttribute(P, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); v.applyMatrix4(M); q.push(v.x, v.y, v.z); }
              // (his upper arm only round its joint; wings, petals and capes stand off his back and sides: the strap goes under them, on his body)
              if (near ? Math.hypot(q[0], q[1], q[2]) > near : bone === keloBody && (Math.abs(q[0]) > 0.6 || (q[2] < 0 && Math.hypot(q[0], q[2]) > 0.42))) continue; out.push(...q);
            }
          }
          o.children.forEach(go);
        };
        go(bone); return new Float32Array(out);
    }
function seatbeltFigure() {
      const skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : '', F = seatbeltFig; if (F && F.skin === skin && F.body === keloBody && F.n === keloBody.children.length && performance.now() - F.at < 4000) return F.parts;
      const parts = [[keloBody, null], [keloLeftArm, 0.16], [keloLeftLeg, null], [keloRightLeg, null]].map(([bone, near]) => ({ bone, tris: seatbeltTris(bone, near) }));
      seatbeltFig = { skin, body: keloBody, n: keloBody.children.length, at: performance.now(), parts }; return parts;
    }
// A band pulled taut from [0, 0] to [L, 0] round the points, over their upper side: the hull's way from the one to the other. An end that lies inside them (his belly
// hangs over the buckle) is reached from the outermost point on its side
function seatbeltRound(pts, L) {
      const A = [0, 0, -1], B = [L, 0, -1], P = [...pts, A, B].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const half = l => { const H = []; for (const q of l) { while (H.length > 1 && turn(H[H.length - 2], H[H.length - 1], q) >= 0) H.pop(); H.push(q); } return H; };
      // (round with the clock: along the top from the leftmost to the rightmost, back along the bottom)
      const top = half(P), low = half(P.slice().reverse()), R = [...top.slice(0, -1), ...low.slice(0, -1)], n = R.length, a = R.indexOf(A), b = R.indexOf(B), i0 = a < 0 ? 0 : a, i1 = b < 0 ? top.length - 1 : b, H = [];
      for (let i = i0; ; i = (i + 1) % n) { H.push(R[i]); if (i === i1 || H.length > n) break; }
      if (a < 0) H.unshift(A); if (b < 0) H.push(B); return H;
    }
// Where the band from A to B, pulled over the side of `via`, touches him: cut along its middle and both its edges, the outside of that. fresh: the points it lies on are
// looked for in all of him; else those found last time, gone along with his bones. [[s, h]] along the line and out from it
function seatbeltLay(A, B, via, inv, keep, fresh) {
      const U = _sbU.copy(B).sub(A), L = U.length() || 1; U.divideScalar(L); const O = _sbO.copy(via).sub(A); O.addScaledVector(U, -O.dot(U)).normalize(); const N = _sbN.crossVectors(U, O), pts = [];
      const w = SEATBELT.half, add = (x, y, z, trunk) => { const s = x * U.x + y * U.y + z * U.z, h = x * O.x + y * O.y + z * O.z, past = trunk && (seatbelt.inIt || seatbeltPast(seatbelt.at, seatbelt.spots.mid, seatbelt.buckle) > 0.2) ? 0.16 : -0.02;
        // (his trunk also a little past where the band ends: a round belly stands out over the buckle, and the band goes round it, not straight in)
        if (h > 0 && s > -past && s < L + past) { pts.push([s, h + SEATBELT.off, pts.length]); return true; } return false; };
      if (fresh) {
        keep.length = 0; const p = new Float64Array(9);
        for (const { bone, tris } of seatbeltFigure()) {
          const e = _sbM.multiplyMatrices(inv, bone.matrixWorld).elements, T = tris, back = new THREE.Matrix4().copy(_sbM).invert(), d = [0, 0, 0];
          for (let i = 0; i < T.length; i += 9) {
            for (let k = 0; k < 9; k += 3) { const x = T[i + k], y = T[i + k + 1], z = T[i + k + 2]; p[k] = e[0] * x + e[4] * y + e[8] * z + e[12] - A.x; p[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13] - A.y; p[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14] - A.z; d[k / 3] = p[k] * N.x + p[k + 1] * N.y + p[k + 2] * N.z; }
            if ((d[0] > w && d[1] > w && d[2] > w) || (d[0] < -w && d[1] < -w && d[2] < -w)) continue;
            for (let k = 0; k < 3; k++) { const a = k * 3, b = ((k + 1) % 3) * 3, da = d[k], db = d[(k + 1) % 3];
              if (Math.abs(da) <= w && add(p[a], p[a + 1], p[a + 2], bone === keloBody)) keep.push({ bone, back, x: p[a] + A.x, y: p[a + 1] + A.y, z: p[a + 2] + A.z });
              for (const c of [-w, w]) if ((da - c) * (db - c) < 0) { const f = (c - da) / (db - da), x = p[a] + (p[b] - p[a]) * f, y = p[a + 1] + (p[b + 1] - p[a + 1]) * f, z = p[a + 2] + (p[b + 2] - p[a + 2]) * f; if (add(x, y, z, bone === keloBody)) keep.push({ bone, back, x: x + A.x, y: y + A.y, z: z + A.z }); } }
          }
        }
      } else for (const q of keep) { _sbQ.copy(q.at).applyMatrix4(q.bone.matrixWorld).applyMatrix4(inv).sub(A); add(_sbQ.x, _sbQ.y, _sbQ.z, q.bone === keloBody); }
      const H = seatbeltRound(pts, L);
      // (what it lies on, and what is nearly there, is all that is kept)
      if (fresh) { const on = pts.filter(q => H.some((b, i) => { if (!i) return false; const a = H[i - 1], x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y || 1, f = Math.max(0, Math.min(1, ((q[0] - a[0]) * x + (q[1] - a[1]) * y) / l)); return Math.hypot(q[0] - a[0] - x * f, q[1] - a[1] - y * f) < 0.03; })).map(q => keep[q[2]]); keep.length = 0; for (const q of on) keep.push({ bone: q.bone, at: new THREE.Vector3(q.x, q.y, q.z).applyMatrix4(q.back) }); }
      return H;
    }
// How deep the strap would lie in his head's underside when it crosses his shoulder there: the head's surface on the strap's own track that is under it
function seatbeltInHead(H, A, head, inv) {
      const e = _sbM.multiplyMatrices(inv, keloHead.matrixWorld).elements, w = SEATBELT.half, U = _sbU, O = _sbO, N = _sbN, q = new Float64Array(9); let most = 0;
      const at = s => { for (let i = 1; i < H.length; i++) if (s <= H[i][0] && s >= H[i - 1][0]) return H[i - 1][1] + (H[i][1] - H[i - 1][1]) * (s - H[i - 1][0]) / Math.max(1e-6, H[i][0] - H[i - 1][0]); return -Infinity; };
      const is = (s, h) => { const d = at(s) + SEATBELT.clear - h; if (h > 0 && d > most) most = d; };
      for (let i = 0; i < head.length; i += 9) {
        for (let k = 0; k < 9; k += 3) { const x = head[i + k], y = head[i + k + 1], z = head[i + k + 2], a = e[0] * x + e[4] * y + e[8] * z + e[12] - A.x, b = e[1] * x + e[5] * y + e[9] * z + e[13] - A.y, c = e[2] * x + e[6] * y + e[10] * z + e[14] - A.z; q[k] = a * U.x + b * U.y + c * U.z; q[k + 1] = a * O.x + b * O.y + c * O.z; q[k + 2] = a * N.x + b * N.y + c * N.z; }
        if ((q[2] > w && q[5] > w && q[8] > w) || (q[2] < -w && q[5] < -w && q[8] < -w)) continue;
        for (let k = 0; k < 9; k += 3) { const b = (k + 3) % 9, da = q[k + 2], db = q[b + 2]; if (Math.abs(da) <= w) is(q[k], q[k + 1]); for (const c of [-w, w]) if ((da - c) * (db - c) < 0) { const f = (c - da) / (db - da); is(q[k] + (q[b] - q[k]) * f, q[k + 1] + (q[b + 1] - q[k + 1]) * f); } }
      }
      return most;
    }
// Where over his shoulder it goes in the skin he wears, looked for once
function seatbeltShare(inv) {
      const S = seatbelt, head = seatbeltTris(keloHead, null); let best = SEATBELT.shares[0], least = Infinity;
      for (const f of SEATBELT.shares) { S.share = f; const T = S.spots = seatbeltSpots(), H = seatbeltLay(S.reel, S.buckle, T.over, inv, [], true), d = seatbeltInHead(H, S.reel, head, inv); if (d < least - 0.002) { least = d; best = f; } if (d < 0.003) break; }
      S.share = best; S.spots = seatbeltSpots(); return least;
    }
// That way as a band of the mesh: evenly along it, its width across the way it lies, turned to `ends` where it is held
function seatbeltDraw(first, A, H, ends) {
      const G = seatbelt.mesh.geometry, P = G.attributes.position, Nn = G.attributes.normal, n = SEATBELT.steps, U = _sbU.clone(), O = _sbO.clone(), N = _sbN.clone(), w = SEATBELT.half, th = SEATBELT.thick / 2, at = [0]; let L = 0;
      for (let i = 1; i < H.length; i++) at.push(L += Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]));
      const pt = s => { let i = 1; while (i < H.length - 1 && at[i] < s) i++; const f = Math.max(0, Math.min(1, (s - at[i - 1]) / Math.max(1e-6, at[i] - at[i - 1]))); return [H[i - 1][0] + (H[i][0] - H[i - 1][0]) * f, H[i - 1][1] + (H[i][1] - H[i - 1][1]) * f]; };
      const c = new THREE.Vector3(), t = new THREE.Vector3(), x = new THREE.Vector3(), up = new THREE.Vector3();
      for (let k = 0; k <= n; k++) {
        const s = L * k / n, a = pt(s), b = pt(Math.min(L, s + L * 0.012)), e = pt(Math.max(0, s - L * 0.012));
        c.copy(A).addScaledVector(U, a[0]).addScaledVector(O, a[1]); t.copy(U).multiplyScalar(b[0] - e[0]).addScaledVector(O, b[1] - e[1]).normalize(); x.copy(N);
        const far = Math.min(s, L - s) / 0.16; if (far < 1) { const q = s < L / 2 ? ends[0] : ends[1]; if (q) x.lerp(_sbP.copy(q).multiplyScalar(q.dot(N) < 0 ? -1 : 1), 1 - seatbeltEase(far)); }
        x.addScaledVector(t, -x.dot(t)).normalize(); up.crossVectors(x, t).normalize(); if (up.dot(O) < 0) up.negate();
        const v = (first + k) * 8, corner = (i, su, sx, nu, nx) => { P.setXYZ(v + i, c.x + up.x * th * su + x.x * w * sx, c.y + up.y * th * su + x.y * w * sx, c.z + up.z * th * su + x.z * w * sx); Nn.setXYZ(v + i, up.x * nu + x.x * nx, up.y * nu + x.y * nx, up.z * nu + x.z * nx); };
        corner(0, 1, -1, 1, 0); corner(1, 1, 1, 1, 0); corner(2, 1, 1, 0, 1); corner(3, -1, 1, 0, 1); corner(4, -1, 1, -1, 0); corner(5, -1, -1, -1, 0); corner(6, -1, -1, 0, -1); corner(7, 1, -1, 0, -1);
      }
    }
const _sbZ = new THREE.Vector3(0, 0, 1);
function seatbeltPast(p, a, b) { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z; return seatbeltEase(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / (x * x + y * y + z * z || 1)); }
function seatbeltFrame(dt) {
      const S = seatbelt;
      if (!S.id) {
        // (in the air by a way that did not ask for it, a save or a scene set up in the seat: it is on)
        if (!state.riding || !keloGroup || state.ridingMode !== 'air') return;
        const C = seatbeltCab(), u = C && vehicleMeshes[state.riding].userData; if (!C || !(u.alt > 1) || keloCabBoarding() || !seatbeltTake(state.riding, C)) return; S.k = 1; S.inIt = true;
      }
      if (state.riding !== S.id || !S.mesh.parent || seatbeltCab(S.id) !== S.C) { seatbeltLetGo(); return; }
      const W = S.C.wrap; W.updateWorldMatrix(true, true); keloGroup.updateWorldMatrix(true, true); S.spots = seatbeltSpots();
      if (S.busy) { seatbeltHands(dt); if (!S.id) return; } else { S.inIt = true; S.hold = null; }
      const inv = _sbI.copy(W.matrixWorld).invert().clone(), skin = typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt ? keloSkinBuilt.skin : ''; if (S.shareOf !== skin) { S.shareOf = skin; S.inHead = seatbeltShare(inv); S.cut = null; } const T = S.spots;
      // the tongue: in the hand that has it, in the buckle, or hanging
      if (S.inIt) S.at.copy(S.buckle); else if (S.hold) { const h = S.hold === 'l' ? keloLeftHand : keloRightHand; _sbP.set(0, -KELO_PALM, 0).applyMatrix4(h.matrixWorld).applyMatrix4(inv); S.at.lerp(_sbP, 1 - Math.exp(-45 * dt)); } else S.at.copy(S.stow);
      S.tongue.position.copy(S.tongue.parent.worldToLocal(W.localToWorld(_sbP.copy(S.at))));
      const now = performance.now(), fresh = S.busy || !S.cut || now - S.cutAt > SEATBELT.again * 1000; if (!S.cut) S.cut = [[], []]; if (fresh) S.cutAt = now;
      const wide = _sbA.copy(S.reel).lerp(S.at, 0.5).addScaledVector(S.C.right, 0.6 * T.side), over = _sbB.copy(wide).lerp(T.over, S.k), a = over.clone(), b = _sbB.copy(S.at).lerp(S.low, 0.5).addScaledVector(S.C.right, 0.6 * T.side).lerp(T.lap, seatbeltPast(S.at, T.mid, S.buckle)).clone();   // (round his outer hip while his hands have it before him, over his lap as it goes to the buckle)
      const H1 = seatbeltLay(S.reel, S.at, a, inv, S.cut[0], fresh); seatbeltDraw(0, S.reel, H1, [_sbZ, null]);
      const H2 = seatbeltLay(S.at, S.low, b, inv, S.cut[1], fresh); seatbeltDraw(SEATBELT.steps + 1, S.at, H2, [null, null]);
      S.mesh.geometry.attributes.position.needsUpdate = S.mesh.geometry.attributes.normal.needsUpdate = true;
    }
if (typeof keloEveryFrame === 'function') { let ran = null, was = 0; keloEveryFrame(() => { ran = ran || keloClock(); const last = was; was = ran(); seatbeltFrame((was - last) / 1000); }); }
