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
// how any lamp is switched; the stand-ins give no light at all.
// window.KELO_SHADER_WARM_OFF = true turns both off (for comparisons).

const SHADER_WARM = {
  NODES_PER_FRAME: 4000,   // scene nodes looked at per frame (the walk restarts when it is done)
  PER_FRAME: 3,            // materials prepared per frame at most
  REWALK_MS: 500           // a finished walk starts again after this long
};
const shaderWarm = { building: false, stack: [], queue: [], queued: new WeakSet(), failed: new WeakSet(), walkDoneAt: -1e9, built: 0, walks: 0, started: false };

// A stand-in for an object: everything is read through to the real one (geometry, instancing,
// skinning, shadows), but it has no children, so preparing it touches only its own materials
function shaderWarmProxy(obj) {
      const p = Object.create(obj);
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
        S.stack.push(scene);
        S.walks++;
      }
      let n = SHADER_WARM.NODES_PER_FRAME;
      while (n-- > 0 && S.stack.length) {
        const o = S.stack.pop();
        const kids = o.children;
        for (let i = 0; i < kids.length; i++) S.stack.push(kids[i]);
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || S.queued.has(o)) continue;
        const m = o.material;
        const need = Array.isArray(m) ? m.some(shaderWarmNeedsBuild) : shaderWarmNeedsBuild(m);
        if (need) { S.queued.add(o); S.queue.push(o); }
      }
      if (!S.stack.length) S.walkDoneAt = now;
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
      S.queue = S.queue.filter(o => { const keep = shaderWarmInScene(o); if (!keep) S.queued.delete(o); return keep; });
      S.stack.length = 0;
      // (nor is a lamp of it known any longer; other lamps out of the scene for now, a stowed machine's, stay known)
      const L = steadyLights, gone = l => { for (let o = l; o; o = o.parent) if (roots.includes(o)) return true; return false; };
      L.known = L.known.filter(l => { if (!gone(l)) return true; L.seen.delete(l); return false; });
    }

// Prepare a few queued materials, the way the next real frame would draw them
function shaderWarmBuild() {
      const S = shaderWarm;
      if (!S.queue.length) return;
      const group = new THREE.Group();
      const mats = new Set();
      while (S.queue.length && mats.size < SHADER_WARM.PER_FRAME) {
        const o = S.queue.shift();
        S.queued.delete(o);
        if (!shaderWarmInScene(o)) continue;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        const todo = list.filter(shaderWarmNeedsBuild);
        if (!todo.length) continue;
        todo.forEach(m => mats.add(m));
        group.children.push(shaderWarmProxy(o));
      }
      if (!group.children.length) return;
      // High graphics draws the world into the post chain's linear target; the screen path draws to null
      const was = renderer.getRenderTarget();
      const target = (typeof postComposer !== 'undefined' && postComposer) ? postComposer.readBuffer : null;
      try {
        if (target !== was) renderer.setRenderTarget(target);
        S.building = true;
        renderer.compile(group, camera, scene);
        S.built += mats.size;
      } catch (e) {
        // A material that cannot be prepared here is simply built on its first draw, as before
        mats.forEach(m => shaderWarm.failed.add(m));
      } finally {
        S.building = false;
        if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was);
      }
    }

// --- Steady light count ------------------------------------------------------------------------
const STEADY_LIGHTS_ROOM = 1;    // stand-ins kept beyond the most real lights seen on at once
const steadyLights = { known: [], seen: new WeakSet(), group: null, pools: { point: [], spot: [] }, want: { point: 0, spot: 0 }, grown: 0 };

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
      if (steadyLights.seen.has(l) || !steadyLightsKind(l)) return;
      steadyLights.seen.add(l);
      steadyLights.known.push(l);
    }

// Counted by the renderer: in the scene, every parent shown, and on the camera's layers
function steadyLightsCounted(l, cam) {
      if (!l.layers.test(cam.layers)) return false;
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
      l.visible = false;
      steadyLights.group.add(l);
      steadyLights.pools[kind].push(l);
      return l;
    }

// Runs at the start of every draw of the scene (after everything else has switched its lights for
// the frame), just before the renderer gathers the lights
function steadyLightsFrame(cam) {
      const S = steadyLights;
      if (window.KELO_SHADER_WARM_OFF || !cam || !cam.layers) return;
      if (!S.group) {
        S.group = new THREE.Group();
        S.group.name = 'steadyLightStandIns';
        scene.add(S.group);
        scene.traverse(o => { if (o.isLight && !o.userData.keloStandIn) steadyLightsKnow(o); });
      }
      if (S.group.parent !== scene) scene.add(S.group);
      let point = 0, spot = 0;
      for (let i = 0; i < S.known.length; i++) {
        const l = S.known[i];
        if (!steadyLightsCounted(l, cam)) continue;
        if (l.isPointLight) point++; else spot++;
      }
      // The steady count grows (once) when more real lights are on than it allows
      if (point > S.want.point) { S.want.point = point + STEADY_LIGHTS_ROOM; S.grown++; }
      if (spot > 0 && spot > S.want.spot) { S.want.spot = spot + STEADY_LIGHTS_ROOM; S.grown++; }
      const fill = (kind, real) => {
        const pool = S.pools[kind], need = S.want[kind] - real;
        while (pool.length < need) steadyLightsStandIn(kind);
        for (let i = 0; i < pool.length; i++) pool[i].visible = i < need;
      };
      fill('point', point);
      fill('spot', spot);
    }

function shaderWarmFrame(now) {
      if (window.KELO_SHADER_WARM_OFF || typeof renderer === 'undefined' || !renderer || !scene || !camera) return;
      if (!scene.userData.keloSteadyLights) {
        scene.userData.keloSteadyLights = true;
        const before = scene.onBeforeRender;
        scene.onBeforeRender = function (r, sc, cam, target) {
          try { steadyLightsFrame(cam); } catch (e) { /* the count is then simply not held this frame */ }
          return before.call(this, r, sc, cam, target);
        };
      }
      if (typeof document !== 'undefined' && document.hidden) return;
      shaderWarmWalk(typeof now === 'number' ? now : performance.now());
      shaderWarmBuild();
    }

if (typeof keloEveryFrame === 'function') keloEveryFrame(shaderWarmFrame);
