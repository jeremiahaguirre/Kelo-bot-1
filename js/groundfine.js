// Kelo-bot-1 — js/groundfine.js
// Loaded after scene.js. The drawn ground follows the counted one wherever earth is moved (BUG-819). The home ground is a mesh of 0.6-unit cells; round it lie the
// Workshop's pass and north yard (northPatch, 1.5 units), the new shore (0.75) and the valley's tiles (3 to 24). A heap, a hole or a graded strip there raised what he
// stands on and not what one saw. Here those meshes take the new ground too, first with lines as close as the home ground's where it was moved: each stays one mesh.
const GROUND_FINE = { cell: 0.6, from: 0.9, snap: 6 };   // (cells wider than `from` are cut; snap: the lines are put in this wide at a time, so that a machine at work does not ask for new ones every metre)
// A ground mesh as a grid: W by H corners, then (a tile) its skirt. null: not such a mesh
function groundGridOf(mesh) {
      const g = mesh && mesh.geometry, p = g && g.attributes && g.attributes.position; if (!p) return null;
      const S = g.userData.siteGrid; if (S) return { g, p, W: S.W, H: S.H, n: S.n, S };
      let W = g.userData.gridW; if (!W) { W = 1; while (W < p.count && p.getZ(W) === p.getZ(0)) W++; g.userData.gridW = W; }
      return { g, p, W, H: p.count / W, n: p.count, S: null };
    }
// The lines of one side, those between lo and hi cut: [at, which cell, how far into it]
function groundGridLines(v, lo, hi) {
      const out = []; let cut = false;
      for (let i = 0; i < v.length - 1; i++) {
        const a = v[i], w = v[i + 1] - a, k = a < hi && v[i + 1] > lo && w > GROUND_FINE.from ? Math.ceil(w / GROUND_FINE.cell - 1e-6) : 1;
        if (k > 1) cut = true;
        for (let j = 0; j < k; j++) out.push([a + w * j / k, i, j / k]);
      }
      out.push([v[v.length - 1], v.length - 2, 1]);
      return { at: out, cut };
    }
// Closer lines through this box. What is drawn stays as it is: each new corner lies on the faces there were
function groundGridRefine(mesh, box) {
      const M = groundGridOf(mesh); if (!M || M.W < 2 || M.H < 2) return false;
      const { g, p, W, H, S } = M, xs = Array.from({ length: W }, (_, q) => p.getX(q)), zs = Array.from({ length: H }, (_, r) => p.getZ(r * W)), s = GROUND_FINE.snap;
      if (box.maxX < xs[0] || box.minX > xs[W - 1] || box.maxZ < zs[0] || box.minZ > zs[H - 1]) return false;
      const X = groundGridLines(xs, Math.floor(box.minX / s) * s, Math.ceil(box.maxX / s) * s), Z = groundGridLines(zs, Math.floor(box.minZ / s) * s, Math.ceil(box.maxZ / s) * s);
      if (!X.cut && !Z.cut) return false;
      const w = X.at.length, h = Z.at.length, n = w * h, border = [];
      if (S) { for (let q = 0; q < w; q++) border.push(q); for (let r = 1; r < h; r++) border.push(r * w + w - 1); for (let q = w - 2; q >= 0; q--) border.push((h - 1) * w + q); for (let r = h - 2; r > 0; r--) border.push(r * w); }
      const total = n + border.length, geo = new THREE.BufferGeometry();
      for (const name of Object.keys(g.attributes)) {
        const A = g.attributes[name], k = A.itemSize, a = A.array, o = new Float32Array(total * k);
        for (let r = 0, i = 0; r < h; r++) for (let q = 0; q < w; q++, i++) {
          const [x, cq, u] = X.at[q], [z, cr, v] = Z.at[r], c = cr * W + cq, near = u + v <= 1, c0 = near ? c : c + W + 1, wb = near ? u : 1 - v, wc = near ? v : 1 - u;   // (a cell's two faces, cut from its far x to its far z)
          for (let j = 0; j < k; j++) { const y0 = a[c0 * k + j]; o[i * k + j] = y0 + (a[(c + 1) * k + j] - y0) * wb + (a[(c + W) * k + j] - y0) * wc; }
          if (name === 'position') { o[i * 3] = x; o[i * 3 + 2] = z; }
          else if (name === 'normal') { const l = Math.hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]) || 1; o[i * 3] /= l; o[i * 3 + 1] /= l; o[i * 3 + 2] /= l; }
        }
        border.forEach((e, j) => { for (let q = 0; q < k; q++) o[(n + j) * k + q] = o[e * k + q] - (name === 'position' && q === 1 ? S.drop : 0); });
        geo.setAttribute(name, new THREE.BufferAttribute(o, k));
      }
      const idx = [];
      for (let r = 0; r < h - 1; r++) for (let q = 0; q < w - 1; q++) { const a = r * w + q, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      for (let j = 0; j < border.length; j++) { const a = border[j], b = border[(j + 1) % border.length], a2 = n + j, b2 = n + (j + 1) % border.length; idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); }
      geo.setIndex(total > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      Object.assign(geo.userData, g.userData, S ? { siteGrid: { ...S, W: w, H: h, n, border, xs: X.at.map(q => q[0]), zs: Z.at.map(q => q[0]) } } : { gridW: w });
      // (beside the box, where only one side's lines are closer, its faces are cut another way: up to 1 cm off. Under the roads again)
      if (typeof roadsCutGround === 'function' && roadsCutGround(geo.attributes.position.array, w, h)) border.forEach((e, j) => geo.attributes.position.setY(n + j, geo.attributes.position.getY(e) - S.drop));
      geo.computeBoundingSphere();
      mesh.geometry = geo; g.dispose();
      return true;
    }
// The slopes of the corners in this box alone (worked out for the whole mesh, the edge that is sunk under the farm's own ground turned dark, BUG-275)
function groundGridSlopes(M, box) {
      const { g, p, W, H, n, S } = M, a = p.array, N = g.attributes.normal; if (!N) return;
      let q0 = W, q1 = -1, r0 = H, r1 = -1;
      for (let q = 0; q < W; q++) if (a[q * 3] >= box.minX && a[q * 3] <= box.maxX) { q0 = Math.min(q0, q); q1 = q; }
      for (let r = 0; r < H; r++) if (a[r * W * 3 + 2] >= box.minZ && a[r * W * 3 + 2] <= box.maxZ) { r0 = Math.min(r0, r); r1 = r; }
      if (q1 < q0 || r1 < r0) return;
      q0 = Math.max(0, q0 - 1); q1 = Math.min(W - 1, q1 + 1); r0 = Math.max(0, r0 - 1); r1 = Math.min(H - 1, r1 + 1);
      const w = q1 - q0 + 1, sum = new Float64Array(w * (r1 - r0 + 1) * 3), v = (i, k) => a[i * 3 + k];
      const face = (i, j, k) => {
        const ux = v(j, 0) - v(i, 0), uy = v(j, 1) - v(i, 1), uz = v(j, 2) - v(i, 2), tx = v(k, 0) - v(i, 0), ty = v(k, 1) - v(i, 1), tz = v(k, 2) - v(i, 2), nx = uy * tz - uz * ty, ny = uz * tx - ux * tz, nz = ux * ty - uy * tx;
        for (const c of [i, j, k]) { const q = c % W, r = (c - q) / W; if (q < q0 || q > q1 || r < r0 || r > r1) continue; const o = ((r - r0) * w + q - q0) * 3; sum[o] += nx; sum[o + 1] += ny; sum[o + 2] += nz; }
      };
      for (let r = Math.max(0, r0 - 1); r <= Math.min(H - 2, r1); r++) for (let q = Math.max(0, q0 - 1); q <= Math.min(W - 2, q1); q++) { const i = r * W + q; face(i, i + W, i + 1); face(i + W, i + W + 1, i + 1); }
      for (let r = r0; r <= r1; r++) for (let q = q0; q <= q1; q++) { const o = ((r - r0) * w + q - q0) * 3, l = Math.hypot(sum[o], sum[o + 1], sum[o + 2]) || 1; N.setXYZ(r * W + q, sum[o] / l, sum[o + 1] / l, sum[o + 2] / l); }
      if (S) S.border.forEach((k, j) => N.setXYZ(n + j, N.getX(k), N.getY(k), N.getZ(k)));
      N.needsUpdate = true;
    }
// Where another mesh of its own is the ground: the farm's, and the quarry's pit, that is redrawn with its own rock (js/quarry.js siteRefreshValley)
function groundNotOurs(x, z) {
      if (typeof farmGroundMesh !== 'undefined' && farmGroundMesh && typeof farmCoverage === 'function') { const C = farmCoverage(); if (x > C.minX && x < C.maxX && z > C.minZ && z < C.maxZ) return true; }
      return typeof SITE !== 'undefined' && SITE.quarry && siteInBox(SITE.quarry, x, z, -8);
    }
// One such mesh takes the ground as it is now round (cx, cz)
function groundGridTake(mesh, cx, cz, radius, tint) {
      const M = groundGridOf(mesh), { g, p, W, H, S } = M, a = p.array, col = g.attributes.color; let n = 0;
      if (cx + radius < a[0] || cx - radius > a[(W - 1) * 3] || cz + radius < a[2] || cz - radius > a[(H - 1) * W * 3 + 2]) return false;
      for (let r = 0; r < H; r++) {
        const z = a[r * W * 3 + 2]; if (Math.abs(z - cz) > radius) continue;
        for (let q = 0; q < W; q++) {
          const i = r * W + q, x = a[i * 3]; if (Math.hypot(x - cx, z - cz) > radius || groundNotOurs(x, z)) continue;
          if (S && S.coarse && (q === 0 || q === W - 1 || r === 0 || r === H - 1)) continue;   // (a coarse tile's edge stays as its neighbours')
          a[i * 3 + 1] = S ? siteTileGround(x, z, S.coarse ? 24 : Math.max(3, S.step)) : getAnalyticalGroundHeight(x, z); n++;
          if (tint && col && tint(x, z)) col.setXYZ(i, tint.c.r, tint.c.g, tint.c.b);
        }
      }
      if (!n) return false;
      const box = { minX: cx - radius - 1.5, maxX: cx + radius + 1.5, minZ: cz - radius - 1.5, maxZ: cz + radius + 1.5 };
      if (typeof roadsCutGround === 'function') roadsCutGround(a, W, H, box);
      if (S) S.border.forEach((k, j) => p.setY(S.n + j, p.getY(k) - S.drop));
      p.needsUpdate = true; if (col) col.needsUpdate = true;
      groundGridSlopes(M, box);
      return true;
    }
// (the north patch, the shore, and the level of each tile that is seen from near by)
function groundPatchMeshes() { return [northPatchMesh, shorePatchMesh].filter(Boolean); }
function groundRefreshBeyond(cx, cz, radius, tint = null) {
      if (islandContains(cx - radius, cz - radius) && islandContains(cx + radius, cz + radius)) return;
      const box = { minX: cx - radius, maxX: cx + radius, minZ: cz - radius, maxZ: cz + radius };
      for (const m of groundPatchMeshes()) { if (!groundNotOurs(cx, cz)) groundGridRefine(m, box); groundGridTake(m, cx, cz, radius, tint); }
      if (inRectXZ(NORTH_PATCH, box.minX, box.minZ) && inRectXZ(NORTH_PATCH, box.maxX, box.maxZ) || inRectXZ(SHORE_PATCH, box.minX, box.minZ) && inRectXZ(SHORE_PATCH, box.maxX, box.maxZ)) return;
      if (siteValleyJob) siteValleyJob.redo = true;   // (a tile being made: once more)
      for (const t of siteValleyTiles) {
        if (t.x1 < box.minX || t.x0 > box.maxX || t.z1 < box.minZ || t.z0 > box.maxZ) continue;
        t.levels.forEach((m, k) => { if (!m) return; if (k === 0 && !groundNotOurs(cx, cz)) groundGridRefine(m, box); groundGridTake(m, cx, cz, radius, tint); });
      }
    }
// A mesh just made (the patches as the game starts, a tile as he comes near): the lines it needs for what was moved there before (his heaps and cuts, his graded roads)
function groundRefineMade(mesh, tile = null) {
      const E = typeof state !== 'undefined' && state && state.worldEdits; if (!Array.isArray(E) || !E.length) return;
      for (const e of E) {
        let c = null;
        if (e.type === 'earth' && Array.isArray(e.d)) { if (e.d.some(v => Math.abs(v) > 3)) c = { x: e.x, z: e.z, r: 6 }; }
        else if (e.type === 'road' && e.grade) c = { x: (e.x + e.toX) / 2, z: (e.z + e.toZ) / 2, r: Math.hypot(e.toX - e.x, e.toZ - e.z) / 2 + 4 };
        if (!c || groundNotOurs(c.x, c.z) || islandContains(c.x - c.r, c.z - c.r) && islandContains(c.x + c.r, c.z + c.r)) continue;
        if (tile && (tile.x1 < c.x - c.r || tile.x0 > c.x + c.r || tile.z1 < c.z - c.r || tile.z0 > c.z + c.r)) continue;
        if (groundGridRefine(mesh, { minX: c.x - c.r, maxX: c.x + c.r, minZ: c.z - c.r, maxZ: c.z + c.r })) groundGridTake(mesh, c.x, c.z, c.r * 1.5);
      }
    }
