// Kelo-bot-1 — js/vehiclebudget.js
// Loaded after vehiclesurfaces.js. What a vehicle's Blender model costs to draw. scripts/vehicle-budget.mjs writes into the
// files, over the same corners, plainer lists of triangles for further off, and which shapes in them throw a shadow. Here:
//   - the picture: every part is drawn with the list that is right for its size on the screen, asked for at every draw, by
//     the camera that draws it (a photo, a thumbnail). No corner of a list strays more than 0.4 of a screen dot.
//   - the shadow: one shape a moving part, whatever it is made of, drawn in the shadow pass alone and never seen.
// Nothing in the scene changes: o.geometry is always the whole near shape, so clicks, colliders, outlines and boxes do not
// depend on where the camera is. Only while the graphics card is told to draw does the shape carry another list.
// window.KELO_VEHICLE_BUDGET_OFF = true turns the lists off (for comparisons).

const VEHICLE_FAR = [36, 16, 7];                            // screen dots a metre below which each list is right (scripts/vehicle-budget.mjs FAR)
const VEHICLE_PICTURE = [72, 36, 16, 7];                    // the picture has one more between (its FINE)
const vehicleLists = new WeakMap();                         // geometry -> { near, far: [index], cast: [count, the near one's first], picture: [index, one more than VEHICLE_PICTURE], front: only fronts are drawn }
const vehicleShadows = new WeakMap();                       // a part's node in the file -> { geometry, lists: [index] }

function vehicleListOpen(buf, n) {
      const b = new Uint8Array(buf), out = new Uint32Array(n);
      let at = 0, was = 0;
      for (let i = 0; i < n; i++) { let d = 0, s = 0, c; do { c = b[at++]; d |= (c & 127) << s; s += 7; } while (c & 128); was += d & 1 ? -((d + 1) >> 1) : d >> 1; out[i] = was; }
      return out;
    }

// A file just loaded: its lists stand behind the near one in the same index while js/vehiclesurfaces.js lays the surfaces
// (that splits corners, in all of them alike), then each is its own
async function vehicleBudgetOpen(gltf) {
      const jobs = new Map();
      gltf.scene.traverse(o => { const far = o.isMesh && o.geometry.index && o.geometry.userData.far; if (Array.isArray(far) && far.length && !jobs.has(o.geometry)) jobs.set(o.geometry, far); });
      await Promise.all([...jobs].map(async ([g, far]) => {
        const U = g.userData, L = await Promise.all([...far, U.fine].filter(Boolean).map(f => (f.view === -2 ? g.index.array : f.view < 0 ? new Uint32Array(0) : gltf.parser.getDependency('bufferView', f.view).then(b => vehicleListOpen(b, f.n)))));
        const near = g.index.array, all = new Uint32Array(near.length + L.reduce((s, l) => s + l.length, 0)), counts = [near.length, ...L.map(l => l.length)];
        all.set(near); let at = near.length; for (const l of L) { all.set(l, at); at += l.length; }
        g.setIndex(new THREE.BufferAttribute(all, 1)); jobs.set(g, { fine: !!U.fine, counts, cast: [g.userData.cast || 0, ...far.map(f => f.cast)], front: g.userData.front === true });
      }));
      const by = new Map(); gltf.scene.traverse(o => { if (o.isMesh && jobs.has(o.geometry)) by.set(o, jobs.get(o.geometry)); });
      return by;
    }
function vehicleBudgetClose(root, by) {
      const done = new Set();
      by.forEach((J, o) => {
        const g = o.geometry; if (done.has(g)) return; done.add(g);
        const all = g.index.array, cut = []; let at = 0;
        const T = g.attributes.position.count < 65535 ? Uint16Array : Uint32Array;
        for (const n of J.counts) { cut.push(new THREE.BufferAttribute(T.from(all.subarray(at, at + n)), 1)); at += n; }
        g.setIndex(cut[0]);
        const fine = J.fine ? cut.pop() : null, [near, ...far] = cut;
        vehicleLists.set(g, { near, far, picture: far.length === 3 ? [near, fine || near, ...far] : null, cast: J.cast, front: J.front });
      });
      // the shadow's shape of every moving part: the corners its lists use, of all its materials
      const same = new Map();
      root.traverse(node => {
        const kids = node.isMesh ? [] : node.children.filter(c => c.isMesh || c.type === 'Group');
        if (!kids.length) return;
        const meshes = []; kids.forEach(k => k.traverse(o => { if (o.isMesh) meshes.push(o); }));
        if (!meshes.length || !meshes.every(o => vehicleLists.has(o.geometry))) return;
        const inv = new THREE.Matrix4().copy(node.matrixWorld).invert(), places = meshes.map(o => new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
        const key = meshes.map((o, i) => o.geometry.uuid + places[i].elements.map(v => v.toFixed(5)).join()).join('|');
        if (!same.has(key)) same.set(key, vehicleShadowShape(meshes, places));
        if (same.get(key)) vehicleShadows.set(node, same.get(key));
      });
    }
function vehicleShadowShape(meshes, places) {
      const P = [], at = new Map(), v = new THREE.Vector3(), lists = [[], [], []];
      meshes.forEach((o, m) => {
        const L = vehicleLists.get(o.geometry), pos = o.geometry.attributes.position, had = new Map();
        lists.forEach((out, q) => {
          const ix = (q ? L.far[q - 1] : L.near).array;
          for (let i = 0; i < L.cast[q]; i++) {
            let n = had.get(ix[i]);
            if (n === undefined) {
              v.fromBufferAttribute(pos, ix[i]).applyMatrix4(places[m]);
              const k = v.x.toFixed(4) + ',' + v.y.toFixed(4) + ',' + v.z.toFixed(4); n = at.get(k);
              if (n === undefined) { n = P.length / 3; P.push(v.x, v.y, v.z); at.set(k, n); }
              had.set(ix[i], n);
            }
            out.push(n);
          }
        });
      });
      if (!lists[0].length) return null;
      const g = new THREE.BufferGeometry(), T = P.length / 3 < 65535 ? Uint16Array : Uint32Array;
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
      const ix = lists.map(l => new THREE.BufferAttribute(T.from(l), 1));
      g.setIndex(ix[0]); g.computeBoundingBox(); g.computeBoundingSphere();
      return { geometry: g, lists: ix };
    }

// How many screen dots a metre of this thing has, at its nearest point, for this camera (in the shadow pass the target is the shadow's own)
const _vbAt = new THREE.Vector3();
function vehicleDots(r, o, cam, shadow = false) {
      const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
      const e = o.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]), T = shadow ? null : r.getRenderTarget(), h = T ? T.height : r.domElement.height;
      const low = typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 0.45 : 1;   // (Low: 0.9 of a dot)
      if (!cam.isPerspectiveCamera) return cam.isOrthographicCamera ? h * k * low * cam.zoom / Math.abs(cam.top - cam.bottom) : 1e9;
      const d = _vbAt.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld).distanceTo(_vbC.setFromMatrixPosition(cam.matrixWorld)) - g.boundingSphere.radius * k;
      return d <= 0 ? 1e9 : low * h * k * cam.projectionMatrix.elements[5] / 2 / d;
    }
function vehicleDotsAt(r, cam, d) { const T = r.getRenderTarget(), h = T ? T.height : r.domElement.height; return d <= 0 ? 1e9 : (typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 0.45 : 1) * h * cam.projectionMatrix.elements[5] / 2 / d; }
const _vbC = new THREE.Vector3();
// Which list: 0 the near one. (A tenth of slack before it goes back to the finer one, so it never flutters at the edge)
function vehicleListAt(dots, was, n, at = VEHICLE_FAR) {
      let i = 0; while (i < n && dots < at[i]) i++;
      if (i < was) { i = was; while (i > 0 && dots > at[i - 1] * 1.1) i--; }
      return i;
    }
function vehicleDrawBefore(r, sc, cam, g) {
      const L = vehicleLists.get(g); if (!L || window.KELO_VEHICLE_BUDGET_OFF) return;
      const dots = (L.dots || vehicleDots)(r, this, cam) * (L.unit || 1);   // (unit: the shape itself is drawn in the town's units, js/lamotors.js)
      const P = L.picture || [L.near, ...L.far];
      this.keloList = vehicleListAt(dots, this.keloList || 0, P.length - 1, L.picture ? VEHICLE_PICTURE : VEHICLE_FAR);
      g.index = P[this.keloList];
    }
function vehicleDrawAfter(r, sc, cam, g) { const L = vehicleLists.get(g); if (L) g.index = L.near; }
function vehicleShadowBefore(r, o, cam, sun, g) {
      const S = this.keloShadow, was = this.keloPlain || 0;
      // (a shadow has soft edges, some dots of its map wide: it may stray twice as far as the picture, 0.8 of a dot, and as far as
      // a dot of the map; on Low, whose shadow is hard and made of dots of 5 cm, as far as the picture and one plainer)
      this.keloPlain = vehicleListAt(Math.min(vehicleDots(r, this, cam, true) / (typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 1 : 2), sun && sun.isOrthographicCamera ? vehicleDots(r, this, sun) / 2 : 1e9), was, 2);
      g.index = S.lists[Math.min(2, this.keloPlain + (typeof graphicsLevel !== 'undefined' && graphicsLevel === 'fast' ? 1 : 0))];
    }
function vehicleShadowAfter(r, o, cam, sun, g) { g.index = this.keloShadow.lists[0]; }

// (a pedal's or a lever's shadow only near where the camera looks, as every small thing's: js/realism.js SMALL_CASTER_SIZE)
function vehicleShadowNear(o) {
      const e = o.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]), t = typeof controls !== 'undefined' && controls && controls.target;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();   // (asked before anything else had looked at the shape: three page errors as a save of the live game was loaded, BUG-619)
      return !t || o.geometry.boundingSphere.radius * k >= 0.3 || (e[12] - t.x) ** 2 + (e[14] - t.z) ** 2 < 196;
    }
// The shadow's shape: only the shadow pass sees it (chunkShadowPhase, js/chunks.js); a ray never does
class KeloVehicleShadowLayers extends THREE.Layers {
  constructor(o) { super(); this.shadowOnly = true; this.of = o; }
  test(layers) { return typeof chunkShadowPhase !== 'undefined' && chunkShadowPhase && (this.mask & layers.mask) !== 0 && vehicleShadowNear(this.of); }
}
// One copy's part has been hung up (js/vehicleglb.js vglbApply): its meshes' hooks and its shadow
function vehicleBudgetDress(node, holder) {
      const S = vehicleShadows.get(node), meshes = [];
      holder.traverse(o => { if (o.isMesh) meshes.push(o); });
      meshes.forEach(o => {
        if (!vehicleLists.has(o.geometry)) return;
        // (the backs that can be seen have faces of their own in the file: scripts/vehicle-budget.mjs)
        if (vehicleLists.get(o.geometry).front && !Array.isArray(o.material)) o.material.side = THREE.FrontSide;
        o.onBeforeRender = vehicleDrawBefore; o.onAfterRender = vehicleDrawAfter;
        if (!meshes.every(m => vehicleLists.has(m.geometry))) return;
        o.castShadow = false; o.userData.castLocked = true;
      });
      if (!S) return;
      const m = new THREE.Mesh(S.geometry, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
      m.name = 'shadow'; m.keloShadow = S; m.castShadow = true; m.receiveShadow = false; m.raycast = () => {};
      m.layers = new KeloVehicleShadowLayers(m); m.onBeforeShadow = vehicleShadowBefore; m.onAfterShadow = vehicleShadowAfter;
      Object.assign(m.userData, { vglb: true, vehicleShadow: true, castLocked: true, realModel: true, sharedGeometry: true, solidPass: true });
      holder.add(m);
    }
