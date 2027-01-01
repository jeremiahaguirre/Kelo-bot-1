// Kelo-bot-1 — js/followcam.js
// Loaded after js/hud.js. Provides:
//   1. HUD "Jump to Kelo" (snaps camera target to Kelo) & "Active Job" (jumps to current job site)
//   2. The view while following him: third person over his shoulder, indoors and out (fcamFrame).
//   3. Smooth chase-cam presets when Kelo drives a vehicle or pilots a boat/aircraft, using
//      frame-rate independent damping (1 - exp(-k * dt)) and slerped vehicle heading.
//   4. Yields cleanly whenever eyecam, shopvisit, basement/indoor, explore, bird, or preset views are active.
//   All top-level symbols use the `fcam` / `FCAM_` prefix to avoid global name collisions.

const FCAM_CHASE_PRESETS = {
  boat:  { dist: 24.0, pitch: 0.44, yawRate: 2.2, distRate: 2.6, pitchRate: 2.6 }, // wider, higher chase over water
  air:   { dist: 28.0, pitch: 0.36, yawRate: 2.0, distRate: 2.4, pitchRate: 2.4 },
  heavy: { dist: 17.5, pitch: 0.35, yawRate: 3.0, distRate: 3.2, pitchRate: 3.2 },
  bike:  { dist: 12.5, pitch: 0.28, yawRate: 3.8, distRate: 3.5, pitchRate: 3.5 },
  land:  { dist: 14.5, pitch: 0.32, yawRate: 3.4, distRate: 3.2, pitchRate: 3.2 }
};

const fcamState = {
  ridingId: null,
  ridingMode: null,
  headingReady: false,
  applyingPreset: false,
  targetDist: 14.5,
  targetPitch: 0.32,
  lastUserOrbitAt: 0
};

// Pre-allocated temps for zero per-frame allocations
const fcamQuatCur = new THREE.Quaternion();
const fcamQuatGoal = new THREE.Quaternion();
const fcamUpVec = new THREE.Vector3(0, 1, 0);
const fcamFwdVec = new THREE.Vector3();
const fcamTmpTarget = new THREE.Vector3();
const fcamTmpOffset = new THREE.Vector3();

function fcamDamp(k, dt) {
  return 1 - Math.exp(-k * Math.max(0, Math.min(0.25, dt || 1 / 60)));
}

function fcamWrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function fcamNoteUserOrbit() {
  fcamState.lastUserOrbitAt = Date.now();
  fcamState.applyingPreset = false;
}

function fcamVehiclePreset(v, ridingMode) {
  if (ridingMode === 'water' || (v && v.kind === 'boat')) return FCAM_CHASE_PRESETS.boat;
  if (ridingMode === 'air' || (v && v.kind === 'air')) return FCAM_CHASE_PRESETS.air;
  const k = v && v.kind ? String(v.kind) : '';
  if (k === 'bike') return FCAM_CHASE_PRESETS.bike;
  if (/^(dozer|grader|excavator|combine|paver|soilroller|tandemroller|truck|graintruck|mixer|wrecker|farmbigtractor)$/.test(k)) {
    return FCAM_CHASE_PRESETS.heavy;
  }
  return FCAM_CHASE_PRESETS.land;
}

function fcamIsYielded() {
  if (typeof state === 'undefined') return true;
  const mode = state.cameraMode;
  if (mode !== 'follow') return true;
  if (typeof eyeCam !== 'undefined' && eyeCam.on) return true;
  if (typeof shopVisit !== 'undefined' && shopVisit.on) return true;
  if (typeof basementCamClaims === 'function' && basementCamClaims()) return true;
  if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return true;
  if (typeof CAMERA_PRESET_VIEWS !== 'undefined' && CAMERA_PRESET_VIEWS[mode]) return true;
  if (typeof exploreCam !== 'undefined' && exploreCam.fly) return true;
  if (typeof laTrip !== 'undefined' && (laTrip.shot || laTrip.room || (laTrip.cam && laTrip.train))) return true;
  if (document.getElementById('keloViewer')) return true;
  return false;
}

// What he drives, or is just climbing out of: until both his feet are down it is still his. Off the seat it was a thing in the way at once: the lens came in
// to walking distance right through the machine, all of it faded, and he hung in the air with his arms out (BUG-647)
function fcamClimbsOut() {
  const c = !state.riding && typeof keloClip !== 'undefined' ? keloClip.cur : null;
  return c && c.A && c.A.name === 'drive' && c.phase === 'out' && typeof keloCab !== 'undefined' && keloCab.last && keloCab.last.id || null;
}
function fcamRide() { return state.riding || fcamClimbsOut(); }
// While he climbs out: the view a little nearer and round to the door's side
const FCAM_CLIMB = { near: 0.62, side: 0.65 };

// Called each frame from exploreCameraUpdate() before exploreClampState(goal)
function fcamChaseUpdate(dt) {
  if (fcamIsYielded()) return;
  if (typeof exploreCam === 'undefined' || !exploreCam.goal || typeof keloGroup === 'undefined' || !keloGroup) return;

  const ride = fcamRide(), climbs = Boolean(ride) && !state.riding;
  if (!ride) {
    if (fcamState.ridingId !== null) {
      fcamState.ridingId = null;
      fcamState.ridingMode = null;
      fcamState.headingReady = false;
      fcamState.applyingPreset = false;
    }
    return;
  }

  const v = Array.isArray(state.vehicles) ? state.vehicles.find(x => x.id === ride) : null;
  const ridingMode = climbs && fcamState.ridingId === ride ? fcamState.ridingMode : state.ridingMode || (v && v.kind === 'boat' ? 'water' : v && v.kind === 'air' ? 'air' : 'land');
  const preset = fcamVehiclePreset(v, ridingMode);

  if (fcamState.ridingId !== ride || fcamState.ridingMode !== ridingMode || fcamState.climbs !== climbs) {
    if (fcamState.ridingId !== ride) fcamState.headingReady = false;
    fcamState.climbs = climbs;
    fcamState.ridingId = ride;
    fcamState.ridingMode = ridingMode;
    fcamState.targetDist = climbs ? Math.min(preset.dist, Math.max(FCAM_OUT.dist, preset.dist * FCAM_CLIMB.near)) : preset.dist;
    fcamState.targetPitch = preset.pitch;
    fcamState.applyingPreset = true;
  }

  // Smoothly slerp vehicle heading quaternion for jitter-free chase alignment
  // (climbing out he turns: the view keeps to the way he last drove)
  const heading = climbs && Number.isFinite(fcamState.heading) ? fcamState.heading : Number.isFinite(state.botRotY) ? state.botRotY : 0;
  fcamState.heading = heading;
  fcamQuatGoal.setFromAxisAngle(fcamUpVec, heading);
  if (!fcamState.headingReady) {
    fcamQuatCur.copy(fcamQuatGoal);
    fcamState.headingReady = true;
  } else {
    fcamQuatCur.slerp(fcamQuatGoal, fcamDamp(preset.yawRate, dt));
  }
  fcamFwdVec.set(0, 0, 1).applyQuaternion(fcamQuatCur);
  let wantYaw = Math.atan2(fcamFwdVec.x, fcamFwdVec.z) + Math.PI;
  if (climbs && v) { const k = keloGroup.position, d = fcamWrapAngle(Math.atan2(k.x - v.x, k.z - v.z) - wantYaw); wantYaw += Math.max(-FCAM_CLIMB.side, Math.min(FCAM_CLIMB.side, d)); }

  const g = exploreCam.goal;
  const k = exploreCam.keys || {};
  const h = exploreCam.held || {};
  const userTurning = Boolean(
    (exploreCam.drag && exploreCam.drag.moved) ||
    h.turnLeft || h.turnRight || h.zoomIn || h.zoomOut || h.tiltUp || h.tiltDown ||
    k.KeyQ || k.KeyE || k.Equal || k.NumpadAdd || k.Minus || k.NumpadSubtract || k.KeyR || k.KeyF
  );
  if (userTurning) fcamNoteUserOrbit();

  // Align camera behind vehicle unless the user recently orbited manually
  if (Date.now() - fcamState.lastUserOrbitAt > 3500) {
    const dy = fcamWrapAngle(wantYaw - g.yaw);
    // (at most FCAM_TURN_RIDE: getting into a vehicle that faces the other way swung the view round at 3 radians a
    // second, the lens 12 units out)
    const most = FCAM_TURN_RIDE * Math.min(dt || 1 / 60, 0.1);
    g.yaw += Math.max(-most, Math.min(most, dy * fcamDamp(preset.yawRate, dt)));
  }

  // Gently apply chase distance & pitch preset on boarding until settled or user adjusts
  if (fcamState.applyingPreset) {
    const kd = fcamDamp(preset.distRate, dt);
    const kp = fcamDamp(preset.pitchRate, dt);
    g.dist += (fcamState.targetDist - g.dist) * kd;
    g.pitch += (fcamState.targetPitch - g.pitch) * kp;
    if (Math.abs(fcamState.targetDist - g.dist) < 0.08 && Math.abs(fcamState.targetPitch - g.pitch) < 0.005) {
      fcamState.applyingPreset = false;
    }
  }
}

// ---------------------------------------------------------------------------------------------------
// Following him on foot, indoors and out: a third-person view over his right shoulder.
//   - The view turns to stay behind the way he walks (or faces, once he has stood a moment). The player can
//     turn, tip and zoom it; FCAM_ORBIT_MS after the last touch it goes back behind him, the zoom stays.
//   - What comes between the lens and him fades and comes back; the view does not zoom in for it.
//   - The distance is one length outdoors and a shorter one under a roof, changed over about half a second.
//     It is drawn in only when the lens cannot get to where it belongs (a wall behind him) for FCAM_BLOCK_S,
//     and let out again only after FCAM_CLEAR_S without one, both at a limited speed.
//   - The lens is a thing in the world: it moves with him and never goes through a wall, a roof or a machine
//     (js/explore.js exploreArmSlide stops it FCAM's clearance short and slides it along).
// Driving, the same lens follows at the vehicle's own distance (FCAM_CHASE_PRESETS, fcamChaseUpdate).
const FCAM_OUT = { dist: 6.2, pitch: 0.24 }, FCAM_IN = { dist: 3.7, pitch: 0.15 }, FCAM_LIFT = { dist: 2.4, pitch: 0.12 };
const FCAM_SIDE = 0.75, FCAM_UP = 0.3;      // what it looks at: this far right of his chest and above it
// Indoors: his head and upper body belong in the picture, his head at most about a third of its height. So the view is a
// little wider there, aims lower on him, and takes a seat with at least FCAM_NEED of room (fcamSeat): to one side of
// behind him or higher up, looking down
const FCAM_FOV_IN = 56, FCAM_UP_IN = 0.02, FCAM_NEED = 2.8;
const FCAM_ORBIT_MS = 3000;
const FCAM_ZOOM = [0.6, 2.4];               // the player's zoom, as a share of the usual distance
const FCAM_BLOCK_S = 0.3, FCAM_CLEAR_S = 1.4, FCAM_LOST_S = 1.5, FCAM_OUTSIDE_S = 4, FCAM_SHUT_S = 1.6;
const FCAM_IN_SPEED = 5, FCAM_OUT_SPEED = 1.8;   // units a second, drawing in and letting out (faster out of a very close view)
const FCAM_RIDE_CLEAR_S = 2, FCAM_RIDE_OUT = 4;   // (at the wheel: in once, and out again when there has been room for that long, BUG-823)
const FCAM_RIDE_STAY = [0.6, 1.3];          // (from so near to so far off, as a share of its length, it may stay where it is when its place is shut off)
const FCAM_RISE_S = 1.2;                    // (...and as long as this it may be on its way up over what is behind the vehicle)
const FCAM_CORNER_S = 0.35;                 // so long before a house of LA comes between them it follows him round
const FCAM_MIN = 1.2;                       // never drawn in closer than this
const FCAM_RIDE_TOP = 22;                   // units a second, the lens at the wheel, whatever makes it move
const FCAM_LENS_SPEED = 5;                  // the lens catches up with where it belongs at this much a second...
const FCAM_STEP_QUICK = 3;                  // from one of his steps to the next no more than this times faster (it shot off at 30 a second as he set off in the garage, BUG-761)
const FCAM_LENS_TOP = 11;                   // ...faster from further off, up to this
const FCAM_PAST = 1;                        // on foot it goes round him this far off, not through him
const FCAM_SWING = 4.5;                     // radians a second at most that the picture turns, whatever comes near the lens (the player's own hand and a cut are free)
const FCAM_TURN = 1.7;                      // radians a second at most, going behind him
const FCAM_TURN_RIDE = 1.4;                 // ...and behind a vehicle he drives, further off
const FCAM_ROOF = 14;                       // something solid this close over his head: he is indoors
const FCAM_FADE_TO = 0.16, FCAM_FADE_OUT_S = 0.16, FCAM_FADE_BACK_S = 0.45, FCAM_FADE_HOLD_S = 1.2;   // (seconds it stays faded once nothing asks for it: with 0.4 it came and went with every swing of his arm, BUG-424)

const fcamView = {
  on: false, p: { x: 0, y: 0, z: 0 }, s: { x: 0, y: 0, z: 0 }, yaw: 0, yawV: 0, side: FCAM_SIDE, reach: 99, blockT: 0, clearT: 0, short: false,
  stuckT: 0, zoom: 1, wrote: null, base: FCAM_OUT.dist, basePitch: FCAM_OUT.pitch, inside: false, insideT: 0, roofAt: -1e9, roofNow: false,
  trail: [], still: 0, last: null, turnTo: null, back: null, tight: 0, bias: 0, lift: 0, inK: 0, fov: 0, near: 0, seatOk: 0, biasAt: 0, cuts: 0, lookAt: 0
};
const fcamRay = new THREE.Raycaster(), fcamRayO = new THREE.Vector3(), fcamRayD = new THREE.Vector3(), fcamHits = [];
const fcamChest = new THREE.Vector3(), fcamSpot = new THREE.Vector3(), fcamPivot = new THREE.Vector3();
let fcamList = [], fcamOwn = null;

// Does this view place the camera? (js/explore.js, and js/basements.js for his trips inside: down in a
// basement the cutaway keeps its own look into the pit)
function fcamViewOn() {
  if (typeof state === 'undefined' || state.cameraMode !== 'follow' || typeof exploreCam === 'undefined' || exploreCam.fly) return false;
  if (typeof keloGroup === 'undefined' || !keloGroup || typeof exploreArmSlide !== 'function') return false;
  if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.cutLevel > 0) return false;
  return true;
}

// Is the lens in the room with him? His visits take a front wall off, or thin it out, to look in from outside; from
// in here that wall is a wall again, or the outside shows through it (BUG-116). The box is the building's, top its
// eaves. was: it has been in since the visit began, and the wall stays on until the visit or this view ends
// Through his eyes the lens is always in there with him: Workshop North's walls and roof were off and he looked out over the
// meadow (BUG-313).
function fcamEyesOn() { return typeof state !== 'undefined' && state.cameraMode === 'eyes' && typeof camera !== 'undefined' && !(typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.cutLevel > 0); }
function fcamLensInRoom(x0, x1, z0, z1, top, was) {
  const eyes = fcamEyesOn();
  if (!eyes && (!fcamViewOn() || !fcamView.on)) return false;
  const p = eyes ? camera.position : fcamView.p;
  return Boolean(was) || (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && p.y < top);
}

// Solid for the lens: drawn and not see-through, or see-through only because it is faded here
// (and drawn at all: the cafe's plain shell, put away behind its real front, was still faded here, and nothing but that stood in the doorway: the lens stayed on the
// sill behind him for 3 s and he was 13 u off)
function fcamSolid(o) { return (fcamFades.has(o) && !fcamPutAway(o)) || exploreArmShownSolid(o) || (fcamCabPane(o) && fcamShown(o)); }
const fcamPutAway = o => { for (let p = o; p; p = p.parent) if (p.visible === false) return true; return false; };
// A window of something on wheels. What is see-through is nothing to the lens, and as he ran back along the mixer from the farm's gate it slid over the bonnet, in through the
// windscreen, and for two seconds the picture was the inside of the cab. It stays outside
const fcamPanes = new WeakMap(), fcamShown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
function fcamCabPane(o) {
  if (!/_(glass|windshield)$/.test(o.name)) return false;
  let is = fcamPanes.get(o); if (is) return true;
  if (typeof vehicleMeshes !== 'undefined') for (let p = o.parent; p && !is; p = p.parent) for (const id in vehicleMeshes) if (vehicleMeshes[id] === p) { is = true; break; }
  if (is) fcamPanes.set(o, true); return Boolean(is);
}
function fcamIsOwn(o) {
  if (typeof fcamRig !== 'undefined' && fcamRig.root && fcamRigOwns(o)) return true;
  if (!fcamOwn) return false;
  for (let p = o; p; p = p.parent) if (p === fcamOwn) return true;
  return false;
}
// --- Rays for the lens. It asks for dozens a frame, and three's own raycaster took 8 ms a frame for them among the
// machines of the north building: every triangle of every mesh it came near. Here each mesh near him keeps its box in
// the world and its triangles in small groups with a box each, so a ray looks only at the few it can meet. Both sides
// of a face count (a lens is no more allowed out through the back of a wall than in through its front).
const fcamGeos = new WeakMap();    // geometry -> { tri: 9 numbers a triangle, box: 6 numbers a group, v }
const fcamMeshes = new WeakMap();  // mesh -> { m: the matrix it was worked out for, inv, box, geo }
const FCAM_GROUP = 16;             // triangles in a group
const FCAM_BLOCK = 16;             // groups in a block
function fcamGeo(g) {
  const pos = g.attributes.position, idx = g.index, v = pos.version + '|' + (idx ? idx.version : '') + '|' + g.drawRange.start + '|' + g.drawRange.count;
  let c = fcamGeos.get(g);
  if (c && c.v === v) return c;
  const n0 = Math.max(0, g.drawRange.start), n1 = Math.min(idx ? idx.count : pos.count, n0 + g.drawRange.count), n = Math.max(0, Math.floor((n1 - n0) / 3));
  const tri = new Float32Array(n * 9), box = new Float32Array(Math.ceil(n / FCAM_GROUP) * 6);
  for (let t = 0; t < n; t++) {
    const k = Math.floor(t / FCAM_GROUP) * 6;
    if (t % FCAM_GROUP === 0) { box[k] = box[k + 1] = box[k + 2] = Infinity; box[k + 3] = box[k + 4] = box[k + 5] = -Infinity; }
    for (let e = 0; e < 3; e++) {
      const i = idx ? idx.getX(n0 + t * 3 + e) : n0 + t * 3 + e, x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), q = t * 9 + e * 3;
      tri[q] = x; tri[q + 1] = y; tri[q + 2] = z;
      if (x < box[k]) box[k] = x; if (y < box[k + 1]) box[k + 1] = y; if (z < box[k + 2]) box[k + 2] = z;
      if (x > box[k + 3]) box[k + 3] = x; if (y > box[k + 4]) box[k + 4] = y; if (z > box[k + 5]) box[k + 5] = z;
    }
  }
  // (a whole house in one mesh has hundreds of groups: a box round every FCAM_BLOCK of them, looked at first)
  let far = null; const m = box.length / 6;
  if (m > FCAM_BLOCK * 2) {
    far = new Float32Array(Math.ceil(m / FCAM_BLOCK) * 6);
    for (let k = 0; k < m; k++) { const q = Math.floor(k / FCAM_BLOCK) * 6; for (let a = 0; a < 6; a++) { const w = box[k * 6 + a]; if (k % FCAM_BLOCK === 0 || (a < 3 ? w < far[q + a] : w > far[q + a])) far[q + a] = w; } }
  }
  c = { v, tri, box, far, n };
  fcamGeos.set(g, c);
  return c;
}
// A mesh near him. Whether it is solid now (drawn, with all it hangs in) is asked once a look, and only of what a ray comes near: of all of them it was a third of the look
class FcamThing {
  constructor(o, m, g, box, many, inv) { this.o = o; this.m = m; this.g = g; this.box = box; this.many = many; this.inv = inv; this.askedAt = -1; this.is = true; this.movedAt = -1e9; }
  get solid() { if (this.askedAt !== fcamLooks.n) { this.askedAt = fcamLooks.n; this.is = fcamSolid(this.o); } return this.is; }
  set solid(v) { this.askedAt = fcamLooks.n; this.is = v; }
}
const fcamLooks = { n: 0 };
// This frame's meshes: { o, solid, box (world), inv (world to its own) }
let fcamNear = [];
// The same list as in the frame before (it is made anew twice a second): what stood still is asked for its place every sixth frame, a sixth of them each frame, what is not about him and the lens half as often; what has
// moved in the last second every frame. Nothing moved: the same meshes again, and what was picked out of them is still good (fcamFeel, fcamCarsNear)
const FCAM_LOOK_PART = 6, FCAM_LOOK_MOVED = 60, fcamLast = { list: null, things: [], near: null };
function fcamLook(list, near) {
  fcamLooks.n++;
  const L = fcamLast, n = fcamLooks.n;
  if (near) { for (const o of list) { const c = fcamThing(o); if (c) near.push(c); } return; }
  if (L.list === list && L.things.length === list.length && L.near === fcamNear) {
    let moved = false;
    for (let i = 0; i < list.length; i++) {
      const c = L.things[i]; if (c && (i + n) % (c.by === fcamStretch.n ? FCAM_LOOK_PART : FCAM_LOOK_PART * 2) && !(n - c.movedAt < FCAM_LOOK_MOVED)) continue;
      const d = fcamThing(list[i], c); if (d !== c) { L.things[i] = d; if (d) d.movedAt = n; moved = true; }
    }
    if (moved) L.near = fcamNear = L.things.filter(Boolean);
    return;
  }
  L.list = list; L.things = list.map(o => fcamThing(o)); L.near = fcamNear = L.things.filter(Boolean);
}
// What is known of one mesh, worked out again only when it has moved; null: it has no shape
function fcamThing(o, c = fcamMeshes.get(o)) {
    const e = o.matrixWorld.elements, many = o.isInstancedMesh || o.isBatchedMesh;
    // (many of one shape: also as long as none of them was put elsewhere or taken out)
    let same = Boolean(c) && c.g === o.geometry && (!many || (o.isInstancedMesh && o.boundingBox && c.at === o.instanceMatrix.version && c.count === o.count && c.top === o.boundingBox.max.x + o.boundingBox.max.y + o.boundingBox.max.z - o.boundingBox.min.x - o.boundingBox.min.y - o.boundingBox.min.z));
    // (where its middle is and three of its axes: whatever moves, turns or grows changes one of them)
    if (same) { const m = c.m; same = m[12] === e[12] && m[13] === e[13] && m[14] === e[14] && m[0] === e[0] && m[5] === e[5] && m[10] === e[10] && m[8] === e[8] && m[4] === e[4]; }
    if (!same) {
      if (!many && !o.geometry.boundingBox) o.geometry.computeBoundingBox();
      if (many && !o.boundingBox && o.computeBoundingBox) o.computeBoundingBox();
      const bb = many ? o.boundingBox : o.geometry.boundingBox;
      if (!bb || !(bb.max.x >= bb.min.x)) return null;
      const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        const x = i & 1 ? bb.max.x : bb.min.x, y = i & 2 ? bb.max.y : bb.min.y, z = i & 4 ? bb.max.z : bb.min.z;
        for (let a = 0; a < 3; a++) { const w = e[a] * x + e[4 + a] * y + e[8 + a] * z + e[12 + a]; if (w < box[a]) box[a] = w; if (w > box[3 + a]) box[3 + a] = w; }
      }
      c = new FcamThing(o, Array.from(e), o.geometry, box, many, new THREE.Matrix4().copy(o.matrixWorld).invert().elements);
      if (o.isInstancedMesh) { c.at = o.instanceMatrix.version; c.count = o.count; c.top = bb.max.x + bb.max.y + bb.max.z - bb.min.x - bb.min.y - bb.min.z; }
      fcamMeshes.set(o, c);
    }
    return c;
}
// Does the line o + t d, t0 <= t <= t1, meet the box at B[k..k+5]?
function fcamMeets(B, k, ox, oy, oz, dx, dy, dz, t0, t1) {
  if (dx > 1e-12 || dx < -1e-12) { let a = (B[k] - ox) / dx, b = (B[k + 3] - ox) / dx; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; } else if (ox < B[k] || ox > B[k + 3]) return false;
  if (dy > 1e-12 || dy < -1e-12) { let a = (B[k + 1] - oy) / dy, b = (B[k + 4] - oy) / dy; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; } else if (oy < B[k + 1] || oy > B[k + 4]) return false;
  if (dz > 1e-12 || dz < -1e-12) { let a = (B[k + 2] - oz) / dz, b = (B[k + 5] - oz) / dz; if (a > b) { const c = a; a = b; b = c; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false; } else if (oz < B[k + 2] || oz > B[k + 5]) return false;
  return true;
}
// The first hit on one mesh between near and far along d (a unit direction in the world), or Infinity
function fcamMeshHit(c, o, d, near, far) {
  if (!fcamMeets(c.box, 0, o.x, o.y, o.z, d.x, d.y, d.z, near, far)) return Infinity;
  if (c.lot) return fcamLotHit(c, o, d, near, far);
  if (c.many) {
    fcamRay.set(fcamRayO.set(o.x, o.y, o.z), fcamRayD.set(d.x, d.y, d.z));
    fcamRay.near = near; fcamRay.far = far; fcamRay.camera = camera; fcamHits.length = 0;
    c.o.raycast(fcamRay, fcamHits);
    let h = Infinity;
    for (const q of fcamHits) if (q.distance < h) h = q.distance;
    return h;
  }
  const I = c.inv, G = fcamGeo(c.g), T = G.tri, B = G.box, F = G.far, jump = FCAM_BLOCK * 6;
  // (into the mesh's own space, the direction not made a unit again: t stays the distance in the world)
  const ox = I[0] * o.x + I[4] * o.y + I[8] * o.z + I[12], oy = I[1] * o.x + I[5] * o.y + I[9] * o.z + I[13], oz = I[2] * o.x + I[6] * o.y + I[10] * o.z + I[14];
  const dx = I[0] * d.x + I[4] * d.y + I[8] * d.z, dy = I[1] * d.x + I[5] * d.y + I[9] * d.z, dz = I[2] * d.x + I[6] * d.y + I[10] * d.z;
  const lots = c.o && c.o.userData && c.o.userData.lotAt && (c.o.userData.lotOut || fcamLotSkip.all) ? c.o.userData : null;   // (js/fadelots.js)
  let best = Infinity, end = far;
  for (let k = 0, g = 0; k < B.length; k += 6, g += FCAM_GROUP) {
    if (F && k % jump === 0 && !fcamMeets(F, k / FCAM_BLOCK, ox, oy, oz, dx, dy, dz, near, end)) { k += jump - 6; g += (FCAM_BLOCK - 1) * FCAM_GROUP; continue; }
    if (!fcamMeets(B, k, ox, oy, oz, dx, dy, dz, near, end)) continue;
    for (let t = g, last = Math.min(G.n, g + FCAM_GROUP); t < last; t++) {
      const q = t * 9, ax = T[q], ay = T[q + 1], az = T[q + 2], ex = T[q + 3] - ax, ey = T[q + 4] - ay, ez = T[q + 5] - az, fx = T[q + 6] - ax, fy = T[q + 7] - ay, fz = T[q + 8] - az;
      const px = dy * fz - dz * fy, py = dz * fx - dx * fz, pz = dx * fy - dy * fx, det = ex * px + ey * py + ez * pz;
      if (det > -1e-14 && det < 1e-14) continue;
      const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) / det;
      if (u < -1e-6 || u > 1.000001) continue;
      const rx = sy * ez - sz * ey, ry = sz * ex - sx * ez, rz = sx * ey - sy * ex, v = (dx * rx + dy * ry + dz * rz) / det;
      if (v < -1e-6 || u + v > 1.000001) continue;
      const h = (fx * rx + fy * ry + fz * rz) / det;
      if (h >= near && h <= end && !(lots && fcamLotGone(lots, t))) { best = h; end = h; }
    }
  }
  return best;
}
// Most of its rays are feelers, a hand or two long, all round the lens (a dozen a frame, each asked every one of the 170 meshes in the farm's yard): those ask only
// what is about the lens, picked out once for as long as they start near the same spot
const FCAM_FEEL = { far: 1.2, off: 1, of: null, x: 0, y: 0, z: 0, list: [] };
function fcamFeel(o) {
  const F = FCAM_FEEL, R = F.far + F.off;
  if (F.of === fcamNear && Math.abs(o.x - F.x) <= F.off && Math.abs(o.y - F.y) <= F.off && Math.abs(o.z - F.z) <= F.off) return F.list;
  F.of = fcamNear; F.x = o.x; F.y = o.y; F.z = o.z;
  const W = fcamStretch, from = W.of === fcamNear && Math.hypot(o.x - W.x, o.y - W.y, o.z - W.z) + R * 1.75 <= W.r ? W.list : fcamNear;   // (all of it within what is about him and the lens)
  return F.list = from.filter(c => { const b = c.box; return b[0] <= o.x + R && b[3] >= o.x - R && b[1] <= o.y + R && b[4] >= o.y - R && b[2] <= o.z + R && b[5] >= o.z - R; });
}
// The long ones run between him and the lens, or not far beside: they ask only what comes near that stretch, picked out once for as long as both stay within a unit of it
const fcamStretch = { n: 0, of: null, x: 0, y: 0, z: 0, r: 0, list: [] };
function fcamStretchTo(S, P, dist) {
  const F = fcamStretch, x = (S.x + P.x) / 2, y = (S.y + P.y) / 2, z = (S.z + P.z) / 2, r = Math.max(dist, Math.hypot(S.x - P.x, S.y - P.y, S.z - P.z)) / 2 + 2.6;
  if (F.of === fcamNear && r <= F.r && r > F.r - 3 && Math.hypot(x - F.x, y - F.y, z - F.z) <= F.r - r) return;
  const R = F.r = r + 1.5; F.of = fcamNear; F.x = x; F.y = y; F.z = z;
  F.n++; F.list = fcamNear.filter(c => { const b = c.box, u = Math.max(b[0] - x, x - b[3], 0), v = Math.max(b[1] - y, y - b[4], 0), w = Math.max(b[2] - z, z - b[5], 0); if (!(u * u + v * v + w * w <= R * R)) return false; c.by = F.n; return true; });
}
function fcamAlong(o, d, far) {
  const F = fcamStretch; if (F.of !== fcamNear) return fcamNear;
  const x = o.x - F.x, y = o.y - F.y, z = o.z - F.z, R = F.r * F.r; if (x * x + y * y + z * z > R) return fcamNear;
  const u = x + d.x * far, v = y + d.y * far, w = z + d.z * far; return u * u + v * v + w * w > R ? fcamNear : F.list;
}
// The distance along d (a unit direction) from o to the first solid thing between near and far (any: hidden ones too)
function fcamCast(o, d, near, far, any) {
  let best = fcamBoxes.length ? fcamBoxCast(o, d, near, far) : Infinity;
  for (const c of far <= FCAM_FEEL.far ? fcamFeel(o) : fcamAlong(o, d, far)) {
    if (!fcamMeets(c.box, 0, o.x, o.y, o.z, d.x, d.y, d.z, near, far < best ? far : best)) continue;
    if (!any && (!c.solid || fcamOpened.has(c.o))) continue;
    const h = fcamMeshHit(c, o, d, near, Math.min(far, best));
    if (h < best) { best = h; fcamCast.hit = c.o; }
  }
  return best;
}
// A whole city was thrown away (js/shaderwarm.js shaderWarmForget): what the lens last met there kept all of it in memory
function fcamForget(...roots) {
  const gone = o => { for (; o; o = o.parent) if (roots.includes(o)) return true; return false; };
  if (gone(fcamCast.hit)) fcamCast.hit = null;
  if (typeof fcamLotsForget === 'function') fcamLotsForget(gone);
  for (let i = fcamWarmLine.length - 1; i >= 0; i--) if (gone(fcamWarmLine[i].o)) fcamWarmLine.splice(i, 1);
  fcamOpened.forEach((t, o) => { if (gone(o)) fcamOpened.delete(o); });
  const rows = typeof window !== 'undefined' && window.KELO_ROWS;
  if (rows && rows.some(q => gone(q[0]))) {
    window.KELO_ROWS = rows.filter(q => !gone(q[0])); fcamRowNear = []; fcamRowAt.t = -1e9;
    for (const r of fcamRowOut) if (gone(r.parts[0])) { r.kin.forEach(g => { const f = fcamFades.get(g); if (f) fcamFadeEnd(g, f); g.dispose(); }); fcamRowOut.delete(r); }
  }
}
// A door that shut again behind him, with the lens still on the other side: his own steps run through it. It
// fades, and once it has the lens goes through where he went. (a and b: two of his steps, one after the other)
const fcamOpened = new Map();   // mesh -> when it stops being open to the lens (performance.now())
fcamCast.open = (a, b) => {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z);
  if (L < 1e-4 || fcamCast(a, { x: x / L, y: y / L, z: z / L }, 0, L + EXPLORE_ARM_KEEP) >= L + EXPLORE_ARM_KEEP) return;
  const o = fcamCast.hit;
  if (o && o.userData.lotAt) { fcamLotOpen(a, { x: x / L, y: y / L, z: z / L }, L + EXPLORE_ARM_KEEP); return; }
  if (!o || !fcamFadeable(o)) return;
  if (!fcamFades.has(o)) fcamFadeKeep(o, performance.now());
  const f = fcamFades.get(o);
  if (!f) return;
  f.hold = Math.max(f.hold, 1.5);
  if (f.k > 0.8) fcamOpened.set(o, performance.now() + 1500);
};
// Los Angeles's buildings are whole blocks in one mesh, too big for the list: their boxes stand for them
let fcamBoxes = [];
const FCAM_ROOF_DOWN = 0.9;   // what the lens looks at is 1.8 over the floor he stands on: nearer to a roof than this he goes down through it, he does not stand on it
function fcamBoxCast(o, d, near, far) {
  let best = Infinity;
  for (const b of fcamBoxes) {
    let t0 = near, t1 = far;
    const slab = (p, v, lo, hi) => {
      if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) t1 = -1; return; }
      const a = (lo - p) / v, c = (hi - p) / v;
      t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c));
    };
    slab(o.x, d.x, b.x - b.hw, b.x + b.hw); slab(o.z, d.z, b.z - b.hd, b.z + b.hd); slab(o.y, d.y, -1e3, b.roof);
    if (t0 <= t1 && t0 < best) best = t0;
  }
  return best;
}
// The boxes, and what never fades: LA's joined meshes (js/fadelots.js: all but the lots in them), the farm's houses
const fcamWallsOf = { of: null, list: [] };
function fcamWallMeshes() { const W = fcamWallsOf; if (W.of !== fcamNear) { W.of = fcamNear; W.list = fcamNear.filter(c => c.o && c.o.userData && (c.o.userData.lotAt || c.o.userData.lotWall || c.o.userData.fcamKeep)); } return W.list; }
function fcamWallsCast(o, d, near, far) {
  let best = fcamBoxes.length ? fcamBoxCast(o, d, near, far) : Infinity; const was = fcamLotSkip.all; fcamLotSkip.all = true;
  for (const c of fcamWallMeshes()) if (c.solid && fcamMeets(c.box, 0, o.x, o.y, o.z, d.x, d.y, d.z, near, Math.min(far, best))) best = Math.min(best, fcamMeshHit(c, o, d, near, Math.min(far, best)));
  fcamLotSkip.all = was; return best;
}
const fcamGathered = { all: null, own: null, ver: 0 };   // (what the list was made of)
function fcamGather(T, reach) {
  fcamOwn = fcamRide() && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[fcamRide()] || null : typeof fcamRig !== 'undefined' ? fcamRig.root : null;
  const all = exploreArmMeshes(T, reach), ver = typeof fcamRig !== 'undefined' ? fcamRig.ver : 0;
  if (fcamGathered.all !== all || fcamGathered.own !== fcamOwn || fcamGathered.ver !== ver || !fcamOwn) { fcamGathered.all = all; fcamGathered.own = fcamOwn; fcamGathered.ver = ver; fcamList = fcamOwn ? all.filter(o => !fcamIsOwn(o)) : all; }
  fcamBoxes = [];
  const L = fcamView.on ? fcamView.p : null;
  if (typeof laInLaArea === 'function' && laInLaArea(T.x, T.z) && typeof laCamBuildingBoxes === 'function') {
    fcamBoxes = laCamBuildingBoxes().filter(b => Math.abs(b.x - T.x) < b.hw + reach + 2 && Math.abs(b.z - T.z) < b.hd + reach + 2
      && !(Math.abs(b.x - T.x) < b.hw && Math.abs(b.z - T.z) < b.hd && T.y < b.roof + FCAM_ROOF_DOWN)
      // (FCAM_ROOF_DOWN: down the footbridge's stairs into the station the box stood between them till the list was made again, and the lens shot in from 3.9 u to 1.7 and out, BUG-794)
      // (nor the one the lens is still in, coming out after him: it was held there and then cut across to him)
      && !(L && Math.abs(b.x - L.x) < b.hw + 0.4 && Math.abs(b.z - L.z) < b.hd + 0.4 && L.y < b.roof));
  }
  fcamLook(fcamList);
}

// Can the lens go straight from a to b (with its clearance)?
function fcamClear(cast, a, b) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z);
  return L < 1e-4 || cast(a, { x: x / L, y: y / L, z: z / L }, 0, L + EXPLORE_ARM_HARD) >= L + EXPLORE_ARM_HARD;
}

// Which way is behind him: back along the way he came while he walks (so the view follows him round a corner
// instead of cutting through it), else opposite the way he faces once he has faced it a moment
function fcamBacksOut() { return typeof indoorTrip !== 'undefined' && indoorTrip.active && ((typeof forkliftBusy !== 'undefined' && Boolean(forkliftBusy)) || fcamSits()); }
function fcamBehind(V, spot, heading, dt) {
  const t = V.trail, last = t[t.length - 1];
  const moved = V.last ? Math.hypot(spot.x - V.last.x, spot.z - V.last.z) : 0;
  V.last = { x: spot.x, z: spot.z };
  if (moved > 6) t.length = 0;
  if (!last || Math.hypot(spot.x - last.x, spot.z - last.z) > 0.25) { t.push({ x: spot.x, y: spot.y, z: spot.z }); if (t.length > 60) t.shift(); }
  V.still = moved > 0.3 * dt ? 0 : V.still + dt;
  if (V.still < 0.4) {
    // (a point about 3 units back along his steps)
    let left = 3, i = t.length - 1;
    for (; i > 0 && left > 0; i--) left -= Math.hypot(t[i].x - t[i - 1].x, t[i].z - t[i - 1].z);
    const q = t[Math.max(0, i)], gone = q ? Math.hypot(spot.x - q.x, spot.z - q.z) : 0;
    // (he sits in it and backs out, the forklift off the lift: behind him by his seat. By the way he came it went round before the mast)
    if (gone > 1.6) { const y = Math.atan2(q.x - spot.x, q.z - spot.z), b = fcamWrapAngle(heading + Math.PI); return Math.abs(fcamWrapAngle(y - b)) > 2.2 && fcamBacksOut() ? b : y; }
    if (V.still === 0) return fcamWrapAngle(heading + Math.PI);
  }
  // (standing: small turns to a tool or a neighbour leave the view alone)
  const back = fcamWrapAngle(heading + Math.PI);
  if (V.still < 0.9 || Math.abs(fcamWrapAngle(back - V.yaw)) < 0.45) return null;
  return back;
}

// He has left one of LA's rooms: the lens goes out by the door as he did, along his own steps, up to where he stood when the visit was over. Left to
// itself it stayed in there as he turned off, and watched him through the surf shop's window (BUG-668)
const FCAM_LEAVE_S = 2.5, FCAM_LEAVE_NEAR = 2.2, FCAM_DOOR_S = 4, FCAM_DOOR_NEAR = 2.8, FCAM_LEAVE_WAIT = 4.2, FCAM_LEAVE_ALL_S = 6;
// (from one room into the next, by a door that shuts behind him: the packing shed's cooler)
function fcamCoolDoor(a, b) { const B = typeof farmPack !== 'undefined' && farmPack.rooms; return Boolean(B) && (a === B.cold && b === B.hall || a === B.hall && b === B.cold); }
function fcamLeaveStep(V, S, dt) {
  const room = typeof laTrip !== 'undefined' && laTrip.room && !laTrip.room.camSnap ? laTrip.room : null, t = V.trail, P = V.p;
  if (room) { V.laRoom = room; V.leave = null; return null; }
  if (V.laRoom) { V.laRoom = null; V.leave = { x: S.x, z: S.z, t: 0 }; }
  // (home's rooms, in by the door as well as out: turned towards its place behind him it went into the front wall beside the door, close up to his
  // head, or up under the ceiling, BUG-687)
  // (at the wheel nothing of this: setting off on the forklift inside counted as having left the room, and the lens hung 2.8 u behind him for eight seconds)
  if (V.rideT > 0) { V.homeRoom = undefined; if (V.leave && V.leave.home) V.leave = null; if (!V.leave) return null; }
  const home = V.rideT > 0 ? undefined : fcamTownRoom(S);
  if (V.homeRoom !== undefined && home !== undefined && home !== V.homeRoom && (!(home && V.homeRoom) || fcamCoolDoor(home, V.homeRoom)) && V.still < 0.4) V.leave = { x: S.x, z: S.z, t: 0, home: true, step: t[t.length - 1], out: home ? null : V.homeRoom };
  V.homeRoom = home;
  const L = V.leave; if (!L) return null;
  // (he has come out and stands, or goes on: seen through the door from FCAM_LEAVE_WAIT off the lens keeps that far behind him, and only once he has stood a while does it come
  // up to him: in to 2.2 u at every door, and out again to 6)
  const outDoor = !L.home || Boolean(L.out); L.all = (L.all || 0) + dt; if (!L.waits || L.all > FCAM_LEAVE_ALL_S) L.t += dt; L.waits = false;
  let at = -1, end = -1, a = Infinity, e = Infinity;
  t.forEach((q, i) => { const p = Math.hypot(q.x - P.x, q.z - P.z), l = Math.hypot(q.x - L.x, q.z - L.z); if (p < a) { a = p; at = i; } if (l < e) { e = l; end = i; } });
  // (he came in by the same door a little earlier: of steps on the same spot the newer ones. And out means a step clear of the front, not on the sill)
  if (L.home) { end = t.indexOf(L.step); e = 0; while (L.out && end >= 0 && end < t.length - 1 && fcamInBox(L.out, t[end], 1)) end++; a = Infinity; for (let i = end, c = Infinity; i >= 0; i--) { const p = Math.hypot(t[i].x - P.x, t[i].z - P.z); if (p + (end - i) * 0.05 < c) { c = p + (end - i) * 0.05; a = p; at = i; } } }
  if (at < 0 || e > 1.5 || a > 4 || at >= end || L.t > (L.home ? FCAM_DOOR_S : FCAM_LEAVE_S)) { V.leave = null; return null; }
  // (near enough is only where he can be seen from: beside the cooler's door it stood 1.5 u from him with the wall between, for four seconds)
  const sees = q => fcamClear(fcamCast, { x: q.x, y: q.y + FCAM_UP, z: q.z }, S);
  const p0 = t[at], hold = outDoor && V.still < 1.5 && Math.hypot(p0.x - S.x, p0.z - S.z) < FCAM_LEAVE_WAIT && sees(p0);
  if (hold && a < 0.6) { L.waits = true; return { x: p0.x, y: p0.y + FCAM_UP, z: p0.z }; }
  let i = at;
  for (let far = 0; i < t.length - 1 && far < 1.2 && (Math.hypot(t[i + 1].x - S.x, t[i + 1].z - S.z) > (L.home ? FCAM_DOOR_NEAR : FCAM_LEAVE_NEAR) || (L.home && Math.hypot(t[i + 1].x - S.x, t[i + 1].z - S.z) > FCAM_MIN && !sees(t[i]))); i++) far += Math.hypot(t[i + 1].x - t[i].x, t[i + 1].z - t[i].z);
  // (it must be able to get there: straight for a step beyond the farmhouse's door it hung on the front wall beside the frame, and for three seconds the picture was
  // nothing but that wall while he walked off. The nearest step before it in line of the door comes first)
  if (L.home) for (let j = i, n = 0; j >= 0 && n < 12; j--, n++) if (fcamClear(fcamCast, P, { x: t[j].x, y: t[j].y + FCAM_UP, z: t[j].z })) { i = j; break; }
  return { x: t[i].x, y: t[i].y + FCAM_UP, z: t[i].z };
}
// The lens is still on its way through the door at that place, after him: the door stays open for it as for him (it shut in its face, and the lens watched him go
// from inside NetNode)
function fcamInDoorway(at) { const V = fcamView; return Boolean(V.on && V.leave && V.leave.home && fcamViewOn()) && Math.hypot(V.p.x - at.x, V.p.z - at.z) < 5; }
// (a door of the farm's houses, by its place in that house's own measure)
function fcamInFarmDoor(key, x, z) { const V = fcamView; return Boolean(V.on && V.leave && V.leave.home) && typeof farmInAt === 'function' && fcamInDoorway(farmInAt(key, x, z)); }
// The newest of his steps no nearer to him than FCAM_DOOR_NEAR that the lens can get to straight and that he is seen from (it went on to his very back round
// every corner and before every door, 1.4 u from his head, and out again)
function fcamStepSeen(V, S, cast, off = FCAM_DOOR_NEAR) {
  for (let i = V.trail.length - 1, n = 0; i >= 0 && n < 8; i--) {
    const q = V.trail[i], w = { x: q.x, y: q.y + FCAM_UP, z: q.z, steps: true };
    if (Math.hypot(w.x - S.x, w.y - S.y, w.z - S.z) < off) continue;
    n++; if (fcamClear(cast, V.p, w) && fcamClear(cast, w, S)) return w;
  }
  return null;
}
function fcamOnHisSteps(V, S, G, dist, cast) {
  if (V.rideT > 0 || V.boxed || V.inside || V.still > 0.4 || !(Math.min(dist, V.reach) < FCAM_DOOR_NEAR) || Date.now() - fcamState.lastUserOrbitAt < FCAM_ORBIT_MS) return G;
  const w = fcamStepSeen(V, S, cast, FCAM_LEAVE_WAIT) || fcamStepSeen(V, S, cast); if (!w) return G;
  // (and from there it is let out, not drawn in first to where it would have hung)
  const P = V.p, off = Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z); V.wall = Math.max(V.wall, Math.min(off, V.wallAt)); V.reach = Math.max(V.reach, Math.min(off, V.room === undefined ? off : V.room));
  return w;
}
// How much room there has been all through the last FCAM_LATELY_S: the lens is let out no further than that, or between two houses it went out into every gap and in
// again at the next corner
const FCAM_LATELY_S = 1.6;
function fcamLately(L, room, dt) {
  if (!(room > (L.r === undefined ? Infinity : L.r) + 0.05)) { L.r = room; L.t = 0; L.next = Infinity; return room; }
  L.t += dt; L.next = Math.min(L.next, room);
  if (L.t > FCAM_LATELY_S) { L.r = L.next; L.t = 0; L.next = Infinity; }
  return L.r;
}
// Indoors, where the walls between the rooms never fade: the farm's houses and all of LA (behind Pacific Motors' till one of them was the whole picture for 1.4 s)
function fcamWallsStay(p) { return (typeof laTrip !== 'undefined' && laTrip.phase === 'la') || Boolean(fcamFarmRoom(p)); }
// One step of the lens. V: the view's state; S: what it looks at; yaw, pitch, dist: where it belongs from
// there; cast as in js/explore.js exploreArmStep. Leaves the lens in V.p
const fcamRideTop = V => Math.max(FCAM_RIDE_TOP, (V.goes || 0) + 4);
// The step to (x, y, z) taken round what he drives instead of past it: pushed out to the circle it is on, and on along that as far as the step was long
const FCAM_RIDE_PAST = 0.75, fcamRideAt = { x: 0, y: 0, z: 0 };
function fcamRideRound(Q, S, G, dist, out, x, y, z) {
  out.x = x; out.y = y; out.z = z; const r0 = Math.hypot(Q.x - S.x, Q.y - S.y, Q.z - S.z), r1 = Math.hypot(x - S.x, y - S.y, z - S.z), least = Math.min(r0, dist * FCAM_RIDE_PAST, Math.hypot(G.x - S.x, G.y - S.y, G.z - S.z));
  if (!(least > 1) || r1 >= least - 1e-6) return out;
  const u = { x: (Q.x - S.x) / r0, y: (Q.y - S.y) / r0, z: (Q.z - S.z) / r0 }; let tx = G.x - Q.x, ty = G.y - Q.y, tz = G.z - Q.z; const on = tx * u.x + ty * u.y + tz * u.z; tx -= u.x * on; ty -= u.y * on; tz -= u.z * on;
  let t = Math.hypot(tx, ty, tz); if (t < 0.05) { tx = -u.z; ty = 0; tz = u.x; t = Math.hypot(tx, tz) || 1; }   // (straight through: to one side)
  const step = Math.hypot(x - Q.x, y - Q.y, z - Q.z) / r0, c = Math.cos(step) * r0, n = Math.sin(step) * r0 / t;
  out.x = S.x + u.x * c + tx * n; out.y = Math.max(S.y, S.y + u.y * c + ty * n); out.z = S.z + u.z * c + tz * n; return out;
}
function fcamLensStep(V, S, yaw, pitch, dist, dt, cast, floorAt) {
  const cp = Math.cos(pitch), dir = { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp };
  const P = V.p, dist0 = Math.max(dist, FCAM_DOOR_NEAR), at = r => ({ x: S.x + dir.x * r, y: S.y + dir.y * r, z: S.z + dir.z * r });
  // carried along with him, and turned with the view
  // (far behind him, as after a ride, the turn alone swept it round at 40 units a second: at most at its top speed;
  // the player's own hand on the view is followed as it is)
  const arc = (Date.now() - fcamState.lastUserOrbitAt < 500 ? Infinity : FCAM_LENS_TOP * Math.max(1, V.quick || 1)) * dt / Math.max(1, Math.hypot(P.x - V.s.x, P.z - V.s.z));
  if (dt > 0) V.goes = (V.goes || 0) + (Math.min(60, Math.hypot(S.x - V.s.x, S.y - V.s.y, S.z - V.s.z) / dt) - (V.goes || 0)) * fcamDamp(5, dt);   // (how fast what it looks at goes: a truck that is put 2 u on in one frame is not fast)
  const turn = V.stepYaw === undefined ? 0 : Math.max(-arc, Math.min(arc, fcamWrapAngle(yaw - V.stepYaw))), c = Math.cos(turn), n = Math.sin(turn);
  V.stepYaw = yaw;
  const rx = P.x - V.s.x, ry = P.y - V.s.y, rz = P.z - V.s.z;
  const Q = { x: S.x + rx * c + rz * n, y: S.y + ry, z: S.z - rx * n + rz * c };
  // (a whole house of LA never fades: he goes round its corner, and for a second the view was nothing but its wall. Along his
  // steps as soon as it will be between them in a moment, and at his own pace, BUG-312)
  let hid = false;
  const cut = V.rideT > 0 || (V.inside && !fcamWallsStay(S)) ? fcamBoxCast : fcamWallsCast;   // (on foot the walls and gate pillars in LA's joined meshes too, BUG-761)
  if ((fcamBoxes.length || (cut === fcamWallsCast && fcamWallMeshes().length)) && dt > 0 && V.still < 0.4) {
    const A = { x: S.x + (S.x - V.s.x) / dt * FCAM_CORNER_S, y: S.y, z: S.z + (S.z - V.s.z) / dt * FCAM_CORNER_S };
    hid = !fcamClear(cut, P, S) || (!fcamClear(cut, P, A) && fcamClear(cut, S, A));
  }
  // (he is in the next room and the wall between hides him: after him along his steps at once. Its place behind him was free to it, so it went there, and from the
  // farmhouse's kitchen into the mudroom the picture was a second of wall each time)
  if (V.box && !V.boxed && V.lostT > 0.05 && !(V.rideT > 0) && V.still < 0.4) hid = true;
  V.s.x = S.x; V.s.y = S.y; V.s.z = S.z;
  // Can it get to where it belongs, at the full distance?
  const full = at(dist), free = fcamClear(cast, P, full) && exploreArmLensClear(cast, full.x, full.y, full.z);
  if (free) { V.clearT += dt; V.blockT = 0; } else { V.blockT += dt; V.clearT = 0; }
  // (on its way round to a place beside the vehicle it grazes the corner of what stood behind: not drawn in for that, nor held there after it. It hung 1.6 u from a pickup for seconds, BUG-793)
  const swings = V.rideT > 0 && fcamRigSwings(); if (swings) V.blockT = 0;
  // (at the wheel, its place not to be got to for now and the vehicle well seen from where it is: it stays there and lets it turn. It was drawn in, or went after it along its tracks, low and close, and out again a moment later, BUG-823)
  const h = Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z), stays = V.rideT > 0 && !free && h > dist * FCAM_RIDE_STAY[0] && h < dist * FCAM_RIDE_STAY[1] && fcamClear(cast, P, S);
  if (stays) { V.blockT = 0; if (h < dist * 0.9) V.short = true; if (V.short) { V.reach = Math.min(dist, h); V.letOut = V.drawing = false; V.hold = Math.max(V.hold || 0, FCAM_RIDE_CLEAR_S); } }   // (and what it has come nearer by then it keeps, till there has been room for a while)
  if (!V.short && V.blockT > (V.rideT > 0 && fcamRigRises() ? FCAM_RISE_S : FCAM_BLOCK_S)) { V.short = true; V.reach = Math.min(dist, Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z)); }
  if (V.short && !stays) {
    // The furthest spot on its line that has room and that it can get to from where it is (something thin in
    // between only fades), else in front of what is right behind him: drawn in at a limited speed, let out only
    // once it has stayed clear. Looked at a few times a second
    V.roomT = (V.roomT || 0) - dt;
    if (V.roomT <= 0) {
      V.roomT = 0.15; V.room = 0;
      for (let r = dist; r >= FCAM_MIN; r -= 0.6) { const g = at(r); if (fcamClear(cast, P, g) && exploreArmLensClear(cast, g.x, g.y, g.z)) { V.room = r; break; } }
      if (!V.room) V.room = Math.max(FCAM_MIN, Math.min(dist, cast(S, dir, 0.1, dist + 1) - EXPLORE_ARM_KEEP - 0.1));
    }
    const room = swings ? Math.max(Math.min(dist, V.room), V.reach) : Math.min(dist, V.room), calm = !(V.rideT > 0) && !V.boxed, more = calm ? Math.min(room, fcamLately(V.roomSeen || (V.roomSeen = {}), room, dt)) : room;
    // (too near him indoors, in a doorway he went through: out again as soon as there is room, while he walks)
    // (out of doors too: round the Workshop's corner it had room for 4 u and hung 1.6 u behind his head for as long as the wait below had grown, five seconds)
    const near = V.reach < FCAM_NEED && !(V.rideT > 0) && (V.still < 0.9 || Boolean(V.boxed) || Math.abs(V.yawV) > 0.3);
    // (drawn in again soon after it was let out: while he stands there it waits twice as long each time before it
    // tries again; forgotten as he walks on)
    // (a vehicle too: it moves on all the time, so there it is forgotten at a fifth of that pace; what was on foot does not count)
    if (swings) V.hold = 0;
    V.pumps = swings || V.rideT > 0 && V.rideT < 1 ? 0 : Math.max(0, (V.pumps || 0) - (V.rideT > 0 ? dt / 5 : V.still > 0.4 ? 0 : dt));
    V.outFor = V.letOut ? 0 : Math.min(9, (V.outFor === undefined ? 9 : V.outFor) + dt);   // (s since it was last let out)
    if (room < V.reach - 0.05) { if (!V.drawing && V.outFor < 5) V.pumps = Math.min(V.rideT > 0 ? 3 : 5, V.pumps + 1); V.drawing = true; V.letOut = false; } else V.drawing = false;
    if (room < V.reach - 0.05) { V.reach = Math.max(room, V.reach - FCAM_IN_SPEED * dt); V.hold = (near ? 0.15 : V.rideT > 0 ? FCAM_RIDE_CLEAR_S : V.reach < dist * 0.5 ? FCAM_CLEAR_S * 0.4 : FCAM_CLEAR_S) * 2 ** Math.ceil(V.pumps); }
    else { V.hold = Math.max(0, Math.min(V.hold || 0, near ? 0.15 : V.rideT > 0 ? FCAM_RIDE_CLEAR_S * 2 ** Math.ceil(V.pumps) : 99) - dt); const to = near ? Math.max(more, Math.min(room, FCAM_NEED)) : more; if (!V.hold && to > V.reach + (near ? 0.05 : 0.4)) V.letOut = true; if (V.letOut) { V.reach = Math.min(Math.max(V.reach, to), V.reach + Math.max(V.rideT > 0 ? Math.max(FCAM_RIDE_OUT, (dist - V.reach) * 1.5) : FCAM_OUT_SPEED, (dist * 0.7 - V.reach) * 2, near ? (FCAM_NEED - V.reach) * 5 : 0) * dt); if (V.reach >= to - 0.01) V.letOut = false; } }
    if (V.reach >= dist - 0.02 && V.clearT > FCAM_CLEAR_S) V.short = false;
  } else if (!stays) V.reach = dist;
  let G = at(Math.min(dist, V.reach));
  const floor = floorAt ? floorAt(G.x, G.z) : -Infinity;
  if (G.y < floor) G.y = floor;
  // The way there shut (a corner, a door he came through): along his own steps to him, then from there
  let round = false;
  const out = fcamLeaveStep(V, S, dt);
  if (out) {
    G = out; round = true; V.stuckT = 0;
    // (let out from there when it is through, not from the wall it would have been drawn in to)
    if (V.leave.home) { V.short = true; V.reach = V.wall = Math.min(dist0, Math.max(FCAM_DOOR_NEAR, Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z))); V.hold = V.blockT = 0; }
  }
  // (or its place is right at his back, a house beyond it, as he goes round a corner or up to a door: it comes along his steps, no nearer than FCAM_DOOR_NEAR)
  else if (stays) { G = { x: P.x, y: P.y, z: P.z }; round = true; V.stuckT = 0; }
  else if (hid || !fcamClear(cast, P, G) || (G = fcamOnHisSteps(V, S, G, dist, cast)).steps) {
    V.stuckT += G.steps ? 0 : dt;
    if (G.steps) round = true; else if (V.stuckT > FCAM_BLOCK_S || hid) {
      const w0 = V.rideT > 0 ? fcamStepSeen(V, S, cast, dist * 0.7) || fcamStepSeen(V, S, cast, dist * 0.55) : fcamStepSeen(V, S, cast, Math.min(FCAM_LEAVE_WAIT, dist * 0.7)) || fcamStepSeen(V, S, cast);   // (at the wheel no nearer than need be: it shot in to half its length round every shed, and out again)
      if (w0) { G = w0; round = true; } else
      for (let i = V.trail.length - 1; i >= 0; i--) {
        const q = V.trail[i], w = { x: q.x, y: q.y + FCAM_UP, z: q.z };
        if (Math.hypot(w.x - S.x, w.y - S.y, w.z - S.z) < (V.rideT > 0 ? Math.min(6, dist * 0.5) : FCAM_MIN + 0.2)) continue;   // (not on to him himself; nor into what he drives: backing into a bay it came to 1.5 u, through the mixer's drum, and swung round there)
        if (!fcamClear(cast, P, w)) continue;
        G = w; round = true;
        // (nothing further on in sight: is it a door that shut behind him?)
        if (cast.open) for (let j = i; j < Math.min(i + 4, V.trail.length - 1); j++) { const m = V.trail[j], n2 = V.trail[j + 1]; cast.open({ x: m.x, y: m.y + FCAM_UP, z: m.z }, { x: n2.x, y: n2.y + FCAM_UP, z: n2.z }); }
        break;
      }
      // (no step of his in sight, or he drives and leaves none: he is, so in along the line to him)
      if (!round && fcamClear(cast, P, S)) {
        const x = P.x - S.x, y = P.y - S.y, z = P.z - S.z, L = Math.hypot(x, y, z), k = L > 1e-6 ? Math.min(1, dist * (V.rideT > 0 ? 0.65 : 0.5) / L) : 0;
        G = { x: S.x + x * k, y: S.y + y * k, z: S.z + z * k }; round = true;
      }
      // (nor he: after a second what stands between fades, one thing after the other, and the lens comes through it as
      // through a door that shut, instead of cutting across)
      else if (!round && V.stuckT > 1 && cast.open) cast.open({ x: P.x, y: P.y, z: P.z }, S);
    }
  } else V.stuckT = 0;
  V.round = round;
  if (fcamApart(V, S, dt, cast)) return P;
  // (no way at all, for longer than a moment: a clean cut to right behind him, in front of what is there)
  // (nor one along his steps that gets it nowhere: he in his room, the lens still outside it, FCAM_OUTSIDE_S long)
  // (he in his room, the door shut behind him, and the lens stands before it: nothing to wait for. The packing shed's cooler: four seconds of door)
  if ((V.stuckT > 2.5 && (!round || V.lostT > FCAM_OUTSIDE_S)) || (V.lostT > FCAM_SHUT_S && V.halt > 0.7 && V.stuckT > 0)) {
    V.lostT = V.halt = 0;
    const wall = cast(S, dir, 0.1, dist + 1), g = at(Math.max(0.6, Math.min(dist, wall - EXPLORE_ARM_KEEP)));
    P.x = g.x; P.y = g.y; P.z = g.z; V.stuckT = 0; V.cuts++;
    return P;
  }
  // (along his steps it goes straight for the next one in sight, not carried along beside him)
  if (round) { Q.x = P.x; Q.y = P.y; Q.z = P.z; }
  const ex = G.x - Q.x, ey = G.y - Q.y, ez = G.z - Q.z, e = Math.hypot(ex, ey, ez);
  const behind = Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z);
  const quick = out ? Math.max(1.9, V.quick || 1) : hid ? Math.max(3, V.quick || 1) : V.boxed && behind < FCAM_NEED ? Math.max(1.6, V.quick || 1) : round ? Math.min(FCAM_STEP_QUICK, V.quick || 1) : V.quick || 1;   // (too near him in a room: off at a brisker pace)
  const most = Math.max(FCAM_LENS_SPEED * quick, Math.min(FCAM_LENS_TOP * Math.max(1, (round ? Math.min(FCAM_STEP_QUICK, V.quick || 1) : V.quick || 1) / 2), round ? behind * 1.8 : e * 1.2)) * dt;
  const k = e > 1e-6 ? Math.min(1, Math.min(most, round ? e : e * (1 - Math.exp(-7 * dt))) / e) : 0;
  const x0 = P.x, y0 = P.y, z0 = P.z;
  let gx = Q.x + ex * k, gy = Q.y + ey * k, gz = Q.z + ez * k;
  // (in a room the lens goes round him, not through him: a step that would bring it nearer than FCAM_OFF goes along
  // the circle it is on instead, the way round to its seat)
  if (V.boxed && !round) {
    const hx = Q.x - S.x, hz = Q.z - S.z, h = Math.hypot(hx, hz), h1 = Math.hypot(gx - S.x, gz - S.z);
    if (h > 0.3 && h1 < Math.min(h, FCAM_OFF, dist * 0.8)) {
      const a0 = Math.atan2(hx, hz), step = Math.hypot(ex, ez) * k, a = a0 + Math.max(-step / h, Math.min(step / h, fcamWrapAngle(yaw - a0)));
      gx = S.x + Math.sin(a) * h; gz = S.z + Math.cos(a) * h;
    }
  }
  // (nor anywhere on foot straight past him: where he turned back on his way the lens met him at 0.3 u and the view swung round 0.7 rad in a frame)
  else if (!(V.rideT > 0)) {
    const h1 = Math.hypot(gx - S.x, gz - S.z);
    if (h1 < FCAM_PAST) {
      const h = Math.hypot(Q.x - S.x, Q.z - S.z), a0 = h > 0.05 ? Math.atan2(Q.x - S.x, Q.z - S.z) : yaw, r = Math.max(h1, Math.min(FCAM_PAST, h + FCAM_LENS_SPEED * dt));
      const step = Math.max(Math.hypot(ex, ez) * k, FCAM_LENS_SPEED * dt * 0.5) / Math.max(r, 0.3), a = a0 + Math.max(-step, Math.min(step, fcamWrapAngle(Math.atan2(G.x - S.x, G.z - S.z) - a0)));
      gx = S.x + Math.sin(a) * r; gz = S.z + Math.cos(a) * r;
    }
  }
  // (nor at the wheel past the vehicle: from one side of it to the other beside the Workshop the straight way led over its roof, 20 u off, then 4, then 18 in seven seconds, BUG-823. Round it, no nearer than
  // FCAM_RIDE_PAST of its length, unless it is nearer already or belongs there)
  if (V.rideT > 0) fcamRideRound(Q, S, G, dist, fcamRideAt, gx, gy, gz), gx = fcamRideAt.x, gy = fcamRideAt.y, gz = fcamRideAt.z;
  // (at the wheel: carried along, swung round and catching up all at once it went 0.86 u in a frame behind a fast pickup in a bend. All of it together at most FCAM_RIDE_TOP, or a little
  // more than what he drives goes itself: then it is there a little later)
  let sx = gx - x0, sy = gy - y0, sz = gz - z0;
  if (V.rideT > 0 && Date.now() - fcamState.lastUserOrbitAt > 500) { const l = Math.hypot(sx, sy, sz), top = fcamRideTop(V) * dt; if (l > top) { sx *= top / l; sy *= top / l; sz *= top / l; } }
  exploreArmSlide(cast, P, sx, sy, sz);
  // Something came up to it (a door swinging, a machine's arm): off it, sideways
  // (once at a limited speed; again at once if that still leaves it nearer than the hard clearance)
  for (let again = 0; again < 2; again++) {
    const keep = again ? EXPLORE_ARM_HARD + 0.05 : EXPLORE_ARM_KEEP;
    let px = 0, py = 0, pz = 0;
    for (const ax of EXPLORE_ARM_AXES) {
      const h = cast(P, ax, 0, keep);
      if (h < keep) { const m = keep - h; px -= ax.x * m; py -= ax.y * m; pz -= ax.z * m; }
    }
    // (a lamp post beside it as the player swings the view round is thinner than the gaps between those six: all round)
    if (!px && !pz && V.quick >= 5 && !V.inside) {
      let near = keep, by = null;
      for (const d of FCAM_ROUND) { const h = cast(P, d, 0, near); if (h < near) { near = h; by = d; } }
      if (by) { px = -by.x * (keep - near); pz = -by.z * (keep - near); }
    }
    const pl = Math.hypot(px, py, pz);
    if (pl < 1e-3) break;
    const m = again ? 1 : Math.min(pl, 8 * dt) / pl, d = { x: px / pl, y: py / pl, z: pz / pl }, h = cast(P, d, 0, pl * m + EXPLORE_ARM_HARD);
    const go = Math.max(0, Math.min(pl * m, h - EXPLORE_ARM_HARD));
    P.x += d.x * go; P.y += d.y * go; P.z += d.z * go;
  }
  // (off what came up to it on top of its way: 0.9 u in a frame beside the museum. No more than the same top speed in all, as long as it is clear there too)
  if (V.rideT > 0 && Date.now() - fcamState.lastUserOrbitAt > 500) { const l = Math.hypot(P.x - x0, P.y - y0, P.z - z0), top = fcamRideTop(V) * dt; if (l > top + 1e-4) { for (const f of [1, 0.85, 0.7, 0.5]) { const k1 = f * top / l, a = { x: x0 + (P.x - x0) * k1, y: y0 + (P.y - y0) * k1, z: z0 + (P.z - z0) * k1 }; if (exploreArmLensClear(cast, a.x, a.y, a.z)) { P.x = a.x; P.y = a.y; P.z = a.z; break; } } } }
  if (floorAt) { const f = floorAt(P.x, P.z) - 0.5; if (P.y < f) P.y = f; }
  V.halt = Math.hypot(P.x - x0, P.y - y0, P.z - z0) < 0.3 * dt ? (V.halt || 0) + dt : 0;
  return P;
}

// The directions round the lens between the four of EXPLORE_ARM_AXES
const FCAM_ROUND = [];
for (let i = 0; i < 16; i++) if (i % 4) FCAM_ROUND.push({ x: Math.sin(i * Math.PI / 8), y: 0, z: Math.cos(i * Math.PI / 8) });

// How far the lens may stand from him that way before the wall of the room he is in: a thing in between only fades,
// but the lens belongs in the room with him, not on the porch looking in. A wall is what is met by the line itself, by
// one either side of it and by one well over the machines; a window, and a front his visit has taken off or thinned
// out, count too (any). Through an open door the line itself goes on
const FCAM_WALL_SIDE = 0.8, FCAM_WALL_UP = 1.6;
function fcamWallAt(cast, S, yaw, pitch, dist) {
  const cp = Math.cos(pitch), d = { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp }, rx = Math.cos(yaw), rz = -Math.sin(yaw);
  const far = dist + EXPLORE_ARM_KEEP + 0.1, at = (s, u) => cast({ x: S.x + rx * s, y: S.y + u, z: S.z + rz * s }, d, 0.1, far, true);
  const w = at(0, 0);
  if (!(w < far) || !(at(FCAM_WALL_SIDE, 0) < far + 1) || !(at(-FCAM_WALL_SIDE, 0) < far + 1) || !(at(0, FCAM_WALL_UP) < far + 1)) return Infinity;
  return Math.max(at(0, FCAM_WALL_UP), w) - EXPLORE_ARM_KEEP - 0.1;
}

// His house, the cafe, NetNode, the Post Office, the Storehouse (in front of its racks) and the Museum are one room each, of a known size: the room's box in the world
// (the walls' insides and the ceiling) when he is in it, else null. The rays above take a window or the open door for
// no wall at all, and in a room this small the view hangs on it
const FCAM_ROOMS = ['house', 'cafe', 'cyber', 'post_office', 'storehouse', 'museum', 'workshop', 'workshop2'], fcamRooms = {};
function fcamRoomBox(key) {
  if (key === 'house') {
    if (typeof HOUSE === 'undefined') return null;
    const w = HOUSE.w / 2 - 0.2, d = HOUSE.d / 2 - 0.2;
    return { x0: HOUSE.x - w, x1: HOUSE.x + w, z0: HOUSE.z - d, z1: HOUSE.z + d, y0: HOUSE.floorY, y1: HOUSE.floorY + HOUSE.wallH };
  }
  // (the Workshop's floor 1: the lens was drawn in to 1.2 u behind him for a second as he came in by its door)
  // (and floor 2, among the machines of the electronics line: 1.2 u behind his head for four seconds as he set off, BUG-352)
  if (key === 'workshop' || key === 'workshop2') {
    if (typeof WORKSHOP_SITE === 'undefined') return null;
    const B = WORKSHOP_SITE, w = B.w / 2 - 0.2, d = B.d / 2 - 0.2;
    return { x0: B.x - w, x1: B.x + w, z0: B.z - d, z1: B.z + d, y0: WORKSHOP_PAD_Y + (key === 'workshop' ? WS_F1 : WS_F2), y1: WORKSHOP_PAD_Y + (key === 'workshop' ? WS_F2 : WS_F3) - 0.4 };
  }
  if (key === 'storehouse' || key === 'museum') {
    const s = typeof basementSite === 'function' ? basementSite(key) : null;
    if (!s) return null;
    const o = s.group.position, k = siteScale(s), w = (s.w / 2 - 0.15) * k, d = (s.d / 2 - 0.15) * k, store = key === 'storehouse';
    return { x0: o.x - w, x1: o.x + w, z0: store ? o.z + (STOREHOUSE_RACK_Z + 0.3) * k : o.z - d, z1: o.z + d, y0: o.y + s.floorY * k, y1: o.y + (store ? STOREHOUSE_MODEL.wallH : 0.5 + MUSEUM.wallH) * k };
  }
  const room = typeof interiorRooms !== 'undefined' ? interiorRooms[key] : null;
  if (!room) return null;
  const S = INTERIOR_SPECS[key], o = room.root.position, k = interiorScale(key), w = (S.w / 2 - 0.12) * k, d = (S.d / 2 - 0.12) * k;
  return { x0: o.x - w, x1: o.x + w, z0: o.z - d, z1: o.z + d, y0: o.y + S.floor * k, y1: o.y + S.H * k };
}
function fcamRoomKnown(key) { return fcamRooms[key] || (fcamRooms[key] = fcamRoomBox(key)); }   // (worked out once)
function fcamInBox(b, p, slack) { return p.x > b.x0 - slack && p.x < b.x1 + slack && p.z > b.z0 - slack && p.z < b.z1 + slack && p.y > b.y0 - 1 && p.y < b.y1 + slack; }
// (the farm's rooms: the farmhouse's js/farmhouse.js, hen house, pump house, machine shed, milk house, packing shed)
// (in none of them: not asked again till he has gone as far as the nearest of their buildings is, or for a second)
const FCAM_FARM_ROOMS = new Set(['farmhouse', 'coop', 'well', 'shed', 'milkhouse', 'packshed']), fcamNoRoom = () => ({ t: -1e9, x: 0, z: 0, far: 0 }), fcamNoFarmRoom = fcamNoRoom(), fcamNoTownRoom = fcamNoRoom();
function fcamStillNone(N, p) { const now = performance.now(), x = p.x - N.x, z = p.z - N.z; return now - N.t < 1000 && now >= N.t && x * x + z * z < N.far * N.far; }
function fcamNoneNear(N, p, far) { N.t = performance.now(); N.x = p.x; N.z = p.z; N.far = far; }
function fcamFarmRoom(p) {
  if (fcamStillNone(fcamNoFarmRoom, p)) return null;
  if (typeof farmPlacesNow === 'function') { const L = farmPlacesNow(); if (L) { let far = Infinity; for (const b of L) if (FCAM_FARM_ROOMS.has(b.key)) far = Math.min(far, Math.max(Math.abs(p.x - b.x) - b.hw, Math.abs(p.z - b.z) - b.hd) + FARM_BY - 1); if (far > 0) { fcamNoneNear(fcamNoFarmRoom, p, far); return null; } } }
  const farm = (typeof farmHouseViewBox === 'function' ? farmHouseViewBox(p) : null) || (typeof farmCoopViewBox === 'function' ? farmCoopViewBox(p) : null) || (typeof farmPumpViewBox === 'function' ? farmPumpViewBox(p) : null);
  if (farm) return farm;
  const shed = typeof farmShedViewBox === 'function' ? farmShedViewBox(p) : null; if (shed) return shed; const dairy = typeof farmMilkViewBox === 'function' ? farmMilkViewBox(p) : null; if (dairy) return dairy; const packing = typeof farmPackViewBox === 'function' ? farmPackViewBox(p) : null; if (packing) return packing;
  return null;
}
function fcamRoomAt(p) {
  const la = typeof laTrip !== 'undefined' && laTrip && laTrip.room && laTrip.room.viewBox;   // (LA's lobbies, lounge and penthouse: js/ladowntown.js laViewBox)
  if (la && fcamInBox(la, p, 0)) return la;
  const farm = fcamFarmRoom(p); if (farm) return farm;
  for (const k of FCAM_ROOMS) { const b = fcamRoomKnown(k); if (b && fcamInBox(b, p, 0)) return b; }
  return null;
}
// Before the front of one of the town's houses, under its porch or awning: there is something over his head, but he is out of doors. Taken for a room, the
// front he had just come out by was "the wall of his room", and the lens was drawn in to 0.8 u behind his head every time he left NetNode (BUG-687)
const FCAM_PORCH = 4;
function fcamPorch(p) {
  for (const k of FCAM_ROOMS) { if (k === 'workshop' || k === 'workshop2') continue; const b = fcamRoomKnown(k); if (b && p.z > b.z1 && fcamInBox(b, p, FCAM_PORCH)) return true; }
  return false;
}
// He is out of doors: how far that way till the lens would be in one of the town's houses. Glass and an open door are no wall to the rays, so as he stood before
// NetNode looking at the lake it settled in there behind him and watched him through the doorway, 80 s long; at the cafe 22 s
// (the Workshop's ground floor too: he stood a step before its door at his printer bench, the lens in there behind him, half the picture its machines and walls, 35 s)
const FCAM_HOUSES = FCAM_ROOMS.filter(k => k !== 'workshop2');
function fcamHouseAt(S, x, y, z) {
  let near = Infinity;
  for (const k of FCAM_HOUSES) {
    const b = fcamRoomKnown(k); if (!b || Math.abs(S.x - (b.x0 + b.x1) / 2) > 25 || Math.abs(S.z - (b.z0 + b.z1) / 2) > 25) continue;
    let t0 = 0, t1 = Infinity;
    for (const [o, d, lo, hi] of [[S.x, x, b.x0, b.x1], [S.y, y, b.y0 - 1, b.y1], [S.z, z, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) t1 = -1; continue; }
      const p = (lo - o) / d, q = (hi - o) / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q));
    }
    if (t1 > t0 && t0 > 0) near = Math.min(near, t0);   // (0: he is in it himself)
  }
  return near;
}
// The room of the town or the farm whose box he is in (LA's have a way of their own). Without the farm's the lens stood in the milk house's wall for six seconds as he walked off to the hens
function fcamTownRoom(p) {
  if (!fcamStillNone(fcamNoTownRoom, p)) {
    let far = Infinity; for (const k of FCAM_ROOMS) { const b = fcamRoomKnown(k); if (!b) continue; if (fcamInBox(b, p, 0)) return b; far = Math.min(far, Math.max(b.x0 - p.x, p.x - b.x1, b.z0 - p.z, p.z - b.z1)); }
    if (far > 0) fcamNoneNear(fcamNoTownRoom, p, far);
  }
  return fcamFarmRoom(p);
}
// How far from S that way (a unit direction) to m short of the box's walls and ceiling
function fcamBoxRoom(b, S, x, y, z, m) {
  let r = Infinity;
  if (x > 1e-6) r = Math.min(r, (b.x1 - m - S.x) / x); else if (x < -1e-6) r = Math.min(r, (b.x0 + m - S.x) / x);
  if (z > 1e-6) r = Math.min(r, (b.z1 - m - S.z) / z); else if (z < -1e-6) r = Math.min(r, (b.z0 + m - S.z) / z);
  if (y > 1e-6) r = Math.min(r, (b.y1 - m - S.y) / y);
  r = Math.max(0, r);
  // (what stands in the middle of it, a lift's shaft or a bedroom's wall, ends it too)
  if (b.solid && r > FCAM_MIN) { const h = fcamCast(S, { x, y, z }, 0.1, r + EXPLORE_ARM_KEEP + 0.1, true); if (h < r + EXPLORE_ARM_KEEP + 0.1) r = Math.min(r, Math.max(0, h - EXPLORE_ARM_KEEP - 0.1)); }
  return r;
}

// The lens at rest is at rest: it is put anew only once it is a millionth of a unit off. Standing at the lathe it changed by its last digit (7e-15 u) in every
// third frame, or not, by where he happened to stand; each time the renderer took it for another view and sent every lamp to the graphics card again
const FCAM_REST = 1e-6, fcamPutLens = { x: NaN, y: 0, z: 0 }, fcamPutLook = { x: NaN, y: 0, z: 0 };
function fcamPut(v, was, x, y, z) {
  if (!(Math.abs(x - was.x) < FCAM_REST && Math.abs(y - was.y) < FCAM_REST && Math.abs(z - was.z) < FCAM_REST)) { was.x = x; was.y = y; was.z = z; }
  v.set(was.x, was.y, was.z);
}

// The controls keep the lens above what it looks at (js/scene.js maxPolarAngle). Up a stair he is soon higher than the lens after him: they pushed it up in every frame,
// that was taken for another view having had the camera, and what it looks at began anew each time and stayed where it was: he walked out of the picture for 1 to 2.5 s
// on every stair (BUG-815). So far as the lens looks up, and no further, the limit gives way
function fcamLookUp(free) {
  const e = exploreCam, c = camera.position, t = controls.target; if (e.orbitUp === undefined) e.orbitUp = controls.maxPolarAngle; if (!(e.orbitUp > 0)) return;
  controls.maxPolarAngle = free ? e.orbitUp : Math.min(Math.PI, Math.max(e.orbitUp, Math.atan2(Math.hypot(c.x - t.x, c.z - t.z), c.y - t.y) + 0.01));
}

// Where it looks from V.p, asked to look at (x, y, z): turned towards it no faster than FCAM_SWING
const fcamSwingAt = { x: 0, y: 0, z: 0 };
function fcamSwing(V, x, y, z, dt) {
  const o = fcamSwingAt, P = V.p, dx = x - P.x, dy = y - P.y, dz = z - P.z, L = Math.hypot(dx, dy, dz) || 1e-6, D = V.dir;
  o.x = x; o.y = y; o.z = z;
  const mine = Date.now() - fcamState.lastUserOrbitAt < 500 || Boolean(exploreCam.drag && exploreCam.drag.moved);
  if (!D || D.cuts !== V.cuts || mine) { V.dir = { x: dx / L, y: dy / L, z: dz / L, cuts: V.cuts }; return o; }
  const h0 = Math.hypot(D.x, D.z), h1 = Math.hypot(dx, dz), y0 = Math.atan2(D.x, D.z), p0 = Math.atan2(D.y, h0), most = FCAM_SWING * dt;
  const a = fcamWrapAngle(Math.atan2(dx, dz) - y0), b = Math.atan2(dy, h1) - p0, all = Math.hypot(a * Math.cos(p0), b);
  if (all > most) {
    const k = most / all, ny = y0 + a * k, np = p0 + b * k, c = Math.cos(np), far = Math.max(L, FCAM_PAST);
    D.x = Math.sin(ny) * c; D.y = Math.sin(np); D.z = Math.cos(ny) * c;
    o.x = P.x + D.x * far; o.y = P.y + D.y * far; o.z = P.z + D.z * far;
  } else { D.x = dx / L; D.y = dy / L; D.z = dz / L; }
  return o;
}

// He stands and the view stands: nothing it hangs on has changed for a quarter of a second, and it looks round only every third frame, as the visitor's camera does
// (js/explore.js exploreArmAtRest). The picture stays as it is, what fades goes on fading; the frames between count for the next look
const FCAM_REST_S = 0.25, FCAM_REST_EVERY = 3, fcamRestIs = new Float64Array(12);
function fcamAtRest(V, T, dt) {
  const A = fcamRestIs, c = exploreCam.cur, p = camera.position; let same = V.on && !fcamRide() && !fcamRig.root && !fcamCab.on && !V.leave && !V.round && !(exploreCam.drag && exploreCam.drag.moved), i = 0;
  for (const v of [T.x, T.y, T.z, c.yaw, c.pitch, c.dist, camera.fov, V.p.x, V.p.y, V.p.z, V.side, V.inK]) { if (!(Math.abs(A[i] - v) < 1e-4)) { same = false; A[i] = v; } i++; }
  // (another view had the lens meanwhile)
  if (same && Math.hypot(p.x - V.p.x, p.y - V.p.y, p.z - V.p.z) > 1e-3) same = false;
  V.restT = same ? (V.restT || 0) + dt : 0; if (!same) V.restN = 0;
  if (V.restT < FCAM_REST_S || V.lookK < 1 || ++V.restN % FCAM_REST_EVERY === 0) return false;
  V.restDt = (V.restDt || 0) + dt; fcamFadeStep(T, dt); return true;
}
// Called by exploreCameraUpdate (js/explore.js) once exploreCam.cur has been eased: places the camera
function fcamFrame(dt) {
  const V = fcamView, cur = exploreCam.cur, goal = exploreCam.goal, riding = Boolean(fcamRide() || fcamRig.root);
  const T = cur.target;
  if (fcamAtRest(V, T, dt)) return;
  if (V.restDt) { dt += V.restDt; V.restDt = 0; }
  dt = Math.min(dt, 0.1);
  fcamGather(T, Math.max(7, cur.dist + 2)); fcamStretchTo(T, V.on ? V.p : camera.position, cur.dist);
  const cast = fcamCast;
  // what it looks at: his chest, and over his shoulder when on foot (less when the lens is close or a wall is there)
  const rx = Math.cos(cur.yaw), rz = -Math.sin(cur.yaw);
  let side = riding || fcamCab.on ? 0 : FCAM_SIDE;
  const far = V.on ? Math.hypot(V.p.x - V.s.x, V.p.y - V.s.y, V.p.z - V.s.z) : cur.dist;
  // (by a distance that is held until it really changed: what it looks at moving with every small step of the lens
  // changed what stands behind it, which moved the lens again, in and out for as long as he stood there)
  if (!(Math.abs(far - V.sideFar) < 1)) V.sideFar = far;
  side *= Math.min(1, V.sideFar / 3);
  // (a tall narrow picture, a phone held upright: never further aside than keeps all of him in it)
  side = Math.min(side, Math.max(0, V.sideFar * Math.tan(camera.fov * Math.PI / 360) * camera.aspect - 0.6));
  if (side > 0) side = Math.max(0, Math.min(side, cast(T, { x: rx, y: 0, z: rz }, 0, side + 0.4) - 0.4));
  V.side += (side - V.side) * fcamDamp(5, dt);
  V.inK += ((V.inside && !riding ? 1 : 0) - V.inK) * fcamDamp(4, dt);
  const up = riding ? 0 : FCAM_UP + (FCAM_UP_IN - FCAM_UP) * V.inK;
  fcamPivot.set(T.x + rx * V.side, T.y + up, T.z + rz * V.side);
  // (another view had the camera meanwhile, a train or a room in Los Angeles: taken on from where it left it)
  if (V.on && Math.hypot(camera.position.x - V.p.x, camera.position.y - V.p.y, camera.position.z - V.p.z) > 0.3) V.on = false;
  if (!V.on) {
    V.on = true; V.p = { x: camera.position.x, y: camera.position.y, z: camera.position.z }; V.s = { x: fcamPivot.x, y: fcamPivot.y, z: fcamPivot.z };
    V.stepYaw = undefined; V.short = false; V.blockT = V.clearT = V.stuckT = 0; V.lookK = 0;
    V.look = { x: controls.target.x, y: controls.target.y, z: controls.target.z };
    V.dir = null;
  }
  // (beside a machine that stands still, he climbing in or out, no faster than on foot: at the ride's own speed it leapt 1.4 u in a frame)
  V.rideT = state.riding || fcamRig.root ? (V.rideT || 0) + dt : 0; if (state.riding) V.rodeIn = true;
  V.quick = exploreCam.drag && exploreCam.drag.moved ? 5 : fcamRig.go ? 6 : Math.max(1 + 2 * Math.max(0, Math.min(1, (V.rideT - 2) / 3)), fcamRig.root ? Math.min(3.5, Math.max(2, fcamRig.base / 8)) : 0);
  // (driving he leaves a trail too, for the lens to come round a corner by; on foot fcamBehind keeps it)
  if (riding) {
    const t = V.trail, last = t[t.length - 1], gone = last ? Math.hypot(T.x - last.x, T.z - last.z) : 9;
    if (gone > 6) t.length = 0;
    if (gone > 0.7) { t.push({ x: T.x, y: T.y, z: T.z }); if (t.length > 60) t.shift(); }
  }
  const sea = typeof laSurfer !== 'undefined' && laSurfer.on, floorAt = (x, z) => sea ? Math.max(exploreSolidGroundAt(x, z) + 0.85, laSurferLensFloor(x, z)) : exploreSolidGroundAt(x, z) + 0.85;
  // (the wall of his room: looked for a few times a second, drawn in and let out at the usual speeds)
  // (in a room of known size it is that, at once; as he comes in, only once the lens is in the doorway after him: he can stop
  // right inside, and it was left standing there, close behind him)
  V.box = V.inside && !riding ? fcamRoomAt(fcamPivot) : null;
  if (V.box && !fcamInBox(V.box, V.p, V.boxed === V.box ? 0.5 : 0.3)) V.boxed = null; else V.boxed = V.box;
  // (it slid past the door and along the outside of the wall: its place out there was free, and it stood in the yard for the whole job. With his room's
  // wall between them for a while its place is in there again, by his steps or the cut in fcamLensStep)
  V.lostT = V.box && !V.boxed && !fcamClear(cast, V.p, fcamPivot) ? (V.lostT || 0) + dt : 0;
  if (V.boxed || V.lostT > FCAM_LOST_S) {
    const cp = Math.cos(cur.pitch), room = fcamBoxRoom(V.box, fcamPivot, Math.sin(cur.yaw) * cp, Math.sin(cur.pitch), Math.cos(cur.yaw) * cp, FCAM_BOX_KEEP), to = Math.min(cur.dist, Math.max(FCAM_MIN, room));
    V.wall = Number.isFinite(V.wall) ? Math.min(cur.dist, V.wall) : cur.dist;
    V.wall = to < V.wall ? Math.max(to, V.wall - FCAM_IN_SPEED * dt) : Math.min(to, V.wall + Math.max(FCAM_OUT_SPEED, (to - V.wall) * 4) * dt);
    V.wallAt = room; V.walled = room < cur.dist; V.wallHold = 0; V.wallOut = false; V.wallT = 0;
  } else if (V.box || riding) { V.wall = cur.dist; V.wallAt = Infinity; V.walled = V.wallOut = false; V.wallHold = V.wallT = 0; }   // (at the wheel what is behind it decides, fcamLensStep; the length his room had left him on foot was let out by walking pace: eight seconds close up behind the forklift)
  else {
    V.wallT = (V.wallT || 0) - dt;
    if (V.wallT <= 0) { V.wallT = 0.15; V.wallAt = V.inside ? Math.max(FCAM_MIN, fcamWallAt(cast, fcamPivot, cur.yaw, cur.pitch, cur.dist)) : Math.max(FCAM_MIN, fcamHouseAt(fcamPivot, Math.sin(cur.yaw) * Math.cos(cur.pitch), Math.sin(cur.pitch), Math.cos(cur.yaw) * Math.cos(cur.pitch)) - EXPLORE_ARM_KEEP); }
    if (V.wallAt < cur.dist) V.walled = true;
    if (!V.walled || !(V.wall < cur.dist)) { V.wall = cur.dist; V.walled = V.wallAt < cur.dist; }   // (no wall: the asked distance itself)
    // (let out only once there has been clearly more room for a while)
    const near = V.wall < FCAM_NEED && (V.still < 0.9 || Math.abs(V.yawV) > 0.3);   // (too near him in a doorway he went through: sooner, and quicker)
    const wall0 = Math.min(cur.dist, V.wallAt), more = Math.min(wall0, fcamLately(V.wallSeen || (V.wallSeen = {}), wall0, dt)), wall = wall0 < V.wall ? wall0 : near ? Math.max(more, Math.min(wall0, FCAM_NEED)) : Math.max(V.wall, more);
    if (wall > V.wall + (V.wallOut ? 0 : 0.4) || V.wallAt === Infinity && wall > V.wall) V.wallHold = (V.wallHold || 0) + dt; else { V.wallHold = 0; V.wallOut = false; }
    // (and while it swings round him: he stood before the Workshop's door, and it went round 1.2 u from his head though it was in the open by then)
    if (V.wallHold > (near ? 0.25 : FCAM_CLEAR_S)) V.wallOut = true;
    if (wall < V.wall) V.wall = Math.max(wall, V.wall - FCAM_IN_SPEED * dt); else if (V.wallOut) V.wall = Math.min(wall, V.wall + Math.max(FCAM_OUT_SPEED, near ? (FCAM_NEED - V.wall) * 5 : 0) * dt);
  }
  if (fcamCab.on && (fcamCab.spot || fcamCab.wait)) fcamCabLens(V, fcamPivot, dt); else
  fcamLensStep(V, fcamPivot, cur.yaw, cur.pitch, V.wall, dt, cast, floorAt);
  if (V.leave && V.leave.home && Date.now() - fcamState.lastUserOrbitAt > FCAM_ORBIT_MS) {
    const d = fcamWrapAngle(Math.atan2(V.p.x - V.s.x, V.p.z - V.s.z) - cur.yaw), most = FCAM_SWING * dt;
    cur.yaw += Math.max(-most, Math.min(most, d)); goal.yaw = cur.yaw; V.stepYaw = cur.yaw;
  }
  fcamPut(camera.position, fcamPutLens, V.p.x, V.p.y, V.p.z);
  // (taken on from another view: what it looks at moves over too, not at once)
  V.lookK = Math.min(1, V.lookK + dt / 0.6);
  const lk = V.lookK * V.lookK * (3 - 2 * V.lookK);
  const look = fcamSwing(V, V.look.x + (fcamPivot.x - V.look.x) * lk, V.look.y + (fcamPivot.y - V.look.y) * lk, V.look.z + (fcamPivot.z - V.look.z) * lk, dt);
  fcamPut(controls.target, fcamPutLook, look.x, look.y, look.z);
  if (exploreCam.orbitMin === undefined) exploreCam.orbitMin = controls.minDistance;
  controls.minDistance = Math.min(exploreCam.orbitMin, camera.position.distanceTo(controls.target) * 0.98);
  fcamLookUp();
  fcamFadeStep(T, dt);
}

// Is he at work on the spot? Welding is building (state.isBuilding, js/shopmaker.js), not practising: his hands counted for nothing there, and the plasma
// table's beam stood before them for a whole seam
function fcamAtWork() { return typeof state !== 'undefined' && !state.isWalking && !state.riding && Boolean(state.isPracticing || state.isBusy || (typeof weldRig !== 'undefined' && weldRig.active)); }

// Some work is all in front of him: straight behind him his back hid the arc for the whole weld (BUG-333). While he welds the view stands this far round to the
// open side of the table, so arc, torch and hood are seen; behind him again when he is done. (radians from right behind him; 0: right behind)
const FCAM_WORK_SIDE = 0.95;
// (to the side where head and hands are seen best, fcamSightCost, and that one as long as he stays at that seam: on the floor pallet one side is the plasma table)
const fcamWeld = { side: 0, x: 0, z: 0 };
// He eats or drinks, or picks fruit: from behind there is only his back, and whole meals went by without the food in the picture. So it goes round to his front
// quarter, slowly, to the side from which his face and hands are seen, and stays there till he has done. Nowhere good: it stays behind him, and asks again later
const FCAM_MEAL = { after: 0.8, sides: [1.9, -1.9, 2.3, -2.3, 1.5, -1.5, 2.7, -2.7], pick: [1.3, -1.3, 1.6, -1.6, 1, -1], again: 3, most: 1.6 }, fcamMeal = { side: 0, x: 0, z: 0, t: 0, rest: 0 };
function fcamEats() {
  if (state.isWalking || state.riding) return false;
  const c = typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null;
  return Boolean(c && c.A && /^eat/.test(c.A.name || '')) || /^(Eating|Drinking|Having (a|an|his) |Picking )/.test(state.moodTitle || '');
}
// (a post or the like right before the lens hides nothing of him and still is a sixth of the picture, for the whole drink: the string lights' post on the pier. 0 from FCAM_POST off on, 1.2 at the lens)
const FCAM_POST = 3;
function fcamPostBefore(P, S) {
  if (typeof solidStill !== 'function') return 0;
  const list = solidStill(P.x, P.z, P.y - 1, FCAM_POST); if (!list.length) return 0;
  const H = solidRoom(list, P.x, P.z, P.y - 1, FCAM_POST);
  return H.r && (H.x - P.x) * (S.x - P.x) + (H.z - P.z) * (S.z - P.z) > 0 ? 1.2 * (1 - H.d / FCAM_POST) : 0;
}
function fcamMealSide(dt) {
  const M = fcamMeal; if (!fcamEats() || typeof keloHead === 'undefined' || !keloHead || !keloRightHand || !fcamView.s) { M.t = M.rest = 0; return M.side = 0; }
  const k = keloGroup.position, V = fcamView;
  M.t += dt; M.rest -= dt; if (M.side && Math.hypot(k.x - M.x, k.z - M.z) < 0.8) return M.side;
  if (M.t < FCAM_MEAL.after || M.rest > 0) return M.side = 0;
  const back = keloGroup.rotation.y + Math.PI, need = Math.min(FCAM_NEED, V.base * V.zoom * 0.95) * 0.8, from = exploreCam.cur.yaw; let best = 0, least = FCAM_MEAL.most;
  // (picking he faces the row: his front is on the other side of it, and up the ladder the next tree filled half the picture. Beside him, in the aisle)
  (/^Picking /.test(state.moodTitle || '') ? FCAM_MEAL.pick : FCAM_MEAL.sides).forEach((s, i) => { const P = fcamSightSpot(back + s); if (P.room < need) return; const c = fcamSightCost(P) + 0.06 * i + 0.1 * Math.abs(fcamWrapAngle(back + s - from)) + (fcamFill(P, V.s, FCAM_FILL_MOST) >= FCAM_FILL_MOST ? 0.8 : 0) + fcamPostBefore(P, V.s); if (c < least) { least = c; best = s; } });
  M.x = k.x; M.z = k.z; if (!best) M.rest = FCAM_MEAL.again;
  return M.side = best;
}
function fcamWorkSide(dt = 0) {
  const meal = fcamMealSide(dt); if (meal) return meal;
  if (!(typeof weldRig !== 'undefined' && weldRig.active && !state.isWalking && (weldRig.arc || weldRig.grinding || weldRig.pose && weldRig.pose.kind === 'weld'))) { return fcamLineSide() || fcamToolSide(dt); }
  const W = fcamWeld, k = keloGroup.position;
  if (!W.side || Math.hypot(k.x - W.x, k.z - W.z) > 0.8) { const y = keloGroup.rotation.y + Math.PI, c = s => fcamSightCost(fcamSightSpot(y + s)); W.x = k.x; W.z = k.z; W.side = c(-FCAM_WORK_SIDE) < c(FCAM_WORK_SIDE) - 0.4 ? -FCAM_WORK_SIDE : FCAM_WORK_SIDE; }
  return W.side;
}
// Where he stands at his work and head or hands have not been seen for a while, the view swings slowly to the nearest side that shows them, and stays there
// until he walks on or it is hidden there too. What only stands between has faded by then: this is for what never fades (what he works with, a
// building's frame) and for his own back.
const FCAM_SIGHT_S = 2, FCAM_SIGHT_WALL_S = 0.4, FCAM_SIGHT_AGAIN_S = 8, FCAM_SIGHT_TURN = 0.7, FCAM_SIGHTS = [0.5, -0.5, 0.95, -0.95, 1.3, -1.3, 1.7, -1.7, 2.1, -2.1];   // (seconds hidden before it swings; radians a second)
const fcamSight = { t: 0, ago: 0, yaw: null, x: 0, z: 0, rest: 0, wall: false, none: false, hid: 0 };   // (wall: what hides him never fades; none: looked round and found no side)
const fcamSightP = { x: 0, y: 0, z: 0 }, fcamSightD = { x: 0, y: 0, z: 0 }, fcamSightW = new THREE.Vector3();
// Where the lens would stand that way round (yaw) from him, as far off as there is room; .room: how far
function fcamSightSpot(yaw) {
  const V = fcamView, S = V.s, len = V.base * V.zoom, cp = Math.cos(V.basePitch), h = Math.sin(V.basePitch), x = Math.sin(yaw) * cp, z = Math.cos(yaw) * cp;
  const r = Math.max(0.5, Math.min(len, fcamCast(S, { x, y: h, z }, 0.1, len + 1) - 0.6, V.box ? fcamBoxRoom(V.box, S, x, h, z, FCAM_BOX_KEEP) : Infinity)), P = fcamSightP;
  P.x = S.x + x * r; P.y = S.y + h * r; P.z = S.z + z * r; P.room = r;
  return P;
}
// What is hidden from there: 3 for his head, 1 for each hand; a tenth of it where the thing between fades
function fcamSightLine(P, w, stop) {
  const D = fcamSightD, x = w.x - P.x, y = w.y - P.y, z = w.z - P.z, L = Math.hypot(x, y, z); let c = 0;
  if (L < stop + 0.1) return 0;
  D.x = x / L; D.y = y / L; D.z = z / L;
  for (const q of fcamNear) {
    if (!fcamMeets(q.box, 0, P.x, P.y, P.z, D.x, D.y, D.z, 0, L - stop) || !q.solid) continue;
    if (q.o.userData && q.o.userData.lotAt) { fcamLotSkip.all = true; const h = fcamMeshHit(q, P, D, 0, L - stop); fcamLotSkip.all = false; if (h < Infinity) return 1; continue; }   // (the walls in it; its furniture by itself, below)
    if (!(fcamMeshHit(q, P, D, 0, L - stop) < Infinity)) continue;
    if (typeof fcamIsHis === 'function' && (fcamHisTop(q.o) || fcamWallNow(q.o))) { fcamSight.wall = true; return 1; }
    // (the back of the chair he sits on or stands at never fades for his hands, fcamLowBeside: taken for one that does, it hid them in the Sky Lounge as long as he sat)
    if (stop < 0.5 && !fcamFades.has(q.o) && typeof fcamLowBeside === 'function' && q.box && fcamLowBeside(q)) { fcamSight.wall = true; return 1; }
    if (fcamFades.has(q.o) || (!fcamWorksWith(q) && !fcamHisMachine(q.o) && fcamFadeable(q.o))) { c = Math.max(c, 0.1); continue; }
    return 1;
  }
  if (typeof fcamLotAt !== 'undefined') for (const q of fcamLotAt.list) if (fcamMeshHit(q, P, D, 0, L - stop) < Infinity) {
    if (fcamIsHis(q.o) || (stop < 0.5 && fcamLowBeside(q))) { fcamSight.wall = true; return 1; }
    if (fcamWorksWith(q)) return 1; c = Math.max(c, 0.1);
  }
  return c;
}
// (his own body: a line that passes his spine nearer than his chest is wide, before it gets to the hand)
function fcamSightBack(P, w) {
  const k = keloGroup.position, dx = w.x - P.x, dz = w.z - P.z, a = Math.hypot(dx, dz) || 1, x = k.x - P.x, z = k.z - P.z, t = (x * dx + z * dz) / a;
  return t < a - 0.1 && Math.abs(x * dz - z * dx) / a < 0.27;
}
// (outside the picture: what he does belongs in it with him)
function fcamSightAside(P, w) {
  const S = fcamView.s, a = Math.atan2(S.x - P.x, S.z - P.z), b = Math.atan2(w.x - P.x, w.z - P.z), cam = typeof camera !== 'undefined' && camera.fov ? camera : null;
  return Boolean(cam) && Math.abs(fcamWrapAngle(b - a)) > Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect) * 0.92;
}
function fcamSightCost(P) {
  const head = keloHead.getWorldPosition(fcamSightW); let c = 3 * fcamSightLine(P, head, 0.5);
  for (const h of [keloRightHand, keloLeftHand]) { const w = h.getWorldPosition(fcamSightW); c += fcamSightBack(P, w) ? 0.8 : fcamSightLine(P, w, 0.35) || (fcamSightAside(P, w) ? 0.8 : 0); }
  return c;
}
const fcamSightHidden = c => c >= 1.6;   // (his head, or both hands)
function fcamSightYaw(V, dt) {
  const S = fcamSight, k = keloGroup.position;
  if (!V.on || !fcamAtWork() || Math.hypot(k.x - S.x, k.z - S.z) > 0.9 || typeof keloHead === 'undefined' || !keloHead || !keloRightHand || !keloLeftHand) { S.t = 0; S.rest = 0; S.yaw = null; S.none = false; S.x = k.x; S.z = k.z; return null; }
  S.ago += dt; if (S.ago < 0.2) return S.yaw;
  const gone = Math.min(0.4, S.ago); S.ago = 0; S.rest = Math.max(0, S.rest - gone);
  // (behind what he works at or another vehicle, which stay: at once. One swing a work place, and it stays there; a second only once he has been hidden long)
  S.wall = false; S.t = fcamSightHidden(fcamSightCost(V.p)) ? S.t + gone : Math.max(0, S.t - gone * 0.5);
  if (S.t < (S.yaw !== null ? FCAM_SIGHT_AGAIN_S : S.wall ? FCAM_SIGHT_WALL_S : FCAM_SIGHT_S) || S.rest) return S.yaw;
  const back = fcamWrapAngle(keloGroup.rotation.y + Math.PI), from = exploreCam.cur.yaw, need = Math.min(FCAM_NEED, V.base * V.zoom * 0.95) * 0.8, was = fcamSightCost(V.p);
  let best = null, most = was - 0.7;
  for (const b of FCAM_SIGHTS) {
    const P = fcamSightSpot(back + b); if (P.room < need) continue;
    const c = fcamSightCost(P) + 0.12 * Math.abs(b) + 0.1 * Math.abs(fcamWrapAngle(back + b - from));
    if (c < most) { most = c; best = back + b; }
  }
  S.t = 0; S.rest = best === null ? 6 : 4;   // (nowhere better: not asked again at once)
  S.none = best === null; if (best !== null) S.yaw = best;
  return S.yaw;
}
// The electronics line and its benches (js/electronics.js elAtWork): the board lies on them right before his chest, and at most steps his back hid it (BUG-358).
// To the side with more room at that machine, and to that one as long as he stands there
const FCAM_LINE_SIDE = 1.25;   // (further round than at the welding table: the board lies closer to his chest)
const fcamLine = { key: null, side: 0 };
function fcamLineSide() {
  const key = typeof elAtWork === 'function' && !state.isWalking ? elAtWork() : null, L = fcamLine, V = fcamView;
  if (!key) { L.key = null; return L.side = 0; }
  if (L.key === key) return L.side;
  const len = V.base * V.zoom, cp = Math.cos(V.basePitch), h = Math.sin(V.basePitch), room = s => {
    const y = keloGroup.rotation.y + Math.PI + s * FCAM_LINE_SIDE, x = Math.sin(y) * cp, z = Math.cos(y) * cp;
    return Math.min(len, fcamCast(V.s, { x, y: h, z }, 0.1, len + 1) - 0.6, V.box ? fcamBoxRoom(V.box, V.s, x, h, z, FCAM_BOX_KEEP) : Infinity);
  };
  L.key = key;
  return L.side = room(-1) > room(1) + 0.3 ? -FCAM_LINE_SIDE : FCAM_LINE_SIDE;
}

// Chopping, splitting, digging, raking, sweeping, drilling (KELO_ACTS of mode 'dig'): the tool swings right before him, and straight behind him his back hid
// it. His hands come out over his shoulder at every stroke, so fcamSightYaw, which waits till they have been hidden for a while, never asked for a side.
// The same where a job puts both his hands on something before him (setKeloReach: packing fruit, probing hay, scrubbing, scraping, the farm's broom): his
// hands showed at his sides and what they did did not. The side with room where head and hands are seen best; the same one from stroke to stroke and at
// the next spot beside it, till he walks off
const FCAM_TOOL_S = 0.6, FCAM_TOOL_AHEAD = 0.25;   // (so long at it, his hands this far before him: no swing for a door's handle or a switch)
const fcamTool = { side: 0, last: 1, x: 0, z: 0, t: 0 };
function fcamToolNow(k) {
  const c = typeof keloClip !== 'undefined' && keloClip.cur;
  if (c && c.A.mode === 'dig' && c.phase !== 'out') return FCAM_TOOL_S;
  if (typeof keloReach === 'undefined' || !keloReach.fn || !keloRightHand || !keloLeftHand || !fcamAtWork() || fcamSits() || fcamCarrier()) return 0;
  const a = keloGroup.rotation.y, x = Math.sin(a), z = Math.cos(a);
  return [keloRightHand, keloLeftHand].every(h => { const w = h.getWorldPosition(fcamSightW); return (w.x - k.x) * x + (w.z - k.z) * z > FCAM_TOOL_AHEAD; }) ? 1 : 0;
}
function fcamToolSide(dt = 0) {
  const T = fcamTool, k = keloGroup.position;
  if (state.isWalking || state.riding || !fcamView.s) { T.t = 0; return T.side = 0; }
  const on = fcamToolNow(k); T.t = on === 1 ? T.t + dt : on ? FCAM_TOOL_S : 0;
  if (!on && !fcamAtWork()) return T.side = 0;
  if (T.side && Math.hypot(k.x - T.x, k.z - T.z) < 0.8) return T.side;
  if (T.t < FCAM_TOOL_S) return T.side = 0;
  const V = fcamView, y = keloGroup.rotation.y + Math.PI, need = Math.min(FCAM_NEED, V.base * V.zoom * 0.95) * 0.8, was = T.last;
  const cost = s => { const P = fcamSightSpot(y + s * FCAM_WORK_SIDE), room = P.room; return fcamSightCost(P) + (room < need ? 1.5 : 0); };
  T.x = k.x; T.z = k.z; T.last = cost(-was) < cost(was) - 0.4 ? -was : was;
  return T.side = T.last * FCAM_WORK_SIDE;
}

// GETTING IN AND OUT, one rule for every vehicle and every bay. The lens went by the ride's own place, high behind the machine, and from there straight in to walking
// distance: beside a wall or another vehicle that way led behind it, and for four seconds there was nothing but its dark side. Now a place is looked for from which
// his way down, the door and where he will stand are all seen, with a free way there for the lens; it goes there softly, stands still while he climbs, and takes up
// its walk behind him once he has gone off a few steps. It is looked for while the vehicle still rolls out, so it is known before the door opens. The place it has
// already is as good as any if he is seen from there; and the player's own hand on the view ends it.
const FCAM_CAB = { pitch: [0.3, 0.62, 0.88, 0.95], dist: [6.4, 8.6, 5, 11], turns: 16, look: 10, off: 2.6, stay: 5, top: 20, pull: 80, good: 0.5, steep: 0.93, round: 5, lost: 14, roll: 3, far: 25, farS: 1.1 };
const fcamCab = { on: false, id: null, dir: '', todo: null, at: 0, low: -Infinity, outX: 0, outZ: 0, best: null, cost: Infinity, spot: null, way: [], v: 0, seen: [], own: [], box: null, wait: false, hunt: null, x: 0, z: 0, t: 0, since: 0, stillT: 0, wasX: 0, wasZ: 0, done: '' };
const fcamCabD = { x: 0, y: 0, z: 0 }, fcamCabP = { x: 0, y: 0, z: 0 };
// The first solid thing that way, the vehicle he climbs out of too
function fcamCabCast(o, d, near, far, own = fcamCab.own) {
  let best = fcamCast(o, d, near, far);
  for (const c of own) { if (!c.solid) continue; const h = fcamMeshHit(c, o, d, near, Math.min(far, best)); if (h < best) best = h; }
  return best;
}
function fcamCabSees(P, w, stop, own) {
  const x = w.x - P.x, y = w.y - P.y, z = w.z - P.z, L = Math.hypot(x, y, z), D = fcamCabD; if (L < stop + 0.1) return true;
  D.x = x / L; D.y = y / L; D.z = z / L; return !(fcamCabCast(P, D, 0, L - stop, own) < L - stop);
}
// What a place for the lens is worth: 0 is as good as it gets; Infinity: it cannot stand there. (most: dearer than that need not be known exactly)
function fcamCabCost(P, most) {
  const C = fcamCab, S = C.seen, L = fcamView.p; let c = Math.min(0.8, 0.025 * Math.hypot(P.x - L.x, P.y - L.y, P.z - L.z));
  // (the way there straight over him: the view looked down on his head and the horizon tipped over)
  { const w = S[0][0], x = P.x - L.x, z = P.z - L.z, q = x * x + z * z, t = q > 1e-6 ? Math.max(0, Math.min(1, ((w.x - L.x) * x + (w.z - L.z) * z) / q)) : 0; if (t > 0 && t < 1 && Math.hypot(L.x + x * t - w.x, L.z + z * t - w.z) < 3) c += 1.6; }
  if (P.y < C.low || P.y < exploreSolidGroundAt(P.x, P.z) + 0.85 || (C.box && !fcamInBox(C.box, P, -0.45))) return Infinity;
  if (!C.box && fcamTownRoom(P)) return Infinity;
  // (steep down on him where he stands by the door, or a step out from it: most of the picture is the top of his head and the ground)
  { const w = S[0][0], h = Math.min(Math.hypot(P.x - w.x, P.z - w.z), Math.hypot(P.x - w.x - C.outX * 1.1, P.z - w.z - C.outZ * 1.1)); c += 4 * Math.max(0, Math.atan2(P.y - w.y + 0.3, h) - 0.75);
    // (from the far side of what he gets into or out of he is seen through its windows only: a step aside and he is gone, at the helicopter)
    const x = P.x - w.x, z = P.z - w.z; c += 0.9 * Math.max(0, -(x * C.outX + z * C.outZ) / (Math.hypot(x, z) || 1)); if (c >= most) return Infinity; }
  for (const [w, k, stop, own] of S) { if (!fcamCabSees(P, w, stop, own)) c += k; if (c >= most) return Infinity; }
  // (what stands before the rest of the picture, nearer than he)
  const m = S[0][0], x = m.x - P.x, z = m.z - P.z, y = m.y - P.y, h = Math.hypot(x, z) || 1, far = Math.hypot(h, y); let n = 0;
  for (const a of [-0.55, -0.28, 0.28, 0.55]) for (const b of [-0.22, 0.18]) { const D = fcamCabD, q = Math.atan2(x, z) + a, p = Math.atan2(y, h) + b; D.x = Math.sin(q) * Math.cos(p); D.y = Math.sin(p); D.z = Math.cos(q) * Math.cos(p); if (fcamCabCast(P, D, 0, far * 0.9) < far * 0.9) n++; }
  c += n * 0.3 + Math.max(0, n - 2) * 0.25; if (c >= most || !exploreArmLensClear(fcamCabCast, P.x, P.y, P.z)) return Infinity;
  return c;
}
// A free way for the lens to there: straight, round him by either side, or up and over what stands between; null: none, then one is hunted for (fcamCabHunt).
// (up and over led above his head, and the picture was the top of it: the first way that never looks down on him steeper than FCAM_CAB.steep, else the least steep one)
const fcamCabFloor = q => Math.max(fcamCab.low, exploreSolidGroundAt(q.x, q.z) + 0.85);
function fcamCabWay(P) {
  const L = fcamView.p, k = keloGroup.position, H = { x: k.x, y: k.y + 1.2, z: k.z }, clear = w => { let a = L; for (const b of w) { if (!fcamClear(fcamCabCast, a, b)) return false; a = b; } return true; };
  let best = null, least = Infinity;
  const look = w => { const s = fcamCabSteep(L, w, H); if (s >= least || !clear(w)) return false; best = w; least = s; return s <= FCAM_CAB.steep; };
  if (look([P])) return best;
  // (from as far off as the whole balloon needs, BUG-787: the way went up over the envelope, 73 degrees above him, and stood there for six seconds. Down before it first, where
  // it still sees all of it, then in under it)
  { const x = L.x - H.x, z = L.z - H.z, h = Math.hypot(x, z); if (h > FCAM_CAB.far) for (const r of [14, 20, 28, 40]) { if (r > h * 0.8) break;
    const q = { x: H.x + x / h * r, z: H.z + z / h * r }; q.y = Math.max(fcamCabFloor(q), H.y + 2.4); const e = Math.atan2(P.x - H.x, P.z - H.z), a = Math.atan2(x, z), t = fcamWrapAngle(e - a);
    if (look([q, P])) return best;
    const w = [q], n = Math.ceil(Math.abs(t) / 0.7); for (let i = 1; i < n; i++) { const b = a + t * i / n, m = { x: H.x + Math.sin(b) * 7, z: H.z + Math.cos(b) * 7 }; m.y = Math.max(fcamCabFloor(m), P.y); w.push(m); } w.push(P); if (look(w)) return best; } }
  const a = Math.atan2(L.x - H.x, L.z - H.z), d = fcamWrapAngle(Math.atan2(P.x - H.x, P.z - H.z) - a), r0 = Math.hypot(L.x - H.x, L.z - H.z), r1 = Math.hypot(P.x - H.x, P.z - H.z);
  // (the shorter side first; a nearly full circle is no way)
  if (Math.abs(d) > 0.5) for (const turn of [d, d - Math.sign(d) * Math.PI * 2]) { if (Math.abs(turn) > 4.4) continue;
    const n = Math.ceil(Math.abs(turn) / 0.7), w = []; for (let i = 1; i < n; i++) { const t = i / n, r = Math.max(FCAM_CAB.round, r0 + (r1 - r0) * t), y = L.y + (P.y - L.y) * t; w.push({ x: H.x + Math.sin(a + turn * t) * r, y, z: H.z + Math.cos(a + turn * t) * r }); } w.push(P); if (look(w)) return best; }
  for (const up of [2, 4, 7]) { const y = Math.max(L.y, P.y) + up, b = { x: P.x, y, z: P.z }, m = { x: (L.x + P.x) / 2, y, z: (L.z + P.z) / 2 }; for (const w of [[m, P], [b, P], [{ x: L.x, y, z: L.z }, P]]) if (look(w)) return best; }
  return best;
}
// None of these is free: he has let the excavator down in the north hall, and the lens, high up behind it on the drive, was outside above the door. It CUT to its place
// in there, 17 u in one frame. So a way is hunted for from point to point: along the way he drove in by (his own trail, by the door), round him on three circles low and
// high, and down from where it is. The shortest that is free, a few looks a frame (yield), the lens waiting where it is. None at all: it stays there, and what
// stands before him fades as beside any vehicle
const FCAM_HUNT = { step: 9, most: 900, frame: 45 };
function* fcamCabHunt(P) {
  const L = { ...fcamView.p }, k = keloGroup.position, H = { x: k.x, y: k.y + 1.2, z: k.z }, N = [{ ...P }], dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), add = (x, y, z) => N.push({ x, y: Math.max(y, fcamCab.low, exploreSolidGroundAt(x, z) + 0.85), z });
  const t = fcamView.trail || []; for (let i = t.length - 1; i >= 0; i -= 3) for (const up of [1.2, 2.6]) add(t[i].x, t[i].y + up, t[i].z);
  for (const rad of [3.5, 6, 9.5]) for (let i = 0; i < 12; i++) for (const y of new Set([H.y + 1.6, Math.max(P.y, H.y + 3.6)])) add(H.x + Math.sin(i * Math.PI / 6) * rad, y, H.z + Math.cos(i * Math.PI / 6) * rad);
  for (const y of [H.y + 1.6, H.y + 3.6]) for (const [x, z] of [[L.x, L.z], [(L.x + H.x) / 2, (L.z + H.z) / 2], [P.x, P.z]]) add(x, y, z);
  // (the cheapest next step first, and a step is only looked at when its turn has come: most never are)
  const dear = N.map(n => 6 * Math.max(0, Math.atan2(n.y - H.y, Math.hypot(n.x - H.x, n.z - H.z)) - FCAM_CAB.steep)), done = new Set(), open = [];
  const from = (a, g, before) => { for (let i = 0; i < N.length; i++) { if (done.has(i)) continue; const d = dist(a, N[i]); if (d > FCAM_HUNT.step && i) continue; open.push({ i, a, g: g + d + dear[i], f: g + d + dear[i] + dist(N[i], P), before }); } };
  from(L, 0, null);
  for (let n = 1; open.length && n <= FCAM_HUNT.most; n++) {
    if (n % FCAM_HUNT.frame === 0) yield null;
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i].f < open[b].f) b = i;
    const e = open[b]; open[b] = open[open.length - 1]; open.pop(); if (done.has(e.i)) { n--; continue; }
    if (!fcamClear(fcamCabCast, e.a, N[e.i])) continue;
    done.add(e.i);
    if (e.i === 0) { const all = []; for (let q = e; q; q = q.before) all.unshift(N[q.i]); const way = []; for (let a = L, i = 0; i < all.length;) { let j = all.length - 1; while (j > i && !(fcamClear(fcamCabCast, a, all[j]) && fcamCabSteep(a, [all[j]], H) <= FCAM_CAB.steep)) j--; way.push(all[j]); a = all[j]; i = j + 1; } return way; }
    from(N[e.i], e.g, e);
  }
  return [];
}
// How steeply it looks down on him at the worst along that way (rad), not counting where it starts
function fcamCabSteep(L, way, H) {
  let a = L, s = 0; for (const b of way) { for (let t = 0.08; t < 1.01; t += 0.04) s = Math.max(s, Math.atan2(a.y + (b.y - a.y) * t - H.y, Math.hypot(a.x + (b.x - a.x) * t - H.x, a.z + (b.z - a.z) * t - H.z))); a = b; }
  return s;
}
// v, where he sits and where he stands (or will): what has to be seen, and the places to be looked at, the likeliest first
function fcamCabAsk(v, seat, door, dir) {
  const C = fcamCab, k = keloGroup.position, V = fcamView, top = vehicleMeshes[v.id], g = Math.max(exploreGroundAt(door.x, door.z), typeof wheelFloorAt === 'function' ? wheelFloorAt(door.x, door.z) : -1e9), sy = Math.max(g, k.y), at = (x, y, z) => ({ x, y, z });
  C.id = v.id; C.dir = dir; C.hunt = null; C.best = null; C.cost = Infinity; C.at = 0; C.x = door.x; C.z = door.z;
  C.box = fcamRoomAt(at(door.x, g + 1, door.z));
  // (his way: where he stands, each step, the seat: js/kelo-cab.js knows them; else straight from the one to the other)
  const cab = top && typeof keloCabOf === 'function' ? keloCabOf(top) : null, sat = cab ? cab.wrap.localToWorld(keloCabSeatRoot(cab, new THREE.Vector3())) : { x: seat.x, y: dir === 'out' ? sy : g + 0.6, z: seat.z };
  const head = p => at(p.x, p.y + 1.9, p.z), way = cab ? cab.steps.map(n => cab.wrap.localToWorld(keloCabStepRoot(cab, n, new THREE.Vector3()))) : [];
  if (!way.length) way.push(at((door.x + sat.x) / 2, (g + sat.y) / 2, (door.z + sat.z) / 2));
  // (and on the ground close in, where he works the door: its leaf stands out past him there)
  // (and a step out from it: there he stands back as the leaf swings, and that way he walks off. The helicopter's cabin hid him there from the far side)
  const oh = Math.hypot(door.x - sat.x, door.z - sat.z) || 1, ox = (door.x - sat.x) / oh * 1.1, oz = (door.z - sat.z) / oh * 1.1;
  C.outX = ox / 1.1; C.outZ = oz / 1.1;
  const s0 = way[0], close = [0.45, 0.85].map(t => [at(door.x + (s0.x - door.x) * t, g + 1.9, door.z + (s0.z - door.z) * t), 1.1, 0.35]);
  // (his feet find the first step from nearer in than the straight way: behind the dump truck's open leaf)
  { const x = (door.x + s0.x) / 2, z = (door.z + s0.z) / 2, h = Math.hypot(seat.x - x, seat.z - z) || 1; close.push([at(x + (seat.x - x) / h * 0.45, g + 2.2, z + (seat.z - z) / h * 0.45), 1.4, 0.35]); }
  C.seen = [[at(door.x, g + 1.9, door.z), 3, 0.35], ...close, [at(door.x + ox, g + 1.9, door.z + oz), 1.2, 0.35], [at(door.x, g + 1, door.z), 0.8, 0.35], ...way.map(p => [head(p), 3 / way.length, 0.35]), [[way[way.length - 1], sat].map(head).reduce((a, b) => at((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)), 1, 0.35]];   // (and between the last step and the seat: the combine's auger hid him there)
  C.own = []; C.shut = []; const list = []; if (top) top.traverseVisible(o => { if (o.isMesh && !o.isSkinnedMesh && o.geometry && o.geometry.attributes.position && o.material) list.push(o); }); fcamLook(list, C.shut); C.seen.push([head(sat), 1.3, 0.35, C.shut], [head(sat), 1, 0.35]);
  // (its door as it will stand open: the leaf swung in between him and the lens as he climbed)
  const D = top && top.userData.door, K = D && typeof keloDoorOf === 'function' ? keloDoorOf(top) : null, a = D ? D.rotation.y : 0;
  if (D) { D.rotation.y = K ? K.open * keloDoorWay(top) : (top.userData.doorOpen || BOARD_OPEN) * (top.userData.doorHinge === 'front' ? -1 : 1) * (D.position.z > 0 ? -1 : 1); D.updateMatrixWorld(true); }
  C.leaf = D ? D.rotation.y : 0; fcamLook(list, C.own); if (D) { D.rotation.y = a; D.updateMatrixWorld(true); }
  // (the controls keep the lens above what it looks at, js/scene.js maxPolarAngle: with him up in the combine's seat it was pushed up from a lower place, to behind the auger)
  C.low = sat.y + KELO_CHEST_Y + 0.35;
  const m = C.seen[0][0], from = Math.atan2(V.p.x - m.x, V.p.z - m.z), out = Math.atan2(door.x - seat.x, door.z - seat.z), all = [];
  if (Math.hypot(V.p.x - m.x, V.p.y - m.y, V.p.z - m.z) < 12) all.push([-1, { ...V.p }]);
  FCAM_CAB.pitch.forEach((p, i) => FCAM_CAB.dist.forEach((d, j) => { if (d > 10 && sat.y - g < 2) return; for (let n = 0; n < FCAM_CAB.turns; n++) { const a = n * Math.PI * 2 / FCAM_CAB.turns, c = Math.cos(p); all.push([i * 0.3 + j * 0.15 + 0.12 * Math.abs(fcamWrapAngle(a - from)) + 0.12 * Math.abs(fcamWrapAngle(a - out)), at(m.x + Math.sin(a) * c * d, Math.max(C.low, m.y - 0.3 + Math.sin(p) * d), m.z + Math.cos(a) * c * d)]); } }));
  C.todo = all.sort((a, b) => a[0] - b[0]);
}
function fcamCabLook() {
  const C = fcamCab; if (!C.todo) return;
  for (let n = 0; n < FCAM_CAB.look * (C.wait ? 1.6 : 1) && C.at < C.todo.length; n++) {
    const [dear, P] = C.todo[C.at++], c = Math.max(0, dear); if (c >= C.cost) { C.todo = null; return; }
    const w = c + fcamCabCost(P, C.cost - c); if (w < C.cost) { C.cost = w; C.best = P; }
  }
  if (C.at >= C.todo.length) C.todo = null;
}
// He is all but in his seat: the vehicle rolls the moment he is, and the lens needs that long to be far enough off to see all of it
const FCAM_SIT = { s: 1.1, share: 0.35 };
function fcamSitsDown(C, ride) {
  if (C.dir !== 'in' || !ride || typeof keloClip === 'undefined') return false;
  const q = keloClip.cur; if (!q || !q.A || q.A.name !== 'drive' || !q.clip) return false; if (q.phase === 'loop') return true; if (q.phase !== 'in') return false;
  const all = q.clip.d / Math.max(0.05, q.sp); return q.t > 0.2 && all - q.t / Math.max(0.05, q.sp) < Math.min(FCAM_SIT.s, all * FCAM_SIT.share);
}
// Each frame before the goal is set: is it his climb, and where does the lens belong? True while this rule has the view
function fcamCabStep(dt) {
  const C = fcamCab, V = fcamView, c = typeof vehClimb !== 'undefined' ? vehClimb : null, k = keloGroup.position, ride = state.riding;
  const mine = Date.now() - fcamState.lastUserOrbitAt < FCAM_ORBIT_MS || Boolean(exploreCam.drag && exploreCam.drag.moved), of = id => (state.vehicles || []).find(q => q.id === id);
  // (he stands still in it: the place is looked for, not gone to)
  const go = Math.hypot(k.x - C.wasX, k.z - C.wasZ); C.stillT = ride && go < 0.4 * dt ? C.stillT + dt : 0; C.wasX = k.x; C.wasZ = k.z;
  if (!V.on || mine) { if (C.on) fcamCabEnd(); C.todo = null; C.id = null; return false; }
  // (or rolls the last half metre into its own bay: he gets out as soon as it stands, and the lens was still up behind it then)
  if (!C.on && !c && ride && !fcamCabAloft(ride, k) && (C.stillT > 0.25 || go < FCAM_CAB.roll * dt && fcamCabHome(of(ride), k) && C.homeD < 0.5) && !(C.id === ride && Math.hypot(k.x - C.sx, k.z - C.sz) < 0.5)) { const v = of(ride); if (v && vehicleMeshes[ride]) { C.sx = k.x; C.sz = k.z; fcamCabAsk({ id: ride }, k, boardingSpot({ ...v, x: k.x, z: k.z, rotY: (state.botRotY || 0) - Math.PI / 2 }), 'out'); } }
  // (stood in its own bay, the drive over: he gets out next, so it goes there now, and he is seen in his seat)
  if (C.satIn && (C.satIn !== ride || Math.hypot(k.x - C.satX, k.z - C.satZ) > 1)) C.satIn = null;   // (he has only just got in, and has not driven yet)
  if (!C.on && !c && ride && !C.satIn && !fcamCabAloft(ride, k) && C.stillT > 0.3 && C.id === ride && C.dir === 'out' && !(typeof vehDriveRunning !== 'undefined' && vehDriveRunning) && fcamCabHome(of(ride), k)) { C.on = true; C.climb = null; C.spot = null; C.v = 0; C.t = 0; C.since = 0; }
  if (c && !(C.on && C.climb === c) && C.satBy !== c) {
    const v = of(c.id), out = c.dir === 'out'; if (!v) return false;
    // (known already, unless he gets out at another place than was thought; asked before it is looked for anew: that writes the way he goes, and the place he had got in
    // by was taken for the one to get out by, on the far side of the helicopter)
    const known = out && C.id === c.id && C.dir === 'out' && Math.hypot(C.x - c.to.x, C.z - c.to.z) < 1, there = known && C.on && C.spot;
    if (!known) fcamCabAsk(v, out ? c.from : c.to, out ? c.to : c.from, c.dir);
    C.x = out ? c.to.x : c.from.x; C.z = out ? c.to.z : c.from.z; C.on = true; C.climb = c; C.t = 0; C.since = 0; if (!there) { C.spot = null; C.v = 0; }
  }
  if (!C.on && !c && !ride && V.rodeIn) { V.rodeIn = false; if (Math.hypot(V.p.x - k.x, V.p.y - k.y, V.p.z - k.z) > FCAM_CAB.far) fcamCabFetch(); }
  if (C.on) {
    const climbs = !fcamSitsDown(C, ride) && (Boolean(c) || Boolean(fcamClimbsOut()) || (C.dir === 'in' && Boolean(ride) && keloCabBoarding())); C.t += dt; C.since = climbs ? 0 : C.since + dt;
    // (wherever he is now, it is not at that door: the lens does not stand there looking after him)
    if (Math.hypot(k.x - C.x, k.z - C.z) > FCAM_CAB.lost) fcamCabEnd(); else
    // (in his seat: behind it now, while it still stands. Only as it rolled, the lens came round after it and cut it off)
    if (!climbs && ride) { if (C.dir === 'in') { C.satIn = ride; C.satBy = c; C.satX = k.x; C.satZ = k.z; } if (C.dir === 'in' || C.stillT < 0.05) fcamCabEnd(); }
    else if (!climbs && (C.dir === 'in' || C.since > FCAM_CAB.stay || Math.hypot(k.x - C.x, k.z - C.z) > FCAM_CAB.off)) fcamCabEnd();
  }
  fcamCabLook();
  if (C.on && !C.spot && C.best && !C.hunt && (!C.todo || C.cost < FCAM_CAB.good)) { const w = fcamCabWay(C.best); if (w) { C.spot = C.best; C.way = w; } else { C.hunt = fcamCabHunt(C.best); C.todo = null; } }
  else if (C.on && C.hunt) { const h = C.hunt.next(); if (h.done) { C.hunt = null; C.way = h.value; C.spot = h.value.length ? C.best : { ...V.p }; } }
  // (still looking: it stands where it is. The ride's view had it meanwhile and drew it behind the grain truck, for a second)
  C.wait = C.on && !C.spot && Boolean(C.todo || C.hunt); if (C.wait) { C.way = []; C.v = 0; }
  return C.on && (Boolean(C.spot) || C.wait);
}
// Out of what he has no climb from and the lens as far off as all of it needs: the balloon, whole or wrecked under him (BUG-787). The walk's view fetched it straight, over the
// envelope, 13 s, or eight from a wreck. (Not asked of V.inside: the envelope over him had been his roof.) A place at walking distance from which he is seen, on the side the lens is or as near to it as goes, and there by fcamCabWay; none: as before
function fcamCabFetch() {
  const C = fcamCab, k = keloGroup.position, V = fcamView, H = { x: k.x, y: k.y + 1.6, z: k.z }, a0 = Math.atan2(V.p.x - k.x, V.p.z - k.z), cp = Math.cos(FCAM_CAB.pitch[0]) * FCAM_CAB.dist[0];
  C.low = -Infinity; C.own = []; C.box = null; C.todo = C.hunt = null;
  for (const t of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) {
    const P = { x: H.x + Math.sin(a0 + t) * cp, y: H.y + Math.sin(FCAM_CAB.pitch[0]) * FCAM_CAB.dist[0], z: H.z + Math.cos(a0 + t) * cp }; P.y = Math.max(P.y, fcamCabFloor(P));
    if (!exploreArmLensClear(fcamCabCast, P.x, P.y, P.z) || !fcamCabSees(P, H, 0.5) || !fcamCabSees(P, { x: k.x, y: k.y + 0.7, z: k.z }, 0.5)) continue;
    const w = fcamCabWay(P); if (!w || fcamCabSteep(V.p, w, H) > FCAM_CAB.steep) continue;
    Object.assign(C, { on: true, id: null, dir: 'out', climb: null, spot: P, best: P, way: w, v: 0, t: 0, since: 0, x: k.x, z: k.z, long: 0, wait: false }); return true;
  }
  return false;
}
// Still up in the air above where it comes down: no place is looked for yet. The balloon stood still over its spot first, he was "in his seat" 17 and 27 u up, the lens was let no
// lower than that (C.low), and hung there, 73 degrees above him, once he was down (BUG-787)
function fcamCabAloft(ride, k) { const m = vehicleMeshes[ride]; return state.ridingMode === 'air' && Boolean(m) && m.position.y - exploreGroundAt(k.x, k.z) > 1; }
// Is it in one of its own parking places?
function fcamCabHome(v, k) {
  const C = fcamCab; if (!v || typeof parkingSlotsFor !== 'function') return false;
  if (C.homeOf !== v.id || Math.hypot(k.x - C.homeX, k.z - C.homeZ) > 0.5) { C.homeOf = v.id; C.homeX = k.x; C.homeZ = k.z; C.homeAt = (parkingSlotsFor(vehicleTypeFor(v.name), v.name) || []).find(q => Math.hypot(q[0] - k.x, q[1] - k.z) < 2.5) || null; C.home = Boolean(C.homeAt); }
  C.homeD = C.homeAt ? Math.hypot(C.homeAt[0] - k.x, C.homeAt[1] - k.z) : Infinity;
  return C.home;
}
// (he drives off: the ride's view fetches the lens softly, as at the start of a ride. He had sat there a while by then, and it came at three times its speed, 23 u a second)
function fcamCabEnd() { const C = fcamCab; if (C.on && state.riding) fcamView.rideT = 0; C.on = false; C.wait = false; C.shut = []; C.climb = null; C.spot = null; C.todo = null; C.hunt = null; C.id = null; C.own = []; }
// The lens on its way there, begun and ended softly; then it stands
function fcamCabLens(V, S, dt) {
  const C = fcamCab, P = V.p; let left = dt;
  let rest = 0, a = P; for (const w of C.way) { rest += Math.hypot(w.x - a.x, w.y - a.y, w.z - a.z); a = w; }
  // (from far off, out of the balloon, it is there in little more than a second too: at 20 u a second it took five)
  C.long = rest > FCAM_CAB.far ? Math.max(C.long || 0, rest) : rest > 0.05 ? C.long || 0 : 0; const far = Math.max(1, C.long / FCAM_CAB.farS * 1.5 / FCAM_CAB.top), pull = FCAM_CAB.pull * far * (far > 1 ? 1.6 : 1);
  C.v = Math.min(C.v + pull * dt, FCAM_CAB.top * far, Math.sqrt(2 * pull * 0.5 * rest) + 0.05);
  for (let go = C.v * left; C.way.length && go > 0;) { const w = C.way[0], L = Math.hypot(w.x - P.x, w.y - P.y, w.z - P.z), m = L > 1e-6 ? Math.min(1, go / L) : 1; P.x += (w.x - P.x) * m; P.y += (w.y - P.y) * m; P.z += (w.z - P.z) * m; go -= L; if (m >= 1) C.way.shift(); else break; }
  V.s.x = S.x; V.s.y = S.y; V.s.z = S.z; V.stepYaw = exploreCam.cur.yaw; V.reach = exploreCam.cur.dist; V.short = false; V.round = false; V.blockT = V.clearT = V.stuckT = V.lostT = 0; V.leave = null;
}
// The goal follows from where the lens is, so whoever takes over goes on from there
function fcamCabGoal(g) {
  const P = fcamView.p, T = g.target, x = P.x - T.x, y = P.y - T.y, z = P.z - T.z, L = Math.max(0.5, Math.hypot(x, y, z));
  g.yaw += fcamWrapAngle(Math.atan2(x, z) - g.yaw); g.pitch = Math.asin(y / L); g.dist = L; const c = exploreCam.cur; c.yaw = g.yaw; c.pitch = g.pitch; c.dist = L; const V = fcamView; V.base = L; V.basePitch = g.pitch; V.wrote = null; V.yaw = g.yaw; V.yawV = 0; V.turnTo = V.back = null; V.bias = V.lift = 0; V.wall = L;
  if (state.riding) fcamState.ridingId = null;   // (the ride's own place is taken up afresh after it)
}

// Where the view belongs on foot (exploreCam.goal): behind him, at the length for indoors or out
// He only walks through under it, in at one gate of a shed and out at the other, or past below a porch: open sky again FCAM_PASS on along his way, and no room of
// known size. The view keeps its length (it went in to 3.7 u and out again, 1.5 s apart, at every shed on his way)
// (nor in a high hall, the crane's hangar or the one by the slope, before he stops there: the lens at its full length is well under that roof)
const FCAM_PASS = [13, 9, 6, 3], FCAM_HALL = 6, FCAM_GATE_S = 0.9;
// (a Kuber's own roof, as he sits in it and climbs out: in to 3.7 u beside it and out again)
function fcamCarRoof(o) { for (; o; o = o.parent) if (o.name === 'la-kuber') return true; return false; }
function fcamPassing(V, T, roof) {
  const t = V.trail, a = t[t.length - 1], b = t[Math.max(0, t.length - 5)]; if (V.still > 1.2 || !a || fcamRoomAt(T) || (typeof laTrip !== 'undefined' && laTrip.room)) return false;
  if (roof > FCAM_HALL) return true;
  const x = a.x - b.x, z = a.z - b.z, L = Math.hypot(x, z); if (L < 0.5) return false;
  // (and he can get there: with a wall before him it is a room. A gate that is still shut is none)
  fcamCast.hit = null; let way = fcamCast(T, { x: x / L, y: 0, z: z / L }, 0.4, FCAM_PASS[0]);
  if (way < FCAM_PASS[0]) for (let o = fcamCast.hit; o; o = o.parent) if (o.userData && o.userData.solidDoor) { way = Infinity; break; }
  return FCAM_PASS.some(far => far < way + 0.5 && fcamCast({ x: T.x + x / L * far, y: T.y, z: T.z + z / L * far }, { x: 0, y: 1, z: 0 }, 0.6, FCAM_ROOF, true) >= FCAM_ROOF);
}
// Down a stair the lens behind him rode so low over the upper steps that they hid his legs, on a wide one to the chest (BUG-794). As steep as his last steps went down, by his
// trail, it looks so much steeper that the line to his feet stays clear of the edges. Not for a slope of the ground, not for steps up
const FCAM_STAIR = { from: 0.42, full: 0.54, over: 0.32, most: 0.42, back: 0.8 };
function fcamDownStairs(V, spot, dist) {
  const t = V.trail; let q = null, h = 0; for (let i = t.length - 1; i >= 0 && h < FCAM_STAIR.back; i--) { q = t[i]; h = Math.hypot(q.x - spot.x, q.z - spot.z); }
  if (!q || h < 0.45 || !Number.isFinite(q.y)) return 0;
  const slope = (q.y - spot.y) / h, k = Math.max(0, Math.min(1, (slope - FCAM_STAIR.from) / (FCAM_STAIR.full - FCAM_STAIR.from))); if (!k || slope > 1.4) return 0;
  const H = V.s.y - keloGroup.position.y, d = Math.max(1.5, dist); let e = 0; for (; e < FCAM_STAIR.most; e += 0.03) { const p = V.basePitch + e; if ((H + d * Math.sin(p)) / (d * Math.cos(p)) >= slope + FCAM_STAIR.over) break; }
  return e * k;
}
function fcamWalkGoal(dt) {
  const V = fcamView, g = exploreCam.goal, spot = g.target, now = performance.now();
  // under a roof? (looked at a few times a second, and believed once it has stayed so for a moment)
  if (now - V.roofAt > 150) { V.roofAt = now; const h = fcamPorch(exploreCam.cur.target) ? Infinity : fcamCast(exploreCam.cur.target, { x: 0, y: 1, z: 0 }, 0.6, FCAM_ROOF, true); V.roofNow = h < FCAM_ROOF && !fcamCarRoof(fcamCast.hit) && (V.inside || !fcamPassing(V, exploreCam.cur.target, h)); }
  V.insideT = V.roofNow === V.inside ? 0 : V.insideT + dt;
  // (a gate's low beam, or one step in it before he turns the way he is going, is no roof over him yet)
  if (V.insideT > (V.roofNow && V.still < 1.2 && !fcamRoomAt(exploreCam.cur.target) ? FCAM_GATE_S : 0.25)) { V.inside = V.roofNow; V.insideT = 0; }
  const lift = typeof indoorTrip !== 'undefined' && indoorTrip.active && Boolean(indoorTrip.ride || indoorTrip.rideTail > 0);
  const surf = typeof laSurferView === 'function' ? laSurferView() : null;   // (on his surfboard: js/lasurfer.js)
  // (on the board he lies, sits and goes under: it looks at his chest where that is, not where it would be if he stood)
  V.surfK = (V.surfK || 0) + ((surf ? 1 : 0) - (V.surfK || 0)) * fcamDamp(4, dt);
  if (V.surfK > 0.01) spot.lerp(keloBody.localToWorld(fcamChest.set(0, 0.5, 0)), V.surfK);
  const want = surf || (lift ? FCAM_LIFT : V.inside ? FCAM_IN : FCAM_OUT);
  V.base += (want.dist - V.base) * fcamDamp(6, dt);
  V.basePitch += (want.pitch - V.basePitch) * fcamDamp(6, dt);
  // the player turned, tipped or zoomed it (a zoom is the length he left it at, against the usual one)
  const W = V.wrote, since = Date.now() - fcamState.lastUserOrbitAt;
  if (W !== null && since < 400 && Math.abs(g.dist - W) > 1e-4) V.zoom = Math.max(FCAM_ZOOM[0], Math.min(FCAM_ZOOM[1], g.dist / V.base));
  const touched = since < FCAM_ORBIT_MS || Boolean(exploreCam.drag && exploreCam.drag.moved);
  const heading = keloGroup.rotation.y, behind = fcamBehind(V, spot, heading, dt), work = fcamWorkSide(dt), sight = surf || touched || fcamMeal.side ? null : fcamSightYaw(V, dt), back = surf ? surf.yaw : sight !== null ? sight : work ? fcamWrapAngle(heading + Math.PI + work) : behind;
  V.yaw = g.yaw;
  // (the lens on its way through a door after him: the view has the side it comes from, and turns behind him once it is through)
  const door = !touched && Boolean(V.leave && V.leave.home);
  if (door) { V.tip = 0; if (back !== null) V.back = back; g.pitch += (V.basePitch - g.pitch) * fcamDamp(2.5, dt); }
  if (touched || door) { V.yawV = 0; V.turnTo = null; V.bias = 0; V.lift = 0; } else {
    if (back !== null) V.back = back;
    const bias = fcamOpenSide(V, dt);
    if (back !== null) V.turnTo = back + bias;
    else if (bias !== V.bias && V.back !== null) V.turnTo = V.back + bias;
    V.bias = bias;
    if (V.turnTo !== null) {
      // (a spring with no overshoot, and never faster than FCAM_TURN)
      const d = fcamWayRound(V, fcamWrapAngle(V.turnTo - g.yaw), dt), w = 2.6;
      V.yawV += (d * w * w - 2 * w * V.yawV) * Math.min(dt, 0.05);
      const top = sight !== null || fcamMeal.side ? FCAM_SIGHT_TURN * (fcamMeal.side ? 1.3 : 1) : FCAM_TURN;
      V.yawV = Math.max(-top, Math.min(top, V.yawV));
      const step = V.yawV * dt;
      g.yaw += Math.abs(step) > Math.abs(d) && step * d > 0 ? d : step;
      if (Math.abs(d) < 0.02 && Math.abs(V.yawV) < 0.05 && !(V.wayT > 0)) { V.turnTo = null; V.yawV = 0; }
    }
    V.tip = V.boxed && V.inside ? fcamTip(V) : 0;
    V.down = (V.down || 0) + (fcamDownStairs(V, spot, g.dist) - (V.down || 0)) * fcamDamp(6, dt);
    g.pitch += (V.basePitch + Math.max(V.lift, V.tip, V.down) - g.pitch) * fcamDamp(V.tip > V.lift ? 8 : V.down > 0.05 ? 6 : 2.5, dt);
  }
  g.dist = V.base * V.zoom;
  V.wrote = g.dist;
}

// In a room of known size (fcamRoomAt): the seat for the lens, how far round from behind him and how much higher than usual. The first in the list
// with FCAM_NEED of room to the wall and the ceiling, from where he will be in a moment; what is nearest to right behind
// him and level comes first. The seat it has is kept while it has room; back behind him once there has been room there
// for a while
const FCAM_OFF = 1.7;
const FCAM_BOX_KEEP = 0.6;                  // the lens this far off the walls and the ceiling of such a room
const FCAM_SEATS = [];
for (const b of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1, 2.7, -2.7]) for (const l of [0, 0.25, 0.5]) FCAM_SEATS.push([b, l, Math.abs(b) + l * 1.3]);
FCAM_SEATS.sort((p, q) => p[2] - q[2]);
const fcamSeatAt = { x: 0, y: 0, z: 0 };
function fcamSeat(V, dt) {
  const now = performance.now(), S = fcamSeatAt, was = V.seatS, gone = was ? (now - was.at) / 1000 : 0;
  if (was && gone < 0.2) return V.bias;
  // (nearly a second on, along the way he walks, as far as there is nothing in the way)
  const vx = was && gone < 0.6 ? (V.s.x - was.x) / gone : 0, vz = was && gone < 0.6 ? (V.s.z - was.z) / gone : 0, v = Math.hypot(vx, vz);
  V.seatS = { at: now, x: V.s.x, z: V.s.z };
  S.x = V.s.x; S.y = V.s.y; S.z = V.s.z;
  if (v > 0.3) { const L = Math.max(0, Math.min(v * 0.9, fcamCast(V.s, { x: vx / v, y: 0, z: vz / v }, 0, v * 0.9 + 0.6) - 0.6)); S.x += vx / v * L; S.z += vz / v * L; }
  const len = V.base * V.zoom, need = Math.min(FCAM_NEED, len * 0.95), from = V.back === null ? exploreCam.cur.yaw : V.back;
  const box = V.box;
  const room = (b, l) => {
    const y = from + b, p = V.basePitch + l, cp = Math.cos(p), x = Math.sin(y) * cp, h = Math.sin(p), z = Math.cos(y) * cp;
    const r = Math.min(len, fcamBoxRoom(box, S, x, h, z, FCAM_BOX_KEEP));
    // (nor a seat inside a shelf)
    return r < need || exploreArmLensClear(fcamCast, S.x + x * r, S.y + h * r, S.z + z * r) ? r : r * 0.5;
  };
  if (V.bias || V.lift) {
    const home = room(0, 0);
    V.seatOk = home >= need + 0.3 ? V.seatOk + Math.min(gone, 0.5) : 0;
    if (V.seatOk > 0.8) { V.seatOk = 0; V.lift = 0; return 0; }
  }
  if (room(V.bias, V.lift) >= need) return V.bias;
  // (the cheapest with room: not far from right behind him, nor from where the lens is now, so it seldom crosses over)
  let best = null, most = -1, cost = Infinity;
  for (const s of FCAM_SEATS) {
    if (v > 0.5 && Math.abs(s[0]) > 1.6 && best && most > 2) break;   // (walking: not one he walks into, if another does)
    const c = s[2] + 0.45 * Math.abs(fcamWrapAngle(from + s[0] - exploreCam.cur.yaw));
    if (s[2] >= cost) break;
    if (c >= cost) continue;
    const r = room(s[0], s[1]);
    if (r >= need + 0.1) { best = s; cost = c; } else if (cost === Infinity && r > most + 0.2) { most = r; best = s; }
  }
  V.lift = best[1];
  return best[0];
}

// The view swings past a wall close by (he turned round in front of it): over him meanwhile, as high as it takes
// (and up in time: also for where it will be in the turn a moment on)
function fcamTip(V) { const y = exploreCam.cur.yaw; return Math.max(fcamTipAt(V, y), Math.abs(V.yawV) > 0.3 ? Math.max(fcamTipAt(V, y + V.yawV * 0.2), fcamTipAt(V, y + V.yawV * 0.4)) : 0); }
// (never steeper than that: turning before a wall of his house it looked down on him from under the ceiling, 51 degrees, BUG-687)
const FCAM_TIP = 0.55;
function fcamTipAt(V, y) {
  const need = Math.min(FCAM_NEED, V.base * V.zoom * 0.95);
  let best = 0, most = 0;
  for (let l = 0; l < FCAM_TIP; l += 0.1) {
    const p = V.basePitch + l, cp = Math.cos(p), r = fcamBoxRoom(V.boxed, V.s, Math.sin(y) * cp, Math.sin(p), Math.cos(y) * cp, FCAM_BOX_KEEP);
    if (r >= need) return l;
    if (r > most + 0.05) { most = r; best = l; }
  }
  return best;
}

// Where the lens has no room to stand back (a lift's door, a corner of his house, a street stall) the view grows wider the
// nearer it is, so his head stays FCAM_HEAD of the picture's height instead of filling it: the lens itself does not move
const FCAM_HEAD = 0.27, FCAM_HEAD_H = 0.91, FCAM_FOV_TIGHT = 80, FCAM_FOV_SPEED = 60;   // (his head's height over the shoulder, in u, as it shows)
function fcamFovFor(dist) { return Math.min(FCAM_FOV_TIGHT, 2 * Math.atan(FCAM_HEAD_H / (2 * FCAM_HEAD * Math.max(0.1, dist))) * 180 / Math.PI); }

// The view's width: a little wider indoors in this view, eased, and as it was in every other. (Called every frame
// from js/explore.js, whoever has the camera; his eyes and a Workshop visit set their own)
const fcamHeadAt = new THREE.Vector3();
function fcamFovStep(dt) {
  const V = fcamView, mine = V.on && !fcamRide() && !fcamRig.root && fcamViewOn();
  const tight = mine && typeof keloHead !== 'undefined' && keloHead ? fcamFovFor(camera.position.distanceTo(keloHead.getWorldPosition(fcamHeadAt))) : 0;
  const on = mine && (V.inside || tight > (V.fov || camera.fov));
  if (!V.fov) { if (!on) return; V.fov = camera.fov; V.near = camera.near; }
  const want = on ? Math.max(V.fov, V.inside ? FCAM_FOV_IN : 0, tight) : V.fov, d = want - camera.fov;
  if (on && d === 0) return;
  const most = FCAM_FOV_SPEED * dt, step = d * fcamDamp(on && tight >= want ? 12 : 3, dt);
  camera.fov = Math.abs(d) < 0.02 ? want : camera.fov + Math.max(-most, Math.min(most, step));
  // (the near plane's corners stay as close to the lens as they were, so they do not reach into a wall beside it)
  const corner = f => { const t = Math.tan(f * Math.PI / 360); return Math.sqrt(1 + t * t * (1 + camera.aspect * camera.aspect)); };
  camera.near = V.near * corner(V.fov) / corner(camera.fov);
  camera.updateProjectionMatrix();
  if (!on && camera.fov === V.fov) { camera.near = V.near; V.fov = 0; camera.updateProjectionMatrix(); }
}

// A long turn, more than a quarter of the way round him: by the side on which no vehicle stands between. He had got out of the grader and walked towards the lens, and
// it swung round behind him through the grader's cab. With one on both sides it waits where it is, he in the picture, till he has come past (FCAM_WAY_S at most).
// Looked at a few times a second until it turns; then that way till it is nearly done
// (nor through the house he has just come out of: turning on NetNode's step the lens came round between him and the front, past his face)
const fcamHouseBehind = (V, y) => { const c = Math.cos(FCAM_OUT.pitch); return fcamHouseAt(V.s, Math.sin(y) * c, Math.sin(FCAM_OUT.pitch), Math.cos(y) * c) < FCAM_OUT.dist * 0.8; };
// (nor where something else that does not fade leaves it no room: beside the farm's shed it was held up half way and came through along his own steps, over his head)
const fcamTurnShut = (V, y) => { const c = Math.cos(FCAM_OUT.pitch), L = FCAM_OUT.dist * V.zoom; return fcamCast(V.s, { x: Math.sin(y) * c, y: Math.sin(FCAM_OUT.pitch), z: Math.cos(y) * c }, 0.1, L) < L * 0.6; };
const FCAM_WAY_S = 4;
function fcamWayRound(V, d, dt) {
  // (it is asked to somewhere else half way: the way is chosen anew. Kept, it went right round him, past his face, when another side was wanted for a second only)
  if (V.turnTo !== null) { if (V.wayTo && Math.abs(fcamWrapAngle(V.turnTo - V.wayFor)) > 0.9) V.wayTo = 0; if (!V.wayTo) V.wayFor = V.turnTo; }
  if (Math.abs(d) < 0.9) { V.wayTo = 0; V.wayT = 0; return d; }
  if (V.inside) return d;
  const other = d - Math.sign(d) * Math.PI * 2;
  if (!V.wayTo) {
    V.wayAt = V.wayT ? (V.wayAt || 0) - dt : 0; V.wayT = (V.wayT || 0) + dt; if (V.wayAt > 0) return 0;
    V.wayAt = 0.15;
    const bad = way => { let n = 0; for (const t of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) if (fcamBehindIt(V, exploreCam.goal.yaw + way * t) < Infinity || fcamHouseBehind(V, exploreCam.goal.yaw + way * t) || fcamTurnShut(V, exploreCam.goal.yaw + way * t)) n++; return n; }, a = bad(d), b = a && Math.abs(other) < 4.7 ? bad(other) : 9;
    // (it waits only where it stands well: close up behind him at the storehouse's door it has to get away from there, by the better of the two ways)
    if (a && b && V.wayT < FCAM_WAY_S && !(Math.min(V.wall || 99, V.reach || 99) < 0.6 * exploreCam.cur.dist) && !(fcamBehindIt(V, exploreCam.goal.yaw) < Infinity)) return 0;
    V.wayTo = Math.sign(b < a ? other : d);
  }
  return Math.sign(d) === V.wayTo ? d : other;
}
// Does a vehicle stand between him and the lens's place that way round, before his head or his chest? How far off it is, else Infinity
// (the vehicles alone are asked first: only where a ray meets one does it matter what stands before that)
const fcamCars = { of: null, list: [] };
function fcamCarsNear() { if (fcamCars.of !== fcamNear) { fcamCars.of = fcamNear; fcamCars.list = fcamNear.filter(c => c.o && (c.car === undefined ? c.car = Boolean(fcamVehicleOf(c.o)) : c.car)); } return fcamCars.list; }
function fcamBehindIt(V, y) {
  const cars = fcamCarsNear(); if (!cars.length) return Infinity;
  // (at the walk's own height and distance: just out of a vehicle the lens is still high up, and from there it saw over the tractor it then went down behind)
  const p = V.inside ? FCAM_IN : FCAM_OUT, cp = Math.cos(p.pitch), len = p.dist * V.zoom, x = Math.sin(y) * cp * len, h = Math.sin(p.pitch) * len, z = Math.cos(y) * cp * len; let near = Infinity;
  const mx = V.s.x + x / 2, mz = V.s.z + z / 2, wx = Math.abs(x) / 2 + 0.3, wz = Math.abs(z) / 2 + 0.3, by = cars.filter(({ box: b }) => b[0] < mx + wx && b[3] > mx - wx && b[2] < mz + wz && b[5] > mz - wz); if (!by.length) return Infinity;
  for (const [u, side] of [[0.4, 0], [-0.2, 0], [0.4, 0.25], [0.4, -0.25]]) {
    const S = { x: V.s.x + Math.cos(y) * side, y: V.s.y + u, z: V.s.z - Math.sin(y) * side }, dx = V.s.x + x - S.x, dy = h - u, dz = V.s.z + z - S.z, L = Math.hypot(dx, dy, dz), D = { x: dx / L, y: dy / L, z: dz / L };
    if (!by.some(c => fcamMeshHit(c, S, D, 0.1, L) < Infinity)) continue;
    const r = fcamCast(S, D, 0.1, L); if (r < L && fcamCast.hit && fcamVehicleOf(fcamCast.hit)) near = Math.min(near, r);
  }
  return near;
}
// How much of the picture is what stands nearer than he, from there: of eight looks round him, how many end before they are at him. (A wall beside his way hides
// nothing of him, so nothing asked for another side, and half the picture was the storehouse's wall)
const FCAM_FILL = [-0.52, -0.27, 0.27, 0.52].flatMap(a => [-0.2, 0.16].map(b => [a, b])), FCAM_FILL_MOST = 4, FCAM_FILL_S = 0.25;
function fcamFill(P, S, stop = 99) {
  const x = S.x - P.x, y = S.y - P.y, z = S.z - P.z, h = Math.hypot(x, z) || 1, far = Math.hypot(h, y) * 0.75, a0 = Math.atan2(x, z), p0 = Math.atan2(y, h), D = fcamFillD, K = typeof fcamLotSkip !== 'undefined' ? fcamLotSkip : {}; let n = 0, left = FCAM_FILL.length; K.on = true;   // (what has faded fills nothing)
  // (eight looks into the same third of the world: what lies out of their reach is left out once)
  const N = fcamFillNear; N.length = 0; for (const q of fcamNear) { const B = q.box; if (B[0] < P.x + far && B[3] > P.x - far && B[2] < P.z + far && B[5] > P.z - far && B[1] < P.y + far && B[4] > P.y - far) N.push(q); }
  for (const [a, b] of FCAM_FILL) {
    const p = p0 + b, c = Math.cos(p); D.x = Math.sin(a0 + a) * c; D.y = Math.sin(p); D.z = Math.cos(a0 + a) * c;
    if ((fcamBoxes.length && fcamBoxCast(P, D, 0, far) < far) || N.some(q => fcamMeets(q.box, 0, P.x, P.y, P.z, D.x, D.y, D.z, 0, far) && q.solid && !fcamFades.has(q.o) && fcamMeshHit(q, P, D, 0, far) < Infinity)) { left--; if (++n >= stop) break; } else if (n + --left < stop && stop < 99) break;   // (it cannot come to stop any more)
  }
  K.on = false; return n;
}
const fcamFillNear = [], fcamFillD = { x: 0, y: 0, z: 0 }, fcamFillP = { x: 0, y: 0, z: 0 };
// (from its place that way round, r off)
function fcamFillAt(V, y, r) { const c = Math.cos(V.basePitch), P = fcamFillP; P.x = V.s.x + Math.sin(y) * c * r; P.y = V.s.y + Math.sin(V.basePitch) * r; P.z = V.s.z + Math.cos(y) * c * r; return fcamFill(P, V.s, FCAM_FILL_MOST); }
// He is out of doors, and something that never fades has stood between him and the lens and filled the picture for a while: the lens in the farm's machine shed, he on
// the drive before it, and for as long as he stood there nothing to see but the shed's inner wall. Its way to its place was free, so no other rule asked. A clean cut to
// the side of him that is open, if there is one; not again for a few seconds
const FCAM_APART_S = 0.7, FCAM_APART_AGAIN_S = 4;
function fcamApart(V, S, dt, cast) {
  V.apartOff = Math.max(0, (V.apartOff || 0) - dt);
  if (!V.on || V.inside || V.leave || V.rideT > 0 || V.apartOff || !((V.fillT || 0) > FCAM_APART_S) || Date.now() - fcamState.lastUserOrbitAt < FCAM_ORBIT_MS) return false;
  fcamCast.hit = null; if (fcamClear(cast, V.p, S) || !fcamCast.hit || fcamFades.has(fcamCast.hit) || fcamFadeable(fcamCast.hit)) return false;
  V.biasAt = -1e9; const b = fcamOpenSide(V, 0), y = (V.back === null ? exploreCam.cur.yaw : V.back) + b, len = exploreCam.cur.dist, cp = Math.cos(V.basePitch), d = { x: Math.sin(y) * cp, y: Math.sin(V.basePitch), z: Math.cos(y) * cp };
  const far = Math.min(len, cast(S, d, 0.1, len + 1) - EXPLORE_ARM_KEEP - 0.1, fcamHouseAt(S, d.x, d.y, d.z) - EXPLORE_ARM_KEEP), P = { x: S.x + d.x * far, y: S.y + d.y * far, z: S.z + d.z * far };
  V.apartOff = FCAM_APART_AGAIN_S; if (far < FCAM_MIN * 1.5 || fcamFill(P, S, FCAM_FILL_MOST) >= FCAM_FILL_MOST) return false;
  V.p.x = P.x; V.p.y = P.y; V.p.z = P.z; const g = exploreCam.goal; g.yaw += fcamWrapAngle(y - g.yaw); exploreCam.cur.yaw = V.yaw = V.stepYaw = g.yaw; V.bias = b; V.turnTo = null; V.yawV = 0; V.stuckT = V.fillT = V.wayT = V.wayTo = 0; V.cuts++;
  return true;
}
// Right behind him is no room (he came out of a door and turned along the wall, or works with his back to one):
// how far round, to the nearer side, the view has most of its length. 0: behind him is fine
const FCAM_SIDES = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1];
function fcamOpenSide(V, dt) {
  if (V.inside && V.on && V.box) return fcamSeat(V, dt);
  V.lift = 0;
  // (its place behind him is free, but a vehicle stands between it and him: he got out and turned, and the lens went round behind the grader)
  V.behindAt = (V.behindAt || 0) - dt;
  if (V.on && !V.inside && V.behindAt <= 0) { V.behindAt = 0.2; V.behindIt = fcamBehindIt(V, V.turnTo !== null ? V.turnTo : exploreCam.goal.yaw) < Infinity; }
  V.fillAt = (V.fillAt || 0) - dt;
  if (V.on && !V.inside && V.fillAt <= 0) { V.fillAt = 0.18; V.fillT = fcamFill(V.p, V.s, FCAM_FILL_MOST) >= FCAM_FILL_MOST ? (V.fillT || 0) + 0.18 : 0; }
  // (he stands and has turned: its place behind him now is asked for before the view goes there. Before the storehouse's door it swung into the wall, in to 1.2 u, and out
  // again to the side)
  V.shutAt = (V.shutAt || 0) - dt;
  if (V.on && !V.inside && V.shutAt <= 0) { V.shutAt = 0.2; const L = exploreCam.cur.dist, c = Math.cos(V.basePitch), n = Math.sin(V.basePitch), x = V.back !== null && !V.bias && V.still > 0.4 && Math.abs(fcamWrapAngle(V.back - exploreCam.goal.yaw)) > 0.5 ? { x: Math.sin(V.back) * c, y: n, z: Math.cos(V.back) * c } : null; V.shutBack = Boolean(x) && Math.min(fcamCast(V.s, x, 0.1, L + 1) - 0.6, fcamHouseAt(V.s, x.x, x.y, x.z) - EXPLORE_ARM_KEEP) < 0.6 * L; }
  if ((V.behindIt || V.shutBack || V.fillT > FCAM_FILL_S) && V.on && !V.inside) V.tight = Math.max(V.tight || 0, 0.35); else
  // (there is room and it is only not let out yet: that is no reason to look for another side)
  V.tight = V.on && (V.short && Math.max(V.reach, V.room || 0) < 0.6 * exploreCam.cur.dist || V.wall < 0.6 * exploreCam.cur.dist) ? (V.tight || 0) + dt : 0;
  if (!V.bias && V.tight < 0.35) return 0;
  const now = performance.now();
  if (now - V.biasAt < (V.bias ? 900 : 250)) return V.bias;
  V.biasAt = now;
  const len = exploreCam.cur.dist, cp = Math.cos(V.basePitch), from = V.back === null ? exploreCam.cur.yaw : V.back;
  let best = V.bias, most = -1;
  // (the side it is on already wins a tie, so it does not swing to and fro)
  for (const b of V.bias ? [0, V.bias, ...FCAM_SIDES] : FCAM_SIDES) {
    const y = from + b; let r = Math.min(len, fcamCast(V.s, { x: Math.sin(y) * cp, y: Math.sin(V.basePitch), z: Math.cos(y) * cp }, 0.1, len + 1) - 0.6, V.inside ? fcamWallAt(fcamCast, V.s, y, V.basePitch, len) : Math.min(fcamHouseAt(V.s, Math.sin(y) * cp, Math.sin(V.basePitch), Math.cos(y) * cp) - EXPLORE_ARM_KEEP, fcamBehindIt(V, y) - 0.6));
    const full = V.inside || r < 0.8 * len && r < most ? 0 : fcamFillAt(V, y, Math.max(FCAM_MIN, r)) >= FCAM_FILL_MOST;
    if (r >= 0.8 * len && !full) return b;
    if (full) r -= 0.35 * len;
    if (r > most + 0.3) { most = r; best = b; }
  }
  return best;
}

// The way to come in to him: yaw, or the nearest to it with nothing solid within dist of him
function fcamOpenYaw(yaw, dist, pitch) {
  const T = exploreKeloSpot(new THREE.Vector3()), cp = Math.cos(pitch), h = Math.sin(pitch);
  fcamGather(T, dist + 1);
  let best = yaw, most = -1;
  for (const b of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.5, -1.5, 2, -2, 2.6, -2.6, Math.PI]) {
    const y = yaw + b, r = fcamCast(T, { x: Math.sin(y) * cp, y: h, z: Math.cos(y) * cp }, 0.3, dist + 0.6);
    if (r > dist + 0.6) return y;
    if (r > most + 0.5) { most = r; best = y; }
  }
  return best;
}

// The view was given to something else (Explore, a flight, his eyes): start afresh next time
function fcamLetGo() {
  if (exploreCam.orbitUp !== undefined) fcamLookUp(true);
  const V = fcamView;
  V.on = false; V.wrote = null; V.trail.length = 0; V.last = null; V.turnTo = null; V.back = null; V.yawV = 0; V.bias = 0; V.lift = 0; V.tight = 0; V.seatS = null; V.seatOk = 0;
}

// --- What comes between fades --------------------------------------------------------------------
const fcamFades = new Map();   // mesh -> { own, copy, k: how far faded, hold: seconds left, ready }
let fcamFadeLook = 0;
const fcamFadeFirst = new WeakMap();   // material -> its first see-through copy
// (a mesh drawn many times over, a row of trees or lamps, is one thing to the renderer: only a small one fades)
// What hangs behind what he drives is his too: the feed mixer was gone behind the tractor, a grey plate of it left standing in the yard
function fcamTowed(o) {
  if (typeof state === 'undefined' || !state.riding) return false;
  const h = state.tripState && state.tripState.hitch, t = h && h.tow === state.riding && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[h.trailer] : null;
  for (let p = o; p; p = p.parent) if ((t && p === t) || (p.userData && p.userData.vsVehicle)) return true;
  return false;
}
// THE VEHICLE RULE (BUG-662: he welded the pickup's frame and the pickup was gone, he welded in the air). What he works at, sits on or rides in never fades, not as
// a whole and not in parts: the lens takes it for a wall and looks for a side of him (fcamSightYaw). Found anew a few times a second and kept until he walks
// on: whole things (a vehicle, a machine, what carries him), or one mesh of what belongs to nothing.
// (but where it covers his head, or both his hands, it goes until the lens has come round: the tool wall and the annealer's lid of the glass studio filled the picture
// for seconds while the view swung, BUG-761. fcamHisHides)
const FCAM_HIS_HID_S = 0.1, FCAM_HIS_HANDS_S = 0.2, FCAM_HIS_OPEN_MS = 700;
const fcamHis = { open: new Map(), hid: new Map(), tops: new Set(), at: -1e9, x: 0, z: 0 }, FCAM_SEAT = 0.45, fcamHisD = { x: 0, y: 0, z: 0 }, fcamHisO = { x: 0, y: 0, z: 0 };
// (his vehicles as a set, made once a frame: written out anew for every parent of every mesh near him it was a fifth of the camera's time in the farm's yard)
const fcamCarSet = { of: null, in: null, set: new Set() };
function fcamCarTops() {
  const F = fcamCarSet, M = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes : null;
  if (F.of !== fcamNear || F.in !== M) { F.of = fcamNear; F.in = M; F.set.clear(); if (M) for (const k in M) F.set.add(M[k]); }
  return F.set;
}
function fcamVehicleOf(o) {
  const tops = fcamCarTops(); let top = null;
  for (let p = o; p; p = p.parent) if (p.userData && (p.userData.vsVehicle || tops.has(p))) top = p;
  return top;
}
function fcamHisTop(o) { if (fcamHis.tops.size) for (let p = o; p; p = p.parent) if (fcamHis.tops.has(p)) return p; return null; }
function fcamHisOpen(o) { if (!fcamHis.open.size) return false; const t = fcamHisTop(o); return Boolean(t) && fcamHis.open.get(t) > fcamHis.at; }
function fcamIsHis(o) { const t = fcamHisTop(o); return Boolean(t) && !(fcamHis.open.size && fcamHis.open.get(t) > fcamHis.at); }
function fcamCarrier() { return typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.into && indoorTrip.into.isObject3D ? indoorTrip.into : null; }   // (the gondola, the carousel's platform, the coaster's car)
function fcamSits() {
  const c = !state.isWalking && !state.riding && typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null;
  return Boolean(c && c.A && /^(sit|sleep)/.test(c.A.name));
}
// Is it right before him, or at a hand? Asked of its triangles where its box says little: one bigger than a tool, or turned
function fcamAtHim(c, k, a) {
  const b = c.box;
  if (fcamGap(b, k.x, k.y + 1, k.z) > FCAM_HIS_REACH + 1) return false;
  const O = fcamHisO, D = fcamHisD; D.y = 0;
  for (const up of [0.5, 1.1, 1.6]) for (const t of [0, 0.5, -0.5]) { O.x = k.x; O.y = k.y + up; O.z = k.z; D.x = Math.sin(a + t); D.z = Math.cos(a + t); if (fcamMeshHit(c, O, D, 0, FCAM_HIS_REACH) < Infinity) return true; }
  for (const w of _fcamHand) if (fcamGap(b, w.x, w.y, w.z) < FCAM_HAND_ON) for (const d of EXPLORE_ARM_AXES) if (fcamMeshHit(c, w, d, 0, FCAM_HAND_ON) < Infinity) return true;
  return false;
}
// (straight under his hips: his seat, however big its mesh; a cafe's chairs are one, 14 u long. Behind his back: not a wall)
function fcamUnderHim(c, k, a) {
  const b = c.box, O = fcamHisO, D = fcamHisD; if (typeof keloHead === 'undefined' || !keloHead) return false;
  keloHead.getWorldPosition(fcamSightW); O.x = k.x; O.y = fcamSightW.y - 0.75; O.z = k.z;
  if (Math.max(b[3] - b[0], b[5] - b[2]) <= FCAM_WORK_SIZE) return fcamGap(b, O.x, O.y, O.z) < FCAM_SEAT;
  D.x = D.z = 0; D.y = -1; if (fcamMeshHit(c, O, D, 0, 0.9) < Infinity) return true;
  D.y = 0; D.x = -Math.sin(a); D.z = -Math.cos(a); return (c.many || !fcamShell(b)) && fcamMeshHit(c, O, D, 0, 0.7) < Infinity;
}
// (a lamp or sign post he happens to stand at is not his work: at the scooter's dock it stood black before him, and stayed for being "his". While he swings a tool
// what is before him is: the tree he fells, the fence post he drives)
function fcamPost(b) { const x = b[3] - b[0], z = b[5] - b[2], c = typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null; return b[4] - b[1] > 2.4 && Math.max(x, z) < 1 && !(c && c.A && c.A.mode === 'dig'); }
// What of it hides him from the lens as it stands: his head for FCAM_HIS_HID_S (one that had faded as he walked up to it: at once, it stays so), or, a machine or
// a vehicle, both his hands for FCAM_HIS_HANDS_S. It fades, whole; the swing round him goes on meanwhile (to fcamSightLine it is a wall still), and then it comes back.
// Never what he sits on or is carried by
function fcamHisHides(now, gone) {
  const H = fcamHis; for (const [t, until] of H.open) if (until <= H.at || !H.tops.has(t)) H.open.delete(t);
  if (!H.tops.size || !fcamAtWork() || fcamSits() || fcamCarrier() || typeof keloHead === 'undefined' || !keloHead || !keloRightHand || !keloLeftHand) { H.hid.clear(); return; }
  const P = fcamView.p, D = fcamSightD, by = new Map();
  [[keloHead, 0.5, 4], [keloRightHand, 0.35, 1], [keloLeftHand, 0.35, 2]].forEach(([h, stop, bit]) => {
    const w = h.getWorldPosition(fcamSightW), x = w.x - P.x, y = w.y - P.y, z = w.z - P.z, L = Math.hypot(x, y, z); if (L < stop + 0.1) return;
    D.x = x / L; D.y = y / L; D.z = z / L;
    for (const c of fcamNear) {
      if (!fcamMeets(c.box, 0, P.x, P.y, P.z, D.x, D.y, D.z, 0, L - stop) || (!c.solid && !fcamFades.has(c.o))) continue;
      const t = fcamHisTop(c.o), q = t && by.get(t); if (!t || (q && q.bits & bit)) continue;
      if (fcamMeshHit(c, P, D, 0, L - stop) < Infinity) { if (q) q.bits |= bit; else by.set(t, { bits: bit, o: c.o }); }
    }
  });
  for (const t of H.hid.keys()) if (!by.has(t)) H.hid.delete(t);
  for (const [t, q] of by) {
    const head = q.bits & 4; if (!head && !(q.bits === 3 && (fcamVehicleOf(q.o) || fcamMachineOf(q.o)))) { H.hid.delete(t); continue; }
    const s = (H.hid.get(t) || 0) + gone, f = fcamFades.get(q.o); H.hid.set(t, s);
    if (!H.open.has(t) && !(head && f && f.k > 0.3) && s < (head ? FCAM_HIS_HID_S : FCAM_HIS_HANDS_S)) continue;
    H.open.set(t, H.at + FCAM_HIS_OPEN_MS); fcamFadeKeep(q.o, now);
  }
}
function fcamHisLook(now) {
  const H = fcamHis, k = keloGroup.position, into = fcamCarrier(), work = fcamAtWork(), sits = fcamSits();
  if (now - H.at < 85) return;
  H.at = now;
  if ((!work && !sits && !into) || Math.hypot(k.x - H.x, k.z - H.z) > 0.9) { H.tops.clear(); H.open.clear(); H.hid.clear(); H.x = k.x; H.z = k.z; }
  if (into) {
    H.tops.add(into);
    // (the coaster's cars are coupled: all of his train, or he rode in one car behind ghosts of the others)
    const C = typeof laWorld !== 'undefined' && laWorld && laWorld.coaster, cars = C && C.cars ? C.cars.map(q => (q.isObject3D ? q : q.g || q.group)) : [];
    if (cars.includes(into)) cars.forEach(q => q && H.tops.add(q));
  }
  if (!work && !sits) return;
  if (work && keloRightHand && keloLeftHand) { keloRightHand.getWorldPosition(_fcamHand[0]); keloLeftHand.getWorldPosition(_fcamHand[1]); }
  const a = keloGroup.rotation.y, was = H.tops.size;
  for (const c of typeof fcamLotAt !== 'undefined' && fcamLotAt.list.length ? fcamNear.concat(fcamLotAt.list) : fcamNear) {
    if (!c.solid || !c.o || fcamIsHis(c.o) || fcamGap(c.box, k.x, null, k.z) > FCAM_HIS_REACH) continue;
    if (work && !fcamNotHis(c.o) && !fcamPost(c.box) && fcamAtHim(c, k, a)) { const top = fcamVehicleOf(c.o) || fcamMachineOf(c.o); if (top || c.lot || !fcamShell(c.box)) H.tops.add(top || c.o); }
    else if (sits && fcamUnderHim(c, k, a)) H.tops.add(fcamVehicleOf(c.o) || c.o);
  }
  // (one that had begun to fade as he walked up to it comes back at once)
  if (H.tops.size > was || into) for (const [o, f] of fcamFades) if (f.hold > 0 && fcamIsHis(o)) f.hold = 0;
}
// A vehicle he stands beside, walks round before a flight or is about to climb into stays solid too: it goes only while it has really hidden his head for
// FCAM_BESIDE_S, not for his legs, his hands, for what is near the lens or what comes in a moment. The helicopter and the balloon's basket were ghosts as he got in (BUG-687)
const FCAM_BESIDE = 3, FCAM_BESIDE_S = 0.4, fcamBesideAt = new WeakMap();
function fcamBeside(o) {
  const v = fcamVehicleOf(o); if (!v || fcamRide()) return false;
  const now = performance.now(), k = keloGroup.position; let q = fcamBesideAt.get(v);
  if (!q || now - q.at > 400) { fcamMachineBox.setFromObject(v); const m = fcamMachineBox.min, n = fcamMachineBox.max; fcamBesideAt.set(v, q = { at: now, b: [m.x, m.y, m.z, n.x, n.y, n.z] }); }
  return fcamGap(q.b, k.x, null, k.z) < FCAM_BESIDE;
}
// Which of them hides his head itself, where it is drawn: the line to beside his shoulder went past the wrecker's nose while his head was behind it, 1.8 s
function fcamBesideHides(P) {
  if (fcamRide() || typeof keloHead === 'undefined' || !keloHead) return null;
  const w = keloHead.getWorldPosition(fcamSightW), D = fcamSightD, x = w.x - P.x, y = w.y - P.y, z = w.z - P.z, L = Math.hypot(x, y, z), far = L - 0.5; if (!(far > 0.1)) return null;
  D.x = x / L; D.y = y / L; D.z = z / L;
  for (const c of fcamNear) if (c.o && (c.solid || fcamFades.has(c.o)) && fcamMeets(c.box, 0, P.x, P.y, P.z, D.x, D.y, D.z, 0, far) && fcamBeside(c.o) && fcamMeshHit(c, P, D, 0, far) < Infinity) return c.o;
  return null;
}
// (its see-through shaders are made while it is waited for, not after: 98 meshes took a quarter of a second more)
const fcamBesideWarmed = new WeakSet();
function fcamBesideWarm(o) {
  const v = fcamVehicleOf(o); if (!v || fcamBesideWarmed.has(v)) return; fcamBesideWarmed.add(v);
  v.traverseVisible(q => { if (q.isMesh && !q.isSkinnedMesh && q.material && q.geometry && q.geometry.attributes.position) fcamFadeWarm(q, q.material, () => {}); });
}
// (and of one he stops to work beside, before it hides him the first time: under the pickup on the lift its door stood before him for 0.9 s while they were made)
function fcamBesideReady() {
  if (fcamRide() || !fcamAtWork() || fcamWarmLine.length || typeof vehicleMeshes === 'undefined') return;
  const k = keloGroup.position; for (const id in vehicleMeshes) { const v = vehicleMeshes[id]; if (v && v.position && !fcamBesideWarmed.has(v) && Math.hypot(v.position.x - k.x, v.position.z - k.z) < 9 && fcamBeside(v)) { fcamBesideWarm(v); return; } }
}
// A chair or a stool he steps up to hides his legs and back, no more: the seat was a ghost as he sat down on it
function fcamLowBeside(c) { const k = keloGroup.position; return !c.parts && c.box[4] < k.y + 1.9 && fcamGap(c.box, k.x, null, k.z) < 1.2; }
// Another vehicle between the lens and him at his work (a trailer beside the diesel pump: he stood there behind its orange ghost) is a wall too, unless the lens
// has looked round and found no side without it, or the player turns the view himself
function fcamWallNow(o) { return typeof fcamSight !== 'undefined' && !fcamSight.none && fcamAtWork() && Date.now() - fcamState.lastUserOrbitAt > FCAM_ORBIT_MS && Boolean(fcamVehicleOf(o)) && !fcamHisOpen(o); }
function fcamFadeable(o) {
  if (typeof fcamIsHis === 'function' && fcamIsHis(o)) return false;
  if (o.isLot) return true; if (o.userData.lotAt || o.userData.lotWall) return false;   // (a joined mesh of LA: its lots fade, its walls do not, js/fadelots.js)
  if (typeof laSurfer !== 'undefined' && laSurfer.on && (o === laSurfLeash.mesh || o === laSurfLeash.strap || laSurferOwns(o))) return false;   // (his surfboard and its leash: they are his, js/lasurfer.js)
  if (o.userData.fcamRow) return true;
  if (fcamTowed(o)) return false;
  if (o.parent && (o.parent.userData.fadeWhole || o.parent.userData.solidDoor)) return true;   // (a door's leaf, whatever its building says: the milk house's shut between them, never faded, and was all there was to see for a minute)
  if (o.userData.fcamKeep) return false;   // (the Kuber he rides in: he is seen through its glass, and a car in one piece would go like a ghost)
  if (!o.isInstancedMesh) return true;
  if (!o.boundingSphere) o.computeBoundingSphere();
  return o.boundingSphere.radius < 12;
}
function fcamFadeCopy(m) {
  // (three copies the notes on a material by writing them out as text, whatever hangs there with them: up to 8 ms. They are handed on below as they are)
  const notes = m.userData; let c; m.userData = {}; try { c = m.clone(); } finally { m.userData = notes; }
  // (three's clone leaves the defines behind: without them a loaded model's colours turned darker as it faded, and the table under his welding arc
  // lost what keeps that light soft and flared up white, js/weldlook.js KELO_ARC)
  if (m.defines) c.defines = { ...m.defines };
  c.onBeforeCompile = m.onBeforeCompile;
  if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey;
  c.transparent = true; Object.assign(c.userData, m.userData, { fcamFade: true });
  return c;
}
// How far a material fades: a light one shows through the most, so it goes further (the bottle's white band stood there as if alone, its green hardly seen)
function fcamFadeTo(m) {
  const c = m.color; if (!c || m.map) return FCAM_FADE_TO;
  return FCAM_FADE_TO * (1 - 0.8 * Math.min(1, Math.max(0, 0.21 * c.r + 0.72 * c.g + 0.07 * c.b) ** 0.6));
}
function fcamFadeStart(o) {
  const own = o.material, many = Array.isArray(own), copy = many ? own.map(fcamFadeCopy) : fcamFadeCopy(own);
  const f = { own, copy, k: 0, hold: FCAM_FADE_HOLD_S, ready: true, full: [].concat(own).map(m => (m.transparent ? m.opacity : 1)), to: [].concat(own).map(fcamFadeTo) };
  fcamFades.set(o, f);
  f.ready = false; fcamFadeWarm(o, own, () => { f.ready = true; });
}
// A see-through copy may need its own shader: built before it is shown, for the target the world is drawn into,
// as js/shaderwarm.js does, and once for each material: its first copy is kept, and the shader with it. done: at once when it has one
// (one after the other, FCAM_WARM_MS of them a frame: a table with six new materials took 10 ms in one)
const FCAM_WARM_MS = 2, fcamWarmLine = [];   // { o, run }
function fcamWarmStep() {
  if (!fcamWarmLine.length) return; const end = performance.now() + FCAM_WARM_MS;
  do fcamWarmLine.shift().run(); while (fcamWarmLine.length && performance.now() < end);
}
function fcamFadeWarm(o, own, done) {
  const fresh = [].concat(own).filter(m => !fcamFadeFirst.has(m));
  if (!fresh.length || typeof renderer === 'undefined' || !renderer || typeof renderer.compileAsync !== 'function' || typeof scene === 'undefined') { done(); return; }
  const first = fresh.map(fcamFadeCopy);
  fresh.forEach((m, i) => fcamFadeFirst.set(m, first[i]));
  let left = first.length; for (const m of first) fcamWarmLine.push({ o, run: () => fcamWarmOne(o, m, () => { if (!--left) done(); }) });   // (a thing in five colours: one colour after the other)
}
function fcamWarmOne(o, mats, done) {
  const probe = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, mats, 1) : o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mats) : new THREE.Mesh(o.geometry, mats);
  if (o.isInstancedMesh && o.instanceColor) probe.setColorAt(0, new THREE.Color());
  probe.receiveShadow = o.receiveShadow;
  const was = renderer.getRenderTarget(), target = typeof postComposer !== 'undefined' && postComposer ? postComposer.readBuffer : null;
  try { if (target !== was) renderer.setRenderTarget(target); renderer.compileAsync(probe, camera, typeof shaderWarmScene === 'function' ? shaderWarmScene() : scene).then(done, done);   // (its lamps only: every thing there is was walked for them)
  } catch (e) { done(); }
  finally { if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was); }
}
// A machine's look (js/machinelooks.js) is one mesh for every material: all of the part goes together, or its top was left standing in the air over a
// body that had faded. (a few a look: the rest wait, and none shows before all are ready)
// So does every other thing made of many meshes (a parked scooter's stem had faded and its handlebar hung in the air, the bottle's white band stood without the
// bottle): a vehicle, and what js/weldstudio.js says of its own bay. An empty list: it never fades (the table he works at with all that lies on it, his gloves)
function fcamFadeThing(o) {
  if (o.userData && o.userData.fcamRow) return o.userData.fcamRow;
  let top = null;
  if (typeof vehicleMeshes !== 'undefined') for (let p = o; p; p = p.parent) if (p.userData && fcamCarTops().has(p)) top = p;
  if (top) return fcamFadeAll([top]);
  if (o.parent && o.parent.userData.fadeWhole) return fcamFadeAll([o.parent]);   // (a door with its knobs: the farmhouse's leaf faded and they hung in the air)
  if (typeof farmWeldOwns === 'function' && farmWeldOwns(o)) return [];   // (the farm's welding table never fades: what lies on it or hangs by it stays too, js/farmweld.js)
  const bay = typeof weldFadeThing === 'function' ? weldFadeThing(o) : null;
  if (bay) return bay; const m = fcamFadeMachine(o); if (m) return m;
  const t = typeof fcamThingOf === 'function' && !(o.userData && o.userData.mlLook) ? fcamThingOf(o) : null, all = t ? fcamFadeAll([t]) : null;
  return all && all.length > 1 && all.includes(o) ? all : null;
}
// A machine of the Workshop too (BUG-352): the shell of the inspection machine right behind him faded, and its table, frame and camera stood there solid,
// as if the view went through the inside of it
const FCAM_MACHINE_MESHES = 90, FCAM_AT_MACHINE = 1.1, fcamMachineBox = new THREE.Box3();
function fcamMachineOf(o) { while (o && !(o.userData && o.userData.machineKey)) o = o.parent; return o || null; }
function fcamFadeMachine(o) {
  const m = fcamMachineOf(o), all = m ? fcamFadeAll([m]) : null;
  return all && all.length <= FCAM_MACHINE_MESHES ? all : null;
}
// While he welds, the Workshop's machines round the bay are none of his work, however near they stand (the plasma table beside the floor pallet)
function fcamNotHis(o) { return typeof weldRig !== 'undefined' && weldRig.active && Boolean(fcamMachineOf(o)); }
// The machine he stands at, at work: it goes only where it hides his head, not for his hands, his legs or what comes in a moment
function fcamHisMachine(o) {
  if (!fcamAtWork() || (typeof weldRig !== 'undefined' && weldRig.active)) return false;   // (while he welds none is, fcamNotHis)
  const m = fcamMachineOf(o); if (!m) return false;
  const b = fcamMachineBox.setFromObject(m), k = keloGroup.position;
  return fcamGap([b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], k.x, null, k.z) < FCAM_AT_MACHINE;
}
function fcamFadeAll(tops, only = null) {
  const kin = [];
  tops.forEach(t => t && t.traverseVisible(q => { if (q.isMesh && !q.isSkinnedMesh && q.material && q.geometry && q.geometry.attributes.position && q.geometry.attributes.position.count && fcamFadeable(q) && (!only || only(q))) kin.push(q); }));
  return kin;
}
// What lies or hangs flat on a thing goes with it: the freight platform had faded, its yellow edge strip and its coping hung in the air across him (BUG-687)
const FCAM_FLAT = 0.16;
function fcamFadeOnIt(o) {
  const c = fcamMeshes.get(o); if (!c || c.many || !fcamFadeable(o)) return null;   // (what never fades does not go for what lies on it either: all that is painted in the farmhouse, its walls too, went for a cup on the table, and the bare boards stood there all through the meal, BUG-761)
  const B = c.box, kin = [o], e = FCAM_FLAT, long = Math.max(B[3] - B[0], B[5] - B[2]), bears = typeof fcamStandsOn === 'function' && !fcamShell(B) && long < 6;
  for (const q of fcamNear) {
    const b = q.box; if (q.o === o) continue;
    // (what stands on it, or in it between its shelves: the table had faded, and its cups hung in the air)
    if (bears && fcamStandsOn(q, B, long - 0.3) && !fcamFades.has(q.o) && fcamFadeable(q.o)) { kin.push(q.o); continue; }
    if (q.many) continue;
    if (b[0] < B[0] - e || b[3] > B[3] + e || b[2] < B[2] - e || b[5] > B[5] + e || b[1] < B[1] - e || b[4] > B[4] + e) continue;
    let on = false;
    for (let a = 0; a < 3 && !on; a++) on = b[3 + a] - b[a] < e && (Math.abs(b[a] - B[3 + a]) < e || Math.abs(b[3 + a] - B[a]) < e);
    if (on && !fcamFades.has(q.o) && !fcamVehicleOf(q.o) && fcamFadeable(q.o)) kin.push(q.o);
  }
  return kin.length > 1 ? kin : null;
}
const FCAM_KIN_A_LOOK = 12;
function fcamFadeKin(o) {
  // (a clump of reeds: its brown heads hung in the air over the swimmer for two minutes, their stems gone)
  const reed = o.userData && o.userData.natureModel === 'reeds' ? o : o.parent && o.parent.userData && o.parent.userData.natureModel === 'reeds' ? o.parent : null;
  if (reed) return [reed, ...reed.children.filter(q => q.isMesh)].filter(q => fcamFadeable(q));
  const rest = fcamFadeThing(o);
  if (rest) return rest;
  if (!o.userData || !o.userData.mlLook || !o.parent) return fcamFadeOnIt(o);
  const kin = [];
  o.parent.traverse(q => { if (q.isMesh && q.visible && q.geometry && q.geometry.attributes.position && q.geometry.attributes.position.count && fcamFadeable(q)) kin.push(q); });
  return kin;
}
// (what is left of it goes on in the frames between two looks: a pickup of 66 parts took six looks, half a second, before the first of it faded, BUG-761)
let fcamKinLeft = null;
function fcamFadeKinStep(kin, most = FCAM_KIN_A_LOOK, ms = 2) {
  let n = 0, left = false; const t0 = performance.now();   // (nor longer than 2 ms at it, but one at least)
  for (const q of kin) { const f = fcamFades.get(q); if (f) { f.hold = FCAM_FADE_HOLD_S; f.kin = kin; } else if (n < most && (!n || performance.now() - t0 < ms)) { n++; fcamFadeStart(q); fcamFades.get(q).kin = kin; } else left = true; }
  fcamKinLeft = left ? kin : null;
}
const fcamKinReady = kin => kin.every(q => { const f = fcamFades.get(q); return f && f.ready; });
// It stays faded, or begins to, with all that goes with it: 1 when that is a new one
function fcamFadeKeep(o, now) {
  if (typeof fcamLotOf !== 'undefined') { if (o.userData && o.userData.lotAt) return 0; const l = o.lot || fcamLotOf.get(o) || (fcamFades.has(o) ? null : fcamLotUnder(o)); if (l) return fcamLotKeep(l, now); }
  if (typeof fcamIsHis === 'function' && fcamIsHis(o)) return 0;
  // (one that faded as he walked stays so until the lens is round; and the lens cut off from him behind it sees through: at the pump it stood behind his truck, two seconds of black)
  if (typeof fcamWallNow === 'function' && !fcamFades.has(o) && !(fcamView.stuckT > 0) && !fcamView.round && fcamWallNow(o)) return 0;
  const f = fcamFades.get(o), kin = f ? f.kin : fcamFadeKin(o);
  if (kin) { if (!kin.length || kin.look === now) return 0; kin.look = now; fcamFadeKinStep(kin); return f ? 0 : 1; }
  if (f) { f.hold = FCAM_FADE_HOLD_S; return 0; }
  if (!fcamFadeable(o)) return 0;
  fcamFadeStart(o); return 1;
}
function fcamFadeEnd(o, f) {
  if (o.material === f.copy) o.material = f.own;
  [].concat(f.copy).forEach(m => m.dispose());
  fcamFades.delete(o);
}
// While he stands at his work his hands are what one wants to see: what comes between the lens and them fades too (BUG-319: a rack's post stood
// before torch and part, a hand's breadth beside the line to his middle)
const _fcamHand = [new THREE.Vector3(), new THREE.Vector3()];
function fcamHands() {
  if (!fcamAtWork() || typeof keloLeftHand === 'undefined' || !keloLeftHand || !keloRightHand) return [];
  // (and 20 cm outside each, seen from the lens: a post right beside them covers his forearm and cuts the picture in two)
  const P = fcamView.p, out = [];
  [keloRightHand, keloLeftHand].forEach((h, i) => {
    const w = h.getWorldPosition(_fcamHand[i]), m = keloGroup.position, x = w.x - P.x, z = w.z - P.z, L = Math.hypot(x, z) || 1, s = (z * (w.x - m.x) - x * (w.z - m.z)) >= 0 ? 0.32 : -0.32;
    out.push([0, 0.35, 0, w], [0, 0.35, 0, { x: w.x + z / L * s, y: w.y, z: w.z - x / L * s }]);
  });
  return out;
}
// But never what he works with (BUG-424: the pan blinked on the stove, 39 times a meal, in and out as his hands went over it): what his hands are on or
// next to, and what stands before him within his reach (the hob, the vise, the lathe with the piece on it)
const FCAM_HAND_ON = 0.35, FCAM_HIS_REACH = 1.5, FCAM_WORK_SIZE = 6, FCAM_LOW = 2;   // (bigger than that is no tool or machine: a whole house in one mesh has his hand inside its box)
const fcamGap = (b, x, y, z) => Math.hypot(Math.max(b[0] - x, x - b[3], 0), y === null ? 0 : Math.max(b[1] - y, y - b[4], 0), Math.max(b[2] - z, z - b[5], 0));
function fcamWorksWith(c) {
  const b = c.box, k = keloGroup.position; if (!b || !k || Math.max(b[3] - b[0], b[5] - b[2]) > FCAM_WORK_SIZE) return false;
  if (state.riding || (!state.isPracticing && !state.isBusy && !(typeof weldRig !== 'undefined' && weldRig.active))) return false;   // (a step to the side between two moves of a job is still the job)
  for (const w of _fcamHand) if (fcamGap(b, w.x, w.y, w.z) < FCAM_HAND_ON) return !fcamNotHis(c.o);
  if (fcamGap(b, k.x, null, k.z) > FCAM_HIS_REACH) return false;
  // (the point of it nearest to him: before him, not beside or behind)
  const a = keloGroup.rotation ? keloGroup.rotation.y : 0, x = Math.max(b[0], Math.min(b[3], k.x)) - k.x, z = Math.max(b[2], Math.min(b[5], k.z)) - k.z, l = Math.hypot(x, z);
  return l > 1e-3 && (x * Math.sin(a) + z * Math.cos(a)) / l > 0.5 && !fcamNotHis(c.o);
}
// What stands right before the lens fades too, between it and him or not: on the way round behind him it passed the welding bay's crane post a hand's
// breadth off, and for three pictures there was nothing but its dark side (BUG-332). A look over the whole picture, from where the lens is and from
// where it will be in a moment: a thing that is met FCAM_CLOSE near by enough of it. Never a wall, a deck or a house's shell: through those one saw outside.
const FCAM_CLOSE = 1.5, FCAM_CLOSE_COLS = 9, FCAM_CLOSE_ROWS = [-0.8, 0, 0.8], FCAM_CLOSE_HITS = 3;
const fcamCloseD = { x: 0, y: 0, z: 0 };
// (and what he carries: it is on him, so not among the things round him; a board over his shoulder reaches back to the lens)
const fcamHeld = [];
function fcamCarried() {
  fcamHeld.length = 0;
  const o = typeof carriedObject !== 'undefined' ? carriedObject : null;
  if (!o || !o.parent) return fcamHeld;
  const list = []; o.traverseVisible(m => { if (m.isMesh && !m.isSkinnedMesh && m.geometry && m.geometry.attributes.position && m.material) list.push(m); });
  if (list.length && list.length < 40) fcamLook(list, fcamHeld);
  return fcamHeld;
}
function fcamShell(b) { const x = b[3] - b[0], z = b[5] - b[2], long = Math.max(x, z), thin = Math.min(x, z); return long > 12 || (long > 4 && thin < 0.7) || (long > 4 && b[4] - b[1] < 0.5); }
function fcamCloseBy(P, at, out) {
  let fx = at.x - P.x, fy = at.y - P.y, fz = at.z - P.z; const L = Math.hypot(fx, fy, fz), h = Math.hypot(fx, fz);
  if (h < 1e-3) return;
  const R = FCAM_CLOSE, near = fcamNear.concat(fcamHeld).filter(c => c.box[0] < P.x + R && c.box[3] > P.x - R && c.box[1] < P.y + R && c.box[4] > P.y - R && c.box[2] < P.z + R && c.box[5] > P.z - R && (c.lot || !fcamShell(c.box)));
  if (!near.length) return;
  const rx = -fz / h, rz = fx / h; fx /= L; fy /= L; fz /= L;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy, th = Math.tan(camera.fov * Math.PI / 360), tw = th * camera.aspect * 1.1, D = fcamCloseD;
  for (const c of near) {
    let n = 0;
    for (let i = 0; i < FCAM_CLOSE_COLS; i++) for (const r of FCAM_CLOSE_ROWS) {
      const a = (i / (FCAM_CLOSE_COLS - 1) * 2 - 1) * tw, b = r * th, l = Math.hypot(1, a, b);
      D.x = (fx + rx * a + ux * b) / l; D.y = (fy + uy * b) / l; D.z = (fz + rz * a + uz * b) / l;
      if (fcamMeshHit(c, P, D, 0, R) < Infinity) n++;
    }
    if (n >= FCAM_CLOSE_HITS) out.add(c);
  }
}
// A wood is drawn as one mesh, hundreds of trees at once (js/realism.js, js/siteterrain.js, js/lacity.js): it cannot fade, and at the gold vein one fir filled
// two thirds of the picture for a minute (BUG-575). The tree that stands before the lens is taken out of its row, as a mesh of its own with the row's look, and
// fades like any other thing; back in its row once it is whole again. window.KELO_ROWS: lists of the meshes that make up a tree (crown and trunk, same number = same tree)
const fcamRowOut = new Set(), fcamRowNone = new THREE.Matrix4().makeScale(0, 0, 0), fcamRowM = new THREE.Matrix4();
let fcamRowNear = [], fcamRowAt = { t: -1e9, x: 0, z: 0 };
const fcamRowShown = m => { for (let p = m; p; p = p.parent) { if (!p.visible) return false; if (typeof scene !== 'undefined' && p === scene) return true; } return false; };
function fcamRowLook(T, now) {
  const A = fcamRowAt, L = fcamView.p;
  if (now - A.t < 500 && Math.hypot(T.x - A.x, T.z - A.z) < 1.5) return fcamRowNear;
  A.t = now; A.x = T.x; A.z = T.z; fcamRowNear = [...fcamRowOut];
  for (const parts of (typeof window !== 'undefined' && window.KELO_ROWS) || []) {
    const o = parts[0];
    if (!o.parent || !o.geometry || !fcamRowShown(o)) continue;
    const a = o.instanceMatrix.array, w = o.matrixWorld.elements, R = 12;   // (the rows stand unturned in the world)
    for (let i = 0; i < o.count; i++) {
      const x = a[i * 16 + 12] + w[12], z = a[i * 16 + 14] + w[14];   // (near him, or near the lens on its way to him)
      if (!(Math.abs(x - T.x) < R && Math.abs(z - T.z) < R || Math.abs(x - L.x) < R && Math.abs(z - L.z) < R) || !a[i * 16 + 5]) continue;
      for (const q of parts) if (i < q.count && q.geometry && q.instanceMatrix.array[i * 16 + 5]) fcamRowNear.push(fcamRowThing(parts, q, i));
    }
  }
  return fcamRowNear;
}
// One tree's crown or trunk as the fading looks at things (fcamLook)
function fcamRowThing(parts, q, i) {
  q.getMatrixAt(i, fcamRowM); fcamRowM.premultiply(q.matrixWorld);
  if (!q.geometry.boundingBox) q.geometry.computeBoundingBox();
  const b = new THREE.Box3().copy(q.geometry.boundingBox).applyMatrix4(fcamRowM);
  return { parts, i, o: null, g: q.geometry, box: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z], inv: fcamRowM.clone().invert().elements, many: false, solid: true, out: null };
}
// Is the lens in its crown, boughs all round it, or right under it? (from there the crown was a black roof over half the picture)
const FCAM_ROW_ROUND = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => ({ x, y: 0, z })), FCAM_ROW_UP = { x: 0, y: 1, z: 0 }, FCAM_ROW_ROOF = 4;
function fcamRowIn(c, P) {
  const b = c.box;
  if (!(P.x > b[0] && P.x < b[3] && P.z > b[2] && P.z < b[5] && P.y > b[1] - FCAM_ROW_ROOF && P.y < b[4])) return false;
  return fcamMeshHit(c, P, FCAM_ROW_UP, 0, FCAM_ROW_ROOF) < Infinity || (P.y > b[1] && FCAM_ROW_ROUND.every(d => fcamMeshHit(c, P, d, 0, b[3] - b[0] + b[5] - b[2]) < Infinity));
}
function fcamRowKeep(c, now) {
  const has = [...fcamRowOut].find(r => r.parts === c.parts && r.i === c.i);
  if (has) { fcamRowLoose(has); fcamFadeKeep(has.kin[0], now); return 0; }
  const kin = c.parts.filter(q => c.i < q.count).map(q => {
    const g = new THREE.InstancedMesh(q.geometry, q.material, 1);
    q.getMatrixAt(c.i, fcamRowM); g.setMatrixAt(0, fcamRowM);
    if (q.instanceColor) { const col = new THREE.Color(); q.getColorAt(c.i, col); g.setColorAt(0, col); }
    g.castShadow = q.castShadow; g.receiveShadow = q.receiveShadow; g.layers.mask = q.layers.mask; g.renderOrder = q.renderOrder; g.frustumCulled = false;
    g.position.copy(q.position); g.userData.keloStandIn = true; g.userData.castLocked = true;
    q.parent.add(g); g.updateMatrixWorld(true);
    return g;
  });
  const all = [...kin]; kin.forEach(g => { g.userData.fcamRow = all; });
  const r = { ...c, kin, all, keep: c.parts.map(q => { if (c.i >= q.count) return null; const m = new THREE.Matrix4(); q.getMatrixAt(c.i, m); q.setMatrixAt(c.i, fcamRowNone); q.instanceMatrix.needsUpdate = true; return m; }) };
  fcamRowOut.add(r); fcamRowLoose(r); fcamFadeKeep(kin[0], now);
  return 1;
}
// The fruit of the tree he picks from are pieces of their own by then (js/farmpick.js farmPickTree): they hung in the air where the tree had faded. They go with it, as
// long as they hang there; one he has picked is his
function fcamRowLoose(r) {
  const sets = typeof farmPick !== 'undefined' && farmPick.loose || []; if (!sets.length && r.all.length === r.kin.length) return;
  r.kin[0].getMatrixAt(0, fcamRowM); const w = r.kin[0].matrixWorld.elements, x = fcamRowM.elements[12] + w[12], z = fcamRowM.elements[14] + w[14], mine = sets.filter(g => g.userData.pickOf && Math.hypot(g.userData.pickOf.x - x, g.userData.pickOf.z - z) < 0.3);
  for (let i = r.all.length - 1; i >= r.kin.length; i--) if (!mine.includes(r.all[i].parent)) { const f = fcamFades.get(r.all[i]); if (f) { f.hold = 0; f.kin = null; } delete r.all[i].userData.fcamRow; r.all.splice(i, 1); }
  for (const g of mine) for (const q of g.children) if (q.isMesh && !r.all.includes(q)) { q.userData.fcamRow = r.all; r.all.push(q); }
}
function fcamRowBack() {
  for (const r of fcamRowOut) {
    if (r.kin.some(g => fcamFades.has(g))) continue;
    // (written anew by its wood meanwhile: that stays)
    r.parts.forEach((q, k) => { if (!r.keep[k] || r.i >= q.instanceMatrix.count) return; q.getMatrixAt(r.i, fcamRowM); if (fcamRowM.elements[5] === 0) { q.setMatrixAt(r.i, r.keep[k]); q.instanceMatrix.needsUpdate = true; } });
    r.all.forEach(g => { if (!r.kin.includes(g)) delete g.userData.fcamRow; });
    r.kin.forEach(g => { g.removeFromParent(); g.dispose(); });
    fcamRowOut.delete(r);
  }
}
const fcamCloseSet = new Set();
const FCAM_AHEAD_KEEP = 0.3;
const FCAM_VEIL = 1.6;   // units from the lens
function fcamFadeStep(T, dt) {
  if (typeof shaderWarmFirst !== 'undefined' && shaderWarmFirst.hold) return;   // (no picture yet, js/shaderwarm.js: its shaders were made for lamps that were still changing)
  const now = performance.now();
  if (T && typeof fcamLotsWork === 'function' && !fcamWarmLine.length) fcamLotsWork();
  fcamWarmStep();
  for (const [o, until] of fcamOpened) if (now > until || !fcamFades.has(o)) fcamOpened.delete(o);
  if (now - fcamFadeLook > 90) {
    fcamFadeLook = now; fcamHisLook(now);
    const V = fcamView, W = V.fadeWas, gone = W ? Math.max(0.03, (now - W.at) / 1000) : 1;
    // (and where both will be a moment from now: what is about to come between is faded by the time it does)
    // (he himself only as far as his way is free: the wall he walked up to lay between the lens and where he would have been behind it, and faded before him, BUG-668)
    let ax = 0, az = 0;
    if (W && gone < 0.5) { ax = (T.x - W.t.x) / gone * 0.3; az = (T.z - W.t.z) / gone * 0.3; const l = Math.hypot(ax, az); if (l > 0.05) { const k = Math.max(0, Math.min(l, fcamCast(T, { x: ax / l, y: 0, z: az / l }, 0, l + FCAM_AHEAD_KEEP) - FCAM_AHEAD_KEEP)) / l; ax *= k; az *= k; } }
    const lead = p => (W && gone < 0.5 ? { x: V.p.x + (V.p.x - W.p.x) / gone * 0.3 * p, y: V.p.y, z: V.p.z + (V.p.z - W.p.z) / gone * 0.3 * p, tx: T.x + ax * p, tz: T.z + az * p } : { x: V.p.x, y: V.p.y, z: V.p.z, tx: T.x, tz: T.z });
    let begun = 0, beside = false; if (T) fcamHisHides(now, Math.min(gone, 0.2));
    const close = fcamCloseSet, soon = lead(1), rows = state.riding || V.inside ? [] : fcamRowLook(T, now), lots = typeof fcamLotLook === 'function' ? fcamLotLook(T, now) : []; close.clear(); fcamCarried(); fcamHeld.push(...rows, ...lots);
    fcamCloseBy(V.p, fcamPivot, close); fcamCloseBy(soon, { x: soon.tx, y: fcamPivot.y, z: soon.tz }, close);
    for (const P of [V.p, soon]) for (const c of rows) if (fcamRowIn(c, P)) close.add(c);
    for (const c of close) if (c.parts) { if (begun < 2) begun += fcamRowKeep(c, now); } else if (!fcamWorksWith(c) && !fcamBeside(c.o) && !fcamLowBeside(c) && (fcamFades.has(c.o) || (c.solid && begun < 2))) begun += fcamFadeKeep(c.o, now);
    V.fadeWas = { at: now, p: { ...V.p }, t: { x: T.x, z: T.z } };
    for (const [dy, near, ahead, hand] of [[0.35, 0.7, 0], [-0.3, 0.7, 0], [-1.1, 0.8, 0], [0.35, 0.7, 1], [-0.3, 0.7, 1], ...fcamHands(), ...(typeof fcamRigSpots === 'function' ? fcamRigSpots().map(q => [0, q.near, 0, q]) : [])]) {
      const P = lead(ahead); if (hand) { P.tx = hand.x; P.tz = hand.z; }
      // (both in his room: so is where they will be, and the walls, joined into one mesh, are never between)
      if (V.boxed) { const b = V.boxed, c = (v, lo, hi) => Math.max(lo + 0.15, Math.min(hi - 0.15, v)); P.x = c(P.x, b.x0, b.x1); P.z = c(P.z, b.z0, b.z1); P.tx = c(P.tx, b.x0, b.x1); P.tz = c(P.tz, b.z0, b.z1); }
      const x = P.tx - P.x, y = (hand ? hand.y : T.y + dy) - P.y, z = P.tz - P.z, L = Math.hypot(x, y, z);
      if (L < near + 0.2) continue;
      const d = { x: x / L, y: y / L, z: z / L };
      if (!hand) for (const c of rows) if (begun < 2 && fcamMeshHit(c, P, d, 0, L - near) < Infinity) begun += fcamRowKeep(c, now);
      const by = fcamAlong(P, d, L);   // (only what is near the line between him and the lens)
      for (const c of lots.length ? by.concat(lots) : by) {
        if (begun >= 2) break;   // (two new ones a look: building a see-through copy takes a moment)
        if (!fcamMeets(c.box, 0, P.x, P.y, P.z, d.x, d.y, d.z, 0, L - near)) continue;
        const f = fcamFades.get(c.o);
        if (!f && !c.solid) continue;
        if ((hand || c.box[4] < keloGroup.position.y + FCAM_LOW) && fcamWorksWith(c)) continue;   // (one that is higher than his chest may hide all of him: that still fades for the line to himself)
        if (!(fcamMeshHit(c, P, d, 0, L - near) < Infinity)) continue;
        if ((hand || ahead || dy < 0) && fcamHisMachine(c.o)) continue;
        // (his hands behind the truck he stands next to, or a stand beside him, and the lens has looked round and found no side that shows them: that goes for them too, BUG-761)
        const free = hand && typeof fcamSight !== 'undefined' && fcamSight.none && fcamAtWork();
        if (!free && (hand || ahead || dy < 0) && fcamLowBeside(c)) continue;
        if (!free && fcamBeside(c.o)) { if (hand || ahead || dy < 0) continue; beside = true; if (!(V.besideT > FCAM_BESIDE_S)) continue; }
        begun += fcamFadeKeep(c.o, now);
      }
    }
    const hid = T && fcamBesideHides(V.p);
    if (hid) { beside = true; if (V.besideT > FCAM_BESIDE_S) { if (begun < 2) begun += fcamFadeKeep(hid, now); } else fcamBesideWarm(hid); }
    if (T && typeof fcamBesideReady === 'function') fcamBesideReady();
    if (typeof fcamFolkLook === 'function') fcamFolkLook(T);
    V.besideT = beside ? (V.besideT || 0) + Math.min(gone, 0.2) : 0;
  } else if (T && fcamKinLeft) fcamFadeKinStep(fcamKinLeft, 6);
  // (what had faded as he walked up to it is whole again as he takes his seat, however near the lens is to it)
  const own = T ? fcamOwn : null;
  for (const [o, f] of fcamFades) {
    // (the lens is right at it or going through it, a door's leaf: it stays faded until the lens is clear of it)
    const mine = own && fcamIsOwn(o); if (mine) f.hold = 0;
    const c = T && !mine && f.k > 0 && f.hold < 0.2 ? fcamMeshes.get(o) : null;
    if (c && !fcamIsHis(o) && EXPLORE_ARM_AXES.some(ax => fcamMeshHit(c, fcamView.p, ax, 0, 0.6) < Infinity)) { f.hold = 0.2; if (fcamOpened.has(o)) fcamOpened.set(o, now + 300); }
    f.hold -= dt;
    const out = f.hold > 0;
    if (o.material !== f.copy && o.material !== f.own) { [].concat(f.copy).forEach(m => m.dispose()); fcamFades.delete(o); continue; }   // (something else dressed it anew)
    if (!f.ready || (f.kin && f.k <= 0 && out && !fcamKinReady(f.kin))) { if (!out) f.hold = 0; continue; }
    f.k = Math.max(0, Math.min(1, f.k + (out ? dt / FCAM_FADE_OUT_S : -dt / FCAM_FADE_BACK_S)));
    if (f.k <= 0 && !out) { fcamFadeEnd(o, f); continue; }
    if (o.material !== f.copy) o.material = f.copy;
    const u = f.k * f.k * (3 - 2 * f.k);
    // (right before the lens even the rest of it lies over the whole picture: under the cafe's parasol all was red for 50 s, his bench stood behind a milky veil)
    const box = (fcamMeshes.get(o) || {}).box, veil = T && box && !o.userData.fcamRow && fcamGap(box, fcamView.p.x, fcamView.p.y, fcamView.p.z) < FCAM_VEIL;
    f.veil = Math.max(0, Math.min(1, (f.veil || 0) + (veil ? dt : -dt) / 0.3));
    [].concat(f.copy).forEach((m, i) => { m.opacity = f.full[i] * (1 - (1 - f.to[i] * (1 - 0.9 * f.veil)) * u); m.depthWrite = u < 0.5;
      // (its glint goes with it: polished metal kept bright slivers in the air where the bottle's valve had been)
      const own = Array.isArray(f.own) ? f.own[i] : f.own; if (own.roughness !== undefined) { m.roughness = own.roughness + (1 - own.roughness) * u; m.envMapIntensity = own.envMapIntensity * (1 - 0.8 * u); }
      });
  }
  if (typeof fcamLotsOut !== 'undefined' && fcamLotsOut.size) fcamLotStep(T, dt, now);
  if (fcamRowOut.size) fcamRowBack();
}
// (the view is not over his shoulder now: everything comes back)
function fcamFadeRest(dt) { if (fcamFades.size || fcamLotsOut.size || fcamWarmLine.length) { fcamFadeLook = Infinity; fcamFadeStep(null, dt); fcamFadeLook = 0; } }

function fcamLeaveOverlayModes() {
  if (typeof eyeCam !== 'undefined' && eyeCam.on && typeof eyeCamLeave === 'function') eyeCamLeave();
  if (typeof shopVisit !== 'undefined' && shopVisit.on && typeof svLeave === 'function') svLeave(false);
  if (typeof exploreTogglePlaces === 'function') exploreTogglePlaces(false);
  if (typeof exploreHideSpotMenu === 'function') exploreHideSpotMenu();
}

function fcamSnapToTarget(x, y, z, optDist, optPitch) {
  if (typeof exploreCam === 'undefined' || !exploreCam.ready || typeof camera === 'undefined' || typeof controls === 'undefined') return;
  if (!exploreCam.cur || !exploreCam.goal) {
    if (typeof exploreSyncFromCamera === 'function') exploreSyncFromCamera();
  }
  if (!exploreCam.cur || !exploreCam.goal) return;
  if (typeof exploreLetGo === 'function') exploreLetGo();
  exploreCam.fly = null;
  exploreCam.fv = null;
  exploreCam.lastInput = Date.now();
  if (typeof tripCam !== 'undefined') tripCam.userAt = Date.now();

  fcamTmpTarget.set(x, y, z);
  exploreCam.cur.target.copy(fcamTmpTarget);
  exploreCam.goal.target.copy(fcamTmpTarget);
  if (exploreCam.goalWas) exploreCam.goalWas.copy(fcamTmpTarget);

  if (Number.isFinite(optDist)) {
    const d = typeof exploreClamp === 'function' ? exploreClamp(optDist, EXPLORE_LIMITS.minDist, EXPLORE_LIMITS.maxDist) : optDist;
    exploreCam.cur.dist = d;
    exploreCam.goal.dist = d;
  }
  if (Number.isFinite(optPitch)) {
    const p = typeof exploreClamp === 'function' ? exploreClamp(optPitch, EXPLORE_LIMITS.minPitch, EXPLORE_LIMITS.maxPitch) : optPitch;
    exploreCam.cur.pitch = p;
    exploreCam.goal.pitch = p;
  }

  if (typeof exploreClampState === 'function') {
    exploreClampState(exploreCam.cur);
    exploreClampState(exploreCam.goal);
  }
  controls.target.copy(exploreCam.cur.target);
  if (typeof exploreOffset === 'function') {
    camera.position.copy(exploreCam.cur.target).add(exploreOffset(exploreCam.cur, fcamTmpOffset));
  }
  controls.update();
}

function fcamJumpToKelo() {
  if (typeof state === 'undefined') return;
  fcamLeaveOverlayModes();
  if (state.cameraMode !== 'follow' && state.cameraMode !== 'explore') {
    if (typeof exploreSetMode === 'function') exploreSetMode(state.followCam === false ? 'explore' : 'follow');
    else state.cameraMode = state.followCam === false ? 'explore' : 'follow';
  }
  if (typeof exploreKeloSpot === 'function') {
    exploreKeloSpot(fcamTmpTarget);
  } else {
    const bx = state.botPos ? state.botPos.x : 0;
    const bz = state.botPos ? state.botPos.z : 0;
    const by = Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : 0;
    fcamTmpTarget.set(bx, by + 1.6, bz);
  }
  const curDist = (typeof exploreCam !== 'undefined' && exploreCam.cur) ? exploreCam.cur.dist : 20;
  const snapDist = state.riding
    ? fcamVehiclePreset(Array.isArray(state.vehicles) ? state.vehicles.find(v => v.id === state.riding) : null, state.ridingMode).dist
    : fcamView.on ? curDist : FCAM_OUT.dist;
  fcamSnapToTarget(fcamTmpTarget.x, fcamTmpTarget.y, fcamTmpTarget.z, snapDist);
}

function fcamResolveActiveJob() {
  if (typeof state === 'undefined') return null;

  const locByKey = (key) => {
    if (!key || typeof TOWN_LOCATIONS === 'undefined' || !TOWN_LOCATIONS[key]) return null;
    const l = TOWN_LOCATIONS[key];
    return Number.isFinite(l.x) && Number.isFinite(l.z) ? { x: l.x, z: l.z, label: l.name, dist: 18 } : null;
  };

  // 1. Focused or open agenda task
  let task = typeof agendaFocus === 'function' ? agendaFocus() : null;
  if (!task && typeof agendaOpenTasks === 'function') {
    const open = agendaOpenTasks();
    task = open.find(t => t.status === 'active') ||
           open.find(t => t.status === 'paused') ||
           open.find(t => t.status === 'open') ||
           open[0] || null;
  }
  if (task) {
    const d = task.data || {};
    if (Number.isFinite(d.x) && Number.isFinite(d.z)) {
      if (Number.isFinite(d.toX) && Number.isFinite(d.toZ)) {
        return { x: (d.x + d.toX) / 2, z: (d.z + d.toZ) / 2, label: task.title || 'Roadwork', dist: 26 };
      }
      return { x: d.x, z: d.z, label: task.title || 'Active Task', dist: 20 };
    }
    if (task.kind === 'project' && d.projectId && Array.isArray(state.projects)) {
      const p = state.projects.find(q => q.id === d.projectId);
      if (p && Number.isFinite(p.x) && Number.isFinite(p.z)) return { x: p.x, z: p.z, label: task.title || 'Project', dist: 16 };
      return locByKey('weld') || { x: 0, z: 0, label: task.title || 'Workbench', dist: 16 };
    }
    if (task.kind === 'build' && d.buildId) {
      const bp = typeof buildProjectById === 'function'
        ? buildProjectById(d.buildId)
        : (Array.isArray(state.buildProjects) ? state.buildProjects.find(q => q.id === d.buildId) : null);
      if (bp && Number.isFinite(bp.x) && Number.isFinite(bp.z)) return { x: bp.x, z: bp.z, label: task.title || 'Build Site', dist: 18 };
      if (typeof WORKSHOP_SITE !== 'undefined') return { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z, label: task.title || 'Workshop', dist: 24 };
      return locByKey('weld');
    }
    if (task.kind === 'quarry' || task.kind === 'quarryshift') {
      if (typeof QUARRY_MOUTH !== 'undefined') return { x: QUARRY_MOUTH.x, z: QUARRY_MOUTH.z, label: task.title || 'Quarry', dist: 32 };
    }
    if (task.kind === 'farm' || task.kind === 'farm2' || task.kind === 'farmseason' || task.kind === 'farmmixed') {
      if (typeof farmSite === 'function') {
        const fs = farmSite();
        if (fs) return { x: (fs.minX + fs.maxX) / 2, z: (fs.minZ + fs.maxZ) / 2, label: task.title || fs.name || 'Farm', dist: 45 };
      }
    }
    if (task.kind === 'make') {
      if (typeof WORKSHOP_SITE !== 'undefined') return { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z, label: task.title || 'Workshop', dist: 24 };
    }
    if (task.kind === 'painting') {
      return locByKey('garden') || (typeof HOUSE !== 'undefined' ? { x: HOUSE.x, z: HOUSE.z, label: task.title || 'Painting', dist: 18 } : null);
    }
    if (task.kind === 'delivery') {
      return locByKey('post_office');
    }
  }

  // 2. Active build project
  if (Array.isArray(state.buildProjects)) {
    const bp = state.buildProjects.find(p => p && ['gathering', 'testing', 'complete'].includes(p.status));
    if (bp) {
      if (Number.isFinite(bp.x) && Number.isFinite(bp.z)) {
        return { x: bp.x, z: bp.z, label: (bp.bom && bp.bom.name) || 'Build Project', dist: 18 };
      }
      if (typeof WORKSHOP_SITE !== 'undefined') return { x: WORKSHOP_SITE.x, z: WORKSHOP_SITE.z, label: (bp.bom && bp.bom.name) || 'Workshop', dist: 24 };
    }
  }

  // 3. Active plan project
  if (Array.isArray(state.projects)) {
    const pr = state.projects.find(p => p && p.status === 'gathering');
    if (pr) {
      if (Number.isFinite(pr.x) && Number.isFinite(pr.z)) return { x: pr.x, z: pr.z, label: 'Project Site', dist: 16 };
      const weld = locByKey('weld');
      if (weld) return weld;
    }
  }

  // 4. Quarry / Farm busy flags
  if (typeof quarryBusy !== 'undefined' && quarryBusy && typeof QUARRY_MOUTH !== 'undefined') {
    return { x: QUARRY_MOUTH.x, z: QUARRY_MOUTH.z, label: 'Quarry', dist: 32 };
  }
  if (typeof farmBusy !== 'undefined' && farmBusy && typeof farmSite === 'function') {
    const fs = farmSite();
    if (fs) return { x: (fs.minX + fs.maxX) / 2, z: (fs.minZ + fs.maxZ) / 2, label: fs.name || 'Farm', dist: 45 };
  }

  // 5. Current navigation target (if Kelo is heading somewhere)
  if (state.targetPos && Number.isFinite(state.targetPos.x) && Number.isFinite(state.targetPos.z) && state.botPos) {
    const distToGoal = Math.hypot(state.targetPos.x - state.botPos.x, state.targetPos.z - state.botPos.z);
    if (state.isWalking || distToGoal > 1.0) {
      return { x: state.targetPos.x, z: state.targetPos.z, label: state.moodTitle || 'Current Destination', dist: 20 };
    }
  }

  // 6. Current location key
  const loc = locByKey(state.currentLocKey);
  if (loc) return loc;

  return null;
}

function fcamJumpToActiveJob() {
  const job = fcamResolveActiveJob();
  if (!job) {
    fcamJumpToKelo();
    if (typeof showToast === 'function') showToast('No active job site — jumped to Kelo-1');
    return;
  }
  fcamLeaveOverlayModes();
  // Disengage Follow so camera stays at the job site
  if (typeof exploreSetMode === 'function') exploreSetMode('explore');
  else {
    state.cameraMode = 'explore';
    state.followCam = false;
  }
  const y = typeof exploreGroundAt === 'function'
    ? exploreGroundAt(job.x, job.z) + 0.6
    : (typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight(job.x, job.z) + 0.6 : 0.6);
  fcamSnapToTarget(job.x, y, job.z, job.dist || 20, 0.62);
  if (typeof showToast === 'function') showToast(`Jumped to ${job.label}`);
}

function fcamBindHud() {
  document.getElementById('btnActiveJob')?.addEventListener('click', fcamJumpToActiveJob);
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    const tag = t && t.tagName ? t.tagName.toLowerCase() : '';
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || (t && t.isContentEditable)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyJ') {
      if (e.defaultPrevented || e.isComposing || e.repeat || document.body.classList.contains('menu-open') ||
          document.querySelector('.ui-dialog:not(.hidden), #keloViewer, #exploreHelp:not(.hidden), #explorePlaces:not(.hidden)')) return;
      fcamJumpToKelo();
      e.stopPropagation();
    }
  }, true);
}

window.addEventListener('DOMContentLoaded', fcamBindHud);
