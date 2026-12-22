// Kelo-bot-1 — js/rayfast.js
// Rays against the drawn world, the same answers for a fraction of the work.
// three.js tries every triangle of a shape whose sphere the ray passes. The camera sends 20 and more rays a frame past everything
// near it (js/explore.js, js/followcam.js), and in the Workshop that was half of a frame's JavaScript (27 of 52 ms).
// Here every 16 triangles in a row have a box round them, every 16 boxes another, and so on: three.js then tries only the
// triangles whose boxes the ray meets, in their own order, so the hits, their order and every number in them stay the same.
// The copies of an instanced shape have a ball each, kept while they stand still.
// Skinned and morphing shapes go the old way. window.KELO_RAY_PLAIN = true turns it off (for comparisons).

const RAY_FAST = { ROW: 16, LEAST: 48 };   // triangles (and boxes) in a row under one box; smaller shapes are tried whole
const rayFastTrees = new WeakMap();        // index or position attribute -> its boxes
const rayFastVersion = a => (a ? (a.isInterleavedBufferAttribute ? a.data.version : a.version) : 0);

// Boxes [x0, y0, z0, x1, y1, z1] of every ROW triangles, then of every ROW boxes, up to a handful
function rayFastBuild(index, pos, tris) {
      const R = RAY_FAST.ROW, levels = [];
      let n = Math.ceil(tris / R), box = new Float64Array(n * 6);
      for (let b = 0; b < n; b++) {
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let i = b * R * 3, e = Math.min(tris, (b + 1) * R) * 3; i < e; i++) {
          const v = index ? index.getX(i) : i, x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        // (a little wider than the triangles: a ray along a face of the box still counts)
        const p = 1e-6 + 1e-6 * Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1), Math.abs(z0), Math.abs(z1));
        box.set([x0 - p, y0 - p, z0 - p, x1 + p, y1 + p, z1 + p], b * 6);
      }
      levels.push(box);
      while (n > R) {
        const m = Math.ceil(n / R), up = new Float64Array(m * 6);
        for (let b = 0; b < m; b++) {
          for (let k = 0; k < 3; k++) { up[b * 6 + k] = Infinity; up[b * 6 + 3 + k] = -Infinity; }
          for (let c = b * R, e = Math.min(n, c + R); c < e; c++) for (let k = 0; k < 3; k++) {
            up[b * 6 + k] = Math.min(up[b * 6 + k], box[c * 6 + k]);
            up[b * 6 + 3 + k] = Math.max(up[b * 6 + 3 + k], box[c * 6 + 3 + k]);
          }
        }
        levels.push(box = up);
        n = m;
      }
      return levels;
    }

const rayFastRange = { start: 0, count: 0 };
const rayFastRay = { ox: 0, oy: 0, oz: 0, ix: 0, iy: 0, iz: 0, t0: 0, t1: 0 };
// Does the ray meet box b between t0 and t1? (a number that is no number, a ray lying in a face, never says no)
function rayFastMeets(box, b) {
      const r = rayFastRay, i = b * 6;
      let t0 = r.t0, t1 = r.t1;
      let a = (box[i] - r.ox) * r.ix, c = (box[i + 3] - r.ox) * r.ix;
      if (a > c) { const s = a; a = c; c = s; }
      if (a > t0) t0 = a; if (c < t1) t1 = c;
      if (t0 > t1) return false;
      a = (box[i + 1] - r.oy) * r.iy; c = (box[i + 4] - r.oy) * r.iy;
      if (a > c) { const s = a; a = c; c = s; }
      if (a > t0) t0 = a; if (c < t1) t1 = c;
      if (t0 > t1) return false;
      a = (box[i + 2] - r.oz) * r.iz; c = (box[i + 5] - r.oz) * r.iz;
      if (a > c) { const s = a; a = c; c = s; }
      if (a > t0) t0 = a; if (c < t1) t1 = c;
      return !(t0 > t1);
    }

(() => {
  if (typeof THREE === 'undefined' || !THREE.Mesh || typeof THREE.Mesh.prototype._computeIntersections !== 'function') return;
  const R = RAY_FAST.ROW, whole = THREE.Mesh.prototype._computeIntersections;
  const runs = [];   // [first triangle, one past the last, ...]
  const walk = (levels, level, from, to, t0, t1) => {
    const box = levels[level], span = R ** (level + 1);
    for (let b = from; b < to; b++) {
      if ((b + 1) * span <= t0 || b * span >= t1 || !rayFastMeets(box, b)) continue;
      if (level) { walk(levels, level - 1, b * R, Math.min(levels[level - 1].length / 6, (b + 1) * R), t0, t1); continue; }
      const s = Math.max(t0, b * R), e = Math.min(t1, (b + 1) * R), n = runs.length;
      if (n && runs[n - 1] === s) runs[n - 1] = e; else runs.push(s, e);
    }
  };
  THREE.Mesh.prototype._computeIntersections = function (raycaster, intersects, ray) {
    const g = this.geometry, index = g.index, pos = g.attributes.position, range = g.drawRange;
    const count = index ? index.count : pos ? pos.count : 0, tris = Math.floor(count / 3);
    if (window.KELO_RAY_PLAIN || tris < RAY_FAST.LEAST || !pos || this.isSkinnedMesh || (g.morphAttributes && g.morphAttributes.position) || range.start % 3) return whole.call(this, raycaster, intersects, ray);
    const key = index || pos, pv = rayFastVersion(pos), iv = rayFastVersion(index);
    let T = rayFastTrees.get(key);
    if (!T || T.pos !== pos || T.pv !== pv || T.iv !== iv || T.count !== count) rayFastTrees.set(key, T = { pos, pv, iv, count, levels: null });
    // (a shape that is new, or changed since the last ray, is tried whole once: one that changes all the time never pays for boxes)
    if (!T.levels) { if (!T.asked) { T.asked = true; return whole.call(this, raycaster, intersects, ray); } T.levels = rayFastBuild(index, pos, tris); }
    // near and far, along the ray in the shape's own measure
    const o = ray.origin, d = ray.direction, m = this.matrixWorld.elements, r = rayFastRay;
    const long = Math.hypot(m[0] * d.x + m[4] * d.y + m[8] * d.z, m[1] * d.x + m[5] * d.y + m[9] * d.z, m[2] * d.x + m[6] * d.y + m[10] * d.z);
    if (!(long > 0)) return whole.call(this, raycaster, intersects, ray);
    r.ox = o.x; r.oy = o.y; r.oz = o.z; r.ix = 1 / d.x; r.iy = 1 / d.y; r.iz = 1 / d.z;
    const slack = 1e-5 * (1 + Math.abs(o.x) + Math.abs(o.y) + Math.abs(o.z));
    r.t0 = Math.max(0, raycaster.near / long * 0.99999 - slack); r.t1 = raycaster.far / long * 1.00001 + slack;
    const t0 = Math.floor(range.start / 3), t1 = Math.min(tris, range.count === Infinity ? tris : Math.ceil((range.start + range.count) / 3));
    runs.length = 0;
    const top = T.levels.length - 1;
    walk(T.levels, top, 0, T.levels[top].length / 6, t0, t1);
    if (!runs.length) return;
    const end = range.start + range.count;
    g.drawRange = rayFastRange;
    try {
      for (let i = 0; i < runs.length; i += 2) {
        rayFastRange.start = runs[i] * 3; rayFastRange.count = Math.min(end, runs[i + 1] * 3) - runs[i] * 3;
        whole.call(this, raycaster, intersects, ray);
      }
    } finally { g.drawRange = range; }
  };

  // Instanced shapes: only the copies whose ball the ray comes near are tried
  const each = THREE.InstancedMesh.prototype.raycast, one = new THREE.Mesh(), local = new THREE.Matrix4(), world = new THREE.Matrix4(), inv = new THREE.Matrix4(), hits = [];
  const near = new THREE.Ray(), ball = new THREE.Sphere(), balls = new WeakMap();
  THREE.InstancedMesh.prototype.raycast = function (raycaster, intersects) {
    const at = this.instanceMatrix, g = this.geometry, n = this.count;
    if (window.KELO_RAY_PLAIN || n < 4 || this.material === undefined || this.morphTexture) return each.call(this, raycaster, intersects);
    if (this.boundingSphere === null) this.computeBoundingSphere();
    ball.copy(this.boundingSphere).applyMatrix4(this.matrixWorld);
    if (raycaster.ray.intersectsSphere(ball) === false) return;
    if (g.boundingSphere === null) g.computeBoundingSphere();
    const S = g.boundingSphere, v = rayFastVersion(at);
    let B = balls.get(this);
    if (!B || B.at !== at || B.v !== v || B.n < n || B.x !== S.center.x || B.y !== S.center.y || B.z !== S.center.z || B.r !== S.radius) {
      // (as with the triangles: copies that move every frame are not measured for a single ray)
      if (!B || B.at !== at || B.v !== v || B.asked === undefined) { balls.set(this, B = { at, v, n: -1, asked: true, x: NaN }); return each.call(this, raycaster, intersects); }
      Object.assign(B, { n, x: S.center.x, y: S.center.y, z: S.center.z, r: S.radius, list: new Float64Array(n * 4) });
      for (let i = 0; i < n; i++) {
        this.getMatrixAt(i, local);
        ball.copy(S).applyMatrix4(local);
        B.list[i * 4] = ball.center.x; B.list[i * 4 + 1] = ball.center.y; B.list[i * 4 + 2] = ball.center.z; B.list[i * 4 + 3] = ball.radius;
      }
    }
    const o = near.copy(raycaster.ray).applyMatrix4(inv.copy(this.matrixWorld).invert()).origin, d = near.direction, m = this.matrixWorld.elements;
    const long = Math.hypot(m[0] * d.x + m[4] * d.y + m[8] * d.z, m[1] * d.x + m[5] * d.y + m[9] * d.z, m[2] * d.x + m[6] * d.y + m[10] * d.z);
    // (a stretched group makes balls into eggs: the old way)
    const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
    if (!(long > 0) || Math.max(sx, sy, sz) > Math.min(sx, sy, sz) * 1.0001) return each.call(this, raycaster, intersects);
    const far = raycaster.far / long, L = B.list;
    one.geometry = g; one.material = this.material;
    for (let i = 0; i < n; i++) {
      const x = L[i * 4] - o.x, y = L[i * 4 + 1] - o.y, z = L[i * 4 + 2] - o.z, r = L[i * 4 + 3] * 1.001 + 1e-4, t = x * d.x + y * d.y + z * d.z;
      if (t < -r || t > far + r || x * x + y * y + z * z - t * t > r * r * 1.0001 + 1e-6 * (t * t)) continue;
      this.getMatrixAt(i, local);
      one.matrixWorld = world.multiplyMatrices(this.matrixWorld, local);
      one.raycast(raycaster, hits);
      for (let k = 0; k < hits.length; k++) { hits[k].instanceId = i; hits[k].object = this; intersects.push(hits[k]); }
      hits.length = 0;
    }
  };
})();
