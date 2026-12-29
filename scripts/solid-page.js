// In the game's page: does his DRAWN body stand in something that is DRAWN? Loaded by scripts/solid-check.cjs.
// Nothing here reads the game's own lists of what is solid (worldObstacles, wsObstacles): it measures triangles.
//   body    a capsule along his trunk (hips to shoulders, as thick as his waist) and one along each thigh and shin, at the
//           places his joints are drawn this frame. From 0.35 u over his soles up: what is lower he steps over. Not his
//           head, feet, nor what he carries.
//   arms    forearms and hands while he walks, a number of their own (S.arms), never in the seconds of his body.
//   (not what is painted on a surface: soft shadows, marks, pools of light)
//   things  every mesh drawn and every copy of an instanced one, by its own triangles (a tree of boxes per shape).
// window.__solid: { hits, frames, ... }; __solid.frame(ms) once after every frame.
(() => {
  // (a part as it is made, not as the camera has faded it: js/vehiclesolid.js vsOwnMat. Faded to 4 % it counted as air here)
  const ownMat = o => { const f = typeof fcamFades !== 'undefined' && fcamFades.get(o), m = f && o.material === f.copy ? f.own : o.material; return Array.isArray(m) ? m[0] : m; };
  const S = window.__solid = { hits: new Map(), climbLog: [], frames: 0, walked: 0, tol: (window.__solidTol || 3) * 0.016, veh: new Map(), step: '', skipNames: {}, cost: 0 };
  // There: drawn, or not drawn only because the camera is far off (userData.solidKept, set by who hides it for that; js/solid.js solidThere asks the same). The two
  // northern halls' equipment, the farm past 420 u, a shop's roof in LA: nobody counted a touch in them while the lens was elsewhere. (keloStandIn: a second copy, never drawn)
  const there = o => o.visible || (o.userData.solidKept === true && o.userData.keloStandIn !== true);
  const U = 1.6, FOOT = 0.35, R_TRUNK = 0.18, R_THIGH = 0.09, R_SHIN = 0.06, R_ARM = 0.055;
  // --- a tree of boxes over a shape's triangles
  const trees = new WeakMap();
  function build(tri) {   // tri: Float32Array, 9 numbers a triangle
    const n = tri.length / 9, idx = new Uint32Array(n), c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { idx[i] = i; for (let k = 0; k < 3; k++) c[i * 3 + k] = (tri[i * 9 + k] + tri[i * 9 + 3 + k] + tri[i * 9 + 6 + k]) / 3; }
    const box = [], node = [];   // node: [left, right] or [-1 - from, count]
    const make = (a, b) => {
      const me = node.length / 2; node.push(0, 0);
      let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
      for (let i = a; i < b; i++) for (let j = 0, o = idx[i] * 9; j < 9; j += 3) { const x = tri[o + j], y = tri[o + j + 1], z = tri[o + j + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      box.push(x0, y0, z0, x1, y1, z1);
      if (b - a <= 8) { node[me * 2] = -1 - a; node[me * 2 + 1] = b - a; return me; }
      const ax = x1 - x0 > y1 - y0 ? (x1 - x0 > z1 - z0 ? 0 : 2) : (y1 - y0 > z1 - z0 ? 1 : 2);
      idx.subarray(a, b).sort((p, q) => c[p * 3 + ax] - c[q * 3 + ax]);
      const m = (a + b) >> 1, l = make(a, m), r = make(m, b);
      node[me * 2] = l; node[me * 2 + 1] = r; return me;
    };
    if (n) make(0, n);
    return { tri, idx, box: Float32Array.from(box), node: Int32Array.from(node), n };
  }
  function triangles(geo, m) {   // (m: a Matrix4 the points are put through first)
    const p = geo.attributes.position, ix = geo.index, from = geo.drawRange.start || 0, all = ix ? ix.count : p.count, cnt = Math.min(all - from, geo.drawRange.count);
    const n = Math.floor(cnt / 3), out = new Float32Array(n * 9), v = new THREE.Vector3();
    for (let i = 0; i < n * 3; i++) { v.fromBufferAttribute(p, ix ? ix.getX(from + i) : from + i); if (m) v.applyMatrix4(m); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
    return out;
  }
  function treeOf(geo) { const p = geo.attributes.position, ver = (p.version || 0) + ':' + (geo.index ? geo.index.version : 0) + ':' + geo.drawRange.start + ':' + geo.drawRange.count; let t = trees.get(geo); if (!t || t.ver !== ver) { t = build(triangles(geo)); t.ver = ver; trees.set(geo, t); } return t; }
  // --- distance from a segment to a triangle (squared), and the ray count for "inside"
  const d3 = (a, b, c) => a * a + b * b + c * c;
  function segSeg(p, q, a, b) {   // p-q, a-b as arrays; squared distance
    const d1x = q[0] - p[0], d1y = q[1] - p[1], d1z = q[2] - p[2], d2x = b[0] - a[0], d2y = b[1] - a[1], d2z = b[2] - a[2], rx = p[0] - a[0], ry = p[1] - a[1], rz = p[2] - a[2];
    const A = d3(d1x, d1y, d1z), E = d3(d2x, d2y, d2z), F = d2x * rx + d2y * ry + d2z * rz, C = d1x * rx + d1y * ry + d1z * rz, cl = v => (v < 0 ? 0 : v > 1 ? 1 : v);
    let s, t;
    if (A < 1e-12) { s = 0; t = E < 1e-12 ? 0 : cl(F / E); } else if (E < 1e-12) { t = 0; s = cl(-C / A); } else {
      const B = d1x * d2x + d1y * d2y + d1z * d2z, den = A * E - B * B; s = den > 1e-12 ? cl((B * F - C * E) / den) : 0; t = (B * s + F) / E;
      if (t < 0) { t = 0; s = cl(-C / A); } else if (t > 1) { t = 1; s = cl((B - C) / A); }
    }
    return d3(rx + d1x * s - d2x * t, ry + d1y * s - d2y * t, rz + d1z * s - d2z * t);
  }
  function ptTri(p, a, b, c) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], nn = d3(...n);
    if (nn < 1e-18) return Infinity;
    const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], cr = (u, w) => (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2];
    const v = cr(ap, ac) / nn, w = cr(ab, ap) / nn;
    if (v < 0 || w < 0 || v + w > 1) return Infinity;   // (its edges answer then)
    const h = ap[0] * n[0] + ap[1] * n[1] + ap[2] * n[2]; return h * h / nn;
  }
  function segHitsTri(p, q, a, b, c) {
    const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const hx = d[1] * e2[2] - d[2] * e2[1], hy = d[2] * e2[0] - d[0] * e2[2], hz = d[0] * e2[1] - d[1] * e2[0], det = e1[0] * hx + e1[1] * hy + e1[2] * hz;
    if (Math.abs(det) < 1e-14) return -1;
    const s = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = (s[0] * hx + s[1] * hy + s[2] * hz) / det; if (u < 0 || u > 1) return -1;
    const kx = s[1] * e1[2] - s[2] * e1[1], ky = s[2] * e1[0] - s[0] * e1[2], kz = s[0] * e1[1] - s[1] * e1[0], v = (d[0] * kx + d[1] * ky + d[2] * kz) / det; if (v < 0 || u + v > 1) return -1;
    const t = (e2[0] * kx + e2[1] * ky + e2[2] * kz) / det; return t >= 0 && t <= 1 ? t : -1;
  }
  function visit(T, x0, y0, z0, x1, y1, z1, fn) {
    if (!T.n) return; const st = [0], B = T.box, N = T.node;
    while (st.length) { const i = st.pop(), b = i * 6; if (B[b] > x1 || B[b + 3] < x0 || B[b + 1] > y1 || B[b + 4] < y0 || B[b + 2] > z1 || B[b + 5] < z0) continue;
      if (N[i * 2] < 0) { for (let k = -1 - N[i * 2], e = k + N[i * 2 + 1]; k < e; k++) if (fn(T.idx[k] * 9) === true) return; } else st.push(N[i * 2], N[i * 2 + 1]); }
  }
  // The least distance from the segment p-q to the shape, within r; 0 when it goes through a face
  function nearest(T, p, q, r) {
    let best = r * r; const t = T.tri;
    visit(T, Math.min(p[0], q[0]) - r, Math.min(p[1], q[1]) - r, Math.min(p[2], q[2]) - r, Math.max(p[0], q[0]) + r, Math.max(p[1], q[1]) + r, Math.max(p[2], q[2]) + r, o => {
      const a = [t[o], t[o + 1], t[o + 2]], b = [t[o + 3], t[o + 4], t[o + 5]], c = [t[o + 6], t[o + 7], t[o + 8]];
      if (segHitsTri(p, q, a, b, c) >= 0) { best = 0; return true; }
      best = Math.min(best, segSeg(p, q, a, b), segSeg(p, q, b, c), segSeg(p, q, c, a), ptTri(p, a, b, c), ptTri(q, a, b, c));
    });
    return Math.sqrt(best);
  }
  function inside(T, p) {   // (a closed shape: an odd number of faces every way out)
    const B = T.box, far = 1 + Math.max(B[3] - B[0], B[4] - B[1], B[5] - B[2]), t = T.tri;
    if (p[0] < B[0] || p[0] > B[3] || p[1] < B[1] || p[1] > B[4] || p[2] < B[2] || p[2] > B[5]) return false;
    for (const [dx, dy, dz] of [[1, 0.0013, 0.0021], [-1, 0.0017, 0.0011], [0.0019, 0.0007, 1], [0.0009, 0.0023, -1], [0.0017, 1, 0.0013], [0.0011, -1, 0.0019]]) {
      const q = [p[0] + dx * far, p[1] + dy * far, p[2] + dz * far]; const at = [];
      visit(T, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2]), o => { const h = segHitsTri(p, q, [t[o], t[o + 1], t[o + 2]], [t[o + 3], t[o + 4], t[o + 5]], [t[o + 6], t[o + 7], t[o + 8]]); if (h >= 0) at.push(h); });
      at.sort((a, b) => a - b); let n = 0; for (let i = 0; i < at.length; i++) if (!i || at[i] - at[i - 1] > 1e-6) n++;
      if (n % 2 === 0) return false;
    }
    return true;
  }
  // --- the things drawn. Left out: what only copies others (merged pictures), the sky, light and water, him and what he holds
  const homeKids = new Set();   // (LA: place())
  const COPIES = new Set(['chunkProxies', 'pictureBatches', 'shadowBatches', 'twins']);
  // (whole words of a name only, as js/solid.js reads them: "rain" passed every grain and drain, "sea" every seat, "reed" the paver's screed, BUG-682: never counted, on no build)
  const words = n => String(n || '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z<]+/g, ' ').trim();
  const AIR = /\b(sky|clouds?|water(?! (tank|pump|bottle|can|heater|trough|bowl|barrel))|sea|surf|surfboard|snow ?fall|rain|gulls?|fog|stars|moon|(?<!(lid|drawer) )smoke|steam|sparks?|glow|halo|shadow|flame|dust(?! (box|hood|neck|port|bin|collector))|debris|train bellows)\b/i;
  // Drawn, and meant to be walked through, each with its reason
  const PASS = [
    [/\b(grass(es)?|tufts?|meadow(?! (fences|rocks))|flowers?|ferns?|reeds?|wheat|barley|canola|hay ?field|farm ?2? ?plants?|crop[sex]?(?! tractor)|underbrush|clover)\b(?<!cotton wheat)/i, 'soft plants bend aside'],
    [/^(outer Lands|far Lands|farm Ground|chore Ground|terrain|site Ground|north Patch|footprints|tracks?|roads?|streets?|paths?)\b/i, 'the ground itself: he walks on it, and wades where snow lies on it'],
    [/curtain|strip ?door|welding ?screen/i, 'a curtain gives way'],
  ];
  const path = o => { const p = []; let q = o; while (q && q !== scene && p.length < 5) { const n = q.name || (q.userData && (q.userData.itemName || q.userData.key || q.userData.heldTool)); if (n) p.push(String(n).slice(0, 40)); q = q.parent; } return p.join(' < '); };
  let items = [], listAt = -1e9;
  const _b = new THREE.Box3(), _m = new THREE.Matrix4(), _s = new THREE.Sphere();
  function boxOf(geo, m) { if (!geo.boundingBox) geo.computeBoundingBox(); return new THREE.Box3().copy(geo.boundingBox).applyMatrix4(m); }
  function allBox(o) { const B = new THREE.Box3(), e = o.instanceMatrix.array, g = o.geometry, v = new THREE.Vector3(); if (!g.boundingSphere) g.computeBoundingSphere(); const w = o.matrixWorld.elements, big = Math.hypot(w[0], w[1], w[2]), r0 = g.boundingSphere.radius + g.boundingSphere.center.length(); for (let i = 0; i < o.count; i++) { const q = i * 16, sc = Math.max(Math.hypot(e[q], e[q + 1], e[q + 2]), Math.hypot(e[q + 4], e[q + 5], e[q + 6]), Math.hypot(e[q + 8], e[q + 9], e[q + 10])) * big, r = r0 * sc; if (sc < 1e-6) continue; v.set(e[q + 12], e[q + 13], e[q + 14]).applyMatrix4(o.matrixWorld); B.expandByPoint(new THREE.Vector3(v.x - r, v.y - r, v.z - r)); B.expandByPoint(new THREE.Vector3(v.x + r, v.y + r, v.z + r)); } return B; }
  const same = (a, b) => { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; };
  // A work glove he WEARS (js/weldgloves.js: leather, welding, nitrile: an object of its own, laid on his hand every frame). By the game's own word that it
  // is on, not by its name: a pair lying on a bench beside him is a thing like any other. (The mixer "stood 67 cm in something" on the open road: his gloves)
  function onHisHand(o) {
    while (o && !/Glove (left|right)$/.test(o.name || '')) o = o.parent; if (!o) return false;
    const sets = [typeof weldGloves !== 'undefined' ? weldGloves : null, ...(typeof workGloves !== 'undefined' ? Object.values(workGloves) : [])];
    return sets.some(q => q && ['left', 'right'].some(k => q[k] && q[k].group === o && q[k].at === 'on' && !q[k].by));
  }
  // Why a mesh is no body ('' when it is one). In words, so that scripts/unlisted.cjs CHECKER=1 can list what is left out and somebody can look at it
  const airOf = o => { const mt = ownMat(o); return !mt ? 'no material' : mt.visible === false ? 'its material is not drawn' : mt.blending === THREE.AdditiveBlending || mt.blending === THREE.MultiplyBlending ? 'light or shade laid over' : mt.transparent && mt.depthWrite === false && mt.polygonOffset ? 'a mark on a face' : mt.transparent && mt.depthWrite === false && (mt.isMeshBasicMaterial || /^Sphere/.test(o.geometry.type)) ? 'see-through and hides nothing' : mt.side === THREE.BackSide ? 'back side' : mt.opacity < 0.05 ? 'under 5 % to be seen' : AIR.test(words(o.name)) ? 'named as air: ' + o.name : ''; };
  // (left: a Map that gets every mesh left out here, with the reason)
  function gather(x, z, reach, left) {
    const out = [], own = new Set([keloGroup]);
    if (typeof carriedObject !== 'undefined' && carriedObject) own.add(carriedObject);
    if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj) own.add(keloHeldTool.obj);
    (function go(o) {
      if (!there(o) || COPIES.has(o.name) || own.has(o) || homeKids.has(o)) return;
      if (o.isMesh && o.geometry && o.geometry.attributes.position && !o.isSkinnedMesh && !o.isBatchedMesh) {
        const air = airOf(o); if (air && left) left.set(o, air);
        if (!air) {
          let k = same2(o); if (!k) { k = { m: o.matrixWorld.clone(), box: o.isInstancedMesh ? null : boxOf(o.geometry, o.matrixWorld), geo: o.geometry }; keep.set(o, k); }
          // (all its copies far off: one look at the box round them. A moved copy has a new version)
          if (o.isInstancedMesh) { const ver = o.instanceMatrix.version + ':' + o.count; if (k.ver !== ver) { k.ver = ver; k.all = allBox(o); } const A = k.all; if (A.min.x > x + reach || A.max.x < x - reach || A.min.z > z + reach || A.max.z < z - reach) { for (const c of o.children) go(c); return; } }
          if (o.isInstancedMesh) { const e = o.instanceMatrix.array; const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const gr = g.boundingSphere.radius;
            for (let i = 0; i < o.count; i++) { const wx = o.matrixWorld.elements, lx = e[i * 16 + 12], ly = e[i * 16 + 13], lz = e[i * 16 + 14], px = wx[0] * lx + wx[4] * ly + wx[8] * lz + wx[12], pz = wx[2] * lx + wx[6] * ly + wx[10] * lz + wx[14];
              const sc = Math.max(Math.hypot(e[i * 16], e[i * 16 + 1], e[i * 16 + 2]), Math.hypot(e[i * 16 + 4], e[i * 16 + 5], e[i * 16 + 6]), Math.hypot(e[i * 16 + 8], e[i * 16 + 9], e[i * 16 + 10])) * Math.hypot(wx[0], wx[1], wx[2]), rr = (gr + g.boundingSphere.center.length()) * sc + reach;
              if (sc < 1e-6 || Math.abs(px - x) > rr || Math.abs(pz - z) > rr) continue;
              o.getMatrixAt(i, _m); out.push({ o, i, m: new THREE.Matrix4().multiplyMatrices(o.matrixWorld, _m), geo: o.geometry }); } }
          else if (k.box.min.x < x + reach && k.box.max.x > x - reach && k.box.min.z < z + reach && k.box.max.z > z - reach) out.push({ o, i: -1, geo: o.geometry });
        }
      }
      for (const c of o.children) go(c);
    })(scene);
    for (const it of out) { it.name = path(it.o); const p = PASS.find(q => q[0].test(words(it.name))), mt = Array.isArray(it.o.material) ? it.o.material[0] : it.o.material; let up = it.o, said = null; while (up && !said) { said = up.userData && (up.userData.solidPass || (up.userData.natureModel === 'reeds' && 'reeds bend aside') || (/^(grass|flowers)$/.test(up.userData.fx) && 'soft plants bend aside')); up = up.parent; } if (p) it.pass = p[1]; else if (it.o.userData.gravity !== undefined && it.o.userData.life !== undefined) it.pass = 'drops and splinters in the air'; else if (/^(grass|flowers)$/.test(it.o.userData.fx || '')) it.pass = 'soft plants bend aside'; else if (said || mt.userData.solidPass) it.pass = said || mt.userData.solidPass; else if (mt.userData.seasonal) it.pass = "a tree's crown: twigs and needles give way"; else if (it.i < 0 && isGround(it.o)) it.pass = 'the ground itself: he walks on it, and wades where snow lies on it'; }
    // (rings that spread on the lake round him as he swims: flat, see-through, lying on the water)
    for (const it of out) if (!it.pass && it.geo.type === 'RingGeometry') { const mt = Array.isArray(it.o.material) ? it.o.material[0] : it.o.material, y = it.m ? it.m.elements[13] : it.o.matrixWorld.elements[13]; if (mt.transparent && !(it.geo.boundingBox || (it.geo.computeBoundingBox(), it.geo.boundingBox)).max.z && Math.abs(y - WATER_LEVEL) < 0.15) it.pass = 'a ripple on the water'; }
    return out.filter(it => { if (it.pass) { S.skipNames[it.name] = it.pass; if (left) left.set(it.o, 'passes: ' + it.pass); } return !it.pass; });
  }
  // (the big sheets with no name: wide, and laid flat)
  function isGround(o) { const k = keep.get(o), g = o.geometry; return /Plane|Circle|Shape/.test(g.type) && k && k.box.max.x - k.box.min.x > 12 && k.box.max.z - k.box.min.z > 6 && (o.isMesh && Math.abs(o.matrixWorld.elements[9]) + Math.abs(o.matrixWorld.elements[5]) > 0); }
  // Which machine or place a thing without a name belongs to: the nearest one on this floor
  function nearBy(c) { let best = null, d = 4; if (typeof WORKSHOP_MACHINES !== 'undefined' && typeof workshopModel === 'function') for (const k in WORKSHOP_MACHINES) { let m = null; try { m = workshopModel(k); } catch (e) { /* none */ } if (!m || !m.matrixWorld) continue; const e = m.matrixWorld.elements, q = Math.hypot(e[12] - c.x, e[14] - c.z) + Math.abs(e[13] - c.y) * 0.5; if (q < d) { d = q; best = k; } } return best ? ' near ' + best : ''; }
  const keep = new WeakMap(), baked = new WeakMap();
  function same2(o) { const k = keep.get(o); return k && k.geo === o.geometry && same(k.m.elements, o.matrixWorld.elements) ? k : null; }
  // The shape of an item where it stands: its own tree and the way into its own space, or (stretched) a tree in the world
  function shapeOf(it) {
    // (a copy that moves, a hen: where it is now. The things near him are looked for every 8 frames only, and she was still seen where she had stood then, up to a quarter of a second before)
    if (it.i >= 0 && it.ver !== it.o.instanceMatrix.version) { it.ver = it.o.instanceMatrix.version; if (it.i < it.o.count) { it.o.getMatrixAt(it.i, _m); it.m = new THREE.Matrix4().multiplyMatrices(it.o.matrixWorld, _m); } else it.m = new THREE.Matrix4().makeTranslation(0, -1e5, 0); }
    const m = it.i < 0 ? it.o.matrixWorld : it.m, e = m.elements, a = Math.hypot(e[0], e[1], e[2]), b = Math.hypot(e[4], e[5], e[6]), c = Math.hypot(e[8], e[9], e[10]);
    if (it.S && same(it.sm, e)) return it.S;
    it.sm = Array.from(e); it.box = boxOf(it.geo, m);
    if (Math.abs(a - b) < 0.004 * a && Math.abs(a - c) < 0.004 * a) return (it.S = { T: null, geo: it.geo, inv: new THREE.Matrix4().copy(m).invert(), k: 1 / a });
    let B = it.i < 0 ? baked.get(it.o) : null;
    if (!B || !same(B.sm, e) || B.geo !== it.geo) { B = { sm: it.sm, geo: it.geo, m: m.clone() }; if (it.i < 0) baked.set(it.o, B); }
    return (it.S = { bake: B, inv: null, k: 1 });
  }
  const treeFor = s => (s.bake ? s.bake.T || (s.bake.T = build(triangles(s.bake.geo, s.bake.m))) : treeOf(s.geo));
  const into = (s, v) => { if (!s.inv) return [v.x, v.y, v.z]; const e = s.inv.elements; return [e[0] * v.x + e[4] * v.y + e[8] * v.z + e[12], e[1] * v.x + e[5] * v.y + e[9] * v.z + e[13], e[2] * v.x + e[6] * v.y + e[10] * v.z + e[14]]; };
  // How deep a capsule (a, b, r) is in an item; 0 = not
  function depth(it, a, b, r) {
    const s = shapeOf(it), B = it.box, g = r;
    if (B.min.x > Math.max(a.x, b.x) + g || B.max.x < Math.min(a.x, b.x) - g || B.min.y > Math.max(a.y, b.y) + g || B.max.y < Math.min(a.y, b.y) - g || B.min.z > Math.max(a.z, b.z) + g || B.max.z < Math.min(a.z, b.z) - g) return 0;
    const T = treeFor(s), p = into(s, a), q = into(s, b), d = nearest(T, p, q, r * s.k) / s.k;
    if (d <= 1e-6) return r + 0.02;
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    if (inside(T, mid)) return r + (d < r - 1e-6 ? d : r);
    return d < r - 1e-6 ? r - d : 0;
  }
  Object.assign(S, { build, triangles, treeOf, nearest, inside, gather, shapeOf, treeFor, depth, path, visit, into, segHitsTri, seatRoom: r => seatRoom(r), shown: o => { while (o) { if (!there(o)) return false; o = o.parent; } return true; } });
  // --- who moved him: the last writers of state.botPos (their stack is only read when he touches something)
  let writer = null; Error.stackTraceLimit = 12;
  { let bp = state.botPos; Object.defineProperty(state, 'botPos', { configurable: true, enumerable: true, get: () => bp, set: v => { bp = v; writer = new Error(); } }); }
  const who = () => { const l = String(writer && writer.stack || '').split('\n').slice(2).map(s => (s.match(/at (?:async )?(?:Object\.)?([\w$.]+)/) || [])[1]).filter(n => n && !/^(http|new|Promise|run|step)/.test(n)); return l.slice(0, 2).join('<'); };
  const V = () => new THREE.Vector3(), J = { hip: V(), top: V(), lh: V(), lk: V(), lf: V(), rh: V(), rk: V(), rf: V(), a: V(), b: V(), up: V() };
  const last = { x: null, z: null, y: null };
  // Cut a limb at the height below which he steps over things
  function cut(a, b, y) { if (a.y <= y && b.y <= y) return false; const lo = a.y < b.y ? a : b, hi = lo === a ? b : a; if (lo.y < y) lo.lerp(hi, (y - lo.y) / (hi.y - lo.y)); return true; }
  S.body = () => {   // the capsules of his drawn body now: [[name, from, to, radius]]
    keloGroup.updateWorldMatrix(true, true);
    const k = keloGroup.matrixWorld.elements, sc = Math.hypot(k[4], k[5], k[6]);
    const base = keloBody.getWorldPosition(J.hip); J.up.set(keloBody.matrixWorld.elements[4], keloBody.matrixWorld.elements[5], keloBody.matrixWorld.elements[6]).normalize();
    const len = (KELO_SHOULDER.y - KELO_HIP_Y) * sc; J.top.copy(base).addScaledVector(J.up, len - 0.1);
    keloLeftLeg.getWorldPosition(J.lh); keloLeftKnee.getWorldPosition(J.lk); keloLeftFoot.getWorldPosition(J.lf); keloRightLeg.getWorldPosition(J.rh); keloRightKnee.getWorldPosition(J.rk); keloRightFoot.getWorldPosition(J.rf);
    const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active;
    // (wading in snow his soles are under the ground that is drawn: what he steps over is measured from the ground)
    const y = Math.max(Math.min(J.lf.y, J.rf.y) - 0.13, trip ? -1e9 : keloFloorAt(keloGroup.position.x, keloGroup.position.z) - 0.05) + FOOT, out = [['trunk', base.clone().addScaledVector(J.up, 0.12), J.top.clone(), R_TRUNK]];
    for (const [n, a, b, r] of [['thigh', J.lh, J.lk, R_THIGH], ['thigh', J.rh, J.rk, R_THIGH], ['shin', J.lk, J.lf, R_SHIN], ['shin', J.rk, J.rf, R_SHIN]]) { const p = a.clone(), q = b.clone(); if (cut(p, q, y)) out.push([n, p, q, r]); }
    return out;
  };
  // (getting on and off the forklift indoors: the same step into and out of the seat, by the Workshop's own ride code. For 1.5 s round it)
  let seatAt = -1e9, seatOn = null;
  const offTruck = o => { const m = typeof workshopTrip !== 'undefined' && workshopTrip.vehPose && workshopTrip.vehicle && vehicleMeshes[workshopTrip.vehicle.id]; if (m) { seatAt = S.frames; seatOn = m; } return Boolean(seatOn && S.frames - seatAt < 45 && under2(o, seatOn)); };
  // In LA the whole valley is 12,000 units off: what stands there is brought up to date once a second, and not looked through
  let homeAt = -1e9;
  function place(x) {
    const away = x > 6000; if (!away) { if (homeKids.size) homeKids.clear(); scene.updateMatrixWorld(); return; }
    if (S.frames - homeAt >= 30 || S.frames < homeAt) { homeAt = S.frames; scene.updateMatrixWorld(); homeKids.clear(); for (const c of scene.children) { let n = 0, near = false; c.traverse(o => { if (near || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return; n++; if (o.isInstancedMesh || o.matrixWorld.elements[12] > 6000) near = true; }); if (n && !near && c !== keloGroup) homeKids.add(c); } return; }
    for (const c of scene.children) if (!homeKids.has(c)) c.updateMatrixWorld();
  }
  // Getting in or out: what of the vehicle does he go through? A shut door, the cab's wall, its glass, a step count as anything else ('climbing');
  // his real holds and his seat do not ('boarding'): the controls, a named seat, and what lies wholly in the room of the seat he sits in (metres round his
  // H-point: 0.45 ahead and behind, 0.3 to either side, 0.35 under it to 0.75 over it), but never glass or a door. Until 2026-12-24 all of it was
  // 'boarding' on the way out, and the way in was not looked at (BUG-541)
  const HOLDS = /(^|[_ <])(ctl|steering ?wheel|seat|cushion|saddle|backrest|armrest)/i, NEVER = /glass|door|window/i;
  const seatRoom = root => { const C = typeof keloCabOf === 'function' && root ? keloCabOf(root) : null; if (!C || !C.hp) return null; const h = C.hp.getWorldPosition(new THREE.Vector3()), e = C.wrap.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]) || 1; return { h, k: k / U, x: new THREE.Vector3(e[0], e[1], e[2]).normalize(), y: new THREE.Vector3(e[4], e[5], e[6]).normalize(), z: new THREE.Vector3(e[8], e[9], e[10]).normalize() }; };
  function climbTouch(it, body, R) {
    const nm = (it.o.name || '') + ' < ' + ((it.o.parent && it.o.parent.name) || ''); if (HOLDS.test(nm.replace(/seat_passenger/g, ''))) return null;
    const s = shapeOf(it), B = it.box, never = NEVER.test(nm), P = new THREE.Vector3(); let best = null;
    // (a corner of the shape in metres from the H-point, the vehicle's own way round)
    const own = (t, o) => { P.set(t[o], t[o + 1], t[o + 2]); if (s.inv) P.applyMatrix4(it.i < 0 ? it.o.matrixWorld : it.m); P.sub(R.h); return [P.dot(R.x) / U, P.dot(R.y) / U, P.dot(R.z) / U]; }, room = q => Math.abs(q[0]) < 0.45 && Math.abs(q[2]) < 0.3 && q[1] > -0.35 && q[1] < 0.75;
    for (const [n, a, b, r] of body) {
      if (B.min.x > Math.max(a.x, b.x) + r || B.max.x < Math.min(a.x, b.x) - r || B.min.y > Math.max(a.y, b.y) + r || B.max.y < Math.min(a.y, b.y) - r || B.min.z > Math.max(a.z, b.z) + r || B.max.z < Math.min(a.z, b.z) - r) continue;
      const T = treeFor(s), t = T.tri, p = into(s, a), q = into(s, b), g = r * s.k;
      visit(T, Math.min(p[0], q[0]) - g, Math.min(p[1], q[1]) - g, Math.min(p[2], q[2]) - g, Math.max(p[0], q[0]) + g, Math.max(p[1], q[1]) + g, Math.max(p[2], q[2]) + g, o => {
        const A = [t[o], t[o + 1], t[o + 2]], E = [t[o + 3], t[o + 4], t[o + 5]], F = [t[o + 6], t[o + 7], t[o + 8]];
        const d = segHitsTri(p, q, A, E, F) >= 0 ? -0.02 : Math.sqrt(Math.min(segSeg(p, q, A, E), segSeg(p, q, E, F), segSeg(p, q, F, A), ptTri(p, A, E, F), ptTri(q, A, E, F))) / s.k, deep = r - d;
        if (deep <= S.tol || (best && deep <= best.deep)) return;
        let at = null; if (R) { const c = [own(t, o), own(t, o + 3), own(t, o + 6)]; if (!never && c.every(room)) return; at = [0, 1, 2].map(i => +((c[0][i] + c[1][i] + c[2][i]) / 3).toFixed(2)); }
        best = { deep, part: n, at };
      });
    }
    return best;
  }
  S.climbTouch = climbTouch;
  S.frame = ms => { offTruck(null);
    const t0 = S.real(); S.frames++;
    if (typeof keloGroup === 'undefined' || !keloGroup || keloGroup.visible === false) return;
    const px = keloGroup.position.x, pz = keloGroup.position.z, moved = last.x === null ? 0 : Math.hypot(px - last.x, pz - last.z); last.x = px; last.z = pz; if (moved < 3) S.walked += moved;
    place(px); if (S.off) { listAt = -9; return; }   // (a part looks for a place to put him down: nothing is counted)
    if (S.frames - listAt >= 8 || moved > 0.5) { items = gather(px, pz, 1.6); listAt = S.frames; }
    const body = S.body(), ride = state.riding && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null;
    const bent = Math.max(J.lh.y, J.rh.y) - Math.min(J.lf.y, J.rf.y) < KELO_LEG_Y * 0.72, lying = J.up.y < 0.6;
    const under = (o, r) => { while (o) { if (o === r) return true; o = o.parent; } return false; };
    const shown = S.shown;
    const climb = typeof vehClimb !== 'undefined' && vehClimb ? vehicleMeshes[vehClimb.id] : null, seat = climb && seatRoom(climb); if (climb) S.climbs = (S.climbs || 0) + ms;
    // (each climb by itself: one place where he gets in four times is not one long touch. s: how long the climb took, still: how long he did not move in it)
    if (climb) { if (S.climbOf !== vehClimb) { S.climbOf = vehClimb; const v = state.vehicles.find(q => q.id === vehClimb.id); S.climbLog.push(S.climbNow = { v: v ? v.name : '?', dir: vehClimb.dir, at: [+px.toFixed(1), +pz.toFixed(1)], s: 0, still: 0, in: {} }); } S.climbNow.s += ms / 1000; const b = keloBody.getWorldPosition(new THREE.Vector3()); if (S.climbAt && b.distanceTo(S.climbAt) < 0.002) S.climbNow.still += ms / 1000; S.climbAt = b; } else S.climbOf = null;
    for (const it of items) {
      let deep = 0, part = '';
      for (const [n, a, b, r] of body) { const d = depth(it, a, b, r); if (d > deep) { deep = d; part = n; } }
      if (deep <= S.tol || !shown(it.o)) continue;
      const on = climb && under(it.o, climb), through = on ? climbTouch(it, body, seat) : null; if (through) { deep = through.deep; part = through.part; }
      if (ride && under(it.o, ride) && !through) continue;
      if (onHisHand(it.o)) continue;
      { let q = it.o, held = false; while (q && !held) { held = Boolean(q.userData && (q.userData.heldTool || q.userData.grips || q.userData.grip)) || /^(heatGlove|nitrileGlove|glass_tool_|glove)/.test(q.name || ''); q = q.parent; } if (held && Math.hypot(it.box.getCenter(new THREE.Vector3()).x - px, it.box.getCenter(new THREE.Vector3()).z - pz) < 2) continue; }   // (worn, or in his hands)
      if ((typeof carriedObject !== 'undefined' && carriedObject && under(it.o, carriedObject)) || under(it.o, keloGroup)) continue;
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active, how = through ? 'climbing ' + vehClimb.dir : ride ? 'riding' : trip && indoorTrip.seated ? 'seated' : on || (trip && indoorTrip.into && under(it.o, indoorTrip.into)) || offTruck(it.o) ? 'boarding' : lying ? 'lying' : bent && (moved < 0.01 || (trip && !indoorTrip.path)) ? 'seated' : moved < 0.002 ? 'standing' : trip && indoorTrip.path ? 'indoor walk' : keloSim.walking && !trip ? 'outdoor walk' : trip ? 'indoor script' : 'script ' + who();
      const site = trip && indoorTrip.site ? indoorTrip.site.key || indoorTrip.site.name : '', nm = it.name || 'unnamed ' + it.geo.type + ' in ' + (path(it.o.parent) || 'the scene');
      const c = it.box.getCenter(new THREE.Vector3()), key = [nm, it.geo.uuid, it.i, how, Math.round(px / 2), Math.round(pz / 2)].join('|');
      let h = S.hits.get(key); if (!h) S.hits.set(key, h = { what: nm + (it.name ? '' : nearBy(c)), kind: it.geo.type, mat: ((Array.isArray(it.o.material) ? it.o.material[0] : it.o.material).name || ''), size: it.box.getSize(new THREE.Vector3()).toArray().map(v => +v.toFixed(2)), copy: it.i, chain: (() => { const c = []; let q = it.o; while (q && q !== scene && c.length < 6) { c.push((q.name || q.type) + Object.keys(q.userData).slice(0, 6).join('+')); q = q.parent; } const m = Array.isArray(it.o.material) ? it.o.material[0] : it.o.material; return c.join('<') + ' #' + (m.color ? m.color.getHexString() : '') + ' op' + m.opacity + ' ' + m.type; })(), how, part, at: [px, keloGroup.position.y, pz].map(v => +v.toFixed(2)), thing: [c.x, c.y, c.z].map(v => +v.toFixed(2)), deep: 0, ms: 0, doing: '', step: S.step, floor: site });
      if (through) { const L = S.climbNow.in, k = part + ' in ' + nm.split(' < ')[0], u = +(vehClimb.u || 0).toFixed(2), e = L[k] = L[k] || { s: 0, cm: 0, u: [u, u] }; e.s = +(e.s + ms / 1000).toFixed(3); e.cm = Math.max(e.cm, +(deep / U * 100).toFixed(1)); e.u[1] = u; }
      if (!/^(seated|lying|boarding)/.test(how)) event('he', px, pz, deep, ms, S.step);
      h.ms += ms; if (deep > h.deep) { h.deep = deep; h.part = part; if (through && through.at) h.own = through.at; h.at = [px, keloGroup.position.y, pz].map(v => +v.toFixed(2)); h.doing = String(state.moodTitle || '').slice(0, 60); }
    }
    if (S.cab) S.cabFrame(ms);
    arms(ms);
    vehicles(ms);
    last.y = keloGroup.position.y;
    S.cost += S.real() - t0;
  };
  // --- THE measure of getting in and out (Driving #52): S.cabStart(v) from the first step to the vehicle, S.cabEnd() once he is out and away.
  // Every touch counts, whatever is going on: no kinds, no names left out, no height below which he "steps over". All of him: trunk, head, both arms,
  // hands, thighs, shins down to the ankle, soles. Three things are allowed, each up to a depth (CAB_OK, metres into his capsule), more than that counts:
  //   hand   palm and fingers on what he holds: a grip, a bar or a door handle within 12 cm of his palm
  //   sole   what his sole stands on: contact from under it
  //   seat   the cushion under him and the back behind him, by where the contact lies from his H-point, only trunk and thighs, never a control, glass or a door
  const CAB_OK = { hand: 0.05, sole: 0.03, seat: 0.06 }, CAB_NOSEAT = /ctl|steer|lever|pedal|glass|door|window|column/i, cq = V(), ct = [V(), V(), V()], cb = V(), cAB = V(), cAC = V(), cAP = V();
  function nearTri(p, a, b, c, out) {   // the point of a triangle nearest to p
    cAB.subVectors(b, a); cAC.subVectors(c, a); cAP.subVectors(p, a); const d1 = cAB.dot(cAP), d2 = cAC.dot(cAP); if (d1 <= 0 && d2 <= 0) return out.copy(a);
    cAP.subVectors(p, b); const d3_ = cAB.dot(cAP), d4 = cAC.dot(cAP); if (d3_ >= 0 && d4 <= d3_) return out.copy(b);
    const vc = d1 * d4 - d3_ * d2; if (vc <= 0 && d1 >= 0 && d3_ <= 0) return out.copy(a).addScaledVector(cAB, d1 / (d1 - d3_));
    cAP.subVectors(p, c); const d5 = cAB.dot(cAP), d6 = cAC.dot(cAP); if (d6 >= 0 && d5 <= d6) return out.copy(c);
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return out.copy(a).addScaledVector(cAC, d2 / (d2 - d6));
    const va = d3_ * d6 - d5 * d4; if (va <= 0 && d4 - d3_ >= 0 && d5 - d6 >= 0) return out.copy(b).lerp(c, (d4 - d3_) / (d4 - d3_ + d5 - d6));
    const den = 1 / (va + vb + vc); return out.copy(a).addScaledVector(cAB, vb * den).addScaledVector(cAC, vc * den);
  }
  S.cabBody = () => {   // [part, from, to, radius]
    keloGroup.updateWorldMatrix(true, true); const w = o => o.getWorldPosition(V()), k = keloGroup.matrixWorld.elements, sc = Math.hypot(k[4], k[5], k[6]), hip = w(keloBody), e = keloBody.matrixWorld.elements, up = V().set(e[4], e[5], e[6]).normalize();
    const top = hip.clone().addScaledVector(up, (KELO_SHOULDER.y - KELO_HIP_Y) * sc - 0.1), out = [['trunk', hip.clone().addScaledVector(up, 0.12), top, R_TRUNK]], he = keloHead.matrixWorld.elements, hu = V().set(he[4], he[5], he[6]).normalize(), h0 = w(keloHead); out.push(['head', h0.clone().addScaledVector(hu, 0.1), h0.clone().addScaledVector(hu, 0.2), 0.13]);
    for (const [L, K, F, A, E, H, s] of [[keloLeftLeg, keloLeftKnee, keloLeftFoot, keloLeftArm, keloLeftElbow, keloLeftHand, 'l'], [keloRightLeg, keloRightKnee, keloRightFoot, keloRightArm, keloRightElbow, keloRightHand, 'r']]) {
      const l = w(L), n = w(K), f = w(F), el = w(E), ha = w(H), d = KELO_IK.ankle - 0.035;
      out.push(['thigh ' + s, l, n, R_THIGH], ['shin ' + s, n, f, R_SHIN], ['sole ' + s, F.localToWorld(V().set(0, -d, -0.05)), F.localToWorld(V().set(0, -d, 0.14)), 0.035], ['arm ' + s, w(A).lerp(el, 0.25), el, R_ARM], ['forearm ' + s, el, el.clone().lerp(ha, Math.max(0.1, 1 - R_ARM * 0.9 / el.distanceTo(ha))), R_ARM * 0.9]   /* (its round end stops at the wrist: beyond is his palm, measured as such) */, ['hand ' + s, ha, H.localToWorld(V().set(0, -KELO_PALM, 0)), 0.045]);
    }
    return out;
  };
  // One limb against one thing: { deep (units), at (world), ok (what allows it, or '') } of the deepest touch that counts
  S.cabTouch = (it, n, a, b, r, R, holds) => {
    const s = shapeOf(it), B = it.box; if (B.min.x > Math.max(a.x, b.x) + r || B.max.x < Math.min(a.x, b.x) - r || B.min.y > Math.max(a.y, b.y) + r || B.max.y < Math.min(a.y, b.y) - r || B.min.z > Math.max(a.z, b.z) + r || B.max.z < Math.min(a.z, b.z) - r) return null;
    const T = treeFor(s), t = T.tri, M = it.i < 0 ? it.o.matrixWorld : it.m, p = into(s, a), q = into(s, b), g = r * s.k, part = n.split(' ')[0], nm = (it.o.name || '') + ' ' + ((it.o.parent && it.o.parent.name) || ''), noSeat = CAB_NOSEAT.test(nm), len = a.distanceTo(b), N = Math.max(2, Math.ceil(len / 0.05)); let best = null;
    visit(T, Math.min(p[0], q[0]) - g, Math.min(p[1], q[1]) - g, Math.min(p[2], q[2]) - g, Math.max(p[0], q[0]) + g, Math.max(p[1], q[1]) + g, Math.max(p[2], q[2]) + g, o => {
      for (let i = 0; i < 3; i++) { ct[i].set(t[o + i * 3], t[o + i * 3 + 1], t[o + i * 3 + 2]); if (s.inv) ct[i].applyMatrix4(M); }
      let d = 1e9; const at = V(), on = V();
      for (let i = 0; i <= N; i++) { cq.copy(a).lerp(b, i / N); nearTri(cq, ct[0], ct[1], ct[2], cb); const e = cq.distanceTo(cb); if (e < d) { d = e; at.copy(cb); on.copy(cq); } }
      if (d >= r) return; if (d < 0.03 && segHitsTri(p, q, [t[o], t[o + 1], t[o + 2]], [t[o + 3], t[o + 4], t[o + 5]], [t[o + 6], t[o + 7], t[o + 8]]) >= 0) d = -0.02;
      const deep = r - d; let ok = '';
      if (part === 'hand' && holds.some(h => h.distanceTo(at) < 0.12 * U)) ok = 'hand';
      else if (part === 'sole' && at.y < on.y - 0.4 * Math.abs(d)) ok = 'sole';
      else if ((part === 'trunk' || part === 'thigh') && R && !noSeat) { const v = at.clone().sub(R.h), x = v.dot(R.x) / U, y = v.dot(R.y) / U, z = v.dot(R.z) / U; if (Math.abs(z) < 0.3 && ((y < 0 && y > -0.2 && x < 0.4 && x > -0.4) || (part === 'trunk' && x < -0.03 && x > -0.35 && y > -0.2 && y < 0.7))) ok = 'seat'; }
      if (deep <= S.tol || (ok && deep <= CAB_OK[ok] * U + S.tol) || (best && deep <= best.deep)) return;
      best = { deep, at, ok, thru: d < 0 };
    });
    // (its middle line is through it: the measure above ends there. S.deeper: the distance he would have to move that limb aside, the shortest way, until it is through nothing of it, up to 24 cm)
    if (best && best.thru && S.deeper) best.deep = r + aside(T, s, a, b);
    return best;
  };
  const ASIDE = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) ASIDE.push(V().set(x, y, z).normalize());
  function aside(T, s, a, b) {
    const t = T.tri, A = V(), B = V(), free = (D, k) => { const p = into(s, A.copy(a).addScaledVector(D, k)), q = into(s, B.copy(b).addScaledVector(D, k)); let hit = false;
      visit(T, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2]), o => { if (!hit && segHitsTri(p, q, [t[o], t[o + 1], t[o + 2]], [t[o + 3], t[o + 4], t[o + 5]], [t[o + 6], t[o + 7], t[o + 8]]) >= 0) hit = true; }); return !hit; };
    for (let k = 1; k <= 24; k++) for (const D of ASIDE) if (free(D, k * 0.01 * U)) return k * 0.01 * U; return 0.24 * U;
  }
  S.cabStart = v => { S.cab = { v, id: v.id, t: 0, any: { in: 0, seat: 0, out: 0 }, past: { in: [0, 0], seat: [0, 0], out: [0, 0] }, T: new Map(), out: false, sat: false, door: { ms: 0, free: 0, was: null } }; };
  S.cabHolds = m => {   // where a palm may be on something: the marks of grips and handles, along the bars
    const C = typeof keloCabOf === 'function' ? keloCabOf(m) : null, H = [], w = o => o.getWorldPosition(V()); if (!C) return H;
    for (const o of [C.hand.l, C.hand.r, C.grab]) if (o) H.push(w(o)); for (const b of [C.bar, C.bar2]) if (b) for (let i = 0; i <= 12; i++) H.push(w(b[0]).lerp(w(b[1]), i / 12)); if (typeof boardHandles === 'function') H.push(...boardHandles(m)); return H;
  };
  // (every shape of the vehicle itself, none passed over by its name: only what is not a solid at all, a glow or a shape with nothing drawn)
  function cabOwn(m) { const out = []; m.traverse(o => { if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const mt = ownMat(o); if (!mt || mt.visible === false || mt.blending === THREE.AdditiveBlending || mt.opacity < 0.05) return; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); out.push({ o, i, m: new THREE.Matrix4().multiplyMatrices(o.matrixWorld, _m), geo: o.geometry }); } else out.push({ o, i: -1, geo: o.geometry }); }); return out; }
  S.cabFrame = ms => {
    const K = S.cab, m = vehicleMeshes[K.id]; if (!m) return; if (S.frames % 6 === 0 || !K.own) K.own = cabOwn(m);
    const climb = typeof vehClimb !== 'undefined' && vehClimb && vehClimb.id === K.id ? vehClimb : null, ph = climb ? climb.dir : state.riding === K.id ? 'seat' : K.sat ? 'out' : 'in'; if (state.riding === K.id) K.sat = true; if (ph === 'seat' && K.any.out) K.any.again = 1;
    const near = Math.hypot(keloGroup.position.x - m.position.x, keloGroup.position.z - m.position.z) < 10;   // (something else he brushes is counted once he is by the vehicle)
    const R = seatRoom(m), H = S.cabHolds(m), body = S.cabBody(), here = new Set(); let any = false, deepest = 0; K.t += ms;
    for (const it of [...K.own, ...items.filter(q => !under2(q.o, m))]) {
      if (!S.shown(it.o) || under2(it.o, keloGroup) || (typeof carriedObject !== 'undefined' && carriedObject && under2(it.o, carriedObject))) continue; const own = under2(it.o, m);
      for (const [n, a, b, r] of body) { if (!own && (!near || /sole|shin/.test(n))) continue;   // (the ground's plants round his feet)
        const h = S.cabTouch(it, n, a, b, r, R, own ? H : []); if (!h) continue; any = true; deepest = Math.max(deepest, h.deep);
        const key = ph + ' ' + n + ' ' + (own ? '' : 'OTHER ') + (it.o.name || (it.o.parent && it.o.parent.name) || it.name || it.geo.type); let e = K.T.get(key); if (!e) K.T.set(key, e = { ms: 0, run: 0, long: 0, deep: 0, at: null, u: 0 }); if (here.has(key)) { if (h.deep <= e.deep) continue; } else { here.add(key); e.ms += ms; e.run = e.lastF >= S.frames - 1 ? e.run + ms : ms; e.lastF = S.frames; e.long = Math.max(e.long, e.run); }
        if (h.deep > e.deep) { e.deep = h.deep; e.ok = h.ok; const c = keloCabOf(m), l = (c ? c.wrap : m).worldToLocal(h.at.clone()); e.at = [l.x / U, l.y / U, l.z / U].map(x => +x.toFixed(2)); e.u = +(typeof keloCab !== 'undefined' && ph === 'out' && keloCab.out ? keloCab.out.u || 0 : c && c.climbU || 0).toFixed(2); } }
    }
    if (any) K.any[ph] += ms; [0.035, 0.09].forEach((d, i) => { if (deepest > d * U) K.past[ph][i] += ms; });   // (past: ms with any touch deeper than 3.5 cm, than 9 cm)
    // a door that moves with no palm on it
    const D = m.userData.door; if (D) { const y = D.rotation.y; if (K.door.was !== null && Math.abs(y - K.door.was) > 1e-4) { K.door.ms += ms; const hs = typeof boardHandles === 'function' ? boardHandles(m) : [], palms = body.filter(q => q[0].startsWith('hand')).map(q => q[2]); const off = Math.min(9, ...hs.flatMap(h => palms.map(p => p.distanceTo(h) / U))); if (off >= 0.05) { K.door.free += ms; (K.door.when = K.door.when || []).push(ph + ' ' + Math.abs(y).toFixed(2) + ' rad, palm ' + Math.round(off * 100) + ' cm'); } } K.door.was = y; }
  };
  S.cabEnd = (top = 14) => { const K = S.cab; S.cab = null; return { any: K.any, past: K.past, t: K.t, door: K.door.ms ? [K.door.ms, K.door.free] : null, free: (K.door.when || []).filter((_, i) => i % 9 === 0).slice(0, 5), list: [...K.T].map(([k, e]) => [k, +(e.deep / U * 100).toFixed(1), Math.round(e.ms), Math.round(e.long), e.at, e.u, e.ok || '']).sort((a, b) => b[1] * b[2] - a[1] * a[2]).slice(0, top) }; };
  // His forearms and hands while he walks (at work they are meant to be on things): each frame with one of them over 3 cm deep in a thing once
  S.arms = { walking: 0, ms: 0, things: new Map() };
  const A1 = V(), A2 = V();
  function arms(ms) {
    if (state.riding || !(typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip.path : typeof keloSim !== 'undefined' && keloSim.walking)) return;
    S.arms.walking += ms; let any = false; const held = typeof carriedObject !== 'undefined' && carriedObject;
    for (const [E, H] of [[keloLeftElbow, keloLeftHand], [keloRightElbow, keloRightHand]]) { E.getWorldPosition(A1); H.localToWorld(A2.set(0, -KELO_PALM, 0));
      for (const it of items) { const d = depth(it, A1, A2, R_ARM); if (d <= S.tol || under2(it.o, keloGroup) || (held && under2(it.o, held)) || onHisHand(it.o)) continue;
        let q = it.o, own = false; while (q && !own) { own = !there(q) || Boolean(q.userData && (q.userData.heldTool || q.userData.grips || q.userData.grip)) || /^(heatGlove|nitrileGlove|glass_tool_|glove)/.test(q.name || ''); q = q.parent; } if (own) continue;
        any = true; const c = it.box.getCenter(new THREE.Vector3()), k = (it.name || 'unnamed ' + it.geo.type) + ' @' + c.x.toFixed(1) + ',' + c.z.toFixed(1), l = S.arms.things.get(k) || { ms: 0, d: 0 }; l.ms += ms; if (d > l.d) { l.d = d; l.at = [keloGroup.position.x, keloGroup.position.z].map(v => +v.toFixed(2)); l.step = S.step; } S.arms.things.set(k, l); } }
    if (any) S.arms.ms += ms;
  }
  // --- vehicles: chords straight through what is drawn of each, from side to side and from end to end, drawn in by 3 cm at
  // both ends (its own shape as it was when first seen; a boom or a bed that has moved since is not followed). A chord that
  // meets a face of anything else is a touch deeper than 3 cm. Only vehicles that move this frame; the one it tows, and
  // what rides on or hangs from it, are its own.
  // Loose earth a machine works and drives through, and the laths of a survey it bends over (js/roadworks.js rwStakesFrame): no touch for a vehicle.
  // Only these, by their own name
  const GIVES = new Set(['windrow', 'survey stake', 'survey flag']);
  const vlast = new Map(), rc = { p: null };
  function chordsOf(g, foot = 0.4) {
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), tris = [];
    (function go(o) { if (!there(o)) return; if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position) { const mt = ownMat(o); if (mt && mt.blending !== THREE.AdditiveBlending && !(mt.transparent && mt.opacity < 0.2) && !AIR.test(words(o.name))) tris.push(triangles(o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } o.children.forEach(go); })(g);
    const all = new Float32Array(tris.reduce((a, t) => a + t.length, 0)); let at = 0; for (const t of tris) { all.set(t, at); at += t.length; }
    if (!all.length) return null; const T = build(all), B = T.box, k = Math.hypot(g.matrixWorld.elements[0], g.matrixWorld.elements[1], g.matrixWorld.elements[2]) || 1, out = [], gap = 0.25 / k, low = B[1] + foot / k;
    for (const ax of [0, 2]) { const o = 2 - ax; for (let y = low; y < B[4]; y += 0.35 / k) for (let w = B[o] + gap / 2; w < B[o + 3]; w += gap) {
      const a = [0, y, 0], b = [0, y, 0]; a[o] = b[o] = w; a[ax] = B[ax] - 0.1; b[ax] = B[ax + 3] + 0.1; let t0 = 2, t1 = -1;
      visit(T, Math.min(a[0], b[0]), y, Math.min(a[2], b[2]), Math.max(a[0], b[0]), y, Math.max(a[2], b[2]), q => { const h = segHitsTri(a, b, [all[q], all[q + 1], all[q + 2]], [all[q + 3], all[q + 4], all[q + 5]], [all[q + 6], all[q + 7], all[q + 8]]); if (h >= 0) { t0 = Math.min(t0, h); t1 = Math.max(t1, h); } });
      const L = b[ax] - a[ax], in3 = S.tol / k; if ((t1 - t0) * L < in3 * 2.5) continue; const p = a.slice(), q = a.slice(); p[ax] = a[ax] + t0 * L + in3; q[ax] = a[ax] + t1 * L - in3; out.push([new THREE.Vector3(...p), new THREE.Vector3(...q)]); } }
    return { chords: out, r: Math.max(Math.hypot(B[0], B[2]), Math.hypot(B[3], B[5]), Math.hypot(B[0], B[5]), Math.hypot(B[3], B[2])) * k };
  }
  // The one on its chain or lift, on its deck, on its hitch: all that hang together with it ('bowser': the fuel trailer, no vehicle of its own)
  const bowser = { id: 'bowser', name: 'fuel trailer' }, rig = [{ id: 'haul-truck', name: 'livestock hauler' }, { id: 'haul-trailer', name: 'livestock hauler, trailer' }], rigOf = k => (typeof farmHaulV !== 'undefined' ? farmHaulV[k] : null);
  const meshOf = id => (id === 'haul-truck' ? rigOf('truck') : id === 'haul-trailer' ? rigOf('trailer') : id === 'bowser' ? (typeof fuelDepotBowser !== 'undefined' ? fuelDepotBowser : null) : vehicleMeshes[id]);
  function ownOf(v, own) {
    const pairs = [], id = o => (o && typeof o === 'object' ? o.id : o), pair = (a, b) => { if (a && b) pairs.push([id(a), id(b)]); };
    if (typeof maintTow !== 'undefined' && maintTow) pair(maintTow.tow, maintTow.v);
    for (const w of state.vehicles || []) { if (typeof w.load === 'string') pair(w, w.load); const r = w.llHaul || w.broken; if (r && (r.onLowloader || r.loadingOnto)) pair(w, (state.vehicles.find(q => q.kind === 'lowloader') || {}).id); }
    const t = state.tripState; if (t) { if (t.hitch) pair(t.hitch.tow, t.hitch.trailer); for (const k in t.loads || {}) pair(k, t.loads[k]); }
    if (typeof fuelBowserTow !== 'undefined' && fuelBowserTow) pair(fuelBowserTow, 'bowser');
    const has = new Set([v.id]); for (let n = -1; n !== has.size;) { n = has.size; for (const [a, b] of pairs) { if (has.has(a)) has.add(b); if (has.has(b)) has.add(a); } }
    for (const q of has) { const m = meshOf(q); if (m) own.add(m); }
  }
  // --- what lifts and carries: the forklift with its forks as high as they are and what lies on them; the pallet truck, hand truck,
  // cylinder cart and barrow with their load; the cranes' arms with what hangs on them; the freight lifts' cars. Its shape is taken
  // anew whenever a part of it has moved (sig; his airplane's when a wing goes off or on). Its own: what it stands on or hangs from, and the pallet the forks are in just now.
  const rd = (v, k) => Math.round((v || 0) / k);
  function lifters() {
    const L = [];
    for (const v of state.vehicles || []) { const g = vehicleMeshes[v.id], u = g && g.userData; if (!u || !u.carriage || !u.load) continue; const on = u.load.children[0], at = new THREE.Vector3(FL_SIZE.load, 0, 0).applyMatrix4(g.matrixWorld);
      L.push({ id: v.id, v, name: v.name + (on ? ' with its load' : ''), g, sig: [rd(u.carriage.position.y, 0.015), rd(u.mast && u.mast.rotation.z, 0.01), on ? on.uuid : ''].join(),
        own: o => { while (o) { if (o.userData && (o.userData.isPallet || o.name === 'weldPallet' || o.userData.poCrate)) { const e = o.matrixWorld.elements; if (Math.hypot(e[12] - at.x, e[14] - at.z) < 1.3) return true; } o = o.parent; } return false; } }); }
    if (typeof pushTools !== 'undefined') for (const k in pushTools) { const M = pushTools[k]; if (M.group && M.group.parent) L.push({ id: 'push:' + k, name: k + (M.goods ? ' with ' + M.goods.rec.name : ''), g: M.group, sig: [M.model ? 1 : 0, M.goods && M.goods.group.parent === M.tilt ? M.goods.group.uuid : '', rd(M.tilt.rotation.x, 0.06)].join(), own: M.goods ? o => under2(o, M.goods.group) : null }); }
    for (const [n, r] of [['weld crane', typeof weldCrane !== 'undefined' && weldCrane], ['big jib crane', typeof northJibRig !== 'undefined' && northJibRig]]) if (r && r.arm) { const l = r.load || {}; L.push({ id: n, name: n, g: r.arm, foot: 0.05, sig: [rd(r.trolley.position.x, 0.12), rd(r.hook.position.y, 0.12), r.hook.children.length, l.holder ? l.holder.children.length : 0].join(), own: o => under2(o, r.root) }); }
    for (const [n, c] of [['north freight lift', typeof wnBuilt !== 'undefined' && wnBuilt.north && wnBuilt.north.userData.liftCab], ['Workshop freight lift', typeof wsLift !== 'undefined' && wsLift]]) if (c) L.push({ id: n, name: n, g: c, foot: 0.2, sig: '', own: o => o === wsGroup.userData.ram || (state.vehicles || []).some(v => under2(o, vehicleMeshes[v.id])) });
    // (the farm's tools: on the hitch, or as they move by themselves. Only the tractor was looked at, what hung behind it went through things unseen)
    if (typeof farmImplMeshes !== 'undefined' && state.farm) for (const k in farmImplMeshes) { const F = state.farm, on = F.hitch && F.hitch.impl === k ? F.hitch.vid : k === 'header' && F.headerOn ? (state.vehicles.find(q => q.kind === 'combine') || {}).id : null, u = farmImplMeshes[k].userData;
      L.push({ id: 'tool:' + k, name: 'farm tool ' + k, g: farmImplMeshes[k], foot: 0.5, sig: (u.booms || []).map(b => rd(b.rotation.y, 0.1)).join(), own: o => under2(o, vehicleMeshes[on || state.riding]) }); }
    return L;
  }
  const under2 = (o, r) => { while (o) { if (o === r) return true; o = o.parent; } return false; };
  S.rolled = {}; S.lifters = lifters;
  function vehicles(ms) {
    if (typeof vehicleMeshes === 'undefined') return;
    const LL = lifters(), has = new Set(LL.map(l => l.id));
    for (const l of (state.vehicles || []).concat(bowser, rig).filter(v => !has.has(v.id)).flatMap(v => { const g = meshOf(v.id), t = g && g.userData && g.userData.trailer, a = { v, id: v.id, name: v.name, g, sig: /airplane/i.test(v.name || '') && state.planeTrip && state.planeTrip.wings ? Object.values(state.planeTrip.wings).join() : v.kind === 'combine' && g && g.userData.auger ? 'spout' + rd(g.userData.auger.rotation.y, 0.1) : '' };   // (the combine's spout as it lies now: taken while it was swung out over the grain truck it "went through" the farm stand 9 u beside it all the way, 2026-12-29)
      // (the low-loader's trailer turns on its kingpin: a shape of its own, where it is drawn. Kept straight behind the tractor it "stood" in the Workshop in every bend it passed clear)
      return t && t.isObject3D ? [{ ...a, less: t }, { ...a, id: v.id + ':trailer', g: t }] : [a]; }).concat(LL)) {
      const v = l.v || l, g = l.g; if (!g || !there(g) || !g.parent) continue;
      const e = g.matrixWorld.elements; let L = vlast.get(g); if (!L) vlast.set(g, L = { m: Array.from(e), n: 0, items: [], at: -99, C: null });
      let far = 0; for (const i of [0, 2, 12, 13, 14]) far = Math.max(far, Math.abs(e[i] - L.m[i])); const gone = Math.hypot(e[12] - L.m[12], e[14] - L.m[14]); if (gone > 0.002 && gone < 3) S.rolled[l.id] = (S.rolled[l.id] || 0) + gone; L.m = Array.from(e); if (L.sig !== undefined && L.sig !== l.sig) { far = 1; L.C = null; L.at = -99; } L.sig = l.sig;
      // (and its cab door as it stands now: measured while he climbed in, the open door went with it all the way and "touched" what the shut one passes by 0.7 u, 2026-12-24)
      { const d = g.userData && g.userData.door, o = d && d.isObject3D ? Math.round(d.rotation.y / 0.3) : 0; if (L.door !== undefined && L.door !== o) { L.C = null; L.at = -99; } L.door = o; } if (far < 0.002) continue;
      if (typeof flyAloft === 'function' && state.riding === v.id && flyAloft()) continue;
      // (standing, tractor and trailer are drawn as one, `parked`: taken for the tractor's shape in the frame it set off, the trailer stayed straight behind it
      // in every bend and "stood" 3.3 m in the railway's buffer stop, 6 u from it, 2026-12-28. Its own parts are drawn a frame later: then)
      if (!L.C && l.less) { let one = false; g.traverse(o => { if (o.name === 'parked' && o.visible) one = true; }); if (one) continue; }
      if (!L.C) { const on = l.less && l.less.visible; if (l.less) l.less.visible = false; try { L.C = chordsOf(g, l.foot); } finally { if (l.less) l.less.visible = on; } if (!L.C) continue; }
      if (S.frames - L.at >= 10) { L.items = gather(e[12], e[14], L.C.r + 1.2); L.at = S.frames; }
      const own = new Set([g, keloGroup, vehicleMeshes[v.id]]); ownOf(v, own); if (typeof farmImplMeshes !== 'undefined' && state.farm) { const F = state.farm; if (F.hitch && F.hitch.vid === v.id) own.add(farmImplMeshes[F.hitch.impl]); if (F.headerOn && v.kind === 'combine') own.add(farmImplMeshes.header); } if (/^haul-/.test(v.id)) rig.forEach(q => { const m = meshOf(q.id); if (m) own.add(m); }); if (v.trailer && vehicleMeshes[v.trailer]) own.add(vehicleMeshes[v.trailer]); (state.vehicles || []).forEach(w => { if ((w.towedBy === v.id || w.id === v.towing || w.id === v.towedBy || w.hitchedTo === v.id || w.on === v.id || v.on === w.id) && vehicleMeshes[w.id]) own.add(vehicleMeshes[w.id]); });
      const A = L.C.chords.map(c => [c[0].clone().applyMatrix4(g.matrixWorld), c[1].clone().applyMatrix4(g.matrixWorld)]);
      for (const it of L.items) {
        let o = it.o, mine = false; while (o) { if (own.has(o)) { mine = true; break; } o = o.parent; } if (mine || state.riding === v.id && onHisHand(it.o) || GIVES.has(it.o.name) || (l.own && l.own(it.o))) continue;
        // (the cattle aboard the livestock hauler are its load; all of a kind are one instanced mesh: told by where they stand)
        const sh = shapeOf(it), B = it.box;   // (its box is worked out here: asked before, the check fell over the cattle on the hauler)
        if (rig.some(q => q.id === v.id) && typeof farmHaulV !== 'undefined' && /^cattle:/.test(it.o.name) && (farmHaulV.aboard || []).some(q => Math.hypot((it.box.min.x + it.box.max.x) / 2 - q.x, (it.box.min.z + it.box.max.z) / 2 - q.z) < 1.5)) continue;
        let deep = 0, T = null, where = null;
        if (B.max.y - B.min.y < 0.061) continue;   // (paint on the ground, a flat sheet: wheels roll over it)
        for (const [a, b] of A) {
          if (B.min.x > Math.max(a.x, b.x) || B.max.x < Math.min(a.x, b.x) || B.min.y > Math.max(a.y, b.y) || B.max.y < Math.min(a.y, b.y) || B.min.z > Math.max(a.z, b.z) || B.max.z < Math.min(a.z, b.z)) continue;
          T = T || treeFor(sh); const p = into(sh, a), q = into(sh, b), t = T.tri, len = a.distanceTo(b);
          visit(T, Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2]), i => { const h = segHitsTri(p, q, [t[i], t[i + 1], t[i + 2]], [t[i + 3], t[i + 4], t[i + 5]], [t[i + 6], t[i + 7], t[i + 8]]); if (h >= 0) { const d = Math.min(h, 1 - h) * len + S.tol; if (d > deep) { deep = d; where = a.clone().lerp(b, h); } } });
        }
        if (!deep) continue;
        const nm = it.name || 'unnamed ' + it.geo.type + nearBy(it.box.getCenter(new THREE.Vector3())), key = ['v', v.id, it.geo.uuid, it.i, Math.round(e[12] / 4), Math.round(e[14] / 4)].join('|'); let h = S.hits.get(key);
        if (!h) { let q = it.o, other = null; while (q && !other) { other = (state.vehicles || []).find(w => vehicleMeshes[w.id] === q); q = q.parent; } S.hits.set(key, h = { what: (other ? 'VEHICLE ' + other.name + ': ' : '') + nm, vehicle: l.name, how: 'vehicle ' + l.name + (state.riding === v.id ? ' driven' : ' moved by a script'), part: 'body', at: [e[12], e[13], e[14]].map(n => +n.toFixed(2)), thing: where.toArray().map(n => +n.toFixed(2)), size: it.box.getSize(new THREE.Vector3()).toArray().map(n => +n.toFixed(2)), copy: it.i, deep: 0, ms: 0, doing: '', step: S.step, floor: '' }); }
        event('vehicle ' + l.name, e[12], e[14], deep, ms, S.step);
        h.ms += ms; if (deep > h.deep) { h.deep = deep; h.at = [e[12], e[13], e[14]].map(n => +n.toFixed(2)); h.thing = where.toArray().map(n => +n.toFixed(2)); h.doing = String(state.moodTitle || '').slice(0, 60); }
      }
    }
  }
  S.vehicles = vehicles; S.chordsOf = chordsOf;
  // One mover, one place, one moment: a truck through a wall is one event however many parts the wall has. Its seconds are those
  // with a touch, each frame once
  S.events = new Map();
  const event = (who, x, z, cm, ms, step) => { const now = S.frames; let e = S.events.get(who); if (!e || now - e.last > 30 || Math.hypot(x - e.x, z - e.z) > 6) { if (e) S.done.push(e); S.events.set(who, e = { who, x, z, ms: 0, cm: 0, last: -1, step }); } e.x = x; e.z = z; e.cm = Math.max(e.cm, cm); if (e.last !== now) { e.ms += ms; e.last = now; } };
  S.done = []; S.event = event;
  S.report = () => ({ arms: { walking: +(S.arms.walking / 1000).toFixed(1), s: +(S.arms.ms / 1000).toFixed(2), things: [...S.arms.things].map(([what, l]) => ({ what, s: +(l.ms / 1000).toFixed(2), cm: +(l.d / U * 100).toFixed(1), at: l.at, step: l.step })).sort((a, b) => b.s - a.s).slice(0, 40) }, frames: S.frames, walked: +(S.walked / U).toFixed(0), rolled: Object.fromEntries(Object.entries(S.rolled).map(([k, d]) => [k, Math.round(d / U)])), costMs: +(S.cost / Math.max(1, S.frames)).toFixed(2), passed: S.skipNames, events: S.done.concat([...S.events.values()]).map(e => ({ who: e.who, at: [+e.x.toFixed(1), +e.z.toFixed(1)], s: +(e.ms / 1000).toFixed(2), cm: +(e.cm / U * 100).toFixed(1), step: e.step })), hits: [...S.hits.values()].map(h => ({ ...h, cm: +(h.deep / U * 100).toFixed(1), s: +(h.ms / 1000).toFixed(2) })) });
})();
