// js/matrixfast.js: the same places as three.js itself, whatever is moved, hung elsewhere, taken off, asked for by itself or kept by hand
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'matrixfast.js'), 'utf8');
const load = async () => { const T = await import('three'); const { Object3D } = T; if (!Object3D.prototype.updateMatrixWorld.__plain) { const plain = Object3D.prototype.updateMatrixWorld, up = Object3D.prototype.updateWorldMatrix; const w = {}; vm.runInNewContext(src, { THREE: T, window: w, Float64Array }); Object3D.prototype.updateMatrixWorld.__plain = { plain, up, w }; } return T; };
// Every world matrix, worked out from scratch out of positions and turns only
const truth = (T, o, up, out) => { const m = o.matrixAutoUpdate ? new T.Matrix4().compose(o.position, o.quaternion, o.scale) : o.matrix.clone(); const w = up ? new T.Matrix4().multiplyMatrices(up, m) : m; out.set(o, w); o.children.forEach(c => truth(T, c, w, out)); return out; };
const same = (T, root, what) => { for (const [o, w] of truth(T, root, null, new Map())) assert.deepStrictEqual(Array.from(o.matrixWorld.elements), Array.from(w.elements), what); };
test('the same places as three.js, through a thousand random changes', async () => {
  const T = await load(); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, root = new T.Scene(), all = [root], pick = () => all[Math.floor(r() * all.length)], off = [];
  const add = () => { const o = new (r() < 0.2 ? T.PerspectiveCamera : T.Group)(); o.position.set(r(), r(), r()); if (r() < 0.2) { o.matrixAutoUpdate = false; o.updateMatrix(); } pick().add(o); all.push(o); };
  for (let i = 0; i < 60; i++) add();
  const under = (a, b) => { while (b) { if (a === b) return true; b = b.parent; } return false; };
  for (let k = 0; k < 1000; k++) {
    for (let n = 0; n < 1 + r() * 4; n++) {
      const o = pick(), d = r();
      if (d < 0.3) { o.position.x += r(); if (!o.matrixAutoUpdate) o.updateMatrix(); } else if (d < 0.45) { o.rotation.y += r(); if (!o.matrixAutoUpdate) o.updateMatrix(); } else if (d < 0.5) { o.scale.setScalar(0.5 + r()); if (!o.matrixAutoUpdate) o.updateMatrix(); }
      else if (d < 0.6) { const q = pick(); if (o !== root && !under(o, q)) q.add(o); } else if (d < 0.7 && o !== root && o.parent) { off.push([o, o.parent]); o.parent.remove(o); }
      else if (d < 0.8 && off.length) { const [a, p] = off.pop(); if (!under(a, p)) p.add(a); } else if (d < 0.95) o.getWorldPosition(new T.Vector3()); else if (d < 0.97) o.updateMatrix(); else if (!o.matrixAutoUpdate) o.matrix.makeTranslation(r(), 0, 0); else o.updateWorldMatrix(r() < 0.5, true);
    }
    const o = pick(); let q = o; while (q.parent) q = q.parent;
    if (q === root) { o.updateWorldMatrix(true, false); assert.deepStrictEqual(Array.from(o.matrixWorld.elements), Array.from(truth(T, root, null, new Map()).get(o).elements), 'asked for by itself, step ' + k); }
    root.updateMatrixWorld(); same(T, root, 'step ' + k);
  }
});
test('what did not move is not worked out again; a matrix step of its own always is', async () => {
  const T = await load(), root = new T.Scene(), a = new T.Group(), b = new T.Group(), own = new T.Group(); root.add(a); a.add(b); root.add(own); let n = 0; own.updateMatrix = function () { this.position.y = ++n; T.Object3D.prototype.updateMatrix.call(this); };
  root.updateMatrixWorld(); const m = T.Matrix4.prototype, f = m.multiplyMatrices; let c = 0; m.multiplyMatrices = function (...q) { c++; return f.apply(this, q); };
  try { root.updateMatrixWorld(); assert.strictEqual(c, 1, 'only the one with its own step'); assert.strictEqual(own.matrixWorld.elements[13], 2); a.position.x = 3; root.updateMatrixWorld(); assert.strictEqual(c, 4); assert.strictEqual(b.matrixWorld.elements[12], 3); } finally { m.multiplyMatrices = f; }
});
test('what looks after its own matrix is worked out again when that matrix is another, and only then, with what hangs on it', async () => {
  const T = await load(), root = new T.Scene(), up = new T.Group(), a = new T.Group(), b = new T.Group(); root.add(up); up.add(a); a.add(b); a.matrixAutoUpdate = false; a.matrix.makeTranslation(1, 0, 0); b.position.x = 1; root.updateMatrixWorld(); root.updateMatrixWorld();
  const m = T.Matrix4.prototype, f = m.multiplyMatrices; let c = 0; m.multiplyMatrices = function (...q) { c++; return f.apply(this, q); };
  try { for (let i = 0; i < 12; i++) root.updateMatrixWorld(); assert.strictEqual(c, 0, 'nothing moved'); } finally { m.multiplyMatrices = f; }
  a.matrix.elements[12] = 3; root.updateMatrixWorld(); same(T, root, 'a number written into it, unsaid'); assert.strictEqual(b.matrixWorld.elements[12], 4);
  up.position.x = 2; root.updateMatrixWorld(); same(T, root, 'what it hangs on moved'); a.visible = false; a.matrix.elements[12] = 7; root.updateMatrixWorld(); same(T, root, 'hidden');
});
test('hidden things: right when asked, when shown and by the tenth time; new ones and those hidden for a far camera at once', async () => {
  const T = await load(), root = new T.Scene(), a = new T.Group(), b = new T.Group(), far = new T.Group(), x = m => m.matrixWorld.elements[12]; root.add(a, far); a.add(b); a.visible = false; far.visible = false; far.userData.solidKept = true; b.position.x = 1;
  root.updateMatrixWorld(); assert.strictEqual(x(b), 1, 'new');
  a.position.x = 5; far.position.x = 2; root.updateMatrixWorld(); assert.strictEqual(x(b), 6, 'moved while hidden: with all its parts, in the same frame'); assert.strictEqual(x(far), 2);
  b.position.x = 2; let n = 0; do { root.updateMatrixWorld(); n++; } while (x(b) !== 7 && n < 20); assert.ok(n <= 10, 'a part of it by the tenth time'); b.position.x = 1;
  for (let i = 0; i < 12; i++) { a.position.x = i; root.updateMatrixWorld(); assert.strictEqual(b.getWorldPosition(new T.Vector3()).x, i + 1); }
  for (let i = 0; i < 12; i++) { a.visible = false; a.position.x = 20 + i; root.updateMatrixWorld(); a.visible = true; root.updateMatrixWorld(); assert.strictEqual(x(b), 21 + i, 'shown'); }
});
test('asked for its matrix while it is turned for a moment, and turned back: it stands as it is turned, not as it was then', async () => {
  const T = await load(), root = new T.Scene(), a = new T.Group(), b = new T.Group(); root.add(a); a.add(b); b.position.x = 1; root.updateMatrixWorld();
  b.position.x = 9; b.updateMatrix(); b.position.x = 1; a.position.x = 2; root.updateMatrixWorld(); same(T, root, 'its parent moved'); assert.strictEqual(b.matrixWorld.elements[12], 3);
});
test('what says it never moves on its own: it goes along with what it hangs on in the same frame, and is not looked at in between', async () => {
  const T = await load(), root = new T.Scene(), a = new T.Group(), b = new T.Group(), x = () => b.matrixWorld.elements[12]; b.matrixAutoUpdate = false; b.matrix.makeTranslation(1, 0, 0); b.userData.still = true; root.add(a); a.add(b);
  root.updateMatrixWorld(); assert.strictEqual(x(), 1, 'new'); for (let i = 0; i < 25; i++) { a.position.x = i; root.updateMatrixWorld(); assert.strictEqual(x(), i + 1, 'carried'); }
  const c = new T.Group(); c.position.x = 50; root.add(c); c.add(b); root.updateMatrixWorld(); assert.strictEqual(x(), 51, 'hung on something else');
  b.matrix.elements[12] = 3; let n = 0; do { root.updateMatrixWorld(); n++; } while (x() !== 53 && n < 20); assert.ok(n <= 10, 'moved after all: by the tenth time'); b.matrix.elements[12] = 4; assert.strictEqual(b.getWorldPosition(new T.Vector3()).x, 54, 'right when asked');
});
test('the scene is given a shorter list while Los Angeles is drawn (js/homeaway.js): what is not on it is left alone, and right again with the whole list', async () => {
  const T = await load(), root = new T.Scene(), home = new T.Group(), part = new T.Group(), la = new T.Group(); root.add(home, la); home.add(part); root.updateMatrixWorld();
  const all = root.children, m = T.Matrix4.prototype, f = m.multiplyMatrices; let c = 0; m.multiplyMatrices = function (...q) { c++; return f.apply(this, q); };
  try { home.position.x = 3; la.position.x = 5; root.children = [la]; root.updateMatrixWorld(); root.updateMatrixWorld(); assert.strictEqual(c, 1, 'only what is on the list'); assert.strictEqual(la.matrixWorld.elements[12], 5); assert.strictEqual(home.matrixWorld.elements[12], 0); } finally { m.multiplyMatrices = f; root.children = all; }
  root.updateMatrixWorld(); same(T, root, 'home again');
});
