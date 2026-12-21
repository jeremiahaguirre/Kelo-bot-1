// Kelo-bot-1 — js/followcam.js
// Loaded after js/hud.js. Provides:
//   1. HUD "Jump to Kelo" (snaps camera target to Kelo) & "Active Job" (jumps to current job site)
//   2. Smooth chase-cam presets when Kelo drives a vehicle or pilots a boat/aircraft, using
//      frame-rate independent damping (1 - exp(-k * dt)) and slerped vehicle heading.
//   3. Yields cleanly whenever eyecam, shopvisit, basement/indoor, explore, bird, or preset views are active.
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
    const focusingAction = Boolean(state.isPainting || state.isWelding || state.currentLocKey === 'paint' || (typeof wildStudyFace !== 'undefined' && wildStudyFace !== null));
    if (focusingAction && Date.now() - fcamState.lastUserOrbitAt > 2500 && Number.isFinite(exploreCam.goal.dist)) {
      exploreCam.goal.dist += (5.8 - exploreCam.goal.dist) * fcamDamp(2.2, dt);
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
    : Math.max(8, Math.min(34, curDist));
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
