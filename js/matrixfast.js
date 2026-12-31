// Kelo-bot-1 — js/matrixfast.js
// Where everything stands, the same places for a fraction of the work.
// three.js works out the place of every object anew in every frame, whether it moved or not: some 5700 in the valley, a fifth to a
// quarter of a frame's JavaScript, and more with every thing that is added. Here an object is worked out again only when it was
// moved, turned, resized or hung on something else, or when what it hangs on was; the numbers are the same (tests/matrix-fast.test.js).
// What looks after its own matrix (matrixAutoUpdate off) has moved when that matrix is another; an updateMatrix of its own, or matrixWorldAutoUpdate off, goes the old way.
// window.KELO_MATRIX_PLAIN = true turns it off (for comparisons).
(function () {
  if (typeof THREE === 'undefined' || !THREE.Object3D) return;
  const P = THREE.Object3D.prototype, wholeWorld = P.updateMatrixWorld, wholeUp = P.updateWorldMatrix, local = P.updateMatrix, plain = () => typeof window !== 'undefined' && window.KELO_MATRIX_PLAIN;
  // What is known of an object, all in one place (the objects themselves are of many makes, and asking each for ten things was most
  // of the time): its parts, where it stood (at), the one it hangs on (up), how often that had moved by then (seen), how often it
  // has itself (moved), and the same of its children (kids). own: a class or an object with steps of its own, asked by its own name
  const kept = new WeakMap();
  // (the numbers of one after the other in long rows, 512 to a row: each in a list of its own cost more to fetch than to compare)
  let row = null, free = 5120;
  const Kept = class {
    constructor(o) {
      if (free === 5120) { row = new Float64Array(5120).fill(NaN); free = 0; }
      this.m = null; this.at = row; this.n = free; free += 10;
      this.o = o; this.p = o.position; this.q = o.quaternion; this.s = o.scale; this.children = o.children; this.kids = []; this.up = null; this.seen = -1; this.moved = 0;
      this.own = o.updateMatrix !== P.updateMatrix || Boolean(o.pivot); this.asks = this.own || o.updateMatrixWorld !== P.updateMatrixWorld;
      this.still = o.userData.still === true && !this.asks;
    }
  };
  const know = o => { let K = kept.get(o); if (!K) kept.set(o, K = new Kept(o)); return K; };
  // Brings one object up to date; true when it, or what it hangs on (up), had moved
  const place = (K, force) => {
    const o = K.o, auto = o.matrixAutoUpdate, up = K.up;
    let turn = force;
    if (K.own) { if (auto) o.updateMatrix(); turn = true; } else if (!auto) {
      // (what sets its own matrix, or was set once for good: moved when a number in it is another)
      const e = o.matrix.elements, m = K.m || (K.m = new Float64Array(16).fill(NaN));
      for (let i = 0; i < 16; i++) if (m[i] !== e[i]) { m.set(e); turn = true; break; }
    } else {
      const a = K.at, n = K.n, t = K.p, q = K.q, s = K.s;
      if (a[n] !== t.x || a[n + 1] !== t.y || a[n + 2] !== t.z || a[n + 3] !== q._x || a[n + 4] !== q._y || a[n + 5] !== q._z || a[n + 6] !== q._w || a[n + 7] !== s.x || a[n + 8] !== s.y || a[n + 9] !== s.z) {
        a[n] = t.x; a[n + 1] = t.y; a[n + 2] = t.z; a[n + 3] = q._x; a[n + 4] = q._y; a[n + 5] = q._z; a[n + 6] = q._w; a[n + 7] = s.x; a[n + 8] = s.y; a[n + 9] = s.z;
        local.call(o); turn = true;
      }
    }
    if (!turn && up !== null && K.seen === up.moved) return false;
    if (!turn && up === null && K.moved && !o.matrixWorldNeedsUpdate) return false;
    if (o.matrixWorldAutoUpdate === true) { if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); }
    o.matrixWorldNeedsUpdate = false;
    K.seen = up === null ? -1 : up.moved; K.moved++;
    return true;
  };
  // (what somebody else looks after for as long as it stands: js/vehicleparked.js asks a parked vehicle's parts every frame whether they moved. Said and taken back while it hangs there;
  // taken back, it is looked at in the same frame with all that hangs on it)
  window.keloStandsStill = (o, on) => { const K = know(o); K.still = !K.asks && (on || o.userData.still === true); };
  const hang = (K, up) => { if (K.up !== up) { K.up = up; K.seen = -1; if (up === null) K.moved = 0; } };
  // (in what is hidden and stands still nobody looks for parts that moved: they are brought up to date when it is shown again, whenever
  // one is asked where it is, and every tenth time for whoever only reads its numbers. The hidden thing itself, moved or carried, is
  // up to date with all its parts in every frame. What is hidden for a far camera only is as if it were seen, js/solid.js reads that; but
  // not a room he is nowhere near, userData.rest, js/farminside.js)
  let whole = true, turn = 0;
  const below = (K, f) => {
    const c = K.children, k = K.kids, n = c.length;
    if (k.length > n) k.length = n;
    for (let i = 0; i < n; i++) {
      let C = k[i];
      if (C === undefined || C.o !== c[i]) k[i] = C = know(c[i]);
      if (C.up !== K) hang(C, K);
      // (userData.still, said by whoever made it before it is hung up: it never moves on what it hangs on, so only that is looked at, and it itself every tenth time)
      if (C.still && !whole && !f && C.moved && C.seen === K.moved) continue;
      if (!whole && !f && C.moved && !C.asks && C.seen === K.moved && !C.o.visible && (C.o.userData.solidKept !== true || C.o.userData.rest === true)) { if (place(C, false)) below(C, true); continue; }
      if (C.asks) C.o.updateMatrixWorld(f); else { const g = place(C, f) || f; if (C.children.length) below(C, g); else if (C.kids.length) C.kids.length = 0; }
    }
  };
  // (somebody asks for its matrix in the middle of a frame, while it is turned for a moment: that matrix is of that moment, so it is made anew
  // in the next round even when it is turned back by then. The Wizard's foot stood 22 cm wrong for single frames)
  P.updateMatrix = function () { local.call(this); const K = kept.get(this); if (K !== undefined && !K.own) K.at[K.n] = NaN; };
  P.updateMatrixWorld = function (force) {
    if (plain()) return wholeWorld.call(this, force);
    if (this.isScene === true && this.parent === null && force !== true && typeof keloParkedWatch === 'function') keloParkedWatch();   // (js/vehicleparked.js: what of a parked vehicle has moved in this frame)
    if (this.isScene === true && this === (typeof scene !== 'undefined' ? scene : null) && force !== true && typeof chunkMovedWatch === 'function') chunkMovedWatch();   // (js/chunks.js: what was moved goes out of the shape it is joined in)
    if (this.isScene === true && this === (typeof scene !== 'undefined' ? scene : null) && force !== true && typeof homeRestFrame === 'function') homeRestFrame();   // (js/homerest.js: what nobody sees is not gone through)
    const K = know(this), was = whole; hang(K, this.parent === null ? null : know(this.parent));
    K.children = this.children;   // (in Los Angeles the scene is given a shorter list while it is drawn, js/homeaway.js: with the first one kept, all of home was gone through for nothing)
    whole = force === true || this.parent !== null || this.isScene !== true || ++turn % 10 === 0;
    try { below(K, place(K, force === true) || force === true); } finally { whole = was; }
  };
  P.updateWorldMatrix = function (parents, children, force = false) {
    if (plain()) return wholeUp.call(this, parents, children, force);
    const K = know(this), p = this.parent;
    if (parents === true && p !== null) p.updateWorldMatrix(true, false);
    hang(K, p === null ? null : know(p));
    const f = place(K, force) || force;
    if (children === true) for (let i = 0, c = this.children, l = c.length; i < l; i++) c[i].updateWorldMatrix(false, true, f);
  };
})();
