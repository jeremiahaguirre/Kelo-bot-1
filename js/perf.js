// Kelo-bot-1 — js/perf.js
// Loaded after realmodels.js. Keeps the game smooth as his world fills up:
//   - the Performance setting (Auto / High / Low) and the numbers that come with it
//     (how far things are drawn, how far shadows reach, when the Storehouse and Museum fill in)
//   - a light watcher that runs a few times a second and tells a building when the camera comes
//     close enough to see inside (then it builds its shelves and plinths) and when it has been far
//     away for a while (then it throws those models away again and shows simple stand-ins)
//   - hiding outdoor creations, builds and landscape changes beyond the view distance, and
//     turning their shadows off beyond the shadow distance
//   - small helpers: only rewrite a list's HTML when it really changed, a bounded cache, and
//     merging many little boxes into one draw call (InstancedMesh)
// Anything else can read perfSettings() or listen for the 'kelo-perf' event on document.

// --- Matrices worked out only when something moved ---------------------------------------------------
// three.js works out every object's matrices again on every draw, thousands of them, though nearly nothing
// in the world has moved. Here each object remembers the position, turn and size its matrix was made from,
// and which version of its parent's world matrix it was joined to; it is worked out again only when one of
// those changed (or when code asks with force). So nothing has to be marked as static: anything that is
// moved, opened, carried, built or put under another parent is noticed on the same frame, as before.
// window.KELO_MATRIX_ALWAYS = true goes back to working out everything (for comparisons).
class KeloMatrixMemo {
  constructor() { this.px = NaN; this.py = 0; this.pz = 0; this.qx = 0; this.qy = 0; this.qz = 0; this.qw = 0; this.sx = 0; this.sy = 0; this.sz = 0; this.parent = undefined; this.parentVersion = -1; this.version = 0; }
}
(function perfLazyMatrices() {
      if (typeof THREE === 'undefined' || !THREE.Object3D || !THREE.Object3D.prototype.updateWorldMatrix) return;
      const proto = THREE.Object3D.prototype, compose = proto.updateMatrix;
      const memoOf = o => o._keloMatrix || (Object.defineProperty(o, '_keloMatrix', { value: new KeloMatrixMemo(), enumerable: false, writable: true, configurable: true }), o._keloMatrix);
      proto.updateMatrix = function () {
        const m = memoOf(this), p = this.position, q = this.quaternion, s = this.scale;
        m.px = p.x; m.py = p.y; m.pz = p.z; m.qx = q.x; m.qy = q.y; m.qz = q.z; m.qw = q.w; m.sx = s.x; m.sy = s.y; m.sz = s.z;
        compose.call(this);
      };
      // Brings one object's own two matrices up to date
      const refresh = (o, force) => {
        const m = o._keloMatrix || memoOf(o);
        if (o.matrixAutoUpdate) {
          const p = o.position, q = o.quaternion, s = o.scale;
          if (window.KELO_MATRIX_ALWAYS || o.pivot || m.px !== p.x || m.py !== p.y || m.pz !== p.z || m.qx !== q.x || m.qy !== q.y || m.qz !== q.z || m.qw !== q.w || m.sx !== s.x || m.sy !== s.y || m.sz !== s.z) o.updateMatrix();
        }
        const parent = o.parent, pv = parent === null ? 0 : (parent._keloMatrix || memoOf(parent)).version;
        if (!(o.matrixWorldNeedsUpdate || force || m.parent !== parent || m.parentVersion !== pv)) return;
        if (o.matrixWorldAutoUpdate === true) {
          if (parent === null) o.matrixWorld.copy(o.matrix);
          else o.matrixWorld.multiplyMatrices(parent.matrixWorld, o.matrix);
        }
        m.parent = parent; m.parentVersion = pv; m.version++;
        o.matrixWorldNeedsUpdate = false;
      };
      proto.updateMatrixWorld = function (force) {
        refresh(this, force);
        const kids = this.children;
        for (let i = 0, l = kids.length; i < l; i++) kids[i].updateMatrixWorld(force);
      };
      proto.updateWorldMatrix = function (updateParents, updateChildren, force = false) {
        if (updateParents === true && this.parent !== null) this.parent.updateWorldMatrix(true, false);
        refresh(this, force);
        if (updateChildren === true) {
          const kids = this.children;
          for (let i = 0, l = kids.length; i < l; i++) kids[i].updateWorldMatrix(false, true, force);
        }
      };
    })();

const PERF_KEY = 'kelo1_perf_level';
const PERF_LEVELS = {
  // viewDist: outdoor things further than this from the camera are hidden (the fog has them by then)
  // shadowDist: beyond this they stop casting shadows
  // nearBuild: the camera has to come this close to a building before its contents are built
  // shadowMapSize, maxPixelRatio: caps for the renderer on Low (applyPerfToRenderer)
  high: { label: 'High', viewDist: 150, shadowDist: 55, nearBuild: 42, shadowMapSize: 2048, maxPixelRatio: 1.5 },
  low: { label: 'Low', viewDist: 75, shadowDist: 24, nearBuild: 24, shadowMapSize: 1024, maxPixelRatio: 1 }
};
// How long a building stays built after the camera leaves before its models are thrown away
const PERF_FORGET_MS = 25000;

let perfChoice = 'auto';
try { perfChoice = localStorage.getItem(PERF_KEY) || 'auto'; } catch (e) {}
if (!['auto', 'high', 'low'].includes(perfChoice)) perfChoice = 'auto';
// What Auto picks: a phone or a small computer starts on Low; it steps down if frames get slow
let perfAutoLevel = (() => {
  const phone = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || (window.keloNative && window.keloNative.memory);
  const cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  return phone || cores <= 2 || mem <= 2 ? 'low' : 'high';
})();

// The level in use right now ('high' or 'low'; Auto resolves to one of them)
function perfActiveLevel() {
      return perfChoice === 'auto' ? perfAutoLevel : perfChoice;
    }

function perfSettings() {
      return { level: perfActiveLevel(), choice: perfChoice, ...PERF_LEVELS[perfActiveLevel()] };
    }

function setPerfLevel(choice) {
      if (!['auto', 'high', 'low'].includes(choice)) return;
      perfChoice = choice;
      try { localStorage.setItem(PERF_KEY, choice); } catch (e) {}
      perfChanged();
    }

function perfChanged() {
      applyPerfToRenderer();
      perfOutdoorKey = null; // look at every outdoor thing again with the new distances
      document.dispatchEvent(new CustomEvent('kelo-perf', { detail: perfSettings() }));
      const sel = document.getElementById('perfLevelSelect');
      if (sel && sel.value !== perfChoice) sel.value = perfChoice;
      const note = document.getElementById('perfLevelNote');
      if (note) note.textContent = perfChoice === 'auto' ? `Auto is using ${PERF_LEVELS[perfAutoLevel].label} on this device.` : '';
    }

const FPS_CAP_KEY = 'kelo1_fps_cap';
let perfFpsCap = 0;
try {
  const savedCap = Number(localStorage.getItem(FPS_CAP_KEY));
  if (savedCap === 0 || savedCap === 30 || savedCap === 60) perfFpsCap = savedCap;
} catch (e) {}
let perfLastFrameMs = 0;

function perfGetFpsCap() {
      return perfFpsCap;
    }

function setPerfFpsCap(cap) {
      const n = Number(cap);
      perfFpsCap = (n === 30 || n === 60) ? n : 0;
      perfLastFrameMs = 0;
      try { localStorage.setItem(FPS_CAP_KEY, String(perfFpsCap)); } catch (e) {}
      const sel = document.getElementById('fpsCapSelect');
      if (sel && sel.value !== String(perfFpsCap)) sel.value = String(perfFpsCap);
    }

function perfShouldSkipFrame(now) {
      if (!perfFpsCap) return false;
      const t = typeof now === 'number' && Number.isFinite(now)
        ? now
        : (typeof performance !== 'undefined' ? performance.now() : Date.now());
      if (!perfLastFrameMs) {
        perfLastFrameMs = t;
        return false;
      }
      const minInterval = 1000 / perfFpsCap;
      if (t - perfLastFrameMs < minInterval - 1.5) return true;
      perfLastFrameMs = t;
      return false;
    }

// Shadow detail and screen sharpness follow the setting. High leaves the renderer exactly as
// scene.js set it up; Low caps the shadow map and the pixel ratio (and puts them back after).
let perfRendererOriginal = null;
function applyPerfToRenderer() {
      if (typeof renderer === 'undefined' || !renderer) return;
      const sun = typeof sunLight !== 'undefined' && sunLight && sunLight.shadow ? sunLight : null;
      if (!perfRendererOriginal) perfRendererOriginal = { ratio: renderer.getPixelRatio(), shadow: sun ? sun.shadow.mapSize.x : 2048 };
      const s = PERF_LEVELS[perfActiveLevel()];
      const low = perfActiveLevel() === 'low';
      const ratio = Math.min(perfRendererOriginal.ratio, s.maxPixelRatio);
      if (Math.abs(renderer.getPixelRatio() - ratio) > 0.01) {
        renderer.setPixelRatio(ratio);
        const vp = renderer.domElement.parentElement;
        if (vp && vp.clientWidth) renderer.setSize(vp.clientWidth, vp.clientHeight);
      }
      const size = low ? Math.min(perfRendererOriginal.shadow, s.shadowMapSize) : perfRendererOriginal.shadow;
      if (sun && sun.shadow.mapSize.x !== size) {
        sun.shadow.mapSize.set(size, size);
        if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      }
    }

// --- Watching what the camera can see -------------------------------------------------------------
const perfFrustum = new THREE.Frustum();
const perfMatrix = new THREE.Matrix4();
const perfSphere = new THREE.Sphere();
const perfWatched = []; // { key, center(), radius, forced(), show(near), near, lastNear }

// A building that fills in only while it can be seen. show(true) builds what's inside,
// show(false) throws it away (it is only called after the camera has been away PERF_FORGET_MS).
function perfWatchBuilding(entry) {
      perfWatched.push({ near: false, lastWanted: 0, ...entry });
    }

function perfCameraSees(x, y, z, r) {
      perfSphere.center.set(x, y, z);
      perfSphere.radius = r;
      return perfFrustum.intersectsSphere(perfSphere);
    }

function perfUpdateFrustum() {
      camera.updateMatrixWorld();
      perfMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      perfFrustum.setFromProjectionMatrix(perfMatrix);
    }

// Should this building be filled in now? Close and in view, or very close, or he is inside it
function perfWants(w) {
      if (w.forced && w.forced()) return true;
      const c = w.center();
      if (!c) return false;
      const d = camera.position.distanceTo(c);
      const near = PERF_LEVELS[perfActiveLevel()].nearBuild * (w.near ? 1.25 : 1); // a little slack once built
      if (d < w.radius + 6) return true;
      return d < near + w.radius && perfCameraSees(c.x, c.y, c.z, w.radius);
    }

function perfCheckBuildings(now) {
      for (let i = 0; i < perfWatched.length; i++) {
        const w = perfWatched[i];
        if (perfWants(w)) {
          w.lastWanted = now;
          if (!w.near) { w.near = true; w.show(true); }
        } else if (w.near && now - w.lastWanted > PERF_FORGET_MS) {
          w.near = false;
          w.show(false);
        }
      }
    }

// Every frame: a building that is filling in builds its next few models
function perfBuildingsWork() {
      for (let i = 0; i < perfWatched.length; i++) {
        const w = perfWatched[i];
        if (w.tick) w.tick(w.near);
      }
    }

// --- Outdoor things: hidden beyond the view distance, no shadow beyond the shadow distance --------
let perfOutdoorKey = null;
const perfOutdoorState = new WeakMap(); // object -> { visible, shadow }
const perfOutdoorList = [];
const perfTmpPos = new THREE.Vector3();
const perfTmpScale = new THREE.Vector3();
const perfTmpVec = new THREE.Vector3();
const perfTmpColor = new THREE.Color();

function perfOutdoorObjects() {
      perfOutdoorList.length = 0;
      if (typeof emergentCreationsGroup !== 'undefined' && emergentCreationsGroup) {
        const ch = emergentCreationsGroup.children;
        for (let i = 0; i < ch.length; i++) perfOutdoorList.push(ch[i]);
      }
      if (typeof projectMeshes !== 'undefined' && projectMeshes) {
        for (const k in projectMeshes) if (Object.prototype.hasOwnProperty.call(projectMeshes, k)) perfOutdoorList.push(projectMeshes[k]);
      }
      if (typeof editMeshes !== 'undefined' && editMeshes) {
        for (const k in editMeshes) if (Object.prototype.hasOwnProperty.call(editMeshes, k)) perfOutdoorList.push(editMeshes[k]);
      }
      return perfOutdoorList;
    }

// Remember which meshes were meant to cast shadows, so turning shadows back on restores just those
function perfShadowCasters(obj) {
      if (!obj.userData.perfCasters) {
        const casters = [];
        obj.traverse(o => { if (o.isMesh && o.castShadow) casters.push(o); });
        obj.userData.perfCasters = casters;
        // Nothing in these moves on its own except spinning parts, so their matrices are worked out once
        obj.traverse(o => {
          if (o === obj || !o.isMesh || (o.userData && o.userData.spin)) return;
          o.updateMatrix();
          o.matrixAutoUpdate = false;
        });
      }
      return obj.userData.perfCasters;
    }

function perfCheckOutdoors() {
      const s = PERF_LEVELS[perfActiveLevel()];
      const cam = camera.position;
      const objs = perfOutdoorObjects();
      perfOutdoorKey = objs.length;
      for (let i = 0; i < objs.length; i++) {
        const obj = objs[i];
        if (!obj || !obj.parent) continue;
        const dx = obj.position.x - cam.x, dz = obj.position.z - cam.z;
        const d = Math.hypot(dx, dz);
        const prev = perfOutdoorState.get(obj) || { visible: true, shadow: true };
        // A little slack on the way back so things don't flicker at the edge
        const visible = d < s.viewDist * (prev.visible ? 1.08 : 1);
        const shadow = visible && d < s.shadowDist * (prev.shadow ? 1.1 : 1);
        if (visible !== prev.visible) obj.visible = visible;
        if (shadow !== prev.shadow) {
          const casters = perfShadowCasters(obj);
          for (let j = 0; j < casters.length; j++) casters[j].castShadow = shadow;
        } else {
          perfShadowCasters(obj);
        }
        perfOutdoorState.set(obj, { visible, shadow });
      }
    }

// --- Auto: step down to Low when frames stay slow -----------------------------------------------
// Adaptive FPS watcher with hysteresis: downgrades Auto -> Low if FPS stays below 30 for
// 3 consecutive 2-second windows (after warmup), with a cooldown to prevent flapping.
function perfCanAutoStep() {
      return perfChoice === 'auto' && perfAutoLevel !== 'low' && (!perfFpsCap || perfFpsCap >= 60);
    }

function perfAutoStepDown() {
      if (!perfCanAutoStep()) return false;
      perfAutoLevel = 'low';
      perfChanged();
      return true;
    }

const perfFpsMonitor = {
  lastNow: 0, warmupUntil: 0, frames: 0, accumMs: 0, lowStreak: 0, lastSwitchAt: 0
};
// It steps down in the one order (js/realism.js keloStepDownForFrameRate): Graphics first, then Auto to Low.
function perfSampleFps(now) {
      const canStep = typeof keloFrameRateCanStep === 'function' ? keloFrameRateCanStep() : perfCanAutoStep();
      if (!now || document.hidden || !canStep) {
        perfFpsMonitor.lastNow = now || 0;
        perfFpsMonitor.frames = 0;
        perfFpsMonitor.accumMs = 0;
        return;
      }
      if (!perfFpsMonitor.warmupUntil) perfFpsMonitor.warmupUntil = now + 6000;
      const dtMs = perfFpsMonitor.lastNow ? now - perfFpsMonitor.lastNow : 0;
      perfFpsMonitor.lastNow = now;
      if (now < perfFpsMonitor.warmupUntil || now - perfFpsMonitor.lastSwitchAt < 15000) return;
      if (dtMs <= 0 || dtMs > 500) return;
      perfFpsMonitor.frames++;
      perfFpsMonitor.accumMs += dtMs;
      if (perfFpsMonitor.accumMs < 2000) return;
      const fps = (perfFpsMonitor.frames * 1000) / perfFpsMonitor.accumMs;
      perfFpsMonitor.frames = 0;
      perfFpsMonitor.accumMs = 0;
      if (fps < 30) {
        perfFpsMonitor.lowStreak++;
        if (perfFpsMonitor.lowStreak >= 3) {
          perfFpsMonitor.lowStreak = 0;
          perfFpsMonitor.lastSwitchAt = now;
          if (typeof keloStepDownForFrameRate === 'function') keloStepDownForFrameRate();
          else if (perfAutoStepDown() && typeof showToast === 'function') showToast('🖥️ Performance set to Low to keep frame rate smooth');
        }
      } else if (fps >= 32) {
        perfFpsMonitor.lowStreak = 0;
      }
    }

// --- The loop: a few checks a second, on its own animation frame ----------------------------------
let perfTickCount = 0;

function perfLoop(now) {
      if (typeof camera === 'undefined' || !camera || typeof scene === 'undefined' || !scene) return;
      perfMeterFrame(now);
      perfSampleFps(now);
      perfBuildingsWork();
      perfTickCount++;
      if (perfTickCount % 6 === 0) {
        perfUpdateFrustum();
        perfCheckBuildings(Date.now());
      }
      if (perfTickCount % 20 === 3) perfCheckOutdoors();
    }

// --- Helpers ------------------------------------------------------------------------------------
// Set a list's HTML only if it is different from last time (rewriting it makes the browser lay the
// whole page out again). Returns true when it changed, so click handlers are only re-attached then.
function perfSetHtml(el, html) {
      if (!el) return false;
      if (el.__keloHtml === html) return false;
      el.__keloHtml = html;
      el.innerHTML = html;
      return true;
    }

// How many rows a long list shows until "Show more" is pressed (per list, for this visit)
const perfListShown = {};
function perfListLimit(id, step) {
      return perfListShown[id] || step;
    }

// The "Show more" button under a long list: data-perf-more="<list id>" adds another step
function perfMoreButton(id, shown, total, step) {
      if (total <= shown) return '';
      return `<button type="button" data-perf-more="${id}" data-perf-step="${step}" class="menu-btn w-full justify-center mt-1">Show more <span class="text-slate-500">(${total - shown} more)</span></button>`;
    }

document.addEventListener('click', e => {
  const btn = e.target.closest && e.target.closest('[data-perf-more]');
  if (!btn) return;
  const id = btn.getAttribute('data-perf-more');
  perfListShown[id] = perfListLimit(id, +btn.getAttribute('data-perf-step')) + (+btn.getAttribute('data-perf-step'));
  if (typeof renderAllUI === 'function') renderAllUI();
});

// A Map that keeps only the most recently used `max` entries; onEvict(value) runs for the ones dropped
function perfLRU(max, onEvict) {
      const map = new Map();
      return {
        has: k => map.has(k),
        get(k) {
          if (!map.has(k)) return undefined;
          const v = map.get(k);
          map.delete(k);
          map.set(k, v);
          return v;
        },
        set(k, v) {
          if (map.has(k)) map.delete(k);
          map.set(k, v);
          while (map.size > max) {
            const [oldK, oldV] = map.entries().next().value;
            map.delete(oldK);
            if (onEvict) onEvict(oldV, oldK);
          }
        },
        delete: k => map.delete(k),
        get size() { return map.size; }
      };
    }

// Simple stand-ins for things too far away to see properly: one small box per spot, all drawn in one go.
// spots: [{ x, y, z, w, h, d, color, rotY }] in the parent's space.
function perfStandIns(spots, opts = {}) {
      // (opts.round: upright cylinders, for silos and tanks)
      const geo = opts.round ? new THREE.CylinderGeometry(0.5, 0.5, 1, 18) : new THREE.BoxGeometry(1, 1, 1);
      geo.translate(0, 0.5, 0); // sits on its spot
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, spots.length));
      const m = perfMatrix, q = new THREE.Quaternion(), up = perfTmpVec.set(0, 1, 0);
      const c = perfTmpColor;
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < spots.length; i++) {
        const s = spots[i];
        q.setFromAxisAngle(up, s.rotY || 0);
        m.compose(perfTmpPos.set(s.x, s.y, s.z), q, perfTmpScale.set(s.w, s.h, s.d));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(s.color || 0x94a3b8));
        minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
        minY = Math.min(minY, s.y); maxY = Math.max(maxY, s.y + s.h);
        minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z);
      }
      mesh.count = spots.length;
      // The box geometry alone would give a sphere around one box; this one covers them all
      if (spots.length) {
        geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2), Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) / 2 + 1);
      }
      mesh.castShadow = Boolean(opts.castShadow);
      mesh.receiveShadow = true;
      mesh.userData.perfStandIn = true;
      return mesh;
    }

// Many copies of one small mesh drawn in one go. `places` are Object3Ds (only their position,
// rotation and scale are read); colors, if given, tint each copy. The geometry is copied so the
// bounding sphere can cover every copy (three.js culls an InstancedMesh by its geometry's sphere).
function perfInstances(geo, mat, places, opts = {}) {
      const g = geo.clone();
      const mesh = new THREE.InstancedMesh(g, mat, Math.max(1, places.length));
      const box = new THREE.Box3();
      g.computeBoundingSphere();
      const r = g.boundingSphere.radius;
      for (let i = 0; i < places.length; i++) {
        const p = places[i];
        p.updateMatrix();
        mesh.setMatrixAt(i, p.matrix);
        const s = Math.max(p.scale.x, p.scale.y, p.scale.z);
        box.expandByPoint(perfTmpVec.set(p.position.x - r * s, p.position.y - r * s, p.position.z - r * s));
        box.expandByPoint(perfTmpVec.set(p.position.x + r * s, p.position.y + r * s, p.position.z + r * s));
        if (opts.colors) mesh.setColorAt(i, perfTmpColor.set(opts.colors[i]));
      }
      mesh.count = places.length;
      // The box too: Box3.setFromObject (js/chunks.js files objects by it) reads the geometry's bounding box,
      // which would otherwise cover only one copy at the origin and put the whole set in the wrong chunk
      if (places.length) { g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingBox = box.clone(); }
      mesh.castShadow = Boolean(opts.castShadow);
      mesh.receiveShadow = Boolean(opts.receiveShadow);
      return mesh;
    }

// A colour for a name, so a stand-in looks a bit like "something" rather than plain grey
function perfColorFor(name) {
      let h = 0;
      for (const ch of String(name || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      return new THREE.Color().setHSL((h % 360) / 360, 0.35, 0.55).getHex();
    }

function disposePerfStandIns(mesh) {
      if (!mesh) return;
      if (mesh.parent) mesh.parent.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
      if (mesh.dispose) mesh.dispose();
    }

// --- Lines that follow things -------------------------------------------------------------------
// Moving a 2-point line (a kite string, a fishing line) by setFromPoints made a new GPU buffer every
// frame and never freed the old one. This moves the two ends of the one it has.
function setLineEnds(line, a, b) {
      const geo = line.geometry, p = geo.attributes.position;
      if (!p || p.count !== 2) { geo.setFromPoints([new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(b.x, b.y, b.z)]); geo.computeBoundingSphere(); return; }
      p.setXYZ(0, a.x, a.y, a.z);
      p.setXYZ(1, b.x, b.y, b.z);
      p.needsUpdate = true;
      geo.computeBoundingSphere();
    }

// --- Static parts drawn together ---------------------------------------------------------------
// A building made of hundreds of boxes costs hundreds of draw calls (twice: once more for shadows).
// Parts that never move are joined into one mesh per material, so a building costs about one draw
// per material. Left alone: anything with userData, anything the root's userData points at (doors,
// cranes...), anything in `skip` (and what is inside them), mirrored parts, and arrays of materials.
// A material made inline for one part (opaque, no textures, no glow, no userData, used by no other mesh)
// can stand in for any other like it, so parts that each got their own `new MeshStandardMaterial({ color })`
// still join. Anything that might be changed later (lamps glow, glass fades, seasonal leaves) keeps its own.
const MERGE_MAP_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'lightMap', 'envMap'];
function mergeMaterialKey(mat, users) {
      if (!mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial || users.get(mat) !== 1 || mat.transparent || mat.opacity !== 1 || mat.alphaTest ||
        Object.keys(mat.userData).length || mat.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || mat.clippingPlanes ||
        (mat.emissive && mat.emissive.getHex() !== 0) || MERGE_MAP_SLOTS.some(k => mat[k]) || (mat.defines && Object.keys(mat.defines).some(k => k !== 'STANDARD'))) return mat.uuid;
      return ['plain', mat.color.getHexString(), mat.roughness, mat.metalness, mat.side, mat.flatShading, mat.vertexColors, mat.wireframe,
        mat.depthWrite, mat.depthTest, mat.colorWrite, mat.polygonOffset, mat.polygonOffsetFactor, mat.polygonOffsetUnits, mat.visible, mat.envMapIntensity, mat.fog, mat.toneMapped].join(':');
    }

function mergeStaticMeshes(root, skip = []) {
      if (!root) return 0;
      // First let the Graphics level decide who casts shadows, so the joined meshes keep that choice
      if (typeof updateShadowCasters === 'function') updateShadowCasters();
      root.updateMatrixWorld(true);
      const keep = new Set();
      const keepTree = o => o && o.isObject3D && o.traverse(c => keep.add(c));
      skip.forEach(keepTree);
      Object.values(root.userData || {}).forEach(v => [].concat(v).forEach(x => { if (x && x.isObject3D) keepTree(x); else if (x && typeof x === 'object') Object.values(x).forEach(keepTree); }));
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const m = new THREE.Matrix4();
      const sets = new Map(), casts = new Map();
      // How many meshes in the world use each material (only a material used once may be shared)
      const users = new Map();
      (typeof scene !== 'undefined' && scene && root.parent ? scene : root).traverse(o => {
        if (o.isMesh && o.material && !Array.isArray(o.material)) users.set(o.material, (users.get(o.material) || 0) + 1);
      });
      root.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || keep.has(o) || Array.isArray(o.material) || !o.visible) return;
        if (Object.keys(o.userData).length || o.morphTargetInfluences || o.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) return;
        for (let a = o.parent; a && a !== root; a = a.parent) if (!a.visible || Object.keys(a.userData).length) return;
        const g = o.geometry;
        if (!g || !g.isBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length) return;
        if (o.matrixWorld.determinant() < 0) return; // mirrored: its faces would turn inside out
        const names = Object.keys(g.attributes).sort();
        // A small part that is out of shadow range right now still means to cast (js/realism.js)
        const cast = o.castShadow || (typeof smallCasters !== 'undefined' && smallCasters.has(o));
        const key = `${mergeMaterialKey(o.material, users)}|${cast}|${o.receiveShadow}|${o.renderOrder}|${names.map(n => n + g.attributes[n].itemSize).join(',')}`;
        if (!sets.has(key)) sets.set(key, []);
        sets.get(key).push(o);
        casts.set(o, cast);
      });
      let joined = 0;
      sets.forEach(list => {
        if (list.length < 2) return;
        const parts = list.map(o => {
          const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          return geo.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
        });
        const names = Object.keys(parts[0].attributes);
        const out = new THREE.BufferGeometry();
        names.forEach(n => {
          const size = parts[0].attributes[n].itemSize;
          const arr = new Float32Array(parts.reduce((s, p) => s + p.attributes[n].count * size, 0));
          let off = 0;
          parts.forEach(p => { const a = p.attributes[n]; for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) arr[off++] = a.getComponent ? a.getComponent(i, k) : a.array[i * size + k]; });
          out.setAttribute(n, new THREE.BufferAttribute(arr, size, parts[0].attributes[n].normalized));
        });
        parts.forEach(p => p.dispose());
        const first = list[0];
        const mesh = new THREE.Mesh(out, first.material);
        mesh.castShadow = casts.get(first);
        mesh.receiveShadow = first.receiveShadow;
        mesh.renderOrder = first.renderOrder;
        mesh.matrixAutoUpdate = false;
        // Its shadow choice is made: js/realism.js mustn't turn a joined non-caster into a big caster
        mesh.userData.noShadow = !mesh.castShadow;
        mesh.userData.joinedParts = list.length;
        root.add(mesh);
        mesh.updateMatrix();
        const gone = new Set(list.map(o => o.geometry));
        list.forEach(o => o.parent.remove(o));
        // Free the old parts' buffers unless something still draws them
        if (typeof scene !== 'undefined' && scene) scene.traverse(o => { if (o.geometry) gone.delete(o.geometry); });
        gone.forEach(g => g.dispose());
        // Stand-in materials that only that part used are done with too
        list.forEach(o => { if (o.material !== first.material && users.get(o.material) === 1) o.material.dispose(); });
        joined += list.length - 1;
      });
      return joined;
    }

// Join a building's static parts once the world has settled (shadows decided, materials dressed)
function mergeStaticMeshesSoon(root, skip = [], delay = 1500) {
      setTimeout(() => {
        try {
          const n = mergeStaticMeshes(root, typeof skip === 'function' ? skip() : skip);
          if (n && window.KELO_DEBUG) console.log(`Joined ${n} static parts`);
        } catch (e) { console.warn('mergeStaticMeshes failed:', e); }
      }, delay);
    }

// Visibility-aware periodic runner: skips work when tab is hidden
function perfEvery(ms, fn) {
      return setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        try { fn(); } catch (e) { console.warn('perfEvery tick:', e); }
      }, ms);
    }

// --- Changing the Graphics level without a freeze on screen ---------------------------------------
// A new level needs dozens of new shaders. They used to be built on the first frame of the new level, and the game
// stood still for it. Now the last picture stays up, the level is applied under it, the shaders are prepared (in the
// background where the driver can), and the new picture fades in once they are ready.
const levelSwitch = { waiting: false, cover: null, token: 0, MAX_MS: 6000, FADE_MS: 250 };
function levelSwitchCover() {
      const el = renderer.domElement, box = el.parentElement;
      if (!box || !el.width || !el.height) return null;
      renderWorld(); // the canvas can only be copied in the same turn it was drawn
      const c = document.createElement('canvas');
      c.width = el.width; c.height = el.height;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(el, 0, 0);
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
      c.style.cssText = `position:absolute;left:${r.left - b.left - box.clientLeft}px;top:${r.top - b.top - box.clientTop}px;width:${r.width}px;height:${r.height}px;pointer-events:none;transition:opacity ${levelSwitch.FADE_MS}ms ease-out`;
      el.after(c);
      return c;
    }
function levelSwitchDone(token) {
      const S = levelSwitch;
      if (token !== S.token || !S.waiting) return;
      S.waiting = false;
      const c = S.cover;
      S.cover = null;
      if (!c) return;
      // Two drawn frames first, so what fades in is the finished picture
      requestAnimationFrame(() => requestAnimationFrame(() => {
        c.style.opacity = '0';
        setTimeout(() => c.remove(), S.FADE_MS + 50);
      }));
    }
(function perfHookLevelSwitch() {
      if (typeof applyGraphicsLevel !== 'function' || typeof renderWorld !== 'function') return;
      const apply = applyGraphicsLevel, draw = renderWorld;
      renderWorld = function () { if (!levelSwitch.waiting) return draw.apply(this, arguments); };
      applyGraphicsLevel = function () {
        const S = levelSwitch;
        const playing = renderer && renderer.info.render.frame > 2 && !document.hidden && typeof renderer.compileAsync === 'function';
        if (!playing) return apply.apply(this, arguments);
        if (!S.cover) { try { S.cover = levelSwitchCover(); } catch (e) { S.cover = null; } }
        const token = ++S.token;
        apply.apply(this, arguments);
        S.waiting = true;
        const was = renderer.getRenderTarget(), target = typeof postComposer !== 'undefined' && postComposer ? postComposer.readBuffer : null;
        const done = () => levelSwitchDone(token);
        try {
          renderer.setRenderTarget(target); // the shaders for the picture this level draws into
          renderer.compileAsync(scene, camera).then(done, done);
        } catch (e) { done(); } finally { renderer.setRenderTarget(was); }
        setTimeout(done, S.MAX_MS);
      };
    })();

// --- Frame times on screen ----------------------------------------------------------------------
// F8 (or the button under the frame rate cap in Settings) shows how long frames really take on this computer and which
// graphics card draws them. "Copy" puts the last minute's numbers on the clipboard. Off costs nothing.
const perfMeter = { el: null, last: 0, dts: [], shownAt: 0, gpu: '' };
function perfGpuName() {
      try {
        const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
        return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      } catch (e) { return 'unknown'; }
    }
function perfMeterNumbers() {
      const d = perfMeter.dts.slice().sort((a, b) => a - b), n = d.length;
      if (!n) return null;
      const at = q => d[Math.min(n - 1, Math.floor(n * q))];
      const sum = d.reduce((a, b) => a + b, 0);
      return { fps: 1000 * n / sum, avg: sum / n, mid: at(0.5), slow: at(0.99), worst: d[n - 1], frames: n };
    }
function perfMeterText() {
      const m = perfMeterNumbers();
      if (!m) return 'Measuring...';
      const f = v => v.toFixed(1), el = renderer.domElement;
      return `${f(m.fps)} FPS | frame ${f(m.avg)} ms, middle ${f(m.mid)}, slowest 1% ${f(m.slow)}, worst ${f(m.worst)} (last ${m.frames} frames)\n` +
        `Graphics: ${GRAPHICS_LEVELS[graphicsLevel].label} | Performance: ${PERF_LEVELS[perfActiveLevel()].label} | ${el.width} x ${el.height}\n` +
        `Graphics card: ${perfMeter.gpu}`;
    }
function perfMeterFrame(now) {
      if (!perfMeter.el) return;
      const dt = now - perfMeter.last;
      perfMeter.last = now;
      if (dt > 0 && dt < 5000 && !document.hidden) { perfMeter.dts.push(dt); if (perfMeter.dts.length > 3600) perfMeter.dts.splice(0, 600); }
      if (now - perfMeter.shownAt > 500) { perfMeter.shownAt = now; perfMeter.el.firstChild.textContent = perfMeterText(); }
    }
function togglePerfMeter() {
      if (perfMeter.el) { perfMeter.el.remove(); perfMeter.el = null; return false; }
      const el = document.createElement('div');
      el.id = 'perfMeter';
      el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;background:rgba(2,6,23,0.85);color:#e2e8f0;font:12px/1.5 monospace;padding:8px 10px;border-radius:8px;white-space:pre-wrap;max-width:min(640px,92vw)';
      const text = document.createElement('div'), copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'Copy';
      copy.style.cssText = 'margin-top:6px;padding:2px 10px;border:1px solid #64748b;border-radius:6px;background:#1e293b;color:inherit;cursor:pointer';
      copy.addEventListener('click', () => {
        const done = ok => { copy.textContent = ok ? 'Copied' : 'Could not copy'; setTimeout(() => { copy.textContent = 'Copy'; }, 1500); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(perfMeterText()).then(() => done(true), () => done(false)); else done(false);
      });
      el.append(text, copy);
      document.body.appendChild(el);
      Object.assign(perfMeter, { el, last: performance.now(), dts: [], shownAt: 0, gpu: perfGpuName() });
      return true;
    }
window.addEventListener('keydown', e => { if (e.key === 'F8' && !e.repeat) { e.preventDefault(); togglePerfMeter(); } });

// --- Settings ---------------------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  const sel = document.getElementById('perfLevelSelect');
  if (sel) {
    sel.value = perfChoice;
    sel.addEventListener('change', () => setPerfLevel(sel.value));
  }
  const fpsSel = document.getElementById('fpsCapSelect');
  if (fpsSel) {
    fpsSel.value = String(perfFpsCap);
    fpsSel.addEventListener('change', () => setPerfFpsCap(fpsSel.value));
    const show = document.createElement('button');
    show.type = 'button';
    show.id = 'btnPerfMeter';
    show.className = 'menu-btn w-full justify-center mt-1';
    show.textContent = 'Show or hide frame times (F8)';
    show.addEventListener('click', togglePerfMeter);
    fpsSel.after(show);
  }
  // After scene.js has made the renderer (its own DOMContentLoaded handler runs first)
  setTimeout(() => {
    perfChanged();
    if (typeof keloEveryFrame === 'function') keloEveryFrame(perfLoop);
    else (function loop(now) { perfLoop(now); requestAnimationFrame(loop); })(performance.now());
  }, 0);
});
