// Kelo-bot-1 — js/shadowbatch.js
// Loaded after chunks.js. Half the frame's draw calls draw the sun's shadows, one per object, though a shadow
// only needs an object's shape: its material does not matter. Here the still objects of a chunk are joined into
// one shape per chunk (positions only) that is drawn in the shadow pass alone and never seen.
// The shadow stays exactly the one the objects cast themselves: every time shadows are drawn, each joined object
// is compared with what was joined (its place, shape, material and whether it casts). One that moved, opened,
// changed or was hidden is taken out of the joined shape in that same pass, and casts its own shadow again if it
// is still there. So nothing has to be marked as static, and things added later join by themselves.
// The checks ride on the renderer's own walk: it asks layers.test() of every shown object, and the joined shapes
// are kept last in the scene, so by the time they are drawn every object has been looked at.
// window.KELO_SHADOW_BATCH_OFF = true turns it off (for comparisons).

const SHADOW_BATCH = {
  MIN_PARTS: 4,          // fewer than this isn't worth joining
  QUIET_MS: 2000,        // an object must have been unchanged this long to be joined
  REBUILD_MS: 12000,     // a chunk is joined again at most this often, when enough new parts wait
  LOOK_MS: 3000, MANY: 40, // looked at this often; this many waiting are joined at once
  SEND_MS: 1500,         // how long a new shape waits to be sent to the graphics card a few a frame
  RETURN_MS: 1000,       // a part back where it was (a door closed again) returns after this long
  MAX_VERTS: 400000,     // in one chunk's joined shape
  SLICE_MS: 2,           // work on joining per frame
  EVERY_FRAMES: 5        // one chunk is joined at most every so many frames
};
const shadowBatch = { root: null, pass: 0, wait: 0, job: null, live: new Set(), drops: 0, builds: 0, buildMs: 0, worstBuildMs: 0 };

// The joined shapes' group: reached last on the walk, it settles who was not seen
class KeloShadowRootLayers extends THREE.Layers {
  test() {
    if (!chunkShadowPhase) return false;
    shadowBatch.live.forEach(b => { if (b.chunk.shadow) shadowBatchSettle(b); });
    shadowBatch.pass++;
    return false;
  }
}
// A joined shape: only in the shadow pass, only when its chunk is in the shadow box
class KeloShadowBatchLayers extends THREE.Layers {
  constructor(b) { super(); this.batch = b; }
  test() { return chunkShadowPhase && this.batch.chunk.shadow && this.batch.chunk.shadowJoined === this.batch.set && this.batch.shown > 0; }
}
// A chunk's merged picture meshes (js/chunks.js) leave the shadow to the joined shape when there is one
class KeloProxyLayers extends THREE.Layers {
  constructor(c) { super(); this.chunk = c; }
  test(layers) { return (this.mask & layers.mask) !== 0 && !(chunkShadowPhase && this.chunk.shadowJoined); }
}

// Which faces three.js draws into the shadow map for a material, or -1 if its shadow needs more than the shape
function shadowBatchSide(m) {
      if (!m || Array.isArray(m) || !m.visible || m.wireframe || m.alphaTest || m.alphaMap || m.alphaToCoverage || m.displacementMap || (m.clippingPlanes && m.clippingPlanes.length)) return -1;
      if (m.shadowSide !== null && m.shadowSide !== undefined) return m.shadowSide;
      return m.side === THREE.FrontSide ? THREE.BackSide : m.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide;
    }

const shadowBatchNoHook = THREE.Object3D.prototype.onBeforeShadow;
// It casts, or it does when the lens is nearer (js/realism.js switches the small things' shadows)
function shadowBatchCasts(o) { return o.castShadow || (typeof smallCasters !== 'undefined' && smallCasters.has(o)); }
function shadowBatchCan(o, c, now) {
      if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || o.isSkinnedMesh || o.morphTargetInfluences || !shadowBatchCasts(o) || !o.frustumCulled) return false;
      const L = o.layers;
      if (!(L instanceof KeloChunkLayers) || L.chunk !== c || (L.mask !== 1 && L.mask !== 2) || now - L.changedAt < CHUNK_BUSY_MS || (L.shadowLeftAt && now - L.shadowLeftAt < CHUNK_BUSY_MS)) return false;
      if (o.customDepthMaterial || o.onBeforeShadow !== shadowBatchNoHook || shadowBatchSide(o.material) < 0) return false;
      const g = o.geometry, p = g && g.isBufferGeometry && g.attributes.position;
      if (!p || !p.isBufferAttribute || p.itemSize !== 3 || p.normalized || !(p.array instanceof Float32Array) || Object.keys(g.morphAttributes).length) return false;
      return g.drawRange.start === 0 && g.drawRange.count === Infinity;
    }

// Is this part exactly as it was joined?
// (a material is asked once in a shadow pass for all the parts that wear it: a dozen questions for each part were a third of this)
const shadowBatchLooks = new WeakMap();
function shadowBatchLook(m) {
      if (!m || typeof m !== 'object') return { m, pass: -1, side: -1 };
      let M = shadowBatchLooks.get(m);
      if (!M) shadowBatchLooks.set(m, M = { m, pass: -1, side: -1 });
      return M;
    }
function shadowBatchSame(r) {
      const o = r.mesh;
      if (o.geometry !== r.geo || r.geo.attributes.position !== r.pos || r.pos.version !== r.posVersion || r.geo.index !== r.index || (r.index && r.index.version !== r.indexVersion)) return false;
      if (o.customDepthMaterial) return false;
      let M = r.look;
      if (M === undefined || M.m !== o.material) M = r.look = shadowBatchLook(o.material);
      if (M.pass !== shadowBatch.pass) { M.pass = shadowBatch.pass; M.side = shadowBatchSide(M.m); }
      if (M.side !== r.batch.side) return false;
      const a = o.matrixWorld.elements, b = r.m;
      return a[12] === b[12] && a[13] === b[13] && a[14] === b[14] && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] &&
        a[4] === b[4] && a[5] === b[5] && a[6] === b[6] && a[8] === b[8] && a[9] === b[9] && a[10] === b[10];
    }

// The shape of a part as it was counted for a joined shape, and: is it that one still, when it is its turn? (Frames go by between
// the two while models arrive, BUG-262)
function batchCounted(o) { const g = o.geometry; return { g, corners: g.attributes.position.count, index: g.index, n: g.index ? g.index.count : 0 }; }
function batchStill(o, w) { const g = o.geometry; return g === w.g && g.attributes.position.count === w.corners && g.index === w.index && (!g.index || g.index.count === w.n); }
// Only from the first part that is on to the last one is drawn: what is left out for now stands at the end of the shape (a
// floor he is not on, small things too far off), and its empty triangles went to the graphics card in every picture
// (js/picturebatch.js does the same)
function batchRange(b) {
      const L = b.parts;
      let i = 0, j = L.length - 1;
      while (i <= j && !L[i].on) i++;
      while (j > i && !L[j].on) j--;
      b.first = i; b.last = j;
      if (i <= j) b.mesh.geometry.setDrawRange(L[i].start, L[j].start + L[j].count - L[i].start);
    }
// (r has just been switched: looked at again only when that moves an end)
function batchRangeAfter(r) {
      const b = r.batch;
      if (r.on ? (r.at < b.first || r.at > b.last || b.first > b.last) : (r.at === b.first || r.at === b.last)) batchRange(b);
    }
// Take a part out of the joined shape (its triangles become empty), or put it back
function shadowBatchShow(r, on) {
      if (r.on === on) return;
      r.on = on;
      const b = r.batch, ix = b.mesh.geometry.index;
      if (on) ix.array.set(b.indices.subarray(r.start, r.start + r.count), r.start);
      else ix.array.fill(0, r.start, r.start + r.count);
      ix.addUpdateRange(r.start, r.count);
      ix.needsUpdate = true;
      b.shown += on ? 1 : -1;
      batchRangeAfter(r);
      if (!on) { r.leftAt = performance.now(); if (r.stale) r.mesh.layers.shadowLeftAt = r.leftAt; shadowBatch.drops++; }   // (only hidden: still as it was joined)
    }

// Asked for a joined object during the shadow pass's walk: true = the joined shape draws its shadow
function shadowBatchHolds(r) {
      if (window.KELO_SHADOW_BATCH_OFF || r.batch.chunk.shadowJoined !== r.batch.set) return false;
      if (!r.mesh.castShadow) { if (r.on) shadowBatchShow(r, false); return false; }
      if (!shadowBatchSame(r)) { if (!r.stale) { r.stale = true; r.batch.stale++; } if (r.on) shadowBatchShow(r, false); return false; }
      if (r.stale) { r.stale = false; r.batch.stale--; }
      if (!r.on) {
        if (performance.now() - r.leftAt < SHADOW_BATCH.RETURN_MS) return false;
        shadowBatchShow(r, true);
      }
      r.seen = shadowBatch.pass;
      return true;
    }

// After the walk: a part nobody walked past is hidden, gone or in another chunk now
function shadowBatchSettle(b) {
      const pass = shadowBatch.pass, parts = b.parts;
      for (let i = 0; i < parts.length; i++) if (parts[i].on && parts[i].seen !== pass) shadowBatchShow(parts[i], false);
    }

function shadowBatchDrop(c) {
      if (!c.shadowJoined) return;
      c.shadowJoined.forEach(b => {
        shadowBatch.live.delete(b);
        shadowBatch.root.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.parts.forEach(r => { if (r.mesh.layers.shadowPart === r) r.mesh.layers.shadowPart = null; });
        b.parts = [];   // (whoever still knows the joined shape does not keep what it was made of)
      });
      c.shadowJoined = null;
    }

const shadowBatchMaterials = {};
// Joining a full chunk takes several milliseconds, so it is spread over frames (SHADOW_BATCH.SLICE_MS each). The objects
// draw as before (or in the chunk's older joined shape) until the new one is complete; whatever changed meanwhile is
// caught by the check on its first draw.
function shadowBatchBuild(c, now) { for (const step of shadowBatchSteps(c, now)) if (step === true) break; }   // (all at once)
function shadowBatchWork() {
      if (typeof frameJoinWaits === 'function' && frameJoinWaits('shadows')) return;   // (joining can wait for a frame with room, js/scene.js: with the others in the first seconds it made 30 to 45 ms)
      const S = shadowBatch, until = performance.now() + SHADOW_BATCH.SLICE_MS, t0 = performance.now();
      while (S.job) {
        const step = S.job.next();
        if (step.done) { S.job = null; S.builds++; }
        if (step.value === 'wait') break;
        if (performance.now() >= until) break;
      }
      S.buildMs += performance.now() - t0; S.worstBuildMs = Math.max(S.worstBuildMs, performance.now() - t0);
    }
function* shadowBatchSteps(c, now) {
      const sides = new Map(), hidden = [], away = new Set();
      let verts = 0;
      const take = o => {
        o.layers.shadowLone = now;   // (until it is joined below: it had its chance, and is no reason to join again)
        const n = o.geometry.attributes.position.count;
        if (verts + n > SHADOW_BATCH.MAX_VERTS) return;
        verts += n;
        const s = shadowBatchSide(o.material);
        if (!sides.has(s)) sides.set(s, []);
        sides.get(s).push(o);
      };
      // (what casts nothing now, a floor he is not on or a small thing too far off, is joined too and left out until it does)
      chunkEachMesh(c, (o, shown) => { if (shadowBatchCan(o, c, now)) { if (shown && o.castShadow) take(o); else hidden.push(o); } });
      yield false;
      hidden.forEach(o => { away.add(o); take(o); });
      c.shadowTriedAt = c.shadowBuiltAt = now;
      yield false;
      // Positions are kept relative to the chunk's middle: far from the world's origin (Los Angeles) a float32 is coarse
      const mid = c.box.getCenter(new THREE.Vector3()), set = [];
      for (const [side, all] of sides) {
        const list = all.filter(o => (shadowBatchCan(o, c, now) && shadowBatchSide(o.material) === side) || (o.layers.shadowLone = 0)), counted = list.map(batchCounted);   // (as they are now)
        if (list.length < SHADOW_BATCH.MIN_PARTS) continue;
        let vn = 0, inn = 0;
        list.forEach(o => { const g = o.geometry; vn += g.attributes.position.count; inn += g.index ? g.index.count : g.attributes.position.count; });
        const pos = new Float32Array(vn * 3), indices = new Uint32Array(inn);
        const b = { chunk: c, set, side, parts: [], shown: 0, stale: 0, indices, mesh: null };
        let vo = 0, io = 0;
        for (const [i, o] of list.entries()) {
          if (!batchStill(o, counted[i]) || shadowBatchSide(o.material) !== side) { o.layers.shadowLone = 0; continue; }   // (it casts by itself, and waits to be joined with the next)
          const g = o.geometry, p = g.attributes.position, src = p.array, cnt = p.count, e = o.matrixWorld.elements, start = io;
          const tx = e[12] - mid.x, ty = e[13] - mid.y, tz = e[14] - mid.z;
          for (let i = 0; i < cnt; i++) {
            const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2], k = (vo + i) * 3;
            pos[k] = e[0] * x + e[4] * y + e[8] * z + tx; pos[k + 1] = e[1] * x + e[5] * y + e[9] * z + ty; pos[k + 2] = e[2] * x + e[6] * y + e[10] * z + tz;
          }
          const ia = g.index ? g.index.array : null, n = ia ? g.index.count : cnt, flip = o.matrixWorld.determinant() < 0; // mirrored: turn its faces back
          for (let i = 0; i + 2 < n; i += 3) {
            const a = ia ? ia[i] : i, q = ia ? ia[i + 1] : i + 1, w = ia ? ia[i + 2] : i + 2;
            indices[io++] = vo + a; indices[io++] = vo + (flip ? w : q); indices[io++] = vo + (flip ? q : w);
          }
          const r = { mesh: o, batch: b, at: b.parts.length, start, count: io - start, m: Array.from(e), geo: g, pos: p, posVersion: p.version, index: g.index, indexVersion: g.index ? g.index.version : 0, on: !away.has(o), stale: false, seen: -1, leftAt: 0, look: shadowBatchLook(o.material) };
          b.parts.push(r);
          vo += cnt;
          yield false;
        }
        if (!b.parts.length) continue;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        const drawn = indices.slice();
        b.parts.forEach(r => { if (r.on) b.shown++; else drawn.fill(0, r.start, r.start + r.count); });
        geo.setIndex(new THREE.BufferAttribute(drawn, 1));
        geo.computeBoundingSphere();
        const mat = shadowBatchMaterials[side] || (shadowBatchMaterials[side] = new THREE.MeshBasicMaterial({ side, shadowSide: side }));
        if (typeof shaderWarm !== 'undefined') shaderWarm.failed.add(mat); // never drawn as a picture: no shader to prepare
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(mid);
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        mesh.castShadow = true;
        mesh.userData.castLocked = mesh.userData.still = true;
        mesh.raycast = () => {};
        mesh.layers = new KeloShadowBatchLayers(b);
        b.mesh = mesh;
        batchRange(b);
        set.push(b);
        yield false;
      }
      if (typeof shaderWarmShapeOf === 'function' && !window.KELO_SHADER_WARM_OFF) {   // (as the joined pictures' are)
        const until = performance.now() + SHADOW_BATCH.SEND_MS;
        set.forEach(b => shaderWarmShapeOf(b.mesh, true));
        while (performance.now() < until && !set.every(b => shaderWarmShapeSent(b.mesh.geometry))) yield 'wait';
      }
      // Complete: it takes over from the older one in one go
      shadowBatchDrop(c);
      set.forEach(b => {
        shadowBatch.root.add(b.mesh);
        b.mesh.updateMatrixWorld(true);
        shadowBatch.live.add(b);
        b.parts.forEach(r => { r.mesh.layers.shadowPart = r; r.mesh.layers.shadowLone = 0; });
      });
      if (set.length) c.shadowJoined = set;
    }

// Each frame: keep the joined shapes last in the scene, and join one waiting chunk now and then
function shadowBatchFrame(now) {
      if (!chunkReady || !scene) return;
      const S = shadowBatch;
      if (!S.root) {
        S.root = new THREE.Group();
        S.root.name = 'shadowBatches';
        S.root.matrixAutoUpdate = false;
        S.root.layers = new KeloShadowRootLayers();
        chunkSeen.add(S.root);
        scene.add(S.root);
      }
      const kids = scene.children;
      if (kids[kids.length - 1] !== S.root) { const i = kids.indexOf(S.root); if (i >= 0) { kids.splice(i, 1); kids.push(S.root); } else scene.add(S.root); }
      const off = window.KELO_SHADOW_BATCH_OFF || window.KELO_CHUNKS_OFF;
      S.root.visible = !off;
      if (off) { S.job = null; chunkMap.forEach(shadowBatchDrop); return; }
      if (S.job) { shadowBatchWork(); return; }
      if (--S.wait > 0) return;
      let best = null;
      chunkMap.forEach(c => {
        // Its parts are gone (Los Angeles left, a building replaced): free it, and join what is there now
        if (c.shadowJoined && (c.box.isEmpty() || c.shadowJoined.every(b => b.stale * 2 > b.parts.length))) { shadowBatchDrop(c); c.shadowTriedAt = now; }
        if (!c.shadow || c.box.isEmpty() || now - c.changedAt < SHADOW_BATCH.QUIET_MS && !c.shadowTriedAt) return;
        if (c.shadowTriedAt && now - c.shadowTriedAt < SHADOW_BATCH.LOOK_MS) return;
        if (!best || c.dist < best.dist) best = c;
      });
      if (!best) { S.wait = 20; return; }
      S.wait = SHADOW_BATCH.EVERY_FRAMES;
      if (best.shadowJoined) {
        // Join again only if enough parts wait outside it (many at once, a floor he came onto, do not wait their turn), or most of it is gone
        let out = 0, kept = 0, had = 0;
        best.shadowJoined.forEach(b => { had += b.parts.length; });
        chunkEachMesh(best, (o, shown) => { const r = o.layers.shadowPart; if (r) kept++; if (!(r && (r.on || !shown || !o.castShadow)) && o.layers.shadowLone !== best.shadowBuiltAt && shadowBatchCan(o, best, now)) out++; });
        best.shadowTriedAt = now;
        const enough = out >= SHADOW_BATCH.MANY || (out >= SHADOW_BATCH.MIN_PARTS * 2 && now - best.shadowBuiltAt >= SHADOW_BATCH.REBUILD_MS);
        if (!enough && kept * 2 >= had) return;
      }
      S.job = shadowBatchSteps(best, now);
    }

if (typeof keloEveryFrame === 'function') keloEveryFrame(shadowBatchFrame);
