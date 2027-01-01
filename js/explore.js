// Kelo-bot-1 — js/explore.js
// Loaded after portal.js. An easier way to look around Kelo-1's world.
// There are two camera modes, switched with the bar at the top left:
//   - "Follow Kelo-1": the camera stays with him wherever he goes. You can still turn and zoom.
//   - "Explore freely": the camera is yours. Drag the ground to slide the map, right-drag (or twist
//     two fingers) to turn, scroll (or pinch) to zoom toward the cursor, WASD or the arrow keys to
//     move, Q and E to turn. It eases smoothly, never dips under the ground or leaves the world,
//     and rises over the mountains.
// Also here: double-click to fly to a spot, a click menu ("Fly here / Send Kelo-1 here / What's
// this?"), a live minimap, a Places list, "Where is Kelo-1?", a joystick on touch screens, and a
// short "How to explore" help card.
// This file drives the camera itself; OrbitControls (js/scene.js) stays only to aim it, with its own
// mouse and touch handling switched off.

// (the whole world with the runway field, js/agent.js WORLD_EXTENT, a little past the field's ends)
const EXPLORE_BOUNDS = { minX: WORLD_EXTENT.minX - 10, maxX: WORLD_EXTENT.maxX + 10, minZ: WORLD_EXTENT.minZ - 10, maxZ: 20 };
const EXPLORE_LIMITS = { minDist: 5, minFollow: 2,   // (over his shoulder, js/followcam.js)
   maxDist: 140, minPitch: 0.12, maxPitch: 1.45 };
const EXPLORE_CLEARANCE = 1.4;   // the camera always stays at least this far above the ground
const EXPLORE_IDLE_MS = 90000;   // "go back to Kelo-1" after this long without touching anything
const EXPLORE_PREFS_KEY = 'kelo1_explore_prefs';

const exploreCam = {
  ready: false,
  driving: false,                 // true while this file moved the camera last frame
  cur: null,                      // what is on screen: { target, yaw, pitch, dist }
  goal: null,                     // where the camera is easing toward
  fly: null,                      // a smooth flight in progress
  keys: {},                       // keyboard keys held down
  held: {},                       // on-screen buttons held down
  stick: { x: 0, y: 0 },          // the touch joystick, -1..1 each way
  letGo: 0,                       // counts up when held input is let go: a gamepad stick has to come to rest first (js/nextgen-ui.js)
  lastMs: 0,
  lastInput: Date.now(),
  pointers: new Map(),            // fingers or mouse buttons down on the 3D view
  drag: null,
  suppressClickUntil: 0,
  outerGround: { at: 0, x: 0, z: 0, y: -99 },
  prefs: { autoReturn: true, mapOpen: null, helpSeen: false }
};

// --- Small helpers -------------------------------------------------------------------------------
function exploreClamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function exploreLoadPrefs() {
      try {
        const saved = JSON.parse(localStorage.getItem(EXPLORE_PREFS_KEY) || '{}');
        Object.assign(exploreCam.prefs, saved);
      } catch (e) {}
    }

function exploreSavePrefs() {
      try { localStorage.setItem(EXPLORE_PREFS_KEY, JSON.stringify(exploreCam.prefs)); } catch (e) {}
    }

// The ground (or the lake surface) at a spot. Inside the island this is the exact terrain; beyond
// it the backdrop lands' own height function (what their meshes are built from). The far lands'
// mesh is coarse, so there the camera keeps a little extra room over the hills.
function exploreGroundAt(x, z) {
      const water = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
      if (islandContains(x, z)) return Math.max(water, getAnalyticalGroundHeight(x, z));
      const y = Math.max(water, outerTerrainHeight(x, z));
      const coarse = !inGroundPatch(x, z) && !siteInBox(SITE.valley, x, z);
      return coarse && !onRunwayField(x, z) ? y + Math.min(4, y * 0.15) : y;
    }

const EXPLORE_GROUND_SAMPLES = [0.2, 0.4, 0.6, 0.8, 1];
// The ground as drawn: the terrain mesh (holes, piles, fills) where it exists, never below the water
function exploreSolidGroundAt(x, z) {
      const g = exploreGroundAt(x, z);
      const m = typeof terrainMeshHeightAt === 'function' && islandContains(x, z) ? terrainMeshHeightAt(x, z) : null;
      return m === null ? g : Math.max(g, m);
    }

function exploreCopy(s) {
      return { target: s.target.clone(), yaw: s.yaw, pitch: s.pitch, dist: s.dist };
    }

// (pass `out` in per-frame code, so nothing is allocated)
const exploreOffsetTmp = new THREE.Vector3();
function exploreOffset(s, out = new THREE.Vector3()) {
      const cp = Math.cos(s.pitch);
      return out.set(Math.sin(s.yaw) * cp, Math.sin(s.pitch), Math.cos(s.yaw) * cp).multiplyScalar(s.dist);
    }

// Read where the camera is now (after another mode or a test moved it)
function exploreSyncFromCamera() {
      const target = controls.target.clone();
      const off = camera.position.clone().sub(target);
      const dist = Math.max(0.01, off.length());
      const s = { target, yaw: Math.atan2(off.x, off.z), pitch: Math.asin(exploreClamp(off.y / dist, -1, 1)), dist };
      exploreClampState(s);
      exploreCam.cur = exploreCopy(s);
      exploreCam.goal = exploreCopy(s);
      exploreCam.cur.dist = dist;   // (from right behind him: out to the free view's least distance gently)
      exploreCam.adj = { lift: 0, bld: 0 };
      exploreCam.fv = null;
      // (and a fresh spring arm, taken on where the camera is: the old one's lens was where it left it)
      exploreCam.arm = null;
    }

function exploreClampState(s) {
      // (on his surfboard he is out past LA's shore, and the view with him: js/lasurfer.js)
      // (and wherever he is while it follows him: rowing on the lake he went on over the border and out of the picture for twelve seconds)
      const k = state.cameraMode === 'follow' && typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null, B = EXPLORE_BOUNDS;
      s.target.x = exploreClamp(s.target.x, Math.min(B.minX - (typeof laSurfer !== 'undefined' && laSurfer.on ? 170 : 0), k ? k.x - 2 : B.minX), Math.max(B.maxX, k ? k.x + 2 : B.maxX));
      s.target.z = exploreClamp(s.target.z, Math.min(B.minZ, k ? k.z - 2 : B.minZ), Math.max(B.maxZ, k ? k.z + 2 : B.maxZ));
      s.dist = exploreClamp(s.dist, state.cameraMode === 'follow' ? EXPLORE_LIMITS.minFollow : EXPLORE_LIMITS.minDist, EXPLORE_LIMITS.maxDist);
      s.pitch = exploreClamp(s.pitch, EXPLORE_LIMITS.minPitch, EXPLORE_LIMITS.maxPitch);
    }

// A stand-in camera placed where the goal is, for working out which ground is under a finger
const exploreScratchCam = new THREE.PerspectiveCamera();
function exploreGoalCamera() {
      const g = exploreCam.goal;
      exploreScratchCam.fov = camera.fov;
      exploreScratchCam.aspect = camera.aspect;
      exploreScratchCam.near = camera.near;
      exploreScratchCam.far = camera.far;
      exploreScratchCam.updateProjectionMatrix();
      exploreScratchCam.position.copy(g.target).add(exploreOffset(g, exploreOffsetTmp));
      exploreScratchCam.lookAt(g.target);
      exploreScratchCam.updateMatrixWorld();
      return exploreScratchCam;
    }

function exploreNdc(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect();
      return new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    }

// Where a screen point lands on the flat level the camera looks at (for sliding the map)
function explorePlanePoint(clientX, clientY, cam = exploreGoalCamera(), y = exploreCam.goal.target.y) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(exploreNdc(clientX, clientY), cam);
      const d = ray.ray.direction;
      if (d.y > -0.02) return null; // looking at the sky
      const t = (y - ray.ray.origin.y) / d.y;
      if (t <= 0 || t > 600) return null;
      return ray.ray.origin.clone().addScaledVector(d, t);
    }

// Where a screen point lands on the real terrain (for zooming toward the cursor and double-clicks)
function exploreTerrainPoint(clientX, clientY) {
      const ray = new THREE.Raycaster();
      ray.setFromCamera(exploreNdc(clientX, clientY), camera);
      if (terrainSwapGroup) {
        const hit = ray.intersectObjects(terrainSwapGroup.children, true)[0];
        if (hit) return hit.point.clone();
      }
      return explorePlanePoint(clientX, clientY, camera, controls.target.y);
    }

function exploreKeloSpot(out = new THREE.Vector3()) {
      const p = keloGroup ? keloGroup.position : new THREE.Vector3(state.botPos.x, 0, state.botPos.z);
      // Follow the ground under him (not the bob of each step, or the drop when he sits or lies down),
      // unless he is clearly somewhere else: up on a bed, a ladder, a vehicle or down a basement
      const ground = Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : p.y;
      const y = !state.riding && Math.abs(p.y - ground) < 1.2 ? ground : p.y;
      return out.set(p.x, y + KELO_CHEST_Y, p.z);
    }

// --- Taking over the camera ----------------------------------------------------------------------
// Any touch, drag, key or button: cancel a flight, and leave Follow if the view is being moved
function exploreTakeOver(kind) {
      exploreCam.lastInput = Date.now();
      // (someone moving the view keeps it, even while he is down a basement, js/basements.js)
      if (typeof tripCam !== 'undefined') tripCam.userAt = Date.now();
      exploreHideSpotMenu();
      if (state.cameraMode === 'eyes' || state.cameraMode === 'inside' || state.cameraMode === 'visit') return;   // his eyes and a Workshop visit stay put
      const mode = state.cameraMode;
      if (exploreCam.fly) {
        exploreCam.fly = null;
        exploreCam.goal = exploreCopy(exploreCam.cur);
        if (mode !== 'follow' || kind === 'move' || kind === 'pan') exploreSetMode('explore');
        return;
      }
      if (mode !== 'follow' && mode !== 'explore') {
        exploreSyncFromCamera();
        exploreSetMode('explore');
        return;
      }
      if (!exploreCam.driving) exploreSyncFromCamera();
      if (mode === 'follow' && (kind === 'move' || kind === 'pan')) exploreSetMode('explore');
      else if (mode === 'follow' && (kind === 'turn' || kind === 'zoom') && typeof fcamNoteUserOrbit === 'function') fcamNoteUserOrbit();
    }

function exploreSetMode(mode) {
      const was = state.cameraMode;
      state.cameraMode = mode;
      // (let go of him: the free view carries on from where the lens is, not from where it belonged)
      if (was === 'follow' && mode === 'explore' && typeof fcamView !== 'undefined' && fcamView.on) { exploreSyncFromCamera(); fcamLetGo(); }
      // (looking at him again: the world he is in, js/latrip.js laViewWorld)
      if (mode !== 'explore') exploreViewWorld(null);
      if (mode === 'follow' || mode === 'explore') {
        const nextFollow = mode === 'follow';
        if (state.followCam !== nextFollow) {
          state.followCam = nextFollow;
          if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        }
      }
      if (was !== mode) exploreUpdateUI();
    }

// --- Flying smoothly somewhere -------------------------------------------------------------------
// dest: { x, z, dist, pitch, yaw, follow }. Follow flights end following Kelo-1.
function exploreFlyTo(dest) {
      if (!exploreCam.ready) return;
      exploreLetGo();
      if (!exploreCam.driving || !exploreCam.cur) exploreSyncFromCamera();
      exploreCam.lastInput = Date.now();
      // Flying to a place the viewer picked (a Place, Bird's-eye, the map) is the viewer taking the
      // view: the basement trip camera must not pull it back when the flight lands (js/basements.js)
      if (!dest.follow && typeof tripCam !== 'undefined') tripCam.userAt = Date.now();
      exploreHideSpotMenu();
      const from = exploreCopy(exploreCam.cur);
      const target = dest.follow ? exploreKeloSpot() : new THREE.Vector3(dest.x, 0, dest.z);
      if (!dest.follow) target.y = Number.isFinite(dest.y) ? dest.y : exploreGroundAt(target.x, target.z) + 0.4;
      // into the other world (a Place there): a cut, then a short drop on to it, not a flight across the gap
      if (dest.cut) { from.target = target.clone(); from.dist = (Number.isFinite(dest.dist) ? dest.dist : from.dist) * 1.8; from.pitch = Math.max(0.7, Number.isFinite(dest.pitch) ? dest.pitch : from.pitch); }
      const to = {
        target,
        yaw: Number.isFinite(dest.yaw) ? dest.yaw : from.yaw,
        pitch: Number.isFinite(dest.pitch) ? dest.pitch : Math.max(0.45, from.pitch),
        dist: Number.isFinite(dest.dist) ? dest.dist : from.dist
      };
      exploreClampState(to);
      // Turn the short way round
      let dy = to.yaw - from.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      to.yaw = from.yaw + dy;
      const travel = from.target.distanceTo(to.target);
      exploreCam.fly = {
        from, to, follow: Boolean(dest.follow), high: !dest.follow && Number.isFinite(dest.y) ? target.clone() : null,
        ran: keloClock(),
        // (back to him from near by: long enough that the lens, swinging round behind him too, keeps under
        // EXPLORE_FLY_TOP; the ease runs at 3 times the average speed half way)
        ms: Math.max(exploreClamp(650 + travel * 14, 800, 2200), dest.follow ? Math.min(2600, 3000 * exploreFlyLength(from, to) / EXPLORE_FLY_TOP) : 0),
        lift: Math.min(45, travel * 0.35)
      };
      // Nothing else may move the camera during the flight
      state.cameraMode = dest.follow ? 'follow' : 'explore';
      exploreUpdateUI();
    }

// A place looked at half way up (a tower, a wheel) stays so once the flight has landed: the look point sank to the ground and only the tower's foot
// was left in the picture. Panned away it comes down to the ground again over 20 units.
function exploreHighAt(x, z, ground) {
      const h = exploreCam.high; if (!h) return ground;
      return ground + (h.y - ground) * Math.max(0, 1 - Math.hypot(x - h.x, z - h.z) / 20);
    }

const EXPLORE_FLY_TOP = 26;   // units a second
// About how far the lens goes on a flight: the target's way, the swing round it and the change of length
function exploreFlyLength(a, b) {
      const mid = (a.dist + b.dist) / 2, x = Math.abs(b.yaw - a.yaw) * mid * Math.cos((a.pitch + b.pitch) / 2), y = Math.abs(b.pitch - a.pitch) * mid;
      return a.target.distanceTo(b.target) + Math.hypot(x, y, b.dist - a.dist);
    }

function exploreFlyToKelo() {
      exploreViewWorld(null);
      // (straight in along the way it looks now, or the nearest side of him that is open; the view over his shoulder
      // takes over there and goes round behind him close by. Swinging round on the way, far out, it went through
      // buildings and jumped up to 18 u in a frame, BUG-116)
      const yaw = keloGroup && !state.riding && typeof fcamOpenYaw === 'function' ? fcamOpenYaw(exploreCam.cur ? exploreCam.cur.yaw : keloGroup.rotation.y + Math.PI, 15, 0.42) : undefined;
      exploreFlyTo({ follow: true, dist: state.riding ? exploreClamp(exploreCam.cur ? exploreCam.cur.dist : 22, 10, 30) : FCAM_OUT.dist + 1, pitch: 0.4, yaw });
    }

function exploreEase(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }

// --- The per-frame update (called from the animate loop in js/scene.js) --------------------------
// Returns true when it placed the camera this frame
const exploreScratchVel = new THREE.Vector3(), exploreScratchGoal = new THREE.Vector3(), exploreScratchAcc = new THREE.Vector3();

// Liang-Barsky clip of the camera's sight line against one building box (the LA pull, below): one shared
// state object and one function, not a new closure per box per frame
const exploreClipT = { t0: 0, t1: 1 };
function exploreClip(p, q) {
      const T = exploreClipT;
      if (Math.abs(p) < 1e-6) return q >= 0;
      const r = q / p;
      if (p < 0) { if (r > T.t1) return false; if (r > T.t0) T.t0 = r; }
      else { if (r < T.t0) return false; if (r < T.t1) T.t1 = r; }
      return true;
    }

function exploreCameraUpdate() {
      if (!exploreCam.ready || !camera || !controls) return false;
      const now = performance.now();
      const dt = exploreCam.lastMs ? Math.min(0.2, (now - exploreCam.lastMs) / 1000) : 1 / 60;
      exploreCam.lastMs = now;
      const mode = state.cameraMode;
      // Through his eyes (js/eyecam.js) places the camera itself
      if (typeof eyeCamFrame === 'function' && eyeCamFrame(dt)) { exploreCam.driving = false; return true; }
      // In the cabin with him (js/insidecam.js) too
      if (typeof insideCamFrame === 'function' && insideCamFrame(dt)) { exploreCam.driving = false; return true; }
      // Walking round the Workshop as a visitor (js/shopvisit.js) places it too
      if (typeof shopVisitFrame === 'function' && shopVisitFrame(dt)) { exploreCam.driving = false; return true; }

      if (typeof fcamFovStep === 'function') fcamFovStep(dt);
      // Walking into the Storehouse or the Museum (and in every view while he is down a basement):
      // js/basements.js looks in through the cutaway. A flight back to him ends there, as it would
      // aim at him underground from up over the roof.
      // (a key, a held button or the joystick moving the view takes it back, like a drag)
      if (typeof basementCamClaims === 'function' && basementCamClaims() && exploreHeldInputAny()) exploreTakeOver('move');
      if (typeof basementCamClaims === 'function' && basementCamClaims()) {
        if (exploreCam.fly) exploreCam.fly = null;
        exploreCam.driving = false;
        return false;
      }
      if (!exploreCam.fly) {
        if (mode !== 'follow' && mode !== 'explore') {
          exploreCam.driving = false;
          return false;
        }
        if (!exploreCam.driving || !exploreCam.cur) { exploreSyncFromCamera(); if (typeof fcamLetGo === 'function') fcamLetGo(); }
      }
      const cur = exploreCam.cur, goal = exploreCam.goal;

      if (exploreCam.fly) {
        const f = exploreCam.fly;
        if (f.follow) exploreKeloSpot(f.to.target);
        const u = exploreClamp(f.ran() / f.ms, 0, 1), e = exploreEase(u);
        cur.target.lerpVectors(f.from.target, f.to.target, e);
        cur.yaw = f.from.yaw + (f.to.yaw - f.from.yaw) * e;
        cur.pitch = f.from.pitch + (f.to.pitch - f.from.pitch) * (f.follow && f.to.pitch < f.from.pitch ? e * e * e : e);   // (down to him only once it is near)
        cur.dist = f.from.dist + (f.to.dist - f.from.dist) * e + Math.sin(Math.PI * u) * f.lift;
        exploreCam.goal = exploreCopy(cur);
        if (u >= 1) {
          exploreCam.fly = null;
          exploreCam.goal = exploreCopy(f.to);
          exploreCam.cur = exploreCopy(f.to);
          exploreCam.high = f.high || null;
          exploreSetMode(f.follow ? 'follow' : 'explore');
        }
      } else {
        exploreApplyHeldInput(dt);
        if (state.cameraMode === 'follow') {
          exploreKeloSpot(goal.target);
          // (a trip has him now, the freight lift with the forklift: the place for getting in is given up. It stayed in force and nobody asked it again: the lens hung on floor 3 while he rode down)
          if (typeof fcamCab !== 'undefined' && fcamCab.on && fcamIsYielded()) fcamCabEnd();
          if (typeof fcamCabStep === 'function' && !fcamIsYielded() && fcamCabStep(dt)) { fcamCabGoal(goal); if (typeof fcamRigLetGo === 'function') fcamRigLetGo(); }
          else if (typeof fcamRigStep === 'function' && fcamRigStep(dt)) { fcamRigGoal(goal, dt); fcamState.ridingId = null; fcamView.base = goal.dist; fcamView.basePitch = goal.pitch; fcamView.yaw = goal.yaw; fcamView.wrote = null; }
          else if (typeof fcamRide === 'function' ? fcamRide() : state.riding) { if (typeof fcamChaseUpdate === 'function') fcamChaseUpdate(dt); fcamView.base = goal.dist; fcamView.basePitch = goal.pitch; fcamView.wrote = null; }
          else { fcamChaseUpdate(dt); fcamWalkGoal(dt); }
        }
        else goal.target.y = exploreHighAt(goal.target.x, goal.target.z, exploreGroundAt(goal.target.x, goal.target.z) + 0.4);
        exploreClampState(goal);
        // Ease what is shown toward the goal: quick while dragging, gentler otherwise
        const dragging = Boolean(exploreCam.drag && exploreCam.drag.moved);
        const k = 1 - Math.exp(-(dragging ? 20 : 9) * dt);
        const kt = state.cameraMode === 'follow' ? 1 - Math.exp(-5 * dt) : k;
        if (state.cameraMode === 'follow') {
          // Following him: a spring with no overshoot, so starts, stops and turns ease in and out
          // instead of lurching. A big jump (he was moved, or a trip ended far away) is a short flight.
          if (cur.target.distanceTo(goal.target) > 30 && !exploreCam.drag) { exploreFlyToKelo(); exploreCam.fv = null; }
          else {
            const fv = exploreCam.fv || (exploreCam.fv = new THREE.Vector3());
            // (on foot most of his own speed is passed on, so the view does not fall 2 units back when he runs, nor 7 at 20 units a second)
            const w = state.riding ? 5.5 : 7, rig = typeof fcamRig !== 'undefined' && fcamRig.root, pass = rig ? 0.95 : state.riding ? 0.6 : 0.7;
            // The goal moved from where it was last frame to where it is now: the substeps follow it
            // along that line, so the camera lands in the same place at any frame rate
            const g0 = exploreCam.goalWas || (exploreCam.goalWas = goal.target.clone());
            if (g0.distanceTo(goal.target) > 5) g0.copy(goal.target);
            const gi = exploreScratchGoal, acc = exploreScratchAcc;
            // (his speed over the ground, smoothed; a step of the goal, put down somewhere or a floor passed, is not speed)
            const sp = exploreCam.goalSpeed || (exploreCam.goalSpeed = { x: 0, z: 0 }), vx = dt > 0 ? (goal.target.x - g0.x) / dt : 0, vz = dt > 0 ? (goal.target.z - g0.z) / dt : 0;
            const step = Math.hypot(vx, vz) > (state.riding || rig ? 60 : 16), ks = 1 - Math.exp(-8 * dt);
            sp.x += ((step ? 0 : vx) - sp.x) * ks; sp.z += ((step ? 0 : vz) - sp.z) * ks;
            exploreScratchVel.set(sp.x, 0, sp.z);
            for (let left = dt; left > 1e-4;) {
              const h = Math.min(left, 1 / 120);
              left -= h;
              gi.lerpVectors(goal.target, g0, dt > 0 ? left / dt : 0);
              fv.addScaledVector(acc.copy(gi).sub(cur.target).multiplyScalar(w * w).addScaledVector(fv, -2 * w).addScaledVector(exploreScratchVel, 2 * w * pass), h);
              cur.target.addScaledVector(fv, h);
            }
            if (rig) fcamRigHold(cur.target, goal.target, fv, sp);
            g0.copy(goal.target);
          }
        } else {
          exploreCam.fv = null;
          cur.target.lerp(goal.target, kt);
        }
        cur.yaw += (goal.yaw - cur.yaw) * k;
        cur.pitch += (goal.pitch - cur.pitch) * k;
        cur.dist += (goal.dist - cur.dist) * k;
      }

      // Following him: over his shoulder, the lens kept out of walls and what is between faded (js/followcam.js)
      if (typeof fcamViewOn === 'function' && fcamViewOn()) {
        fcamFrame(dt);
        exploreCam.arm = null;
        exploreCam.driving = true;
        return true;
      }
      if (typeof fcamLetGo === 'function') { fcamLetGo(); fcamFadeRest(dt); }

      // What is shown = what was asked for (cur), lifted so the camera and its whole line of sight stay
      // above the ground (holes, piles, hills) and above buildings. Buildings are treated like raised
      // ground with soft edges, so the camera rises over a roof smoothly instead of jumping in front of
      // a wall or ending up inside one. The lift is kept apart from cur, so it never fights the easing.
      const c = exploreCam.cur;
      const v = exploreCopy(c);
      const adj = exploreCam.adj || (exploreCam.adj = { lift: 0, bld: 0, laPull: 1 });
      const blds = exploreNearBuildings(v.target, v.dist);
      if (adj.visit) for (let i = blds.length - 1; i >= 0; i--) if (exploreOfVisit(adj.visit, blds[i].b)) blds.splice(i, 1);   // (the house he looks round in does not tip the view up over itself)
      // (over the roofs in its way, the whole view: exploreRiseStep)
      v.pitch = Math.min(1.5, c.pitch + adj.lift);
      const lens = exploreOffset(v, exploreRiseLens).add(c.target); v.pitch = c.pitch;
      v.target.y += exploreRiseStep(adj, lens, c.target, dt, exploreBlocksNear(lens.x, lens.z, state.cameraMode === 'explore' ? 90 : 0), Boolean(exploreCam.arm));
      const needFor = (withBuildings) => {
        const off = exploreOffset(v, exploreOffsetTmp);
        let need = -1;
        // The lens itself must clear the ground at once; the rest of the line (and roofs) eases in
        for (const t of (withBuildings ? EXPLORE_GROUND_SAMPLES : [1])) {
          const x = v.target.x + off.x * t, z = v.target.z + off.z * t;
          let g = exploreSolidGroundAt(x, z) + (t >= 1 ? EXPLORE_CLEARANCE : 0.8);
          if (withBuildings) g = Math.max(g, exploreBuildingHeightAt(blds, x, z) + (t >= 1 ? 1.2 : 0.3));
          need = Math.max(need, (g - v.target.y) / (v.dist * t));
        }
        return need;
      };
      const liftFor = (withBuildings) => {
        const p0 = v.pitch;
        for (let i = 0; i < 3; i++) {
          const need = needFor(withBuildings);
          if (Math.sin(v.pitch) >= need) break;
          v.pitch = Math.min(1.5, Math.asin(exploreClamp(need, -1, 0.997)));
        }
        const l = v.pitch - p0;
        v.pitch = p0;
        return Math.max(0, l);
      };
      const liftGround = liftFor(false);
      v.pitch = c.pitch + liftGround;
      const liftBld = liftFor(true);
      // Up over the ground at once (never under it), back down gently
      adj.lift = liftGround >= adj.lift ? liftGround : adj.lift + (liftGround - adj.lift) * (1 - Math.exp(-4 * dt));
      // Over a roof quickly but smoothly, back down gently
      // (in and near the Workshop at most EXPLORE_ARM_SPEED a second at the lens: it swung up 2 u a frame there)
      const bldStep = (liftBld - adj.bld) * (1 - Math.exp(-(liftBld > adj.bld ? 10 : 3) * dt));
      // (flown never quicker than a slow nod, and together with the rise no more than the glide)
      const bldMost = state.cameraMode === 'explore' ? Math.min(adj.flown ? 1.3 : 4, Math.max(3, Math.max(EXPLORE_GLIDE, c.dist) - adj.riseBy) / Math.max(1, c.dist)) * dt
        : exploreArmHere(c.target.x, c.target.z) ? EXPLORE_ARM_SPEED * dt / Math.max(1, c.dist) : Infinity;
      adj.bld += Math.max(-bldMost, Math.min(bldMost, bldStep));
      const shown = { target: v.target, yaw: c.yaw, pitch: Math.min(1.5, c.pitch + adj.lift + adj.bld), dist: c.dist };
      // In LA, never let a building/skyscraper block the line of sight to Kelo in Follow mode
      let laPullTarget = 1;
      if (state.cameraMode === 'follow' && typeof laCamBuildingBoxes === 'function' && typeof laInLaArea === 'function' && laInLaArea(shown.target.x, shown.target.z)) {
        const off = exploreOffset(shown, exploreOffsetTmp), boxes = laCamBuildingBoxes();
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i], minX = b.x - b.hw - 0.9, maxX = b.x + b.hw + 0.9, minZ = b.z - b.hd - 0.9, maxZ = b.z + b.hd + 0.9;
          if (shown.target.x > minX && shown.target.x < maxX && shown.target.z > minZ && shown.target.z < maxZ) continue;
          const T = exploreClipT;
          T.t0 = 0; T.t1 = 1;
          if (exploreClip(-off.x, shown.target.x - minX) && exploreClip(off.x, maxX - shown.target.x) && exploreClip(-off.z, shown.target.z - minZ) && exploreClip(off.z, maxZ - shown.target.z) && T.t0 > 0.04 && T.t0 < 1) {
            const t0 = T.t0;
            if (shown.target.y + off.y * t0 < b.roof + 0.8) laPullTarget = Math.min(laPullTarget, Math.max(4.5 / Math.max(4.5, shown.dist), t0 - 0.03));
          }
        }
      }
      adj.laPull = adj.laPull ?? 1;
      adj.laPull = laPullTarget < adj.laPull ? laPullTarget : adj.laPull + (laPullTarget - adj.laPull) * (1 - Math.exp(-5 * dt));
      shown.dist = Math.max(4.5, shown.dist * adj.laPull);
      // The hard rule under the smooth ones: the lens is never inside a building (exploreHardPull)
      // (in and near the Workshop the spring arm below keeps the lens out of its walls, so the pull is eased
      // there too, at most EXPLORE_ARM_SPEED a second: no jump in)
      // (and after it, until the lens is back where it would be without it: dropping it there jumped it 21 u)
      // (Explore flown or looked round outside goes over the roofs: the arm is for the inside. On the way to a place from in there it stayed on, crept after the view at 12 u a
      // second and hung at the Workshop's wall for good, "valley" seen from 49 u and not 82; the next flight then leapt 6 to 12 u. What it has left the lens short of is glided off)
      const roams = state.cameraMode === 'explore' && !(exploreCam.fly && exploreCam.fly.follow);
      const armHere = roams ? Boolean(adj.visit && !exploreCam.fly && exploreArmHere(shown.target.x, shown.target.z)) : exploreArmHere(shown.target.x, shown.target.z) || Boolean(exploreCam.arm && !exploreCam.arm.settled);
      const hardPull = exploreHardPull(shown, state.cameraMode === 'explore' ? adj : null);
      // (and on the flight back to him, which comes in by an open side of him: it cut 12 u at the cafe's door)
      // (and looked round or flown in Explore: it glides, no cut of 6 to 8 u in one frame)
      const hardEased = armHere || state.cameraMode === 'explore' || Boolean(exploreCam.fly && exploreCam.fly.follow);
      if (adj.hard === undefined || (hardPull < adj.hard && !hardEased)) adj.hard = hardPull;
      else if (hardPull < adj.hard) adj.hard = Math.max(hardPull, adj.hard - (armHere || exploreCam.fly && exploreCam.fly.follow ? EXPLORE_ARM_SPEED : Math.max(EXPLORE_GLIDE, shown.dist)) * dt / Math.max(1, shown.dist));
      else adj.hard += (hardPull - adj.hard) * (1 - Math.exp(-4 * dt));
      shown.dist *= adj.hard;
      // (the orbit controls keep the camera at least their minDistance out, 4: drawn in closer, that
      // would push it straight back into the wall, so their limit follows the pull)
      if (exploreCam.orbitMin === undefined) exploreCam.orbitMin = controls.minDistance;
      controls.minDistance = Math.min(exploreCam.orbitMin, shown.dist * 0.98);

      controls.target.copy(shown.target);
      camera.position.copy(shown.target).add(exploreOffset(shown, exploreOffsetTmp));
      if (armHere || !roams) adj.short = null;
      else {
        const P = exploreCam.arm && exploreCam.arm.p; if (P) adj.short = new THREE.Vector3(P.x - camera.position.x, P.y - camera.position.y, P.z - camera.position.z);
        const L = adj.short ? adj.short.length() : 0, go = Math.min(Math.max(EXPLORE_GLIDE - (exploreCam.fly ? 0 : Math.min(24, adj.riseBy)), 2 * L), 6 + 5 * L) * dt;
        if (L > go + 0.01) camera.position.add(adj.short.multiplyScalar(1 - go / L)); else adj.short = null;
      }
      if (adj.blocks && !armHere) exploreRiseHold(adj, camera.position, controls.target, dt); else adj.p = adj.e = null;
      // ...nor below the ground as drawn or the lake's surface (a hump between him and a drawn-in lens)
      const floorY = exploreSolidGroundAt(camera.position.x, camera.position.z) + EXPLORE_LENS_FLOOR;
      if (camera.position.y < floorY) camera.position.y = floorY;
      // In and near the Workshop: in front of the walls, decks, machines and pillars inside it (the spring arm)
      if (armHere) {
        if (!exploreArmBehind(shown.target, camera.position, dt)) exploreArm(exploreCam.arm || (exploreCam.arm = {}), shown.target, camera.position, dt, camera.position);
        // (flown on inside, a wall or a machine let go of it and it leapt 3 to 5 u)
        if (roams && adj.shown && exploreCam.arm && exploreCam.arm.p) { const P = exploreCam.arm.p, x = camera.position.x - adj.shown.x, y = camera.position.y - adj.shown.y, z = camera.position.z - adj.shown.z, L = Math.hypot(x, y, z), most = EXPLORE_GLIDE * dt + adj.way;
          if (L > most) { camera.position.copy(adj.shown); camera.position.x += x / L * most; camera.position.y += y / L * most; camera.position.z += z / L * most; P.x = camera.position.x; P.y = camera.position.y; P.z = camera.position.z; } }
        controls.minDistance = Math.min(controls.minDistance, camera.position.distanceTo(shown.target) * 0.98);
      } else exploreCam.arm = null;
      if (!adj.shown) adj.shown = new THREE.Vector3(); adj.shown.copy(camera.position);
      exploreCam.driving = true;

      // Optional: drift back to Kelo-1 after a while with nobody touching anything
      if (exploreCam.prefs.autoReturn && state.cameraMode === 'explore' && !exploreCam.fly
        && !(typeof indoorTrip !== 'undefined' && indoorTrip.active)
        && Date.now() - exploreCam.lastInput > EXPLORE_IDLE_MS && !document.getElementById('keloViewer')
        && !document.body.classList.contains('menu-open')) {
        exploreFlyToKelo();
      }
      return true;
    }

// Camera against buildings. Each building footprint (a box in worldObstacles) gets its roof height
// measured with rays straight down at its middle and four points toward its corners: one ray down the
// middle missed buildings that are open or low there (a roof read as 2.8 on a 6 m building let the
// camera into it). The highest wins. The rays meet only the building's own meshes (exploreRoofScan keeps
// a list of what stands where): against the whole scene one ray took 17-34 ms, nearly all of it spent on
// the ground and the roads, and every arriving model threw every roof away (13.7 s of freezes after a load).
// A changed building (its real model arrived, a build stage was drawn) is measured again, and its old
// height counts until the new one is known. All of it together stays inside EXPLORE_ROOF_MS a frame.
let exploreRoofs = new WeakMap();        // box -> its roof height (world y)
const exploreRoofWork = new WeakMap();   // box -> the measurement under way { k: rays cast, h: highest so far, meshes }
const exploreRoofDirty = new Set();      // boxes whose building changed since they were measured
const exploreRoofRay = new THREE.Raycaster();
const EXPLORE_ROOF_SPOTS = [[0, 0], [0.6, 0.6], [-0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]];
const EXPLORE_ROOF_CAP = 24;     // (a tree over a building reads no taller than this)
const EXPLORE_ROOF_MS = 2;       // the most time a frame gives to roofs
const EXPLORE_ROOF_SCAN_MS = 0.3;  // of which looking for changed buildings
const EXPLORE_ROOF_LAND = 80;    // a mesh reaching further than this from its middle is land, a road or a forest
const EXPLORE_ROOF_REST_MS = 3000; // a building that keeps changing is measured again at most this often
let exploreRoofUntil = 0;        // this frame's roof time ends here (performance.now())
let exploreRoofFrameAt = -1e9;
// One part of the scene (a child of it): its solid meshes as circles on the plan, and what it looked like then
const exploreRoofIndex = { parts: new Map(), i: 0, pass: 0, ready: false };
const exploreRoofPoint = new THREE.Vector3();

// A new frame's time for roofs (exploreCameraUpdate; a camera that does not run it, like Eyes, gets its own)
function exploreRoofFrame(force) {
      const now = performance.now();
      if (!force && now - exploreRoofFrameAt < 12) return;
      if (!force && typeof frameFull === 'function' && frameFull('roofs')) { exploreRoofUntil = now; return; }   // (js/scene.js)
      exploreRoofFrameAt = now;
      exploreRoofUntil = now + EXPLORE_ROOF_MS;
      exploreRoofScan(now + EXPLORE_ROOF_SCAN_MS);
    }

// What a part of the scene is made of, as one number: it changes when a mesh comes, goes or is replaced
function exploreRoofSign(part) {
      let n = 0, sum = 0;
      part.traverse(o => { if (o.isMesh) { n++; sum = (sum * 31 + o.id * 7 + (o.geometry ? o.geometry.id || 0 : 0) + (o.isInstancedMesh ? o.count : 0)) % 1000000007; } });
      const m = part.matrixWorld.elements;
      return { made: n + '|' + sum, at: `${m[0].toFixed(2)},${m[2].toFixed(2)},${m[12].toFixed(1)},${m[13].toFixed(1)},${m[14].toFixed(1)}` };
    }

function exploreRoofPart(part, sign) {
      const rec = { made: sign.made, at: sign.at, moves: 0, dirtyAt: -1e9, changed: [], pass: 0, meshes: [], x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
      if (part.updateWorldMatrix) part.updateWorldMatrix(true, true);   // (added since the last drawn frame: not placed yet)
      part.traverse(o => {
        if (!o.isMesh || o.isSkinnedMesh || o === terrainGroundMesh || !o.geometry || o.userData.keloStandIn) return;
        const holder = o.isInstancedMesh ? o : o.geometry;
        if (!holder.boundingSphere) holder.computeBoundingSphere();
        const s = holder.boundingSphere;
        if (!s || !(s.radius >= 0)) return;
        const c = exploreRoofPoint.copy(s.center).applyMatrix4(o.matrixWorld);
        const r = s.radius * o.matrixWorld.getMaxScaleOnAxis();
        if (r > EXPLORE_ROOF_LAND) return;
        rec.meshes.push({ o, g: o.geometry.id, x: c.x, z: c.z, r });
        rec.x0 = Math.min(rec.x0, c.x - r); rec.x1 = Math.max(rec.x1, c.x + r);
        rec.z0 = Math.min(rec.z0, c.z - r); rec.z1 = Math.max(rec.z1, c.z + r);
      });
      return rec;
    }

// The meshes that came, went, were moved or were replaced between two looks at a part
function exploreRoofDiff(old, rec) {
      const key = m => m.o.id + '|' + m.g + '|' + m.x.toFixed(1) + ',' + m.z.toFixed(1) + '|' + m.r.toFixed(1);
      const a = new Set(old ? old.meshes.map(key) : []), b = new Set(rec ? rec.meshes.map(key) : []);
      return [...(old ? old.meshes.filter(m => !b.has(key(m))) : []), ...(rec ? rec.meshes.filter(m => !a.has(key(m))) : [])];
    }

// The boxes those meshes stand over are to be measured again (their old heights stay meanwhile)
function exploreRoofChanged(meshes) {
      if (!meshes.length) return;
      // (the box round all of them first: every wall in the valley asked every one of a thousand meshes, 20 ms)
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const m of meshes) { if (m.x - m.r < x0) x0 = m.x - m.r; if (m.x + m.r > x1) x1 = m.x + m.r; if (m.z - m.r < z0) z0 = m.z - m.r; if (m.z + m.r > z1) z1 = m.z + m.r; }
      for (const b of exploreWallBoxes()) {
        if (b.hw === undefined || (!exploreRoofs.has(b) && !exploreRoofWork.has(b))) continue;
        const R = Math.hypot(b.hw, b.hd) * 0.6 + 0.01;
        if (b.x + R < x0 || b.x - R > x1 || b.z + R < z0 || b.z - R > z1) continue;
        if (!meshes.some(m => { const dx = m.x - b.x, dz = m.z - b.z, r = m.r + R; return dx * dx + dz * dz <= r * r; })) continue;
        exploreRoofWork.delete(b);
        exploreRoofDirty.add(b);
      }
    }

// Looks at the scene's parts in turn, a few a frame: new and changed ones get their list made anew.
// Something that moves about (a car, a companion) is no roof.
function exploreRoofScan(until) {
      const I = exploreRoofIndex, kids = typeof scene !== 'undefined' && scene && scene.children;
      if (!kids || !kids.length) return;
      const now = performance.now();
      for (let n = kids.length; n > 0; n--) {
        if (I.i >= kids.length) {
          for (const [part, rec] of I.parts) if (rec.pass !== I.pass) { I.parts.delete(part); if (rec.moves < 3) exploreRoofChanged(rec.meshes); }
          I.i = 0; I.pass++; I.ready = true;
        }
        const part = kids[I.i++];
        // (js/chunks.js draws far buildings as merged copies; the buildings themselves are still in the scene)
        if (typeof part.traverse !== 'function' || part.name === 'chunkProxies') continue;
        const old = I.parts.get(part), sign = exploreRoofSign(part);
        if (!old || old.made !== sign.made || old.at !== sign.at) {
          const rec = exploreRoofPart(part, sign);
          rec.pass = I.pass;
          if (old) { rec.moves = old.moves + (old.at !== sign.at ? 1 : 0); rec.dirtyAt = old.dirtyAt; }
          if (rec.moves < 3) rec.changed = (old ? old.changed : []).concat(exploreRoofDiff(old, rec).map(({ x, z, r }) => ({ x, z, r })));   // (where they stood is enough: the things themselves may be gone)
          I.parts.set(part, rec);
        }
        const rec = I.parts.get(part);
        rec.pass = I.pass;
        if (rec.changed.length && now - rec.dirtyAt >= EXPLORE_ROOF_REST_MS) { rec.dirtyAt = now; exploreRoofChanged(rec.changed); rec.changed = []; }
        if (performance.now() >= until) break;
      }
    }

// A whole city was thrown away (js/shaderwarm.js shaderWarmForget): its lists held it until the next full round
function exploreRoofForget(...roots) {
      for (const part of roots) { const rec = exploreRoofIndex.parts.get(part); if (rec) { exploreRoofIndex.parts.delete(part); if (rec.moves < 3) exploreRoofChanged(rec.meshes); } }
    }

// The meshes standing over a box
function exploreRoofMeshes(b) {
      const R = Math.hypot(b.hw || 0, b.hd || 0) * 0.6 + 0.01, out = [];
      for (const rec of exploreRoofIndex.parts.values()) {
        if (rec.moves >= 3 || rec.x0 > b.x + R || rec.x1 < b.x - R || rec.z0 > b.z + R || rec.z1 < b.z - R) continue;
        for (const m of rec.meshes) if (Math.hypot(m.x - b.x, m.z - b.z) <= m.r + R) out.push(m);
      }
      return out;
    }

// Measures a box as far as this frame's time goes: its height when done, null while it is not
function exploreRoofMeasure(b) {
      if (!exploreRoofIndex.ready) return null;
      const ground = getAnalyticalGroundHeight(b.x, b.z);
      let w = exploreRoofWork.get(b);
      if (!w) { w = { k: 0, m: 0, h: ground + 3, meshes: exploreRoofMeshes(b) }; exploreRoofWork.set(b, w); }   // walls at least this high
      const spots = b.hw === undefined ? 1 : EXPLORE_ROOF_SPOTS.length;
      const cs = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0);
      for (; w.k < spots; w.k++, w.m = 0) {
        const [u, v] = EXPLORE_ROOF_SPOTS[w.k];
        const lx = u * (b.hw || 0), lz = v * (b.hd || 0);
        // (box local to world: the inverse of obstacleProbe's turn)
        const x = b.x + lx * cs + lz * sn, z = b.z - lx * sn + lz * cs;
        exploreRoofRay.set(exploreRoofRay.ray.origin.set(x, ground + 40, z), exploreRoofRay.ray.direction.set(0, -1, 0));
        exploreRoofRay.camera = camera;
        exploreRoofRay.far = 41;
        while (w.m < w.meshes.length) {
          const m = w.meshes[w.m];
          if (Math.hypot(m.x - x, m.z - z) > m.r + 0.01) { w.m++; continue; }
          if (performance.now() >= exploreRoofUntil) return null;
          w.m++;
          const mat = m.o.material;
          if (mat && mat.transparent && mat.opacity < 0.5) continue;
          try {
            const hit = exploreRoofRay.intersectObject(m.o, false)[0];
            if (hit && hit.point.y > ground + 0.5) w.h = Math.max(w.h, Math.min(ground + EXPLORE_ROOF_CAP, hit.point.y));
          } catch (e) {}
        }
      }
      exploreRoofWork.delete(b);
      exploreRoofDirty.delete(b);
      exploreRoofs.set(b, w.h);
      return w.h;
    }

// A box's roof height; null while it was never measured. A known one is given at once, also while it is
// being measured again.
function exploreRoofOf(b) {
      const h0 = exploreRoofs.get(b);
      if (h0 !== undefined) return h0;
      exploreRoofFrame(false);
      return exploreRoofMeasure(b);
    }

// The changed boxes, with what is left of this frame's time
function exploreRoofCatchUp() {
      if (!exploreRoofDirty.size || performance.now() >= exploreRoofUntil) return;
      const boxes = new Set(exploreWallBoxes());
      for (const b of exploreRoofDirty) {
        if (!boxes.has(b)) { exploreRoofDirty.delete(b); continue; }
        if (exploreRoofMeasure(b) === null) return;
      }
    }

// Building boxes near the camera, with their roof heights (measured a few per frame ahead of time,
// so a roof is known before the camera gets there). A box that holds what the camera looks at (an
// indoor trip) is left out.
const EXPLORE_BLD_SOFT = 5;      // the lift ramps up over this many units outside a wall
function exploreNearBuildings(target, dist) {
      exploreRoofFrame(true);
      const out = [];
      const boxes = exploreWallBoxes();
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.hw === undefined) continue;
        const d = Math.hypot(b.x - target.x, b.z - target.z);
        if (d > 140) continue;
        // (every box gets its roof measured ahead, for the hard rule; only the bigger ones lift the camera)
        const roof = exploreRoofOf(b);
        if (Math.min(b.hw, b.hd) < 0.9) continue;
        if (d > dist + b.r + EXPLORE_BLD_SOFT + 1 || roof === null) continue;
        const cs = Math.cos(b.rot || 0), sn = Math.sin(b.rot || 0);
        const lx = target.x - b.x, lz = target.z - b.z;
        if (Math.abs(lx * cs - lz * sn) < b.hw + 0.35 && Math.abs(lx * sn + lz * cs) < b.hd + 0.35) continue;
        out.push({ b, cs, sn, roof });
      }
      exploreRoofCatchUp();
      return out;
    }

// How high the buildings stand at a point: the roof inside a footprint, easing to nothing a few
// units outside it (so the camera's lift has no sudden steps)
function exploreBuildingHeightAt(blds, x, z) {
      let h = -99;
      for (let i = 0; i < blds.length; i++) {
        const { b, cs, sn, roof } = blds[i];
        const lx = x - b.x, lz = z - b.z;
        const ox = Math.abs(lx * cs - lz * sn) - b.hw, oz = Math.abs(lx * sn + lz * cs) - b.hd;
        const out = Math.hypot(Math.max(0, ox), Math.max(0, oz));
        if (out >= EXPLORE_BLD_SOFT) continue;
        const u = out / EXPLORE_BLD_SOFT, f = 1 - u * u * (3 - 2 * u);
        const ground = getAnalyticalGroundHeight(b.x, b.z);
        h = Math.max(h, ground + (roof - ground) * f);
      }
      return h;
    }

// The camera against walls, as a hard rule (AAA criterion 3). The lift over roofs above is eased, so
// for a moment (an orbit swinging the lens round a corner, a flight, Follow turning with him) the lens
// could still be inside a building. Here the line from what the camera looks at to the lens is
// checked against every building box near it (the valley's obstacle boxes up to their roofs, and Los
// Angeles's blocks): where it enters one below the roof, the lens is drawn in to just in front of that
// wall at once, and lets go gently (exploreCameraUpdate). Returns the share of the distance allowed.
const EXPLORE_WALL_ROOM = 0.45;  // the lens stays this far off a wall or roof (the near plane is 0.25)
const EXPLORE_LENS_FLOOR = 0.35; // and this far above the drawn ground or the water
const EXPLORE_MIN_PULL_DIST = 0.1;  // (right up to what it looks at, rather than into a wall)
const exploreHardOff = new THREE.Vector3();
const exploreHard = { t0: 0, t1: 1 };
// (the part of the line's 0..1 inside one slab of a box, narrowing exploreHard.t0..t1)
function exploreHardSlab(p0, d, h) {
      const H = exploreHard;
      if (Math.abs(d) < 1e-9) return Math.abs(p0) < h;
      let a = (-h - p0) / d, b = (h - p0) / d;
      if (a > b) { const x = a; a = b; b = x; }
      if (a > H.t0) H.t0 = a;
      if (b < H.t1) H.t1 = b;
      return H.t0 <= H.t1;
    }

// One box: the share of the line T -> T + off where it first comes within EXPLORE_WALL_ROOM of the
// box below its roof (1: it never does)
function exploreHardEntry(T, off, dist, b, la) {
      const rot = la ? 0 : (b.rot || 0), cs = Math.cos(rot), sn = Math.sin(rot);
      const lx0 = (T.x - b.x) * cs - (T.z - b.z) * sn, lz0 = (T.x - b.x) * sn + (T.z - b.z) * cs;
      const dlx = off.x * cs - off.z * sn, dlz = off.x * sn + off.z * cs;
      const R = EXPLORE_WALL_ROOM;
      // the line must cross the box in plan before its roof is asked for
      if (Math.min(lx0, lx0 + dlx) >= b.hw + R || Math.max(lx0, lx0 + dlx) <= -(b.hw + R)) return 1;
      if (Math.min(lz0, lz0 + dlz) >= b.hd + R || Math.max(lz0, lz0 + dlz) <= -(b.hd + R)) return 1;
      let roof;
      if (la) roof = b.roof;
      else {
        // (a roof not measured yet is measured now, as far as the frame's time goes; until then it counts as tall as
        // the tallest building, so the rule errs on the safe side)
        roof = exploreRoofOf(b);
        if (roof === null || roof === undefined) roof = getAnalyticalGroundHeight(b.x, b.z) + 16;
      }
      // what the camera looks at inside the box: a visit (an indoor trip), not a wall in the way
      if (Math.abs(lx0) < b.hw && Math.abs(lz0) < b.hd && T.y < roof) return 1;
      // (he stands closer to the wall than the room: measured from the wall itself, less the room)
      const room = Math.abs(lx0) < b.hw + R && Math.abs(lz0) < b.hd + R && T.y < roof + R ? 0 : R;
      const H = exploreHard;
      H.t0 = 0; H.t1 = 1;
      if (!exploreHardSlab(lx0, dlx, b.hw + room) || !exploreHardSlab(lz0, dlz, b.hd + room)) return 1;
      // The lens is above what it looks at, so the line rises: below the roof from the start up to tr
      const top = roof + room;
      const tr = off.y > 1e-9 ? (top - T.y) / off.y : (T.y < top ? Infinity : -Infinity);
      if (tr <= H.t0) return 1;
      return Math.max(0, H.t0 - (room > 0 ? 0 : R / Math.max(1e-6, dist)));
    }

// The share of the straight move from a to b that stays clear of building boxes (1: all of it), for
// views that are not an orbit (Eyes: his eyes against a wall, the glide in from the last view)
const exploreHardA = new THREE.Vector3(), exploreHardB = new THREE.Vector3();
function exploreClearShare(a, b) {
      const off = exploreHardB.subVectors(b, a), d = off.length();
      if (d < 1e-6) return 1;
      // (exploreHardEntry treats the line as rising from its start; a falling one is checked the other way)
      if (off.y < 0) return exploreClearShare(b, a) >= 1 ? 1 : 0;
      return exploreLineShare(exploreHardA.copy(a), off, d);
    }

// The colliders the camera keeps out of: ONE accessor, so the model-bounds colliders (world-integrity)
// replace the obstacle boxes here and nowhere else. Boxes are { x, z, hw, hd, rot } in the valley.
// (kept while the list is the same one, as long and of the same version: it is asked every frame, and most of the list are circles)
let exploreBoxesKept = { from: null, n: -1, ver: -1, frame: 0, list: [] };
function exploreWallBoxes() {
      if (typeof worldObstacles === 'undefined') return [];
      const K = exploreBoxesKept, ver = typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0;
      if (K.from !== worldObstacles || K.n !== worldObstacles.length || K.ver !== ver || ++K.frame > 60) exploreBoxesKept = { from: worldObstacles, n: worldObstacles.length, ver, frame: 0, list: worldObstacles.filter(o => o.hw !== undefined && !o.low) };
      return exploreBoxesKept.list;
    }

function explorePassed(pass, o) {
      const by = !pass.passed.has(o) && (pass.held.has(o) || !pass.flown);
      (by ? pass.heldNow : pass.passedNow).add(o); return !by;
    }

// The share of the line T -> T + off (length dist) clear of every wall box near it
// (pass: a box that comes on to the line while the view is flown is one it has gone through, no wall in front, until the line is clear of it; one that drew the lens in before goes on)
function exploreLineShare(T, off, dist, pass) {
      const reach = dist + EXPLORE_WALL_ROOM;
      let f = 1;
      const boxes = exploreWallBoxes();
      for (let i = 0; i < boxes.length; i++) {
        const o = boxes[i];
        if (o.hw === undefined || !(o.hw > 0) || !(o.hd > 0)) continue;
        if (Math.abs(o.x - T.x) > reach + o.hw + o.hd || Math.abs(o.z - T.z) > reach + o.hw + o.hd) continue;
        const e = exploreHardEntry(T, off, dist, o, false);
        if (pass && e < 1 && explorePassed(pass, o)) continue;
        if (e < f) f = e;
      }
      if (typeof laCamBuildingBoxes === 'function' && typeof laInLaArea === 'function' && laInLaArea(T.x, T.z)) {
        const la = laCamBuildingBoxes();
        for (let i = 0; i < la.length; i++) {
          const o = la[i];
          if (Math.abs(o.x - T.x) > reach + o.hw + o.hd || Math.abs(o.z - T.z) > reach + o.hw + o.hd) continue;
          const e = exploreHardEntry(T, off, dist, o, true);
          if (pass && e < 1 && explorePassed(pass, o)) continue;
          if (e < f) f = e;
        }
      }
      return f;
    }

function exploreHardPull(shown, R) {
      const pass = R ? { flown: R.flown || Boolean(exploreCam.fly && !exploreCam.fly.follow), passed: R.passed || new Set(), held: R.held || new Set(), passedNow: new Set(), heldNow: new Set() } : null;
      const f = exploreLineShare(shown.target, exploreOffset(shown, exploreHardOff), shown.dist, pass);
      if (R) { R.passed = pass ? pass.passedNow : null; R.held = pass ? pass.heldNow : null; }
      return Math.max(Math.min(1, EXPLORE_MIN_PULL_DIST / Math.max(1e-6, shown.dist)), f);
    }

// --- Flown over buildings (Explore) ---------------------------------------------------------------
// Away from the Workshop the lens stood in front of a building in ONE frame as soon as the view had gone through it (6 to 8 u), and was inside it until then.
// Flown (keys, joystick, a dragged map) the whole view now rises over what lies in its way, looking the same way, and comes down behind it; a building it has
// passed is no longer a wall in front of it. Walls that touch are one building (a hall is three thin boxes: between them is its room)
const EXPLORE_RISE = 40;        // the most it rises in a second
const EXPLORE_RISE_ROOM = 1.5;  // above the roof
const EXPLORE_RISE_SIDE = 1;    // and risen this far before the wall
const EXPLORE_GLIDE = 30;       // the most the lens moves on its own in a second (drawn in to a wall, tipped up over a roof, catching up)
let exploreBlocksKept = { from: null, n: -1, ver: -1, at: -1e9, list: [] };
// The Workshop's own buildings, whole: their doors are so wide that their walls do not touch
function exploreShops() {
      return [typeof WORKSHOP_SITE !== 'undefined' && WORKSHOP_SITE, typeof WORKSHOP_HANGAR !== 'undefined' && WORKSHOP_HANGAR, typeof NORTH_BUILDING !== 'undefined' && NORTH_BUILDING, typeof NORTH_HANGAR !== 'undefined' && NORTH_HANGAR]
        .filter(Boolean).map(s => ({ x: s.x, z: s.z, hw: s.w / 2, hd: s.d / 2, rot: 0, parts: [] }));
    }
function exploreJoinWalls(boxes, shops = []) {
      const out = shops.slice(), thin = [];
      for (const b of boxes) {
        const of = shops.find(s => Math.abs(b.x - s.x) < s.hw + 0.6 && Math.abs(b.z - s.z) < s.hd + 0.6);
        if (of) { of.parts.push(b); continue; }
        if (!(b.hw > 0) || !(b.hd > 0) || Math.max(b.hw, b.hd) < 1.5) continue;
        if (Math.min(b.hw, b.hd) >= 0.9) { out.push({ x: b.x, z: b.z, hw: b.hw, hd: b.hd, rot: b.rot || 0, parts: [b] }); continue; }
        const c = Math.abs(Math.cos(b.rot || 0)), n = Math.abs(Math.sin(b.rot || 0)), w = b.hw * c + b.hd * n, d = b.hw * n + b.hd * c;
        thin.push({ b, x0: b.x - w, x1: b.x + w, z0: b.z - d, z1: b.z + d, seen: false });
      }
      for (const t of thin) {
        if (t.seen) continue;
        t.seen = true; const set = [t]; let x0 = t.x0, x1 = t.x1, z0 = t.z0, z1 = t.z1;
        for (let i = 0; i < set.length; i++) for (const o of thin) if (!o.seen && o.x0 < set[i].x1 + 0.8 && o.x1 > set[i].x0 - 0.8 && o.z0 < set[i].z1 + 0.8 && o.z1 > set[i].z0 - 0.8) { o.seen = true; set.push(o); x0 = Math.min(x0, o.x0); x1 = Math.max(x1, o.x1); z0 = Math.min(z0, o.z0); z1 = Math.max(z1, o.z1); }
        // (a wall alone, or so long a row that it is a yard's wall and no building: each by itself)
        if (set.length > 1 && x1 - x0 < 70 && z1 - z0 < 70) out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, rot: 0, parts: set.map(q => q.b) });
        else for (const { b } of set) out.push({ x: b.x, z: b.z, hw: b.hw, hd: b.hd, rot: b.rot || 0, parts: [b] });
      }
      return out;
    }
function exploreBlocks() {
      const boxes = exploreWallBoxes(), K = exploreBlocksKept, now = performance.now(), ver = typeof obstacleVersion !== 'undefined' ? obstacleVersion : 0;
      if (K.from !== worldObstacles || K.n !== boxes.length || K.ver !== ver && now - K.at > 1000 || now - K.at > 10000) exploreBlocksKept = { from: worldObstacles, n: boxes.length, ver, at: now, list: exploreJoinWalls(boxes, exploreShops()) };
      return exploreBlocksKept.list;
    }
// (null: not measured yet, or too low to be in the way)
function exploreBlockRoof(b) {
      if (b.roof !== undefined) return b.roof;
      let h = null; for (const p of b.parts) { const r = exploreRoofOf(p); if (r !== null && r !== undefined && (h === null || r > h)) h = r; }
      return h !== null && h - getAnalyticalGroundHeight(b.x, b.z) > 2 ? h : null;
    }
// Within `side` of a building in plan?
function exploreOverBlock(b, x, z, side) {
      const c = Math.cos(b.rot || 0), n = Math.sin(b.rot || 0), dx = x - b.x, dz = z - b.z;
      return Math.abs(dx * c - dz * n) < b.hw + side && Math.abs(dx * n + dz * c) < b.hd + side;
    }
// The buildings within reach of a place
function exploreBlocksNear(x, z, reach) {
      const out = [], la = typeof laInLaArea === 'function' && typeof laCamBuildingBoxes === 'function' && laInLaArea(x, z);
      for (const L of la ? [exploreBlocks(), laCamBuildingBoxes()] : [exploreBlocks()]) for (const b of L) {
        if (Math.abs(b.x - x) > reach + b.hw + b.hd || Math.abs(b.z - z) > reach + b.hw + b.hd) continue;
        out.push(b);
      }
      return out;
    }
// Does a box belong to the house he looks round in? (the farm's stand under two: the house's and its yard's or porch's)
function exploreOfVisit(V, b) { return Boolean(V) && (b === V || Boolean(V.parts && V.parts.includes(b)) || exploreOverBlock(V, b.x, b.z, 0.5) || exploreOverBlock(b, V.x, V.z, 0)); }
// How far the view has to rise: p the lens as it would be, v its way over the ground a second, blocks [{ b, roof }]
function exploreRiseWant(p, v, blocks, visit) {
      const sp = Math.hypot(v.x, v.z); let want = 0;
      for (const { b, roof } of blocks) {
        const need = roof + EXPLORE_RISE_ROOM - p.y;
        if (need <= want || exploreOfVisit(visit, b)) continue;
        if (!exploreOverBlock(b, p.x, p.z, EXPLORE_RISE_SIDE)) {
          if (sp < 0.5) continue;
          const far = sp * (need / EXPLORE_RISE * 1.15 + 0.45), c = Math.cos(b.rot || 0), n = Math.sin(b.rot || 0), dx = p.x - b.x, dz = p.z - b.z, ux = v.x / sp * far, uz = v.z / sp * far;
          const H = exploreHard; H.t0 = 0; H.t1 = 1;
          if (!exploreHardSlab(dx * c - dz * n, ux * c - uz * n, b.hw + EXPLORE_RISE_SIDE) || !exploreHardSlab(dx * n + dz * c, ux * n + uz * c, b.hd + EXPLORE_RISE_SIDE)) continue;
        }
        want = need;
      }
      // the rail bridge, a bank 184 u long with walls on it: no building, its road is asked for
      if (typeof railBridgeRawSurfaceAt === 'function') {
        const ux = sp > 0.5 ? v.x / sp : 0, uz = sp > 0.5 ? v.z / sp : 0;
        for (let far = 0; far <= sp * 0.7; far += 1) { const y = railBridgeRawSurfaceAt(p.x + ux * far, p.z + uz * far); if (y !== null) want = Math.max(want, y + RAIL_BRIDGE_WALL_H + 1 - p.y); if (sp <= 0.5) break; }
      }
      return want;
    }
// Once a frame: R (exploreCam.adj) keeps how far it has risen, what it flies and the building it looks round in. Returns the rise
function exploreRiseStep(R, p, T, dt, near, arm) {
      const V = R.v || (R.v = { x: 0, z: 0, tx: T.x, tz: T.z }), flown = state.cameraMode === 'explore' && !exploreCam.fly, k = 1 - Math.exp(-12 * dt);
      const vx = dt > 0 ? (T.x - V.tx) / dt : 0, vz = dt > 0 ? (T.z - V.tz) / dt : 0, put = !flown || !R.was || Math.hypot(vx, vz) > 400;   // (put down somewhere else, or on a flight to a place, is not flown)
      R.way = Math.hypot(vx, vz) > 400 ? 0 : Math.hypot(vx, vz) * dt;
      if (put) V.x = V.z = 0; else { V.x += (vx - V.x) * k; V.z += (vz - V.z) * k; } V.tx = T.x; V.tz = T.z;
      R.flown = flown && Math.hypot(V.x, V.z) > 0.5;
      let want = 0;
      if (flown) {
        const blocks = []; for (const b of near) { const roof = exploreBlockRoof(b); if (roof !== null) blocks.push({ b, roof }); }
        R.blocks = blocks;
        // looked into from the start, or zoomed into: he looks round in it until the lens is out of it again
        const at = R.was && R.shown || p;   // (the lens as it was shown: the arm holds it at a wall, zoomed out)
        // (on the way in by zooming, below: it counts from when the lens is in; zoomed out again or looked away before that he stays outside)
        if (R.enter && exploreOverBlock(R.enter, at.x, at.z, -0.3) && at.y < exploreBlockRoof(R.enter)) R.enter = null;
        else if (R.enter && (exploreCam.goal.dist > 7.5 || !exploreOverBlock(R.enter, T.x, T.z, 0))) R.enter = R.visit = null;
        if (R.visit && !R.enter && !exploreOverBlock(R.visit, at.x, at.z, EXPLORE_RISE_SIDE + 0.2)) R.visit = null;   // (well clear of its wall: it was sent up over the roof it had just come out from under)
        if (!R.visit && !(R.rise > 0.3) && (!R.was || !R.flown)) { const q = blocks.find(q => at.y < q.roof && exploreOverBlock(q.b, at.x, at.z, 0)); if (q) R.visit = q.b; }
        // the way in from outside: stopped before a house with what he looks at in it, and zoomed in close. Flown on from there the view stays in the room
        if (!R.visit && !R.flown && !(R.rise > 0.3) && exploreCam.goal.dist < 6 && performance.now() - (exploreCam.zoomedIn || -1e9) < 300) { const q = blocks.find(q => exploreOverBlock(q.b, T.x, T.z, 0)); if (q) { R.visit = R.enter = q.b; } }
        // (turned on the spot over a house he is tipped up or drawn in, as ever; only what was flown over it stays up there. Inside, the arm has the lens)
        if (!arm && (R.flown || R.rise > 0.3)) want = exploreRiseWant(p, V, blocks, R.visit);
      } else { R.visit = R.enter = null; R.blocks = null; }
      R.was = flown;
      const rise = R.rise || 0, by = (want - rise) * (1 - Math.exp(-(want > rise ? 9 : 2.5) * dt));
      R.rise = Math.max(0, rise + Math.max(-EXPLORE_GLIDE * 0.6 * dt, Math.min(EXPLORE_RISE * dt, by)));
      R.riseBy = dt > 0 ? Math.abs(R.rise - rise) / dt : 0;   // (what it tips up at the same time is so much less)
      if (R.rise < 0.002 && !want) R.rise = 0;
      return R.rise;
    }
// Not risen far enough yet: it waits before the wall, at most this far behind, and glides after. out: where the lens belongs, and where it goes. T: what it looks at goes along
const EXPLORE_RISE_LAG = 12, exploreRiseLens = new THREE.Vector3();
function exploreRiseHold(R, out, T, dt) {
      const e = R.e || (R.e = { x: 0, z: 0 }), l = Math.hypot(e.x, e.z), P = R.p;
      if (l > 0) { const go = Math.min(l, Math.min(R.riseBy > 10 ? 3 : EXPLORE_GLIDE, 6 + 5 * l) * dt); e.x -= e.x / l * go; e.z -= e.z / l * go; }
      else e.x = e.z = 0;
      let x = out.x + e.x, z = out.z + e.z;
      const inside = (X, Y, Z) => R.blocks.some(q => !exploreOfVisit(R.visit, q.b) && Y < q.roof + 0.4 && exploreOverBlock(q.b, X, Z, EXPLORE_WALL_ROOM));
      if (R.flown && P && R.blocks && inside(x, out.y, z) && !inside(P.x, out.y, P.z) && Math.hypot(P.x - out.x, P.z - out.z) < EXPLORE_RISE_LAG) { x = P.x; z = P.z; e.x = x - out.x; e.z = z - out.z; }
      R.p = { x, z };
      if (!e.x && !e.z) return;
      out.x = x; out.z = z; T.x += e.x; T.z += e.z;
    }

// --- The spring arm (in and near the Workshop) ---------------------------------------------------
// The building boxes above know nothing of what is inside a building: walls between rooms, the decks,
// the machines, the pillars. While he works in the Workshop the lens is drawn in along its line to what
// it looks at, in front of the first solid mesh on that line (rays against the drawn meshes near him,
// his own body and anything faded see-through left out). The pull-in is eased, with a hard clearance
// under it that is taken at once; it lets back out gently, and the view tips up over him when it is
// drawn in close, so his hands and the work stay in the picture.
const EXPLORE_ARM_HARD = 0.35;     // the lens is never closer than this to a solid mesh (the near plane is 0.25)
const EXPLORE_ARM_KEEP = 0.5;      // moving, it keeps this much room round the lens where it can (a margin over the hard one)
const EXPLORE_ARM_SOFT = 0.6;      // the eased pull-in keeps this much more room, so the hard rule seldom acts
const EXPLORE_ARM_SPREAD = 0.3;    // the four rays round the centre line, this far off it at the lens
const EXPLORE_ARM_AHEAD = 2.0;     // and four more this far off it, seen coming: they start the eased pull-in early
const EXPLORE_ARM_SPEED = 12;      // the eased lens moves at most this fast along its line (units a second)
const EXPLORE_ARM_HOLD = 0.6;      // seconds it holds after a pull-in before it lets back out
const EXPLORE_ARM_NEAR = 2.0;      // hits closer than this to what it looks at are what he is at (the machine, a
                                   // rail, the door frame he walks through), not in the way: the lens never sits in them
const EXPLORE_ARM_MIN = EXPLORE_ARM_NEAR - EXPLORE_ARM_HARD;   // so never drawn in closer than this
const EXPLORE_ARM_LIFT_AT = 2.5;   // drawn in closer than this, the view tips up over him...
const EXPLORE_ARM_LIFT_MAX = 0.45; // ...by up to this much (radians) at the closest
const EXPLORE_ARM_IN = 14, EXPLORE_ARM_OUT = 2.5, EXPLORE_ARM_LIFT_RATE = 3;   // ease rates, per second

const EXPLORE_ARM_AXES = [{ x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }];
// (how much room round the lens, up to EXPLORE_ARM_KEEP: the nearest solid mesh in the six axis directions)
function exploreArmLensGap(cast, x, y, z) {
      const o = { x, y, z };
      let g = EXPLORE_ARM_KEEP;
      for (const d of EXPLORE_ARM_AXES) g = Math.min(g, cast(o, d, 0, g));
      return g;
    }
// Move p by (sx, sy, sz), stopping EXPLORE_ARM_KEEP short of a solid mesh and sliding along it (its face
// taken as the axis it is nearest along there: the Workshop is built square), at most three times
function exploreArmSlide(cast, p, sx, sy, sz) {
      for (let it = 0; it < 3; it++) {
        const L = Math.hypot(sx, sy, sz);
        if (L < 1e-5) return p;
        const dir = { x: sx / L, y: sy / L, z: sz / L };
        const h = cast(p, dir, 0, L + EXPLORE_ARM_KEEP);
        if (!(h < L + EXPLORE_ARM_KEEP)) { p.x += sx; p.y += sy; p.z += sz; return p; }
        const m = Math.max(0, h - EXPLORE_ARM_KEEP);
        p.x += dir.x * m; p.y += dir.y * m; p.z += dir.z * m;
        let near = Infinity, n = null;
        for (const ax of EXPLORE_ARM_AXES) {
          if (ax.x * dir.x + ax.y * dir.y + ax.z * dir.z <= 0) continue;
          const ha = cast(p, ax, 0, EXPLORE_ARM_KEEP + 0.4);
          if (ha < near) { near = ha; n = ax; }
        }
        const r = (L - m) / L;
        sx *= r; sy *= r; sz *= r;
        if (!n) return p;
        const into = sx * n.x + sy * n.y + sz * n.z;
        if (into > 0) { sx -= n.x * into; sy -= n.y * into; sz -= n.z * into; }
      }
      return p;
    }
function exploreArmLensClear(cast, x, y, z) {
      const o = { x, y, z };
      for (const d of EXPLORE_ARM_AXES) if (cast(o, d, 0, EXPLORE_ARM_HARD) < EXPLORE_ARM_HARD) return false;
      return true;
    }

// One step of the arm. arm: its state ({} at first), T: what the camera looks at, want: where the
// camera would be with nothing in the way (plain {x, y, z}), dt in seconds, cast(o, d, near, far):
// the distance along the unit direction d from o to the first solid mesh (Infinity when none).
// Writes the lens into out and returns it. arm.hard is true when the hard clearance acted this step.
function exploreArmStep(arm, T, want, dt, cast, out) {
      out = out || { x: 0, y: 0, z: 0 };
      let dx = want.x - T.x, dy = want.y - T.y, dz = want.z - T.z;
      const D = Math.hypot(dx, dy, dz);
      arm.hard = false;
      // (and it has its place from here on: an arm that began this close in went on from the middle of the map, 0, 0)
      if (!(D > EXPLORE_ARM_MIN)) { arm.p = { x: want.x, y: want.y, z: want.z }; arm.t = { x: T.x, y: T.y, z: T.z }; arm.k = 1; arm.lift = 0; arm.d = D; out.x = want.x; out.y = want.y; out.z = want.z; return out; }
      // the line, tipped up by the lift
      const h = Math.hypot(dx, dz), lift = arm.lift || 0;
      if (h > 1e-4 && lift > 0) {
        const p = Math.min(1.45, Math.atan2(dy, h) + lift), c = Math.cos(p) * D / h;
        dx *= c; dz *= c; dy = Math.sin(p) * D;
      }
      const ux = dx / D, uy = dy / D, uz = dz / D;
      // four rays round the centre line: sideways (level) and up/down across it
      let sx = -uz, sz = ux;
      const sl = Math.hypot(sx, sz) || 1;
      sx /= sl; sz /= sl;
      const vx = -sz * uy, vy = sz * ux - sx * uz, vz = sx * uy;
      const far = D + EXPLORE_ARM_HARD, S = EXPLORE_ARM_SPREAD;
      let hit = cast(T, { x: ux, y: uy, z: uz }, EXPLORE_ARM_NEAR, far), ahead = Infinity;
      // (the rays round it fan out from what it looks at, that far off the line at the lens: so they never
      // start inside the machine he stands at; a hit is counted as its distance along the line)
      const offs = [[sx, 0, sz], [-sx, 0, -sz], [vx, vy, vz], [-vx, -vy, -vz]];
      const fan = (o, off) => {
        const fx = ux * D + o[0] * off, fy = uy * D + o[1] * off, fz = uz * D + o[2] * off, fl = Math.hypot(fx, fy, fz);
        return cast(T, { x: fx / fl, y: fy / fl, z: fz / fl }, EXPLORE_ARM_NEAR, far * fl / D) * D / fl;
      };
      for (const o of offs) {
        const a = fan(o, S);
        if (a < hit) hit = a;
        const b = fan(o, EXPLORE_ARM_AHEAD);
        if (b < ahead) ahead = b;
      }
      let allowed = hit - EXPLORE_ARM_HARD;
      // and round the lens itself (a deck or a beam just over it, a wall along the line): in a step at a time
      // until nothing is within the clearance of it
      // (no clear spot on the line at all, down to the closest it comes: drawing it in would only put the lens
      // in something, so it goes back out: a shaft or a cage round him, like the car elevator's)
      let room = true;
      for (let i = 0, at = Math.min(D, allowed); i < 12; i++, at = Math.max(EXPLORE_ARM_MIN, at - 0.3)) {
        if (exploreArmLensClear(cast, T.x + ux * at, T.y + uy * at, T.z + uz * at)) { if (i) allowed = at; break; }
        if (at <= EXPLORE_ARM_MIN) { room = false; break; }
      }
      // (held: the caller says the view is to stay as it is for now, an elevator ride through the floors)
      const held = Boolean(arm.held);
      // the eased goal: a little more room than that, where the lens is clear too (else the clear spot found above)
      let softD = Math.max(EXPLORE_ARM_MIN, Math.min(allowed, ahead * (1 - EXPLORE_ARM_AHEAD / D) - EXPLORE_ARM_HARD) - EXPLORE_ARM_SOFT);
      if (room && softD < Math.min(D, allowed) && !exploreArmLensClear(cast, T.x + ux * softD, T.y + uy * softD, T.z + uz * softD)) softD = allowed;
      softD = Math.min(D, softD);
      // The lens is a point in the world that goes to its goal: it never jumps (at most EXPLORE_ARM_SPEED a
      // second, eased), and it never goes through anything: it stops EXPLORE_ARM_KEEP short of what is in its
      // way and slides along it (so following him out through a doorway, it comes through the opening after him)
      const P = arm.p || (arm.p = { x: 0, y: 0, z: 0 }), Tw = arm.t || (arm.t = { x: T.x, y: T.y, z: T.z });
      if (!(arm.d >= 0)) {
        // (a new arm starts where it would settle: the first frame it is used)
        // (where the camera is now, when that is clear: taking the arm on never jumps the view, even with
        // something between; it comes in round it from there. arm.startAtGoal: at its goal, for a settled arm)
        const d0 = room ? softD : D;
        if (!arm.startAtGoal && exploreArmLensClear(cast, want.x, want.y, want.z)) { P.x = want.x; P.y = want.y; P.z = want.z; }
        else { P.x = T.x + ux * d0; P.y = T.y + uy * d0; P.z = T.z + uz * d0; }
        arm.init = true;
      } else arm.init = false;
      // (held, or no clear spot on the line: it keeps where it is from him, riding along with him)
      let gx, gy, gz;
      if (held || !room) { gx = P.x + T.x - Tw.x; gy = P.y + T.y - Tw.y; gz = P.z + T.z - Tw.z; }
      else { gx = T.x + ux * softD; gy = T.y + uy * softD; gz = T.z + uz * softD; }
      Tw.x = T.x; Tw.y = T.y; Tw.z = T.z;
      arm.room = room;
      // (after a pull-in it holds a moment before letting out: a thin pillar between the rays is not let go of)
      const dNow = Math.hypot(P.x - T.x, P.y - T.y, P.z - T.z), dGoal = Math.hypot(gx - T.x, gy - T.y, gz - T.z);
      if (dGoal < dNow - 0.05) arm.hold = EXPLORE_ARM_HOLD;
      else arm.hold = Math.max(0, (arm.hold || 0) - dt);
      if (!(dGoal < dNow) && arm.hold > 0 && !held && room) {
        // (holding: it only keeps up with him, it does not let out yet)
        gx = P.x + T.x - (arm.tPrevX ?? T.x); gy = P.y + T.y - (arm.tPrevY ?? T.y); gz = P.z + T.z - (arm.tPrevZ ?? T.z);
      }
      arm.tPrevX = T.x; arm.tPrevY = T.y; arm.tPrevZ = T.z;
      // (a slow frame counts as at most 1/30 s: the lens never moves more than 0.4 in one)
      const most = EXPLORE_ARM_SPEED * Math.min(dt, 1 / 30);
      let mx = gx - P.x, my = gy - P.y, mz = gz - P.z;
      const sL = Math.hypot(mx, my, mz), rate = dGoal < dNow ? EXPLORE_ARM_IN : EXPLORE_ARM_OUT;
      // (keeping up with him is not eased, only drawing in and letting out are)
      const sWant = Math.min(sL, most * 0.75, Math.max(sL * (1 - Math.exp(-rate * dt)), Math.min(sL, 0.4 * most)));
      if (sL > 1e-6) { mx *= sWant / sL; my *= sWant / sL; mz *= sWant / sL; }
      const x0 = P.x, y0 = P.y, z0 = P.z;
      exploreArmSlide(cast, P, mx, my, mz);
      // Something came round it (a deck coming on as he passes a floor, a wall it was carried into): out of
      // it with what is left of the step, sideways off a wall, or along its line to the nearest clear spot
      let left = Math.max(most * 0.25, most - Math.hypot(P.x - x0, P.y - y0, P.z - z0));
      const g0 = exploreArmLensGap(cast, P.x, P.y, P.z);
      if (g0 < EXPLORE_ARM_KEEP) {
        let px = 0, py = 0, pz = 0;
        for (const ax of EXPLORE_ARM_AXES) {
          const hA = cast(P, ax, 0, EXPLORE_ARM_KEEP);
          if (hA < EXPLORE_ARM_KEEP) { const m = EXPLORE_ARM_KEEP - hA; px -= ax.x * m; py -= ax.y * m; pz -= ax.z * m; }
        }
        const pl = Math.hypot(px, py, pz);
        if (pl > 1e-4) {
          const k = Math.min(1, left / pl), q = { x: P.x + px * k, y: P.y + py * k, z: P.z + pz * k };
          if (exploreArmLensGap(cast, q.x, q.y, q.z) > g0 + 1e-3) { P.x = q.x; P.y = q.y; P.z = q.z; left -= pl * k; }
        }
        if (exploreArmLensGap(cast, P.x, P.y, P.z) < EXPLORE_ARM_HARD && left > 1e-3) {
          arm.hard = true;
          // (along its line from him: the nearest spot with room, within 4)
          const lx = P.x - T.x, ly = P.y - T.y, lz = P.z - T.z, cur = Math.hypot(lx, ly, lz) || 1e-6;
          const vx = lx / cur, vy = ly / cur, vz = lz / cur;
          const at = r => exploreArmLensClear(cast, T.x + vx * r, T.y + vy * r, T.z + vz * r);
          let best = null;
          for (let r = 0.12; r <= 4 && best === null; r += 0.12) {
            if (cur - r >= EXPLORE_ARM_MIN && at(cur - r)) best = cur - r;
            else if (cur + r <= D && at(cur + r)) best = cur + r;
          }
          if (best !== null) {
            const nd = cur + Math.max(-left, Math.min(left, best - cur));
            P.x = T.x + vx * nd; P.y = T.y + vy * nd; P.z = T.z + vz * nd;
          }
        }
      }
      const d = Math.hypot(P.x - T.x, P.y - T.y, P.z - T.z);
      arm.d = d; arm.k = d / D;
      // tip the view up over him when it is drawn in close
      const liftGoal = d < EXPLORE_ARM_LIFT_AT ? EXPLORE_ARM_LIFT_MAX * (1 - d / EXPLORE_ARM_LIFT_AT) : 0;
      arm.lift = lift + (liftGoal - lift) * (1 - Math.exp(-EXPLORE_ARM_LIFT_RATE * dt));
      out.x = P.x; out.y = P.y; out.z = P.z;
      return out;
    }

// The solid meshes near what the camera looks at (refreshed twice a second, or when it moves 2 units):
// drawn, not faded see-through, not part of him, not the huge ones (the ground, the sky, the water)
const exploreArmList = { at: -1e9, x: 0, y: 0, z: 0, reach: 0, more: 2, list: [] };
// (shapes joined from things that stand in the scene themselves, js/chunks.js, picturebatch.js, shadowbatch.js: the
// things are looked at, not the joined copy, which would stay solid when a door in it opens and fade as one block)
const EXPLORE_ARM_JOINED = new Set(['chunkProxies', 'pictureBatches', 'shadowBatches', 'twins']);
const exploreArmTops = new WeakMap();   // a top-level group -> { at, s: its bounding sphere }
const exploreArmBox = new THREE.Box3(), exploreArmSphere = new THREE.Sphere();
// (exploreArmMade: but for whether it is part of him)
function exploreArmMade(o) {
      if (!o.isMesh || !o.geometry || o.isSkinnedMesh || o.userData.keloStandIn || o === terrainGroundMesh) return false;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      // (faded see-through now is checked where a ray hits it: a wall that fades in or out is in the list)
      return Boolean(m) && m.colorWrite !== false;
    }
function exploreArmSolid(o) {
      if (!exploreArmMade(o)) return false;
      for (let p = o; p; p = p.parent) if (p === keloGroup) return false;
      return true;
    }
// A top-level group as big as a town (Los Angeles is one, with some ten thousand things in it): walking all of it twice a second
// took 15 to 47 ms each time (BUG-165). Its solid meshes are kept in a list instead, looked through where they stand now;
// what came and what went is found by a walk of a millisecond a frame that goes on all the time. The first walk is
// done where the world comes in, behind the black (js/latrip.js laShowLayers), or else at the first look
const EXPLORE_ARM_BIG = 3000, EXPLORE_ARM_STEP_MS = 1, EXPLORE_ARM_AGAIN_MS = 800;
let exploreArmKept = null;   // { top, items, at, walk: { stack, out, at }, next }
// (at: where each stood as the walk came by, x, y, z and its radius. What was further off than anything there can drive till the walk comes by again is not looked at
// closer: working out where all ten thousand stand now took 2 to 4 ms, twice a second)
const EXPLORE_ARM_FAR = 80;
// The ball round a mesh in the world: its middle into e, its radius by the longest of its axes
function exploreArmBall(o, e) {
      const b = perfBallOf(o), w = o.matrixWorld.elements; e.copy(b.center).applyMatrix4(o.matrixWorld);
      return b.radius * Math.sqrt(Math.max(w[0] * w[0] + w[1] * w[1] + w[2] * w[2], w[4] * w[4] + w[5] * w[5] + w[6] * w[6], w[8] * w[8] + w[9] * w[9] + w[10] * w[10]));
    }
function exploreArmWalk(K, ms) {
      const now = performance.now();
      if (!K.walk) { if (now < K.next) return; K.walk = { stack: [K.top], out: [], at: [] }; }
      const { stack, out, at } = K.walk, e = exploreArmSphere.center;
      for (let n = 1; stack.length; n++) {
        const o = stack.pop(), kids = o.children;
        if (o === keloGroup) continue;
        if (o.isMesh && exploreArmMade(o)) { const r = exploreArmBall(o, e); out.push(o); at.push(e.x, e.y, e.z, r); }
        for (let i = 0; i < kids.length; i++) stack.push(kids[i]);
        if (n % 32 === 0 && performance.now() - now > ms) return;
      }
      K.items = out; K.at = at; K.walk = null; K.next = performance.now() + EXPLORE_ARM_AGAIN_MS;
    }
// Is this group kept so? (counted once; the kept one is let go of when it leaves the scene)
const exploreArmCounts = new WeakMap();
function exploreArmKeep(top) {
      if (exploreArmKept && exploreArmKept.top === top) return exploreArmKept;
      if (!top.isGroup) return null;
      let n = exploreArmCounts.get(top);
      if (n === undefined) { n = 0; const st = [top]; while (st.length && n < EXPLORE_ARM_BIG) { const o = st.pop(); n++; for (const k of o.children) st.push(k); } exploreArmCounts.set(top, n); }
      if (n < EXPLORE_ARM_BIG) return null;
      const K = exploreArmKept = { top, items: [], at: [], walk: null, next: 0 };
      top.updateMatrixWorld();   // (shown only now: where its things stand has to be right before it is written down)
      exploreArmWalk(K, Infinity);
      return K;
    }
const EXPLORE_ARM_TOP_MS = 3000, EXPLORE_ARM_OFF_MS = 30000, EXPLORE_ARM_PARTS = 150;
const exploreArmLate = { n: 0, ms: 0, i: 0, from: 0, stop: 0 };   // (walks of parts out of his reach in this look: 20 or half a millisecond of their own; the next look goes on where this one stopped, so each has its turn)
// One of LA's joined meshes or walls (js/fadelots.js), or the walls of the rail bridge's ramps (js/railbridge.js), that stands up, as long as a lot
function exploreArmLong(o, r) {
      const u = o.userData; if (r > 200 || !u.lotWall && !u.lotAt) return false;   // (200: the rail bridge's ramps, 184)
      if (u.armTall === undefined) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); u.armTall = (g.boundingBox.max.y - g.boundingBox.min.y) * o.scale.y > 1; }
      return u.armTall;
    }
function exploreArmPick(list, top, items, at, T, R, far) {
      const e = exploreArmSphere.center;
      for (let i = 0, k = 0; i < items.length; i++, k += 4) {
        const x = at[k] - T.x, y = at[k + 1] - T.y, z = at[k + 2] - T.z, m = at[k + 3] + R + far;
        if (x * x + y * y + z * z > m * m) continue;
        const o = items[i], r = exploreArmBall(o, e);
        // (over 60 it is ground, a street, a sky; not the wall round the studios' lot, one mesh 215 u long: he waited for a car with his back to it, the lens stood behind it and the picture was wall for twenty seconds)
        if (r > 60 && !exploreArmLong(o, r) || e.distanceToSquared(T) > (r + R) * (r + R)) continue;
        // (still in this world, and not picked up by him since the walk)
        let p = o; while (p && p !== top && p !== keloGroup) p = p.parent;
        if (p === top) list.push(o);
      }
    }
// Any other group. One of many things (the farm: two thousand) is taken by its parts, each with its own list of solid meshes, where they stood and the ball round them all:
// a part near him is walked again after EXPLORE_ARM_TOP_MS, one out of his reach after EXPLORE_ARM_OFF_MS, half a millisecond's worth of those at a time. (All of the farm
// was walked every 1.5 s, and the box round each group measured besides: a sixth of the camera's work on foot there)
function exploreArmParts(list, o, T, R, now, c = exploreArmTops.get(o)) {
      if (!c) {
        let n = 0; const st = o.isMesh ? [] : [o]; while (st.length && n <= EXPLORE_ARM_PARTS) { const q = st.pop(); n++; for (const k of q.children) st.push(k); }
        exploreArmTops.set(o, c = { o, at: -1e9, kids: [], split: n > EXPLORE_ARM_PARTS, items: null, where: null, x: 0, y: 0, z: 0, r: -1, ox: 0, oy: 0, oz: 0 });
        o.updateWorldMatrix(true, true);   // (it may never have been drawn: where its things stand has to be right before it is written down)
      }
      if (c.split) { const L = o.children, K = c.kids; for (let i = 0; i < L.length; i++) if (L[i] !== keloGroup) { const k = K[i], d = exploreArmParts(list, L[i], T, R, now, k && k.o === L[i] ? k : undefined); if (d !== k) K[i] = d; } return c; }
      // (the ball goes along with a part that moves: a vehicle, a cow)
      const w = o.matrixWorld.elements, off = () => { const x = c.x + w[12] - c.ox - T.x, y = c.y + w[13] - c.oy - T.y, z = c.z + w[14] - c.oz - T.z; return c.r < 0 ? Infinity : Math.sqrt(x * x + y * y + z * z) - c.r - R; };
      let far = off(); const old = now - c.at, Q = exploreArmLate; Q.i++;
      // (nothing in it yet: its model is still on its way. Walked again like one near him, which costs next to nothing: the glass studio's tool board was
      // written down empty and stood solid before the lens for the rest of the day)
      const near = c.r < 0 || far <= EXPLORE_ARM_SOON, late = c.items && !near;
      if (c.items && old <= (near ? EXPLORE_ARM_TOP_MS : EXPLORE_ARM_OFF_MS)) { if (far > 0) return c; }
      else if (late && Q.i > Q.from && (Q.n >= 20 || Q.ms >= 0.5)) Q.stop = Q.stop || Q.i - 1;
      else if (!late || Q.i > Q.from) {
        const t0 = late ? performance.now() : 0;
        if (c.r < 0 && c.items) o.updateWorldMatrix(false, true);
        const K = { top: o, items: null, at: null, walk: null, next: 0 }; exploreArmWalk(K, Infinity); c.items = K.items; c.where = K.at; c.at = now;
        const A = K.at, B = exploreArmBox.makeEmpty(); for (let k = 0; k < A.length; k += 4) { const r = A[k + 3]; if (r > 60 && !exploreArmLong(K.items[k / 4], r)) continue; if (A[k] - r < B.min.x) B.min.x = A[k] - r; if (A[k] + r > B.max.x) B.max.x = A[k] + r; if (A[k + 1] - r < B.min.y) B.min.y = A[k + 1] - r; if (A[k + 1] + r > B.max.y) B.max.y = A[k + 1] + r; if (A[k + 2] - r < B.min.z) B.min.z = A[k + 2] - r; if (A[k + 2] + r > B.max.z) B.max.z = A[k + 2] + r; }
        c.r = -1; if (!B.isEmpty()) { const S = B.getBoundingSphere(exploreArmSphere); c.r = S.radius; c.x = S.center.x; c.y = S.center.y; c.z = S.center.z; c.ox = w[12]; c.oy = w[13]; c.oz = w[14]; }
        far = off(); if (late) { Q.n++; Q.ms += performance.now() - t0; }
      }
      // (hidden ones too: a deck that comes on as he passes a floor counts from that frame, see exploreArmShownSolid)
      if (far > 0) return c;
      exploreArmPick(list, o, c.items, c.where, T, R, EXPLORE_ARM_SOON + Math.hypot(w[12] - c.ox, w[14] - c.oz));
      return c;
    }
const EXPLORE_ARM_SOON = 12;   // (what stands this much out of reach may have come into it since its part was walked)
function exploreArmMeshes(T, reach) {
      const L = exploreArmList, now = performance.now();
      if (exploreArmKept && exploreArmKept.top.parent !== scene) { exploreArmKept = null; L.at = -1e9; }
      // (at the wheel it looks twice as far round and he passes 2 u in no time: as much further then)
      const more = reach > 12 ? 4 : exploreArmKept ? 2 : 3.2, same = now - L.at < (reach > 12 || exploreArmKept ? 500 : 1000) && Math.hypot(T.x - L.x, T.y - L.y, T.z - L.z) < L.more && reach <= L.reach;
      // (on foot at home once a second, with a step more round him: nothing comes by there that fast)
      // (the walk goes on in the frames between two looks, not on top of one, unless he goes so fast that every frame is one)
      if (exploreArmKept && (same || L.looked)) exploreArmWalk(exploreArmKept, EXPLORE_ARM_STEP_MS);
      L.looked = !same;
      if (same) return L.list;
      L.at = now; L.x = T.x; L.y = T.y; L.z = T.z; L.reach = reach + 2; L.more = more; L.list = [];
      const R = reach + more, Q = exploreArmLate; Q.from = Q.stop; Q.n = Q.ms = Q.i = Q.stop = 0;
      for (const top of scene.children) {
        if (!top.visible || top === keloGroup || EXPLORE_ARM_JOINED.has(top.name)) continue;
        const K = exploreArmKeep(top);
        if (K) {
          exploreArmPick(L.list, top, K.items, K.at, T, R, EXPLORE_ARM_FAR); continue;
        }
        exploreArmParts(L.list, top, T, R, now);
      }
      return L.list;
    }

// The arm against the drawn meshes: T and want are Vector3s; the lens is written into out (a Vector3)
const exploreArmRay = new THREE.Raycaster(), exploreArmHits = [], exploreArmNear = [];
let exploreArmBalls = new Float64Array(1024);   // (x, y, z and radius squared of each)
// (drawn and solid as it is this frame: not hidden, not faded see-through)
function exploreArmShownSolid(o) {
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!m || m.visible === false || (m.transparent && m.opacity < 0.5)) return false;
      for (let p = o; p; p = p.parent) if (!p.visible) return false;
      return true;
    }
const exploreArmO = new THREE.Vector3(), exploreArmD = new THREE.Vector3(), exploreArmP = { x: 0, y: 0, z: 0 };
// At rest (the view is not turned, he is not followed, the lens has stopped) it looks again every third frame: its rays were
// a fifth of the frame at the Workshop with nothing moving (5 of 28 ms). KELO_ARM_REST_OFF = true: every frame
const EXPLORE_ARM_REST = 3;
function exploreArmAtRest(arm, T, want) {
      const r = arm.rest;
      return Boolean(r) && r.still && !arm.held && !window.KELO_ARM_REST_OFF && ++r.n < EXPLORE_ARM_REST
        && r.tx === T.x && r.ty === T.y && r.tz === T.z && r.wx === want.x && r.wy === want.y && r.wz === want.z;
    }
function exploreArmRested(arm, T, want, P) {
      const r = arm.rest || (arm.rest = { lift: 0 }), near = (a, b) => Math.abs(a - b) < 1e-5;
      r.still = r.tx === T.x && r.ty === T.y && r.tz === T.z && r.wx === want.x && r.wy === want.y && r.wz === want.z
        && near(r.x, P.x) && near(r.y, P.y) && near(r.z, P.z) && near(r.lift, arm.lift || 0) && near(r.hold, arm.hold || 0) && !arm.hard;
      Object.assign(r, { n: 0, tx: T.x, ty: T.y, tz: T.z, wx: want.x, wy: want.y, wz: want.z, x: P.x, y: P.y, z: P.z, lift: arm.lift || 0, hold: arm.hold || 0 });
    }
function exploreArm(arm, T, want, dt, out) {
      if (exploreArmAtRest(arm, T, want)) return out.set(arm.rest.x, arm.rest.y, arm.rest.z);
      const list = exploreArmMeshes(T, Math.hypot(want.x - T.x, want.y - T.y, want.z - T.z));
      // (the ball round each thing worked out once for all of this step's rays, some thirty of them: only what a ray comes near is asked by its triangles)
      const n = list.length, B = exploreArmBalls.length < n * 4 ? (exploreArmBalls = new Float64Array(n * 4 + 256)) : exploreArmBalls, c = exploreArmSphere.center;
      for (let i = 0; i < n; i++) {
        const q = list[i], b = q.isBatchedMesh ? null : q.isInstancedMesh ? q.boundingSphere : perfBallOf(q);
        if (!b) { B[i * 4 + 3] = Infinity; continue; }
        c.copy(b.center).applyMatrix4(q.matrixWorld); B[i * 4] = c.x; B[i * 4 + 1] = c.y; B[i * 4 + 2] = c.z; const r = b.radius * q.matrixWorld.getMaxScaleOnAxis() + 1e-3; B[i * 4 + 3] = r * r;
      }
      const cast = (o, d, near, far) => {
        exploreArmNear.length = 0;
        for (let i = 0, k = 0; i < n; i++, k += 4) {
          const x = B[k] - o.x, y = B[k + 1] - o.y, z = B[k + 2] - o.z, t = Math.max(0, Math.min(far, x * d.x + y * d.y + z * d.z)), ex = x - d.x * t, ey = y - d.y * t, ez = z - d.z * t;
          if (!(ex * ex + ey * ey + ez * ez > B[k + 3])) exploreArmNear.push(list[i]);
        }
        if (!exploreArmNear.length) return Infinity;
        exploreArmRay.set(exploreArmO.set(o.x, o.y, o.z), exploreArmD.set(d.x, d.y, d.z));
        exploreArmRay.near = near; exploreArmRay.far = far; exploreArmRay.camera = camera;
        exploreArmHits.length = 0;
        exploreArmRay.intersectObjects(exploreArmNear, false, exploreArmHits);
        for (const h of exploreArmHits) if (exploreArmShownSolid(h.object)) return h.distance;
        return Infinity;
      };
      exploreArmStep(arm, T, want, dt, cast, exploreArmP);
      exploreArmRested(arm, T, want, exploreArmP);
      // (settled: the lens is where it was asked to be, so the arm can be let go of without a jump)
      arm.settled = Math.hypot(exploreArmP.x - want.x, exploreArmP.y - want.y, exploreArmP.z - want.z) < 0.03;
      return out.set(exploreArmP.x, exploreArmP.y, exploreArmP.z);
    }

// The player flies on through a building: the lens stood at its wall and the view went on without it, up to 69 u, the picture all wall, and then it caught up in one leap of
// 17 u. More than EXPLORE_ARM_LAG behind where it belongs it comes after the view, through whatever stands there, and the arm begins anew once it is there.
// want: where it belongs, and where the lens goes (written into it). True while it is on that way
const EXPLORE_ARM_LAG = 2.5;
function exploreArmBehind(T, want, dt) {
      const arm = exploreCam.arm, P = arm && arm.p; if (!P || !(arm.d >= 0) && !arm.after || state.cameraMode !== 'explore' || exploreCam.fly && exploreCam.fly.follow) { if (arm) arm.after = false; return false; }
      const off = Math.hypot(P.x - T.x, P.y - T.y, P.z - T.z) - Math.hypot(want.x - T.x, want.y - T.y, want.z - T.z);
      if (!arm.after && !(off > EXPLORE_ARM_LAG)) return false;
      const x = want.x - P.x, y = want.y - P.y, z = want.z - P.z, L = Math.hypot(x, y, z), way = exploreCam.adj && exploreCam.adj.way || 0, go = Math.min(Math.max(EXPLORE_GLIDE, 2 * L), EXPLORE_ARM_SPEED + 6 * L) * Math.min(dt, 1 / 30) + way;   // (way: how far the view itself went in this frame)
      if (L <= go + 0.05) { exploreCam.arm = null; return false; }
      arm.after = true; P.x += x / L * go; P.y += y / L * go; P.z += z / L * go; want.set(P.x, P.y, P.z); return true;
    }

// Is the camera's work near the Workshop (where the arm is used)?
function exploreArmHere(x, z) {
      return typeof inWorkshopSite === 'function' && inWorkshopSite(x, z, 6);
    }

// Keys, the joystick and held buttons
// Is a key, a held on-screen button or the joystick moving the view right now?
function exploreHeldInputAny() {
      const k = exploreCam.keys, h = exploreCam.held, s = exploreCam.stick;
      return Boolean(k.KeyW || k.ArrowUp || h.up || k.KeyS || k.ArrowDown || h.down || k.KeyD || k.ArrowRight || h.right
        || k.KeyA || k.ArrowLeft || h.left || k.KeyQ || h.turnLeft || k.KeyE || h.turnRight || k.Equal || k.NumpadAdd || h.zoomIn
        || k.Minus || k.NumpadSubtract || h.zoomOut || k.KeyR || h.tiltUp || k.KeyF || h.tiltDown || s.x || s.y);
    }

function exploreApplyHeldInput(dt) {
      const k = exploreCam.keys, h = exploreCam.held, s = exploreCam.stick, g = exploreCam.goal;
      let fwd = (k.KeyW || k.ArrowUp || h.up ? 1 : 0) - (k.KeyS || k.ArrowDown || h.down ? 1 : 0) - s.y;
      let side = (k.KeyD || k.ArrowRight || h.right ? 1 : 0) - (k.KeyA || k.ArrowLeft || h.left ? 1 : 0) + s.x;
      const turn = (k.KeyQ || h.turnLeft ? 1 : 0) - (k.KeyE || h.turnRight ? 1 : 0);
      const zoom = (k.Equal || k.NumpadAdd || h.zoomIn ? 1 : 0) - (k.Minus || k.NumpadSubtract || h.zoomOut ? 1 : 0);
      const tilt = (k.KeyR || h.tiltUp ? 1 : 0) - (k.KeyF || h.tiltDown ? 1 : 0);
      if (!fwd && !side && !turn && !zoom && !tilt) return;
      if (fwd || side) exploreTakeOver('move'); else exploreTakeOver('turn');
      const len = Math.hypot(fwd, side);
      if (len > 1) { fwd /= len; side /= len; }
      // Faster when zoomed out, slower close up
      const speed = (6 + g.dist * 0.6) * dt;
      const sy = Math.sin(g.yaw), cy = Math.cos(g.yaw);
      g.target.x += (-sy * fwd + cy * side) * speed;
      g.target.z += (-cy * fwd - sy * side) * speed;
      g.yaw += turn * 1.7 * dt;
      if (zoom > 0) exploreCam.zoomedIn = performance.now();
      g.dist *= Math.exp(-zoom * 1.4 * dt);
      g.pitch += tilt * 0.9 * dt;
    }

// Zoom about a point on the ground, so whatever is under the cursor stays under it
function exploreZoomAbout(p, factor) {
      const g = exploreCam.goal;
      if (factor < 1) exploreCam.zoomedIn = performance.now();
      const nd = exploreClamp(g.dist * factor, EXPLORE_LIMITS.minDist, EXPLORE_LIMITS.maxDist);
      const f = nd / g.dist;
      g.dist = nd;
      if (p && state.cameraMode !== 'follow') {
        g.target.x = p.x + (g.target.x - p.x) * f;
        g.target.z = p.z + (g.target.z - p.z) * f;
      }
    }

// --- Mouse and touch on the 3D view -------------------------------------------------------------
function exploreBindPointer() {
      const el = renderer.domElement;
      el.style.touchAction = 'none';
      el.addEventListener('contextmenu', e => e.preventDefault());

      el.addEventListener('pointerdown', (e) => {
        exploreHideSpotMenu();
        exploreCam.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, button: e.button, type: e.pointerType });
        try { el.setPointerCapture(e.pointerId); } catch (err) {}
        exploreStartDrag();
      });
      el.addEventListener('pointermove', (e) => {
        const p = exploreCam.pointers.get(e.pointerId);
        if (!p) return;
        const px = p.x, py = p.y;
        p.x = e.clientX; p.y = e.clientY;
        exploreMoveDrag(e, px, py);
      });
      let pointLookMode = false;
      const pointBtn = document.getElementById('btnPointLook');
      const pointAvailable = () => !document.hidden && !state.isSleeping &&
        state.cameraMode !== 'eyes' && state.cameraMode !== 'inside' && state.cameraMode !== 'visit' &&
        !document.body.matches('.photo-mode, .menu-open, .shopvisit-on, .eyecam-on') &&
        pointBtn?.getClientRects().length > 0;
      const cancelPoint = () => {
        if (!pointLookMode) return;
        pointLookMode = false;
        pointBtn.setAttribute('aria-pressed', 'false');
        pointObserver.disconnect();
      };
      const pointObserver = new MutationObserver(() => {
        if (pointLookMode && !pointAvailable()) cancelPoint();
      });
      pointBtn?.addEventListener('click', () => {
        if (pointLookMode || !pointAvailable()) return cancelPoint();
        pointLookMode = true;
        pointBtn.setAttribute('aria-pressed', 'true');
        // Only watch the HUD while a destination is being chosen.
        pointObserver.observe(document.body, { attributeFilter: ['class', 'data-cam'] });
        pointObserver.observe(pointBtn.parentElement, { attributeFilter: ['class', 'hidden'] });
        if (typeof showToast === 'function') showToast('Tap the ground to send Kelo-1 there. Escape cancels.');
      });
      document.addEventListener('kelo-menu-shown', cancelPoint);
      document.addEventListener('visibilitychange', cancelPoint);
      window.addEventListener('blur', cancelPoint);
      window.addEventListener('keydown', e => { if (e.key === 'Escape') cancelPoint(); });
      const end = (e) => {
        if (!exploreCam.pointers.has(e.pointerId)) return;
        exploreCam.pointers.delete(e.pointerId);
        if (pointLookMode && !pointAvailable()) cancelPoint();
        const moved = Boolean(exploreCam.drag && exploreCam.drag.moved);
        if (moved) exploreCam.suppressClickUntil = Date.now() + (exploreCam.drag.kind === 'pinch' ? 450 : 120);
        else if (pointLookMode && e.type === 'pointerup' && typeof dropLookBeacon === 'function') {
          const pt = exploreTerrainPoint(e.clientX, e.clientY);
          if (pt) {
            dropLookBeacon(pt.x, pt.z);
            cancelPoint();
          }
        }
        exploreStartDrag();
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
      el.addEventListener('lostpointercapture', end);

      el.addEventListener('wheel', (e) => {
        e.preventDefault();
        exploreTakeOver('zoom');
        const factor = Math.exp(exploreClamp(e.deltaY, -120, 120) * 0.0022);
        if (state.cameraMode === 'eyes' && typeof eyeCamZoom === 'function') return eyeCamZoom(factor);
        if (state.cameraMode === 'inside' && typeof insideCamZoom === 'function') return insideCamZoom(factor);
        if (state.cameraMode === 'visit' && typeof shopVisitZoom === 'function') return shopVisitZoom(factor);
        exploreZoomAbout(exploreTerrainPoint(e.clientX, e.clientY), factor);
      }, { passive: false });

      el.addEventListener('dblclick', (e) => {
        if (state.cameraMode === 'visit' || state.cameraMode === 'inside') return;
        clearTimeout(exploreSpotTimer);
        exploreHideSpotMenu();
        const p = exploreTerrainPoint(e.clientX, e.clientY);
        if (!p) return;
        if ((e.shiftKey || e.altKey) && typeof dropLookBeacon === 'function') {
          dropLookBeacon(p.x, p.z);
          return;
        }
        exploreFlyTo({ x: p.x, z: p.z, dist: exploreClamp(exploreCam.cur ? exploreCam.cur.dist : 24, 14, 24) });
      });
    }

// (Re)start a gesture from whatever fingers or buttons are down now
function exploreStartDrag() {
      const pts = [...exploreCam.pointers.values()];
      if (!pts.length) { exploreCam.drag = null; return; }
      const wasMoved = Boolean(exploreCam.drag && exploreCam.drag.moved);
      if (pts.length >= 2) {
        const [a, b] = pts;
        exploreCam.drag = { kind: 'pinch', moved: wasMoved, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        return;
      }
      const p = pts[0];
      const rotate = p.type === 'mouse' && (p.button === 2 || p.button === 1);
      exploreCam.drag = { kind: rotate ? 'rotate' : 'pan', moved: wasMoved, anchor: null, sx: p.x, sy: p.y };
    }

function exploreMoveDrag(e, px, py) {
      const d = exploreCam.drag;
      if (!d) return;
      const pts = [...exploreCam.pointers.values()];
      if (!d.moved) {
        const p = pts[0];
        const far = d.kind === 'pinch' || Math.hypot(p.x - p.sx, p.y - p.sy) > 5;
        if (!far) return;
        d.moved = true;
        exploreTakeOver(d.kind === 'pan' ? 'pan' : 'turn');
      }
      exploreCam.lastInput = Date.now();
      if (state.cameraMode === 'visit' && typeof shopVisitLook === 'function') {
        if (d.kind !== 'pinch') shopVisitLook(e.clientX - px, e.clientY - py);
        return;
      }
      if ((state.cameraMode === 'eyes' && typeof eyeCamLook === 'function') || (state.cameraMode === 'inside' && typeof insideCamLook === 'function')) {
        // Through his eyes, or in the cabin with him: a drag looks around, a pinch zooms
        const inside = state.cameraMode === 'inside';
        if (d.kind === 'pinch' && pts.length >= 2) {
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (dist > 10 && d.d > 10) (inside ? insideCamZoom : eyeCamZoom)(d.d / dist);
          d.d = dist;
        } else (inside ? insideCamLook : eyeCamLook)(e.clientX - px, e.clientY - py);
        return;
      }
      const g = exploreCam.goal;
      if (d.kind === 'rotate') {
        g.yaw -= (e.clientX - px) * 0.006;
        g.pitch += (e.clientY - py) * 0.005;
      } else if (d.kind === 'pan') {
        exploreSlideMap(px, py, e.clientX, e.clientY);
      } else if (d.kind === 'pinch' && pts.length >= 2) {
        const [a, b] = pts;
        const dist = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        if (state.cameraMode === 'explore') exploreSlideMap(d.mx, d.my, mx, my);
        if (dist > 10 && d.d > 10) exploreZoomAbout(explorePlanePoint(mx, my), d.d / dist);
        let da = ang - d.a;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        g.yaw += da;
        Object.assign(d, { d: dist, a: ang, mx, my });
      }
    }

// Map-style sliding: the ground that was under the finger follows the finger
function exploreSlideMap(fromX, fromY, toX, toY) {
      const g = exploreCam.goal;
      const cam = exploreGoalCamera();
      const a = explorePlanePoint(fromX, fromY, cam), b = explorePlanePoint(toX, toY, cam);
      if (!a || !b) return;
      const dx = a.x - b.x, dz = a.z - b.z;
      const cap = g.dist * 0.6; // near the horizon a tiny move would be a huge jump
      const len = Math.hypot(dx, dz);
      const s = len > cap ? cap / len : 1;
      g.target.x += dx * s;
      g.target.z += dz * s;
    }

// --- Keyboard ------------------------------------------------------------------------------------
const EXPLORE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract']);

function exploreTyping(e) {
      const t = e.target;
      if (!t || !t.tagName) return false;
      const tag = t.tagName.toLowerCase();
      return tag === 'input' || tag === 'textarea' || tag === 'select' || t.isContentEditable;
    }

// The menu, arcade and camera share arrows and WASD. A held key must
// be released when control moves to a different surface.
// A view that was asked for (Follow, Eyes, a Place) wins over whatever still pushes the camera: a key whose release was
// never heard or a stick that does not rest in the middle threw Follow out again in the next frame, and the free view
// slid to the edge of the map. What is really held has to be pressed afresh.
function exploreLetGo() {
      exploreCam.keys = {};
      exploreCam.held = {};
      exploreCam.stick.id = null;
      exploreCam.stick.x = exploreCam.stick.y = 0;
      exploreCam.letGo++;
    }

function exploreReleaseInput() {
      exploreLetGo();
      exploreCam.pointers.clear();
      exploreCam.drag = null;
      const knob = document.getElementById('exploreJoystickKnob');
      if (knob) knob.style.transform = '';
    }

function exploreBindKeys() {
      // Capture phase, so the old Bird's-Eye arrow handling in js/main.js never sees these keys
      window.addEventListener('keydown', (e) => {
        if (e.defaultPrevented || e.isComposing) return;
        // A panel opened from World sits above the drawer, even with a control focused.
        if (e.code === 'Escape') {
          if (document.getElementById('keloViewer') ||
              document.querySelector('#aiConfigModal:not(.hidden), #codeViewerModal:not(.hidden), #freshWorldModal:not(.hidden), #desktopUpdateModal:not(.hidden)')) return;
          const help = document.querySelector('#exploreHelp:not(.hidden)');
          if (help || document.querySelector('#explorePlaces:not(.hidden)')) {
            if (help) exploreShowHelp(false);
            else exploreTogglePlaces(false);
            e.preventDefault();
            e.stopPropagation();
            return;
          }
        }
        if (document.body.classList.contains('menu-open')) return;
        if (exploreTyping(e) || e.target?.id === 'bubbleSpeech' || e.ctrlKey || e.metaKey || e.altKey) return;
        if (document.getElementById('keloViewer')) return; // the arrows page through the viewer
        // A dialog open over the Workshop visit gets the keys first (Escape closes it, not the visit)
        const dialogOpen = document.querySelector('#aiConfigModal:not(.hidden), #codeViewerModal:not(.hidden), #freshWorldModal:not(.hidden), #exploreHelp:not(.hidden)');
        if (dialogOpen) { if (e.code === 'Escape') exploreShowHelp(false); return; }
        if (state.cameraMode === 'visit' && !dialogOpen && typeof shopVisitKey === 'function' && shopVisitKey(e)) { e.stopPropagation(); return; }
        if (e.key === '?') { exploreShowHelp(true); return; }
        if (e.code === 'Escape') { exploreHideSpotMenu(); exploreTogglePlaces(false); exploreShowHelp(false); return; }
        if (e.code === 'KeyK' || e.code === 'Home') { exploreFlyToKelo(); e.stopPropagation(); return; }
        if (e.code === 'KeyV' && typeof eyeCamToggle === 'function') { eyeCamToggle(); e.stopPropagation(); return; }
        if (e.code === 'KeyI' && !e.repeat && typeof insideCamToggle === 'function' && insideCamToggle()) { e.stopPropagation(); return; }
        if (!EXPLORE_KEYS.has(e.code)) return;
        e.stopPropagation();
        if (e.code.startsWith('Arrow')) e.preventDefault();
        if (e.repeat && !exploreCam.keys[e.code]) return;   // (let go of by exploreLetGo while it was down)
        exploreCam.keys[e.code] = true;
      }, true);
      window.addEventListener('keyup', (e) => {
        if (!exploreCam.keys[e.code]) return;
        exploreCam.keys[e.code] = false;
        e.stopPropagation();
      }, true);
      window.addEventListener('blur', exploreReleaseInput);
      document.addEventListener('visibilitychange', () => { if (document.hidden) exploreReleaseInput(); });
      document.addEventListener('kelo-menu-shown', exploreReleaseInput);
      document.addEventListener('focusin', e => {
        if (exploreTyping(e) || e.target.closest?.('[role="dialog"]')) exploreReleaseInput();
      });
    }

// --- The click menu: Fly here / Send Kelo-1 here / What's this? ---------------------------------
let exploreSpotTimer = null;
let exploreSpot = null;

// Called by js/scene.js on a plain click on the ground (instead of sending Kelo-1 straight there)
function showExploreSpotMenu(e, pt) {
      if (!pt) return;
      clearTimeout(exploreSpotTimer);
      const x = e.clientX, y = e.clientY;
      // Wait a moment, in case this is the first half of a double-click
      exploreSpotTimer = setTimeout(() => exploreOpenSpotMenu(x, y, pt.clone ? pt.clone() : pt), 300);
    }

// js/scene.js asks before handling a click: ignore the click that ends a drag, pinch or right-click
function exploreSwallowClick(e) {
      if (Date.now() < exploreCam.suppressClickUntil) return true;
      if (e && e.pointerType === 'mouse' && e.button !== 0) return true;
      return false;
    }

function exploreOpenSpotMenu(x, y, pt) {
      const menu = document.getElementById('exploreSpotMenu');
      if (!menu) return;
      exploreSpot = pt;
      const where = exploreDescribeSpot(pt, true);
      menu.innerHTML = `
        <div class="flex items-start justify-between gap-2">
          <div class="text-xs font-semibold text-white leading-snug">${escapeHtml(where)}</div>
          <button type="button" data-spot="close" class="explore-x" aria-label="Close"><i class="ph-bold ph-x" data-hud-emoji="✕" aria-hidden="true"></i></button>
        </div>
        <div class="flex flex-col gap-1 mt-1.5">
          <button type="button" data-spot="fly" class="explore-spot-btn"><i class="ph-bold ph-airplane-tilt" data-hud-emoji="✈️" aria-hidden="true"></i> Fly here</button>
          <button type="button" data-spot="send" class="explore-spot-btn"><i class="ph-bold ph-person-simple-walk" data-hud-emoji="🤖" aria-hidden="true"></i> Send Kelo-1 here</button>
          <button type="button" data-spot="info" class="explore-spot-btn"><i class="ph-bold ph-question" data-hud-emoji="❓" aria-hidden="true"></i> What's this?</button>
        </div>
        <p data-spot-info class="hidden mt-1.5 text-2xs text-slate-300 leading-snug"></p>`;
      menu.classList.remove('hidden');
      const vw = window.innerWidth, vh = window.innerHeight;
      const r = menu.getBoundingClientRect();
      menu.style.left = `${exploreClamp(x + 12, 8, vw - r.width - 8)}px`;
      menu.style.top = `${exploreClamp(y - 20, 8, vh - r.height - 8)}px`;
    }

function exploreHideSpotMenu() {
      const menu = document.getElementById('exploreSpotMenu');
      if (menu && !menu.classList.contains('hidden')) menu.classList.add('hidden');
    }

function exploreSpotAction(action) {
      const pt = exploreSpot;
      if (!pt) return;
      if (action === 'close') return exploreHideSpotMenu();
      if (action === 'fly') {
        exploreHideSpotMenu();
        return exploreFlyTo({ x: pt.x, z: pt.z, dist: exploreClamp(exploreCam.cur ? exploreCam.cur.dist : 24, 14, 24) });
      }
      if (action === 'send') {
        exploreHideSpotMenu();
        dropLookBeacon(pt.x, pt.z);   // (he goes there and looks: it used to start a weld for his Museum, js/agent.js visitLookSpot, BUG-360)
        return;
      }
      if (action === 'info') {
        const info = document.querySelector('#exploreSpotMenu [data-spot-info]');
        if (info) { info.textContent = exploreDescribeSpot(pt, false); info.classList.remove('hidden'); }
      }
    }

// A plain description of a spot. short: just its name
function exploreDescribeSpot(pt, short) {
      const x = pt.x, z = pt.z;
      const h = getAnalyticalGroundHeight(x, z);
      const water = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
      const near = Object.values(TOWN_LOCATIONS)
        .map(l => ({ l, d: Math.hypot(l.x - x, l.z - z) }))
        .filter(o => o.d < 5).sort((a, b) => a.d - b.d)[0];
      let ground;
      const ice = typeof iceThicknessCm === 'function' ? iceThicknessCm() : 0;
      if (z > 7.5 && h < water) ground = ice > 0 ? `frozen Okanagan Lake: ${ice} cm of ice over water about ${Math.max(1, Math.round(water - h))} m deep` : `Okanagan Lake, about ${Math.max(1, Math.round(water - h))} m deep here`;
      else if (z > siteShoreZ(x) - 1 && h < 0.6) ground = 'the sandy beach';
      else if (h > 2.6 || z < valleyFootZ(x)) ground = `the mountain, ${Math.round(h)} m up`;
      else if (x > 14 && z < -6) ground = 'the rise toward the Eastern Overlook';
      else ground = 'the valley meadow';
      if (short) return near ? `${near.l.icon || '📍'} Near ${near.l.name}` : `📍 On ${ground}`;
      const bits = [`This is ${ground}.`];
      if (near) bits.push(`${near.l.name}${near.l.building && near.l.building !== near.l.name ? ` (${near.l.building})` : ''} is right here.`);
      const season = typeof currentSeason === 'function' ? currentSeason() : null;
      if (typeof inSnow === 'function' && inSnow({ x, z })) bits.push(`Snow lies here this ${String(season).toLowerCase()}; without snowshoes or skis he sinks in.`);
      const dig = (state.digSites || []).find(s => Math.hypot(s.x - x, s.z - z) < 3);
      if (dig) bits.push(`He has dug a hole here, ${dig.depth.toFixed(1)} m deep.`);
      const edit = (state.worldEdits || []).find(w => Math.hypot(w.x - x, w.z - z) < 2.5);
      if (edit) bits.push({ chop: 'He chopped a tree down here.', plant: 'He planted something here.', road: 'His gravel road starts here.', hill: 'He raised this hill himself.' }[edit.type] || 'He changed the land here.');
      const fill = (state.landFills || []).find(f => Math.hypot(f.x - x, f.z - z) < (f.r || 2) + 1.5);
      if (fill) bits.push(fill.done ? 'This is new land he made by tipping dirt into the lake.' : 'He is filling the lake in here to make new land.');
      const veh = (state.vehicles || []).find(v => Math.hypot(v.x - x, v.z - z) < 3.5);
      if (veh) bits.push(`His ${veh.name.replace(/^(an?|the)\s+/i, '').toLowerCase()} is parked here.`);
      const proj = (state.projects || []).find(p => Number.isFinite(p.x) && Math.hypot(p.x - x, p.z - z) < 3);
      if (proj && typeof planFor === 'function' && planFor(proj.key)) bits.push(`He built a ${planFor(proj.key).name.toLowerCase()} here.`);
      if (typeof inTown === 'function' && inTown(x, z)) bits.push('This is town: he never builds here.');
      if (Math.hypot(state.botPos.x - x, state.botPos.z - z) < 3) bits.push('Kelo-1 is standing right here.');
      return bits.join(' ');
    }

// --- Places --------------------------------------------------------------------------------------
// Each place: where to look and how to frame it (dist = how far back, pitch = how steeply down)
// In LA (he is in the city: js/latrip.js phases 'la', 'leaving-la') the list is LA's places, and choosing one sends him
// there; at home it is the home map's.
function exploreInLA() {
      return typeof laTripPhase === 'function' && ['la', 'leaving-la'].includes(laTripPhase()) && typeof laWorld !== 'undefined' && Boolean(laWorld && laWorld.places);
    }
function explorePlaces() {
      const out = [];
      const add = (group, id, icon, name, x, z, frame = {}) => {
        if (Number.isFinite(x) && Number.isFinite(z)) out.push({ group, id, icon, name, x, z, dist: 22, pitch: 0.6, yaw: 0, ...frame });
      };
      // in LA its places come first (by district), then home's; at home home's first, then LA's
      const inLA = exploreInLA();
      if (inLA) exploreLaPlaces(add);
      const loc = id => TOWN_LOCATIONS[id];
      const fromLoc = (group, id, frame) => { const l = loc(id); if (l) add(group, id, l.icon || '📍', l.name, l.x, l.z, frame); };
      add('Overview', 'valley', '⛰️', 'The whole valley', 0, -8, { dist: 82, pitch: 0.95 });
      add('Overview', 'mountain_view', '🏔️', 'The mountains', -6, -26, { dist: 70, pitch: 0.55 });
      add('Overview', 'lake', '🌊', 'The lake', 0, 16, { dist: 55, pitch: 0.7, yaw: Math.PI });
      if (typeof HOUSE !== 'undefined') add('Town', 'house', '🏠', 'His house', HOUSE.x, HOUSE.z, { dist: 18, pitch: 0.6 });
      fromLoc('Town', 'weld', { dist: 14 });
      fromLoc('Town', 'garden', { dist: 16 });
      add('Town', 'cafes', '☕', 'Bean & Byte and NetNode cafes', 2.6, 3.4, { dist: 20 });
      fromLoc('Town', 'post_office', { dist: 16 });
      if (typeof STOREHOUSE !== 'undefined') add('Town', 'storehouse', '📦', 'Storehouse', STOREHOUSE.x, STOREHOUSE.z, { dist: 16 });
      if (typeof MUSEUM !== 'undefined') add('Town', 'museum', '🏛️', 'Museum', MUSEUM.x, MUSEUM.z, { dist: 26 });
      if (typeof DISPOSAL_PIT !== 'undefined') add('Town', 'disposal_pit', '🕳️', 'Disposal Pit', DISPOSAL_PIT.x, DISPOSAL_PIT.z, { dist: 16, pitch: 0.75 });
      if (typeof dirtTipAt !== 'undefined' && dirtTipAt) add('Town', 'dirt_tip', '🟤', 'Dirt tip', dirtTipAt.x, dirtTipAt.z, { dist: 18, pitch: 0.6 });
      if (typeof VEHICLE_YARD !== 'undefined') add('Vehicles', 'yard', '🚚', 'Vehicle yard', (VEHICLE_YARD.minX + VEHICLE_YARD.maxX) / 2, (VEHICLE_YARD.minZ + VEHICLE_YARD.maxZ) / 2, { dist: 24, pitch: 0.7 });
      if (typeof MACHINE_PARK !== 'undefined' && MACHINE_PARK[0]) { const mp = MACHINE_PARK[0]; add('Vehicles', 'machine_park', '🚜', 'Machine park', (mp.x0 + mp.x1) / 2, (mp.z0 + mp.z1) / 2, { dist: 38, pitch: 0.7 }); }
      if (typeof farmSite === 'function' && farmSite()) { const fs = farmSite(); add('Farm', 'farm', '🌾', 'The farm', (fs.minX + fs.maxX) / 2, (fs.minZ + fs.maxZ) / 2, { dist: 95, pitch: 0.8 }); }
      if (typeof AIR_SLOTS !== 'undefined') add('Vehicles', 'helipad', '🚁', 'Helipad', AIR_SLOTS[0][0], AIR_SLOTS[0][1], { dist: 20, pitch: 0.7 });
      if (typeof BALLOON_SLOTS !== 'undefined') add('Vehicles', 'balloon', '🎈', 'Balloon field', BALLOON_SLOTS[0][0], BALLOON_SLOTS[0][1], { dist: 22 });
      if (typeof DOCK_SLOTS !== 'undefined') add('Vehicles', 'dock', '⚓', 'The dock', DOCK_SLOTS[0][0], DOCK_SLOTS[0][1], { dist: 20, pitch: 0.55 });
      (state.vehicles || []).forEach(v => add('Vehicles', 'veh-' + v.id, '🚙', v.name, v.x, v.z, { dist: 14 }));
      fromLoc('Nature', 'shoreline', { dist: 20 });
      fromLoc('Nature', 'meadow', { dist: 22 });
      // High places are framed from above the clouds (they drift at heights 26 to 38)
      fromLoc('Nature', 'mountain_peak', { dist: 55, pitch: 0.95 });
      fromLoc('Nature', 'east_cliff', { dist: 50, pitch: 0.95 });
      // His own marks on the world
      const known = new Set(['storehouse', 'post_office', 'bed', 'couch', 'weld', 'garden', 'cafe', 'cyber', 'shoreline', 'meadow', 'mountain_peak', 'disposal_pit', 'museum', 'east_cliff']);
      Object.values(TOWN_LOCATIONS).forEach(l => { if (!known.has(l.id) && l.showPin !== false) add('His spots', l.id, l.icon || '📍', l.name, l.x, l.z, { dist: 18 }); });
      (state.digSites || []).forEach((s, i) => {
        const mountain = s.z < valleyFootZ(s.x) || getAnalyticalGroundHeight(s.x, s.z) > 2.2;
        add('His digs', 'dig-' + i, '⛏️', `${mountain ? 'Mountain' : 'Valley'} dig (${s.depth.toFixed(1)} m deep)`, s.x, s.z, { dist: 14, pitch: 0.75 });
      });
      (state.projects || []).filter(p => Number.isFinite(p.x)).forEach(p => {
        const plan = typeof planFor === 'function' ? planFor(p.key) : null;
        add('His projects', p.id, plan ? plan.emoji : '🔨', plan ? plan.name : 'A project', p.x, p.z, { dist: 12 });
      });
      (state.worldEdits || []).filter(e => e.type !== 'chop').slice(-8).forEach(e => {
        const label = { road: ['🛣️', 'Gravel road'], hill: ['⛰️', 'Hill he raised'], plant: ['🌱', 'Something he planted'] }[e.type] || ['🧱', 'A change he made'];
        add('His changes', e.id, label[0], label[1], e.type === 'road' && Number.isFinite(e.toX) ? (e.x + e.toX) / 2 : e.x, e.type === 'road' && Number.isFinite(e.toZ) ? (e.z + e.toZ) / 2 : e.z, { dist: 16 });
      });
      (state.landFills || []).forEach((f, i) => add('New land', 'fill-' + i, '🏝️', f.done ? 'New land he made' : 'New land (still filling in)', f.x, f.z, { dist: 18, pitch: 0.65 }));
      // Los Angeles (when unlocked)
      const laOn = Boolean((typeof laUnlocked === 'function' && laUnlocked()) || (state.unlockedFeatures && state.unlockedFeatures.laExpansion));
      if (laOn && !inLA) {
        if (typeof laHomeStationSpot === 'function') {
          const hs = laHomeStationSpot();
          if (hs) add('Los Angeles (Valley)', 'la-valley-station', '🚆', hs.name || 'Valley Station (LA line)', hs.x, hs.z, { dist: 24, pitch: 0.65 });
        }
        if (typeof tradeCounterSpot === 'function') {
          const tc = tradeCounterSpot();
          if (tc) add('Los Angeles (Valley)', 'la-trade-counter', '🏪', tc.name || 'Trade Counter', tc.x, tc.z, { dist: 18, pitch: 0.6 });
        }
        // (from home: the city's blocks by the plan, the same list whether or not LA is built to be looked at)
        if (typeof LA_LOTS !== 'undefined' && typeof laLotLocal === 'function' && typeof LA_ORIGIN !== 'undefined') {
          add('Los Angeles', 'la-overview', '🌴', 'All of Los Angeles', LA_ORIGIN.x, LA_ORIGIN.z, { world: 'la', ...exploreLaFront({ id: 'overview' }) });
          const named = new Set();
          LA_LOTS.forEach(lot => {
            if (named.has(lot.name)) return;
            named.add(lot.name);
            const b = laLotLocal(lot);
            if (b) add('Los Angeles', 'la-lot-' + lot.key, exploreLaIcon(lot.key, lot.name), lot.name, LA_ORIGIN.x + b.cx, LA_ORIGIN.z + b.cz, { dist: 38, pitch: 0.7, world: 'la' });
          });
        } else if (typeof ensureLaLoaded === 'function') {
          ensureLaLoaded().then(() => {
            const panel = document.getElementById('explorePlaces');
            if (panel && !panel.classList.contains('hidden')) exploreRenderPlaces();
          }).catch(() => {});
        }
      }
      return out;
    }

function exploreLaIcon(id, name) {
      const s = `${id} ${name}`.toLowerCase();
      if (s.includes('station')) return '🚆';
      if (s.includes('stage') || s.includes('cast') || s.includes('studio') || s.includes('costume') || s.includes('backlot')) return '🎬';
      if (s.includes('wheel') || s.includes('coaster') || s.includes('pier') || s.includes('carousel') || s.includes('arcade')) return '🎡';
      if (s.includes('beach') || s.includes('ocean') || s.includes('park') || s.includes('surf')) return '🏖️';
      if (s.includes('motor')) return '🚗';
      if (s.includes('cafe') || s.includes('café') || s.includes('coffee') || s.includes('food') || s.includes('ice')) return '☕';
      if (s.includes('bank') || s.includes('office') || s.includes('tower') || s.includes('penthouse') || s.includes('lounge') || s.includes('plaza')) return '🏢';
      if (s.includes('star')) return '⭐';
      return '🛍️';
    }
// LA's places (the doors he walks to), grouped by part of the city, A-Z; the footbridge is a way, not a place
function exploreLaPlaces(add) {
      if (typeof laWorld === 'undefined' || !laWorld || !laWorld.places || typeof LA_ORIGIN === 'undefined') return;
      const inLA = exploreInLA();
      add(inLA ? 'LA: overview' : 'Los Angeles', 'la-overview', '🌴', 'All of Los Angeles', LA_ORIGIN.x, LA_ORIGIN.z, { world: 'la', ...exploreLaFront({ id: 'overview' }) });
      const part = (id, name) => {
        const s = `${id} ${name}`.toLowerCase();
        if (/wheel|coaster|carousel|pier|arcade|food|pretzel|lemonade|tackle|ice ?cream|bike|surf|beach/.test(s)) return 'LA: pier & beach';
        if (/studio|cast|costume|backlot|stage|star/.test(s)) return 'LA: studios & Hollywood';
        if (/bank|office|tower|penthouse|lounge|plaza|cafe|café|park|station/.test(s)) return 'LA: downtown';
        return 'LA: shops & more';
      };
      Object.values(laWorld.places).filter(pl => pl && pl.door && pl.id !== 'stationBridge')
        .sort((a, b) => String(a.name || a.id).replace(/^the /i, '').localeCompare(String(b.name || b.id).replace(/^the /i, '')))
        .forEach(pl => {
          const nm = String(pl.name || pl.id);
          add(inLA ? part(pl.id, nm) : 'Los Angeles', 'la-' + pl.id, exploreLaIcon(pl.id, nm), nm.replace(/^the /, 'The '), LA_ORIGIN.x + pl.door.x, LA_ORIGIN.z + pl.door.z,
            { dist: 24, pitch: 0.65, world: 'la', laId: pl.id, ...exploreLaFront(pl) });
        });
    }
// A Places entry for an LA shop (by its place or its block on the plan): its door on the street and the view of
// its front, or null (not a shop LA has built)
function exploreLaFrontOf(p) {
      if (typeof laWorld === 'undefined' || !laWorld || !laWorld.places || !laWorld.shops || typeof LA_ORIGIN === 'undefined') return null;
      const key = p.laId || (/^la-lot-/.test(p.id) ? p.id.slice(7) : null), pl = key && laWorld.places[key];
      if (!pl || !pl.door || !(laWorld.shops[key] || EXPLORE_LA_VIEWS[key])) return null;
      return { x: LA_ORIGIN.x + pl.door.x, z: LA_ORIGIN.z + pl.door.z, ...exploreLaFront(pl) };
    }
// Where to look at an LA place from: out in front of it, so its front is shown (not its back or the hillside
// behind it, as the viewer's last heading did). A shop or building with a front (js/lashops.js: its door faces
// along its group's heading) is framed from the street, low enough to show the storefront; any other place from
// the side its walk joins the sidewalk.
// (the ones whose own front that does not find: they showed bare ground, a roof or the dark inside. x, z: what is looked at, y how high, in LA's own
// frame; yaw 0 from the south, PI/2 from the east)
const EXPLORE_LA_VIEWS = {
      overview: { x: 60, z: 40, y: 35, yaw: -0.9, pitch: 0.45, dist: 140 }, bank: { x: 116, z: 151, yaw: -1, pitch: 0.15, dist: 34, y: 6 }, cafe: { x: 212, z: 156, yaw: -1.57, pitch: 0.2, dist: 30, y: 3 },
      station: { yaw: -1.3, pitch: 0.24, dist: 38, y: 4 }, plaza: { x: 180, z: -45, yaw: 0, pitch: 0.75, dist: 80, y: 2 }, beach: { x: -330, yaw: 1.4, pitch: 0.26, dist: 58, y: 2 },
      backlot: { z: -60, yaw: 0, pitch: 0.3, dist: 36, y: 3 }, park: { x: -54, z: 240, yaw: 0, pitch: 0.5, dist: 75, y: 1 }, motors: { x: 166, z: 213, yaw: 2.35, pitch: 0.15, dist: 27, y: 4 },
      officeTower: { x: 153, z: 72, yaw: -2.2, pitch: 0.28, dist: 125, y: 20 }, stage2: { x: -46, z: 90, yaw: Math.PI, pitch: 0.3, dist: 45, y: 4 }, skyLounge: { x: 139, z: -96, yaw: 0, pitch: 0.42, dist: 130, y: 34 },
      penthouse: { x: 223, z: -99, yaw: 0, pitch: 0.42, dist: 115, y: 30 }, wheel: { x: -365, z: -30, yaw: 0, pitch: 0.15, dist: 80, y: 14 }, coaster: { x: -350, z: -45, yaw: 0.35, pitch: 0.35, dist: 70, y: 6 },
      carousel: { x: -311, z: -3, yaw: 0.25, pitch: 0.22, dist: 32, y: 5 }, pierObs: { x: -297, z: -34, yaw: 0, pitch: 0.45, dist: 24, y: 1 }, pierLemonade: { x: -313, z: -21, yaw: -0.8, pitch: 0.2, dist: 15, y: 3 },
      pierPretzels: { x: -334, z: -27, yaw: 0, pitch: 0.2, dist: 17, y: 3 }, pierTackle: { x: -324, z: -24, yaw: -0.3, pitch: 0.2, dist: 17, y: 3 }, casting: { x: -80, z: 14, yaw: 0, pitch: 0.42, dist: 22, y: 4 },
      costume: { x: 27, z: 14, yaw: 0, pitch: 0.42, dist: 22, y: 4 }, arcade: { x: -223, z: -70, yaw: 0, pitch: 0.2, dist: 28, y: 4 }, parkTrucks: { x: 56, z: 270, yaw: -1.15, pitch: 0.24, dist: 34, y: 2 }, foodStalls: { x: -244, z: -66, yaw: 0, pitch: 0.2, dist: 30, y: 3 }, brightByte: { x: 3, z: -200, yaw: 0, pitch: 0.2, dist: 38, y: 5 }
    };
function exploreLaFront(pl) {
      const V = EXPLORE_LA_VIEWS[pl.id];
      const n = pl.node, dx = n && pl.door ? n.x - pl.door.x : 0, dz = n && pl.door ? n.z - pl.door.z : 0, side = Math.hypot(dx, dz) > 0.5 ? { yaw: Math.atan2(dx, dz) } : {};
      if (V) { const { x, z, ...rest } = V; return { ...side, ...rest, ...(x !== undefined ? { x: LA_ORIGIN.x + x } : {}), ...(z !== undefined ? { z: LA_ORIGIN.z + z } : {}) }; }
      const shop = laWorld && laWorld.shops && laWorld.shops[pl.id], g = shop && (shop.g || shop.frame);
      if (g && g.rotation && Number.isFinite(g.rotation.y)) return { yaw: g.rotation.y, pitch: 0.34, dist: 30 };
      return side;
    }
// Which world a place is in, and the view switched to it (js/latrip.js laViewWorld; nothing of his moves)
function exploreViewWorld(which) {
      if (typeof laViewWorld !== 'function') return which !== 'la';
      return laViewWorld(which);
    }
// The place last chosen (marked in the list) until the view goes back to him
let explorePlaceChosen = null;
function exploreGoToPlace(id) {
      if (id === 'kelo') { explorePlaceChosen = null; return exploreFlyToKelo(); }
      if (id === 'eyes' && typeof eyeCamStart === 'function') { exploreTogglePlaces(false); return eyeCamStart(); }
      if (id === 'shopvisit' && typeof shopVisitOpenChooser === 'function') { exploreTogglePlaces(false); return shopVisitOpenChooser(); }
      const p = explorePlaces().find(pl => pl.id === id);
      if (p) {
        // The Places list only shows a place: the camera and the map go there, he stays where he is
        const world = p.world || 'home';
        const inLA = typeof laTrip !== 'undefined' && laTrip.inLA;
        const other = (world === 'la') !== Boolean(inLA);
        const shown = exploreViewWorld(world);
        if (!shown) {
          if (typeof showToast === 'function') showToast('🚆 Los Angeles can be looked at once the LA expansion is on');
          exploreTogglePlaces(false);
          return;
        }
        explorePlaceChosen = id;
        // (an LA shop's block from home: once LA is there to look at, its storefront from the street)
        const front = world === 'la' ? exploreLaFrontOf(p) : null;
        const dest = front ? { ...p, ...front } : p;
        exploreFlyTo(other ? { ...dest, cut: true } : dest);
        if (typeof showToast === 'function') showToast(`📍 ${p.name}${other ? (inLA ? ' (home; Kelo-1 is in LA)' : ' (LA; Kelo-1 is at home)') : ''}`);
      }
      exploreTogglePlaces(false);
    }

function exploreRenderPlaces() {
      const list = document.getElementById('explorePlacesList');
      if (!list) return;
      const groups = {};
      explorePlaces().forEach(p => { (groups[p.group] = groups[p.group] || []).push(p); });
      list.innerHTML = `
        <div class="grid grid-cols-2 gap-1">
          <button type="button" data-place="kelo" class="explore-place explore-place-kelo"><i class="ph-bold ph-robot" data-hud-emoji="🤖" aria-hidden="true"></i><span>Where is Kelo-1?</span></button>
          <button type="button" data-place="eyes" class="explore-place explore-place-kelo"><i class="ph-bold ph-eye" data-hud-emoji="👀" aria-hidden="true"></i><span>Through his eyes</span></button>
          ${typeof shopVisitOpenChooser === 'function' && !exploreInLA() ? '<button type="button" data-place="shopvisit" class="explore-place explore-place-kelo col-span-2"><i class="ph-bold ph-factory" data-hud-emoji="🏭" aria-hidden="true"></i><span>Workshop: see every machine</span></button>' : ''}
        </div>
        ${Object.entries(groups).map(([g, items]) => `
          <div class="explore-place-group">${escapeHtml(g)}</div>
          <div class="grid grid-cols-2 gap-1">
            ${items.map(p => `<button type="button" data-place="${escapeHtml(p.id)}" class="explore-place${p.id === explorePlaceChosen ? ' is-selected' : ''}" aria-pressed="${p.id === explorePlaceChosen}"><span aria-hidden="true">${escapeHtml(p.icon)}</span><span class="min-w-0">${escapeHtml(p.name)}</span></button>`).join('')}
          </div>`).join('')}`;
    }

function exploreTogglePlaces(open) {
      const panel = document.getElementById('explorePlaces');
      const btn = document.getElementById('btnPlaces');
      if (!panel) return;
      const show = open === undefined ? panel.classList.contains('hidden') : open;
      if (show) exploreRenderPlaces();
      panel.classList.toggle('hidden', !show);
      btn?.setAttribute('aria-expanded', String(show));
      if (show) exploreHideSpotMenu();
    }

// --- Help card -----------------------------------------------------------------------------------
function exploreShowHelp(show) {
      const help = document.getElementById('exploreHelp');
      if (!help) return;
      help.classList.toggle('hidden', !show);
      help.classList.toggle('flex', show);
      if (show) {
        const auto = document.getElementById('exploreAutoReturn');
        if (auto) auto.checked = exploreCam.prefs.autoReturn;
        help.querySelector('[data-help-close]')?.focus();
      } else if (!exploreCam.prefs.helpSeen) {
        exploreCam.prefs.helpSeen = true;
        exploreSavePrefs();
      }
    }

// --- Buttons, joystick and the rest of the UI ----------------------------------------------------
function exploreUpdateUI() {
      const mode = state.cameraMode;
      document.querySelectorAll('[data-explore-mode]').forEach(b => {
        const on = b.getAttribute('data-explore-mode') === (mode === 'follow' || mode === 'eyes' || mode === 'inside' ? mode : 'explore');
        b.classList.toggle('explore-mode-on', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (typeof updateCameraButtonsUI === 'function') updateCameraButtonsUI();
    }

function exploreBindButtons() {
      document.querySelectorAll('[data-explore-mode]').forEach(b => b.addEventListener('click', () => {
        const m = b.getAttribute('data-explore-mode');
        if (m === 'follow') exploreFlyToKelo();
        else if (m === 'eyes') eyeCamStart();
        else if (m === 'inside') insideCamStart();
        else { exploreLetGo(); exploreTakeOver('pan'); exploreSetMode('explore'); }
      }));
      document.getElementById('btnPlaces')?.addEventListener('click', () => exploreTogglePlaces());
      document.getElementById('btnClosePlaces')?.addEventListener('click', () => exploreTogglePlaces(false));
      document.getElementById('explorePlacesList')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-place]');
        if (b) exploreGoToPlace(b.getAttribute('data-place'));
      });
      document.querySelectorAll('[data-explore-help]').forEach(b => b.addEventListener('click', () => exploreShowHelp(true)));
      document.querySelectorAll('[data-help-close]').forEach(b => b.addEventListener('click', () => exploreShowHelp(false)));
      document.getElementById('exploreHelp')?.addEventListener('click', (e) => { if (e.target.id === 'exploreHelp') exploreShowHelp(false); });
      document.querySelectorAll('[data-where-kelo]').forEach(b => b.addEventListener('click', () => exploreFlyToKelo()));
      const auto = document.getElementById('exploreAutoReturn');
      auto?.addEventListener('change', () => { exploreCam.prefs.autoReturn = auto.checked; exploreSavePrefs(); });
      document.getElementById('exploreSpotMenu')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-spot]');
        if (b) exploreSpotAction(b.getAttribute('data-spot'));
      });

      // Hold-to-move buttons (the desktop pad and the touch buttons)
      document.querySelectorAll('[data-hold]').forEach(b => {
        const key = b.getAttribute('data-hold');
        const stop = () => { exploreCam.held[key] = false; };
        b.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          exploreCam.held[key] = true;
          try { b.setPointerCapture(e.pointerId); } catch (err) {}
        });
        const activation = e => e.key === ' ' || e.key === 'Enter';
        b.addEventListener('keydown', e => {
          if (!activation(e)) return;
          e.preventDefault();
          exploreCam.held[key] = true;
        });
        b.addEventListener('keyup', e => { if (activation(e)) stop(); });
        b.addEventListener('blur', stop);
        b.addEventListener('pointerup', stop);
        b.addEventListener('pointercancel', stop);
        b.addEventListener('lostpointercapture', stop);
        b.addEventListener('contextmenu', e => e.preventDefault());
      });

      // The old camera buttons (World tab) now fly smoothly
      document.addEventListener('click', (e) => {
        const b = e.target.closest && e.target.closest('.cam-btn');
        if (!b) return;
        e.stopPropagation();
        e.preventDefault();
        const cam = b.getAttribute('data-cam');
        if (typeof menuShowWorld === 'function') menuShowWorld();   // (the visit's list of floors lies over the world too, under the menu)
        if (cam === 'follow') {
          return exploreFlyToKelo();
        }
        if (cam === 'eyes' && typeof eyeCamStart === 'function') return eyeCamStart();
        if (cam === 'visit' && typeof shopVisitOpenChooser === 'function') return shopVisitOpenChooser();
        if (cam === 'bird') {
          const k = exploreKeloSpot();
          return exploreFlyTo({ x: k.x, z: k.z, dist: 60, pitch: 1.2 });
        }
        const place = { overview: 'valley', house: 'house', storehouse: 'storehouse', cafes: 'cafes' }[cam];
        if (place) exploreGoToPlace(place);
      }, true);

      // Click anywhere else closes the Places list and the spot menu. Any click or key counts as
      // someone being here, so the idle "go back to Kelo-1" waits
      document.addEventListener('keydown', () => { exploreCam.lastInput = Date.now(); }, true);
      document.addEventListener('pointerdown', (e) => {
        exploreCam.lastInput = Date.now();
        const t = e.target;
        if (!t.closest) return;
        if (!t.closest('#explorePlaces, #btnPlaces')) exploreTogglePlaces(false);
        if (!t.closest('#exploreSpotMenu') && t !== renderer.domElement) exploreHideSpotMenu();
      }, true);
    }

function exploreBindJoystick() {
      const pad = document.getElementById('exploreJoystick');
      const knob = document.getElementById('exploreJoystickKnob');
      if (!pad || !knob) return;
      const move = (e) => {
        const r = pad.getBoundingClientRect();
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2 - 14;
        let dx = e.clientX - cx, dy = e.clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > max) { dx *= max / len; dy *= max / len; }
        knob.style.transform = `translate(${dx}px, ${dy}px)`;
        const dead = 0.12;
        const nx = dx / max, ny = dy / max;
        exploreCam.stick.x = Math.abs(nx) < dead ? 0 : nx;
        exploreCam.stick.y = Math.abs(ny) < dead ? 0 : ny;
      };
      const stop = (e) => {
        if (e.pointerId !== exploreCam.stick.id) return;
        exploreCam.stick.id = null;
        exploreCam.stick.x = exploreCam.stick.y = 0;
        knob.style.transform = '';
      };
      pad.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || exploreCam.stick.id != null) return;
        e.preventDefault();
        exploreCam.stick.id = e.pointerId;
        try { pad.setPointerCapture(e.pointerId); } catch (err) {}
        move(e);
      });
      pad.addEventListener('pointermove', (e) => { if (e.pointerId === exploreCam.stick.id) move(e); });
      pad.addEventListener('pointerup', stop);
      pad.addEventListener('pointercancel', stop);
      pad.addEventListener('lostpointercapture', stop);
    }

// On phones, keep the touch controls just above the activity panel at the bottom
let exploreLastGap = -1, exploreLastTop = -1, exploreLastBarBottom = -1;
function exploreFitToPanel() {
      const hud = document.getElementById('keloOverheadHUD');
      if (!hud) return;
      const r = hud.getBoundingClientRect();
      const vpBottom = (hud.parentElement && hud.parentElement.getBoundingClientRect().bottom) || window.innerHeight;
      const gap = Math.round(r.height > 0 ? Math.max(12, vpBottom - r.top + 10) : 12);
      if (gap !== exploreLastGap) {
        exploreLastGap = gap;
        document.documentElement.style.setProperty('--explore-above-panel', `${gap}px`);
      }
      // ...and the camera bar just below the status card at the top
      const card = document.getElementById('worldClockText')?.closest('.pointer-events-auto');
      if (card) {
        const top = Math.round(card.getBoundingClientRect().bottom + 8);
        if (top !== exploreLastTop) {
          exploreLastTop = top;
          document.documentElement.style.setProperty('--explore-top', `${top}px`);
        }
      }
      // ...and Places / EyeCam / Toasts below the camera bar (which may wrap onto two rows on narrow phones)
      const bar = document.getElementById('exploreBar');
      if (bar) {
        const barBottom = Math.round(bar.getBoundingClientRect().bottom + 8);
        if (barBottom !== exploreLastBarBottom) {
          exploreLastBarBottom = barBottom;
          document.documentElement.style.setProperty('--explore-bar-bottom', `${barBottom}px`);
        }
      }
    }

// --- Start up ------------------------------------------------------------------------------------
window.addEventListener('DOMContentLoaded', () => {
  if (typeof controls === 'undefined' || !controls || !renderer) return;
  exploreLoadPrefs();
  // This file handles the mouse and touch now; OrbitControls only aims the camera
  controls.enabled = false;
  if (typeof state.followCam === 'boolean') state.cameraMode = state.followCam ? 'follow' : 'explore';
  else {
    if (state.cameraMode !== 'explore') state.cameraMode = 'follow';
    state.followCam = state.cameraMode === 'follow';
  }
  exploreSyncFromCamera();
  exploreCam.ready = true;
  exploreBindPointer();
  exploreBindKeys();
  exploreBindButtons();
  exploreBindJoystick();
  exploreUpdateUI();
  exploreFitToPanel();
  window.addEventListener('resize', exploreFitToPanel);
  window.addEventListener('kelo-viewport-resize', exploreFitToPanel);
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(exploreFitToPanel);
    const hud = document.getElementById('keloOverheadHUD');
    const card = document.getElementById('worldClockText')?.closest('.pointer-events-auto');
    const bar = document.getElementById('exploreBar');
    if (hud) ro.observe(hud);
    if (card) ro.observe(card);
    if (bar) ro.observe(bar);
  } else {
    if (typeof perfEvery === 'function') perfEvery(1500, exploreFitToPanel);
    else setInterval(exploreFitToPanel, 1500);
  }
  if (typeof initExploreMinimap === 'function') initExploreMinimap();
  // The first visit shows how it works (automated test browsers skip it so it doesn't cover what they click)
  if (!exploreCam.prefs.helpSeen && !navigator.webdriver) setTimeout(() => exploreShowHelp(true), 1200);
});
