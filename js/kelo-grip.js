// His fist closes by itself on whatever a step sends his hand to (BUG-744). Loaded after js/kelo-ik.js, whose keloApplyReach asks here for every hand a step
// gave no grip of its own (gl, gr, or setKeloReach's opts.grip: a flat hand on a sheet, wiping, waving, pushing with his palms: 0.12 or so).
//
// It looks at the faces within a hand's breadth of the point his hand is sent to, once as the hand is on its way and again when that point has left the
// place, some of the tree and a few thousand triangles a frame. A handle has faces all round and they all stand square to one direction: that is the way it runs. From that:
//   a bar (a handle, a rail, a spoon, a gun's neck): shut as far as its thickness lets him, the wrist turned so that it runs through his fist, and his palm
//     on it when the step's point is a little beside it;
//   a knob: shut round it;
//   a sheet, a wall, a big box, nothing at all: his hand stays as it is.
const KELO_GRAB = { near: 0.075 * 1.6, reach: 0.05 * 1.6, tris: 6000, nodes: 700, again: 0.7, moved: 0.06 * 1.6, wide: 0.09 * 1.6, ramp: 5 };
const keloGrab = { L: keloGrabNew(), R: keloGrabNew() };
function keloGrabNew() { return { fn: null, root: null, kind: '', g: null, axis: new THREE.Vector3(), mid: new THREE.Vector3(), at: new THREE.Vector3(), own: false, k: 0, wait: 0, job: null, out: { g: 0, axis: null, w: 0, shift: null }, axisW: new THREE.Vector3(), shift: new THREE.Vector3() }; }
const _grP = new THREE.Vector3(), _grA = new THREE.Vector3(), _grB = new THREE.Vector3(), _grC = new THREE.Vector3(), _grN = new THREE.Vector3(), _grQ = new THREE.Vector3(), _grU = new THREE.Vector3(), _grV = new THREE.Vector3(),
  _grM = new THREE.Matrix4(), _grI = new THREE.Matrix4(), _grT = new THREE.Triangle();

// The meshes with a face perhaps within a hand's breadth of p, some of the tree a frame (all of town in one frame was 3 to 7 ms): J.todo is what is left to look
// through, J.list what was found. By the ball round a mesh first, then by its box, in its own frame. True when it has been through all of it
function keloGrabMeshes(J, p) {
      const T = J.todo, R = KELO_GRAB.near * 1.5; let left = KELO_GRAB.nodes;
      while (T.length && left-- > 0) {
        const o = T.pop(); if (!o.visible || o === keloGroup || o.userData.noGrab) continue;
        const C = o.children; for (let i = 0; i < C.length; i++) T.push(C[i]);
        const G = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !G || !G.attributes.position) continue;
        if (!G.boundingSphere) G.computeBoundingSphere();
        const S = G.boundingSphere, r = S.radius * o.matrixWorld.getMaxScaleOnAxis() + R; if (_grP.copy(S.center).applyMatrix4(o.matrixWorld).distanceToSquared(p) > r * r) continue;
        const M = o.material; if (M && (M.visible === false || M.colorWrite === false || M.transparent && M.opacity < 0.25)) continue;
        if (!G.boundingBox) G.computeBoundingBox();
        const B = G.boundingBox; keloGrabLocal(o.matrixWorld, p, R);
        if (_grL.x + _grR.x < B.min.x || _grL.x - _grR.x > B.max.x || _grL.y + _grR.y < B.min.y || _grL.y - _grR.y > B.max.y || _grL.z + _grR.z < B.min.z || _grL.z - _grR.z > B.max.z) continue;
        J.list.push(o);
      }
      return !T.length;
    }
// p in a mesh's own frame (_grL), and how far a ball of R round it goes along each of that frame's axes (_grR)
const _grL = new THREE.Vector3(), _grR = new THREE.Vector3(), _grW = new THREE.Matrix4();
function keloGrabLocal(M, p, R) {
      const e = _grW.copy(M).invert().elements; _grL.copy(p).applyMatrix4(_grW);
      _grR.set(Math.hypot(e[0], e[4], e[8]), Math.hypot(e[1], e[5], e[9]), Math.hypot(e[2], e[6], e[10])).multiplyScalar(R);
    }
// What he holds: a tool of his, or the thing in his hands
function keloGrabOwn() {
      const t = typeof keloHeldTool !== 'undefined' && keloHeldTool.obj, c = typeof carriedObject !== 'undefined' && carriedObject;
      return t && t.parent && t.visible ? t : c && c.parent && c.visible ? c : null;
    }
function keloGrabStart(S, root, p) {
      return { root, todo: root === scene ? scene.children.slice() : [root], list: [], m: 0, t: 0, xx: 0, yy: 0, zz: 0, xy: 0, xz: 0, yz: 0, area: 0, n: new THREE.Vector3(), pts: [] };
    }
// Some more triangles of it; true when it has seen them all. p: where his hand goes now, in the world
function keloGrabStep(J, p) {
      if (J.todo.length && !keloGrabMeshes(J, p)) return false;
      let left = KELO_GRAB.tris; const R = KELO_GRAB.near;
      _grI.copy(J.root.matrixWorld).invert();
      while (J.m < J.list.length && left > 0) {
        const o = J.list[J.m], P = o.geometry.attributes.position, I = o.geometry.index, N = Math.floor((I ? I.count : P.count) / 3), E = o.matrixWorld;
        // (which triangles are near is told from the bare numbers in the mesh's own frame; only those few go into the world)
        const D = P.isInterleavedBufferAttribute, A = D ? P.data.array : P.array, st = D ? P.data.stride : P.itemSize, q = D ? P.offset : 0, X = I && I.array;
        keloGrabLocal(E, p, R); const n = P.normalized ? 1 / keloGrabMost(A) : 1, x0 = (_grL.x - _grR.x) / n, x1 = (_grL.x + _grR.x) / n, y0 = (_grL.y - _grR.y) / n, y1 = (_grL.y + _grR.y) / n, z0 = (_grL.z - _grR.z) / n, z1 = (_grL.z + _grR.z) / n;
        for (; J.t < N && left > 0; J.t++, left--) {
          const i = J.t * 3, a = X ? X[i] : i, b = X ? X[i + 1] : i + 1, c = X ? X[i + 2] : i + 2, ia = a * st + q, ib = b * st + q, ic = c * st + q;
          const ax = A[ia], bx = A[ib], cx = A[ic]; if (ax < x0 && bx < x0 && cx < x0 || ax > x1 && bx > x1 && cx > x1) continue;
          const ay = A[ia + 1], by = A[ib + 1], cy = A[ic + 1]; if (ay < y0 && by < y0 && cy < y0 || ay > y1 && by > y1 && cy > y1) continue;
          const az = A[ia + 2], bz = A[ib + 2], cz = A[ic + 2]; if (az < z0 && bz < z0 && cz < z0 || az > z1 && bz > z1 && cz > z1) continue;
          _grA.fromBufferAttribute(P, a).applyMatrix4(E); _grB.fromBufferAttribute(P, b).applyMatrix4(E); _grC.fromBufferAttribute(P, c).applyMatrix4(E);
          _grT.set(_grA, _grB, _grC); _grT.closestPointToPoint(p, _grQ);
          const d2 = _grQ.distanceToSquared(p); if (d2 > R * R) continue;
          _grN.subVectors(_grB, _grA).cross(_grV.subVectors(_grC, _grA)); const l = _grN.length(); if (l < 1e-9) continue;
          const w = Math.min(l / 2, Math.PI * (R * R - d2)); _grN.divideScalar(l);
          // (kept in the thing's own frame: it moves with his hand while this goes on)
          _grN.transformDirection(_grI); J.xx += w * _grN.x * _grN.x; J.yy += w * _grN.y * _grN.y; J.zz += w * _grN.z * _grN.z; J.xy += w * _grN.x * _grN.y; J.xz += w * _grN.x * _grN.z; J.yz += w * _grN.y * _grN.z; J.n.addScaledVector(_grN, w); J.area += w;
          if (J.pts.length < 3 * 400) { _grQ.applyMatrix4(_grI); J.pts.push(_grQ.x, _grQ.y, _grQ.z); }
        }
        if (J.t >= N) { J.m++; J.t = 0; }
      }
      return J.m >= J.list.length;
    }
const keloGrabMost = A => (A instanceof Int16Array ? 32767 : A instanceof Uint16Array ? 65535 : A instanceof Int8Array ? 127 : A instanceof Uint8Array ? 255 : 1);
// The least and the greatest direction of the faces' normals (their covariance's eigenvectors, by turns in each plane)
function keloGrabAxes(J) {
      const A = [[J.xx, J.xy, J.xz], [J.xy, J.yy, J.yz], [J.xz, J.yz, J.zz]], V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      for (let r = 0; r < 12; r++) for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
        if (Math.abs(A[p][q]) < 1e-12) continue;
        const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < 3; k++) { const a = A[k][p], b = A[k][q]; A[k][p] = c * a - s * b; A[k][q] = s * a + c * b; }
        for (let k = 0; k < 3; k++) { const a = A[p][k], b = A[q][k]; A[p][k] = c * a - s * b; A[q][k] = s * a + c * b; }
        for (let k = 0; k < 3; k++) { const a = V[k][p], b = V[k][q]; V[k][p] = c * a - s * b; V[k][q] = s * a + c * b; }
      }
      return [0, 1, 2].map(i => ({ e: A[i][i] / (J.area || 1), v: new THREE.Vector3(V[0][i], V[1][i], V[2][i]) })).sort((a, b) => a.e - b.e);
    }
// What it is: { kind: 'bar', g, axis, mid } | { kind: 'knob', g } | { kind: '' }; axis and mid in the root's own frame
function keloGrabWhat(J) {
      if (J.area < 1e-5 || J.pts.length < 9) return { kind: '' };
      const E = keloGrabAxes(J), side = J.n.length() / J.area, s = J.root.matrixWorld.getMaxScaleOnAxis(), span = v => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < J.pts.length; i += 3) { const d = J.pts[i] * v.x + J.pts[i + 1] * v.y + J.pts[i + 2] * v.z; if (d < lo) lo = d; if (d > hi) hi = d; } return [lo, hi]; };
      if (side > 0.5 || E[1].e < 0.07) return { kind: '' };   // (faces on one side of it only, or a sheet)
      const a = span(E[1].v), b = span(E[2].v), thick = Math.max(a[1] - a[0], b[1] - b[0]) * s;
      if (thick > KELO_GRAB.wide) return { kind: '' };
      const g = Math.max(0.5, Math.min(0.9, 0.98 - thick / 1.6 * 100 * 0.055));
      if (E[0].e > 0.2) return { kind: 'knob', g: Math.min(g, 0.7) };
      return { kind: 'bar', g, thick, axis: E[0].v, mid: new THREE.Vector3().addScaledVector(E[1].v, (a[0] + a[1]) / 2).addScaledVector(E[2].v, (b[0] + b[1]) / 2) };
    }
// Every frame, for a hand on its way to p (the world) by the step fn: null, or { g: how far it shuts, w: how much of that by now, axis: the way the handle
// runs in the world or null, shift: from p to the handle's middle, or null }
function keloGrabFor(side, fn, p, dt, w) {
      const S = keloGrab[side]; S.wait -= dt;
      if (S.fn !== fn) { S.fn = fn; S.wait = Math.min(S.wait, 0.12); }
      const gone = !S.root || S.root !== scene && !S.root.parent;
      if (!gone) _grU.copy(S.at).applyMatrix4(S.root.matrixWorld);
      const left = gone || _grU.distanceTo(p) > KELO_GRAB.moved * (S.kind === 'bar' ? 1.6 : 1);
      if (S.job) {
        if (S.job.root !== scene && !S.job.root.parent) S.job = null;
        else if (keloGrabStep(S.job, p)) {
          const J = S.job, W = keloGrabWhat(J); S.job = null;
          // (nothing to hold at his own thing: perhaps a handle of the world's there)
          if (!W.kind && J.root !== scene) S.job = keloGrabStart(scene, scene, p);
          else keloGrabTake(S, J.root, W, p);
        }
      } else if (left && S.wait <= 0 && w > 0.15) { S.job = keloGrabStart(S, keloGrabOwn() || scene, p); S.wait = KELO_GRAB.again; }
      const on = S.kind && !left; S.k += ((on ? 1 : 0) - S.k) * (1 - Math.exp(-KELO_GRAB.ramp * dt)); if (S.k < 0.01 || gone) { if (!on) S.k = 0; return null; }
      const O = S.out; O.g = S.g; O.w = S.k; O.axis = O.shift = null;
      if (S.kind === 'bar') {
        const fist = S.own && S.root.userData.inFist; if (!fist) O.axis = S.axisW.copy(S.axis).transformDirection(S.root.matrixWorld);
        // (what goes where his hands go is not run after)
        if (!S.own && O.axis) { _grU.copy(S.mid).applyMatrix4(S.root.matrixWorld).sub(p); _grU.addScaledVector(O.axis, -_grU.dot(O.axis)); if (_grU.length() < KELO_GRAB.reach) O.shift = S.shift.copy(_grU); }
      }
      return O;
    }
function keloGrabTake(S, root, W, p) {
      S.root = root; S.kind = W.kind; S.g = W.g === undefined ? S.g : W.g; S.at.copy(p).applyMatrix4(_grM.copy(root.matrixWorld).invert());
      S.own = false; for (let o = root; o; o = o.parent) if (o === keloGroup) S.own = true;
      if (W.kind !== 'bar') return;
      S.axis.copy(W.axis);
      // (spans run from the root's own origin: its middle along the bar is where his hand is)
      S.mid.copy(W.mid).addScaledVector(W.axis, S.at.dot(W.axis));
    }
