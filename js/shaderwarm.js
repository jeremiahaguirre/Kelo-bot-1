// Kelo-bot-1 — js/shaderwarm.js
// Loaded after chunks.js. No stutter the first time something comes into view (AAA criterion 1).
// A material's shader is built the first time the renderer draws it, and on that frame the game waits
// for the graphics driver to compile and link it: the first look at the quarry or the lake used to
// stall for half a second to two seconds (8 to 15 new shaders in one frame, measured with
// scripts/perf-paths.mjs). Here the scene is walked a slice at a time, every frame, and a material
// that has never been built is built a few at a time ahead of being seen, with the same lights, fog,
// shadows and render target the real frame uses, so its first draw finds it ready. New things (a
// model that loads in, a build stage, Los Angeles) are found on the next walk. Nothing is drawn and
// nothing in the scene is moved: three.js is only asked to prepare the program.
//
// Steady light count: three.js writes the number of point and spot lights into every lit shader, so
// a light switched on, off, added or removed (a lamp at dusk, a campfire, a model with lamps) made
// every lit material on screen rebuild at once: about 400 materials and 5-6 s of stall on the way back
// to the lake (measured). Here the count the renderer sees is held steady: switched-off stand-in lights
// at zero strength fill the gap left by real lights that are off, so the count only changes when more
// real lights are on than ever before (then it grows once, with room to spare). This does not change
// how any lamp is switched; the stand-ins give no light at all. While playing it grows over frames: every shader is
// prepared for the larger count first, and the lamps that are one too many come on when they are all there (in one
// frame that was 1.3 s, his first print). A lamp switched to zero takes no place.
// window.KELO_SHADER_WARM_OFF = true turns both off (for comparisons).

const SHADER_WARM = {
  NODES_PER_FRAME: 4000,   // scene nodes looked at per frame (the walk restarts when it is done), fewer when the last walk found nothing
  NODES_CALM: 1200,
  PER_FRAME: 3,            // materials prepared per frame, more (up to PER_FRAME_MAX) while that stays quick
  PER_FRAME_MAX: 48,
  MODEL_MS: 6,             // spent a frame on asking for the shaders of something that is about to be shown
  LAMPS_MOST_MS: 12000,    // a slow machine: the lamps come on after this, prepared or not
  LAMPS_MS: 6,             // spent a frame on every shader anew, for more lamps
  LINK_MS: 4,              // spent a frame on finishing prepared shaders before they are drawn
  ONE_MS: 4,               // after this much of one of these in a frame the others wait for the next
  TEXTURE_MS: 3,           // spent a frame on sending pictures to the graphics card before they are drawn (at least one)
  START_MS: 40,            // the same before the first picture, in slices so the page stays alive (12 left it waiting: the queue was done 2 s before)
  MODELS_MS: 3500,         // the first picture waits this long at most, from when the world stands, for the models on their way
  LIMIT_MS: 6000,          // the first picture is let go after this, but
  LAST_MS: 10000,          // while the driver is still at the shaders it needs, only after this
  SETTLE_MS: 1000,
  VIEW: { NEAR: 16, WIDER: 1.3 },   // what the first picture needs: near him, and in view of a lens this much wider than his
  HIDDEN_MS: 250,          // between two frames of the hidden world
  LENS: { STEP_MS: 50, STEPS: 200, STILL: 40, MS: 150 },   // (still for 2 s of its own time: it waits 1.4 s before it lets itself out; 0.15 s of work at most)
  KEEP_MS: 60000,          // a new shader is kept at least this long
  REWALK_MS: 500           // a finished walk starts again after this long
};
const shaderWarm = { building: false, stack: [], queue: [], queued: new WeakSet(), failed: new WeakSet(), walkDoneAt: -1e9, built: 0, walks: 0, started: false, perFrame: 3, found: 1, calm: false,
  away: 0, asking: false };   // (the trip prepares everything itself behind the black, js/latrip.js laPrepareInFrames);
const shaderWarmMany = new WeakSet();   // instanced shapes whose own kind of shader has been asked for
const shaderWarmLinked = new WeakSet();   // programs whose link has been waited for

// A stand-in for an object: all it has (geometry, instancing, skinning, shadows) but its children, so preparing it touches only
// its own materials. A copy, never Object.create(obj): the browser gives whatever something else is made from a kind of its own
// for good, and hundreds of kinds among the things in the scene made every walk through it slower (BUG-428)
function shaderWarmProxy(obj) {
      const p = Object.assign(Object.create(Object.getPrototypeOf(obj)), obj);
      for (const k of ['id', 'modelViewMatrix', 'normalMatrix']) if (!(k in p)) p[k] = obj[k];
      p.children = [];
      return p;
    }

function shaderWarmNeedsBuild(material) {
      if (!material || material.isNodeMaterial || shaderWarm.failed.has(material)) return false;
      const props = renderer.properties.get(material);
      return props.currentProgram === undefined;
    }

// Look at the next slice of the scene; queue objects whose materials were never built
function shaderWarmWalk(now) {
      const S = shaderWarm;
      if (!S.stack.length) {
        if (now - S.walkDoneAt < SHADER_WARM.REWALK_MS) return;
        steadyLightsForget();
        S.stack.push(scene);
        S.walks++;
        S.calm = !S.found; S.found = 0;
      }
      let n = S.calm ? SHADER_WARM.NODES_CALM : SHADER_WARM.NODES_PER_FRAME;
      while (n-- > 0 && S.stack.length) {
        const o = S.stack.pop();
        const kids = o.children;
        for (let i = 0; i < kids.length; i++) S.stack.push(kids[i]);
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite)) continue;
        if (o.isMesh && o.geometry && !o.layers.chunk) shaderWarmShapeNear(o);
        const m = o.material;
        // (one shape many times over has a shader of its own though its material was built for a single thing: the meadow's rocks, first drawn in the house's mirror. Asked for once)
        if (o.isInstancedMesh && m && !Array.isArray(m) && !shaderWarmMany.has(o) && !shaderWarmFirst.hold && !shaderWarmNeedsBuild(m)) { shaderWarmMany.add(o); if (!S.queued.has(o)) { S.queued.add(o); S.queue.push(o); S.found++; S.calm = false; } continue; }
        // (nothing to do for nearly all of them: a material is noted here only once its shader is made and its pictures are sent, and
        // for that version of it; three looks into tables for every thing in the world were most of this walk)
        if (m && shaderWarmPictures.seen.get(m) === m.version) continue;
        if (S.queued.has(o)) continue;
        if (shaderWarmFirst.hold && !shaderWarmInFirst(o)) continue;
        const need = Array.isArray(m) ? m.some(shaderWarmNeedsBuild) : shaderWarmNeedsBuild(m);
        if (need) { S.queued.add(o); S.queue.push(o); S.found++; S.calm = false; }
        if (Array.isArray(m)) m.forEach(shaderWarmTexturesOf); else shaderWarmTexturesOf(m);
      }
      if (!S.stack.length) S.walkDoneAt = now;
    }

// The pictures on the materials too: one is sent to the graphics card when it is first drawn, and all of a room's in one
// frame when it opens (the Workshop: 32 of them, 49 ms). They are sent ahead, a few ms a frame. A material is looked at once,
// and again when it changed or a picture was still loading.
const shaderWarmPictures = { seen: new WeakMap(), queued: new WeakSet(), queue: [], sent: 0 };
const SHADER_WARM_MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'aoMap', 'emissiveMap', 'alphaMap', 'lightMap', 'displacementMap'];
// (thrown away, its shader is gone with it: should it be used again, it is prepared again)
function shaderWarmUnseen(e) { shaderWarmPictures.seen.delete(e.target); }
function shaderWarmTexturesOf(m, early) {
      const P = shaderWarmPictures;
      if (!m || m.isNodeMaterial || P.seen.get(m) === m.version) return;
      const props = renderer.properties.get(m);
      if (!props.uniforms && early !== true) return;   // (its shader first: the pictures a dressed material adds are only known then)
      let all = true;
      const look = t => {
        if (!t || !t.isTexture || t.isRenderTargetTexture || t.isVideoTexture || P.queued.has(t)) return;
        if (!t.version || !t.image || t.image.complete === false || pictureStandIns.has(t)) { all = false; return; }
        if (early === true && typeof t.image.getContext === 'function') { all = false; return; }   // (a drawn sheet may still get more on it: the signs' were sent five times)
        if (renderer.properties.get(t).__version === t.version) return;
        P.queued.add(t);
        P.queue.push(t);
      };
      for (let i = 0; i < SHADER_WARM_MAPS.length; i++) look(m[SHADER_WARM_MAPS[i]]);
      for (const k in props.uniforms) { const u = props.uniforms[k]; if (u && u.value) look(u.value); }
      if (all && props.uniforms) { P.seen.set(m, m.version); if (m.addEventListener) m.addEventListener('dispose', shaderWarmUnseen); }   // (one and the same function: listed once)
    }
// Picture files that arrive while he plays, for things in plain sight already (the rail bridge's concrete, a floor's photo):
// the next frame sent them all at once (the bridge: 8 in one, 147 ms). Each is sent on its own first, a few ms a frame, and
// only then handed to whoever asked for it. Before the first picture and in the tunnel's dark they are handed over at once.
const shaderWarmArrived = [];
function shaderWarmHandOver({ texture, image, then, copy }, send) {
      pictureArrived(texture);
      const made = copy && copy.flipY === texture.flipY && !texture.premultiplyAlpha;
      texture.image = made && send ? copy.bitmap : image;
      texture.needsUpdate = true;
      if (send) try { renderer.initTexture(texture); shaderWarmPictures.sent++; } catch (e) { /* sent when it is first drawn, as before */ } finally { if (made) texture.image = image; }
      if (copy) copy.bitmap.close();
      if (then) then(texture);
    }
// Before the first picture a file is also unpacked beside the game: sending it as it is unpacks it on the game's own thread, 20 to 40 ms
// each, about half a second of every start. Only what goes to the graphics card is that copy (the same dots, turned over as
// three.js asks for it); the picture itself stays the file, for whoever draws from it. Where it cannot be read again: as before.
// While he plays too (a file that comes then was unpacked in the frame that sent it, up to 55 ms, 2026-12-30): it is handed over once its copy is made,
// and the copy is gone as soon as it is sent.
const shaderWarmDecoded = new WeakMap(), shaderWarmCopies = [];
// (read once: the file's picture and its unpacked copy are both made from it)
function shaderWarmUnpack(url, onImage, otherwise) {
      if (typeof createImageBitmap !== 'function' || typeof URL.createObjectURL !== 'function' || /^data:/.test(url)) return otherwise();   // (a picture kept in his save: the page's rules let nothing fetch those)
      fetch(url).then(r => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then(blob => {
        const image = document.createElement('img'), at = URL.createObjectURL(blob), early = shaderWarmMayUnpack(); let late = null;
        if (early) shaderWarmDecoded.set(image, 'soon');
        const copied = createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(() => null).then(bitmap => {
          shaderWarmDecoded.delete(image);
          if (!early) late = bitmap && { bitmap, flipY: true };
          else if (bitmap && !shaderWarmCopiesOver) { shaderWarmDecoded.set(image, { bitmap, flipY: true }); shaderWarmCopies.push([image, bitmap]); } else if (bitmap) bitmap.close();
        });
        return new Promise((done, failed) => { image.onload = () => done(image); image.onerror = failed; image.src = at; }).finally(() => { image.onload = image.onerror = null; URL.revokeObjectURL(at); })
          .then(() => (early ? [image] : copied.then(() => [image, late])), e => { if (!early) copied.then(() => late && late.bitmap.close()); throw e; });
      }).then(([image, copy]) => onImage(image, copy), otherwise);
    }
const shaderWarmMayUnpack = () => !(typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame !== null);
// (kept a while after the first picture: a good part of the files is only sent then, and was unpacked again, 20 to 38 ms each)
const SHADER_WARM_COPIES_MS = 10000; let shaderWarmCopiesOver = false;
function shaderWarmCopiesGone() { shaderWarmCopiesOver = true; shaderWarmCopies.splice(0).forEach(([image, bitmap]) => { shaderWarmDecoded.delete(image); bitmap.close(); }); }
function shaderWarmArrive(ms) {
      const t0 = performance.now();
      while (shaderWarmArrived.length && performance.now() - t0 < ms) shaderWarmHandOver(shaderWarmArrived.shift(), true);
      return performance.now() - t0;
    }
if (typeof THREE !== 'undefined' && THREE.TextureLoader && THREE.ImageLoader) {
  // (three.js r187 TextureLoader.load, with the wait between the file and the texture)
  THREE.TextureLoader.prototype.load = function (url, onLoad, onProgress, onError) {
    const texture = new THREE.Texture(), files = new THREE.ImageLoader(this.manager);
    if (files.setPriority) files.setPriority(this.priority);
    if (files.setCache) files.setCache(this.cache);
    files.setCrossOrigin(this.crossOrigin);
    files.setPath(this.path);
    pictureStandIn(texture, (this.path || '') + url);
    const came = (image, copy) => {
      const it = { texture, image, then: onLoad, copy };
      if (shaderWarmPlaying() && !steadyLightsInTheDark()) shaderWarmArrived.push(it); else shaderWarmHandOver(it, false);
    };
    shaderWarmUnpack((this.path || '') + url, came, () => pictureAsk(texture, again => files.load(url, came, onProgress, again), onError));
    return texture;
  };
}
function shaderWarmSend(ms, last = false) {
      const P = shaderWarmPictures, t0 = performance.now();
      if (shaderWarmArrive(ms) >= ms) return;
      let later = 0;
      while (P.queue.length > later) {
        const t = P.queue.shift(), made = shaderWarmDecoded.get(t.image);
        if (made === 'soon' && !last) {   // (its copy is still being made: the others first; at the very end nobody waits for it)
          P.queue.push(t); later++; continue; }
        P.queued.delete(t);
        if (renderer.properties.get(t).__version === t.version) continue;
        const file = t.image;
        try { if (made && made.flipY === t.flipY && !t.premultiplyAlpha) t.image = made.bitmap; renderer.initTexture(t); P.sent++; } catch (e) { /* sent when it is first drawn, as before */ } finally { if (t.image !== file) t.image = file; }
        if (performance.now() - t0 >= ms) return;
      }
    }

// The shapes too: one goes to the graphics card when it is first drawn, and all of a place's in one frame when he comes to it
// (the home station: 100 to 249 of them, up to 167 ms). They are sent ahead, a few a frame: drawn with none of their
// triangles, into a picture of one point nobody sees. What a joined shape stands in for (js/picturebatch.js, js/twins.js) is
// not sent, and nothing far away: only what is near the lens, or was asked for (the station he is walking to).
const SHADER_WARM_SHAPES = { MS: 2, MOST: 16, BYTES: 1 << 20, NEAR: 64, BIG_NEAR: 90 };
const shaderWarmShapes = { queue: [], queued: new WeakSet(), sent: 0, at: 0, scene: null, camera: null, target: null, material: null, ball: null };
// (three.js listens for the end of every shape it has sent)
const shaderWarmShapeSent = g => Boolean(g._listeners && g._listeners.dispose && g._listeners.dispose.length);
const shaderWarmShapeBytes = g => { let n = g.index ? g.index.array.byteLength : 0; for (const k in g.attributes) { const a = g.attributes[k]; n += (a.array || (a.data && a.data.array) || { byteLength: 0 }).byteLength; } return n; };
function shaderWarmShapeOf(o, loose = false) {
      const S = shaderWarmShapes, g = o.geometry, L = o.layers;
      if (!g || !g.isBufferGeometry || S.queued.has(g) || !g.attributes.position || !(g.attributes.position.count > 0) || shaderWarmShapeSent(g) || g.morphAttributes.position) return false;
      if (L.twin || (L.picturePart && L.picturePart.on)) return false;
      S.queued.add(g);
      S.queue.push({ o, g, loose });
      return true;
    }
// Send for at most `ms`, at most `most` of them; true when none are left. (`loose`: not in the scene yet, the train before it comes)
function shaderWarmShapeSend(ms, most = SHADER_WARM_SHAPES.MOST, bytes = SHADER_WARM_SHAPES.BYTES) {
      const S = shaderWarmShapes, t0 = performance.now();
      if (!S.queue.length) return true;
      if (!S.scene) {
        S.scene = new THREE.Scene(); S.scene.matrixWorldAutoUpdate = false;
        S.camera = new THREE.Camera(); S.target = new THREE.WebGLRenderTarget(1, 1);
        S.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
      }
      const was = renderer.getRenderTarget(), info = renderer.info.autoReset;
      try {
        renderer.info.autoReset = false;   // (the counts of the real picture stay as they are)
        renderer.setRenderTarget(S.target);
        while (S.queue.length && most > 0 && bytes > 0 && performance.now() - t0 < ms) {
          const kids = S.scene.children, ranges = [];
          while (S.queue.length && kids.length < 8 && most > 0 && bytes > 0) {
            const { o, g, loose } = S.queue.shift();
            S.queued.delete(g);
            if (o.geometry !== g || shaderWarmShapeSent(g) || !(loose || shaderWarmInScene(o))) continue;
            const m = new THREE.Mesh(g, S.material), r = g.drawRange;
            m.frustumCulled = false; m.matrixAutoUpdate = false;
            ranges.push([r, r.count]); r.count = 0;
            kids.push(m); most--; bytes -= shaderWarmShapeBytes(g);
          }
          try { if (kids.length) renderer.render(S.scene, S.camera); S.sent += kids.length; } finally { ranges.forEach(([r, n]) => { r.count = n; }); kids.length = 0; }
        }
      } catch (e) { S.queue.length = 0; S.queued = new WeakSet(); /* sent when they are first drawn, as before */ } finally {
        renderer.info.autoReset = info;
        renderer.setRenderTarget(was);
      }
      return !S.queue.length;
    }
const shaderWarmShown = o => { for (; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
// (what belongs to no chunk: the long and the big things, and whatever moves)
function shaderWarmShapeNear(o) {
      const g = o.geometry;
      if (!g || shaderWarmShapeSent(g) || shaderWarmShapes.queued.has(g) || (o.layers.mask & camera.layers.mask) === 0 || !shaderWarmShown(o)) return;
      if (!g.boundingSphere) { if (!g.attributes.position) return; g.computeBoundingSphere(); }
      const ball = shaderWarmShapes.ball || (shaderWarmShapes.ball = new THREE.Sphere());
      ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
      if (ball.distanceToPoint(camera.position) < SHADER_WARM_SHAPES.BIG_NEAR) shaderWarmShapeOf(o);
    }
// Everything still that stands near a point (home's chunks, js/chunks.js)
function shaderWarmShapesAt(p, near) {
      if (typeof chunkMap === 'undefined') return;
      chunkMap.forEach(c => { if (!c.box.isEmpty() && c.box.distanceToPoint(p) < near) shaderWarmShapesOfChunk(c); });
    }
function shaderWarmShapesOfChunk(c) {
      c.shapesOf = c.gen;
      const walk = o => { if (!o.visible) return; if (o.isMesh && (o.layers.mask & camera.layers.mask)) shaderWarmShapeOf(o); o.children.forEach(walk); };
      c.entries.forEach(e => { if (shaderWarmShown(e.obj)) walk(e.obj); });
    }
// While he plays: one chunk he is coming near every tenth of a second, and a few shapes a frame
function shaderWarmShapesFrame(now) {
      const S = shaderWarmShapes;
      if (!shaderWarmPlaying() || steadyLightsInTheDark()) return;
      if (now - S.at > 100 && typeof chunkMap !== 'undefined') {
        S.at = now;
        let next = null;
        for (const c of chunkMap.values()) if (c.shapesOf !== c.gen && c.dist < SHADER_WARM_SHAPES.NEAR && c.entries.length && (!next || c.dist < next.dist)) next = c;
        if (next) shaderWarmShapesOfChunk(next);
      }
      // (a shape still to be fitted to its surface would be sent twice; and never in the frame a shader is being made in)
      if (S.queue.length && !shaderWarm.asking && !(typeof surfaceFitWaits === 'function' && surfaceFitWaits())) shaderWarmShapeSend(SHADER_WARM_SHAPES.MS);
    }

// The shadows' shaders: three.js draws shadows with materials of its own, one for each way a thing can cast one, and every
// lamp count needs them anew. Nobody made those ahead (2 to 4 in one frame). Here they are asked for with the rest.
const shaderWarmDepths = { materials: new Map(), made: new Set(), scene: null, of: null, target: null };
const SHADER_WARM_SHADOW_SIDE = { [THREE.FrontSide]: THREE.BackSide, [THREE.BackSide]: THREE.FrontSide, [THREE.DoubleSide]: THREE.DoubleSide };
function shaderWarmDepth(objects, cam) {
      const D = shaderWarmDepths, S = steadyLights, group = new THREE.Group(), used = [], keys = [];
      if (!renderer.shadowMap || !renderer.shadowMap.enabled) return;
      const lamps = cam.layers.mask + ':' + S.want.point + ',' + S.want.spot + ':';
      for (const o of objects) {
        if (!o.castShadow || !(o.isMesh || o.isLine || o.isPoints) || o.customDepthMaterial || !o.geometry) continue;
        for (const m of [].concat(o.material)) {
          if (!m || !m.visible) continue;
          const g = o.geometry, cut = m.alphaTest > 0 || m.alphaToCoverage === true, side = m.shadowSide !== null && m.shadowSide !== undefined ? m.shadowSide : SHADER_WARM_SHADOW_SIDE[m.side];
          const kind = [side, cut ? 1 : 0, m.map ? 1 + (m.map.channel || 0) : 0, m.alphaMap ? 1 + (m.alphaMap.channel || 0) : 0, m.displacementMap ? 1 : 0, o.isInstancedMesh ? (o.instanceColor ? 2 : 1) : o.isBatchedMesh ? (o._colorsTexture ? 4 : 3) : o.isSkinnedMesh ? 5 : 0, o.isPoints ? 1 : 0,
            g.attributes.normal ? 1 : 0, ...['position', 'normal', 'color'].map(k => (g.morphAttributes[k] ? g.morphAttributes[k].length : 0))].join();
          if (D.made.has(lamps + kind)) continue;
          D.made.add(lamps + kind); keys.push(lamps + kind);
          let d = D.materials.get(kind);
          if (!d) D.materials.set(kind, d = new THREE.MeshDepthMaterial());
          Object.assign(d, { side, map: m.map || null, alphaMap: m.alphaMap || null, alphaTest: m.alphaToCoverage === true ? 0.5 : m.alphaTest, displacementMap: m.displacementMap || null });
          used.push(d);
          const p = shaderWarmProxy(o);
          Object.defineProperty(p, 'material', { value: d, writable: true });
          group.children.push(p);
        }
      }
      if (!used.length) return;
      // (as the shadows are drawn: into a target, without fog or surroundings)
      const from = shaderWarmScene(), was = renderer.getRenderTarget();
      if (D.of !== from) { D.of = from; D.scene = Object.create(from); D.scene.fog = null; D.scene.environment = null; }
      if (!D.target) D.target = new THREE.WebGLRenderTarget(1, 1);
      try { renderer.setRenderTarget(D.target); renderer.compile(group, cam, D.scene); } catch (e) { keys.forEach(k => D.made.delete(k)); /* made on the first draw, as before */ }
      finally { renderer.setRenderTarget(was); used.forEach(d => { d.map = d.alphaMap = d.displacementMap = null; }); }
    }

// Things that are about to change so that they need another shader (a wall that turns see-through, ground that is cut open):
// it is made here ahead of the change, as `turn` will set the material, and `back` puts it as it was, so they look the same
// meanwhile. The material keeps the shader. Done when the driver has them all (or after about 40 frames).
const shaderWarmPause = () => new Promise(r => setTimeout(r, 16));
function shaderWarmPlaying() {
      return !(window.KELO_SHADER_WARM_OFF || typeof renderer === 'undefined' || !renderer || !renderer.info || !camera || shaderWarmFirst.hold || document.hidden
        || (typeof keloShaderWarmup !== 'undefined' && keloShaderWarmup.frame === null));   // (before the first picture everything is prepared at once)
    }
// (into the target the world is drawn into: a shader made for another one is of no use to the picture)
function shaderWarmCompile(objects) {
      const group = new THREE.Group(), was = renderer.getRenderTarget();
      const target = (typeof postComposer !== 'undefined' && postComposer) ? postComposer.readBuffer : null;
      objects.forEach(o => group.children.push(o));
      try {
        renderer.setRenderTarget(target);
        renderer.compile(group, camera, shaderWarmScene());
        shaderWarmDepth(objects, camera);
      } catch (e) { /* made on the first draw, as before */ } finally { renderer.setRenderTarget(was); }
    }
// One new shader at a time, the next when the driver has that one: a vehicle's ten asked for together were 120 ms in one go where the
// page waits for its shaders. atOnce: all in the first go (whoever has set something up round the call)
async function shaderWarmTurned(meshes, wants, turn, back, atOnce = false) {
      if (!shaderWarmPlaying()) return;
      const todo = meshes.filter(Boolean), had = new Set();
      while (todo.length) {
        const n = renderer.info.programs.length, t0 = performance.now();
        while (todo.length && (atOnce || (renderer.info.programs.length === n && performance.now() - t0 < SHADER_WARM.MODEL_MS))) {
          const o = todo.shift(), list = [...new Set([].concat(o.material))].filter(m => m && !had.has(m) && wants(m));
          if (!list.length) continue;
          list.forEach(m => { had.add(m); turn(m); m.needsUpdate = true; });
          try { shaderWarmCompile([shaderWarmProxy(o)]); } finally { list.forEach(m => { back(m); m.needsUpdate = true; }); }
        }
        for (let i = 0; i < 40 && !shaderWarmLink(SHADER_WARM.LINK_MS); i++) await shaderWarmPause();
        if (todo.length) { await shaderWarmPause(); if (!shaderWarmPlaying()) return; }
      }
    }
function shaderWarmSeeThrough(meshes) {
      return shaderWarmTurned(meshes, m => !m.transparent, m => { m.transparent = true; }, m => { m.transparent = false; });
    }

// Everything under `root` that has no shader yet, ready before it is shown: one new shader at a time, the next when the
// driver has that one, then the pictures. `dress(material, mesh)` gives the material it will really be drawn with (a loaded model's
// copies each get their own). The dressed ones come back: whoever keeps them keeps the shaders for every later copy.
async function shaderWarmModel(root, dress = null) {
      const kept = [];
      if (!root || !shaderWarmPlaying()) return kept;
      const todo = [], done = new Map();
      root.traverse(o => { if (o.isMesh && o.material) todo.push(o); });
      try {
        while (todo.length) {
          const n = renderer.info.programs.length, t0 = performance.now();
          // (each one asked for walks the whole scene for its lamps: as many as fit in the slice)
          while (todo.length && renderer.info.programs.length === n && performance.now() - t0 < SHADER_WARM.MODEL_MS) {
            const o = todo.pop(), p = shaderWarmProxy(o);
            if (dress) {
              const own = m => { if (!done.has(m)) { const d = dress(m, o); done.set(m, d); kept.push(d); } return done.get(m); };
              Object.defineProperty(p, 'material', { value: Array.isArray(o.material) ? o.material.map(own) : own(o.material), writable: true });
            }
            if ([].concat(p.material).some(shaderWarmNeedsBuild)) shaderWarmCompile([p]);
          }
          await shaderWarmPause();
          for (let i = 0; i < 40 && !shaderWarmLink(SHADER_WARM.LINK_MS); i++) await shaderWarmPause();
        }
        const mats = dress ? kept : [];
        for (let i = 0; i < 60; i++) {
          mats.forEach(shaderWarmTexturesOf);
          const linked = shaderWarmLink(SHADER_WARM.LINK_MS);
          if (linked && !shaderWarmPictures.queue.length) break;
          await shaderWarmPause();
        }
      } catch (e) { /* made on the first draw, as before */ }
      return kept;
    }

// Still in the scene? (what was thrown away while it waited its turn, a whole LA for one, js/lamap.js laWorldDispose,
// must not be prepared: its shaders would never be freed again, and the queue would keep it all in memory)
function shaderWarmInScene(o) {
      while (o.parent) o = o.parent;
      return o === scene;
    }
// Something big was thrown away (roots, already out of the scene): nothing of it waits here any longer
function shaderWarmForget(...roots) {
      const S = shaderWarm;
      if (typeof surfaceFitForget === 'function') surfaceFitForget(...roots);
      if (typeof fcamForget === 'function') fcamForget(...roots);
      if (typeof sightForget === 'function') sightForget(...roots);
      if (typeof exploreRoofForget === 'function') exploreRoofForget(...roots);
      // (its pictures too: sent after they were let go of, they would never be freed. What is still in the scene is found again)
      Object.assign(shaderWarmPictures, { queue: [], queued: new WeakSet(), seen: new WeakMap() });
      S.queue = S.queue.filter(o => { const keep = shaderWarmInScene(o); if (!keep) S.queued.delete(o); return keep; });
      S.stack.length = 0;
      shaderWarmShapes.queue = shaderWarmShapes.queue.filter(q => { const keep = !roots.some(r => { for (let o = q.o; o; o = o.parent) if (o === r) return true; return false; }); if (!keep) shaderWarmShapes.queued.delete(q.g); return keep; });
      // (nor is a lamp of it known any longer; other lamps out of the scene for now, a stowed machine's, stay known)
      roots.forEach(r => shaderWarmGone.add(r));
      steadyLightsForget();
      // (three.js keeps the lamps it last counted for each scene it was asked about, and with a lamp its whole city)
      for (const sc of [shaderWarmLamps.scene, shaderWarmDepths.scene]) if (sc && camera) try { renderer.compile(new THREE.Group(), camera, sc); } catch (e) { /* counted anew when next asked */ }
    }
// (a model or a person that came too late puts its lamp into the city after it was thrown away: looked for again at the start of
// every walk of the scene, for it kept the whole city in memory)
const shaderWarmGone = new WeakSet();
function steadyLightsForget() {
      const L = steadyLights, gone = l => { for (let o = l; o; o = o.parent) if (shaderWarmGone.has(o)) return true; return false; };
      for (const k of ['known', 'others']) if (L[k].some(gone)) L[k] = L[k].filter(l => { if (!gone(l)) return true; L.seen.delete(l); L.lit.delete(l); steadyLightsHold(l, false); return false; });
    }

// Prepare a few queued materials, the way the next real frame would draw them
function shaderWarmBuild() {
      const S = shaderWarm;
      if (!S.queue.length) return;
      const group = new THREE.Group();
      const mats = new Set(), seen = new Map();
      while (S.queue.length && mats.size < S.perFrame) {
        const o = S.queue.shift();
        S.queued.delete(o);
        if (!shaderWarmInScene(o)) continue;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        const todo = shaderWarmMany.has(o) ? list : list.filter(shaderWarmNeedsBuild);
        if (!todo.length) continue;
        todo.forEach(m => mats.add(m));
        if (todo.filter(m => shaderWarmOnce(seen, o, m)).length) group.children.push(shaderWarmProxy(o));
      }
      if (!group.children.length) return;
      // High graphics draws the world into the post chain's linear target; the screen path draws to null
      const was = renderer.getRenderTarget();
      const target = (typeof postComposer !== 'undefined' && postComposer) ? postComposer.readBuffer : null;
      const t0 = performance.now();
      try {
        if (target !== was) renderer.setRenderTarget(target);
        S.building = true;
        renderer.compile(group, camera, shaderWarmScene());
        shaderWarmDepth(group.children, camera);
        S.built += mats.size;
      } catch (e) {
        // A material that cannot be prepared here is simply built on its first draw, as before
        mats.forEach(m => shaderWarm.failed.add(m));
      } finally {
        S.building = false;
        if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was);
      }
      // (most materials share a shader that is already there and cost next to nothing; a new one takes milliseconds)
      const ms = performance.now() - t0;
      S.perFrame = ms > 4 ? SHADER_WARM.PER_FRAME : ms < 2 ? Math.min(SHADER_WARM.PER_FRAME_MAX, S.perFrame * 2) : S.perFrame;
    }

// Has the driver finished this shader? With KHR_parallel_shader_compile it says so itself. Without it three.js calls every
// shader ready at once, and taking one up then stood still for the whole compile (96 ms for a new pickup): there a fence is put
// behind the new shaders, and they are left alone until the driver has passed it.
const shaderWarmFences = { of: new WeakMap(), now: null };
function shaderWarmReady(p) {
      if (!p.isReady()) return false;
      const F = shaderWarmFences, gl = typeof renderer.getContext === 'function' ? renderer.getContext() : null;
      if (!gl || !gl.fenceSync || (renderer.extensions && renderer.extensions.has('KHR_parallel_shader_compile'))) return true;
      let f = F.of.get(p);
      if (!f) {
        if (!F.now) { F.now = { sync: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), done: false }; gl.flush(); }   // (one for all that are new in this look)
        F.of.set(p, F.now);
        return false;
      }
      if (!f.done && f.sync && gl.getSyncParameter(f.sync, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(f.sync); f.done = true; }
      return f.done || !f.sync;
    }

// A new shader is not thrown away for a while, though what it was made for may be (a batch of pictures made again): the
// driver first finishes everything it still has to do for all the new ones, 0.7 to 5.7 s in one frame (measured, software
// drawing) after a lamp count grew. One nobody else wants when its time is up stays, for the next thing that needs it.
// Kept from the moment it is made, not only once it is finished: at the start his drawn body goes the moment his skin's file is there, its
// three shaders were still being made, and the driver stood still for 4 s with all the others waiting behind them.
const shaderWarmKept = [], shaderWarmHeld = new WeakSet();
function shaderWarmKeep(p, now) {
      if (shaderWarmHeld.has(p)) return;
      shaderWarmHeld.add(p);
      if (typeof p.usedTimes === 'number') { p.usedTimes++; shaderWarmKept.push([p, now + SHADER_WARM.KEEP_MS]); }
    }
function shaderWarmKeepNew() { const now = performance.now(); renderer.info.programs.forEach(p => shaderWarmKeep(p, now)); }
function shaderWarmLetGo(now) {
      while (shaderWarmKept.length && shaderWarmKept[0][1] <= now) { const p = shaderWarmKept.shift()[0]; if (p.usedTimes > 1) p.usedTimes--; }
    }

// A prepared shader is only waited for when it is first used, and that wait lands in the frame that first draws it.
// Here the ones the driver has finished are taken up ahead of that, for at most `ms`; true when none are left.
function shaderWarmLink(ms) {
      const t0 = performance.now(), L = renderer.info.programs;
      let left = false;
      shaderWarmFences.now = null;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        if (shaderWarmLinked.has(p)) continue;
        shaderWarmKeep(p, t0);
        if (!shaderWarmReady(p) || performance.now() - t0 >= ms) { left = true; continue; }
        shaderWarmLinked.add(p);
        try { p.getUniforms(); } catch (e) { /* its first draw says so, as before */ }
      }
      return !left;
    }

// Before the first picture (js/scene.js initDiorama3D). The first frames only run the game: they switch the lamps on for
// the hour and finish the buildings, and a shader depends on both. Then every material is prepared as the first picture
// will draw it (the steady light count, the post chain's target), the shaders are taken up in slices, and it is drawn.
const shaderWarmFirst = { hold: false, frames: 0, last: 0, t0: 0, sync: null, ran: -1e9 };
// A frame nobody sees: while the world is still hidden four a second are enough for the lamps and the buildings to settle (40 to 70 ran,
// 10 to 15 ms each, half a second and more of every start)
function shaderWarmSkipFrame() {
      const F = shaderWarmFirst, now = performance.now();
      if (!F.hold || now - F.ran >= SHADER_WARM.HIDDEN_MS) { F.ran = now; return false; }
      return true;
    }
function shaderWarmHold() {
      if (window.KELO_SHADER_WARM_OFF || typeof renderer.compileAsync !== 'function') return shaderWarmRelease();
      Object.assign(shaderWarmFirst, { hold: true, frames: 0, last: 0, t0: performance.now(), linking: false });
      if (typeof buildingModelCheck === 'function') buildingModelCheck();   // (the town's own models first of all)
      shaderWarmPasses();
      shaderWarmAsk();
      setTimeout(shaderWarmLimit, SHADER_WARM.LIMIT_MS);
    }
// (what is asked for by now is what the picture draws with: let go half a second too early it waited for them all the same, one by one
// and with the page standing still, 3 to 4 s)
function shaderWarmLimit() {
      const F = shaderWarmFirst;
      if (F.hold && F.linking && performance.now() - F.t0 < SHADER_WARM.LAST_MS) setTimeout(shaderWarmLimit, 50); else shaderWarmRelease();
    }
// The lens takes its place behind him before anybody sees it. It eases there over 1 to 2 s of frames, and of the hidden ones there are
// only a few: it was 4 to 9 m off at the showing and came in through two buildings while the picture faded in, their roofs off
// (main: 2 to 4 m). The same steps a frame takes, one after the other, until it stands still.
// Far from town (a save from the station, the quarry) it even flew to him: there it begins above him, and settles from there.
function shaderWarmLensThere() {
      if (typeof exploreCameraUpdate !== 'function' || typeof exploreCam === 'undefined' || !exploreCam.ready || state.cameraMode !== 'follow') return 0;
      const L = SHADER_WARM.LENS, t0 = performance.now(), was = camera.position.clone(); let n = 0, still = 0;
      while (n < L.STEPS && still < L.STILL && performance.now() - t0 < L.MS) {
        const fly = exploreCam.fly;
        if (fly && !fly.follow) break;           // (a place the viewer picked)
        if (fly) fly.ran = () => fly.ms;
        const at = exploreCam.lastMs = performance.now() - L.STEP_MS;
        if (typeof fcamView !== 'undefined') { fcamView.roofAt -= L.STEP_MS; fcamView.biasAt -= L.STEP_MS; }   // (it looks for a roof and for the open side by the clock)
        if (!exploreCameraUpdate() || exploreCam.lastMs === at) break;   // (another view has the lens: a trip, a room in LA)
        if (fly && !exploreCam.fly) {
          const c = exploreCam.cur; if (typeof fcamLetGo === 'function') fcamLetGo();
          camera.position.copy(c.target).add(exploreOffset(c, new THREE.Vector3())); controls.target.copy(c.target);
        }
        n++; still = was.distanceTo(camera.position) < 0.004 ? still + 1 : 0; was.copy(camera.position);
      }
      camera.updateMatrixWorld();
      if (typeof lookRoof !== 'undefined') lookRoof.at = 0;   // (the roofs are asked anew from where it stands now)
      shaderWarmFirst.lensMs = Math.round(performance.now() - t0);
      return n;
    }
function shaderWarmRelease() {
      if (keloShaderWarmup.frame !== null) return;
      if (shaderWarmFirst.hold) try { shaderWarmFirst.lens = shaderWarmLensThere(); } catch (e) { /* it eases there in sight, as before */ }
      // (the shadows are drawn before the lamps are counted, with the count of the last time the scene was looked at: six shaders for 21
      // lamps in the first picture, when there were 15; the same as js/latrip.js does in the tunnel)
      if (shaderWarmFirst.hold) try { steadyLightsFrame(camera); renderer.compile(new THREE.Group(), camera, scene); } catch (e) { /* counted by the picture itself, as before */ }
      if (shaderWarmFirst.hold && typeof envSettle === 'function') try { envSettle(); } catch (e) { /* with the next look at the clock */ }   // (what has changed since: mostly nothing)
      shaderWarmFirst.rest = shaderWarmFirst.hold;
      shaderWarmFirst.hold = false;
      Object.assign(shaderWarm, { walkDoneAt: -1e9, found: 1 }); shaderWarm.stack.length = 0;
      shaderWarmLampsKeep();
      setTimeout(shaderWarmCopiesGone, SHADER_WARM_COPIES_MS);
      keloShaderWarmup.ms = Math.round(performance.now() - keloShaderWarmup.t0);
      keloShaderWarmup.frame = renderer.info.render.frame;
    }
// What the picture passes through on its way to the screen (occlusion, bloom, colours, last picture for the lake) and the sky
// photos' blend need no lamp and nothing of the world: asked for first, while the world is still being finished. The passes run
// once as they will, but whatever they would draw is only prepared. (They were made one by one in the first picture)
function shaderWarmPasses() {
      const was = renderer.getRenderTarget(), own = Object.prototype.hasOwnProperty.call(renderer, 'render'), draw = renderer.render;
      try {
        if (typeof envShaderAhead === 'function') envShaderAhead();
        renderer.render = (o, cam) => { if (o !== scene) renderer.compile(o, cam); };
        if (typeof postComposer !== 'undefined' && postComposer) postComposer.render(0);
        if (typeof lookAOPass !== 'undefined' && lookAOPass && (LOOK.water.strength[graphicsLevel] || 0) > 0) lookCopyPrev();
      } catch (e) { /* made in the first picture, as before */ } finally {
        if (own) renderer.render = draw; else delete renderer.render;
        renderer.setRenderTarget(was);
      }
    }
// How many lamps this home had at its last start (a new game's, on a first visit). A building finished after the shaders are asked
// for brings its own, and every lit shader was then made again: 40 to 50 of them, in about every second start. The stand-ins
// keep their places from the start; were there fewer in the end, the next start counts with that.
const SHADER_WARM_LAMPS = { KEY: 'kelo1_start_lamps', NEW: { point: 15, spot: 0 }, MOST: 40 };
function shaderWarmLampsWere() {
      let L = null;
      try { L = JSON.parse(localStorage.getItem(SHADER_WARM_LAMPS.KEY)); } catch (e) { /* as in a new game */ }
      const ok = n => Number.isInteger(n) && n >= 0 && n <= SHADER_WARM_LAMPS.MOST;
      L = L && ok(L.point) && ok(L.spot) ? L : SHADER_WARM_LAMPS.NEW;
      for (const k of ['point', 'spot']) steadyLights.want[k] = Math.max(steadyLights.want[k], L[k]);
    }
function shaderWarmLampsKeep() {
      try {
        const n = { point: 0, spot: 0 };
        steadyLights.known.forEach(l => { if (steadyLightsCounted(l, camera)) n[steadyLightsKind(l)]++; });
        for (const k in n) if (n[k]) n[k] += STEADY_LIGHTS_ROOM;
        localStorage.setItem(SHADER_WARM_LAMPS.KEY, JSON.stringify(n));
      } catch (e) { /* the next start then begins as a new game's */ }
    }
// Waits for two of those frames one after the other (1 s at most): the lamps are lit for the hour and the last buildings stand
function shaderWarmHoldFrame(now) {
      const F = shaderWarmFirst;
      // (prepared once already: only what has come into the world since, so that the first picture does not have to)
      if (F.frames < 0) return;
      // (the pictures that are there go to the graphics card meanwhile)
      // (at once, too: what is near the lens comes first, and that should be where he is)
      if (!F.lens) { try { F.lens = shaderWarmLensThere(); } catch (e) { F.lens = -1; } if (F.lens) shaderWarmAsk(true); }
      try { if (shaderWarmCaughtUp()) { shaderWarmLookAt(true); shaderWarmSend(SHADER_WARM.START_MS); } } catch (e) { /* sent when they are first drawn, as before */ }
      F.frames = now - F.last < SHADER_WARM.HIDDEN_MS + 80 ? F.frames + 1 : 0;
      F.last = now;
      if (F.frames < 2 && now - F.t0 < SHADER_WARM.SETTLE_MS) return;
      F.frames = -1;
      try { shaderWarmStart().then(shaderWarmRelease, shaderWarmRelease); } catch (e) { shaderWarmRelease(); }
    }
if (typeof renderWorld === 'function') {
  const shaderWarmDraw = renderWorld;
  renderWorld = function () { if (!shaderWarmFirst.hold) return shaderWarmDraw.apply(this, arguments); };
}
// Whether the driver has caught up with the shaders it was given. A picture sent while it is still at them waits for them all,
// and the game with it (0.6 to 1.9 s for one picture): until then the time goes to the models and the buildings
function shaderWarmBehind() {
      const F = shaderWarmFirst, gl = typeof renderer.getContext === 'function' ? renderer.getContext() : null;
      if (!gl || !gl.fenceSync) return;
      if (F.sync) gl.deleteSync(F.sync);
      F.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    }
function shaderWarmCaughtUp() {
      const F = shaderWarmFirst; if (!F.sync) return true;
      const gl = renderer.getContext(); if (gl.getSyncParameter(F.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return false;
      gl.deleteSync(F.sync); F.sync = null; return true;
    }
// What the first picture shows, or may as he turns his head. All of the world was made ready for it, 150 shaders where it draws with 50, and
// it waited until the driver was through with them (a third of a second each). The others come after it (shaderWarmFrame).
// Before the lens has its place only what stands near him counts.
const shaderWarmEye = { frustum: null, ball: null, at: null, view: false };
function shaderWarmLookOut() {
      const E = shaderWarmEye, F = shaderWarmFirst;
      if (!F.hold || typeof THREE.Frustum !== 'function' || !camera.projectionMatrix) return;
      if (!E.frustum) Object.assign(E, { frustum: new THREE.Frustum(), ball: new THREE.Sphere(), at: new THREE.Vector3() });
      scene.updateMatrixWorld();   // (the hidden frames draw nothing, and what came in since has no place yet)
      E.view = Boolean(F.lens) || F.frames < 0;
      if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.getWorldPosition(E.at); else E.at.copy(camera.position);
      camera.updateMatrixWorld();
      const P = camera.projectionMatrix.clone(), wide = SHADER_WARM.VIEW.WIDER; P.elements[0] /= wide; P.elements[5] /= wide;
      E.frustum.setFromProjectionMatrix(P.multiply(camera.matrixWorldInverse));
    }
function shaderWarmInFirst(o) {
      const E = shaderWarmEye, g = o.geometry;
      if (!E.frustum) return true;
      if ((o.layers.mask & camera.layers.mask) === 0) return false;
      if (!o.frustumCulled || o.isSprite || !g) return true;
      try {
        if (o.boundingSphere === null && o.computeBoundingSphere) o.computeBoundingSphere();
        if (!o.boundingSphere && !g.boundingSphere) g.computeBoundingSphere();
        E.ball.copy(o.boundingSphere || g.boundingSphere).applyMatrix4(o.matrixWorld);
        return E.ball.distanceToPoint(E.at) < SHADER_WARM.VIEW.NEAR || (E.view && E.frustum.intersectsSphere(E.ball));
      } catch (e) { return true; }
    }
function shaderWarmLookAt(early = false) {
      shaderWarmLookOut();
      const done = new Set(), one = m => { if (!done.has(m)) { done.add(m); shaderWarmTexturesOf(m, early); } };
      scene.traverseVisible(o => { const m = o.material; if (m && shaderWarmInFirst(o)) { if (Array.isArray(m)) m.forEach(one); else one(m); } });
    }
// What of an object, besides its material, its shader depends on. three.js works a shader out for every object it is handed: one for
// each material and each of these is enough (2,000 objects were 0.1 to 0.2 s, twice a start)
function shaderWarmKind(o) {
      const g = o.geometry, a = g ? g.attributes : {}, c = a.color, q = g ? g.morphAttributes : {};
      return (o.isInstancedMesh ? (o.instanceColor ? 'I' : 'i') : o.isBatchedMesh ? (o._colorsTexture ? 'B' : 'b') : o.isSkinnedMesh ? 's' : o.isPoints ? 'p' : o.isLine ? 'l' : o.isSprite ? 'q' : 'm')
        + (o.receiveShadow ? 1 : 0) + (c ? c.itemSize : 0) + (a.normal ? 1 : 0) + (a.tangent ? 1 : 0) + (a.uv ? 1 : 0) + (a.uv1 ? 1 : 0) + (a.uv2 ? 1 : 0) + (a.uv3 ? 1 : 0)
        + (q.position ? q.position.length : 0) + (q.normal ? q.normal.length : 0) + (q.color ? q.color.length : 0) + (o.instancingMorph || o.morphTexture ? 1 : 0);
    }
function shaderWarmOnce(seen, o, m) {
      let k = seen.get(m); if (!k) seen.set(m, k = new Set());
      const kind = shaderWarmKind(o); if (k.has(kind)) return false;
      k.add(kind); return true;
    }
// Every material as the picture will draw it, asked for the moment the world stands: the driver had nothing to do in the 1.5 s
// until its frames run evenly
// (again: once more when the models are in. What has changed on a material since, the welding light on his beads or the snow's own fall,
// needs another shader; nobody saw that, and the first picture made it and waited 3 to 4 s for all the others. The rest finds its own at once)
function shaderWarmAsk(again = false) {
      const was = renderer.getRenderTarget();
      try {
        // (he and the welding corner take the arc's light, js/weldlook.js: put on them now, their shaders are made once. It came 1.2 s after the
        // first picture, and all of his were made a second time)
        if (again !== true && typeof weldArcSee === 'function') [typeof keloGroup !== 'undefined' && keloGroup, typeof weldRig !== 'undefined' && weldRig.group, typeof weldStudio !== 'undefined' && weldStudio && weldStudio.group].forEach(g => { if (g) weldArcSee(g).catch(() => {}); });
        if (again !== true) shaderWarmLampsWere();
        steadyLightsFrame(camera);
        renderer.setRenderTarget(typeof postComposer !== 'undefined' && postComposer ? postComposer.readBuffer : null);
        const group = new THREE.Group(), seen = new Map();
        shaderWarmLookOut();
        scene.traverseVisible(o => { const m = o.material; if (m && shaderWarmInFirst(o) && (Array.isArray(m) ? m.filter(x => shaderWarmOnce(seen, o, x)).length : shaderWarmOnce(seen, o, m))) group.children.push(shaderWarmProxy(o)); });
        renderer.compile(group, camera, shaderWarmScene());
        shaderWarmKeepNew();
      } catch (e) { /* the same */ } finally { renderer.setRenderTarget(was); shaderWarmBehind(); }
    }
// What has come or changed since, all of it now (the stand-ins make room for the lamps of the buildings finished meanwhile)
function shaderWarmNew() {
      const S = shaderWarm, made = renderer.info.programs.length;
      steadyLightsFrame(camera);
      shaderWarmLookOut();
      S.stack.length = 0; S.walkDoneAt = -1e9;
      do shaderWarmWalk(performance.now()); while (S.stack.length);
      for (let n = 0; S.queue.length && n < 200; n++) { S.perFrame = 1e4; shaderWarmBuild(); }
      S.perFrame = SHADER_WARM.PER_FRAME;
      if (renderer.info.programs.length > made) { shaderWarmKeepNew(); shaderWarmBehind(); }
    }
function shaderWarmRest() {
      const cast = [];
      if (typeof envSettle === 'function') envSettle();   // (the light as the picture will have it, once: js/realism.js)
      shaderWarmNew();
      shaderWarmAsk(true);
      // (the shadows' too: 14 of them were made one by one in the first picture)
      scene.traverseVisible(o => { if (o.castShadow) cast.push(o); });
      shaderWarmDepth(cast, camera);
      shaderWarmBehind();
    }
// Those in slices, then the pictures that came meanwhile, in slices too: the first picture sent 59 of them in one go, 606 ms
async function shaderWarmStart() {
      const inSlices = one => new Promise(done => { const slice = () => (one() ? done() : setTimeout(slice, 0)); slice(); }), over = () => !shaderWarmFirst.hold;
      // (the models asked for by now come in first: the house changed before his eyes. A slow line is not waited for longer than this)
      // (the skin he wears is one of them: a file of its own, js/kelo-model.js)
      const F = shaderWarmFirst, coming = () => (typeof keloSkinWaiting === 'function' && keloSkinWaiting(performance.now() - F.t0)) || [typeof buildingModelQueue !== 'undefined' ? buildingModelQueue.length + buildingModelLoading : 0, typeof realModelQueue !== 'undefined' ? realModelQueue.length + realModelLoading : 0].some(Boolean);
      let looked = 0;
      await inSlices(() => {
        const now = performance.now();
        if (over() || !coming() || now - F.t0 > SHADER_WARM.MODELS_MS) return true;
        // (meanwhile: the shaders of those that are in are asked for, all at the end stood 1.2 s; and the pictures go)
        try {
          if (now - looked > 200) { looked = now; shaderWarmNew(); shaderWarmLookAt(true); }
          shaderWarmLink(SHADER_WARM.START_MS / 4);
          if (shaderWarmCaughtUp()) shaderWarmSend(SHADER_WARM.START_MS / 2);
        } catch (e) { /* made and sent when they are first drawn, as before */ }
        return false;
      });
      F.linking = true;
      try { shaderWarmRest(); } catch (e) { /* made on the first draw, as before */ }
      await inSlices(() => over() || shaderWarmLink(SHADER_WARM.START_MS));
      try { shaderWarmLookAt(); } catch (e) { /* sent when they are first drawn, as before */ }
      await inSlices(() => { if (over()) return true; if (!shaderWarmCaughtUp()) return false; shaderWarmSend(SHADER_WARM.START_MS, true); return !shaderWarmPictures.queue.length; });
    }

// --- Steady light count ------------------------------------------------------------------------
const STEADY_LIGHTS_ROOM = 1;    // stand-ins kept beyond the most real lights seen on at once
const steadyLights = { known: [], seen: new WeakSet(), group: null, pools: { point: [], spot: [] }, want: { point: 0, spot: 0 }, grown: 0,
  others: [], held: new Set(), lit: new Set(), goal: null, sum: 0, made: null, worlds: new Map(), world: null };

// Every light registers itself when it is put into something (Light.prototype only; other objects are
// untouched), so a light added mid-frame is counted from that frame on
(function steadyLightsHook() {
      if (typeof THREE === 'undefined' || !THREE.Light) return;
      const base = THREE.Light.prototype.dispatchEvent;
      THREE.Light.prototype.dispatchEvent = function (event) {
        if (event && event.type === 'added' && !this.userData.keloStandIn) steadyLightsKnow(this);
        return base.call(this, event);
      };
    })();

function steadyLightsKind(l) {
      return l.isPointLight ? 'point' : l.isSpotLight ? 'spot' : null;
    }

function steadyLightsKnow(l) {
      if (steadyLights.seen.has(l)) return;
      steadyLights.seen.add(l);
      (steadyLightsKind(l) ? steadyLights.known : steadyLights.others).push(l);
    }

// The scene as renderer.compile asks for it: it only looks for the lamps in it, and walked every thing there is each time
// (some 5 ms a call). Here it is given the lamps alone; all the rest (sky, fog) is read through to the real scene.
const shaderWarmLamps = { of: null, scene: null };
function shaderWarmScene() {
      const S = steadyLights, L = shaderWarmLamps;
      if (!S.group || S.group.parent !== scene) return scene;
      if (L.of !== scene) {
        L.of = scene;
        L.scene = Object.create(scene);
        const shown = l => { for (let o = l; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; };
        L.scene.traverseVisible = f => { for (const list of [S.others, S.known, S.pools.point, S.pools.spot]) for (const l of list) if (shown(l)) f(l); };
      }
      return L.scene;
    }

// Counted by the renderer: in the scene, every parent shown, and on the camera's layers
function steadyLightsCounted(l, cam) {
      if ((l.layers.mask & cam.layers.mask) === 0) return false;   // (the mask itself: a lamp held back answers no)
      for (let o = l; o; o = o.parent) {
        if (!o.visible) return false;
        if (o === scene) return true;
      }
      return false;
    }

function steadyLightsStandIn(kind) {
      const l = kind === 'point' ? new THREE.PointLight(0x000000, 0, 0.001, 2) : new THREE.SpotLight(0x000000, 0, 0.001, 0.1, 0, 2);
      l.userData.keloStandIn = true;
      l.castShadow = false;
      l.position.set(0, -10000, 0);
      l.layers.enableAll();   // (home's camera and Los Angeles' see it: on home's layer alone, LA's count was never held)
      l.visible = false;
      steadyLights.group.add(l);
      steadyLights.pools[kind].push(l);
      return l;
    }

// Runs at the start of every draw of the scene (after everything else has switched its lights for
// the frame), just before the renderer gathers the lights
// inPlay: a picture that is about to be drawn; else the count is asked for behind the black (js/latrip.js) or at the start
const steadyLightsNo = () => false;
function steadyLightsHold(l, on) {
      const S = steadyLights;
      if (S.held.has(l) === on) return;
      if (on) { S.held.add(l); l.layers.test = steadyLightsNo; } else { S.held.delete(l); delete l.layers.test; }
    }
function steadyLightsFill(point, spot) {
      const S = steadyLights;
      const fill = (kind, real) => {
        const pool = S.pools[kind], need = S.want[kind] - real;
        while (pool.length < need) steadyLightsStandIn(kind);
        for (let i = 0; i < pool.length; i++) pool[i].visible = i < need;
      };
      fill('point', point);
      fill('spot', spot);
    }
// Home and Los Angeles (told apart by the layer the camera draws) each have a count of their own: neither pays for the
// other's lamps. S.want, S.made and S.goal are the ones of the world drawn now. True the first time one is asked for.
function steadyLightsWorld(cam) {
      const S = steadyLights, key = cam.layers.mask;
      if (S.world && S.world.key === key) return false;
      if (S.world) Object.assign(S.world, { made: S.made, goal: S.goal });
      let W = S.worlds.get(key);
      const first = !W;
      if (first) S.worlds.set(key, W = { key, want: S.world ? { point: 0, spot: 0 } : S.want, made: null, goal: null });
      Object.assign(S, { world: W, want: W.want, made: W.made, goal: W.goal, sum: 0 });
      return first;
    }
// LA is built and drawn for the first time behind the black of the tunnel (js/latrip.js): there the count grows at once, so
// that everything is drawn, and made, for the lamps it will be seen with
function steadyLightsInTheDark() { return typeof laTrip !== 'undefined' && Boolean(laTrip.building || laTrip.warming || laTrip.dark); }
function steadyLightsFrame(cam, inPlay = false) {
      const S = steadyLights;
      if (window.KELO_SHADER_WARM_OFF || !cam || !cam.layers) return;
      if (!S.group) {
        S.group = new THREE.Group();
        S.group.name = 'steadyLightStandIns';
        scene.add(S.group);
        scene.traverse(o => { if (o.isLight && !o.userData.keloStandIn) steadyLightsKnow(o); });
      }
      if (S.group.parent !== scene) scene.add(S.group);
      const first = steadyLightsWorld(cam), wait = inPlay && !first && shaderWarmPlaying() && !steadyLightsInTheDark(), count = { point: 0, spot: 0 }, lit = { point: 0, spot: 0 };
      let sum = S.want.point * 31 + S.want.spot * 7;
      for (let i = 0; i < S.known.length; i++) {
        const l = S.known[i];
        if (!steadyLightsCounted(l, cam)) { S.lit.delete(l); steadyLightsHold(l, false); continue; }
        const kind = steadyLightsKind(l);
        count[kind]++;
        if (l.intensity > 0) lit[kind]++;
        sum = Math.imul(sum, 31) + i * 2 + (l.intensity > 0 ? 1 : 0) | 0;
      }
      // (the same lamps as in the last picture, and some of them waiting: nothing to work out again)
      if (wait && S.held.size && sum === S.sum) return;
      S.sum = sum;
      // (the count was raised at once, behind the black of the train's tunnel: what was made before that and is not in view yet,
      // the rest of LA, is made for it now, not when he first looks that way)
      if (wait && !S.goal) {
        if (S.made && (S.made.point !== S.want.point || S.made.spot !== S.want.spot)) steadyLightsGrow('point', S.want.point);
        S.made = { ...S.want };
      }
      const real = { point: 0, spot: 0 };
      for (const kind in count) {
        // The steady count grows (once) when more real lights are on than it allows
        // (behind the black it grows at once, but a world that has its count already grows only for lamps that shine, as in play: the train to LA
        // brings two, and by day several of home's stand at zero. 133 of home's shaders were made for 17 lamps and every picture drew with 15. BUG-646)
        const spare = S.made && S.want[kind] > 0 && !shaderWarmFirst.hold && (cam.layers.mask & 1) === 1;   // (home only: LA is made in the dark for all it has)
        if (!wait && (spare ? lit : count)[kind] > S.want[kind]) { S.want[kind] = count[kind] + STEADY_LIGHTS_ROOM; S.grown++; }
        if (count[kind] <= S.want[kind]) {
          if (S.held.size) S.held.forEach(l => { if (steadyLightsKind(l) === kind) steadyLightsHold(l, false); });
          real[kind] = count[kind];
          continue;
        }
        // (more than there is room for: those at zero wait first, then the ones that came on last)
        if (lit[kind] > S.want[kind]) steadyLightsGrow(kind, lit[kind] + STEADY_LIGHTS_ROOM);
        const on = S.known.filter(l => steadyLightsKind(l) === kind && steadyLightsCounted(l, cam));
        const rank = l => (l.intensity > 0 ? (S.lit.has(l) ? 0 : 1) : 2);
        on.map((l, i) => [rank(l), i, l]).sort((p, q) => p[0] - q[0] || p[1] - q[1]).forEach(([, , l], i) => steadyLightsHold(l, i >= S.want[kind]));
        real[kind] = S.want[kind];
      }
      // (seen for the first time without any preparing: what this picture does not show is made after it)
      if (first) S.made = inPlay && shaderWarmPlaying() && !steadyLightsInTheDark() ? { point: -1, spot: 0 } : { ...S.want };
      for (let i = 0; i < S.known.length; i++) { const l = S.known[i]; if (l.intensity > 0 && !S.held.has(l) && steadyLightsCounted(l, cam)) S.lit.add(l); else S.lit.delete(l); }
      steadyLightsFill(real.point, real.spot);
    }

// Every shader prepared for a larger count, a few ms a frame, then the count is raised. After the first round another looks
// at what came into the scene meanwhile (made for the count as it was).
function steadyLightsGrow(kind, n) {
      const S = steadyLights;
      if (S.goal) { S.goal[kind] = Math.max(S.goal[kind], n); return; }
      S.goal = { ...S.want, [kind]: n };
      const W = S.world;
      steadyLightsPrepare(W).catch(e => console.warn('steady lights', e)).then(() => {
        if (S.world !== W) { W.goal = null; return; }   // (the camera is in the other world now: asked again when it is back)
        for (const k in S.want) S.want[k] = Math.max(S.want[k], S.goal[k]);
        S.made = { ...S.want };
        S.goal = null;
        S.grown++;
      });
    }
async function steadyLightsPrepare(W) {
      const S = steadyLights;
      await shaderWarmPause();   // (this picture first: which lamps wait is only settled after this)
      let seen = new Set(), goal = null;
      const until = performance.now() + SHADER_WARM.LAMPS_MOST_MS;
      for (let round = 0; round < 8; round++) {
        if (S.world !== W) return;
        if (goal && (goal.point !== S.goal.point || goal.spot !== S.goal.spot)) seen = new Set();   // (more still: all of it again)
        const todo = [];
        goal = { ...S.goal };
        scene.traverseVisible(o => {
          if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.material || (o.layers.mask & camera.layers.mask) === 0) return;
          const key = [].concat(o.material).map(m => m.uuid).join() + (o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : '') + (o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : '');
          if (!seen.has(key)) { seen.add(key); todo.push(o); }
        });
        if (!todo.length) return;
        let n = 2;
        for (let i = 0; i < todo.length;) {
          if (S.world !== W || performance.now() > until) return;
          const t0 = performance.now(), programs = renderer.info.programs.length, want = { ...S.want }, real = {};
          for (const k in want) real[k] = want[k] - S.pools[k].reduce((a, l) => a + (l.visible ? 1 : 0), 0);
          // (the count is the larger one only while the shaders are asked for; nothing is drawn meanwhile)
          Object.assign(S.want, goal);
          try { steadyLightsFill(real.point, real.spot); shaderWarmCompile(todo.slice(i, i + n).map(shaderWarmProxy)); } finally { Object.assign(S.want, want); steadyLightsFill(real.point, real.spot); }
          i += n;
          const ms = performance.now() - t0;
          n = ms > SHADER_WARM.LAMPS_MS || renderer.info.programs.length - programs > 6 ? Math.max(1, n >> 1) : Math.min(64, n * 2);
          await shaderWarmPause();
          // (the next ones when the driver has these: taking one up waits for everything asked for after it as well, 80 ms)
          for (let j = 0; j < 60 && !shaderWarmLink(SHADER_WARM.LINK_MS); j++) await shaderWarmPause();
        }
      }
    }

function shaderWarmFrame(now) {
      if (window.KELO_SHADER_WARM_OFF || typeof renderer === 'undefined' || !renderer || !scene || !camera) return;
      if (!scene.userData.keloSteadyLights) {
        scene.userData.keloSteadyLights = true;
        const before = scene.onBeforeRender;
        scene.onBeforeRender = function (r, sc, cam, target) {
          try { steadyLightsFrame(cam, true); } catch (e) { /* the count is then simply not held this frame */ }
          return before.call(this, r, sc, cam, target);
        };
      }
      if (typeof document !== 'undefined' && document.hidden) return;
      if (shaderWarmFirst.hold) return shaderWarmHoldFrame(performance.now());
      // (nor in the dark of the tunnel: the camera draws nothing there for a while, and what was made then was made for no lamps at all,
      // 37 shaders of LA in one frame, 233 to 317 ms. The trip prepares everything itself, js/latrip.js. BUG-164)
      if (shaderWarm.away || steadyLightsInTheDark()) return;
      shaderWarmWalk(typeof now === 'number' ? now : performance.now());
      // (what the first picture did without: a few at a time, the next when the driver has those. What he turns to waits for no others)
      if (shaderWarmFirst.rest && shaderWarm.calm) shaderWarmFirst.rest = false;
      if (shaderWarmFirst.rest) shaderWarm.perFrame = SHADER_WARM.PER_FRAME;
      if (typeof frameFull === 'function' && frameFull('shaders')) return;   // (js/scene.js)
      const t0 = performance.now(), spent = () => performance.now() - t0 > SHADER_WARM.ONE_MS;
      if (!(shaderWarmFirst.rest && shaderWarm.asking)) shaderWarmBuild();
      // (one of the three a frame: a shader asked for, one taken up and a picture sent, 10 to 30 ms each, made one frame in the first half minute too long)
      if (spent()) shaderWarm.asking = true; else shaderWarm.asking = !shaderWarmLink(SHADER_WARM.LINK_MS);
      shaderWarmLetGo(performance.now());
      if (!spent()) shaderWarmSend(SHADER_WARM.TEXTURE_MS);
    }

if (typeof keloEveryFrame === 'function') { keloEveryFrame(shaderWarmFrame); keloEveryFrame(shaderWarmShapesFrame); }

// The drawn surfaces (js/surfaces.js) and their relief are worked out on their first use, 10 to 30 ms each, and a new model may
// need several in one frame. While he plays, those nobody needed yet are made ahead, one a second.
const shaderWarmSurfaces = { left: null, at: 0, now: null, MS: 3 };
function shaderWarmSurfaceAhead(now) {
      const A = shaderWarmSurfaces;
      if (!A.now) {
        if ((A.left && !A.left.length) || now - A.at < 1000 || typeof surfaceDrawn !== 'function' || !shaderWarmPlaying() || steadyLightsInTheDark()) return;
        A.at = now;
        if (!A.left) A.left = [...new Set(Object.values(SURFACES).map(s => s.drawn).filter(Boolean))].flatMap(k => [[k, false], [k, true]]);
        while (A.left.length && !A.now) { const [kind, relief] = A.left.shift(); if (relief ? graphics().normalDetail !== false && typeof surfNormalFor === 'function' : !surfaceDrawnTex[kind]) A.now = [kind, relief]; }
        if (!A.now) return;
      }
      // (3 ms a frame till it is there)
      const [kind, relief] = A.now;
      if (!surfaceDrawnWork(kind, A.MS)) return;
      if (relief) { if (!surfNormalAhead(surfaceDrawn(kind).map, A.MS)) return; surfNormalFor(surfaceDrawn(kind).map); }
      A.now = null;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(shaderWarmSurfaceAhead);
