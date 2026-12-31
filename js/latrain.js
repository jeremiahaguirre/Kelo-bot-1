// Kelo-bot-1 — js/latrain.js
// The LA line's train: a modern two-car electric commuter train (made-up livery, "Valley–LA Line"),
// built only when a trip starts (state.unlockedFeatures.laExpansion on) and thrown away after.
//
// Scale: 1.6 world units = 1 metre, like the rest of the world. Each car is 22.4 m long and 2.9 m wide,
// its floor 1.1 m above the rail (level with the platforms), 2.2 m of headroom inside. Real size: a two-car
// single-deck electric commuter unit like the Stadler FLIRT (two-car FLIRT Akku datasheet: 45.7 m over
// both cars, 2.82 m wide), so 22.4 m a car; two sliding doors a side near the car's quarter points.
//
// Car frame (each car's own group): +x is forward (towards the front of the train), +z is the car's
// right side, y = 0 is the top of the rail. The train's group has the two cars; laTrainPlace() puts
// each car on the track by distance along a path, so on a curve each car follows the rails.
//
// What the trip code uses (js/latrip.js):
//   train.cars[i].group, .seats [{ x, z, dir, h, side }], .doors [{ x, side, leaves, open }]
//   train.floor   the floors Kelo-1 stands on (invisible proxies; js/kelo-ik.js rays hit them)
//   laTrainSetDoors(train, side, k)   slide the doors on one side open (k 0..1)
//   laTrainPlace(train, path, s)      the front of the train at distance s along a path
//                                     (the bellows between the cars and the tunnel's shade go with it)

const LA_U = 1.6;                       // world units per metre
// (short: how much sooner a body ends where it is coupled, so the bodies are 1.5 apart. On bends the cars turn up to 22 degrees
// against each other, and with 0.8 the other car's end stood up to 0.42 inside the end wall: BUG-668)
const LA_CAR = { len: 35.8, w: 4.64, floor: 1.76, inside: 3.5, gap: 0.8, short: 0.35, doorX: 10.4, doorW: 2.24, doorH: 3.1 };
const LA_SEAT_H = 0.69;                 // seat top above the floor (the town's chairs are the same height)
const LA_SEAT_Z = [1.06, 1.82];         // aisle and window seat centres, either side of the middle
// the middle of each bay of face-to-face seats (car x): five between the doors, two beyond each door
// (the outermost one only at a car's gangway end: laBuildCar drops bays that would run into the cab)
const LA_BAYS = [-16.0, -13.5, -5.6, -2.8, 0, 2.8, 5.6, 13.5, 16.0];

// How much of the lamps' light the walls, ceiling, seats and floor of a car give back all round (daylight outshines it)
const LA_TRAIN_FILL = { wall: 0.14, ceiling: 0.2, floor: 0.12, seat: 0.4, seatTrim: 0.3, pole: 0.1 };
// One set of materials for every train (built once)
let laTrainMats = null;
function laTrainMaterials() {
      if (laTrainMats) return laTrainMats;
      const std = (color, rough = 0.6, metal = 0.1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
      laTrainMats = {
        body: std(0xe9edf1, 0.32, 0.35), stripe: std(0x1d4ed8, 0.4, 0.2), accent: std(0xf59e0b, 0.45, 0.1), roof: std(0xc9cfd6, 0.5, 0.45),
        under: std(0x2b2f36, 0.8, 0.4), bogie: std(0x1b1d22, 0.7, 0.5), wheel: std(0x6b6f76, 0.35, 0.9),
        glass: new THREE.MeshStandardMaterial({ color: 0x1c2a36, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide }),
        doorGlass: new THREE.MeshStandardMaterial({ color: 0x23323f, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }),
        floor: floorMaterial('vinyl', { still: false, size: null, color: 0x8f969e, contrast: 0.55, rough: 0.55 }), floorLine: std(0xf2c230, 0.6), wall: std(0xdfe4ea, 0.6, 0.05), ceiling: std(0xf1f3f5, 0.7),
        lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff0d2, emissiveIntensity: 0.75, roughness: 0.4 }),
        seat: std(0x234a8c, 0.9, 0.0), seatTrim: std(0x3b3f46, 0.5, 0.4), pole: std(0xf2c230, 0.72, 0.05), rail: std(0xb8bec6, 0.3, 0.85),
        head: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3c4, emissiveIntensity: 2.2 }),
        tail: new THREE.MeshStandardMaterial({ color: 0x400000, emissive: 0xff2a2a, emissiveIntensity: 1.6 }),
        sign: new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffb020, emissiveIntensity: 1.2 }),
        proxy: new THREE.MeshBasicMaterial({ visible: false })
      };
      for (const n in LA_TRAIN_FILL) { const m = laTrainMats[n]; if (m.emissive) { m.emissive.copy(m.color); m.emissiveIntensity = LA_TRAIN_FILL[n]; } }
      return laTrainMats;
    }

// A box's shape: LA has ten thousand of them, so one of 1 x 1 x 1 is worked out and every other is one copy of all its numbers
// (corners 72, normals 72, uv 48, then the index), stretched
let laBoxOne = null;
function laBoxShape(w, h, d) {
      if (!laBoxOne) {
        const T = new THREE.BoxGeometry(1, 1, 1), A = T.attributes;
        if (!A || !A.position || typeof A.position.array === 'undefined') return new THREE.BoxGeometry(w, h, d);   // (a stand-in three.js, in a test)
        const all = new Float32Array(210);
        all.set(A.position.array, 0); all.set(A.normal.array, 72); all.set(A.uv.array, 144); new Uint16Array(all.buffer, 768, 36).set(T.index.array);
        laBoxOne = { all, groups: T.groups };
      }
      const f = new Float32Array(laBoxOne.all), B = f.buffer, g = new THREE.BufferGeometry();
      for (let i = 0; i < 72; i += 3) { f[i] *= w; f[i + 1] *= h; f[i + 2] *= d; }
      g.type = 'BoxGeometry'; g.parameters = { width: w, height: h, depth: d, widthSegments: 1, heightSegments: 1, depthSegments: 1 };
      g.index = new THREE.BufferAttribute(new Uint16Array(B, 768, 36), 1);
      g.attributes.position = new THREE.BufferAttribute(new Float32Array(B, 0, 72), 3); g.attributes.normal = new THREE.BufferAttribute(new Float32Array(B, 288, 72), 3); g.attributes.uv = new THREE.BufferAttribute(new Float32Array(B, 576, 48), 2);
      for (const q of laBoxOne.groups) g.groups.push({ start: q.start, count: q.count, materialIndex: q.materialIndex });
      return g;
    }
// A box in a group (centre x, y, z)
function laBox(g, w, h, d, mat, x, y, z, opts = {}) {
      const m = new THREE.Mesh(laBoxShape(w, h, d), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.ry) m.rotation.y = opts.ry;
      if (opts.rz) m.rotation.z = opts.rz;
      m.castShadow = opts.shadow !== false && mat.transparent !== true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    }
function laCyl(g, r0, r1, h, mat, x, y, z, seg = 12, opts = {}) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
      m.position.set(x, y, z);
      if (opts.rx) m.rotation.x = opts.rx;
      if (opts.rz) m.rotation.z = opts.rz;
      m.castShadow = opts.shadow !== false;
      m.receiveShadow = true;
      g.add(m);
      return m;
    }

// Join every plain mesh under `root` (recursively) into one mesh per material, in root's frame.
// Meshes with userData.laKeep (doors, lamps that change) and their children are left alone.
// Identical plain materials (same look, no texture maps, no glow) made separately in different places share
// one, so the merge below folds them into one mesh: far fewer draw calls. Materials that glow or carry
// a texture are left as they are (some are changed at runtime: night lights, tally lamps).
const laMatCanon = new Map();
const laTmpScale = new THREE.Vector3();
function laLowShadows() { return typeof graphicsLevel === 'string' && graphicsLevel === 'fast'; }
function laCanonMaterial(m) {
      if (!m || !m.isMeshStandardMaterial || m.map || m.normalMap || m.roughnessMap || m.emissiveMap || m.alphaMap || m.envMap) return m;
      if (m.emissive && m.emissive.getHex() !== 0) return m;
      if (m.userData && (m.userData.laTile || m.userData.laNoShare)) return m;
      const key = [m.color.getHex(), m.roughness.toFixed(3), m.metalness.toFixed(3), m.transparent ? 1 : 0, m.opacity.toFixed(3), m.side, m.depthWrite ? 1 : 0, m.vertexColors ? 1 : 0, m.flatShading ? 1 : 0, m.visible ? 1 : 0].join('|');
      const c = laMatCanon.get(key);
      if (c) return c;
      laMatCanon.set(key, m);
      return m;
    }
// A shape whose numbers can be read as they lie (packed or interleaved ones, from a model, are unpacked first)
function laPlainShape(g) {
      for (const n in g.attributes) { const a = g.attributes[n]; if (a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return g.index ? g.toNonIndexed() : g.clone(); }
      return g;
    }
// Shape g's n corners, moved by m, into the arrays `into` from corner `from` on (triangle by triangle, no index)
function laWriteShape(into, from, g, n, m) {
      const I = g.index && g.index.array, flip = m.determinant() < 0, whole = n - n % 3;
      // (a mirrored thing, one negative scale: its triangles turn over with it, or it is seen inside out)
      const at = i => { const k = flip && i < whole ? (i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i) : i; return I ? I[k] : k; };
      for (const name in into) {
        const A = g.attributes[name].array, S = g.attributes[name].itemSize, O = into[name]; let q = from * S;
        if (name === 'position') {
          const [a, b, c, , d, e, f, , h, i2, j, , x, y, z] = m.elements;
          for (let i = 0; i < n; i++, q += 3) { const k = at(i) * 3, u = A[k], v = A[k + 1], w = A[k + 2]; O[q] = a * u + d * v + h * w + x; O[q + 1] = b * u + e * v + i2 * w + y; O[q + 2] = c * u + f * v + j * w + z; }
        } else if (name === 'normal') {
          // (its inverse turned over, but for the length, which is made 1 below)
          const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10] = m.elements, w = flip ? -1 : 1, a = (m5 * m10 - m6 * m9) * w, b = (m6 * m8 - m4 * m10) * w, c = (m4 * m9 - m5 * m8) * w;
          const d = (m2 * m9 - m1 * m10) * w, e = (m0 * m10 - m2 * m8) * w, f = (m1 * m8 - m0 * m9) * w, h = (m1 * m6 - m2 * m5) * w, i2 = (m2 * m4 - m0 * m6) * w, j = (m0 * m5 - m1 * m4) * w;
          for (let i = 0; i < n; i++, q += 3) { const k = at(i) * 3, u = A[k], v = A[k + 1], t = A[k + 2], X = a * u + d * v + h * t, Y = b * u + e * v + i2 * t, Z = c * u + f * v + j * t, l = Math.sqrt(X * X + Y * Y + Z * Z) || 1; O[q] = X / l; O[q + 1] = Y / l; O[q + 2] = Z / l; }
        } else for (let i = 0; i < n; i++, q += S) { const k = at(i) * S; for (let s = 0; s < S; s++) O[q + s] = A[k + s]; }
      }
    }
// World-scale texture coordinates by box projection, from positions P and normals N, onto geometry g
function laTileUVs(g, P, N, tile) {
      const uv = new Float32Array(P.count * 2), p = P.array, q = N.array;
      if (p instanceof Float32Array && q instanceof Float32Array && !P.isInterleavedBufferAttribute && !N.isInterleavedBufferAttribute) for (let i = 0, k = 0; i < P.count; i++, k += 3) {
        const nx = Math.abs(q[k]), ny = Math.abs(q[k + 1]), nz = Math.abs(q[k + 2]), up = ny >= nx && ny >= nz;
        uv[i * 2] = (up || nx < nz ? p[k] : p[k + 2]) / tile; uv[i * 2 + 1] = (up ? p[k + 2] : p[k + 1]) / tile;
      } else for (let i = 0; i < P.count; i++) {
        const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
        const a = ny >= nx && ny >= nz ? P.getX(i) : nx >= nz ? P.getZ(i) : P.getX(i), b = ny >= nx && ny >= nz ? P.getZ(i) : P.getY(i);
        uv[i * 2] = a / tile; uv[i * 2 + 1] = b / tile;
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
// The only thing made of a tiled material under a root is not joined to anything, so it stays the mesh it is: its texture
// is laid out at real size all the same (one picture stretched over the whole boardwalk otherwise)
function laTileOne(o, inv) {
      const tile = o.material && o.material.userData && o.material.userData.laTile, G = o.geometry;
      if (!tile || !G.attributes.normal) return;
      const g = G.index ? G.toNonIndexed() : G.clone(), at = g.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      laTileUVs(g, at.attributes.position, at.attributes.normal, tile);
      at.dispose(); o.geometry = g; G.dispose();
    }
// What each part of a joined mesh fills, in the mesh's own measure (js/fadelots.js)
function laNoteLots(mesh, at, end) {
      const n = at.length, A = new Uint32Array(n + 1), B = new Float32Array(n * 6), P = mesh.geometry.attributes.position.array; A.set(at); A[n] = end;
      for (let i = 0; i < n; i++) { const k = i * 6; B[k] = B[k + 1] = B[k + 2] = Infinity; B[k + 3] = B[k + 4] = B[k + 5] = -Infinity;
        for (let q = A[i] * 3; q < A[i + 1] * 3; q += 3) for (let a = 0; a < 3; a++) { const v = P[q + a]; if (v < B[k + a]) B[k + a] = v; if (v > B[k + 3 + a]) B[k + 3 + a] = v; } }
      mesh.userData.lotAt = A; mesh.userData.lotBox = B;
    }
function laMergeStatic(root) { return laRunAll(laMergeStaticSteps(root)); }
// While LA is being built over many frames, a model that loads waits until the city is whole and in the scene (they
// all look for their stand-in there, and a merge half way would miss it); then they go in a few a frame
// (js/latrip.js laLetModelsIn). LA's loaders hand out their promises through this.
const laModelGate = { shut: false, waiting: [] };
function laAfterBuild(promise) {
      return promise.then(r => (laModelGate.shut ? new Promise(done => laModelGate.waiting.push(() => done(r))) : r));
    }
// Work in steps: a generator that yields wherever it may be left until the next frame (the LA build, js/lamap.js
// laBuildWorldSteps; run over frames by js/latrip.js laInFrames). laRunAll runs one through in one go.
function laRunAll(steps) {
      let r;
      do r = steps.next(); while (!r.done);
      return r.value;
    }
function* laMergeStaticSteps(root) {
      // (what it stands in first: LA's own group is new and its place not worked out yet; done by somebody else between two
      // steps, the parts joined after that went 12000 units off, and Sunset Threads stood without its front)
      root.updateWorldMatrix(true, true);
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const sets = new Map(), drop = [];
      const m4 = new THREE.Matrix4();
      const walk = o => {
        if (o !== root && o.userData && o.userData.laKeep) return;
        if (o.isMesh && !o.isInstancedMesh && o.geometry && o.geometry.attributes.position && o !== root) {
          if (!Array.isArray(o.material)) o.material = laCanonMaterial(o.material);
          // on Low, small props (a bench, a bin, a chair, the goods on a shelf) cast no shadow: a third of the draw calls
          // were the shadow pass, mostly these
          if (o.castShadow && laLowShadows()) {
            if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
            const sc = o.getWorldScale(laTmpScale), r = o.geometry.boundingSphere.radius * Math.max(sc.x, sc.y, sc.z);
            if (r < 1.2) o.castShadow = false;
          }
          const names = Object.keys(o.geometry.attributes).filter(n => n === 'position' || n === 'normal' || n === 'uv').sort().join(',');
          const key = o.material.uuid + '|' + o.castShadow + '|' + names;
          if (!sets.has(key)) sets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, list: [] });
          sets.get(key).list.push(o);
        }
        o.children.forEach(walk);
      };
      walk(root);
      // (of one material some that throw a shadow and some that do not were two draws; the shadow is drawn once either way, so they go together.
      // Not what glows or is seen through: that never throws one)
      for (const [key, set] of [...sets]) {
        const other = !set.cast && !Array.isArray(set.mat) && !set.mat.transparent && !(set.mat.emissive && set.mat.emissive.getHex()) && sets.get(key.replace('|false|', '|true|'));
        if (other && other.recv === set.recv) { for (const o of set.list) other.list.push(o); sets.delete(key); }
      }
      yield;
      for (const set of sets.values()) {
        if (set.list.length < 2) { laTileOne(set.list[0], inv); continue; }
        // (every shape is written straight into the joined mesh: a copy of each, that copy turned, and all of them copied once more
        // were a quarter of the time LA takes to build)
        const lots = [];   // (lots: where each part's points begin, for the Follow camera, js/fadelots.js)
        const shapes = set.list.map(o => laPlainShape(o.geometry)), out = new THREE.BufferGeometry(), into = {};
        const total = shapes.reduce((t, g) => t + (g.index ? g.index.count : g.attributes.position.count), 0);
        Object.keys(shapes[0].attributes).forEach(n => {
          if (/^(color|uv1|uv2|tangent)$/.test(n) || !shapes.every(g => g.attributes[n])) return;
          const size = shapes[0].attributes[n].itemSize;
          into[n] = new Float32Array(total * size); out.setAttribute(n, new THREE.BufferAttribute(into[n], size));
        });
        let work = 0, from = 0;
        for (let k = 0; k < shapes.length; k++) {
          const o = set.list[k], g = shapes[k], n = g.index ? g.index.count : g.attributes.position.count;
          laWriteShape(into, from, g, n, m4.multiplyMatrices(inv, o.matrixWorld));
          const was = o.userData.lotAt; if (was) for (let i = 0; i + 1 < was.length; i++) lots.push(from + was[i]); else lots.push(from); from += n;
          if (g !== o.geometry) g.dispose();
          // (a hundred shapes in one go were 50 to 100 ms: a rest between them)
          if ((work += n) > 12000) { work = 0; yield; }
        }
        // world-scale texture coordinates (box projection) for tiled materials
        const tile = set.mat.userData && set.mat.userData.laTile;
        if (tile && out.attributes.position && out.attributes.normal) laTileUVs(out, out.attributes.position, out.attributes.normal, tile);
        out.computeBoundingSphere();
        const mesh = new THREE.Mesh(out, set.mat);
        laNoteLots(mesh, lots, from);
        mesh.castShadow = set.cast; mesh.receiveShadow = set.recv;
        set.list.forEach(o => { drop.push(o); });
        root.add(mesh);
        yield;
      }
      // (out of their groups all at once: one by one each looked for its place among hundreds)
      const gone = new Set(drop), from = new Set(drop.map(o => o.parent));
      // (the list itself stays the same one: js/matrixfast.js holds on to it, and with a new one it went on through all the old parts in every frame)
      from.forEach(q => { if (!q) return; const c = q.children; let k = 0; for (const o of c) if (!gone.has(o)) c[k++] = o; c.length = k; });
      drop.forEach(o => { o.parent = null; o.geometry.dispose(); });
      if (typeof fcamLotsNote === 'function') fcamLotsNote(root);
      // empty groups left behind
      const empties = [];
      root.traverse(o => { if (o !== root && o.isGroup && !o.children.length && !(o.userData && o.userData.laKeep)) empties.push(o); });
      empties.forEach(o => o.parent && o.parent.remove(o));
      return root;
    }

// One drawing for the whole town. A shop's walls, roof and edges are joined house by house, so that a house's roof can be off while he is
// inside; but cast concrete, cast walls and membrane stand on every house, and each was a draw, and another in the shadows. So
// what is of one of these is written once more into one mesh for the town, and that is what is drawn. The houses' own pieces stay in the
// scene, seen as before by all who ask what stands where (js/solid.js, js/followcam.js, rays), only the picture leaves them out. A piece
// that is hidden, faded, moved, dressed anew or gone is taken out of the big mesh in that same frame and draws itself again.
const LA_TOWN_JOIN = ['concrete', 'castWall', 'roofDeck'];   // (not the roofs' units and not steel: a hundred thousand triangles more in every picture for seven draws)
class LaDrawnTogether extends THREE.Layers {   // (asked for the picture and for its shadows with the camera's own; anybody else's question is answered as ever)
      test(layers) { return typeof camera !== 'undefined' && camera && layers === camera.layers ? false : super.test(layers); }
    }
const laDrawnTogether = new LaDrawnTogether(), LA_JOIN_AT = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];
function* laTownJoin(W) {
      if (typeof window !== 'undefined' && window.KELO_TOWN_JOIN_OFF) return;
      const M = laMaterials(), by = new Map(), J = { parts: [], meshes: [], group: W.group };
      LA_TOWN_JOIN.forEach(k => { if (M[k]) by.set(M[k], true); });
      const sets = new Map(), at = new THREE.Vector3();
      W.group.updateMatrixWorld(true);
      // (not what is only shown from near, the rooms, nor what goes about by itself)
      const walk = o => {
        if (o !== W.group && (o.userData.laInterior || o.userData.solidDoor || !o.visible)) return;
        const l = o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && by.get(o.material), a = l && o.geometry.attributes;
        if (l && a.position && a.normal && a.uv && !a.color && (o.layers.mask & 1)) {
          // (the west of the town, the studio and the beach, and the east, its towers, by themselves: one is mostly behind him)
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); at.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);
          const k = o.material.uuid + '|' + o.receiveShadow + '|' + (at.x - W.group.position.x > 95); if (!sets.has(k)) sets.set(k, { mat: o.material, list: [] }); sets.get(k).list.push(o);
        }
        o.children.forEach(walk);
      };
      walk(W.group); yield;
      const inv = new THREE.Matrix4().copy(W.group.matrixWorld).invert(), m4 = new THREE.Matrix4();
      for (const { mat, list } of sets.values()) {
        if (list.length < 2) continue;
        const shapes = list.map(o => laPlainShape(o.geometry)), total = shapes.reduce((t, g) => t + (g.index ? g.index.count : g.attributes.position.count), 0);
        const into = { position: new Float32Array(total * 3), normal: new Float32Array(total * 3), uv: new Float32Array(total * 2) }, geo = new THREE.BufferGeometry();
        let from = 0, work = 0; const parts = [];
        for (let i = 0; i < list.length; i++) {
          const o = list[i], g = shapes[i], n = g.index ? g.index.count : g.attributes.position.count;
          laWriteShape(into, from, g, n, m4.multiplyMatrices(inv, o.matrixWorld)); if (g !== o.geometry) g.dispose();
          parts.push({ o, mat, a: from, n, mesh: null, geo: o.geometry, at: LA_JOIN_AT.map(k => o.matrixWorld.elements[k]), was: o.layers, out: false, gone: false }); from += n;
          if ((work += n) > 12000) { work = 0; yield; }
        }
        for (const n in into) geo.setAttribute(n, new THREE.BufferAttribute(into[n], n === 'uv' ? 2 : 3));
        const idx = new Uint32Array(total); for (let i = 0; i < total; i++) idx[i] = i;
        geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, mat); mesh.name = 'la-town-join';
        mesh.castShadow = list.some(o => o.castShadow); mesh.receiveShadow = list[0].receiveShadow; mesh.raycast = () => {};
        Object.assign(mesh.userData, { laKeep: true, townJoin: true, solidPass: 'drawn for the houses, whose own pieces are solid' });
        for (const p of parts) { p.mesh = mesh; p.o.layers = laDrawnTogether; J.parts.push(p); }
        W.group.add(mesh); J.meshes.push(mesh); yield;
      }
      W.townJoin = J;
    }
// Before every picture (js/realism.js renderWorld): is each piece still as it was joined?
function laTownJoinFrame() {
      const J = typeof laWorld !== 'undefined' && laWorld && laWorld.townJoin; if (!J || !J.group.visible) return;
      for (const p of J.parts) {
        if (p.gone) continue;
        const o = p.o, e = o.matrixWorld.elements; let out = o.material !== p.mat, q = o;
        if (o.geometry !== p.geo) { const g = o.geometry; if ((g.index ? g.index.count : g.attributes.position.count) === p.n && g.attributes.uv) { p.geo = g; const U = p.mesh.geometry.attributes.uv; laWriteShape({ uv: U.array }, p.a, g, p.n, o.matrixWorld); U.addUpdateRange(p.a * 2, p.n * 2); U.needsUpdate = true; } else out = p.gone = true; }   // (the same triangles, its picture laid out anew: js/surfaces.js)
        for (; q && q !== J.group; q = q.parent) if (!q.visible) out = true;
        if (!q) { out = p.gone = true; }
        for (let i = 0; i < 12; i++) if (Math.abs(e[LA_JOIN_AT[i]] - p.at[i]) > 1e-4) { out = p.gone = true; break; }   // (it moves: from now on it draws itself)
        if (out === p.out) { if (!out && o.layers !== laDrawnTogether) { p.was = o.layers; o.layers = laDrawnTogether; } continue; }   // (js/chunks.js may have hung its own on it since)
        p.out = out; if (out) p.was.mask = laDrawnTogether.mask; o.layers = out ? p.was : laDrawnTogether;   // (LA has a layer of its own, told to all of it on arrival: js/latrip.js laShowLayers)
        const I = p.mesh.geometry.index; for (let i = p.a; i < p.a + p.n; i++) I.array[i] = out ? p.a : i;
        I.addUpdateRange(p.a, p.n); I.needsUpdate = true;
      }
    }

// A canvas sign texture (text on a colour)
function laSignTexture(text, { bg = '#111827', fg = '#ffffff', w = 512, h = 128, font = 'bold 64px Inter, Arial, sans-serif', align = 'center' } = {}) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
      g.fillStyle = fg;
      g.font = font;
      g.textAlign = align;
      g.textBaseline = 'middle';
      // (more than one line: '\n' between them)
      const L = String(text).split('\n'), step = parseFloat((font.match(/([\d.]+)px/) || [0, 64])[1]) * 1.12;
      L.forEach((q, i) => g.fillText(q, align === 'left' ? 16 : w / 2, h / 2 + 2 + (i - (L.length - 1) / 2) * step, w - 24));
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      return tex;
    }

// A sign that is seen from behind too (BUG-675): one sheet with a second face. words: the same words, the right way round there as
// well (it hangs free, people come from both sides); else a plain back in the sign's own colour (the texture's corner). No new mesh
function laSignBack(m, words = false) {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, n = P.count, I = g.index ? Array.from(g.index.array) : [...Array(n).keys()];
      const p = [...P.array], q = [...N.array], u = [...U.array];
      // (the back is the front turned half round about its upright; a plain one shows the corner's colour all over)
      for (let i = 0; i < n; i++) { p.push(-P.getX(i), P.getY(i), P.getZ(i) - 0.02); q.push(-N.getX(i), N.getY(i), -N.getZ(i)); u.push(words ? U.getX(i) : 0.004, words ? U.getY(i) : 0.02); }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
      b.setIndex(I.concat(I.map(i => i + n))); g.dispose(); m.geometry = b; m.material.side = THREE.FrontSide;
      return m;
    }

// One car. cab: +1 a driving cab at the front (+x), -1 at the back, 0 none
function laBuildCar(cab, label) { return laRunAll(laBuildCarSteps(cab, label)); }
function* laBuildCarSteps(cab, label) {   // (piece by piece: both cars in one frame were 50 ms as he set off)
      const M = laTrainMaterials(), C = LA_CAR, L = C.len, W = C.w, F = C.floor, H = C.inside;
      const g = new THREE.Group();
      g.name = 'la-train-car';
      const half = L / 2, hw = W / 2, top = F + H;
      const back = half - C.short, lo = cab < 0 ? -half : -back, hi = cab > 0 ? half : back, body = hi - lo, midX = (hi + lo) / 2;   // (from its cab to its coupled end)
      // Underframe, skirts and the two bogies (with axleboxes, brake discs, and coil springs)
      laBox(g, L - 1.2, 0.9, W - 0.5, M.under, 0, 1.0, 0);
      [-1, 1].forEach(sd => {
        const bx = sd * (half - 4.2);
        laBox(g, 3.6, 0.5, W - 1.0, M.bogie, bx, 0.7, 0);
        // coil springs & damper housings
        [-0.55, 0.55].forEach(sx => [-1, 1].forEach(zs => {
          laCyl(g, 0.12, 0.12, 0.36, M.accent, bx + sx, 0.88, zs * 1.05, 8);
        }));
        [-1, 1].forEach(ax => {
          laCyl(g, 0.08, 0.08, 2.3, M.bogie, bx + ax * 1.1, 0.46, 0, 8, { rx: Math.PI / 2 });
          [-1, 1].forEach(zs => {
            laCyl(g, 0.46, 0.46, 0.18, M.wheel, bx + ax * 1.1, 0.46, zs * 1.15, 14, { rx: Math.PI / 2 });
            laCyl(g, 0.52, 0.52, 0.04, M.wheel, bx + ax * 1.1, 0.46, zs * 1.05, 14, { rx: Math.PI / 2 });
            // axlebox bearing cap
            laBox(g, 0.24, 0.22, 0.14, M.under, bx + ax * 1.1, 0.46, zs * 1.28);
          });
        });
      });
      // Floor slab and its top (yellow line by each door)
      laBox(g, body, 0.16, W - 0.12, M.floor, midX, F - 0.08, 0);
      yield;
      // Side walls with window and door openings
      const doors = [-C.doorX, C.doorX];
      const isDoor = x => doors.some(d => Math.abs(x - d) < C.doorW / 2);
      const cabEnd = cab ? cab * (half - 2.6) : null;
      const sill = F + 1.2, head = F + 2.75;
      [-1, 1].forEach(sd => {
        const z = sd * (hw - 0.06);
        // spans of wall between the doors (x from..to)
        const cuts = [lo + 0.1, ...doors.flatMap(d => [d - C.doorW / 2, d + C.doorW / 2]), hi - 0.1];
        for (let i = 0; i < cuts.length; i += 2) {
          const a = cuts[i], b = cuts[i + 1], len = b - a, mid = (a + b) / 2;
          laBox(g, len, sill - 0.75, 0.12, M.body, mid, (sill + 0.75) / 2, z);
          laBox(g, len, 0.34, 0.13, M.stripe, mid, sill - 0.32, z + sd * 0.01);
          laBox(g, len, top - head, 0.12, M.body, mid, (head + top) / 2, z);
          // overhead luggage rack inside above windows
          laBox(g, len - 0.3, 0.04, 0.42, M.rail, mid, head + 0.12, z - sd * 0.28, { shadow: false });
          // window piers and glass
          const nWin = Math.max(1, Math.round(len / 2.6)), step = len / nWin;
          for (let k = 0; k <= nWin; k++) laBox(g, 0.26, head - sill, 0.12, M.body, a + k * step, (sill + head) / 2, z);
          const glass = new THREE.Mesh(new THREE.PlaneGeometry(len - 0.1, head - sill), M.glass);
          glass.position.set(mid, (sill + head) / 2, z + sd * 0.02);
          glass.rotation.y = sd > 0 ? 0 : Math.PI;
          g.add(glass);
        }
        // above each door
        doors.forEach(d => laBox(g, C.doorW, top - (F + C.doorH), 0.12, M.body, d, (F + C.doorH + top) / 2, z));
        doors.forEach(d => laBox(g, C.doorW + 0.3, 0.06, 0.02, M.accent, d, F + C.doorH + 0.08, z + sd * 0.07));
      });
      yield;
      // Underframe equipment boxes
      [-7.5, -3.2, 0, 3.2, 7.5].forEach(ux => laBox(g, 2.0, 0.45, W - 0.9, M.bogie, ux, 0.72, 0));
      // Roof (a low curve), rooftop HVAC pods, pantograph, and the ceiling with two light strips
      const roofGeo = new THREE.CylinderGeometry(hw, hw, body, 20, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.22, 1);
      const roof = new THREE.Mesh(roofGeo, M.roof);
      roof.position.set(midX, top, 0);
      roof.castShadow = true;
      g.add(roof);
      [-8.5, 8.5].forEach(hx => { laBox(g, 3.2, 0.34, 2.2, M.roof, hx, top + 0.62, 0); laBox(g, 2.2, 0.06, 1.4, M.under, hx, top + 0.8, 0, { shadow: false }); });
      if (cab > 0) {
        laBox(g, 1.6, 0.14, 1.4, M.under, -1.5, top + 0.54, 0);
        laBox(g, 1.8, 0.06, 0.08, M.rail, -1.5, top + 0.92, 0.5, { rz: 0.35 });
        laBox(g, 1.8, 0.06, 0.08, M.rail, -1.5, top + 0.92, -0.5, { rz: 0.35 });
        laBox(g, 0.12, 0.06, 1.8, M.rail, -0.7, top + 1.24, 0);
      }
      laBox(g, body - 0.2, 0.05, W - 0.3, M.ceiling, midX, top - 0.02, 0, { shadow: false });
      [-0.9, 0.9].forEach(z => laBox(g, L - 1.4, 0.04, 0.22, M.lamp, 0, top - 0.06, z, { shadow: false }));
      // Grab rails along the ceiling and poles by the doors
      [-1.0, 1.0].forEach(z => laCyl(g, 0.035, 0.035, L - 1.6, M.rail, 0, top - 0.5, z, 8, { rz: Math.PI / 2, shadow: false }));
      doors.forEach(d => [-1, 1].forEach(ox => laCyl(g, 0.04, 0.04, H, M.pole, d + ox * 1.45, F + H / 2, 0.55 * ox, 10)));
      yield;
      // Ends: a plain end wall with a gangway door, or the driving cab with its sloped nose
      [-1, 1].forEach(sd => {
        const x = sd * (back - 0.08);
        if (cab === sd) {
          // the cab wall behind the driver, with a window in its door
          laBox(g, 0.12, H, W - 0.2, M.wall, cabEnd, F + H / 2, 0);
          const nose = new THREE.Group();
          nose.position.x = sd * half;
          nose.scale.x = sd;
          laBox(nose, 1.2, top - 0.75, W - 0.1, M.body, 0.6, (top + 0.75) / 2, 0);
          laBox(nose, 1.0, 1.6, W - 0.4, M.body, 1.5, 1.6, 0);
          // lower pilot skirt + central coupler head + air hoses
          laBox(nose, 0.6, 0.48, W - 0.6, M.under, 1.85, 0.58, 0);
          laBox(nose, 0.55, 0.24, 0.42, M.bogie, 2.25, 0.88, 0);
          const ws = laBox(nose, 0.12, 2.2, W - 0.5, M.glass, 1.3, F + 1.9, 0, { rz: -0.38, shadow: false });
          ws.userData.glass = true;
          // windshield wipers
          [-0.75, 0.75].forEach(wz => laBox(nose, 0.04, 0.85, 0.05, M.under, 1.38, F + 1.85, wz, { rz: -0.38, rx: 0.18, shadow: false }));
          // side mirrors
          [-1, 1].forEach(mz => laBox(nose, 0.24, 0.34, 0.12, M.under, 0.9, F + 2.05, mz * (hw + 0.16)));
          laBox(nose, 0.1, 0.36, W - 0.4, M.stripe, 2.0, 1.85, 0);
          // main headlights + lower ditch lights
          [-1, 1].forEach(zs => {
            laBox(nose, 0.08, 0.2, 0.55, cab > 0 ? M.head : M.tail, 2.03, 1.35, zs * 1.5, { shadow: false });
            laBox(nose, 0.08, 0.18, 0.32, cab > 0 ? M.head : M.tail, 2.05, 0.92, zs * 1.15, { shadow: false });
          });
          // destination sign over the windscreen
          const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.42), new THREE.MeshBasicMaterial({ map: laSignTexture(label || 'VALLEY – LA', { bg: '#0a0a0a', fg: '#ffb020', font: 'bold 70px Inter, Arial, sans-serif' }) }));
          sign.position.set(1.4, top - 0.35, 0);
          sign.rotation.y = Math.PI / 2;
          sign.scale.x = sd;   // (the rear nose is the front one mirrored: its sign read back to front)
          sign.userData.laKeep = true;
          nose.add(sign);
          g.add(nose);
        } else {
          laBox(g, 0.12, top - 0.75, W - 0.12, M.body, x, (top + 0.75) / 2, 0);
          // gangway door (a window in it) inside
          laBox(g, 0.05, 2.6, 1.3, M.doorGlass, x - sd * 0.07, F + 1.6, 0, { shadow: false });
        }
      });
      yield;
      // Seats: bays of four facing four (two each side of the aisle, two rows facing each other)
      const seats = [];
      // (a bay runs to 1.4 either side of its middle: up to the cab wall at the cab end, the gangway at the other)
      const passCab = cab ? Math.min(Math.abs(cabEnd) - 0.3, half - 0.4) : half - 0.4;
      LA_BAYS.forEach(c => {
        if (Math.abs(c) + 1.4 > (c * cab > 0 ? passCab : half - 0.4)) return;
        [-1, 1].forEach(dir => {
          // dir: the way the row faces (+x or -x); its cushion is 0.8 from the bay's middle
          const rx = c - dir * 0.8;
          [-1, 1].forEach(side => {
            const zc = side * (LA_SEAT_Z[0] + LA_SEAT_Z[1]) / 2;
            laBox(g, 0.66, 0.16, 1.5, M.seat, rx, F + LA_SEAT_H - 0.08, zc);
            laBox(g, 0.14, 0.86, 1.5, M.seat, rx - dir * 0.36, F + LA_SEAT_H + 0.38, zc, { rz: dir * 0.12 });
            laBox(g, 0.5, LA_SEAT_H - 0.16, 1.3, M.seatTrim, rx, F + (LA_SEAT_H - 0.16) / 2, zc);
            laBox(g, 0.12, 0.12, 1.5, M.seatTrim, rx - dir * 0.36, F + LA_SEAT_H + 0.86, zc);
            LA_SEAT_Z.forEach(sz => seats.push({ x: rx, z: side * sz, dir, h: LA_SEAT_H, side, aisle: sz === LA_SEAT_Z[0], taken: false }));
          });
        });
        // a little table under the windows between facing rows
        [-1, 1].forEach(side => laBox(g, 0.7, 0.06, 0.4, M.seatTrim, c, F + 0.9, side * (hw - 0.4)));
      });
      // Yellow lines on the floor at each door
      doors.forEach(d => laBox(g, C.doorW, 0.012, 0.12, M.floorLine, d, F + 0.006, 0, { shadow: false }));
      yield;
      // Doors: two leaves each side of each doorway, sliding apart along the outside of the body
      const doorList = [];
      doors.forEach(d => [-1, 1].forEach(side => {
        const leaves = [-1, 1].map(lr => {
          const leaf = new THREE.Group();
          leaf.userData.laKeep = true;
          const w = C.doorW / 2;
          laBox(leaf, w - 0.02, C.doorH, 0.07, M.body, 0, C.doorH / 2, 0);
          laBox(leaf, w - 0.3, 1.5, 0.08, M.doorGlass, 0, C.doorH * 0.62, 0, { shadow: false });
          laBox(leaf, w - 0.02, 0.1, 0.08, M.stripe, 0, 0.95, 0);
          leaf.userData.closedX = d + lr * w / 2;
          leaf.userData.openX = d + lr * (w / 2 + w - 0.1);
          leaf.position.set(leaf.userData.closedX, F, side * (hw + 0.02));
          g.add(leaf);
          return leaf;
        });
        doorList.push({ x: d, side, leaves, open: 0 });
      }));
      yield;
      // Car number and a line name on each side
      const tex = laSignTexture(`${label || 'VALLEY – LA LINE'}`, { bg: null, fg: '#1d4ed8', font: 'bold 60px Inter, Arial, sans-serif' });
      [-1, 1].forEach(sd => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
        p.position.set(-2.2, F + 0.62, sd * (hw + 0.005));
        p.rotation.y = sd > 0 ? 0 : Math.PI;
        p.userData.laKeep = true;
        g.add(p);
      });
      // The floor he stands on (an invisible proxy, so foot rays find a flat floor)
      const floor = new THREE.Mesh(new THREE.BoxGeometry(cab ? L - 3.2 : L - 0.4, 0.1, W - 0.3), M.proxy);
      floor.position.set(cab ? -cab * 1.4 : 0, F - 0.05, 0);
      floor.userData.laKeep = true;
      floor.userData.laFloor = true;
      g.add(floor);
      // doorway thresholds are floor too
      doors.forEach(d => [-1, 1].forEach(sd => { const t = laBox(g, C.doorW, 0.1, 0.4, M.proxy, d, F - 0.05, sd * (hw - 0.05), { shadow: false }); t.userData.laKeep = true; t.userData.laFloor = true; }));
      yield* laMergeStaticSteps(g);
      return { group: g, seats, doors: doorList, cab, floor };
    }

// The whole train: two cars, cabs at both ends. LA_TRAIN_LAMP: each car's light, LA_TRAIN_FALL: how fast it falls off (hardly: a row of lamps is even;
// at 5 to 8 and 0.6 it burnt what was next to it white: Jeremiah, 2026-12-30, "the train one is shining too much"). What looks away from it has LA_TRAIN_FILL
const LA_TRAIN_LAMP = 2.1, LA_TRAIN_FALL = 0.25, laTrainLampAt = new THREE.Vector3();
// The lamps run the whole car, but one light stands for them, and from the middle of 22 m it did not reach him: while he is aboard it stands for the
// lamps a little way along from him, never over his head
function laTrainLampBy(car) {
      if (!car.light) return;
      const him = typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos, L = LA_CAR; let x = 0;
      if (him) { const q = car.group.worldToLocal(laTrainLampAt.set(him.x, him.y, him.z)); if (Math.abs(q.x) < L.len / 2 + 1 && Math.abs(q.z) < L.w / 2 + 0.6) x = q.x + (q.x > 0 ? -3.4 : 3.4); }
      if (Math.abs(x - car.light.position.x) > 0.01) car.light.position.x += (x - car.light.position.x) * 0.06;
    }
function laBuildTrain(label) { return laRunAll(laBuildTrainSteps(label)); }
function* laBuildTrainSteps(label = 'VALLEY – LA LINE') {
      const group = new THREE.Group();
      group.name = 'la-train';
      const cars = [yield* laBuildCarSteps(1, label), yield* laBuildCarSteps(-1, label)];
      cars.forEach(c => group.add(c.group));
      // A ring of soft light inside each car so the seats read in the tunnel and at night
      cars.forEach(c => {
        const l = new THREE.PointLight(0xfff3dd, LA_TRAIN_LAMP, 14, LA_TRAIN_FALL);   // (even, as a row of lamps is, and hardly farther than the car; lit from the start: the train that waited for him at night stood dark until its doors shut)
        l.position.set(0, LA_CAR.floor + LA_CAR.inside - 0.7, -0.6);
        c.group.add(l);
        c.light = l;
        c.group.add(c.shade = laTunnelShade());
      });
      const bellows = laBuildBellows();
      cars[0].group.add(bellows);
      return { group, cars, bellows, len: cars.length * LA_CAR.len + (cars.length - 1) * LA_CAR.gap, s: 0, path: null };
    }

// The bellows round the way from one car to the other: folds that bend with the train, from the end of the one to the end of
// the other wherever those stand (two stiff boxes before, that went through the other car's wall on a bend)
const LA_BELLOWS = { w: 1.9, over: 0.2, folds: 7, deep: 0.09 };
function laBuildBellows() {
      const n = LA_BELLOWS.folds * 2, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 4 * 6 * 3), 3));
      const m = new THREE.Mesh(g, laTrainMaterials().under);
      m.name = 'la-train-bellows';
      m.userData.laKeep = true;
      m.castShadow = m.receiveShadow = true;
      return m;
    }
const laBellowsTmp = { v: new THREE.Vector3(), a: [], b: [] };
function laPlaceBellows(train) {
      const m = train.bellows, A = train.cars[0].group, B = train.cars[1].group, C = LA_CAR, T = laBellowsTmp, n = LA_BELLOWS.folds * 2;
      const y0 = C.floor - LA_BELLOWS.over, y1 = C.floor + C.inside + LA_BELLOWS.over, hw = LA_BELLOWS.w / 2;
      // (all of it in the front car's frame: corner c of the ring at each end, wide and drawn in)
      let moved = false;
      for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) {
        const d = k ? LA_BELLOWS.deep : 0, y = c === 0 || c === 3 ? y0 + d : y1 - d, z = c < 2 ? -hw + d : hw - d, i = (k * 4 + c) * 3;
        T.a[i] = C.short - C.len / 2; T.a[i + 1] = y; T.a[i + 2] = z;
        A.worldToLocal(B.localToWorld(T.v.set(C.len / 2 - C.short, y, z)));
        if (!(Math.abs(T.v.x - m.userData['x' + i]) < 1e-3 && Math.abs(T.v.y - m.userData['y' + i]) < 1e-3 && Math.abs(T.v.z - m.userData['z' + i]) < 1e-3)) moved = true;
        T.b[i] = T.v.x; T.b[i + 1] = T.v.y; T.b[i + 2] = T.v.z;
      }
      if (!moved) return;
      for (let i = 0; i < 24; i += 3) { m.userData['x' + i] = T.b[i]; m.userData['y' + i] = T.b[i + 1]; m.userData['z' + i] = T.b[i + 2]; }
      const P = m.geometry.attributes.position, out = P.array;
      let o = 0;
      const put = (ring, c) => { const i = ((ring % 2) * 4 + c) * 3, t = ring / n; for (let q = 0; q < 3; q++) out[o++] = T.a[i + q] + (T.b[i + q] - T.a[i + q]) * t; };
      for (let r = 0; r < n; r++) for (let c = 0; c < 4; c++) { const e = (c + 1) % 4; put(r, c); put(r + 1, c); put(r, e); put(r, e); put(r + 1, c); put(r + 1, e); }
      P.needsUpdate = true;
      m.geometry.computeVertexNormals();
      m.geometry.computeBoundingSphere();
    }

// No sun in a tunnel. LA's bore (js/lamap.js) throws no shadow, so the sun came through it onto the car's floor while the windows were
// black. Not seen, it only throws the shadow: a shell round as much of the car as is in the bore, narrower than the bore
const LA_TUNNEL_SHADE = { w: 5.6, h: 6.1 };
let laTunnelShadeParts = null;
function laTunnelShade() {
      const S = laTunnelShadeParts = laTunnelShadeParts || { mat: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }) };
      const m = new THREE.Mesh(new THREE.BoxGeometry(1, LA_TUNNEL_SHADE.h, LA_TUNNEL_SHADE.w), S.mat);
      m.name = 'la-tunnel-shade';
      m.position.y = LA_TUNNEL_SHADE.h / 2 - 0.1;
      m.userData.laKeep = true;
      m.castShadow = true;
      m.visible = false;
      return m;
    }
// (the bore is all of LA's line before portalS)
function laPlaceShade(train, path, s) {
      const W = typeof laWorld !== 'undefined' ? laWorld : null, end = W && W.line === path && W.station ? W.station.portalS : 0, C = LA_CAR;
      train.cars.forEach((car, i) => {
        const back = s - i * (C.len + C.gap) - C.len - C.gap / 2, long = Math.min(C.len + C.gap, end - back);
        car.shade.visible = long > 0.05;
        if (!car.shade.visible) return;
        car.shade.scale.x = long;
        car.shade.position.x = -(C.len + C.gap) / 2 + long / 2;
      });
    }

function laDisposeTrain(train) {
      if (!train) return;
      if (train.group.parent) train.group.parent.remove(train.group);
      if (typeof shaderWarmForget === 'function') shaderWarmForget(train.group);
      train.group.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material && o.material.map && !Object.values(laTrainMaterials()).includes(o.material)) { o.material.map.dispose(); o.material.dispose(); }
      });
    }

// Slide the doors on one side (+1 = the car's right, -1 = left; 0 = both) to k (0 shut, 1 open)
function laTrainSetDoors(train, side, k) {
      train.cars.forEach(c => c.doors.forEach(d => {
        if (side && d.side !== side) return;
        d.open = k;
        // the leaves first step out of the body a little, then slide
        const out = Math.min(1, k * 4), slide = Math.max(0, (k - 0.15) / 0.85);
        d.leaves.forEach(l => {
          l.position.x = l.userData.closedX + (l.userData.openX - l.userData.closedX) * slide;
          l.position.z = d.side * (LA_CAR.w / 2 + 0.02 + out * 0.07);
        });
      }));
    }

// --- Paths ----------------------------------------------------------------------------------------
// A path is { pts: [{ x, y, z, s }], len }: a polyline with its distance along it at each point
function laMakePath(points) {
      const pts = points.map(p => ({ x: p.x, y: p.y || 0, z: p.z, s: 0 }));
      for (let i = 1; i < pts.length; i++) pts[i].s = pts[i - 1].s + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      return { pts, len: pts[pts.length - 1].s };
    }
// The point at distance s along a path (clamped to its ends, or carried on straight past them),
// and the way it heads (yaw, as three's rotation.y for something whose forward is +x)
function laPathAt(path, s, out = {}) {
      const P = path.pts, n = P.length;
      let i = 1;
      if (s <= 0) i = 1;
      else if (s >= path.len) i = n - 1;
      else { let lo = 1, hi = n - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (P[mid].s < s) lo = mid + 1; else hi = mid; } i = lo; }
      const a = P[i - 1], b = P[i], seg = Math.max(1e-6, b.s - a.s), k = (s - a.s) / seg;
      out.x = a.x + (b.x - a.x) * k;
      out.y = a.y + (b.y - a.y) * k;
      out.z = a.z + (b.z - a.z) * k;
      out.yaw = Math.atan2(-(b.z - a.z), b.x - a.x);
      return out;
    }

// The front of the train at distance s along the path: each car's middle sits on the rails at its own
// distance behind (s - half a car, s - a car and a half and the gap...), facing along the track there
const laTrainTmpA = {}, laTrainTmpB = {};
function laTrainPlace(train, path, s) {
      train.path = path;
      train.s = s;
      const C = LA_CAR;
      train.cars.forEach((car, i) => {
        const front = s - i * (C.len + C.gap) - 4.2, back = s - i * (C.len + C.gap) - (C.len - 4.2);
        const a = laPathAt(path, front, laTrainTmpA), b = laPathAt(path, back, laTrainTmpB);
        const flat = Math.hypot(a.x - b.x, a.z - b.z) || 1;
        car.group.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        car.group.rotation.set(0, Math.atan2(-(a.z - b.z), a.x - b.x), Math.atan2(a.y - b.y, flat));
      });
      laPlaceShade(train, path, s);
      train.group.updateMatrixWorld(true);
      train.cars.forEach(laTrainLampBy);
      laPlaceBellows(train);
    }

// A point in a car's own frame, in the world
function laCarToWorld(car, x, y, z, out = new THREE.Vector3()) {
      car.group.updateMatrixWorld(true);
      return car.group.localToWorld(out.set(x, y, z));
    }
// His heading in the world when he faces `dir` (+1 forward, -1 back) along a car, or across it (dz)
function laCarYaw(car, dx, dz = 0) {
      // in the car frame a heading (dx, dz) is atan2(dx, dz) as three's rotation.y for +z-forward things
      return car.group.rotation.y + Math.atan2(dx, dz);
    }
