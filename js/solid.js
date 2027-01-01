// Kelo-bot-1 — js/solid.js
// Loaded after basements.js. What is drawn is solid: the one last check on every step he makes (BUG-231, BUG-232).
// Every report of him walking through something was cured at its own spot before, in lists of circles kept by hand; here
// nobody keeps a list. The shapes that are drawn say themselves what is in his way:
//   - an index of the drawn things and where they stand, brought up to date a little every frame (solidScan);
//   - his body as an upright cylinder, from what he steps over up to his shoulders (SOLID);
//   - solidFrame, called by js/scene.js once a frame when his place is known and before he is drawn, whoever moved him (a
//     walk outside, a trip indoors, a scripted move): he never comes nearer to a face than his body is thick, he slides
//     along it. One who stands in something already (an old save) may walk out of it, never deeper into it;
//   - floor plans made of the same faces (solidPlanFrame), which the way finder indoors goes round (routeInsideSteps).
// Meant to be passed are only the things in SOLID_PASS, each with its reason, and what has userData.solidPass (a reason), it or its material.
// People and animals have no still shape for the index: who keeps them gives their round bodies when asked (solid.living, a list
// of functions (x, z, reach, put(object, x, z, radius, y0, y1))).
// window.KELO_SOLID_OFF = true turns it off (for comparisons).
const SOLID = { R: 0.3, EASE: 0.38, FOOT: 0.36, TOP: 1.62, PIECE: 0.09, SCAN_MS: 0.18, REST_MS: 300, REST_R: 12, CELL: 4, WIDE: 160, COPIES: 6000, PLAN_CELL: 0.2, PLAN_MS: 1.5, PLAN_AGAIN_MS: 2500 };
const SOLID_COPIES = new Set(['chunkProxies', 'pictureBatches', 'shadowBatches', 'twins']);   // (the same things once more, for the graphics card)
// (whole words only, a name read as solidWords says them: as pieces of words the rain passed every drain and grain, the sea every seat, the reeds the paver's
// screed, 4 u wide on the road: in no index, he and every vehicle went through them, BUG-682. water: the wet itself, not what holds or moves it)
const SOLID_AIR = /\b(sky|clouds?|water(?! (tank|pump|bottle|can|heater|trough|bowl|barrel))|sea|surf|surfboard|snow|rain|gulls?|fog|stars|moon|(?<!(lid|drawer) )smoke|steam|sparks?|glow|halo|shadow|flame|dust(?! (box|hood|neck|port|bin|collector))|debris|train bellows)\b/i;   // (the train's bellows: he walks through them from car to car)
const solidWordsOf = new Map();
function solidWords(name) { let w = solidWordsOf.get(name); if (w === undefined) { if (solidWordsOf.size > 5000) solidWordsOf.clear(); solidWordsOf.set(name, w = name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[^A-Za-z]+/g, ' ').trim()); } return w; }
// Painted on a surface, not a thing: a soft shadow under a house or a tree, a mark, a pool of light. (The dark patch round his house lies flat
// 0.67 over the ground beside it: it kept him off his own wall, and he could not reach the brush for the solar panel, BUG-334)
function solidPaint(m) { return m.blending === THREE.MultiplyBlending || Boolean(m.transparent && m.depthWrite === false && m.polygonOffset); }
// Mist, smoke, steam, foam, flame, spray, dust: see-through, leaving no depth, and either lit by nothing or a ball. (No glass in the game is either)
function solidMist(m, g) { return Boolean(m.transparent && m.depthWrite === false && (m.isMeshBasicMaterial || /^Sphere/.test(g.type))); }
const SOLID_PASS = [   // (each asked of the words of a name, solidWords)
  [/\b(grass(es)?|tufts?|meadow(?! (fences|rocks))|flowers?|ferns?|reeds?|wheat|barley|canola|crop[sex]?(?! tractor)|underbrush|clover)\b(?<!cotton wheat)/i, 'soft plants bend aside'],   // (meadowFences and meadowRocks, the pastures' rails and the boulders, are none; nor is the farmhouse's sofa in cotton.wheat, a colour)
  [/^(outer Lands|far Lands|farm Ground|chore Ground|terrain|site Ground|north Patch|footprints|tracks?|roads?|streets?|paths?)\b/i, 'the ground itself'],
  [/\b(curtains?|strip ?doors?|welding ?screens?)\b/i, 'a curtain gives way']
];
const solid = { recs: new Map(), grid: new Map(), scan: null, pass: 0, at: null, body: null, hit: null, plans: new Map(), planJob: null, frames: 0, held: 0, foot: 0.36, onPut: null, onOut: null, living: [], way: null, put: true, inOf: null, rode: null, loose: null };

// --- The index -----------------------------------------------------------------------------------
// (asked of every thing in every round: the answer is kept while its material, name and shape stay the same)
const solidSaid = new WeakMap();
// What a thing is made of, not how it looks at the moment: the see-through copy the follow camera puts on a wall it looks past (js/followcam.js)
// and the Workshop's faded front leave no depth, as mist does. As long as the copy was on it the wall was in no
// list, and he went through the computer shop's cladding, waiting beside it, and stood shut in there all morning (BUG-734)
function solidOwnMat(o) {
      const f = typeof fcamFades !== 'undefined' && fcamFades.get(o), own = f && o.material === f.copy ? f.own : o.material, m = Array.isArray(own) ? own[0] : own;   // (a faded lot: its own material is the first)
      return m && m.userData && m.userData.wsBase ? Object.assign(Object.create(m), m.userData.wsBase) : m;
    }
function solidThing(o) {
      const S = solidSaid.get(o), u = o.userData, p = o.parent;
      if (S && S.worn === o.material && S.name === o.name && S.geo === o.geometry && S.up === p && S.see === (o.material && o.material.visible) && S.model === u.natureModel && S.pass === u.solidPass) return S.yes;
      const yes = solidThingLook(o);
      solidSaid.set(o, { worn: o.material, name: o.name, geo: o.geometry, up: p, see: o.material && o.material.visible, model: u.natureModel, pass: u.solidPass, yes });
      return yes;
    }
function solidThingLook(o) {
      if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return false;
      const m = solidOwnMat(o);
      if (!m || m.visible === false || m.blending === THREE.AdditiveBlending || solidPaint(m) || solidMist(m, o.geometry) || m.side === THREE.BackSide || SOLID_AIR.test(solidWords(o.name || ''))) return false;
      if (m.userData && (m.userData.seasonal || m.userData.solidPass)) return false;   // (a tree's crown: twigs and needles give way, its trunk does not)
      if (o.userData.gravity !== undefined && o.userData.life !== undefined) return false;   // (drops and splinters in the air)
      if (/^(grass|flowers)$/.test(o.userData.fx || '')) return false;   // (the tufts and wild flowers round the camera have no name: they bent for nobody, and he went round them)
      let q = o;
      for (let i = 0; q && i < 4; i++, q = q.parent) if ((q.userData && (q.userData.solidPass || q.userData.natureModel === 'reeds')) || (q.name && SOLID_PASS.some(p => p[0].test(solidWords(q.name))))) return false;
      return true;
    }
function solidSame(a, b) { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; }
const _solidBox = new THREE.Box3(), _solidM = new THREE.Matrix4(), _solidInv = new THREE.Matrix4(), _solidV = new THREE.Vector3();
function solidCells(r, fn) {
      const C = SOLID.CELL, b = r.b;
      for (let i = Math.floor(b[0] / C), i1 = Math.floor(b[3] / C); i <= i1; i++) for (let j = Math.floor(b[2] / C), j1 = Math.floor(b[5] / C); j <= j1; j++) fn(i * 100003 + j);
    }
// (solid.onPut(rec), solid.onOut(rec): told of every thing that came to stand somewhere, or is gone from there. js/vehiclesolid.js)
function solidOut(r) { if (solid.onOut) solid.onOut(r); solidCells(r, k => { const s = solid.grid.get(k); if (s) { s.delete(r); if (!s.size) solid.grid.delete(k); } }); }
// (taken away for good, told by who takes it: out of the way at once, not a round over everything later)
function solidGone(o) { const K = solid.recs.get(o); if (K) { K.list.forEach(solidOut); solid.recs.delete(o); } }
function solidPut(o, i, m, moved, hand = -1e9) {   // (one thing, or one copy of an instanced shape, where it stands now)
      const g = o.geometry;
      if (!g.boundingBox) g.computeBoundingBox();
      const b = _solidBox.copy(g.boundingBox).applyMatrix4(m), e = [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z];
      // (what is nowhere, wider than any building, a big sheet laid flat, or lower than he steps is not in his way)
      if (!e.every(Number.isFinite) || ((e[3] - e[0] > SOLID.WIDE || e[5] - e[2] > SOLID.WIDE) && !(o.userData && o.userData.solidWide))) return null;
      if (/Plane|Circle|Shape/.test(g.type) && e[3] - e[0] > 12 && e[5] - e[2] > 6) return null;
      const r = { o, i, b: e, m: Array.from(m.elements), geo: g, moved, hand, cells: null };
      solidCells(r, k => { let s = solid.grid.get(k); if (!s) solid.grid.set(k, s = new Set()); s.add(r); });
      if (solid.onPut) solid.onPut(r);
      return r;
    }
function solidSameBox(a, b) { if (!a.boundingBox) a.computeBoundingBox(); if (!b.boundingBox) b.computeBoundingBox(); const p = a.boundingBox, q = b.boundingBox; return p.min.distanceTo(q.min) < 1e-3 && p.max.distanceTo(q.max) < 1e-3; }
function* solidLook(o) {
      let K = solid.recs.get(o);
      const e = o.matrixWorld.elements, many = o.isInstancedMesh, v = many ? o.instanceMatrix.version + ':' + o.count : 0;
      if (K && K.geo === o.geometry && K.v === v && solidSame(K.m, e)) { K.pass = solid.pass; return; }
      const fresh = !K;
      // (its shape only written anew, the same outline at the same place, is not moved: a wall he stood waiting at was taken for a thing in his hands, and he went through it, BUG-656)
      const still = K && !many && K.v === v && K.list.length === 1 && solidSame(K.m, e) && solidSameBox(K.geo, o.geometry) ? K : null;
      if (K) K.list.forEach(solidOut);
      // (moved right by him: in his hands, for as long as he keeps it there without moving, too)
      const by = m => Math.hypot(m[12] - keloGroup.position.x, m[14] - keloGroup.position.z) < 1.8, near = !fresh && !still && !many && by(e) && by(K.m), hand = near ? solid.frames : fresh ? -1e9 : K.hand;
      K = { m: Array.from(e), geo: o.geometry, v, pass: solid.pass, list: [], moved: still ? still.moved : fresh ? -1e9 : solid.frames, hand: hand };
      if (!fresh && !still) solidStirs.add(o);
      solid.recs.set(o, K);
      if (!many) { const r = solidPut(o, -1, o.matrixWorld, K.moved, K.hand); if (r) K.list.push(r); return; }
      if (o.count > SOLID.COPIES) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, _solidM);
        const r = solidPut(o, i, _solidM.premultiply(o.matrixWorld), K.moved, K.hand);
        if (r) K.list.push(r);
        if (i % 16 === 15) yield;
      }
    }
function* solidScan() {
      for (;;) {
        solid.pass++;
        const st = [scene];
        while (st.length) {
          const o = st.pop();
          if (!solidThere(o) || SOLID_COPIES.has(o.name) || o === keloGroup || o.userData.solidLiving) continue;   // (his pet and his robot friend make way for him, js/companions.js)
          if (o.isMesh && solidThing(o)) yield* solidLook(o);
          for (let i = o.children.length - 1; i >= 0; i--) st.push(o.children[i]);
          yield;
        }
        // (gone, or not drawn any more)
        for (const [o, K] of solid.recs) if (K.pass !== solid.pass) { K.list.forEach(solidOut); solid.recs.delete(o); }
        yield true;
      }
    }
// Between two rounds over everything it rests (REST_MS): then only what moved lately and stands near him is looked at, every frame
const solidStirs = new Set();
function solidLookAll(o) { for (const s = solidLook(o); !s.next().done;); }
// What he rides, as a list of one: with all its parts it moves in every frame and is never in his way, so it is brought up to date when he gets out
function solidUnder() { const m = state.riding && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[state.riding]; return m ? [m] : null; }
function solidRideFrame() {
      if (solid.rode === state.riding) return;
      const m = solid.rode && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[solid.rode];
      if (m) m.traverse(o => { if (solid.recs.has(o) && !o.isInstancedMesh) solidLookAll(o); });
      // (and what came along with it, a trailer and its load: on a slow machine the list still had them where they were a moment ago, askew, and shut him in beside the pickup for up to 4 s)
      if (m) for (const id in vehicleMeshes) { const q = vehicleMeshes[id]; if (q && q !== m && Math.hypot(q.position.x - m.position.x, q.position.z - m.position.z) < 30) { q.updateMatrixWorld(); q.traverse(o => { const K = solid.recs.get(o); if (K && !o.isInstancedMesh && !solidSame(K.m, o.matrixWorld.elements)) solidLookAll(o); }); } }
      solid.rode = state.riding; solid.restTill = 0;
    }
function solidStirFrame() {
      const p = keloGroup.position, under = solidUnder();
      for (const o of solidStirs) {
        const K = solid.recs.get(o), e = o.matrixWorld.elements;
        if (!K || solid.frames - K.moved > 60) { solidStirs.delete(o); continue; }
        if (!o.isInstancedMesh && Math.abs(e[12] - p.x) < SOLID.REST_R && Math.abs(e[14] - p.z) < SOLID.REST_R && !solidSame(K.m, e) && !(under && solidIsOwn(o, under))) solidLookAll(o);
      }
    }
// A vehicle just made near him, or its model just come, is looked at before the round over everything comes to it: the airplane he had only
// just built was in no list as he walked round it, and he went through its struts. One vehicle a frame is asked, a few parts of it put in
const solidNew = { n: 0, todo: [] };
function solidNewFrame() {
      const N = solidNew;
      if (!N.todo.length && typeof vehicleMeshes !== 'undefined') {
        const ids = Object.keys(vehicleMeshes), id = ids[N.n = (N.n + 1) % (ids.length || 1)], m = id && String(state.riding) !== id ? vehicleMeshes[id] : null;
        if (m && m.parent && Math.hypot(m.position.x - keloGroup.position.x, m.position.z - keloGroup.position.z) < SOLID.REST_R) m.traverseVisible(o => { if (o.isMesh && !solid.recs.has(o) && solidThing(o)) N.todo.push(o); });
      }
      for (let i = 0; i < 24 && N.todo.length; i++) { const o = N.todo.pop(); if (o.parent && !solid.recs.has(o) && solidShown(o)) { o.updateWorldMatrix(true, false); solidLookAll(o); } }
    }
function solidScanFrame(ms = 0) {
      const t0 = performance.now();
      if (!ms) { if (solid.pass > 2 && t0 < solid.restTill) { solidStirFrame(); return true; } ms = SOLID.SCAN_MS; }
      if (!solid.scan) solid.scan = solidScan();
      for (let n = 1; ; n++) { if (solid.scan.next().value === true) { solid.restTill = t0 + SOLID.REST_MS * (state.riding ? 4 : 1); return true; } if (n % 8 === 0 && performance.now() - t0 >= ms) return false; }
    }

// --- Faces near him ------------------------------------------------------------------------------
// A shape's triangles in boxes of a few in a row: the same boxes the camera's rays use (js/rayfast.js)
const solidTrees = new WeakMap();
function solidTreeOf(g) {   // its boxes, if they are made (here, or by a ray of the camera's)
      const pos = g.attributes.position, index = g.index, key = index || pos, tris = Math.floor((index ? index.count : pos.count) / 3), pv = rayFastVersion(pos), iv = rayFastVersion(index);
      const T = solidTrees.get(key);
      if (T && T.pos === pos && T.pv === pv && T.iv === iv && T.tris === tris) return T;
      const F = rayFastTrees.get(key);
      if (!F || !F.levels || F.pos !== pos || F.pv !== pv || F.iv !== iv || Math.floor(F.count / 3) !== tris) return null;
      const N = { pos, index, pv, iv, tris, levels: F.levels };
      solidTrees.set(key, N);
      return N;
    }
// Made a few thousand triangles at a time (a building's shell in one go stood the game still for a tenth of a second):
// the same boxes as rayFastBuild (js/rayfast.js)
function* solidTreeSteps(g) {
      if (solidTreeOf(g)) return;
      const pos = g.attributes.position, index = g.index, tris = Math.floor((index ? index.count : pos.count) / 3), R = RAY_FAST.ROW, levels = [], pv = rayFastVersion(pos), iv = rayFastVersion(index);
      let n = Math.ceil(tris / R), box = new Float64Array(n * 6);
      for (let b = 0; b < n; b++) {
        let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
        for (let i = b * R * 3, e = Math.min(tris, (b + 1) * R) * 3; i < e; i++) {
          const v = index ? index.getX(i) : i, x = pos.getX(v), y = pos.getY(v), z = pos.getZ(v);
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
        const p = 1e-6 + 1e-6 * Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1), Math.abs(z0), Math.abs(z1));
        box.set([x0 - p, y0 - p, z0 - p, x1 + p, y1 + p, z1 + p], b * 6);
        if (b % 64 === 63) yield;
      }
      if (n) levels.push(box);
      while (n > R) {
        const m = Math.ceil(n / R), up = new Float64Array(m * 6);
        for (let b = 0; b < m; b++) {
          for (let k = 0; k < 3; k++) { up[b * 6 + k] = Infinity; up[b * 6 + 3 + k] = -Infinity; }
          for (let c = b * R, e = Math.min(n, c + R); c < e; c++) for (let k = 0; k < 3; k++) { up[b * 6 + k] = Math.min(up[b * 6 + k], box[c * 6 + k]); up[b * 6 + 3 + k] = Math.max(up[b * 6 + 3 + k], box[c * 6 + 3 + k]); }
        }
        levels.push(box = up); n = m;
        yield;
      }
      if (rayFastVersion(pos) === pv && rayFastVersion(index) === iv) solidTrees.set(index || pos, { pos, index, pv, iv, tris, levels });
    }
function solidTree(g) {
      let T = solidTreeOf(g);
      if (!T) { for (const s = solidTreeSteps(g); !s.next().done;); T = solidTreeOf(g); }
      return T;
    }
// (from the world into a thing's own numbers: worked out once for as long as it stands there. Asked eight to ten times for every step he takes)
function solidBack(r) { if (r.i === undefined || !Array.isArray(r.m)) return _solidInv.fromArray(r.m).invert(); return r.back || (r.back = new THREE.Matrix4().fromArray(r.m).invert()); }
// Every triangle of a thing that may come within a box of the world: fn(nine numbers, in the world)
const SOLID_WHOLE = { start: 0, count: Infinity };
const _solidTri = new Float64Array(9), _solidRuns = [];
function solidTriangles(r, x0, y0, z0, x1, y1, z1, fn) {
      const T = solidTree(r.geo), R = RAY_FAST.ROW, m = r.m, range = r.geo.userData.solidWhole ? SOLID_WHOLE : r.geo.drawRange;   // (solidWhole: a part of it is left out of the picture only, js/farmhouse.js)
      if (!T.levels.length) return;
      _solidBox.min.set(x0, y0, z0); _solidBox.max.set(x1, y1, z1); _solidBox.applyMatrix4(solidBack(r));
      const a = _solidBox.min, b = _solidBox.max, lx0 = a.x, ly0 = a.y, lz0 = a.z, lx1 = b.x, ly1 = b.y, lz1 = b.z, st = _solidRuns, t = _solidTri, from = Math.floor(range.start / 3), to = Math.min(T.tris, range.count === Infinity ? T.tris : Math.floor((range.start + range.count) / 3));
      st.length = 0;
      const top = T.levels.length - 1;
      for (let i = T.levels[top].length / 6 - 1; i >= 0; i--) st.push(top, i);
      while (st.length) {
        const i = st.pop(), l = st.pop(), B = T.levels[l], q = i * 6;
        if (B[q] > lx1 || B[q + 3] < lx0 || B[q + 1] > ly1 || B[q + 4] < ly0 || B[q + 2] > lz1 || B[q + 5] < lz0) continue;
        if (l) { for (let c = Math.min(T.levels[l - 1].length / 6, (i + 1) * R) - 1; c >= i * R; c--) st.push(l - 1, c); continue; }
        for (let k = Math.max(from, i * R), e = Math.min(to, (i + 1) * R); k < e; k++) {
          for (let j = 0; j < 3; j++) {
            const n = T.index ? T.index.getX(k * 3 + j) : k * 3 + j, x = T.pos.getX(n), y = T.pos.getY(n), z = T.pos.getZ(n);
            t[j * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; t[j * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; t[j * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
          }
          if (Math.max(t[1], t[4], t[7]) < y0 || Math.min(t[1], t[4], t[7]) > y1 || Math.max(t[0], t[3], t[6]) < x0 || Math.min(t[0], t[3], t[6]) > x1 || Math.max(t[2], t[5], t[8]) < z0 || Math.min(t[2], t[5], t[8]) > z1) continue;
          fn(t);
        }
      }
    }
// The nearest point, seen from above, of a triangle's part between two heights: { d, x, z } (d = 0: over or under him)
const _solidNear = { d: 0, x: 0, z: 0 }, _solidPoly = new Float64Array(30), _solidPoly2 = new Float64Array(30);
function solidNearest(t, x, z, y0, y1) {
      let P = _solidPoly, Q = _solidPoly2, n = 3;
      for (let i = 0; i < 9; i++) P[i] = t[i];
      for (const [h, s] of [[y0, 1], [y1, -1]]) {   // (cut off below, then above)
        let k = 0;
        for (let i = 0; i < n; i++) {
          const a = i * 3, b = ((i + 1) % n) * 3, da = (P[a + 1] - h) * s, db = (P[b + 1] - h) * s;
          if (da >= 0) { Q[k] = P[a]; Q[k + 1] = P[a + 1]; Q[k + 2] = P[a + 2]; k += 3; }
          if ((da >= 0) !== (db >= 0)) { const u = da / (da - db); Q[k] = P[a] + (P[b] - P[a]) * u; Q[k + 1] = h; Q[k + 2] = P[a + 2] + (P[b + 2] - P[a + 2]) * u; k += 3; }
        }
        n = k / 3; if (!n) return null;
        const s2 = P; P = Q; Q = s2;
      }
      let best = Infinity, bx = 0, bz = 0, pos = 0, neg = 0;
      for (let i = 0; i < n; i++) {
        const a = i * 3, b = ((i + 1) % n) * 3, ax = P[a], az = P[a + 2], dx = P[b] - ax, dz = P[b + 2] - az, L = dx * dx + dz * dz;
        const cr = dx * (z - az) - dz * (x - ax);
        if (cr > 1e-12) pos++; else if (cr < -1e-12) neg++;
        const u = L > 1e-14 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, px = ax + dx * u, pz = az + dz * u, d = (px - x) * (px - x) + (pz - z) * (pz - z);
        if (d < best) { best = d; bx = px; bz = pz; }
      }
      const O = _solidNear;
      O.d = n > 2 && (pos === 0) !== (neg === 0) && Math.max(pos, neg) === n ? 0 : Math.sqrt(best); O.x = bx; O.z = bz;
      return O;
    }
// There: drawn, or only not drawn because the camera is far off (userData.solidKept, set by who hides it for that). What is in his
// way never hangs on where somebody looks from; a stand-in painted for a camera far away has userData.solidPass
function solidThere(o) { return o.visible || o.userData.solidKept === true; }
function solidShown(o) { while (o) { if (!solidThere(o)) return false; o = o.parent; } return true; }
// The gloves he has on, each pair an object of its own laid on his hands every frame (js/weldgloves.js, js/workgloves.js, js/nitrilegloves.js): his, as his hands are. A pair that
// lies somewhere is a thing. (the last check on what he pushes took them for something in the barrow's way, BUG-805; so did the excavator's, BUG-547)
function solidWorn() {
      const out = [], sets = [typeof weldGloves !== 'undefined' ? weldGloves : null, typeof nitrileGloves !== 'undefined' ? nitrileGloves : null, ...(typeof wgMore !== 'undefined' ? wgMore : [])];
      for (const q of sets) if (q) for (const k of ['left', 'right']) if (q[k] && q[k].at === 'on' && q[k].group) out.push(q[k].group);
      // (and his snowshoes or skis with their poles, on his feet or his back, js/snowgear.js)
      const snow = typeof gearWorn === 'function' && typeof gearParts !== 'undefined' ? gearWorn() || (typeof gearCarried === 'function' && gearCarried()) : null; if (snow && gearParts[snow]) out.push(...gearParts[snow]);
      return out;
    }
function solidOwn() {   // (what is his: in his hands, under him, or the thing he is climbing into or pushing)
      const own = [keloGroup, ...solidWorn()];
      if (typeof carriedObject !== 'undefined' && carriedObject) own.push(carriedObject);
      if (typeof keloHeldTool !== 'undefined' && keloHeldTool.obj) own.push(keloHeldTool.obj);
      if (typeof jobToolGoing !== 'undefined' && jobToolGoing) own.push(jobToolGoing);
      if (typeof bikeInHand === 'function' && bikeInHand()) own.push(bikeInHand());
      // (what he pushes, with the goods on it: standing still while he worked it went on his planner's map as a thing in the way, and he looked for a way round his own roller, BUG-805)
      if (typeof pushHeld !== 'undefined' && pushHeld) { if (pushHeld.group) own.push(pushHeld.group); if (pushHeld.goods && pushHeld.goods.group) own.push(pushHeld.goods.group); }
      if (typeof vehicleMeshes !== 'undefined' && state.riding && vehicleMeshes[state.riding]) own.push(vehicleMeshes[state.riding]);
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.into) own.push(indoorTrip.into, ...(indoorTrip.into.userData && indoorTrip.into.userData.solidWith || []));   // (a gondola, and with it its bar, a carousel, a cab: from the step in to the step out)
      return own;
    }
function solidIsOwn(o, own) { while (o) { if (own.includes(o)) return true; o = o.parent; } return false; }
// THE question what stands in a box of the world, for everybody (docs/COLLISION.md: one registry, one question): the things of
// the index whose boxes meet it, that are shown and not part of one of the objects in `own`. Faces: solidTriangles(rec, box, fn).
function solidNear(x0, y0, z0, x1, y1, z1, own = []) {
      const out = [], C = SOLID.CELL, seen = new Set();
      for (let i = Math.floor(x0 / C), i1 = Math.floor(x1 / C); i <= i1; i++) for (let j = Math.floor(z0 / C), j1 = Math.floor(z1 / C); j <= j1; j++) {
        const s = solid.grid.get(i * 100003 + j);
        if (s) for (const r of s) {
          const b = r.b;
          if (seen.has(r) || b[0] > x1 || b[3] < x0 || b[2] > z1 || b[5] < z0 || b[1] > y1 || b[4] < y0) continue;
          seen.add(r);
          if (solidShown(r.o) && !solidIsOwn(r.o, own)) out.push(r);
        }
      }
      return out;
    }
function solidAround(x, z, y, reach) {   // the things that may touch a body at (x, z) with its soles at y
      // (what moves by itself is brought along by somebody, mostly by him: a tool, a glove, a cart. A vehicle and a door are solid)
      const near = () => solidNear(x - reach, y + solid.foot, z - reach, x + reach, y + SOLID.TOP, z + reach, solidOwn());
      let list = near(), stirred = false;
      // (a door that began to move since the last round: where it is now)
      for (const r of list) if (r.i < 0 && !solidSame(r.m, r.o.matrixWorld.elements)) { stirred = true; solidLookAll(r.o); }
      if (stirred) list = near();
      const out = list.filter(r => (solid.frames - r.moved >= 40 && solid.frames - r.hand >= 1200) || solidDoor(r.o) || solidVehicle(r.o)).filter(r => !(solid.inOf && solid.inOf.has(solid.parts ? r.o : solidModel(r.o))));
      for (const give of solid.living) give(x, z, reach, (o, bx, bz, r, y0, y1) => { if (Math.abs(bx - x) < reach + r && Math.abs(bz - z) < reach + r && y0 < y + SOLID.TOP && y1 > y + solid.foot) out.push({ o, i: -1, round: r, x: bx, z: bz, b: [bx - r, y0, bz - r, bx + r, y1, bz + r], moved: -1e9 }); });
      return out;
    }
// What stands still there (not a door, a vehicle, somebody, nor what is being moved about): what a map of ways may count on
function solidStill(x, z, y, reach) { return solidNear(x - reach, y + SOLID.FOOT, z - reach, x + reach, y + SOLID.TOP, z + reach, solidOwn()).filter(r => solid.frames - r.moved >= 40 && solid.frames - r.hand >= 1200 && !solidDoor(r.o) && !solidVehicle(r.o)); }
function solidVehicle(o) { if (typeof vehicleMeshes === 'undefined') return false; while (o) { if (o.userData && (o.userData.vehicleId !== undefined || o.userData.solidMover)) return true; for (const id in vehicleMeshes) if (vehicleMeshes[id] === o) return true; o = o.parent; } return false; }
// The room a body at (x, z) has among those things: how far the nearest face is from its middle, up to `most`
function solidRoom(list, x, z, y, most) {
      const y0 = y + solid.foot, y1 = y + SOLID.TOP, H = { d: most, x: 0, z: 0, r: null };
      for (const r of list) {
        if (r.b[0] > x + H.d || r.b[3] < x - H.d || r.b[2] > z + H.d || r.b[5] < z - H.d || r.b[1] > y1 || r.b[4] < y0) continue;
        if (r.round) { const D = Math.hypot(x - r.x, z - r.z), d = Math.max(0, D - r.round); if (d < H.d) { const k = D > 1e-6 ? r.round / D : 0; H.d = d; H.x = r.x + (x - r.x) * k; H.z = r.z + (z - r.z) * k; H.r = r; } continue; }
        solidTriangles(r, x - H.d, y0, z - H.d, x + H.d, y1, z + H.d, t => {
          // (seen from above its box is no nearer than what is found already: nor is it)
          const ax = Math.max(Math.min(t[0], t[3], t[6]) - x, 0, x - Math.max(t[0], t[3], t[6])), az = Math.max(Math.min(t[2], t[5], t[8]) - z, 0, z - Math.max(t[2], t[5], t[8])); if (ax * ax + az * az > H.d * H.d * 1.000001) return;
          const N = solidNearest(t, x, z, y0, y1); if (N && N.d < H.d) { H.d = N.d; H.x = N.x; H.z = N.z; H.r = r; } });
      }
      return H;
    }

// A door's leaf (userData.solidDoor): solid to his body while it is shut, no reason to plan another way
function solidDoorOf(o) { while (o) { if (o.userData && o.userData.solidDoor) return o; o = o.parent; } return null; }   // (the door it is a part of)
function solidDoor(o) { return solidDoorOf(o) !== null; }

// --- The last check ------------------------------------------------------------------------------
// From a to b, a hand's breadth at a time: { x, z, hit } where he may stand. Near a face he goes along it.
function solidMove(a, b, y) {
      const far = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(far / SOLID.PIECE)), list = solidAround((a.x + b.x) / 2, (a.z + b.z) / 2, y, far / 2 + SOLID.R + 0.1);
      if (!list.length) return { x: b.x, z: b.z, hit: null };
      let x = a.x, z = a.z, hit = null;
      const dx = (b.x - a.x) / n, dz = (b.z - a.z) / n;
      for (let i = 0; i < n; i++) {
        // (one who is in something already may not come deeper into it, and may walk out)
        const had = solidRoom(list, x, z, y, SOLID.R), need = Math.min(SOLID.R, had.d);
        let nx = x + dx, nz = z + dz, ok = false;
        for (let k = 0; k < 4; k++) {
          const H = solidRoom(list, nx, nz, y, SOLID.R);
          if (H.d >= need - 1e-4) { ok = true; break; }
          hit = H.r;
          if (H.d < 1e-4) break;
          const p = need - H.d + 1e-3; nx += (nx - H.x) / H.d * p; nz += (nz - H.z) / H.d * p;
        }
        if (!ok || Math.hypot(nx - x, nz - z) > SOLID.PIECE * 2.5) break;   // (a corner: he stands)
        x = nx; z = nz;
      }
      return { x, z, hit };
    }
// On his way his knees and shins swing out further than his body is thick: with room beside him he keeps SOLID.EASE from a face,
// a little further off with every step (a quarter of the step at most). Never nearer to the other side: in a narrow place the middle
function solidEase(q, y, step) {
      const E = SOLID.EASE, list = solidAround(q.x, q.z, y, E + 0.02);
      if (!list.length) return false;
      const H = solidRoom(list, q.x, q.z, y, E), d = H.d;
      if (!H.r || d >= E - 0.002 || d < SOLID.R - 0.01) return false;   // (nearer than his body is thick he is in something: that is the check's own affair)
      const k = Math.min(E - d, step * 0.25) / d, x = q.x + (q.x - H.x) * k, z = q.z + (q.z - H.z) * k;
      if (solidRoom(list, x, z, y, E).d < d + 1e-4) return false;
      q.x = x; q.z = z; return true;
    }
// Something was set down on him, or grew round him: held in it for half a second, he is let out of it, and of nothing else
// (solidPutIn). Nothing brings him in there but that and being put: the check keeps him SOLID.R away.
function solidLetOut(a, want, q, y) {
      const now = performance.now();
      if (solid.inOf || !q.hit || Math.hypot(q.x - a.x, q.z - a.z) > 0.3 * Math.hypot(want.x - a.x, want.z - a.z)) { solid.inSince = 0; return; }
      const list = solidAround(q.x, q.z, y, SOLID.R + 0.1);
      if (solidRoom(list, q.x, q.z, y, SOLID.R).d >= SOLID.R - 0.05 && !solidWithin(list, q.x, q.z, y)) { solid.inSince = 0; return; }
      if (!solid.inSince) solid.inSince = now;
      if (now - solid.inSince >= 500) { solid.inSince = 0; solidPutIn(q.x, q.z, y, !solidWithin(list, q.x, q.z, y)); }
    }
// He stands somewhere he did not walk to (the first frame, an old save, a script that set him down): what he stands in there, if
// anything, is no wall to him until he is clear of it. Everything else is, as ever.
// (parts: only touching the edge of something, he is let out of that piece alone. A clamp lying at the table's edge opened the whole table to him: he walked into it, BUG-656)
function solidPutIn(x, z, y, parts = false) {
      const own = solidOwn(), here = solidNear(x - SOLID.R, y + solid.foot, z - SOLID.R, x + SOLID.R, y + SOLID.TOP, z + SOLID.R, own).filter(r => solidRoom([r], x, z, y, SOLID.R).d < SOLID.R - 0.05 || solidWithin([r], x, z, y));
      solid.parts = parts; solid.inOf = here.length ? new Set(here.map(r => (parts ? r.o : solidModel(r.o)))) : null;
    }
// The model a mesh belongs to: its vehicle, or the group it was made in (not the collection of many that group stands in)
function solidModel(o) {
      if (typeof vehicleMeshes !== 'undefined') for (let q = o; q; q = q.parent) for (const id in vehicleMeshes) if (vehicleMeshes[id] === q) return q;
      for (let i = 0; i < 3 && o.parent && o.parent !== scene && o.parent.children.length <= 12 && !/^(farm|farm2|la-world)$/.test(o.parent.name); i++) o = o.parent;
      return o;
    }
// Is his middle inside something closed? An odd number of faces whichever way he looks: to all four sides and up. (Toward +x alone the
// ramps' coping of the rail bridge, one open mesh 359 u long, had him inside it on open ground all over the north yard: he stopped 2.1 u
// short of the pickup's door, "I can't get over to the pickup", and its walls were none to him)
const SOLID_WAYS = [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1]];   // (axis, direction)
// (the farmhouse's rooms are joined to one shape a surface, geometry.userData.solidWhole: with panelling on every side he is in a room, not in a thing)
function solidWithin(list, x, z, y) {
      const p = [x + 1.3e-4, y + (SOLID.FOOT + SOLID.TOP) / 2 + 2.1e-4, z + 1.7e-4];   // (a hair off: straight at the edge between two triangles both count)
      return list.some(r => !r.round && !r.geo.userData.solidWhole && r.b[0] <= x && r.b[3] >= x && r.b[2] <= z && r.b[5] >= z && SOLID_WAYS.every(([a, s]) => {
        const lo = [...p], hi = [...p], u = (a + 1) % 3, v = (a + 2) % 3;
        if (s > 0) hi[a] = r.b[a + 3] + 0.1; else lo[a] = r.b[a] - 0.1;
        let n = 0; solidTriangles(r, lo[0], lo[1], lo[2], hi[0], hi[1], hi[2], t => { if (solidRayHits(t, p, a, u, v, s)) n++; });
        return n % 2 === 1;
      }));
    }
function solidRayHits(t, p, a, u, v, s) {   // (does the line from p along axis a, u and v the other two, toward s go through the triangle?)
      const e = (i, j) => (t[j + u] - t[i + u]) * (p[v] - t[i + v]) - (t[j + v] - t[i + v]) * (p[u] - t[i + u]), A = e(0, 3), B = e(3, 6), C = e(6, 0), D = A + B + C;
      if (!((A >= 0 && B >= 0 && C >= 0) || (A <= 0 && B <= 0 && C <= 0)) || D === 0) return false;
      return ((B * t[a] + C * t[a + 3] + A * t[a + 6]) / D - p[a]) * s > 0;
    }
// Sitting, lying, climbing, riding, flying: his body is where that puts it, and is not kept out of what holds him
const SOLID_SEATS = new Set(['sit', 'read', 'type', 'eat', 'sitGround', 'sleep', 'doze']);   // (js/kelo-clips.js: what he does down on a thing)
function solidFree() {
      if (solid.loose) return true;   // (let through once: solidShutIn)
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.into && !indoorTrip.path) return true;
      if (state.riding || (state.isSleeping && !keloSim.walking) || (typeof vehClimb !== 'undefined' && vehClimb) || (typeof keloClipHolds === 'function' && keloClipHolds()) || (typeof farmLife !== 'undefined' && farmLife.pose)) return true;   // (farmLife.pose: on the farmhouse's chair or bed, js/farmhouselife.js)
      if (!keloSim.walking && (state.currentLocKey === 'bed' || (state.currentLocKey === 'couch' && typeof HOUSE !== 'undefined' && HOUSE.sofaSeat && Math.hypot(keloGroup.position.x - HOUSE.sofaSeat.x, keloGroup.position.z - HOUSE.sofaSeat.z) < 0.05)) || (typeof readingSeat === 'function' && readingSeat()) || (typeof solarStand === 'function' && solarStand())) return true;
      if (typeof keloCarriedBy !== 'undefined' && keloCarriedBy) return true;
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active ? indoorTrip : null;
      if (typeof makerSeat !== 'undefined' && makerSeat) return true;   // (a seat he made and carried out: he backs onto it)
      // (down on any seat inside or in Los Angeles: held off it by the seat itself he sat in the air 40 cm beside a table's chair, BUG-259)
      const sits = typeof keloClip !== 'undefined' && SOLID_SEATS.has(keloClip.req);
      return Boolean(trip && (trip.ride || trip.rideTail > 0 || (trip.pose && !trip.path && (trip.seated || sits))));
    }
// Where he can stand for work at (x, z), facing face: there, or where the thing itself keeps him off it the nearest spot he may stand on,
// straight back from it before any other (so that his hands still come to it). At most 0.6 u away; null: nowhere near
function solidStandSpot(x, z, face = null) {
      if (solid.pass < 2 || window.KELO_SOLID_OFF || (indoorTrip.active && indoorTrip.pos)) return { x, z };
      const y = keloFloorAt(x, z), list = solidAround(x, z, y, 1.4), free = (a, b) => solidRoom(list, a, b, y, SOLID.R + 0.02).d >= SOLID.R + 0.02 && !solidWithin(list, a, b, y);
      if (free(x, z)) return { x, z };
      for (let d = 0.1; d <= 0.61; d += 0.1) {
        const k0 = face === null ? 0 : face + Math.PI;
        for (let i = 0; i < 12; i++) { const a = k0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (free(p.x, p.z)) return p; }
      }
      return null;
    }
// Outdoors: what he walks up to is itself a solid thing (his bed, a wall, a machine): beside it is there. How near counts, for
// js/scene.js arrivalRadius: the nearest spot he can stand on, and an arm's length (the planner's squares are 0.75 wide)
function solidArrival(target) {
      const now = performance.now(), here = Math.hypot(target.x - state.botPos.x, target.z - state.botPos.z);
      let N = solid.near;
      if (!N || N.x !== target.x || N.z !== target.z || now - N.at >= 2000) {
        let r = 0;
        if (solid.pass > 1 && !window.KELO_SOLID_OFF && !(indoorTrip.active && indoorTrip.pos) && !state.riding && here < 8) {
          const y = keloFloorAt(target.x, target.z), list = solidAround(target.x, target.z, y, 2.4), free = (x, z) => solidRoom(list, x, z, y, SOLID.R).d >= SOLID.R && !solidWithin(list, x, z, y);
          if (!free(target.x, target.z)) for (let d = 0.2; d <= 2 && !r; d += 0.2) for (let k = 0; k < 12 && !r; k++) if (free(target.x + Math.cos(k * Math.PI / 6) * d, target.z + Math.sin(k * Math.PI / 6) * d)) r = d;
        }
        const same = N && N.x === target.x && N.z === target.z;
        N = solid.near = { x: target.x, z: target.z, at: now, r, best: same ? N.best : here, since: same ? N.since : now };
      }
      // (the arm's length only once he gets no nearer, or on the last piece of a way that does not lead all the way there, as to his bed:
      // stopped 0.9 u from the wheel he was to kneel at, the tow was given up)
      if (here < N.best - 0.05) { N.best = here; N.since = now; }
      return N.r ? N.r + (typeof currentPathPartial !== 'undefined' && currentPathPartial && currentPath.length <= 1 ? 1 : now - N.since > 350 ? 0.7 : 0.1) : 0;
    }
// Once a frame, js/scene.js: keloGroup stands where this frame wants him. Moves him (and his place in the state) to where he may stand.
function solidFrame() {
      solid.frames++; solid.hit = null;
      if (solid.loose) solidLooseFrame();
      if (window.KELO_SOLID_OFF || !keloGroup || typeof rayFastBuild !== 'function') { solid.at = null; return; }
      const p = keloGroup.position, L = solid.at, d = L ? Math.hypot(p.x - L.x, p.z - L.z) : Infinity;
      solidRideFrame();
      if (!L || d > 1e-5 || state.riding || solid.frames % 30 === 0) solidScanFrame();
      if (solid.pass > 1) solidNewFrame();
      if (solidFree()) { solid.at = { x: p.x, z: p.z, y: p.y }; return; }
      if (d > 1.5 || Math.abs(p.y - L.y) > 1.2) { solid.at = { x: p.x, z: p.z, y: p.y }; solid.put = true; solidScanFrame(4); return; }   // (put somewhere else: a trip's start, a train)
      if (d < 1e-5) return;
      const trip = indoorTrip.active && indoorTrip.pos ? indoorTrip : null, y = trip ? trip.pos.y : keloFloorAt(p.x, p.z);
      // (on stairs the treads ahead are higher than one step: they are what he walks on)
      solid.foot = trip && trip.path && trip.path.length && Math.abs(trip.path[0].y - y) > 0.03 ? 0.75 : SOLID.FOOT;
      if (solid.inOf) { const was = solid.inOf; solidPutIn(L.x, L.z, y, solid.parts); if (solid.inOf) for (const o of solid.inOf) if (!was.has(o)) solid.inOf.delete(o); if (solid.inOf && !solid.inOf.size) solid.inOf = null; }
      else if (solid.put && solid.pass > 1) { solid.put = false; solidPutIn(L.x, L.z, y); }
      const q = solidMove(L, p, y);
      solidLetOut(L, p, q, y);
      const eased = !solid.inOf && (trip ? trip.path && trip.path.length : typeof keloSim !== 'undefined' && keloSim.walking) && solidEase(q, y, Math.min(0.2, Math.hypot(q.x - L.x, q.z - L.z)));
      if (q.hit) { solid.hit = q.hit; solid.held++; if (!trip) solidYardKnow(q.hit); }
      if (q.hit || eased) {
        p.x = q.x; p.z = q.z;
        if (trip) { trip.pos.x = q.x; trip.pos.z = q.z; }
        state.botPos.x = q.x; state.botPos.z = q.z;
      }
      solid.at = { x: p.x, z: p.z, y: p.y };
      if (trip && trip.path) solidTripWatch(trip, q.hit);
    }

// How much each of his arms has to give way as he walks past something (BUG-280: a hand went through the print bench's top on every walk
// along it): 0 swings as ever, 1 folded in front of him. One arm's room is what is beside it at the height of a hand, here and a step ahead.
const SOLID_ARM = { AT: 0.32, LOW: 0.78, FREE: 0.27, SPAN: 0.13, STEP: 0.55 }, solidArm = { l: 0, r: 0, n: 0 };
function solidArmRoom(speed) {
      if (++solidArm.n % 2) return solidArm;
      solidArm.l = solidArm.r = 0;
      if (window.KELO_SOLID_OFF || solid.pass < 2 || solidFree()) return solidArm;
      const p = keloGroup.position, h = keloGroup.rotation.y, fx = Math.sin(h), fz = Math.cos(h), trip = indoorTrip.active && indoorTrip.pos ? indoorTrip : null, y = trip ? trip.pos.y : p.y, foot = solid.foot, A = SOLID_ARM;
      solid.foot = A.LOW;
      const list = solidAround(p.x, p.z, y, A.AT + A.FREE + 0.8);
      // (beside him now, where he is in a moment, and slanting ahead: as he turns away from a bench he faced, its edge comes to his side)
      const go = Math.min(0.75, speed * A.STEP);
      if (list.length) for (const s of [-1, 1]) for (const [side, on] of [[A.AT, 0.06], [A.AT, 0.06 + go * 0.5], [A.AT, 0.06 + go], [A.AT * 0.7, A.AT * 0.7]]) {
        const x = p.x + fz * s * side + fx * on, z = p.z - fx * s * side + fz * on, d = solidWithin(list, x, z, y) ? 0 : solidRoom(list, x, z, y, A.FREE).d, w = Math.min(1, (A.FREE - d) / A.SPAN), k = s < 0 ? 'l' : 'r';
        if (w > solidArm[k]) solidArm[k] = w;
      }
      // (turning on the spot his arms sweep all round: whatever is close on any side counts for both)
      if (list.length && speed < 0.6 && Math.min(solidArm.l, solidArm.r) < 1) for (let i = 0; i < 8; i++) {
        const x = p.x + Math.sin(i * Math.PI / 4) * A.AT, z = p.z + Math.cos(i * Math.PI / 4) * A.AT, w = Math.min(1, (A.FREE - solidRoom(list, x, z, y, A.FREE).d) / A.SPAN);
        solidArm.l = Math.max(solidArm.l, w); solidArm.r = Math.max(solidArm.r, w);
      }
      solid.foot = foot;
      return solidArm;
    }

// --- Something in his way indoors ------------------------------------------------------------------
// A walk held up: he looks for a way round (three times, a moment apart, for what moves or opens), and says so when there is none.
const SOLID_NEAR_ENOUGH = 0.45, SOLID_BESIDE = 0.8;   // (as near as the thing itself lets him: he is there)
function solidCovered(q, y) {   // (does something that can't go away by itself stand where his body would be?)
      const list = solidAround(q.x, q.z, y, SOLID.R + 0.1).filter(r => typeof wayMayGo === 'function' && !wayMayGo(r));
      return list.length > 0 && (solidWithin(list, q.x, q.z, y) || solidRoom(list, q.x, q.z, y, SOLID.R).d < SOLID.R - 0.05);
    }
function solidTripWatch(trip, hit) {
      const W = trip.held && trip.held.path === trip.path ? trip.held : (trip.held = { path: trip.path, best: Infinity, since: performance.now(), tries: trip.held && trip.held.goal === trip.path[trip.path.length - 1] ? trip.held.tries : 0, goal: trip.path[trip.path.length - 1] });
      let left = 0, x = trip.pos.x, z = trip.pos.z;
      for (const q of trip.path) { left += Math.hypot(q.x - x, q.z - z); x = q.x; z = q.z; }
      const now = performance.now(), plain = !(trip.site && trip.site.nodes);
      // (no floor plan here: he looks a few steps ahead, and round what stands there before he comes to it)
      if (plain && solidWayFrame(trip, W, hit, now)) return;
      if (left < W.best - 0.04 || (trip.pivot && (trip.pivotS || 0) < INDOOR_CORNER.longest)) { W.best = Math.min(W.best, left); W.since = now; return; }
      if (!hit || now - W.since < 600) return;
      // (as near as the thing itself lets him)
      // (or beside it, when the place he walked to over a level floor itself lies in a thing that stays: the piece on the plasma table. Only where the walk says so, wayToPlace: a point of a stair, taken for reached before the landing, led him up through the air. It was given up, and waited for for minutes since he waits, BUG-656)
      if (left < SOLID_NEAR_ENOUGH || left < SOLID_BESIDE && W.goal.place && !(typeof wayOther !== 'undefined' && wayOther) && solidCovered(W.goal, trip.pos.y)) { trip.path.length = 0; solidTripEnd(trip, true); return; }
      const wp = trip.path[0];
      if (trip.path.length > 1 && Math.hypot(wp.x - trip.pos.x, wp.z - trip.pos.z) < 0.3) { trip.path.shift(); W.since = now; W.best = Infinity; return; }
      // (looking for a way takes many tries against big shapes: a little every frame, he stands meanwhile, or the picture stood still, up to seconds in LA)
      if (W.look) {
        let r; const t0 = performance.now(); do r = W.look.steps.next(); while (!r.done && performance.now() - t0 < SOLID.PLAN_MS);
        if (!r.done) return;
        const L = W.look; W.look = null;
        if (L.done(r.value)) return;
      }
      // (a small thing in the line of it, his scooter left before the door: a step aside and past it)
      if (!W.aside || W.aside.n < 6 && Math.hypot(W.aside.x - trip.pos.x, W.aside.z - trip.pos.z) > 0.8) {
        // (a point of the way that itself lies in the thing, a lamp post on a street corner, is left out for the next one)
        while (trip.path.length > 1 && solidRoom(solidAround(trip.path[0].x, trip.path[0].z, trip.pos.y, SOLID.R), trip.path[0].x, trip.path[0].z, trip.pos.y, SOLID.R).d < SOLID.R - 0.02) trip.path.shift();
        W.aside = { x: trip.pos.x, z: trip.pos.z, n: W.aside ? W.aside.n + 1 : 1 };
        const to = trip.path[0];
        W.look = { steps: solidAsideSteps({ x: trip.pos.x, y: trip.pos.y, z: trip.pos.z }, { x: to.x, z: to.z }), done: s => {
          if (!s || trip.path[0] !== to) return false;
          trip.path.unshift(...s.map(q => ({ x: q.x, y: trip.pos.y, z: q.z }))); W.since = performance.now(); W.best = Infinity; return true;
        } };
        return;
      }
      // (what can't go away by itself is not waited for: js/findaway.js wayMayGo)
      const goes = typeof wayMayGo !== 'function' || wayMayGo(hit);
      if (now - W.since < 600 + (goes ? W.tries * 1500 : 0)) return;
      const site = trip.site, end = W.goal;
      if (site && site.nodes && site.obstacles && site.group && W.tries < 3 && Math.abs(end.y - trip.pos.y) < 0.05) {
        W.tries++;
        const y = trip.pos.y;
        W.look = { steps: solidPlanSteps(site, y), done: P => {
          solid.plans.set(solidPlanKey(site, y), P);
          const o = site.group.position, k = siteScale(site) || 1, inside = p => ({ x: (p.x - o.x) / k, z: (p.z - o.z) / k }), t = performance.now();
          const way = routeInsideOrNull(site, inside(trip.pos), inside(end));
          if (!way) { W.since = t; if (!goes) W.tries = 3; return true; }
          trip.path = way.map(q => ({ ...siteToWorld(site, q.x, q.z, 0), y: end.y })); trip.path[trip.path.length - 1] = end; trip.held = { path: trip.path, best: Infinity, since: t, tries: W.tries, goal: end }; return true;
        } };
        return;
      }
      if (now - W.since < (goes ? 9000 : WAY.GLANCE_MS) || !goes && solid.way) return;   // (a door, somebody at work: he waits)
      if (typeof wayTripAnew === 'function' && wayTripAnew(trip, W, now)) return;   // (he stays with it: js/findaway.js)
      state.speechBubble = "Something is in the way and I can't get through to it. I'll come back when the way is clear.";
      if (typeof renderAllUI === 'function') renderAllUI();
      const g = trip.path[trip.path.length - 1]; solid.gave = { x: +g.x.toFixed(1), z: +g.z.toFixed(1), by: solid.hit && solid.hit.o.name };   // (for whoever looks into it)
      solidTripEnd(trip, false);
    }
// Where there is no floor plan (the streets, shops and pier of LA): the next steps of his walk are looked at in the index, four
// times a second, and when something stands in them a way round it is found on squares of SOLID_WAY.CELL, a little a frame
const SOLID_WAY = { CELL: 0.25, AHEAD: 3.2, ROOM: 0.04, WIDE: 7, MOST: 3000, MS: 1.2, EVERY: 250 };
function solidClear(list, a, b, y, room = SOLID.R + 0.01) {   // (is the straight step from a to b free for his body?)
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.18));
      for (let i = 1; i <= n; i++) if (solidRoom(list, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, y, room).d < room - 1e-3) return false;
      return true;
    }
// From a to the nearest open one of `goals` (each { x, z, k }): { way: [points], k } or null
function* solidWaySteps(a, goals, y) {   // (close by on fine squares; when that finds none, farther about on squares twice as wide)
      return (yield* solidWayLook(a, goals, y, SOLID_WAY.CELL, SOLID_WAY.MOST)) || (yield* solidWayLook(a, goals, y, SOLID_WAY.CELL * 2, SOLID_WAY.MOST * 3));
    }
function* solidWayLook(a, goals, y, C, most) {
      const R = SOLID.R + SOLID_WAY.ROOM, g = goals[goals.length - 1], far = Math.max(...goals.map(q => Math.hypot(q.x - a.x, q.z - a.z))), reach = far / 2 + SOLID_WAY.WIDE, mx = (a.x + g.x) / 2, mz = (a.z + g.z) / 2;
      const list = solidAround(mx, mz, y, reach);
      for (const r of list) if (!r.round) { yield* solidTreeSteps(r.geo); }
      const free = new Map(), open = (i, j) => { const k = i * 100003 + j; let f = free.get(k); if (f === undefined) free.set(k, f = Math.abs(i * C + a.x - mx) < reach && Math.abs(j * C + a.z - mz) < reach && solidRoom(list, a.x + i * C, a.z + j * C, y, R).d >= R - 1e-3); return f; };
      const ends = goals.filter(q => solidRoom(list, q.x, q.z, y, R).d >= R - 1e-3).map(q => ({ ...q, i: Math.round((q.x - a.x) / C), j: Math.round((q.z - a.z) / C) }));
      if (!ends.length) return null;
      // (the farthest open one along his way is what he makes for)
      const E = ends[ends.length - 1], cost = new Map([[0, 0]]), from = new Map(), heap = [[Math.hypot(E.i, E.j), 0, 0]], h = (i, j) => Math.hypot(E.i - i, E.j - j);
      const push = q => { let i = heap.push(q) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
      const done = new Set(); let end = null;
      for (let n = 0; heap.length && n < most; n++) {
        const [, i, j] = pop(), k = i * 100003 + j; if (done.has(k)) continue; done.add(k);
        if (Math.abs(i - E.i) <= 1 && Math.abs(j - E.j) <= 1) { end = k; break; }
        for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const q = (i + u) * 100003 + j + v, c = cost.get(k) + (u && v ? 1.4142 : 1);
          // (where he stands now may be close to a thing: the first two squares he may leave it)
          if (done.has(q) || !(open(i + u, j + v) || (Math.abs(i + u) <= 1 && Math.abs(j + v) <= 1 && solidClear(list, a, { x: a.x + (i + u) * C, z: a.z + (j + v) * C }, y, SOLID.R - 0.06)))) continue;
          if (u && v && !(open(i + u, j) && open(i, j + v))) continue;
          if (cost.has(q) && cost.get(q) <= c) continue;
          cost.set(q, c); from.set(q, k); push([c + h(i + u, j + v), i + u, j + v]);
        }
        if (n % 6 === 5) yield;
      }
      if (end === null) return null;
      const cells = []; for (let k = end; k !== undefined; k = from.get(k)) { const v = ((k % 100003) + 100003 + 50001) % 100003 - 50001; cells.push({ x: a.x + Math.round((k - v) / 100003) * C, z: a.z + v * C }); }
      cells.reverse(); cells.push({ x: E.x, z: E.z });
      // (pulled straight)
      const way = []; let i = 0;
      while (i < cells.length - 1) { let j = Math.min(cells.length - 1, i + 24); while (j > i + 1 && !solidClear(list, cells[i], cells[j], y)) { j--; yield; } way.push(cells[j]); i = j; }
      return { way, k: E.k };
    }
// The spots of his way ahead he could join it at again: every 0.8 from where it is blocked on, on his level
function solidWayGoals(trip, past) {
      const out = [], y = trip.pos.y; let x = trip.pos.x, z = trip.pos.z, left = 0;
      for (let k = 0; k < trip.path.length && left < past + 6; k++) {
        const q = trip.path[k], L = Math.hypot(q.x - x, q.z - z);
        if (Math.abs(q.y - y) > 0.12) break;
        for (let d = 0.8; d < L; d += 0.8) if (left + d > past && left + d < past + 6) out.push({ x: x + (q.x - x) * d / L, z: z + (q.z - z) * d / L, k });
        left += L; x = q.x; z = q.z;
        if (left > past) out.push({ x, z, k: k + 1 });
      }
      return out;
    }
function solidWayFrame(trip, W, hit, now) {   // true: he is on another way now
      const J = solid.way;
      if (J && J.path !== trip.path) solid.way = null;
      else if (J) {
        for (const t0 = performance.now(); performance.now() - t0 < SOLID_WAY.MS * (hit ? 2 : 1);) {
          const r = J.steps.next(); if (!r.done) continue;
          solid.way = null; W.wayAt = now + (r.value ? 0 : 700);
          if (!r.value || Math.hypot(trip.pos.x - J.x, trip.pos.z - J.z) > 1.2) return false;
          const y = trip.pos.y, k = r.value.k, end = trip.path[trip.path.length - 1], rest = trip.path.slice(k), last = r.value.way[r.value.way.length - 1];
          if (rest.length && Math.hypot(rest[0].x - last.x, rest[0].z - last.z) < 0.05) rest.shift();
          trip.path.splice(0, trip.path.length, ...r.value.way.map(q => ({ x: q.x, y, z: q.z })), ...rest);
          if (Math.hypot(trip.path[trip.path.length - 1].x - end.x, trip.path[trip.path.length - 1].z - end.z) < 0.05) trip.path[trip.path.length - 1] = end;
          W.best = Infinity; W.since = now;
          return true;
        }
        return false;
      }
      if (now < (W.wayAt || 0) + (hit ? 120 : SOLID_WAY.EVERY)) return false;
      W.wayAt = now;
      let x = trip.pos.x, z = trip.pos.z, left = 0, list = null, bad = -1;
      for (const q of trip.path) {
        const L = Math.hypot(q.x - x, q.z - z), go = Math.min(L, SOLID_WAY.AHEAD - left);
        if (Math.abs(q.y - trip.pos.y) > 0.12) break;
        if (go > 0.01) {
          list = list || solidAround(trip.pos.x, trip.pos.z, trip.pos.y, SOLID_WAY.AHEAD + SOLID.R + 0.1); if (!list.length) return false;
          for (let d = 0.15; ; d += 0.15) { const e = Math.min(d, go); if (solidRoom(list, x + (q.x - x) * e / L, z + (q.z - z) * e / L, trip.pos.y, SOLID.R).d < SOLID.R - 0.02) { bad = left + e; break; } if (e >= go) break; }
        }
        if (bad >= 0) break;
        left += L; x = q.x; z = q.z; if (left >= SOLID_WAY.AHEAD) break;
      }
      if (bad < 0) return false;
      const goals = solidWayGoals(trip, bad);
      if (goals.length) solid.way = { path: trip.path, x: trip.pos.x, z: trip.pos.z, steps: solidWaySteps({ x: trip.pos.x, z: trip.pos.z }, goals, trip.pos.y) };
      return false;
    }
// The nearest spot beside him that he can walk to, and from there on toward q: the points to it (a step back first, when he
// stands between two things)
function* solidGoesSteps(a, b, y) {   // (can he go straight from a to b? half a unit at a time, no further than where he is stopped)
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5)); let at = a;
      for (let i = 1; i <= n; i++) {
        const to = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }, m = solidMove(at, to, y);
        if (Math.hypot(m.x - to.x, m.z - to.z) >= 0.05) return false;
        at = m; yield;
      }
      return true;
    }
function* solidAsideSteps(p, q) {
      const to = Math.atan2(q.z - p.z, q.x - p.x), L = Math.hypot(q.x - p.x, q.z - p.z);
      for (const back of [0, 0.5, 1]) {
        const b = { x: p.x - Math.cos(to) * back, z: p.z - Math.sin(to) * back };
        if (back && !(yield* solidGoesSteps(p, b, p.y))) continue;
        for (let r = 0.5; r <= 4.1; r += 0.4) for (const a of [0.5, -0.5, 0.9, -0.9, 1.3, -1.3, 1.6, -1.6, 2.1, -2.1]) {
          const s = { x: b.x + Math.cos(to + a) * r, z: b.z + Math.sin(to + a) * r }, D = Math.hypot(q.x - s.x, q.z - s.z), k = Math.min(1, 5 / (D || 1));
          if (D < L + 5 && (yield* solidGoesSteps(b, s, p.y)) && (yield* solidGoesSteps(s, { x: s.x + (q.x - s.x) * k, z: s.z + (q.z - s.z) * k }, p.y))) return back ? [b, s] : [s];
          yield;
        }
      }
      return null;
    }
function solidTripEnd(trip, there) {
      const done = trip.resolve, no = trip.reject;
      trip.path = null; trip.resolve = trip.reject = null; trip.held = null;
      if (there || !no) { if (done) done(); } else no(Object.assign(new Error('something solid in the way'), { solid: true }));
    }

// --- Floor plans ---------------------------------------------------------------------------------
// What is drawn on a floor of a building, in squares of SOLID.PLAN_CELL: each thing's own squares are kept while it stands still
function solidPlanKey(site, y) { return site.key + ':' + Math.round(y * 4); }
function* solidPlanSteps(site, y) {
      const o = site.group.position, k = siteScale(site) || 1, C = SOLID.PLAN_CELL, y0 = y + SOLID.FOOT, y1 = y + SOLID.TOP, N = site.nodes;
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (const n of N) { const x = o.x + n.x * k, z = o.z + n.z * k; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
      x0 -= 1; z0 -= 1; x1 += 1; z1 += 1;
      const full = new Set(), own = solidOwn(), band = Math.round(y * 20), seen = new Set(), S = SOLID.CELL;
      for (let i = Math.floor(x0 / S); i <= Math.floor(x1 / S); i++) for (let j = Math.floor(z0 / S); j <= Math.floor(z1 / S); j++) for (const r of [...(solid.grid.get(i * 100003 + j) || [])]) {
        if (seen.has(r)) continue; seen.add(r);
        if (r.b[0] > x1 || r.b[3] < x0 || r.b[2] > z1 || r.b[5] < z0 || r.b[1] > y1 || r.b[4] < y0 || !solidShown(r.o) || solidIsOwn(r.o, own)) continue;
        if (solidDoor(r.o)) continue;   // (a door opens for him)
        if (!r.cells) r.cells = new Map();
        let mine = r.cells.get(band);
        if (!mine) {
          yield* solidTreeSteps(r.geo);
          mine = new Set();
          const X0 = Math.max(x0, r.b[0] - C), X1 = Math.min(x1, r.b[3] + C), Z0 = Math.max(z0, r.b[2] - C), Z1 = Math.min(z1, r.b[5] + C);
          // (strips of the thing, so that a whole building's shell is not one long moment)
          for (let a = X0; a < X1; a += 4) {
            solidTriangles(r, a, y0, Z0, Math.min(X1, a + 4), y1, Z1, t => {
              const i0 = Math.floor((Math.max(a, Math.min(t[0], t[3], t[6])) - 0.1) / C), i1 = Math.floor((Math.min(a + 4, Math.max(t[0], t[3], t[6])) + 0.1) / C), j0 = Math.floor((Math.max(Z0, Math.min(t[2], t[5], t[8])) - 0.1) / C), j1 = Math.floor((Math.min(Z1, Math.max(t[2], t[5], t[8])) + 0.1) / C);
              for (let u = i0; u <= i1; u++) for (let v = j0; v <= j1; v++) { const c = u * 100003 + v; if (mine.has(c)) continue; const q = solidNearest(t, (u + 0.5) * C, (v + 0.5) * C, y0, y1); if (!q) return; if (q.d < C * 0.6) mine.add(c); }
            });
            yield;
          }
          r.cells.set(band, mine);
        }
        for (const c of mine) full.add(c);
        yield;
      }
      return { full, at: performance.now(), k, o: { x: o.x, z: o.z }, circles: null, from: null };
    }
function solidPlanFrame() {   // (while he is inside, a little every frame)
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.pos ? indoorTrip : null;
      if (!trip || !trip.site.group || !trip.site.nodes || window.KELO_SOLID_OFF) { solid.planJob = null; if (solid.plans.size && !trip) solid.plans.clear(); return; }
      const key = solidPlanKey(trip.site, trip.pos.y), P = solid.plans.get(key);
      if (solid.planJob && solid.planJob.key !== key) solid.planJob = null;
      if (!solid.planJob) { if (P && performance.now() - P.at < SOLID.PLAN_AGAIN_MS) return; solidScanFrame(1); solid.planJob = { key, steps: solidPlanSteps(trip.site, trip.pos.y) }; }
      for (const t0 = performance.now(); performance.now() - t0 < SOLID.PLAN_MS;) { const r = solid.planJob.steps.next(); if (r.done) { solid.plans.set(key, r.value); solid.planJob = null; return; } }
    }
// Circles, in the building's own measure, for what is drawn on his floor and in none of the circles the building gives itself
function solidExtras(site, circles) {
      const trip = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.site && indoorTrip.site.key === site.key && indoorTrip.pos ? indoorTrip : null;
      const P = trip && solid.plans.get(solidPlanKey(site, trip.pos.y));
      if (!P) return [];
      const sum = circles.reduce((a, c) => a + c.x * 3 + c.z * 7 + c.r, circles.length);
      if (P.circles && P.from === sum) return P.circles;
      const out = [], C = SOLID.PLAN_CELL, k = P.k, put = new Set(), r = (C * 0.6 + SOLID.R) / k, B = new Map();
      for (const c of circles) for (let i = Math.floor((c.x - c.r) / 2); i <= Math.floor((c.x + c.r) / 2); i++) for (let j = Math.floor((c.z - c.r) / 2); j <= Math.floor((c.z + c.r) / 2); j++) { const q = i * 100003 + j; if (!B.has(q)) B.set(q, []); B.get(q).push(c); }
      for (const c of P.full) {
        const v = ((c % 100003) + 100003 + 50001) % 100003 - 50001, u = Math.round((c - v) / 100003);
        if (put.has(c - 1) || put.has(c + 1) || put.has(c - 100003) || put.has(c + 100003)) continue;   // (every other square is enough)
        const x = ((u + 0.5) * C - P.o.x) / k, z = ((v + 0.5) * C - P.o.z) / k, near = B.get(Math.floor(x / 2) * 100003 + Math.floor(z / 2));
        if (near && near.some(q => Math.hypot(x - q.x, z - q.z) < q.r - 0.1 / k)) continue;
        put.add(c); out.push({ x, z, r, drawn: true });
      }
      P.circles = out; P.from = sum;
      return out;
    }

// --- Outdoors ------------------------------------------------------------------------------------
// The same for the ground round him on foot, a tile at a time: what is drawn there and in none of worldObstacles goes into it as
// small circles (drawn: true), so his way is planned round it. They go again when he is far off, or drives (js/driving.js has its own
// look at what stands about), and are made anew when something there came, went or was moved. All of a round goes in at once: a change
// of the list has his way planned anew.
// (R: the walkers' rules keep KELO_RADIUS, 0.55, and a margin from a circle; so much less than that is what his body needs from the
// middle of a square, SOLID.R and half the square. With more, his own front door, 1.75 between the posts, was no way for the planner)
const SOLID_YARD = { R: -0.25, TILE: 8, NEAR: 18, FAR: 34, AGAIN_MS: 4000, STILL: 240 };
const solidYard = { tiles: new Map(), job: null, at: 0, put: 0, known: new WeakSet(), doors: new Map(), goal: null };
function solidDoorLets(r) {   // (one that is no obstacle to his planner: true)
      const door = solidDoorOf(r.o), D = door && solidYard.doors.get(door);
      return Boolean(door) && !(D && D.on && solid.frames - r.moved >= 12 && performance.now() - D.at < 6000);
    }
function solidTileWhat(i, j, own) {   // the still things over a tile
      const T = SOLID_YARD.TILE, C = SOLID.CELL, out = new Set();
      for (let a = Math.floor(i * T / C); a < (i + 1) * T / C; a++) for (let b = Math.floor(j * T / C); b < (j + 1) * T / C; b++) {
        const s = solid.grid.get(a * 100003 + b);
        if (s) for (const r of s) if (!out.has(r) && (solid.frames - r.moved > SOLID_YARD.STILL || solidYard.known.has(r) || solidYard.doors.size && solidDoor(r.o) || (solid.frames - r.moved > 8 && solidVehicle(r.o))) && !solidDoorLets(r) && solidShown(r.o) && !solidIsOwn(r.o, own) && !(solid.inOf && solid.inOf.has(solid.parts ? r.o : solidModel(r.o)))) out.add(r);   // (what he stands in: as in solidAround)
      }
      return out;
    }
// The floor there, the rail bridge's open spans too: while he is not up there they are the ground under them, and the end of the ramp was a
// drop with a fence across it to him, he turned round before it (js/railbridge.js)
function solidTopFloor(x, z) { const y = keloFloorAt(x, z), up = typeof railBridgeRawSurfaceAt === 'function' && typeof railBridgeGroup !== 'undefined' && railBridgeGroup ? railBridgeRawSurfaceAt(x, z) : null; return up !== null && up > y ? up : y; }
function* solidTileSteps(i, j, what) {
      const T = SOLID_YARD.TILE, C = 0.25, out = [], full = new Set(), W = 2, mx = (i + 0.5) * T, mz = (j + 0.5) * T;
      for (const r of what) yield* solidTreeSteps(r.geo);
      const known = worldObstacles.filter(o => !o.drawn && Math.hypot(o.x - mx, o.z - mz) < (o.r || 0) + T);
      yield;
      for (let x0 = i * T; x0 < (i + 1) * T; x0 += W) for (let z0 = j * T; z0 < (j + 1) * T; z0 += W) {
        const g = keloFloorAt(x0 + W / 2, z0 + W / 2), y0 = g + SOLID.FOOT, y1 = Math.max(g, keloFloorAt(x0 + 0.2, z0 + 0.2), keloFloorAt(x0 + W - 0.2, z0 + 0.2), keloFloorAt(x0 + 0.2, z0 + W - 0.2), keloFloorAt(x0 + W - 0.2, z0 + W - 0.2)) + SOLID.TOP;
        for (const r of what) {
          if (r.b[0] > x0 + W || r.b[3] < x0 || r.b[2] > z0 + W || r.b[5] < z0 || r.b[1] > y1 || r.b[4] < y0) continue;
          solidTriangles(r, x0, y0, z0, x0 + W, y1, z0 + W, t => {
            const u1 = Math.floor(Math.min(x0 + W - 1e-6, Math.max(t[0], t[3], t[6])) / C), v0 = Math.floor(Math.max(z0, Math.min(t[2], t[5], t[8])) / C), v1 = Math.floor(Math.min(z0 + W - 1e-6, Math.max(t[2], t[5], t[8])) / C);
            for (let u = Math.floor(Math.max(x0, Math.min(t[0], t[3], t[6])) / C); u <= u1; u++) for (let v = v0; v <= v1; v++) {
              const k = u * 100003 + v; if (full.has(k)) continue;
              const x = (u + 0.5) * C, z = (v + 0.5) * C; let q = solidNearest(t, x, z, y0, g + SOLID.TOP); const near = q && q.d < C * 0.6; if (!near && y1 <= g + SOLID.TOP + 0.1) continue;
              // (a floor that is higher here than in the square's middle, the dock's deck over the water, is what he stands on, no wall)
              const f = keloFloorAt(x, z); if (f > g + 0.1) { q = solidNearest(t, x, z, f + SOLID.FOOT, f + SOLID.TOP); if (!q || q.d >= C * 0.6) continue; } else if (!near) continue;
              full.add(k);
            }
          });
          yield;
        }
        // (where a floor ends more than a step over the one beside it, a porch, a dock, the weighbridge: its edge. Its face often lies between two
        // squares' middles, and what is higher was taken for what he stands on: his way led slanting over the porch step's side, and he stood before it)
        // (only by something built whose top is about there, and each square's floor asked for once: on a hillside it looked at every square)
        const by = what.size ? [...what].filter(r => r.b[0] < x0 + W && r.b[3] > x0 && r.b[2] < z0 + W && r.b[5] > z0 && r.b[4] > g - 2 && r.b[1] < g + 2) : [];
        if (!by.length) continue;
        const lie = [solidTopFloor(x0 + W / 2, z0 + W / 2), solidTopFloor(x0, z0), solidTopFloor(x0 + W, z0), solidTopFloor(x0, z0 + W), solidTopFloor(x0 + W, z0 + W)];
        if (Math.max(...lie) - Math.min(...lie) <= SOLID.FOOT) continue;
        // (low for two squares on end: a crack between two pieces of a floor is no edge)
        const n = Math.round(W / C) + 4, at = new Float32Array(n * n), u0 = Math.round(x0 / C) - 2, v0 = Math.round(z0 / C) - 2;
        for (let a = 0; a < n; a++) { for (let b = 0; b < n; b++) at[a * n + b] = solidTopFloor((u0 + a + 0.5) * C, (v0 + b + 0.5) * C); if (a % 3 === 2) yield; }
        for (let a = 2; a < n - 2; a++) for (let b = 2; b < n - 2; b++) { const q = a * n + b, f = at[q] - SOLID.FOOT, low = d => at[q + d] < f && at[q + 2 * d] < f; if (low(n) || low(-n) || low(1) || low(-1)) full.add((u0 + a) * 100003 + v0 + b); }
        yield;
      }
      for (const k of full) {
        const v = ((k % 100003) + 100003 + 50001) % 100003 - 50001, u = Math.round((k - v) / 100003), x = (u + 0.5) * C, z = (v + 0.5) * C;
        // (every other square is enough; what the list knows already stays with it)
        if ((u + v) % 2 && full.has(k - 1) && full.has(k + 1) && full.has(k - 100003) && full.has(k + 100003)) continue;
        if (!known.some(o => obstacleProbe(o, x, z).d < 0.12)) out.push({ x, z, r: SOLID_YARD.R, drawn: true });
      }
      return out;
    }
// What the last check stops him at outdoors his planner must know too, whatever it is and however lately it came to stand there
function solidYardKnow(r) {
      const Y = solidYard;
      if (Y.known.has(r) || r.i === undefined || r.round) return;   // (somebody he meets is no still thing)
      const door = solidDoorOf(r.o);
      if (door) {
        // (a door opens for him, so it is no wall to his planner. But one that stands open across his way and holds him, an eighth of a second
        // and more, is one where it stands, until 6 s after he last ran against it: he stood before the Workshop's own door leaf and gave up)
        const now = performance.now(), D = Y.doors.get(door);
        if (solid.frames - r.moved < 12) return;
        if (!D || now - D.at > 1000 && !D.on) { Y.doors.set(door, { from: now, at: now, on: false }); return; }
        D.at = now; if (D.on || now - D.from < 120) return;
        D.on = true; Y.from = null; Y.job = null; return;
      }
      Y.known.add(r); Y.from = null; Y.job = null;
    }
function solidYardClear() {
      if (!solidYard.put && !solidYard.tiles.size) return;
      solidYard.tiles.clear(); solidYard.job = null;
      if (solidYard.put) { worldObstacles = worldObstacles.filter(o => !o.drawn); solidYard.put = 0; }
    }
// He must never be shut in for good (BUG-512). Called when a walk of his ends with no way (js/scene.js walkGiveUp): when none of the places
// round about can be reached and without the drawn squares one can, what is drawn round him is looked at anew, once. Shut in still at the
// next walk, whatever it is that stands there, he is let through it: no drawn squares and no last check until he is out of it.
const SOLID_SHUT = { OUT: 12, AGAIN_MS: 15000, SAME_MS: 600000, NEAR: 6, LOOSE_MS: 60000, NET_MS: 5 * 60000 };
const solidShut = { at: -1e9, anew: null, count: 0, through: 0, log: [] };   // (through: how often he was let through something. The checks count it, and it has to be 0)
function solidShutIn(p = state.botPos) {
      const now = performance.now(), H = solidShut;
      if (solid.loose || state.riding || !solidYard.put || (typeof indoorTrip !== 'undefined' && indoorTrip.active) || now - H.at < SOLID_SHUT.AGAIN_MS) return false;
      H.at = now;
      // (only the net under it all, for a save that would hold him for good: five minutes on one spot with no way and nothing he can move, js/findaway.js wayMoveOut)
      if (H.anew && Math.hypot(H.anew.x - p.x, H.anew.z - p.z) < SOLID_SHUT.NEAR && now - H.anew.at < SOLID_SHUT.NET_MS) return false;
      const keep = worldObstacles, bare = keep.filter(o => !o.drawn), part = currentPathPartial, from = { x: p.x, z: p.z }, out = [];
      const reach = q => { findPath(from, q); return !currentPathPartial; };
      try {
        worldObstacles = bare;
        for (let i = 0; i < 8 && out.length < 3; i++) { const a = i * 3 * Math.PI / 4, q = { x: from.x + Math.cos(a) * SOLID_SHUT.OUT, z: from.z + Math.sin(a) * SOLID_SHUT.OUT }; if (!pointBlocked(q.x, q.z, { x: 999, z: 999 }) && reach(q)) out.push(q); }
        worldObstacles = keep;
        if (!out.length || out.some(reach)) return false;
      } finally { worldObstacles = keep; currentPathPartial = part; }
      const again = H.anew && now - H.anew.at < SOLID_SHUT.SAME_MS && Math.hypot(H.anew.x - from.x, H.anew.z - from.z) < SOLID_SHUT.NEAR;
      H.count++;
      // (and what stood near him that was moved since the game began, or a door that counts as a wall: that is where to look for the cause)
      const name = o => { const c = []; for (let q = o; q && q !== scene && c.length < 5; q = q.parent) if (q.name) c.push(q.name); return c.join('<') || o.type; }, y = keloFloorAt(from.x, from.z), stood = new Set();
      for (const r of solidNear(from.x - 6, y + SOLID.FOOT, from.z - 6, from.x + 6, y + SOLID.TOP, from.z + 6, solidOwn())) if (r.moved > -1e8 && !solidDoor(r.o)) stood.add(name(solidModel(r.o)));
      for (const [d, D] of solidYard.doors) if (D.on && now - D.at < 6000) stood.add('door ' + name(d));
      H.log = [...H.log, { at: Date.now(), x: +from.x.toFixed(2), z: +from.z.toFixed(2), did: again ? 'let through' : 'made anew', stood: [...stood].slice(0, 12) }].slice(-20);
      console.warn(`Shut in at ${from.x.toFixed(2)}, ${from.z.toFixed(2)}: ${again ? 'still no way out, he is let through' : 'the map round him is made anew'}. Moved things near him: ${H.log[H.log.length - 1].stood.join('; ') || 'none'}`);
      if (again) { H.anew = null; H.through++; solid.loose = { ...from, at: now }; } else {
        H.anew = { ...from, at: now };
        solidLookAnew(from.x, from.z);   // (in place: taken off the list, a wall was none until it was found again, and he went through it)
        solidYard.known = new WeakSet(); solidYard.doors.clear(); solid.restTill = 0;
      }
      solidYardClear(); solidYard.from = null; solidYard.job = null;
      return true;
    }
// A walk of a trip (a street, a shop and the pier of LA) that ended before something solid (BUG-650): what stands round him is looked at anew
// (at once and in place: taken off the list to be found again, a wall was no wall for a second and he went through it)
function solidLookAnew(x, z) {
      const N = SOLID_SHUT.NEAR, here = o => { for (; o.parent; o = o.parent); return o === scene; };
      for (const [o, K] of [...solid.recs]) if (K.list.some(r => r.b[0] < x + N && r.b[3] > x - N && r.b[2] < z + N && r.b[5] > z - N)) {
        if (here(o)) { o.updateWorldMatrix(true, false); solidLookAll(o); } else { K.list.forEach(solidOut); solid.recs.delete(o); }
      }
    }
// Is there a free way from a to one of `nodes`, or FAR off? All the ground he can reach is gone over (a door opens for him and is no wall).
// { way } if so. If not he is shut in on every side: { inside, through, way }, to the thinnest place, the spot behind it, and on from there. null: not even that
const SOLID_OUT = { CELL: 0.25, FAR: 40, MOST: 60000, DEEP: 40 };
// (stop(p), if given, is asked of every spot he can get to, nearest first: 1, that is the one; -1, no use looking on; null, not by that spot; 2, not known yet, ask again; 3, as 0, but it took a while. stop.floor(x, z): the ground there. At
// one height all over, on a bank, it looked over the top of a wall that stood lower down and found a way through it)
function* solidWayOutSteps(a, y, nodes, stop = null) {
      const C = SOLID_OUT.CELL, R = SOLID.R + SOLID_WAY.ROOM, T = 4, tiles = new Map(), known = new Map(), K = (i, j) => (i + 2000) * 4001 + j + 2000, at = k => ({ x: a.x + (Math.floor(k / 4001) - 2000) * C, z: a.z + (k % 4001 - 2000) * C });
      const SIDES = [4001, -4001, 1, -1], FAR = stop && stop.far || SOLID_OUT.FAR, MOST = stop && stop.most || SOLID_OUT.MOST;
      const levels = new Map(), level = (k, p) => { let h = levels.get(k); if (h === undefined) levels.set(k, h = floor(p.x, p.z)); return h; }, floor = stop && stop.floor || null, H = 0.5, W = T / 2 + R + 0.1;
      const tile = (x, z, h) => { const i = Math.floor(x / T), j = Math.floor(z / T), v = floor ? Math.round(h / H) : 0, k = i + ',' + j + ',' + v; let l = tiles.get(k); if (!l) { const cx = (i + 0.5) * T, cz = (j + 0.5) * T;
        tiles.set(k, l = (floor ? solidNear(cx - W, (v - 0.5) * H + solid.foot, cz - W, cx + W, (v + 0.5) * H + SOLID.TOP, cz + W, solidOwn()).filter(r => solid.frames - r.moved >= 40 && solid.frames - r.hand >= 1200 || solidVehicle(r.o)) : solidAround(cx, cz, y, W)).filter(r => !solidDoor(r.o))); } return l; };
      const clear = (x, z, room, h = floor ? floor(x, z) : y) => { const l = tile(x, z, h); return solidRoom(l, x, z, h, room).d >= room - 1e-3 && !solidWithin(l, x, z, h); };
      const open = k => { let f = known.get(k); if (f === undefined) { const p = at(k); known.set(k, f = clear(p.x, p.z, R, floor ? level(k, p) : y)); } return f; };
      function* flood(k0, from, soft) {
        const q = [k0]; from.set(k0, null);
        for (let n = 0; n < q.length && n < MOST; n++) {
          const k = q[n], p = at(k);
          let s = 0; if (soft && stop) while ((s = stop(p)) === 2) yield; if (s === 3) { s = 0; yield; } if (s) return s > 0 ? k : -1; if (s === null) continue;
          if (Math.hypot(p.x - a.x, p.z - a.z) > FAR || nodes.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.5)) return k;
          for (const d of SIDES) { const m = k + d; if (from.has(m)) continue; const P = at(m); if (floor && soft && Math.abs(level(m, P) - level(k, p)) > SOLID.FOOT) continue; if (!open(m) && !(soft && Math.hypot(P.x - a.x, P.z - a.z) < 0.4 && clear(P.x, P.z, SOLID.R - 0.06))) continue; from.set(m, k); q.push(m); }   // (he may stand close to the thing)
          if (n % 30 === 29) yield;
        }
        return q.length > MOST ? q[q.length - 1] : null;   // (so much room is not shut in)
      }
      const straight = (from, k) => {   // (the squares back to the beginning, pulled straight)
        const c = []; for (; k !== null && k !== undefined; k = from.get(k)) c.unshift(at(k));
        const out = [], line = (p, q) => { const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.15)); for (let i = 1; i <= n; i++) if (!clear(p.x + (q.x - p.x) * i / n, p.z + (q.z - p.z) * i / n, SOLID.R + 0.01)) return false; return true; };
        for (let i = 0; i < c.length - 1;) { let j = Math.min(c.length - 1, i + 60); while (j > i + 1 && !line(c[i], c[j])) j--; out.push(c[j]); i = j; }
        return out;
      };
      const mine = new Map(), hit = yield* flood(K(0, 0), mine, true);
      if (hit === -1) return null;
      if (hit !== null) return { way: straight(mine, hit) };
      const back = new Map(), dead = new Set(); let edge = [...mine.keys()]; edge.forEach(k => back.set(k, null));
      for (let deep = 0; deep < SOLID_OUT.DEEP && edge.length; deep++) {
        const next = [];
        for (const k of edge) for (const d of SIDES) {
          const m = k + d; if (back.has(m) || dead.has(m)) continue; back.set(m, k);
          if (!open(m)) { next.push(m); continue; }
          const other = new Map(), h = yield* flood(m, other, false);
          if (h === null) { for (const q of other.keys()) { dead.add(q); if (!back.has(q)) { back.set(q, k); next.push(q); } } continue; }   // (another shut place: on through it)
          let b = k; while (back.get(b) !== null) b = back.get(b);
          return { inside: straight(mine, b), through: at(m), way: straight(other, h) };
        }
        edge = next; yield;
      }
      return null;
    }
// Shut in on every side, and only then: he is let out to `to`. Said in the console, kept in solidShut.log, and a touch like any other to scripts/solid-check.cjs
function solidLetThrough(to) {
      const p = indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos, H = solidShut; H.count++; H.through++;
      const by = solid.gave && solid.gave.by || '';
      H.log = [...H.log, { at: Date.now(), x: +p.x.toFixed(2), z: +p.z.toFixed(2), did: 'let through', stood: [by] }].slice(-20);
      console.warn(`Shut in at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}: no free way on any side, he is let out to ${to.x.toFixed(2)}, ${to.z.toFixed(2)}${by ? ' (held by ' + by + ')' : ''}`);
      solid.loose = { x: p.x, z: p.z, at: performance.now(), to: { x: to.x, z: to.z } };
    }
function solidLooseFrame() {
      const L = solid.loose, p = indoorTrip.active && indoorTrip.pos ? indoorTrip.pos : state.botPos;
      if (L.to) { if (Math.hypot(p.x - L.to.x, p.z - L.to.z) < 0.06 || performance.now() - L.at > 20000) { solid.loose = null; solid.put = true; } return; }
      if (Math.hypot(p.x - L.x, p.z - L.z) < SOLID_SHUT.NEAR && performance.now() - L.at < SOLID_SHUT.LOOSE_MS) return;
      solid.loose = null; solid.put = true;
    }
// How far off he still knows what is drawn there. On a walk that brings him no nearer to the same place for a while, all he has seen on it: with the one gap
// 40 u from the other he had forgotten that this was shut by the time he found that shut, and he went to and fro between them for good, 972 u in 200 s by the railway
const SOLID_KEEP = { MS: 15000, FAR: 160 };
function solidYardFar(p, now = performance.now()) {
      const t = state.targetPos; if (!t) return SOLID_YARD.FAR;
      const d = Math.hypot(t.x - p.x, t.z - p.z); let G = solidYard.goal;
      if (!G || Math.hypot(G.x - t.x, G.z - t.z) > 0.3) G = solidYard.goal = { x: t.x, z: t.z, best: d, at: now };
      if (d < G.best - 1) { G.best = d; G.at = now; }
      return now - G.at > SOLID_KEEP.MS && d > 3 ? SOLID_KEEP.FAR : SOLID_YARD.FAR;
    }
function* solidYardSteps(p) {
      const T = SOLID_YARD.TILE, Y = solidYard, own = solidOwn();
      if (Y.push) own.push(Y.push);
      if (typeof vehicleMeshes !== 'undefined') { const boxed = new Set(worldObstacles.map(o => o.parkedMachine)); for (const id in vehicleMeshes) if (vehicleMeshes[id] && boxed.has(id)) own.push(vehicleMeshes[id]); }   // (parked heavy machines have boxes of their own, js/machinepark.js; a farm tractor, a car or a bicycle has none and is drawn in here)
      let changed = false; const next = new Map();
      for (const [k, t] of Y.tiles) { if (Math.hypot((t.i + 0.5) * T - p.x, (t.j + 0.5) * T - p.z) < solidYardFar(p)) next.set(k, t); else if (t.list.length) changed = true; }
      for (let i = Math.floor((p.x - SOLID_YARD.NEAR) / T); i <= Math.floor((p.x + SOLID_YARD.NEAR) / T); i++) for (let j = Math.floor((p.z - SOLID_YARD.NEAR) / T); j <= Math.floor((p.z + SOLID_YARD.NEAR) / T); j++) {
        if (Math.hypot((i + 0.5) * T - p.x, (j + 0.5) * T - p.z) > SOLID_YARD.NEAR + 3) continue;
        const what = solidTileWhat(i, j, own), k = i * 100003 + j, had = next.get(k);
        let sign = worldObstacles.length - Y.put; for (const r of what) sign += r.b[0] * 3.7 + r.b[2] * 7.1 + r.b[4] + 1;
        yield;
        if (had && had.sign === sign) continue;
        const s = solidTileSteps(i, j, what); let r; do { r = s.next(); yield; } while (!r.done);
        next.set(k, { i, j, sign, list: r.value });
        if (r.value.length || (had && had.list.length)) changed = true;
      }
      const swung = solidDoorSwings(p), sign = swung.reduce((q, o) => q + o.x * 3.7 + o.z * 7.1, 0);
      if (swung.length) next.set('doors', { i: Math.floor(p.x / T), j: Math.floor(p.z / T), sign, list: swung }); else next.delete('doors');
      if (sign !== ((Y.tiles.get('doors') || {}).sign || 0)) changed = true;
      return { next, changed };
    }
// Where a staff door's leaf stands once it has swung open: it opens as he comes by, across a way planned along the shut one, and he
// brushed its end. So his planner goes round the open leaf, whether it is open yet or not; the doorway beside it stays free
function solidDoorSwings(p) {
      const out = [], v = new THREE.Vector3();
      if (typeof WS_DOOR_LIST === 'undefined' || typeof wsDoorLeafLocal !== 'function') return out;
      for (const d of WS_DOOR_LIST) {
        if (d.kind !== 'man' || !d.part || !d.part.parent) continue;
        const L = d.part, up = L.parent, a = -WS_DOOR.swing * (L.userData.wsOut || 1), at = s => v.set(L.position.x + Math.cos(a) * s, L.position.y, L.position.z - Math.sin(a) * s).applyMatrix4(up.matrixWorld);
        at(0); if (Math.hypot(v.x - p.x, v.z - p.z) > SOLID_YARD.NEAR || Math.abs(v.y - keloFloorAt(p.x, p.z)) > 1.5) continue;
        const B = wsDoorLeafLocal(d); if (!B) continue;
        for (let s = 0.35, e = B.max.x; s < e + 0.24; s += 0.25) { at(Math.min(s, e)); out.push({ x: v.x, z: v.z, r: SOLID_YARD.R, drawn: true }); }
      }
      return out;
    }
function solidYardFrame() {
      const Y = solidYard, trip = typeof indoorTrip !== 'undefined' && indoorTrip.active, away = typeof laIsAway === 'function' && laIsAway();
      if (window.KELO_SOLID_OFF || typeof rayFastBuild !== 'function' || !state.botPos) return;
      if (solid.loose) { solidYardClear(); Y.from = null; Y.job = null; return; }
      if (state.riding || away) { solidYardClear(); Y.from = null; return; }   // (got out: looked at again at once, his way round the pickup he has just parked was a straight line through it)
      if (trip || solid.pass < 2) return;
      const now = performance.now(), p = state.botPos;
      // (he stands in a heap or a wall that an old save, or its growing, put round him: his body may walk out of it, so it is no wall to
      // his planner either until he is out. It was one, with no first step anywhere, and he stood in there for good)
      if (!solid.inOf && (solid.put || state.walkBlocked && now - (Y.shutAt || -1e9) > 2000)) { solid.put = false; Y.shutAt = now; solidPutIn(p.x, p.z, keloFloorAt(p.x, p.z)); }
      const inOf = solid.inOf ? [...solid.inOf].map(o => o.id).join() : '';
      if (inOf !== (Y.inOf || '')) { Y.inOf = inOf; Y.from = null; Y.job = null; }
      // (the e-scooter he wheels stands nowhere: a look round begun as he got off it still had it where it stood, he went round that bare spot with
      // it and came to its dock slanting, js/escooter.js)
      const push = typeof scooterInHand === 'function' && scooterInHand() || typeof bikeInHand === 'function' && bikeInHand() || typeof pushHeld !== 'undefined' && pushHeld && pushHeld.group || null;   // (and the barrow, the roller or the truck he pushes, BUG-805)
      if (push !== (Y.push || null)) { Y.push = push; Y.from = null; Y.job = null; }
      if (!Y.job) { if (now - Y.at < SOLID_YARD.AGAIN_MS && Y.from && Math.hypot(p.x - Y.from.x, p.z - Y.from.z) < 6) return; Y.at = now; Y.from = { x: p.x, z: p.z }; Y.job = solidYardSteps(Y.from); }
      for (const t0 = performance.now(); performance.now() - t0 < 1;) {
        const r = Y.job.next(); if (!r.done) continue;
        Y.job = null; Y.tiles = r.value.next;
        if (r.value.changed) {
          const add = [...Y.tiles.values()].flatMap(t => t.list);
          worldObstacles = worldObstacles.filter(o => !o.drawn).concat(add); Y.put = add.length;   // (obstacleSignature sees the new list by its sum; obstacleVersion stays: all the grass was laid anew for it, js/scatter.js)
        }
        return;
      }
    }
if (typeof keloEveryFrame === 'function') { keloEveryFrame(solidPlanFrame); keloEveryFrame(solidYardFrame); }
