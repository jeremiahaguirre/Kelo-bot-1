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
  if (typeof laTrip !== 'undefined' && (laTrip.shot || laTrip.room || (laTrip.cam === 'ride' && laTrip.train))) return true;
  if (document.getElementById('keloViewer')) return true;
  return false;
}

// Called each frame from exploreCameraUpdate() before exploreClampState(goal)
function fcamChaseUpdate(dt) {
  if (fcamIsYielded()) return;
  if (typeof exploreCam === 'undefined' || !exploreCam.goal || typeof keloGroup === 'undefined' || !keloGroup) return;

  if (!state.riding) {
    if (fcamState.ridingId !== null) {
      fcamState.ridingId = null;
      fcamState.ridingMode = null;
      fcamState.headingReady = false;
      fcamState.applyingPreset = false;
    }
    return;
  }

  const v = Array.isArray(state.vehicles) ? state.vehicles.find(x => x.id === state.riding) : null;
  const ridingMode = state.ridingMode || (v && v.kind === 'boat' ? 'water' : v && v.kind === 'air' ? 'air' : 'land');
  const preset = fcamVehiclePreset(v, ridingMode);

  if (fcamState.ridingId !== state.riding || fcamState.ridingMode !== ridingMode) {
    fcamState.ridingId = state.riding;
    fcamState.ridingMode = ridingMode;
    fcamState.targetDist = preset.dist;
    fcamState.targetPitch = preset.pitch;
    fcamState.applyingPreset = true;
    fcamState.headingReady = false;
  }

  // Smoothly slerp vehicle heading quaternion for jitter-free chase alignment
  const heading = Number.isFinite(state.botRotY) ? state.botRotY : 0;
  fcamQuatGoal.setFromAxisAngle(fcamUpVec, heading);
  if (!fcamState.headingReady) {
    fcamQuatCur.copy(fcamQuatGoal);
    fcamState.headingReady = true;
  } else {
    fcamQuatCur.slerp(fcamQuatGoal, fcamDamp(preset.yawRate, dt));
  }
  fcamFwdVec.set(0, 0, 1).applyQuaternion(fcamQuatCur);
  const wantYaw = Math.atan2(fcamFwdVec.x, fcamFwdVec.z) + Math.PI;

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
    g.yaw += dy * fcamDamp(preset.yawRate, dt);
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
const FCAM_ORBIT_MS = 3000;
const FCAM_ZOOM = [0.6, 2.4];               // the player's zoom, as a share of the usual distance
const FCAM_BLOCK_S = 0.3, FCAM_CLEAR_S = 1.4;
const FCAM_IN_SPEED = 5, FCAM_OUT_SPEED = 1.8;   // units a second, drawing in and letting out (faster out of a very close view)
const FCAM_MIN = 1.2;                       // never drawn in closer than this
const FCAM_LENS_SPEED = 5;                  // the lens catches up with where it belongs at this much a second...
const FCAM_LENS_TOP = 11;                   // ...faster from further off, up to this
const FCAM_TURN = 1.7;                      // radians a second at most, going behind him
const FCAM_ROOF = 14;                       // something solid this close over his head: he is indoors
const FCAM_FADE_TO = 0.16, FCAM_FADE_OUT_S = 0.16, FCAM_FADE_BACK_S = 0.45, FCAM_FADE_HOLD_S = 0.4;

const fcamView = {
  on: false, p: { x: 0, y: 0, z: 0 }, s: { x: 0, y: 0, z: 0 }, yaw: 0, yawV: 0, side: FCAM_SIDE, reach: 99, blockT: 0, clearT: 0, short: false,
  stuckT: 0, zoom: 1, wrote: null, base: FCAM_OUT.dist, basePitch: FCAM_OUT.pitch, inside: false, insideT: 0, roofAt: -1e9, roofNow: false,
  trail: [], still: 0, last: null, turnTo: null, back: null, tight: 0, bias: 0, biasAt: 0, cuts: 0, lookAt: 0
};
const fcamRay = new THREE.Raycaster(), fcamRayO = new THREE.Vector3(), fcamRayD = new THREE.Vector3(), fcamHits = [];
const fcamSpot = new THREE.Vector3(), fcamPivot = new THREE.Vector3();
let fcamList = [], fcamOwn = null;

// Does this view place the camera? (js/explore.js, and js/basements.js for his trips inside: down in a
// basement the cutaway keeps its own look into the pit)
function fcamViewOn() {
  if (typeof state === 'undefined' || state.cameraMode !== 'follow' || typeof exploreCam === 'undefined' || exploreCam.fly) return false;
  if (typeof keloGroup === 'undefined' || !keloGroup || typeof exploreArmSlide !== 'function') return false;
  if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.cutLevel > 0) return false;
  return true;
}

// Solid for the lens: drawn and not see-through, or see-through only because it is faded here
function fcamSolid(o) { return fcamFades.has(o) || exploreArmShownSolid(o); }
function fcamIsOwn(o) {
  if (!fcamOwn) return false;
  for (let p = o; p; p = p.parent) if (p === fcamOwn) return true;
  return false;
}
// The distance along d (a unit direction) from o to the first solid thing between near and far
function fcamCast(o, d, near, far, any) {
  let best = fcamBoxCast(o, d, near, far);
  fcamRay.set(fcamRayO.set(o.x, o.y, o.z), fcamRayD.set(d.x, d.y, d.z));
  fcamRay.near = near; fcamRay.far = Math.min(far, best); fcamRay.camera = camera;
  fcamHits.length = 0;
  fcamRay.intersectObjects(fcamList, false, fcamHits);
  for (const h of fcamHits) if (any || (fcamSolid(h.object) && !fcamOpened.has(h.object))) { best = h.distance; fcamCast.hit = h.object; break; }
  return best;
}
// A door that shut again behind him, with the lens still on the other side: his own steps run through it. It
// fades, and once it has the lens goes through where he went. (a and b: two of his steps, one after the other)
const fcamOpened = new Map();   // mesh -> when it stops being open to the lens (performance.now())
fcamCast.open = (a, b) => {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z);
  if (L < 1e-4 || fcamCast(a, { x: x / L, y: y / L, z: z / L }, 0, L + EXPLORE_ARM_KEEP) >= L + EXPLORE_ARM_KEEP) return;
  const o = fcamCast.hit;
  if (!o || !fcamFadeable(o)) return;
  if (!fcamFades.has(o)) fcamFadeStart(o);
  const f = fcamFades.get(o);
  f.hold = Math.max(f.hold, 1.5);
  if (f.k > 0.8) fcamOpened.set(o, performance.now() + 1500);
};
// Los Angeles's buildings are whole blocks in one mesh, too big for the list: their boxes stand for them
let fcamBoxes = [];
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
function fcamGather(T, reach) {
  fcamOwn = state.riding && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] || null : null;
  const all = exploreArmMeshes(T, reach);
  fcamList = fcamOwn ? all.filter(o => !fcamIsOwn(o)) : all;
  fcamBoxes = [];
  if (typeof laInLaArea === 'function' && laInLaArea(T.x, T.z) && typeof laCamBuildingBoxes === 'function') {
    fcamBoxes = laCamBuildingBoxes().filter(b => Math.abs(b.x - T.x) < b.hw + reach + 2 && Math.abs(b.z - T.z) < b.hd + reach + 2
      && !(Math.abs(b.x - T.x) < b.hw && Math.abs(b.z - T.z) < b.hd && T.y < b.roof));
  }
}

// Can the lens go straight from a to b (with its clearance)?
function fcamClear(cast, a, b) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, L = Math.hypot(x, y, z);
  return L < 1e-4 || cast(a, { x: x / L, y: y / L, z: z / L }, 0, L + EXPLORE_ARM_HARD) >= L + EXPLORE_ARM_HARD;
}

// Which way is behind him: back along the way he came while he walks (so the view follows him round a corner
// instead of cutting through it), else opposite the way he faces once he has faced it a moment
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
    if (gone > 1.6) return Math.atan2(q.x - spot.x, q.z - spot.z);
    if (V.still === 0) return fcamWrapAngle(heading + Math.PI);
  }
  // (standing: small turns to a tool or a neighbour leave the view alone)
  const back = fcamWrapAngle(heading + Math.PI);
  if (V.still < 0.9 || Math.abs(fcamWrapAngle(back - V.yaw)) < 0.45) return null;
  return back;
}

// One step of the lens. V: the view's state; S: what it looks at; yaw, pitch, dist: where it belongs from
// there; cast as in js/explore.js exploreArmStep. Leaves the lens in V.p
function fcamLensStep(V, S, yaw, pitch, dist, dt, cast, floorAt) {
  const cp = Math.cos(pitch), dir = { x: Math.sin(yaw) * cp, y: Math.sin(pitch), z: Math.cos(yaw) * cp };
  const P = V.p, at = r => ({ x: S.x + dir.x * r, y: S.y + dir.y * r, z: S.z + dir.z * r });
  // carried along with him, and turned with the view
  const turn = V.stepYaw === undefined ? 0 : fcamWrapAngle(yaw - V.stepYaw), c = Math.cos(turn), n = Math.sin(turn);
  V.stepYaw = yaw;
  const rx = P.x - V.s.x, ry = P.y - V.s.y, rz = P.z - V.s.z;
  const Q = { x: S.x + rx * c + rz * n, y: S.y + ry, z: S.z - rx * n + rz * c };
  V.s.x = S.x; V.s.y = S.y; V.s.z = S.z;
  // Can it get to where it belongs, at the full distance?
  const full = at(dist), free = fcamClear(cast, P, full) && exploreArmLensClear(cast, full.x, full.y, full.z);
  if (free) { V.clearT += dt; V.blockT = 0; } else { V.blockT += dt; V.clearT = 0; }
  if (!V.short && V.blockT > FCAM_BLOCK_S) { V.short = true; V.reach = Math.min(dist, Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z)); }
  if (V.short) {
    // The furthest spot on its line that has room and that it can get to from where it is (something thin in
    // between only fades), else in front of what is right behind him: drawn in at a limited speed, let out only
    // once it has stayed clear. Looked at ten times a second
    V.roomT = (V.roomT || 0) - dt;
    if (V.roomT <= 0) {
      V.roomT = 0.1; V.room = 0;
      for (let r = dist; r >= FCAM_MIN; r -= 0.45) { const g = at(r); if (fcamClear(cast, P, g) && exploreArmLensClear(cast, g.x, g.y, g.z)) { V.room = r; break; } }
      if (!V.room) V.room = Math.max(FCAM_MIN, Math.min(dist, cast(S, dir, 0.1, dist + 1) - EXPLORE_ARM_KEEP - 0.1));
    }
    const room = Math.min(dist, V.room);
    if (room < V.reach - 0.05) { V.reach = Math.max(room, V.reach - FCAM_IN_SPEED * dt); V.hold = V.reach < dist * 0.5 ? FCAM_CLEAR_S * 0.4 : FCAM_CLEAR_S; }
    else { V.hold = Math.max(0, (V.hold || 0) - dt); if (!V.hold && room > V.reach + 0.4) V.letOut = true; if (V.letOut) { V.reach = Math.min(room, V.reach + Math.max(FCAM_OUT_SPEED, (dist * 0.7 - V.reach) * 2) * dt); if (V.reach >= room - 0.01) V.letOut = false; } }
    if (V.reach >= dist - 0.02 && V.clearT > FCAM_CLEAR_S) V.short = false;
  } else V.reach = dist;
  let G = at(Math.min(dist, V.reach));
  const floor = floorAt ? floorAt(G.x, G.z) : -Infinity;
  if (G.y < floor) G.y = floor;
  // The way there shut (a corner, a door he came through): along his own steps to him, then from there
  let round = false;
  if (!fcamClear(cast, P, G)) {
    V.stuckT += dt;
    if (V.stuckT > FCAM_BLOCK_S) {
      for (let i = V.trail.length - 1; i >= 0; i--) {
        const q = V.trail[i], w = { x: q.x, y: q.y + FCAM_UP, z: q.z };
        if (!fcamClear(cast, P, w)) continue;
        G = w; round = true;
        // (nothing further on in sight: is it a door that shut behind him?)
        if (cast.open) for (let j = i; j < Math.min(i + 4, V.trail.length - 1); j++) { const m = V.trail[j], n2 = V.trail[j + 1]; cast.open({ x: m.x, y: m.y + FCAM_UP, z: m.z }, { x: n2.x, y: n2.y + FCAM_UP, z: n2.z }); }
        break;
      }
    }
  } else V.stuckT = 0;
  V.round = round;
  // (no way at all, for longer than a moment: a clean cut to right behind him, in front of what is there)
  if (V.stuckT > 2.5 && !round) {
    const wall = cast(S, dir, 0.1, dist + 1), g = at(Math.max(0.6, Math.min(dist, wall - EXPLORE_ARM_KEEP)));
    P.x = g.x; P.y = g.y; P.z = g.z; V.stuckT = 0; V.cuts++;
    return P;
  }
  // (along his steps it goes straight for the next one in sight, not carried along beside him)
  if (round) { Q.x = P.x; Q.y = P.y; Q.z = P.z; }
  const ex = G.x - Q.x, ey = G.y - Q.y, ez = G.z - Q.z, e = Math.hypot(ex, ey, ez);
  const behind = Math.hypot(P.x - S.x, P.y - S.y, P.z - S.z);
  const most = Math.max(FCAM_LENS_SPEED * (V.quick || 1), Math.min(FCAM_LENS_TOP * Math.max(1, (V.quick || 1) / 2), round ? behind * 1.8 : e * 1.2)) * dt;
  const k = e > 1e-6 ? Math.min(1, Math.min(most, round ? e : e * (1 - Math.exp(-7 * dt))) / e) : 0;
  const x0 = P.x, y0 = P.y, z0 = P.z;
  exploreArmSlide(cast, P, Q.x + ex * k - x0, Q.y + ey * k - y0, Q.z + ez * k - z0);
  // Something came up to it (a door swinging, a machine's arm): off it, sideways
  // (once at a limited speed; again at once if that still leaves it nearer than the hard clearance)
  for (let again = 0; again < 2; again++) {
    const keep = again ? EXPLORE_ARM_HARD + 0.05 : EXPLORE_ARM_KEEP;
    let px = 0, py = 0, pz = 0;
    for (const ax of EXPLORE_ARM_AXES) {
      const h = cast(P, ax, 0, keep);
      if (h < keep) { const m = keep - h; px -= ax.x * m; py -= ax.y * m; pz -= ax.z * m; }
    }
    const pl = Math.hypot(px, py, pz);
    if (pl < 1e-3) break;
    const m = again ? 1 : Math.min(pl, 8 * dt) / pl, d = { x: px / pl, y: py / pl, z: pz / pl }, h = cast(P, d, 0, pl * m + EXPLORE_ARM_HARD);
    const go = Math.max(0, Math.min(pl * m, h - EXPLORE_ARM_HARD));
    P.x += d.x * go; P.y += d.y * go; P.z += d.z * go;
  }
  if (floorAt) { const f = floorAt(P.x, P.z) - 0.5; if (P.y < f) P.y = f; }
  return P;
}

// Called by exploreCameraUpdate (js/explore.js) once exploreCam.cur has been eased: places the camera
function fcamFrame(dt) {
  const V = fcamView, cur = exploreCam.cur, goal = exploreCam.goal, riding = Boolean(state.riding);
  dt = Math.min(dt, 0.1);
  const T = cur.target;
  fcamGather(T, Math.max(7, cur.dist + 2));
  const cast = fcamCast;
  // what it looks at: his chest, and over his shoulder when on foot (less when the lens is close or a wall is there)
  const rx = Math.cos(cur.yaw), rz = -Math.sin(cur.yaw);
  let side = riding ? 0 : FCAM_SIDE;
  const far = V.on ? Math.hypot(V.p.x - V.s.x, V.p.y - V.s.y, V.p.z - V.s.z) : cur.dist;
  side *= Math.min(1, far / 3);
  if (side > 0) side = Math.max(0, Math.min(side, cast(T, { x: rx, y: 0, z: rz }, 0, side + 0.4) - 0.4));
  V.side += (side - V.side) * fcamDamp(5, dt);
  const up = riding ? 0 : FCAM_UP;
  fcamPivot.set(T.x + rx * V.side, T.y + up, T.z + rz * V.side);
  // (another view had the camera meanwhile, a train or a room in Los Angeles: taken on from where it left it)
  if (V.on && Math.hypot(camera.position.x - V.p.x, camera.position.y - V.p.y, camera.position.z - V.p.z) > 0.3) V.on = false;
  if (!V.on) {
    V.on = true; V.p = { x: camera.position.x, y: camera.position.y, z: camera.position.z }; V.s = { x: fcamPivot.x, y: fcamPivot.y, z: fcamPivot.z };
    V.stepYaw = undefined; V.short = false; V.blockT = V.clearT = V.stuckT = 0; V.lookK = 0;
    V.look = { x: controls.target.x, y: controls.target.y, z: controls.target.z };
  }
  V.quick = exploreCam.drag && exploreCam.drag.moved ? 5 : riding ? 3 : 1;
  const floorAt = (x, z) => exploreSolidGroundAt(x, z) + 0.85;
  fcamLensStep(V, fcamPivot, cur.yaw, cur.pitch, cur.dist, dt, cast, floorAt);
  camera.position.set(V.p.x, V.p.y, V.p.z);
  // (taken on from another view: what it looks at moves over too, not at once)
  V.lookK = Math.min(1, V.lookK + dt / 0.6);
  const lk = V.lookK * V.lookK * (3 - 2 * V.lookK);
  controls.target.set(V.look.x + (fcamPivot.x - V.look.x) * lk, V.look.y + (fcamPivot.y - V.look.y) * lk, V.look.z + (fcamPivot.z - V.look.z) * lk);
  if (exploreCam.orbitMin === undefined) exploreCam.orbitMin = controls.minDistance;
  controls.minDistance = Math.min(exploreCam.orbitMin, camera.position.distanceTo(controls.target) * 0.98);
  fcamFadeStep(T, dt);
}

// Where the view belongs on foot (exploreCam.goal): behind him, at the length for indoors or out
function fcamWalkGoal(dt) {
  const V = fcamView, g = exploreCam.goal, spot = g.target, now = performance.now();
  // under a roof? (looked at a few times a second, and believed once it has stayed so for a moment)
  if (now - V.roofAt > 150) { V.roofAt = now; V.roofNow = fcamCast(exploreCam.cur.target, { x: 0, y: 1, z: 0 }, 0.6, FCAM_ROOF, true) < FCAM_ROOF; }
  V.insideT = V.roofNow === V.inside ? 0 : V.insideT + dt;
  if (V.insideT > 0.25) { V.inside = V.roofNow; V.insideT = 0; }
  const lift = typeof indoorTrip !== 'undefined' && indoorTrip.active && Boolean(indoorTrip.ride || indoorTrip.rideTail > 0);
  const want = lift ? FCAM_LIFT : V.inside ? FCAM_IN : FCAM_OUT;
  V.base += (want.dist - V.base) * fcamDamp(6, dt);
  V.basePitch += (want.pitch - V.basePitch) * fcamDamp(6, dt);
  // the player turned, tipped or zoomed it (a zoom is the length he left it at, against the usual one)
  const W = V.wrote, since = Date.now() - fcamState.lastUserOrbitAt;
  if (W !== null && since < 400 && Math.abs(g.dist - W) > 1e-4) V.zoom = Math.max(FCAM_ZOOM[0], Math.min(FCAM_ZOOM[1], g.dist / V.base));
  const touched = since < FCAM_ORBIT_MS || Boolean(exploreCam.drag && exploreCam.drag.moved);
  const heading = keloGroup.rotation.y, back = fcamBehind(V, spot, heading, dt);
  V.yaw = g.yaw;
  if (touched) { V.yawV = 0; V.turnTo = null; V.bias = 0; } else {
    if (back !== null) V.back = back;
    const bias = fcamOpenSide(V, dt);
    if (back !== null) V.turnTo = back + bias;
    else if (bias !== V.bias && V.back !== null) V.turnTo = V.back + bias;
    V.bias = bias;
    if (V.turnTo !== null) {
      // (a spring with no overshoot, and never faster than FCAM_TURN)
      const d = fcamWrapAngle(V.turnTo - g.yaw), w = 2.6;
      V.yawV += (d * w * w - 2 * w * V.yawV) * Math.min(dt, 0.05);
      V.yawV = Math.max(-FCAM_TURN, Math.min(FCAM_TURN, V.yawV));
      const step = V.yawV * dt;
      g.yaw += Math.abs(step) > Math.abs(d) && step * d > 0 ? d : step;
      if (Math.abs(d) < 0.02 && Math.abs(V.yawV) < 0.05) { V.turnTo = null; V.yawV = 0; }
    }
    g.pitch += (V.basePitch - g.pitch) * fcamDamp(2.5, dt);
  }
  g.dist = V.base * V.zoom;
  V.wrote = g.dist;
}

// Right behind him is no room (he came out of a door and turned along the wall, or works with his back to one):
// how far round, to the nearer side, the view has most of its length. 0: behind him is fine
const FCAM_SIDES = [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1];
function fcamOpenSide(V, dt) {
  V.tight = V.on && V.short && V.reach < 0.6 * exploreCam.cur.dist ? (V.tight || 0) + dt : 0;
  if (!V.bias && V.tight < 0.35) return 0;
  const now = performance.now();
  if (now - V.biasAt < (V.bias ? 900 : 250)) return V.bias;
  V.biasAt = now;
  const len = exploreCam.cur.dist, cp = Math.cos(V.basePitch), from = V.back === null ? exploreCam.cur.yaw : V.back;
  let best = V.bias, most = -1;
  // (the side it is on already wins a tie, so it does not swing to and fro)
  for (const b of V.bias ? [0, V.bias, ...FCAM_SIDES] : FCAM_SIDES) {
    const y = from + b, r = Math.min(len, fcamCast(V.s, { x: Math.sin(y) * cp, y: Math.sin(V.basePitch), z: Math.cos(y) * cp }, 0.1, len + 1) - 0.6);
    if (r >= 0.8 * len) return b;
    if (r > most + 0.3) { most = r; best = b; }
  }
  return best;
}

// The view was given to something else (Explore, a flight, his eyes): start afresh next time
function fcamLetGo() {
  const V = fcamView;
  V.on = false; V.wrote = null; V.trail.length = 0; V.last = null; V.turnTo = null; V.back = null; V.yawV = 0; V.bias = 0; V.tight = 0;
}

// --- What comes between fades --------------------------------------------------------------------
const fcamFades = new Map();   // mesh -> { own, copy, k: how far faded, hold: seconds left, ready }
let fcamFadeLook = 0;
// (a mesh drawn many times over, a row of trees or lamps, is one thing to the renderer: only a small one fades)
function fcamFadeable(o) {
  if (!o.isInstancedMesh) return true;
  if (!o.boundingSphere) o.computeBoundingSphere();
  return o.boundingSphere.radius < 12;
}
function fcamFadeCopy(m) {
  const c = m.clone();
  c.onBeforeCompile = m.onBeforeCompile;
  if (Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey')) c.customProgramCacheKey = m.customProgramCacheKey;
  c.transparent = true; c.userData = Object.assign({}, m.userData, { fcamFade: true });
  return c;
}
function fcamFadeStart(o) {
  const own = o.material, many = Array.isArray(own), copy = many ? own.map(fcamFadeCopy) : fcamFadeCopy(own);
  const f = { own, copy, k: 0, hold: FCAM_FADE_HOLD_S, ready: true, full: [].concat(own).map(m => (m.transparent ? m.opacity : 1)) };
  fcamFades.set(o, f);
  // (a see-through copy may need its own shader: built in the background first, so nothing stutters)
  if (typeof renderer !== 'undefined' && renderer && typeof renderer.compileAsync === 'function' && typeof scene !== 'undefined') {
    f.ready = false;
    const probe = new THREE.Mesh(o.geometry, copy);
    probe.receiveShadow = o.receiveShadow;
    // (for the target the world is drawn into, as js/shaderwarm.js does)
    const was = renderer.getRenderTarget(), target = typeof postComposer !== 'undefined' && postComposer ? postComposer.readBuffer : null, done = () => { f.ready = true; };
    try { if (target !== was) renderer.setRenderTarget(target); renderer.compileAsync(probe, camera, scene).then(done, done); } catch (e) { done(); }
    finally { if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was); }
  }
}
function fcamFadeEnd(o, f) {
  if (o.material === f.copy) o.material = f.own;
  [].concat(f.copy).forEach(m => m.dispose());
  fcamFades.delete(o);
}
function fcamFadeStep(T, dt) {
  const now = performance.now();
  for (const [o, until] of fcamOpened) if (now > until || !fcamFades.has(o)) fcamOpened.delete(o);
  if (now - fcamFadeLook > 90) {
    fcamFadeLook = now;
    const V = fcamView, W = V.fadeWas, gone = W ? Math.max(0.03, (now - W.at) / 1000) : 1;
    // (and where both will be a moment from now: what is about to come between is faded by the time it does)
    const lead = p => (W && gone < 0.5 ? { x: V.p.x + (V.p.x - W.p.x) / gone * 0.3 * p, y: V.p.y, z: V.p.z + (V.p.z - W.p.z) / gone * 0.3 * p, tx: T.x + (T.x - W.t.x) / gone * 0.3 * p, tz: T.z + (T.z - W.t.z) / gone * 0.3 * p } : { x: V.p.x, y: V.p.y, z: V.p.z, tx: T.x, tz: T.z });
    V.fadeWas = { at: now, p: { ...V.p }, t: { x: T.x, z: T.z } };
    for (const [dy, near, ahead] of [[0.35, 0.7, 0], [-0.3, 0.7, 0], [-1.1, 0.8, 0], [0.35, 0.7, 1], [-0.3, 0.7, 1]]) {
      const P = lead(ahead), x = P.tx - P.x, y = T.y + dy - P.y, z = P.tz - P.z, L = Math.hypot(x, y, z);
      if (L < near + 0.2) continue;
      fcamRay.set(fcamRayO.set(P.x, P.y, P.z), fcamRayD.set(x / L, y / L, z / L));
      fcamRay.near = 0; fcamRay.far = L - near; fcamRay.camera = camera; fcamHits.length = 0;
      fcamRay.intersectObjects(fcamList, false, fcamHits);
      for (const h of fcamHits) {
        const f = fcamFades.get(h.object);
        if (f) f.hold = FCAM_FADE_HOLD_S;
        else if (exploreArmShownSolid(h.object) && fcamFadeable(h.object)) fcamFadeStart(h.object);
      }
    }
  }
  for (const [o, f] of fcamFades) {
    f.hold -= dt;
    const out = f.hold > 0;
    if (o.material !== f.copy && o.material !== f.own) { [].concat(f.copy).forEach(m => m.dispose()); fcamFades.delete(o); continue; }   // (something else dressed it anew)
    if (!f.ready) { if (!out) f.hold = 0; continue; }
    f.k = Math.max(0, Math.min(1, f.k + (out ? dt / FCAM_FADE_OUT_S : -dt / FCAM_FADE_BACK_S)));
    if (f.k <= 0 && !out) { fcamFadeEnd(o, f); continue; }
    if (o.material !== f.copy) o.material = f.copy;
    const u = f.k * f.k * (3 - 2 * f.k);
    [].concat(f.copy).forEach((m, i) => { m.opacity = f.full[i] * (1 - (1 - FCAM_FADE_TO) * u); m.depthWrite = u < 0.5; });
  }
}
// (the view is not over his shoulder now: everything comes back)
function fcamFadeRest(dt) { if (fcamFades.size) { fcamFadeLook = Infinity; fcamFadeStep(null, dt); fcamFadeLook = 0; } }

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
