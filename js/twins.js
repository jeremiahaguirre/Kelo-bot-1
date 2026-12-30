// Kelo-bot-1 — js/twins.js
// Loaded after picturebatch.js. Los Angeles is full of things that are exactly alike: 45 cars, each with four equal wheels
// and the same body in another colour, the wheel's cabins, chairs, lamps. Each part was a draw of its own (17 a car).
// Here things of the same shape and the same material (its colour may differ) are drawn together, as copies of one
// (THREE.InstancedMesh). They may move, turn and drive: every picture asks each of them where it is, on the
// renderer's own walk (js/chunks.js KeloChunkLayers.test), so the copies stand exactly where the things are, in their own
// colour. One whose shape or material changed draws itself again in that very picture. Nothing in the scene is
// moved or taken away: clicks, colliders and all other code still use the real things.
// What is left and shares only its material (walls, posts, boxes in every colour and shape) goes into one batch for each
// material (THREE.BatchedMesh): one call to the graphics card, with a list of who is in view.
// (Kelo-1 himself was tried too: 51 draws fewer at home, no time saved, so he is drawn as he is.)
// Sums are done from a point near by, so nothing trembles 12,000 units from the middle of the map.
// window.KELO_TWINS_OFF = true turns it off (for comparisons).

const TWINS = { MIN: 3, SCAN_MS: 10000, SCAN_SOON_MS: 2000, SLICE_MS: 1.5, MAX_VERTS: 20000, BATCH_VERTS: 6000, BATCH_MIN: 4 };
const twins = { root: null, world: null, sets: new Map(), shadowSets: new Map(), batches: new Map(), looks: new WeakMap(), shapes: new Map(), job: null, scanAt: 0, found: 0, trash: [], pass: 0,
  frustum: new THREE.Frustum(), m: new THREE.Matrix4(), sphere: new THREE.Sphere(), at: new THREE.Vector3(), looking: false, colour: new THREE.Color() };

const twinWarming = () => typeof laTrip !== 'undefined' && laTrip.warming;

// The copies of one kind: drawn in the picture, or in the shadows, never both
class KeloTwinRootLayers extends THREE.Layers {
  // (reached last on the walk: everyone has been asked)
  test(layers) {
    if (layers !== camera.layers) return false;
    (chunkShadowPhase ? twins.shadowSets : twins.sets).forEach(twinSettle);
    if (!chunkShadowPhase) twins.batches.forEach(twinBatchSettle);
    return false;
  }
}
class KeloTwinLayers extends THREE.Layers {
  // (made behind the black: not on LA's layer until its shader is there, js/latrip.js laFirstDraw puts it on)
  constructor(set) { super(); this.twinSet = set; this.mask = twinWarming() ? 1 : 33; }
  // (behind the black, js/latrip.js laFirstDraw: with nothing in it, so that its shape is on the graphics card before it is needed)
  test(layers) { return layers === camera.layers && chunkShadowPhase === this.twinSet.shadow && (this.twinSet.shown > 0 || (twinWarming() && (this.mask & 32) !== 0)); }
}
function twinSettle(S) {
      S.shown = S.n; S.n = 0; S.mesh.count = S.shown;
      if (!S.dirty) return;
      S.dirty = false;
      for (const a of [S.mesh.instanceMatrix, S.mesh.instanceColor]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, S.shown * a.itemSize); a.needsUpdate = true; }
    }

// Everything a material is, but its colour (and names): two with the same are drawn alike
const TWIN_NOT = new Set(['uuid', 'id', 'name', 'version', 'userData', 'color', 'defines', '_listeners', 'onBeforeCompile', 'customProgramCacheKey']);
function twinValue(v) {
      if (v === null || v === undefined || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return String(v);
      if (v.isTexture) return v.uuid;
      if (v.isColor) return v.r + ',' + v.g + ',' + v.b;
      if (v.isVector2) return v.x + ',' + v.y;
      if (v.isEuler) return v.x + ',' + v.y + ',' + v.z;
      return Array.isArray(v) && v.every(q => typeof q === 'number') ? '[' + v + ']' : null;   // (null: nothing we can compare)
    }
function twinLook(m) {
      if (!m || !m.color || !m.isMaterial || m.transparent || !m.visible || m.wireframe || m.transmission > 0 || m.alphaHash || m.isShaderMaterial) return null;
      // (a shader of its own may ask where the thing stands; the paint's dirt and wear, js/heavykit.js hvGrime, do not)
      const hv = m.userData.hvOwn === m.onBeforeCompile && m.userData.hvOwn ? m.userData.hv : null, wall = Boolean(m.userData.batchOwn) && m.userData.batchOwn === m.onBeforeCompile;
      if (!hv && !wall && (m.onBeforeCompile !== chunkDefaultBeforeCompile || m.customProgramCacheKey !== pictureProgramKey)) return null;
      const out = [wall ? 'wall' : '', m.type, hv ? 'hv' + m.customProgramCacheKey() : wall ? m.customProgramCacheKey().slice(-1) : ''];
      for (const k of Object.keys(m)) { if (TWIN_NOT.has(k)) continue; const v = twinValue(m[k]); if (v === null) return null; out.push(k + '=' + v); }
      out.push(JSON.stringify(m.defines || {}));
      if (hv) for (const k in hv) { const v = twinValue(hv[k].value); if (v === null) return null; out.push(v); }
      return out.join('|');
    }
// Asked once a picture for each material: is it still as it was? (what changes at night or in the rain every time, all of it in turns)
function twinLookSame(m, L) {
      if (L.pass === twins.pass) return L.same;
      L.pass = twins.pass;
      L.same = m.version === L.version && m.visible && !m.transparent && m.map === L.map && m.envMap === L.envMap && m.onBeforeCompile === L.compile
        && m.roughness === L.rough && m.envMapIntensity === L.envI && m.emissiveIntensity === L.glow && (!m.emissive || m.emissive.r === L.er && m.emissive.g === L.eg && m.emissive.b === L.eb)
        && ((twins.pass + L.turn) % 240 !== 0 || twinLook(m) === L.key);
      return L.same;
    }
function twinLookOf(m) {
      let L = twins.looks.get(m);
      if (L && twinLookSame(m, L)) return L;
      const key = twinLook(m), e = m.emissive;
      L = { key, version: m.version, map: m.map, envMap: m.envMap, compile: m.onBeforeCompile, rough: m.roughness, envI: m.envMapIntensity, glow: m.emissiveIntensity, er: e && e.r, eg: e && e.g, eb: e && e.b, turn: m.id % 240, pass: -1, same: true };
      twins.looks.set(m, L);
      return L;
    }

// The same shape, number for number (every car had its own copy of the wheels)
function twinShapeSame(a, b) {
      const A = a.attributes, B = b.attributes, n = Object.keys(A);
      if (n.length !== Object.keys(B).length || Boolean(a.index) !== Boolean(b.index)) return false;
      const same = (p, q) => { if (!q || p.itemSize !== q.itemSize || p.normalized !== q.normalized || p.array.constructor !== q.array.constructor || p.array.length !== q.array.length) return false; const x = p.array, y = q.array; if (x !== y) for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
      return n.every(k => same(A[k], B[k])) && (!a.index || same(a.index, b.index));
    }
function twinShapeOk(g) {
      if (!g || !g.isBufferGeometry || g.isInstancedBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
      for (const k in g.attributes) if (!g.attributes[k].isBufferAttribute || g.attributes[k].isInstancedBufferAttribute) return false;
      return g.attributes.position.count <= TWINS.MAX_VERTS;
    }
function twinShape(g) {
      const p = g.attributes.position, a = p.array, n = a.length;
      const key = [n, g.index ? g.index.count : 0, Object.keys(g.attributes).join(), a[0], a[n >> 1], a[n - 1], a[(n >> 2) + 1]].join();
      const list = twins.shapes.get(key) || twins.shapes.set(key, []).get(key);
      let S = list.find(q => q.known.has(g));
      if (!S) { S = list.find(q => twinShapeSame(q.geo, g)); if (!S) { S = { id: twins.shapes.size + ':' + list.length, geo: g, known: new WeakSet() }; list.push(S); } S.known.add(g); }
      if (!S.geo.boundingSphere) S.geo.computeBoundingSphere();
      return S;
    }

function twinSet(map, key, shape, material, shadow, receive) {
      let S = map.get(key);
      if (S) return S;
      S = { key, shadow, n: 0, shown: 0, need: 0, dirty: false, ready: false, size: 0, geo: shape.geo, sphere: shape.geo.boundingSphere, material, receive, anchor: null, mesh: null };
      map.set(key, S);
      return S;
    }
function twinRoom(S, n, at) {
      if (S.mesh && n <= S.size) return;
      const size = Math.max(8, 1 << Math.ceil(Math.log2(n))), old = S.mesh;
      if (!S.anchor) S.anchor = new THREE.Vector3().copy(at).round();
      const mesh = new THREE.InstancedMesh(S.geo, S.material, size);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (!S.shadow) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(size * 3), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      mesh.name = 'twin';
      mesh.frustumCulled = false;
      mesh.castShadow = S.shadow;
      mesh.receiveShadow = S.receive;
      mesh.userData.castLocked = mesh.userData.noShadow = true;
      mesh.raycast = () => {};
      mesh.count = 0;
      mesh.boundingSphere = S.sphere.clone();   // (only for the order it is drawn in)
      mesh.position.copy(S.anchor);
      mesh.updateMatrix(); mesh.matrixAutoUpdate = false; mesh.updateMatrixWorld(true);
      mesh.layers = new KeloTwinLayers(S);
      if (old) { twins.root.remove(old); old.dispose(); }
      twins.root.add(mesh);
      Object.assign(S, { mesh, size, n: 0, shown: 0 });
    }

// One of them is asked for in a picture (or for the shadows): true = its copy is drawn in its place
function twinPut(S, o, colour) {
      if (S.n >= S.size) return false;
      const e = o.matrixWorld.elements, a = S.mesh.instanceMatrix.array, k = S.n * 16, A = S.anchor;
      let d = false;
      for (let i = 0; i < 16; i++) { const v = Math.fround(i === 12 ? e[12] - A.x : i === 13 ? e[13] - A.y : i === 14 ? e[14] - A.z : e[i]); if (a[k + i] !== v) { a[k + i] = v; d = true; } }
      if (colour) { const c = S.mesh.instanceColor.array, q = S.n * 3, r = Math.fround(colour.r), g = Math.fround(colour.g), b = Math.fround(colour.b); if (c[q] !== r || c[q + 1] !== g || c[q + 2] !== b) { c[q] = r; c[q + 1] = g; c[q + 2] = b; d = true; } }
      S.n++;
      if (d) S.dirty = true;
      return true;
    }
function twinHolds(r, shadow) {
      const T = twins, o = r.mesh, m = r.mat;
      if (r.batch !== null) return !shadow && twinBatchHolds(r, r.batch, r.id);
      if (!T.looking || o.material !== m || o.geometry !== r.geo || r.pos.version !== r.version || o.renderOrder !== 0) return false;
      const S = shadow ? r.shadow : r.set;
      if (!S || !S.ready) return false;
      const e = o.matrixWorld.elements;
      // (a mirrored one shows its other side: it draws itself)
      if (e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2]) + e[8] * (e[1] * e[6] - e[5] * e[2]) <= 0) return false;
      const L = r.look;
      if (L.pass === T.pass ? !L.same : !twinLookSame(m, L)) return false;
      T.sphere.copy(S.sphere).applyMatrix4(o.matrixWorld);
      if (shadow) {
        if (!o.castShadow) return false;
        if (chunkView.shadowOk) { T.sphere.radius += CHUNK_SHADOW_MARGIN; if (!chunkView.shadow.intersectsSphere(T.sphere)) return true; }
        return twinPut(S, o, null);
      }
      if (o.receiveShadow !== S.receive) return false;
      return T.frustum.intersectsSphere(T.sphere) ? twinPut(S, o, m.color) : true;
    }

// --- One batch for a material ------------------------------------------------------------------------------------
function twinWhite(m0) {
      // (white, with each one's own colour on its copy: the same colour. A material of its own, so nothing else's shader changes)
      const own = m0.userData; m0.userData = {}; const m = m0.clone(); m0.userData = own;   // (clone() writes userData out as text, pictures and all)
      m.color.setRGB(1, 1, 1, THREE.ColorManagement.workingColorSpace);
      m.onBeforeCompile = m0.onBeforeCompile;
      m.customProgramCacheKey = m0.customProgramCacheKey;
      m.userData = {};
      return m;
    }
const TWIN_MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'lightMap'];
// The numbers of a shape that its material asks for; null: it has not got them, or not as plain numbers
function twinNeeds(g, m) {
      if (TWIN_MAPS.some(k => m[k] && m[k].channel > 0) || m.clearcoatNormalMap || m.anisotropy > 0) return null;
      const names = ['position', 'normal'];
      if (TWIN_MAPS.some(k => m[k])) names.push('uv');
      if (m.vertexColors) names.push('color');
      return names.every(k => g.attributes[k] && !g.attributes[k].normalized && g.attributes[k].array instanceof Float32Array && g.attributes[k].itemSize === (k === 'uv' ? 2 : 3) && !g.attributes[k].isInterleavedBufferAttribute) ? names : null;
    }
function twinBatchShape(g, names) {
      const q = new THREE.BufferGeometry(), n = g.attributes.position.count;
      names.forEach(k => q.setAttribute(k, g.attributes[k]));
      if (g.index) q.setIndex(g.index); else { const ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; q.setIndex(new THREE.BufferAttribute(ix, 1)); }
      q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox;
      return q;
    }
function twinBatchRoom(B, things, verts, index) {
      const M = B.mesh, up = n => Math.ceil(n * 1.25);
      if (!M) {
        const mesh = new THREE.BatchedMesh(things, verts, index, B.material);
        B.anchor.round();
        Object.assign(mesh, { name: 'twinBatch', frustumCulled: false, perObjectFrustumCulled: false, sortObjects: false, castShadow: false, receiveShadow: B.receive, raycast: () => {} });
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);   // (only for the order it is drawn in)
        mesh.userData.castLocked = mesh.userData.noShadow = true;
        mesh.position.copy(B.anchor); mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
        mesh.layers = new KeloTwinLayers(B);
        twins.root.add(mesh); mesh.updateMatrixWorld(true);
        B.mesh = mesh;
      } else {
        if (B.things + things > M.maxInstanceCount) M.setInstanceCount(up(B.things + things));
        if (B.verts + verts > M._maxVertexCount || B.index + index > M._maxIndexCount) M.setGeometrySize(up(B.verts + verts), up(B.index + index));
      }
      B.things += things; B.verts += verts; B.index += index;
      const grow = (a, n) => { const b = new a.constructor(n); b.set(a); return b; }, n = B.mesh.maxInstanceCount;
      if (B.seen.length < n) { B.seen = grow(B.seen, n); B.on = grow(B.on, n); B.where = grow(B.where, n * 19); }
    }
// The new ones of a material: their shapes go in once, then each is a copy of one
function* twinBatchAdd(list, key, names) {
      const T = twins, m0 = list[0][2], receive = list[0][0].receiveShadow;
      let B = T.batches.get(key);
      const fresh = list.filter(([o, , mat]) => !(B && o.layers.twin && o.layers.twin.batch === B && o.layers.twin.geo === o.geometry && o.layers.twin.mat === mat)).map(([o, L, mat]) => ({ o, L, geo: o.geometry, mat, s: null }));   // (as they are now: either may be swapped before its turn comes, and is then found again)
      if (!fresh.length) return;
      T.found += fresh.length;
      if (!B) {
        B = { key, shadow: false, shown: 0, n: 0, ready: false, material: twinWhite(m0), receive, mesh: null, anchor: new THREE.Vector3().setFromMatrixPosition(list[0][0].matrixWorld), things: 0, verts: 0, index: 0,
          seen: new Int32Array(0), on: new Uint8Array(0), where: new Float32Array(0), shapes: new Map() };
        T.batches.set(key, B);
      }
      const shapes = new Map(); let verts = 0, index = 0;
      for (const q of fresh) {
        const s = q.s = twinShape(q.geo);
        if (!B.shapes.has(s) && !shapes.has(s)) { shapes.set(s, q.geo); verts += s.geo.attributes.position.count; index += s.geo.index ? s.geo.index.count : s.geo.attributes.position.count; }
        yield;
      }
      twinBatchRoom(B, fresh.length, Math.max(verts, 1), Math.max(index, 1));
      yield;
      for (const [s, g] of shapes) { B.shapes.set(s, B.mesh.addGeometry(twinBatchShape(g, names))); yield; }
      for (const { o, L, geo, mat, s } of fresh) {
        const id = B.mesh.addInstance(B.shapes.get(s)), pos = geo.attributes.position;
        B.mesh.setVisibleAt(id, false); B.on[id] = 0; B.seen[id] = -1;
        B.mesh.setColorAt(id, T.colour.setRGB(1, 1, 1));   // (there from the start: it is part of the shader)
        if (o.layers.constructor === THREE.Layers) o.layers = new KeloChunkLayers(null, o.layers.mask);
        o.layers.twin = { mesh: o, mat, geo, pos, version: pos.version, look: L, set: null, shadow: null, batch: B, id };
      }
    }
// (the shaders turn a colour into light before they sum it up, js/lighting.js; a batch's colours go in as light already)
function twinLight(c) { return c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4); }
function twinBatchHolds(r, B, id) {
      const T = twins, o = r.mesh, m = r.mat, L = r.look;
      if (!T.looking || !B.ready || o.material !== m || o.geometry !== r.geo || r.pos.version !== r.version || o.renderOrder !== 0) return false;
      if (o.receiveShadow !== B.receive) return false;
      const e = o.matrixWorld.elements;
      if (e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2]) + e[8] * (e[1] * e[6] - e[5] * e[2]) <= 0) return false;
      if (L.pass === T.pass ? !L.same : !twinLookSame(m, L)) return false;
      if (r.geo.boundingSphere === null) r.geo.computeBoundingSphere();   // (its shape was swapped between the look round and its turn, or let go of its measure: three.js would do the same, BUG-516)
      T.sphere.copy(r.geo.boundingSphere).applyMatrix4(o.matrixWorld);
      if (!T.frustum.intersectsSphere(T.sphere)) return true;
      const w = B.where, k = id * 19, A = B.anchor, c = m.color;
      let d = false;
      for (let i = 0; i < 16; i++) { const v = Math.fround(i === 12 ? e[12] - A.x : i === 13 ? e[13] - A.y : i === 14 ? e[14] - A.z : e[i]); if (w[k + i] !== v) { w[k + i] = v; d = true; } }
      if (d) B.mesh.setMatrixAt(id, T.m.fromArray(w, k));
      const R = Math.fround(c.r), G = Math.fround(c.g), H = Math.fround(c.b);
      if (w[k + 16] !== R || w[k + 17] !== G || w[k + 18] !== H) { w[k + 16] = R; w[k + 17] = G; w[k + 18] = H; B.mesh.setColorAt(id, T.colour.setRGB(twinLight(c.r), twinLight(c.g), twinLight(c.b))); }
      B.seen[id] = T.pass; B.n++;
      return true;
    }
function twinBatchSettle(B) {
      if (B.n || B.shown) for (let i = 0; i < B.things; i++) { const on = B.seen[i] === twins.pass ? 1 : 0; if (on !== B.on[i]) { B.on[i] = on; B.mesh.setVisibleAt(i, on === 1); } }
      B.shown = B.n; B.n = 0;
    }

// Who is like whom: Los Angeles is walked a little a frame, again and again (cars and people's things come later)
function* twinScan(W) {
      const T = twins, found = new Map(), alone = new Map(), all = [];
      const walk = o => { if (o.isMesh) all.push(o); for (const c of o.children) walk(c); };
      for (const c of W.group.children.slice()) { walk(c); yield; }
      for (let i = 0; i < all.length; i++) {
        if (i % 25 === 24) yield;
        const o = all[i], L = o.layers;
        if (o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.morphTargetInfluences || Array.isArray(o.material) || !o.frustumCulled || o.renderOrder !== 0 || o.onBeforeRender !== chunkDefaultBeforeRender || o.customDepthMaterial) continue;
        if (L.constructor !== THREE.Layers && !(L instanceof KeloChunkLayers)) continue;
        if (!twinShapeOk(o.geometry)) continue;
        let up = false; for (let a = o.parent; a; a = a.parent) if (a.renderOrder !== 0) up = true;
        const look = !up && twinLookOf(o.material);
        if (!look || !look.key) continue;
        const p = o.geometry.attributes.position, quick = p.count + ',' + (o.geometry.index ? o.geometry.index.count : 0) + '|' + look.key + '|' + o.receiveShadow;
        (found.get(quick) || found.set(quick, []).get(quick)).push([o, look, o.material]);   // (with the material that was looked at: by its turn, some frames on, what stands before the lens has faded and wears another, js/fadelots.js, js/followcam.js)
        if (p.count <= TWINS.BATCH_VERTS) alone.set(o, [look, o.material]);
      }
      T.shadowSets.forEach(D => { D.need = 0; });
      for (const list of found.values()) {
        if (list.length < TWINS.MIN) continue;
        const kinds = new Map();
        for (const it of list) { const s = twinShape(it[0].geometry); (kinds.get(s) || kinds.set(s, []).get(s)).push(it); yield; }
        for (const [shape, group] of kinds) {
          if (group.length < TWINS.MIN || group[0][1].key.startsWith('wall')) continue;
          const o0 = group[0][0], m0 = group[0][2], key = shape.id + '|' + group[0][1].key + '|' + o0.receiveShadow;
          let S = T.sets.get(key);
          if (!S) {
            const m = twinWhite(m0);
            S = twinSet(T.sets, key, shape, m, false, o0.receiveShadow);
          }
          twinRoom(S, group.length, T.at.setFromMatrixPosition(o0.matrixWorld));
          const side = shadowBatchSide(m0);
          let D = null;
          if (side >= 0 && group.some(([o]) => o.castShadow)) { D = twinSet(T.shadowSets, shape.id + '|' + side, shape, S.material, true, false); D.need += group.length; twinRoom(D, D.need, T.at); }
          for (const [o, look, mat] of group) {
            if (o.layers.constructor === THREE.Layers) o.layers = new KeloChunkLayers(null, o.layers.mask);
            const pos = o.geometry.attributes.position;
            if (!o.layers.twin || o.layers.twin.set !== S) T.found++;
            o.layers.twin = { mesh: o, mat, geo: o.geometry, pos, version: pos.version, look, set: S, shadow: D, batch: null, id: 0 };
            alone.delete(o);
          }
          yield;
        }
      }
      // What is left, by material
      if (!renderer.extensions.has('WEBGL_multi_draw')) return;
      const by = new Map();
      for (const [o, [look, mat]] of alone) {
        const names = twinNeeds(o.geometry, mat);
        if (!names) continue;
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        const k = look.key + '|' + o.receiveShadow, b = by.get(k) || by.set(k, { names, look, list: [] }).get(k);
        b.list.push([o, look, mat]);
      }
      yield;
      for (const b of by.values()) if (b.list.length >= TWINS.BATCH_MIN) yield* twinBatchAdd(b.list, b.look.key + '|' + b.list[0][0].receiveShadow, b.names);
    }
// LA is gone: none of them is drawn any more; what they hold on the graphics card is let go of a little a frame
function twinDrop() {
      const T = twins;
      for (const map of [T.sets, T.shadowSets, T.batches]) {
        map.forEach(S => { S.ready = false; if (S.mesh) { T.root.remove(S.mesh); T.trash.push(S.mesh); } if (map !== T.shadowSets) T.trash.push(S.material); });   // (shapes and pictures belong to the things)
        map.clear();
      }
      T.shapes.clear();
      Object.assign(T, { job: null, world: null, scanAt: 0, found: 0, looks: new WeakMap() });
    }
function twinSweep() {
      const t0 = performance.now();
      while (twins.trash.length && performance.now() - t0 < TWINS.SLICE_MS) twins.trash.pop().dispose();
    }
function twinWork(ms) {
      const T = twins, until = performance.now() + ms;
      while (T.job && performance.now() < until) if (T.job.next().done) { T.job = null; T.scanAt = performance.now() - (T.found ? TWINS.SCAN_MS - TWINS.SCAN_SOON_MS : 0); T.found = 0; }   // (models still arriving: again soon)
    }
// All of LA at once, behind the black (js/latrip.js laFirstDraw): the copies' shaders are then made with the others'
async function twinsAhead(frame, ms) {
      if (!twinsWorld()) return;
      if (!twins.job) twins.job = twinScan(twins.world);
      while (twins.job) { twinWork(ms); if (twins.job) await frame(); }
    }
function twinsWorld() {
      const T = twins, W = typeof laWorld !== 'undefined' ? laWorld : null;
      if (T.world && T.world !== W) twinDrop();
      if (!W || !W.group || !W.group.parent || !chunkReady || window.KELO_TWINS_OFF || window.KELO_CHUNKS_OFF) return null;
      if (!T.root) {
        T.root = new THREE.Group();
        T.root.name = 'twins';
        T.root.matrixAutoUpdate = false;
        T.root.layers = new KeloTwinRootLayers();
        chunkSeen.add(T.root);
      }
      // (after LA itself: whoever is asked before the copies are drawn)
      const kids = scene.children;
      if (kids.indexOf(T.root) < kids.indexOf(W.group)) { if (T.root.parent) scene.remove(T.root); scene.add(T.root); }
      return (T.world = W);
    }
function twinFrame(now) {
      if (typeof scene === 'undefined' || !scene || !camera) return;
      if (!scene.userData.keloTwins) {
        scene.userData.keloTwins = true;
        const before = scene.onBeforeRender;
        scene.onBeforeRender = function (r, sc, cam, target) { twinLookOut(cam); return before.call(this, r, sc, cam, target); };
      }
      const W = twinsWorld();
      if (twins.trash.length) twinSweep();
      if (!W || steadyLightsInTheDark()) return;
      const T = twins;
      T.sets.forEach(S => { if (!S.ready) S.ready = pictureBatchReady(S.material); });
      T.batches.forEach(B => { if (!B.ready && B.mesh) B.ready = pictureBatchReady(B.material); });
      T.shadowSets.forEach(S => { S.ready = true; });
      if (!T.job && performance.now() - T.scanAt > TWINS.SCAN_MS) T.job = twinScan(W);
      if (T.job) twinWork(TWINS.SLICE_MS);
    }
// A picture begins: from here on everyone is asked
function twinLookOut(cam) {
      const T = twins;
      T.looking = Boolean(T.world && cam === camera && cam.layers.mask === 32 && !window.KELO_TWINS_OFF && !steadyLightsInTheDark());
      if (!T.looking) { T.sets.forEach(S => { S.shown = S.n = 0; }); T.shadowSets.forEach(S => { S.shown = S.n = 0; }); T.batches.forEach(B => { B.shown = B.n = 0; }); return; }
      T.pass++;
      T.frustum.setFromProjectionMatrix(T.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    }

if (typeof keloEveryFrame === 'function') keloEveryFrame(twinFrame);
