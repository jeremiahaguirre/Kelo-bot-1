// Kelo-bot-1 — js/picturebatch.js
// Loaded after shadowbatch.js. The same idea for the picture itself: the still objects near the camera that share a
// material (js/chunks.js only merges chunks further off) are joined into one shape per chunk and material, so they cost
// one draw. Same material, same triangles, same place, so the picture is the same.
// Every joined object is compared with what was joined on every single draw, on the renderer's own walk (see
// shadowbatch.js): one that moved, opened, changed or was hidden leaves the joined shape before that very picture is
// drawn, and draws itself. Clicks, colliders and everything else still use the real objects; nothing is moved.
// What is hidden with the group it hangs in, or put on the layer nothing draws (a floor's machines while he is on another
// one), is joined along with the rest and left out of the picture until it shows: it is ready before he walks in.
// window.KELO_PICTURE_BATCH_OFF = true turns it off (for comparisons).

const PICTURE_BATCH = { MIN_PARTS: 3, MAX_VERTS: 300000, REBUILD_MS: 12000, LOOK_MS: 3000, MANY: 40, SEND_MS: 1500, RETURN_MS: 1000, SLICE_MS: 2, EVERY_FRAMES: 5 };
const pictureBatch = { root: null, pass: 0, wait: 0, job: null, live: new Set(), drops: 0, builds: 0, buildMs: 0, worstBuildMs: 0 };
// Chunks drawn as their own objects right now (a far chunk's merge, or one out of sight, draws none of them)
function pictureBatchActive(c) { return c.inView && c.inRange && !c.proxyOn; }

class KeloPictureRootLayers extends THREE.Layers {
  test(layers) {
    if (chunkShadowPhase || layers !== camera.layers) return false;
    pictureBatch.live.forEach(b => { if (b.ready && pictureBatchActive(b.chunk)) pictureBatchSettle(b); });
    pictureBatch.pass++;
    return false;
  }
}
class KeloPictureBatchLayers extends THREE.Layers {
  constructor(b) { super(); this.batch = b; }
  test(layers) { return !chunkShadowPhase && layers === camera.layers && this.batch.ready && this.batch.shown > 0 && this.batch.chunk.pictureJoined === this.batch.set && pictureBatchActive(this.batch.chunk); }
}

const pictureBatchNames = new Set(['position', 'normal', 'uv', 'uv1', 'uv2', 'color']);
function pictureBatchMaterial(m) {
      return Boolean(m) && !Array.isArray(m) && m.visible && !m.transparent && !(m.transmission > 0) && !m.wireframe && (m.onBeforeCompile === chunkDefaultBeforeCompile || (typeof floorJoins === 'function' && floorJoins(m)));
    }
function pictureBatchCan(o, c, now) {
      if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || o.morphTargetInfluences || o.renderOrder !== 0 || !o.frustumCulled || o.layers.twin) return false;
      const L = o.layers;
      if (!(L instanceof KeloChunkLayers) || L.chunk !== c || (L.mask !== 1 && L.mask !== 2) || L.nofog || now - L.changedAt < CHUNK_BUSY_MS || (L.pictureLeftAt && now - L.pictureLeftAt < CHUNK_BUSY_MS)) return false;
      if (o.onBeforeRender !== chunkDefaultBeforeRender || !pictureBatchMaterial(o.material)) return false;
      for (let a = o.parent; a; a = a.parent) if (a.renderOrder !== 0) return false;
      const g = o.geometry;
      if (!g || !g.isBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length || g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
      for (const n in g.attributes) {
        const a = g.attributes[n];
        if (!pictureBatchNames.has(n) || !a.isBufferAttribute || a.isInstancedBufferAttribute || ((n === 'position' || n === 'normal') && !(a.array instanceof Float32Array))) return false;
      }
      return true;
    }

// Many parts each have their own `new MeshStandardMaterial({ color })`, alike in all but colour. Those join across
// materials: the colour goes into the joined shape (white material x the part's colour is the same colour), and it
// is compared on every draw too, so a material that is changed later takes its part out again.
const PICTURE_PLAIN_KEYS = ['roughness', 'metalness', 'side', 'flatShading', 'emissiveIntensity', 'envMapIntensity', 'fog', 'toneMapped', 'dithering', 'depthWrite', 'depthTest', 'depthFunc', 'colorWrite',
  'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'blending', 'premultipliedAlpha', 'forceSinglePass', 'stencilWrite', 'precision', 'alphaHash', 'alphaToCoverage', 'opacity', 'alphaTest', 'vertexColors', 'wireframe'];
const PICTURE_MAP_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'lightMap', 'envMap', 'clippingPlanes'];
const pictureProgramKey = THREE.Material.prototype.customProgramCacheKey;
function pictureBatchPlain(m) {
      if (m.type !== 'MeshStandardMaterial' || m.vertexColors || m.opacity !== 1 || m.alphaTest || m.alphaHash || m.alphaToCoverage || m.stencilWrite || m.customProgramCacheKey !== pictureProgramKey) return false;
      // (a surface of js/surfaces.js is plain too: its pictures are shared by every colour)
      const surface = Boolean(m.userData.surfaceKey);
      for (let i = 0; i < PICTURE_MAP_SLOTS.length; i++) if (m[PICTURE_MAP_SLOTS[i]] && !(surface && i < 3)) return false;
      for (const k in m.defines) if (k !== 'STANDARD') return false;
      return true;
    }
const picturePlainMaterials = new Map(); // what they have in common -> the white material they are drawn with
function picturePlainKey(m) { return PICTURE_PLAIN_KEYS.map(k => m[k]).join(':') + ':' + [m.emissive.r, m.emissive.g, m.emissive.b].join(',') + (m.normalMap || m.map ? ':' + [m.map && m.map.uuid, m.normalMap && m.normalMap.uuid, m.roughnessMap && m.roughnessMap.uuid, m.normalScale.x].join() : ''); }
function picturePlainMaterial(key, like) {
      let m = picturePlainMaterials.get(key);
      if (!m) {
        m = like.clone();
        m.color.setRGB(1, 1, 1, THREE.ColorManagement.workingColorSpace);
        m.vertexColors = true;
        m.userData = {};
        picturePlainMaterials.set(key, m);
      }
      return m;
    }
function picturePlainNote(m) { return { r: m.color.r, g: m.color.g, b: m.color.b, er: m.emissive.r, eg: m.emissive.g, eb: m.emissive.b, map: m.map, nm: m.normalMap, rm: m.roughnessMap, roughness: m.roughness, metalness: m.metalness, side: m.side, flatShading: m.flatShading, emissiveIntensity: m.emissiveIntensity, envMapIntensity: m.envMapIntensity, fog: m.fog, toneMapped: m.toneMapped, dithering: m.dithering, depthWrite: m.depthWrite, depthTest: m.depthTest, depthFunc: m.depthFunc, colorWrite: m.colorWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, blending: m.blending, premultipliedAlpha: m.premultipliedAlpha, forceSinglePass: m.forceSinglePass, stencilWrite: m.stencilWrite, precision: m.precision, alphaHash: m.alphaHash, alphaToCoverage: m.alphaToCoverage, opacity: m.opacity, alphaTest: m.alphaTest, vertexColors: m.vertexColors, wireframe: m.wireframe }; }
function picturePlainSame(m, n) {
      const c = m.color, e = m.emissive;
      if (c.r !== n.r || c.g !== n.g || c.b !== n.b || e.r !== n.er || e.g !== n.eg || e.b !== n.eb) return false;
      if (m.map !== n.map || m.normalMap !== n.nm || m.roughnessMap !== n.rm || m.metalnessMap || m.emissiveMap || m.bumpMap || m.aoMap || m.alphaMap || m.lightMap || m.envMap || m.displacementMap || m.clippingPlanes || m.onBeforeCompile !== chunkDefaultBeforeCompile) return false;
      // (each of PICTURE_PLAIN_KEYS by name: gone through as a list this was 0.7 ms of every frame, some hundred materials a picture)
      return m.roughness === n.roughness && m.metalness === n.metalness && m.side === n.side && m.flatShading === n.flatShading && m.emissiveIntensity === n.emissiveIntensity &&
        m.envMapIntensity === n.envMapIntensity && m.fog === n.fog && m.toneMapped === n.toneMapped && m.dithering === n.dithering && m.depthWrite === n.depthWrite &&
        m.depthTest === n.depthTest && m.depthFunc === n.depthFunc && m.colorWrite === n.colorWrite && m.polygonOffset === n.polygonOffset && m.polygonOffsetFactor === n.polygonOffsetFactor &&
        m.polygonOffsetUnits === n.polygonOffsetUnits && m.blending === n.blending && m.premultipliedAlpha === n.premultipliedAlpha && m.forceSinglePass === n.forceSinglePass && m.stencilWrite === n.stencilWrite &&
        m.precision === n.precision && m.alphaHash === n.alphaHash && m.alphaToCoverage === n.alphaToCoverage && m.opacity === n.opacity && m.alphaTest === n.alphaTest &&
        m.vertexColors === n.vertexColors && m.wireframe === n.wireframe;
    }

// Many parts share one material: it is looked over once a picture, not once a part (their notes are one and the same as long
// as it has not changed between two parts being joined)
const picturePlainNotes = new WeakMap();
function picturePlainNoteOf(m) {
      let n = picturePlainNotes.get(m);
      if (!n || !picturePlainSame(m, n)) { n = picturePlainNote(m); n.pass = -1; n.same = true; picturePlainNotes.set(m, n); }
      return n;
    }
function picturePlainHolds(m, n) {
      if (n.pass !== pictureBatch.pass) { n.pass = pictureBatch.pass; n.same = picturePlainSame(m, n); }
      return n.same;
    }

function pictureBatchSame(r) {
      const o = r.mesh, g = o.geometry, m = r.mat;
      if (o.material !== m || g !== r.geo || g.index !== r.index || (r.index && r.index.version !== r.indexVersion) || !m.visible || m.transparent) return false;
      if (o.receiveShadow !== r.receive || o.renderOrder !== 0 || o.onBeforeRender !== chunkDefaultBeforeRender) return false;
      if (r.plain !== null && !picturePlainHolds(m, r.plain)) return false;
      const at = r.attrs, ver = r.versions;
      for (let i = 0; i < at.length; i++) if (at[i].version !== ver[i]) return false;
      if (g.attributes.position !== at[0]) return false;
      const a = o.matrixWorld.elements, b = r.m;
      return a[12] === b[12] && a[13] === b[13] && a[14] === b[14] && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] &&
        a[4] === b[4] && a[5] === b[5] && a[6] === b[6] && a[8] === b[8] && a[9] === b[9] && a[10] === b[10];
    }
function pictureBatchShow(r, on) {
      if (r.on === on) return;
      r.on = on;
      const b = r.batch, ix = b.mesh.geometry.index;
      if (on) ix.array.set(b.indices.subarray(r.start, r.start + r.count), r.start);
      else ix.array.fill(0, r.start, r.start + r.count);
      ix.addUpdateRange(r.start, r.count);
      ix.needsUpdate = true;
      b.shown += on ? 1 : -1;
      batchRangeAfter(r);
      if (!on) { r.leftAt = performance.now(); if (r.stale) r.mesh.layers.pictureLeftAt = r.leftAt; pictureBatch.drops++; }   // (only hidden: still as it was joined)
    }
// Asked for a joined object on the picture's walk: true = the joined shape draws it
function pictureBatchHolds(r) {
      if (!r.batch.ready || window.KELO_PICTURE_BATCH_OFF || r.batch.chunk.pictureJoined !== r.batch.set || !pictureBatchActive(r.batch.chunk)) return false;
      if (!pictureBatchSame(r)) { if (!r.stale) { r.stale = true; r.batch.stale++; } if (r.on) pictureBatchShow(r, false); return false; }
      if (r.stale) { r.stale = false; r.batch.stale--; }
      if (!r.on) {
        if (performance.now() - r.leftAt < PICTURE_BATCH.RETURN_MS) return false;
        pictureBatchShow(r, true);
      }
      r.seen = pictureBatch.pass;
      return true;
    }
function pictureBatchSettle(b) {
      const pass = pictureBatch.pass, parts = b.parts;
      for (let i = 0; i < parts.length; i++) if (parts[i].on && parts[i].seen !== pass) pictureBatchShow(parts[i], false);
    }
function pictureBatchDrop(c) {
      if (!c.pictureJoined) return;
      c.pictureJoined.forEach(b => {
        pictureBatch.live.delete(b);
        pictureBatch.root.remove(b.mesh);
        b.mesh.geometry.dispose(); // (the material belongs to the objects)
        b.parts.forEach(r => { if (r.mesh.layers.picturePart === r) r.mesh.layers.picturePart = null; });
        b.parts = [];   // (whoever still knows the joined shape does not keep what it was made of)
      });
      c.pictureJoined = null;
    }

// Joining a full chunk takes several milliseconds, so it is spread over frames (PICTURE_BATCH.SLICE_MS each). The objects
// draw as before (or in the chunk's older joined shape) until the new one is complete; whatever changed meanwhile is
// caught by the check on its first draw.
function pictureBatchWork() {
      if (typeof frameJoinWaits === 'function' && frameJoinWaits('pictures')) return;   // (joining can wait for a frame with room, js/scene.js: with the others in the first seconds it made 30 to 45 ms)
      const S = pictureBatch, until = performance.now() + PICTURE_BATCH.SLICE_MS, t0 = performance.now();
      while (S.job) {
        const step = S.job.next();
        if (step.done) { S.job = null; S.builds++; }
        if (step.value === 'wait') break;
        if (performance.now() >= until) break;
      }
      S.buildMs += performance.now() - t0; S.worstBuildMs = Math.max(S.worstBuildMs, performance.now() - t0);
    }
// What a part can be joined with: the same surface, shadows taken or not, and the same kinds of numbers for each corner
function pictureBatchKey(o) {
      const at = o.geometry.attributes;
      return pictureBatchPlain(o.material) && at.normal && (!(o.material.map || o.material.normalMap) || (at.uv && at.uv.array instanceof Float32Array)) ? `plain|${picturePlainKey(o.material)}|${o.receiveShadow}` : `${o.material.uuid}|${o.receiveShadow}|${Object.keys(at).sort().map(k => k + at[k].itemSize + at[k].array.constructor.name + at[k].normalized).join()}`;
    }
// Between counting the parts and putting them in, frames go by, and models go on arriving (BUG-262: a part that had got a bigger
// shape meanwhile ran over the end, "RangeError: offset is out of bounds"; one with another material was joined under the old one).
// batchCounted and batchStill: js/shadowbatch.js.
function* pictureBatchSteps(c, now) {
      const sets = new Map(), hidden = [], away = new Set();
      let verts = 0;
      const take = o => {
        o.layers.pictureLone = now;   // (until it is joined below: nobody shares its material, and it is no reason to join again)
        const at = o.geometry.attributes, n = at.position.count;
        if (verts + n > PICTURE_BATCH.MAX_VERTS) return;
        verts += n;
        const key = pictureBatchKey(o);
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
      };
      chunkEachMesh(c, (o, shown) => { if (pictureBatchCan(o, c, now)) { if (shown) take(o); else hidden.push(o); } });
      yield false;
      hidden.forEach(o => { away.add(o); take(o); });   // (what shows goes first, should it be too much for one chunk)
      c.pictureTriedAt = c.pictureBuiltAt = now;
      yield false;
      const mid = c.box.getCenter(new THREE.Vector3()), nm = new THREE.Matrix3(), set = [];
      for (const [key, all] of sets) {
        // (as they are now: the sets before this one took their frames)
        const list = all.filter(o => (pictureBatchCan(o, c, now) && pictureBatchKey(o) === key) || (o.layers.pictureLone = 0)), counted = list.map(batchCounted);
        if (list.length < PICTURE_BATCH.MIN_PARTS) continue;
        const first = { material: list[0].material, receiveShadow: list[0].receiveShadow, geometry: { attributes: { ...list[0].geometry.attributes } } }, plain = key.startsWith('plain|');
        // (a plain material has no pictures of its own: only the shape and which way it faces matter)
        const names = plain ? (first.material.map || first.material.normalMap ? ['position', 'normal', 'uv'] : ['position', 'normal']) : Object.keys(first.geometry.attributes);
        let colours = null;
        let vn = 0, inn = 0;
        list.forEach(o => { const g = o.geometry; vn += g.attributes.position.count; inn += g.index ? g.index.count : g.attributes.position.count; });
        if (plain) colours = new Float32Array(vn * 3);
        const arrays = {}, indices = new Uint32Array(inn);
        names.forEach(n => { const a = first.geometry.attributes[n]; arrays[n] = new a.array.constructor(vn * a.itemSize); });
        const b = { chunk: c, set, parts: [], shown: 0, stale: 0, indices, mesh: null, ready: false };
        let vo = 0, io = 0;
        for (const [i, o] of list.entries()) {
          if (!batchStill(o, counted[i]) || pictureBatchKey(o) !== key) { o.layers.pictureLone = 0; continue; }   // (it draws itself, and waits to be joined with the next)
          const g = o.geometry, at = g.attributes, cnt = at.position.count, e = o.matrixWorld.elements, start = io;
          const tx = e[12] - mid.x, ty = e[13] - mid.y, tz = e[14] - mid.z, N = nm.getNormalMatrix(o.matrixWorld).elements;
          names.forEach(n => {
            const src = at[n].array, dst = arrays[n], s = at[n].itemSize;
            if (n === 'position') for (let i = 0; i < cnt; i++) {
              const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], k = (vo + i) * 3;
              dst[k] = e[0] * x + e[4] * y + e[8] * z + tx; dst[k + 1] = e[1] * x + e[5] * y + e[9] * z + ty; dst[k + 2] = e[2] * x + e[6] * y + e[10] * z + tz;
            } else if (n === 'normal') for (let i = 0; i < cnt; i++) {
              const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], k = (vo + i) * 3;
              const a = N[0] * x + N[3] * y + N[6] * z, q = N[1] * x + N[4] * y + N[7] * z, w = N[2] * x + N[5] * y + N[8] * z, l = Math.sqrt(a * a + q * q + w * w) || 1;
              dst[k] = a / l; dst[k + 1] = q / l; dst[k + 2] = w / l;
            } else dst.set(src.length === cnt * s ? src : src.subarray(0, cnt * s), vo * s);
          });
          if (plain) { const c = o.material.color; for (let i = 0; i < cnt; i++) { const k = (vo + i) * 3; colours[k] = c.r; colours[k + 1] = c.g; colours[k + 2] = c.b; } }
          const ia = g.index ? g.index.array : null, n = ia ? g.index.count : cnt, flip = o.matrixWorld.determinant() < 0; // mirrored: turn its faces back
          for (let i = 0; i + 2 < n; i += 3) {
            const a = ia ? ia[i] : i, q = ia ? ia[i + 1] : i + 1, w = ia ? ia[i + 2] : i + 2;
            indices[io++] = vo + a; indices[io++] = vo + (flip ? w : q); indices[io++] = vo + (flip ? q : w);
          }
          const attrs = [at.position, ...names.filter(k => k !== 'position').map(k => at[k])];
          const r = { mesh: o, batch: b, at: b.parts.length, start, count: io - start, m: Array.from(e), mat: o.material, plain: plain ? picturePlainNoteOf(o.material) : null, receive: o.receiveShadow, geo: g, attrs, versions: attrs.map(a => a.version), index: g.index, indexVersion: g.index ? g.index.version : 0, on: !away.has(o), stale: false, seen: -1, leftAt: 0 };
          b.parts.push(r);
          vo += cnt;
          yield false;
        }
        if (!b.parts.length) continue;
        const geo = new THREE.BufferGeometry();
        names.forEach(n => { const a = first.geometry.attributes[n]; geo.setAttribute(n, new THREE.BufferAttribute(arrays[n], a.itemSize, a.normalized)); });
        if (plain) geo.setAttribute('color', new THREE.BufferAttribute(colours, 3));
        const drawn = indices.slice();
        b.parts.forEach(r => { if (r.on) b.shown++; else drawn.fill(0, r.start, r.start + r.count); });
        geo.setIndex(new THREE.BufferAttribute(drawn, 1));
        geo.computeBoundingSphere();
        geo.computeBoundingBox();
        const mesh = new THREE.Mesh(geo, plain ? picturePlainMaterial(picturePlainKey(first.material), first.material) : first.material);
        mesh.position.copy(mid);
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        mesh.receiveShadow = first.receiveShadow;
        mesh.userData.castLocked = mesh.userData.noShadow = mesh.userData.still = true; // its shadow comes from js/shadowbatch.js or the parts
        mesh.raycast = () => {};
        mesh.layers = new KeloPictureBatchLayers(b);
        b.mesh = mesh;
        batchRange(b);
        set.push(b);
        yield false;
      }
      // Its shapes go to the graphics card a few a frame (js/shaderwarm.js), not all in the frame it takes over in
      if (typeof shaderWarmShapeOf === 'function' && !window.KELO_SHADER_WARM_OFF) {
        const until = performance.now() + PICTURE_BATCH.SEND_MS;
        set.forEach(b => shaderWarmShapeOf(b.mesh, true));
        while (performance.now() < until && !set.every(b => shaderWarmShapeSent(b.mesh.geometry))) yield 'wait';
      }
      // Complete: it takes over from the older one in one go
      pictureBatchDrop(c);
      set.forEach(b => {
        pictureBatch.root.add(b.mesh);
        b.mesh.updateMatrixWorld(true);
        pictureBatch.live.add(b);
        b.parts.forEach(r => { r.mesh.layers.picturePart = r; r.mesh.layers.pictureLone = 0; });
      });
      if (set.length) c.pictureJoined = set;
    }

// Its shader is prepared first (js/shaderwarm.js builds what is new in the scene ahead of its first draw)
function pictureBatchReady(m) {
      if (window.KELO_SHADER_WARM_OFF || typeof shaderWarmFrame !== 'function' || !renderer.properties) return true;
      const p = renderer.properties.get(m).currentProgram;
      return shaderWarm.failed.has(m) || Boolean(p && p.isReady());
    }
function pictureBatchFrame(now) {
      if (!chunkReady || !scene) return;
      const S = pictureBatch;
      if (!S.root) {
        S.root = new THREE.Group();
        S.root.name = 'pictureBatches';
        S.root.matrixAutoUpdate = false;
        S.root.layers = new KeloPictureRootLayers();
        chunkSeen.add(S.root);
        scene.add(S.root);
      }
      // After every real object (the shadows' group is put last after this, which is fine: it has no real objects)
      const kids = scene.children, at = kids.indexOf(S.root);
      if (at < 0) scene.add(S.root);
      else if (at < kids.length - 1 && !(at === kids.length - 2 && kids[at + 1] === shadowBatch.root)) { kids.splice(at, 1); kids.push(S.root); }
      const off = window.KELO_PICTURE_BATCH_OFF || window.KELO_CHUNKS_OFF;
      S.root.visible = !off;
      if (off) { S.job = null; chunkMap.forEach(pictureBatchDrop); return; }
      S.live.forEach(b => { if (!b.ready) b.ready = pictureBatchReady(b.mesh.material); });
      if (S.job) { pictureBatchWork(); return; }
      if (--S.wait > 0) return;
      let best = null;
      chunkMap.forEach(c => {
        if (c.pictureJoined && (c.box.isEmpty() || c.pictureJoined.every(b => b.stale * 2 > b.parts.length))) { pictureBatchDrop(c); c.pictureTriedAt = now; }
        if (!pictureBatchActive(c) || c.box.isEmpty() || (c.pictureTriedAt && now - c.pictureTriedAt < PICTURE_BATCH.LOOK_MS)) return;
        if (!best || c.dist < best.dist) best = c;
      });
      if (!best) { S.wait = 20; return; }
      S.wait = PICTURE_BATCH.EVERY_FRAMES;
      if (best.pictureJoined) {
        let out = 0, kept = 0, had = 0;
        best.pictureJoined.forEach(b => { had += b.parts.length; });
        chunkEachMesh(best, (o, shown) => { const r = o.layers.picturePart; if (r) kept++; if (!(r && (r.on || !shown)) && o.layers.pictureLone !== best.pictureBuiltAt && pictureBatchCan(o, best, now)) out++; });
        // (many at once, a floor he came onto, do not wait their turn; and what is gone for the most part is let go of)
        best.pictureTriedAt = now;
        const enough = out >= PICTURE_BATCH.MANY || (out >= PICTURE_BATCH.MIN_PARTS * 4 && now - best.pictureBuiltAt >= PICTURE_BATCH.REBUILD_MS);
        if (!enough && kept * 2 >= had) return;
      }
      S.job = pictureBatchSteps(best, now);
    }

if (typeof keloEveryFrame === 'function') keloEveryFrame(pictureBatchFrame);
