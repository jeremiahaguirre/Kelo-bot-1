// Kelo-bot-1 — js/softrest.js
// Loaded after softness.js. Soft things GIVE under him: the mattress, the quilt, the pillow and the sofa cushions sink
// where he lies or sits, the cloth is drawn down around him, and it all comes slowly back when he gets up.
// How: over a small grid the lowest points of his own body (the shape that is drawn) are pressed into the cloth, and
// cloth under tension slopes away from there. Each layer moves down by as much, less toward its underside. His pose
// is looked at ten times a second while he lies down or gets up, and now and then while he rests; nobody near, nothing worked out.
// The shapes are copies made when he lies down; when he is gone and they are back up, the originals return (so the
// joined draws of js/picturebatch.js take them in again).
const SOFT_REST = { cell: 0.07, slope: 0.86, rise: 0.11, sink: 0.9, everyMs: 100, calmMs: 700, far: 45, skin: 0.004 };
const softRests = [];                 // places that give: { on(), parts, ... }
const _srV = new THREE.Vector3(), _srM = new THREE.Matrix4(), _srI = new THREE.Matrix4(), _srBody = [];
let softRestLast = 0, softRestMs = 0;

// A place: its cloth meshes (all standing in `root`, lowest layer first), when he is on it, and `thick`: how far down
// from its top it gives at all (units).
function softRestPlace(name, root, meshes, thick, on) {
      const P = { name, root, meshes, thick, on, live: null };
      meshes.forEach(o => { o.userData.gives = name; }); // (js/perf.js leaves it its own shape; js/picturebatch.js still joins it while it rests)
      softRests.push(P); return P;
    }

function softRestBegin(P) {
      P.root.updateMatrixWorld(true); _srI.copy(P.root.matrixWorld).invert();
      const box = new THREE.Box3(), parts = P.meshes.filter(o => o.parent && o.geometry.attributes.position).map(o => {
        const M = new THREE.Matrix4().multiplyMatrices(_srI, o.matrixWorld), k = Math.cbrt(Math.abs(M.determinant())) || 1, g = softTessellate(o.geometry, SOFT_REST.cell * 1.3 / k), p = /* (a coarse shape cut finely enough to dent) */ g.attributes.position, n = g.attributes.normal, N3 = new THREE.Matrix3().getNormalMatrix(M);
        const at = new Float32Array(p.count * 3), nn = new Float32Array(p.count * 3); let lo = 1e9, hi = -1e9;
        for (let i = 0; i < p.count; i++) { _srV.fromBufferAttribute(p, i).applyMatrix4(M); _srV.toArray(at, i * 3); box.expandByPoint(_srV); lo = Math.min(lo, _srV.y); hi = Math.max(hi, _srV.y); _srV.fromBufferAttribute(n, i).applyMatrix3(N3).normalize().toArray(nn, i * 3); }
        p.setUsage(THREE.DynamicDrawUsage); n.setUsage(THREE.DynamicDrawUsage); g.userData = {};
        return { o, orig: o.geometry, geo: g, at, nn, lo, hi, inv: M.clone().invert(), nInv: new THREE.Matrix3().getNormalMatrix(M.clone().invert()) };
      });
      if (!parts.length) return null;
      const c = SOFT_REST.cell, nx = Math.ceil((box.max.x - box.min.x) / c) + 3, nz = Math.ceil((box.max.z - box.min.z) / c) + 3, N = nx * nz;
      const L = { parts, x0: box.min.x - c, z0: box.min.z - c, nx, nz, top: new Float32Array(N).fill(-1e9), low: new Float32Array(N), want: new Float32Array(N), d: new Float32Array(N), key: 0, lookAt: 0, still: 0, y1: box.max.y, y0: box.min.y };
      parts.forEach(q => { // the cloth's own top in every cell
        const I = q.geo.index, n = I ? I.count : q.geo.attributes.position.count, idx = I ? I.array : null;
        softRestCells(L, q.at, idx, n, (k, y) => { if (y > L.top[k]) L.top[k] = y; });
        q.o.geometry = q.geo;
      });
      return L;
    }

// Every grid cell a set of triangles covers, with its height there (sampled no wider than half a cell)
function softRestCells(L, P, idx, n, put) {
      const c = SOFT_REST.cell, h = c * 0.6, { x0, z0, nx, nz } = L;
      const at = (x, y, z) => { const i = Math.round((x - x0) / c), j = Math.round((z - z0) / c); if (i >= 0 && j >= 0 && i < nx && j < nz) put(j * nx + i, y); };
      for (let t = 0; t + 2 < n; t += 3) {
        const a = (idx ? idx[t] : t) * 3, b = (idx ? idx[t + 1] : t + 1) * 3, d = (idx ? idx[t + 2] : t + 2) * 3;
        const ax = P[a], ay = P[a + 1], az = P[a + 2], ux = P[b] - ax, uy = P[b + 1] - ay, uz = P[b + 2] - az, vx = P[d] - ax, vy = P[d + 1] - ay, vz = P[d + 2] - az;
        const s = Math.min(24, Math.ceil(Math.max(Math.abs(ux), Math.abs(uz), Math.abs(vx), Math.abs(vz), Math.abs(ux - vx), Math.abs(uz - vz)) / h)) || 1;
        for (let i = 0; i <= s; i++) for (let j = 0; i + j <= s; j++) { const u = i / s, v = j / s; at(ax + ux * u + vx * v, ay + uy * u + vy * v, az + uz * u + vz * v); }
      }
    }

// His own drawn shape, in the space of the place, as deep as it reaches into the grid
const softRestShapes = new WeakMap();
function softRestBody(P, L) {
      L.low.fill(1e9); keloGroup.updateMatrixWorld(true); _srI.copy(P.root.matrixWorld).invert(); let sig = 0;
      const see = o => {
        if (!o.visible) return;
        if (o.isMesh && !o.isInstancedMesh && o.geometry.attributes.position && !(o.material && (o.material.transparent || o.material.visible === false))) {
          const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
          _srM.multiplyMatrices(_srI, o.matrixWorld); _srV.copy(g.boundingSphere.center).applyMatrix4(_srM); const r = g.boundingSphere.radius * _srM.getMaxScaleOnAxis();
          if (_srV.y - r < L.y1 + 0.05 && _srV.y + r > L.y0 && _srV.x + r > L.x0 && _srV.z + r > L.z0 && _srV.x - r < L.x0 + L.nx * SOFT_REST.cell && _srV.z - r < L.z0 + L.nz * SOFT_REST.cell) {
            const p = g.attributes.position, e = _srM.elements; let B = softRestShapes.get(g); if (!B || B.length < p.count * 3) softRestShapes.set(g, B = new Float32Array(p.count * 3));
            for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); B[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; B[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; B[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
            softRestCells(L, B, g.index ? g.index.array : null, g.index ? g.index.count : p.count, (k, y) => { if (y < L.low[k]) L.low[k] = y; });
            sig += e[12] * 3.1 + e[13] * 7.7 + e[14] * 5.3 + e[0] + e[5] * 1.7 + e[9] * 2.3;
          }
        }
        for (const q of o.children) see(q);
      };
      see(keloGroup); return sig;
    }

// How far down the cloth goes in every cell: at least to his underside, sloping back up from there
function softRestWant(P, L) {
      const { nx, nz, top, low, want } = L, N = nx * nz, most = P.thick * SOFT_REST.sink, k = SOFT_REST.slope;
      for (let i = 0; i < N; i++) { const d = top[i] - low[i] + SOFT_REST.skin; want[i] = top[i] < -1e8 || d <= 0 || d > P.thick * 1.7 ? 0 : Math.min(most, d); } // (deeper than that: it is beside him, a backrest, not under him)
      const hard = L.hard || (L.hard = new Float32Array(N)); hard.set(want);
      for (let pass = 0; pass < 7; pass++) for (let j = 1; j < nz - 1; j++) for (let i0 = 1; i0 < nx - 1; i0++) {
        const i = pass & 1 ? (nz - 1 - j) * nx + nx - 1 - i0 : j * nx + i0;
        want[i] = Math.max(hard[i], k * (want[i - 1] + want[i + 1] + want[i - nx] + want[i + nx]) / 4);
      }
    }

function softRestDraw(P, L) {
      const c = SOFT_REST.cell, { nx, nz, x0, z0, d } = L;
      for (const q of L.parts) {
        const A = q.at, NN = q.nn, p = q.geo.attributes.position, n = q.geo.attributes.normal, soft = 1 / Math.max(0.02, Math.min(P.thick, q.hi - q.lo));
        for (let i = 0; i < p.count; i++) {
          const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], fx = Math.max(0, Math.min(nx - 1.001, (x - x0) / c)), fz = Math.max(0, Math.min(nz - 1.001, (z - z0) / c)), i0 = fx | 0, j0 = fz | 0, u = fx - i0, v = fz - j0, k = j0 * nx + i0;
          const a = d[k], b = d[k + 1], e = d[k + nx], f = d[k + nx + 1], D = (a * (1 - u) + b * u) * (1 - v) + (e * (1 - u) + f * u) * v;
          // the lowest layer stays put underneath and is squeezed; what lies on it goes down with it
          const w = q === L.parts[0] ? Math.max(0, Math.min(1, (y - q.lo) * soft)) : 1;
          let X = NN[i * 3], Y = NN[i * 3 + 1], Z = NN[i * 3 + 2];
          if (D > 1e-5) { X += Y * w * ((b - a) * (1 - v) + (f - e) * v) / c; Z += Y * w * ((e - a) * (1 - u) + (f - b) * u) / c; }
          _srV.set(x, y - D * w, z).applyMatrix4(q.inv); p.setXYZ(i, _srV.x, _srV.y, _srV.z);
          _srV.set(X, Y, Z).applyMatrix3(q.nInv).normalize(); n.setXYZ(i, _srV.x, _srV.y, _srV.z);
        }
        p.needsUpdate = n.needsUpdate = true;
      }
    }

function softRestEnd(P) {
      const L = P.live; if (!L) return;
      L.parts.forEach(q => { if (q.o.geometry === q.geo) q.o.geometry = q.orig; q.geo.dispose(); });
      P.live = null;
    }

// The seat of whatever he drives: its cushion gives under him the same way while he sits there (its Blender seat, by the
// name of its material: js/vehiclesurfaces.js)
const softRide = { id: null, place: null, tries: 0, at: 0 };
function softRideSeat(now) {
      const id = typeof state !== 'undefined' && state.riding || null, R = softRide;
      if (id !== R.id) { if (R.place) { softRestEnd(R.place); softRests.splice(softRests.indexOf(R.place), 1); } R.id = id; R.place = null; R.tries = 0; R.at = 0; }
      if (!id || R.place || R.tries > 20 || now < R.at) return;
      R.at = now + 500; R.tries++; const m = typeof vehicleMeshes !== 'undefined' && vehicleMeshes[id], seats = []; if (!m) return;
      m.traverse(o => { if (o.isMesh && o.userData.vglb && /^(seat|seat_cloth|saddle|seat_pad)$/.test(o.material && o.material.name || '')) seats.push(o); });
      if (!seats.length) return;
      R.place = softRestPlace('ride', m, seats, seats.some(o => o.material.name === 'saddle') ? 0.03 : 0.16, () => state.riding === id && Boolean(keloClip.cur) && keloClip.cur.phase !== 'out');
      seats.forEach(o => { delete o.userData.gives; });
    }

// Every frame, after his pose is final (js/animations.js)
function softRestFrame(dt) {
      if (!keloGroup) return;
      const now = performance.now(); softRideSeat(now); if (!softRests.length) return;
      for (const P of softRests) {
        const on = P.on();
        if (!on && !P.live) continue;
        P.root.getWorldPosition(_srV); if (typeof camera !== 'undefined' && camera && camera.position.distanceTo(_srV) > SOFT_REST.far) { softRestEnd(P); continue; }
        if (!P.live && !(P.live = softRestBegin(P))) continue;
        const L = P.live, t0 = now;
        if (on ? now >= L.lookAt : L.key !== 'off') {
          L.lookAt = now + (keloClip.cur && keloClip.cur.phase === 'loop' && typeof L.key === 'number' ? SOFT_REST.calmMs : SOFT_REST.everyMs);
          if (on) { const s = softRestBody(P, L); if (Math.abs(s - L.key) > 0.03 || typeof L.key !== 'number') { softRestWant(P, L); L.key = s; L.still = 0; } }
          else { L.want.fill(0); L.key = 'off'; L.still = 0; }
        }
        if (L.still) continue;
        // down at once under his weight, back up slowly
        let move = 0, high = 0; const up = SOFT_REST.rise * dt, down = Math.min(1, dt * 14);
        for (let i = 0; i < L.d.length; i++) { const e = L.want[i] - L.d[i]; if (e) { const s = e > 0 ? (e < 5e-4 ? e : e * down) : Math.max(e, -up - L.d[i] * dt * 2); L.d[i] += s; move = Math.max(move, Math.abs(e - s)); } high = Math.max(high, L.d[i]); }
        softRestDraw(P, L); if (move < 5e-4) L.still = 1;
        softRestMs = performance.now() - t0;
        if (!on && high < 1e-3) softRestEnd(P);
      }
    }
