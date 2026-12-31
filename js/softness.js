// Kelo-bot-1 — js/softness.js
// Loaded after surfaces.js. How soft things BEHAVE: a glove, a shirt, a blanket, a coil of rope or a sheet of paper
// bends over the hands that hold it, sags between them and swings a little as he walks; laid down it goes flat again.
// Rigid things stay rigid, and a buckle or a button rides along on the cloth it is sewn to.
// No simulation: the bend is a strip held at its supports (a cantilever: the overhang L of cloth with bending length c
// droops by (L/c)^3 / 6 radians at its tip, levelling off as it hangs straight down; between two hands it sags by
// 5 D^4 / 384 c^3). Its length is kept, so nothing stretches. Only the thing in his hands is worked out, on the
// processor; nothing lying or standing in the world costs anything.
const SOFT = { edge: 0.03, maxVerts: 9000, hand: 0.045, share: 0.55, steps: 40, checkMs: 400 };
const softHeld = { obj: null, parts: null, w: 0, checkAt: 0, stamp: '', key: '', ms: 0 };

// The longest edge of a shape
function softLongest(geo) {
      const p = geo.attributes.position, x = geo.index, n = x ? x.count : p.count, at = i => x ? x.getX(i) : i; let w = 0;
      for (let t = 0; t + 2 < n; t += 3) for (let k = 0; k < 3; k++) { const a = at(t + k), b = at(t + (k + 1) % 3); w = Math.max(w, (p.getX(a) - p.getX(b)) ** 2 + (p.getY(a) - p.getY(b)) ** 2 + (p.getZ(a) - p.getZ(b)) ** 2); }
      return Math.sqrt(w);
    }

// Split every edge longer than `edge` (same rule on both sides of it, so no crack opens when it bends)
function softTessellate(geo, edge, maxVerts = SOFT.maxVerts) {
      if (softLongest(geo) <= edge * 1.5) return geo.clone(); // fine enough as it is
      let g = geo.index ? geo.toNonIndexed() : geo;
      const names = Object.keys(g.attributes), size = names.map(n => g.attributes[n].itemSize), stride = size.reduce((a, b) => a + b, 0), po = size.slice(0, names.indexOf('position')).reduce((a, b) => a + b, 0);
      // (all points one after another in one array, a triangle three numbers: thousands of little arrays took 20 ms of a frame)
      const count = g.attributes.position.count; let V = new Float32Array(Math.max(256, count * 4) * stride), nV = count;
      { let k = 0; const A = names.map(n => g.attributes[n]); for (let i = 0; i < count; i++) for (let q = 0; q < A.length; q++) for (let c = 0; c < size[q]; c++) V[k++] = A[q].getComponent(i, c); }
      let tris = []; for (let i = 0; i + 2 < count; i += 3) tris.push(i, i + 1, i + 2);
      const E2 = edge * edge, long = (a, b) => { a = a * stride + po; b = b * stride + po; const x = V[a] - V[b], y = V[a + 1] - V[b + 1], z = V[a + 2] - V[b + 2]; return x * x + y * y + z * z > E2 ? 1 : 0; };
      const mid = (a, b) => {
        if ((nV + 1) * stride > V.length) { const W = new Float32Array(V.length * 2); W.set(V); V = W; }
        a *= stride; b *= stride; const m = nV * stride; for (let i = 0; i < stride; i++) V[m + i] = (V[a + i] + V[b + i]) / 2; return nV++;
      };
      for (let pass = 0; pass < 7; pass++) {
        const next = []; let split = false;
        for (let i = 0; i < tris.length; i += 3) {
          const a = tris[i], b = tris[i + 1], c = tris[i + 2], ab = long(a, b), bc = long(b, c), ca = long(c, a), n = ab + bc + ca;
          if (!n) { next.push(a, b, c); continue; }
          split = true;
          if (n === 3) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); next.push(a, p, r, p, b, q, r, q, c, p, q, r); continue; }
          // turn it so that ab is split (one), or ab and bc are (two)
          const turn = n === 1 ? (ab ? 0 : bc ? 1 : 2) : (!ca ? 0 : !ab ? 1 : 2), x = turn === 0 ? a : turn === 1 ? b : c, y = turn === 0 ? b : turn === 1 ? c : a, z = turn === 0 ? c : turn === 1 ? a : b;
          const p = mid(x, y);
          if (n === 1) { next.push(x, p, z, p, y, z); continue; }
          const q = mid(y, z); next.push(p, y, q, x, p, q, x, q, z);
        }
        if (next.length > maxVerts) break;
        tris = next; if (!split) break;
      }
      const out = new THREE.BufferGeometry(), n = tris.length; let o = 0;
      names.forEach((name, q) => { const s = size[q], arr = new Float32Array(n * s); let k = 0; for (let i = 0; i < n; i++) { const v = tris[i] * stride + o; for (let c = 0; c < s; c++) arr[k++] = V[v + c]; } out.setAttribute(name, new THREE.BufferAttribute(arr, s)); o += s; });
      return out;
    }

// A steady soft noise, -1..1 (folds and rumples)
function softNoise(x, z, seed = 0) {
      return (Math.sin(x * 1.0 + seed) * Math.cos(z * 1.3 - seed * 0.7) + 0.6 * Math.sin(x * 2.1 - z * 1.7 + seed * 2.3) + 0.4 * Math.sin(z * 3.3 + x * 0.9 + seed)) / 2;
    }

// A piece of cloth or leather lying flat: `outline` ([x, y] points, metres) filled `thick` high in the middle, its edges
// rounded off and its top softly rumpled, as something sewn and folded lies. It keeps the outline's size and stands on y = 0.
function softSheetGeometry(outline, thick, { round = 0.022, rumple = 0.3, wave = 0.09, seed = 1, edge = 0.016 } = {}) {
      const flat = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))));
      const g = softTessellate(flat, edge), p = g.attributes.position, n = p.count; flat.dispose();
      const pos = new Float32Array(n * 6), E = outline.map((a, i) => [a, outline[(i + 1) % outline.length]]);
      const dist = (x, y) => { let b = 1e18, u = 0, w = 0; for (const [q, r] of E) { const dx = r[0] - q[0], dy = r[1] - q[1], t = Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1))), X = x - q[0] - t * dx, Y = y - q[1] - t * dy, d = X * X + Y * Y; if (d < b) { b = d; u = X; w = Y; } } return Math.hypot(u, w); };
      const known = new Map();   // (x -> y -> [top, low]: a point belongs to six triangles, it is worked out once)
      const high = (x, y) => {
        let c = known.get(x); if (!c) known.set(x, c = new Map()); let h = c.get(y); if (h) return h;
        const k = Math.min(1, dist(x, y) / round), f = Math.sqrt(Math.max(0, 1 - (1 - k) * (1 - k)));
        c.set(y, h = [thick * (0.5 + 0.5 * f * (1 - rumple * (0.5 + 0.5 * softNoise(x / wave * 3, y / wave * 3, seed)))), thick * 0.5 * (1 - f)]); return h;
      };
      for (let i = 0; i < n; i++) {
        const x = p.getX(i), y = p.getY(i), [top, low] = high(x, y);
        const a = i * 3, b = (n + (i - i % 3) + (2 - i % 3)) * 3; // the underside, wound the other way
        pos[a] = x; pos[a + 1] = top; pos[a + 2] = -y; pos[b] = x; pos[b + 1] = low; pos[b + 2] = -y;
      }
      const raw = new THREE.BufferGeometry(); raw.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.dispose();
      const out = softWeld(raw); out.computeVertexNormals();
      out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2)); // (real ones: surfaceUVs)
      return out;
    }

// A stuffed thing (a cushion, a pillow, a mattress): a box w x h x d about its middle with its edges rounded off by
// `round` ([x, y, z]) and its top a little uneven; never bigger than the box
function softBoxGeometry(w, h, d, { round = null, rumple = 0.012, wave = 0.5, seed = 1, edge = 0.09 } = {}) {
      const n = v => Math.max(4, Math.min(22, Math.round(v / edge))), g = new THREE.BoxGeometry(w, h, d, n(w), Math.max(4, Math.min(8, n(h))), n(d)), p = g.attributes.position;
      const r = round || [0.3, 0.5, 0.3].map((k, i) => Math.min([w, h, d][i] * k, h * 0.5)), H = [w / 2, h / 2, d / 2], v = [0, 0, 0], q = [0, 0, 0];
      for (let i = 0; i < p.count; i++) {
        v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i); let l = 0;
        for (let k = 0; k < 3; k++) { const lim = H[k] - r[k]; q[k] = Math.max(-lim, Math.min(lim, v[k])); v[k] = (v[k] - q[k]) / (r[k] || 1); l += v[k] * v[k]; }
        l = Math.sqrt(l) || 1; const up = v[1] / l > 0.3 ? rumple * (0.5 + 0.5 * softNoise(p.getX(i) / wave * 3, p.getZ(i) / wave * 3, seed)) : 0;
        p.setXYZ(i, q[0] + v[0] / l * r[0], q[1] + v[1] / l * r[1] - up, q[2] + v[2] / l * r[2]);
      }
      const raw = new THREE.BufferGeometry(); raw.setAttribute('position', g.toNonIndexed().attributes.position); g.dispose();
      const out = softWeld(raw); out.computeVertexNormals(); out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(out.attributes.position.count * 2), 2));
      return out;
    }

// Points on the same spot become one (smooth shading over the whole piece)
function softWeld(geo) {
      const p = geo.attributes.position, map = new Map(), pos = [], idx = [], H = 1 << 17, near = v => v > -H && v < H;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.round(x * 2e4), b = Math.round(y * 2e4), c = Math.round(z * 2e4);
        // (one number for the spot as long as it lies within 6 m, 53 bits hold no more)
        const k = near(a) && near(c) && b > -(1 << 16) && b < 1 << 16 ? ((a + H) * 262144 + c + H) * 131072 + b + 65536 : a + ',' + b + ',' + c; let q = map.get(k);
        if (q === undefined) { q = pos.length / 3; map.set(k, q); pos.push(x, y, z); } idx.push(q);
      }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); out.setIndex(idx); geo.dispose();
      return out;
    }

// How far the tip of an overhang L droops (radians), for a bending length c: a cantilever that ends up hanging down
function softDroop(L, c) {
      const t = Math.pow(Math.max(0, L) / Math.max(1e-4, c), 3) / 6, H = Math.PI / 2 - 0.06;
      return H * Math.tanh(t / H);
    }
// How deep it sags between two hands D apart
function softSag(D, c) { const s = 5 * Math.pow(D, 4) / (384 * Math.pow(Math.max(1e-4, c), 3)); return D * 0.11 * Math.tanh(s / (D * 0.11 || 1)); } // (as much as its slack allows)

// The bend along one direction, as a table: supports a <= b, the strip reaching from lo to hi (all in the thing's own
// units, m metres each). at(u) -> out.u (where that point of the strip is now), out.y (how far it has dropped), out.a
// (how far it is turned). w: 0 flat .. 1 fully bent, swing: an extra lean of the loose ends (radians).
function softCurve(lo, a, b, hi, c, m, w, swing = 0, lies = false) {
      const D = b - a, sag = D > 0 && !lies ? softSag(D * m, c) / m * w : 0, rise = D > 1e-6 ? Math.atan(4 * sag / D) : 0;
      const N = SOFT.steps, side = L => { // one overhang: points along it
        const T = softDroop(L * m, c) * w, P = new Float32Array((N + 1) * 3); let u = 0, y = 0;
        return (sg, sw) => { P[2] = -rise; for (let i = 1; i <= N; i++) { const s = (i - 0.5) / N, q = Math.pow(1 - s, 3), th = T * (1 - q) - rise * q + sg * sw * s * Math.min(1, T); u += Math.cos(th) * L / N; y -= Math.sin(th) * L / N; P[i * 3] = u; P[i * 3 + 1] = y; P[i * 3 + 2] = th; } return P; };
      };
      const R = hi > b ? side(hi - b)(-1, swing * w) : null, Lf = a > lo ? side(a - lo)(1, swing * w) : null;
      const pick = (P, k, o, sg, from) => { const f = Math.min(1, Math.max(0, k)) * N, i = Math.min(N - 1, f | 0), t = f - i; o.u = from + sg * (P[i * 3] * (1 - t) + P[i * 3 + 3] * t); o.y = P[i * 3 + 1] * (1 - t) + P[i * 3 + 4] * t; o.a = sg * (P[i * 3 + 2] * (1 - t) + P[i * 3 + 5] * t); return o; };
      return (u, o) => {
        if (u > b && R) return pick(R, (u - b) / (hi - b), o, 1, b);
        if (u < a && Lf) return pick(Lf, (a - u) / (a - lo), o, -1, a);
        const q = D > 1e-6 ? (2 * (u - a) / D - 1) : 1;
        o.u = u; o.y = -sag * (1 - q * q); o.a = D > 1e-6 ? -Math.atan(4 * sag * q / D) : 0; return o;
      };
    }

const _soM = new THREE.Matrix4(), _soI = new THREE.Matrix4(), _soV = new THREE.Vector3(), _soN = new THREE.Vector3(), _soB = new THREE.Box3(), _soX = { u: 0, y: 0, a: 0 }, _soZ = { u: 0, y: 0, a: 0 };
// What one part is made of bends? (its bending length in metres, or 0)
function softOf(mat) { const S = mat && mat.userData && SURFACES[mat.userData.surfaceKey]; return S && S.soft || 0; }

// What the thing is called (glove leather is the thinnest and most worked there is)
function softName(obj) { return obj.userData.itemName || obj.name || ''; }
// Small soft things are held in one hand, gathered at their middle, and hang from it on both sides (js/animations.js)
// (by its size alone, 0.45 m: it must not change hands while his arms move)
function softInOneHand(obj) { return softBends(obj) && Math.max(keloCarrySize(obj).x, keloCarrySize(obj).z) < 0.72; }

// Does it bend, and how: its parts in its own space, or null when it is rigid
function softLook(obj) {
      if (typeof keloLongKind === 'function' && keloLongKind(obj)) return null;   // (a broom's bristles are soft, its handle is not: js/longtools.js)
      if (obj.userData.hangAt) return null;   // (a packed bag hangs by its loop and swings, js/animations.js: it is not draped over his hands)
      if (/baseball glove|fielding glove|ball glove|\bmitt\b/i.test(softName(obj))) return null;   // (thick stiff leather, laced and stuffed: it keeps its shape)
      const parts = [], glove = /\b(gloves?|mittens?|gauntlets?)\b/i.test(softName(obj)); let soft = 0, all = 0, cSum = 0;
      obj.updateMatrixWorld(true); _soI.copy(obj.matrixWorld).invert(); _soB.makeEmpty();
      const m = Math.abs(obj.getWorldScale(_soV).x) / 1.6 || 1;
      obj.traverse(o => {
        if (!o.isMesh || !o.visible || o.isSkinnedMesh || o.isInstancedMesh || (o.userData && o.userData.isLabel) || !o.geometry.attributes.position) return;
        const M = new THREE.Matrix4().multiplyMatrices(_soI, o.matrixWorld), g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
        const b = g.boundingBox.clone().applyMatrix4(M), s = b.getSize(new THREE.Vector3()), A = s.x * s.y + s.y * s.z + s.z * s.x, c = softOf(Array.isArray(o.material) ? o.material[0] : o.material) || (glove ? SURFACES.leather.soft : 0); // (a glove's piping and stitching bend with it)
        all += A; if (c) { soft += A; cSum += c * A; } _soB.union(b);
        parts.push({ mesh: o, M, c, box: b });
      });
      // (a hard part as large as the thing itself, two ways at least: a frame, a case. It bends nowhere: a 3D printer hung over his right hand like a rag)
      { const T = _soB.getSize(new THREE.Vector3()); if (parts.some(p => { const s = p.box.getSize(_soV); return !p.c && ['x', 'y', 'z'].filter(k => s[k] > 0.6 * T[k] && s[k] * m > 0.12).length > 1; })) return null; }
      if (!soft || soft < all * SOFT.share) return null;
      const size = _soB.getSize(new THREE.Vector3()), thick = Math.min(size.x, size.y, size.z) * m;
      // (a shaped thing, sewn and stuffed, is stiffer than a flat one: a boot stands, a shirt or an empty glove doesn't)
      const c = cSum / soft * (1 + Math.pow(thick / 0.12, 3)) * (glove ? 0.62 : 1), box = _soB.clone();
      if (softDroop(Math.max(size.x, size.z) * m * 0.6, c) < 0.03) return null;
      return { parts, size, m, c, box, glove, thick };
    }
// Whether it bends in his hands (userData.soft only says that some part of it could, js/surfaces.js: for its four rubber feet a 3D printer hung over his right
// hand like a rag). Looked at once, as soon as its real model is there
function softBends(obj) {
      const u = obj.userData; if (!u.soft || u.realModelPending) return Boolean(u.soft);
      if (u.bends === undefined) u.bends = Boolean(softLook(obj));
      return u.bends;
    }
// Get a thing ready to bend: its parts in its own space, cut finely enough. Null when it is rigid. Its shapes are its own
// copies while it is held; softRelease puts the originals back.
function softPrepare(obj) {
      const L = softLook(obj); if (!L) return null; const { parts, size, m, c, box, glove, thick } = L;
      const cap = SOFT.maxVerts / parts.filter(p => p.c).length;
      parts.forEach(p => {
        const o = p.mesh; p.orig = o.geometry; p.shared = o.userData.sharedGeometry; p.inv = p.M.clone().invert(); p.culled = o.frustumCulled;
        const k = Math.cbrt(Math.abs(p.M.determinant())) || 1, g = p.c ? softTessellate(p.orig, Math.max(SOFT.edge / m, Math.max(size.x, size.y, size.z) / 30) / k, Math.max(p.orig.index ? p.orig.index.count : 0, cap)) : p.orig.clone();
        if (!g.attributes.normal) g.computeVertexNormals();
        const P = g.attributes.position, N = g.attributes.normal, n = P.count; p.p = new Float32Array(n * 3); p.n = new Float32Array(n * 3);
        const nm = new THREE.Matrix3().getNormalMatrix(p.M);
        for (let i = 0; i < n; i++) { _soV.fromBufferAttribute(P, i).applyMatrix4(p.M).toArray(p.p, i * 3); _soN.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(p.n, i * 3); }
        p.nInv = new THREE.Matrix3().getNormalMatrix(p.inv); p.centre = p.box.getCenter(new THREE.Vector3());
        P.setUsage(THREE.DynamicDrawUsage); N.setUsage(THREE.DynamicDrawUsage);
        g.userData = {}; p.geo = g; o.geometry = g; o.userData.sharedGeometry = false; o.frustumCulled = false;
      });
      // slide: the layers of a folded stack slide over each other instead of stretching the outer ones
      return { parts, box, c, m, slide: Math.min(1, (glove ? 0.006 : 0.02) / Math.max(1e-4, thick)), y0: box.min.y + (box.max.y - box.min.y) * 0.5 };
    }

function softRelease(S) {
      if (!S) return;
      S.parts.forEach(p => { const o = p.mesh; if (o.geometry === p.geo) { p.geo.dispose(); o.geometry = p.orig; if (p.shared) o.userData.sharedGeometry = true; else delete o.userData.sharedGeometry; o.frustumCulled = p.culled; } });
    }

// Bend it: held at x from ax to bx and at z0 (a palm wide), w of the way, its ends swinging by sx, sz radians
function softBend(S, ax, bx, z0, w, sx = 0, sz = 0, hz = 0) {
      const B = S.box, h = hz || SOFT.hand / S.m, cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
      const a = cl(ax, B.min.x, B.max.x), b = Math.max(a, cl(bx, B.min.x, B.max.x)), za = cl(z0 - h, B.min.z, B.max.z), zb = Math.max(za, cl(z0 + h, B.min.z, B.max.z));
      // The two bends are added, not turned into each other: along its threads both ways nothing stretches, it only shears
      // on the bias, as woven cloth does. (The longer way hangs freely, the other way follows part of it.)
      const ox = Math.max(B.max.x - b, a - B.min.x), oz = Math.max(B.max.z - zb, za - B.min.z), kx = ox >= oz ? 1 : 0.6, kz = ox >= oz ? 0.6 : 1;
      const X = softCurve(B.min.x, a, b, B.max.x, S.c, S.m, w * kx, sx), Z = softCurve(B.min.z, za, zb, B.max.z, S.c, S.m, w * kz, sz), y0 = S.y0, sl = S.slide;
      const place = (x, y, z, out) => { // where a point of it goes; leaves the two angles in _soX.a, _soZ.a
        Z(z, _soZ); X(x, _soX); const q = y - y0, cz1 = Math.cos(_soZ.a);
        return out.set(_soX.u + q * cz1 * sl * Math.sin(_soX.a), y0 + _soX.y + _soZ.y + q * cz1 * Math.cos(_soX.a), _soZ.u + q * sl * Math.sin(_soZ.a));
      };
      const turn = (x, y, z, out) => { const cz = Math.cos(_soZ.a), sz1 = Math.sin(_soZ.a), y1 = y * cz - z * sz1, z1 = z * cz + y * sz1, cx = Math.cos(_soX.a), sx1 = Math.sin(_soX.a); return out.set(x * cx + y1 * sx1, y1 * cx - x * sx1, z1); };
      for (const p of S.parts) {
        const P = p.geo.attributes.position, N = p.geo.attributes.normal, n = P.count, C = p.centre; let cx = 0, cy = 0, cz = 0;
        if (!p.c) { place(C.x, C.y, C.z, _soV); cx = _soV.x; cy = _soV.y; cz = _soV.z; }
        for (let i = 0; i < n; i++) {
          const x = p.p[i * 3], y = p.p[i * 3 + 1], z = p.p[i * 3 + 2];
          if (p.c) place(x, y, z, _soV); else { turn(x - C.x, y - C.y, z - C.z, _soV); _soV.x += cx; _soV.y += cy; _soV.z += cz; }
          turn(p.n[i * 3], p.n[i * 3 + 1], p.n[i * 3 + 2], _soN).applyMatrix3(p.nInv).normalize();
          _soV.applyMatrix4(p.inv); P.setXYZ(i, _soV.x, _soV.y, _soV.z); N.setXYZ(i, _soN.x, _soN.y, _soN.z);
        }
        P.needsUpdate = N.needsUpdate = true;
      }
      return S;
    }

const _soL = new THREE.Vector3(), _soR = new THREE.Vector3(), _soQ = new THREE.Quaternion();
// Every frame at the end of his pose (js/animations.js): what he holds, takes up or sets down bends as it should
function softFrame(dt) {
      const H = softHeld, hand = typeof keloHand !== 'undefined' ? keloHand : null, D = hand && hand.down, U = hand && hand.up;
      const obj = D ? D.obj : carriedObject, now = performance.now();
      if (H.obj !== obj) { softRelease(H.S); H.obj = obj; H.S = null; H.w = 0; H.stamp = ''; H.checkAt = 0; H.swing = 0; H.key = ''; }
      if (!obj || obj.parent !== keloGroup) { if (H.S) { softRelease(H.S); H.S = null; H.stamp = ''; H.checkAt = 0; H.w = 0; } return; }
      if (now >= H.checkAt) { // (a real model may take the drawn one's place while he holds it)
        H.checkAt = now + SOFT.checkMs; let stamp = ''; obj.traverse(o => { if (o.isMesh && o.visible) stamp += o.id + (o.material && o.material.userData && o.material.userData.surfaceKey || '') + ','; });
        if (stamp !== H.stamp) { softRelease(H.S); H.stamp = stamp; H.key = ''; H.S = softPrepare(obj); }
      }
      if (!H.S) return;
      // it settles over his hands in a third of a second, and flattens again on the way down
      const down = D ? 1 - smoothstep((D.t - (D.contact - 0.32)) / 0.32) : 1, up = U && U.obj === obj ? smoothstep(U.k) : 1;
      H.w += ((D ? 0 : 1) - H.w) * Math.min(1, dt * 7); const w = D ? Math.min(H.w || 0, down) : Math.min(H.w, up);
      // swing: the loose ends lag behind his steps
      const walk = state.isWalking ? 1 : 0; H.swing = (H.swing || 0) + (walk - (H.swing || 0)) * Math.min(1, dt * 3);
      const t = clock.elapsedTime, sz = H.swing > 0.01 ? H.swing * (0.1 + 0.13 * Math.sin(t * 9.5 - 0.9)) : 0, sx = H.swing > 0.01 ? H.swing * 0.09 * Math.sin(t * 4.75 - 0.6) : 0;
      keloPalmLocal(keloLeftHand, _soL); keloPalmLocal(keloRightHand, _soR);
      const gap = _soL.distanceTo(_soR), one = (typeof keloClip !== 'undefined' && keloClip.hand === 'r') || (typeof keloCarrySize === 'function' && (Math.max(keloCarrySize(obj).x, keloCarrySize(obj).z) < gap * 0.7 || softInOneHand(obj)));
      _soQ.copy(obj.quaternion).invert(); const k = 1 / (obj.scale.x || 1);
      _soL.sub(obj.position).applyQuaternion(_soQ).multiplyScalar(k); _soR.sub(obj.position).applyQuaternion(_soQ).multiplyScalar(k);
      const hw = SOFT.hand / H.S.m, a = one ? _soR.x - hw : Math.min(_soL.x, _soR.x), b = one ? _soR.x + hw : Math.max(_soL.x, _soR.x), z = one ? _soR.z : (_soL.z + _soR.z) / 2,
        across = !one && obj.userData.carryTurn ? Math.abs(_soL.z - _soR.z) / 2 : 0;   // (turned across him: his palms are along its own z)
      const key = [across * 400 | 0, a * 400 | 0, b * 400 | 0, z * 400 | 0, w * 250 | 0, sx * 250 | 0, sz * 250 | 0].join();
      if (key === H.key) return; // (standing still: nothing to do)
      H.key = key; const t0 = performance.now(); softBend(H.S, across ? (a + b) / 2 - hw : a, across ? (a + b) / 2 + hw : b, z, w, sx, sz, across); H.ms = performance.now() - t0;
    }

// For anything that is not in his hands (a strap, a tarp over a beam, a glove on a hook): the same bend once, on a shape of
// your own. `geo` lies along x with y up, in metres; it lies on something from a to b and hangs down beyond; c a bending length or a SURFACES key.
function softBentGeometry(geo, a, b, c, w = 1) {
      const g = softTessellate(geo, SOFT.edge), P = g.attributes.position, N = g.attributes.normal; g.computeBoundingBox();
      const B = g.boundingBox, X = softCurve(B.min.x, a, b, B.max.x, typeof c === 'string' ? SURFACES[c].soft : c, 1, w, 0, true), y0 = (B.min.y + B.max.y) / 2;
      for (let i = 0; i < P.count; i++) {
        X(P.getX(i), _soX); const q = P.getY(i) - y0, s = Math.sin(_soX.a), co = Math.cos(_soX.a); P.setXY(i, _soX.u + q * s, y0 + _soX.y + q * co);
        if (N) { const nx = N.getX(i), ny = N.getY(i); N.setXY(i, nx * co + ny * s, ny * co - nx * s); }
      }
      g.boundingBox = null; g.boundingSphere = null; return g;
    }
