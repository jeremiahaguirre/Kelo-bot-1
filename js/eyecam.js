// Kelo-bot-1 — js/eyecam.js
// Loaded after explore.js. "Through his eyes": a first-person camera mounted at Kelo-1's eyes.
//   - It looks wherever his head looks, eased so it glides rather than jerks, with the horizon
//     kept level and his walking bob filtered down to a slight sway (no seasickness).
//   - His head (and anything worn on it) is hidden from view so the camera never sees its inside.
//   - When he works or carries something it tilts down a little so his hands and tools show.
//   - You can look around yourself: drag (or one finger), the arrow keys / WASD / the joystick;
//     scroll or pinch to zoom. Let go and the view drifts back to where he looks.
//   - A small HUD says what he is looking at and what he is thinking (it can be hidden).
// Switch with the camera bar's "Eyes" button, the Places list, the World tab camera buttons or V.
// Any other camera choice switches back. Camera prefs stay on this device (localStorage).

const EYECAM_PREFS_KEY = 'kelo1_eyecam_prefs';
const EYECAM_FOV = 72;
const CAB_EYE_PRESETS = {
  dozer:         { pitch: 0.34, eyeY: 0.0 },
  grader:        { pitch: 0.36, eyeY: 0.0 },
  excavator:     { pitch: 0.32, eyeY: 0.0 },
  truck:         { pitch: 0.24, eyeY: 0.02 },
  graintruck:    { pitch: 0.24, eyeY: 0.02 },
  mixer:         { pitch: 0.24, eyeY: 0.02 },
  forklift:      { pitch: 0.28, eyeY: 0.0 },
  soilroller:    { pitch: 0.32, eyeY: 0.0 },
  tandemroller:  { pitch: 0.32, eyeY: 0.0 },
  paver:         { pitch: 0.34, eyeY: 0.0 },
  farmtractor:   { pitch: 0.26, eyeY: 0.0 },
  farmbigtractor:{ pitch: 0.26, eyeY: 0.0 },
  farmcompact:   { pitch: 0.26, eyeY: 0.0 },
  combine:       { pitch: 0.28, eyeY: 0.02 },
  kart:          { pitch: 0.16, eyeY: 0.0 },
  bike:          { pitch: 0.12, eyeY: 0.0 },
  snowmobile:    { pitch: 0.16, eyeY: 0.0 },
  boat:          { pitch: 0.14, eyeY: 0.0 },
  helicopter:    { pitch: 0.16, eyeY: 0.02 },
  plane:         { pitch: 0.12, eyeY: 0.02 },
  balloon:       { pitch: 0.10, eyeY: 0.0 }
};
function eyeCamCabPreset() {
      if (!state.riding || !state.vehicles) return null;
      const v = state.vehicles.find(x => x.id === state.riding);
      if (!v) return null;
      let k = v.kind;
      if (k === 'air') {
        const n = String(v.name || '');
        k = /balloon/i.test(n) ? 'balloon' : /glider|plane/i.test(n) ? 'plane' : 'helicopter';
      }
      return CAB_EYE_PRESETS[k] || { pitch: 0.28, eyeY: 0.0 };
    }

const eyeCam = {
  on: false,
  prefs: { hud: true },
  entered: null, from: null,               // the view we glide in from
  pos: null, yaw: 0, pitch: 0,         // the stabilised eye
  lookYaw: 0, lookPitch: 0,            // your own look-around, on top of his
  zoom: 1,
  lastInput: 0,
  saved: null,                         // camera settings to put back
  hudAt: 0
};
const _eyeV = new THREE.Vector3(), _eyeDir = new THREE.Vector3(), _eyeQ = new THREE.Quaternion(), _eyeFocusBox = new THREE.Box3();
const _eyeFwd = new THREE.Vector3(), _eyeWant = new THREE.Vector3(), _eyeRead = new THREE.Vector3(), _eyeTarget = new THREE.Vector3();
const _eyeMid = new THREE.Vector3();
// How far the stabilised eye may trail his real eyes (units): a few cm, so it never sinks into
// his head or chest when he crouches, sits, rides a lift or leans in
const EYECAM_MAX_LAG = 0.05;

// Like a first-person game, his own torso, neck, backpack and shoulder shells are hidden while you
// look through his eyes (the camera sits right above them, and a lean or a squat would put them in
// the view); his forearms, hands, legs and whatever he holds stay. Put back on leaving.
const eyeCamHidden = new Set();
function eyeCamHideBody(hide) {
      if (!hide) { eyeCamHidden.forEach(o => { o.visible = true; }); eyeCamHidden.clear(); return; }
      if (!keloBody) return;
      const off = o => { if (o.visible) { o.visible = false; eyeCamHidden.add(o); } };
      keloBody.children.forEach(c => {
        if (c === keloHead) return;
        if (c === keloLeftArm || c === keloRightArm) { c.children.forEach(m => { if (m !== keloLeftElbow && m !== keloRightElbow) off(m); }); return; }
        off(c);
      });
      // A skin's own parts (js/skins.js) are never in the view, wherever they hang
      // (each hangs in a "skin" group straight on a joint; the head is hidden whole)
      if (typeof KELO_JOINTS !== 'undefined') KELO_JOINTS.forEach(([, get]) => { const j = get(); if (j) j.children.forEach(c => { if (c.userData.keloSkin) off(c); }); });
    }

// Anything of his own (a forearm, a hand, what he carries) that comes right up to the lens would fill the picture
// (Jeremiah, 2026-12-15: "his own head and shoulder parts fill the bottom of the view"): nearer than this it is
// left out for that frame, as a first-person camera does. Measured from the part's bounding sphere, his forearms from their box.
const EYECAM_OWN_NEAR = 0.4;   // units (25 cm)
const eyeCamNearHidden = new Set();
const _eyeSph = new THREE.Sphere(), _eyeOwnInv = new THREE.Matrix4(), _eyeOwnP = new THREE.Vector3();
// A forearm is long and thin, and the ball round it (with a cuff, a sleeve, a bracer) reaches far beyond it: at the wheel of the pickup his hand held on with
// no arm behind it. So what hangs on his elbow is measured from the box it fills, along the arm
function eyeCamOwnFar(o, pos) {
      let j = o.parent; while (j && j !== keloLeftElbow && j !== keloRightElbow && j !== keloGroup) j = j.parent;
      if (!j || j === keloGroup) return false;
      const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
      return g.boundingBox.distanceToPoint(_eyeOwnP.copy(pos).applyMatrix4(_eyeOwnInv.copy(o.matrixWorld).invert())) * o.matrixWorld.getMaxScaleOnAxis() >= EYECAM_OWN_NEAR;
    }
function eyeCamHideNear(pos) {
      eyeCamNearHidden.forEach(o => { o.visible = true; });
      eyeCamNearHidden.clear();
      if (!keloGroup || !pos) return;
      keloGroup.traverse(o => {
        if (!o.isMesh || !o.visible || !o.geometry || o.userData.eyeKeep) return;   // (eyeKeep: the welding torch, one thin mesh, and his arm in a welding glove, js/weldlook.js)
        const g = o.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        _eyeSph.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
        if (_eyeSph.center.distanceTo(pos) - _eyeSph.radius < EYECAM_OWN_NEAR && !eyeCamOwnFar(o, pos)) { o.visible = false; eyeCamNearHidden.add(o); }
      });
    }
function eyeCamShowNear() {
      eyeCamNearHidden.forEach(o => { o.visible = true; });
      eyeCamNearHidden.clear();
    }

// Labels drawn over everything (a machine's name tag under the mouse, js/workshopbuilding.js wsSetHover) are for
// the cameras that look on from outside: through his eyes, a step from the machine, one filled the view in front
// of the lathe and drew its letters through it (Jeremiah's recording, 2026-12-15). Hidden while Eyes is on.
const eyeCamLabelsHidden = new Set();
function eyeCamHideLabels(hide) {
      if (!hide) { eyeCamLabelsHidden.forEach(o => { o.visible = true; }); eyeCamLabelsHidden.clear(); return; }
      if (typeof scene === 'undefined' || !scene) return;
      for (const o of scene.children) {
        if (!o.visible || !(o.isMesh || o.isSprite)) continue;
        const m = o.material;
        if (m && !Array.isArray(m) && m.depthTest === false) { o.visible = false; eyeCamLabelsHidden.add(o); }
      }
    }

// What he is working on, for "through his eyes" to look at (a machine's moving part, the screen he
// types on, his plate, his PO box...). Activities call setKeloFocus(fn) with a function that returns
// a world point (it is read every frame, so it follows moving parts) and clearKeloFocus(fn) after.
const keloFocus = { fn: null, until: 0 };
function setKeloFocus(fn, ms = 10 * 60000) {
      keloFocus.fn = fn;
      keloFocus.until = Date.now() + ms;
    }
function clearKeloFocus(fn) {
      if (!fn || keloFocus.fn === fn) keloFocus.fn = null;
    }
function keloFocusPoint() {
      if (!keloFocus.fn) return null;
      if (Date.now() > keloFocus.until) { keloFocus.fn = null; return null; }
      try {
        const p = keloFocus.fn();
        return p && Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) ? p : null;
      } catch (e) { return null; }
    }
// A machine model's working spot: its moving part if it has one, else the middle of its top half
const KELO_FOCUS_PARTS = ['part', 'platform', 'basket', 'table', 'bed', 'head', 'spindle', 'nozzle', 'blade', 'arm', 'brush', 'inside', 'glow', 'uv', 'window', 'screen'];
function machineFocusFn(model) {
      if (!model) return null;
      const u = model.userData || {}, inner = (u.inner && u.inner.userData) || {};
      let part = null;
      for (const k of KELO_FOCUS_PARTS) {
        const o = u[k] || inner[k];
        if (o && o.isObject3D) { part = o; break; }
      }
      model.updateMatrixWorld(true);
      const box = _eyeFocusBox.setFromObject(model);
      const mid = box.getCenter(new THREE.Vector3());
      mid.y = box.min.y + (box.max.y - box.min.y) * 0.65;
      const v = new THREE.Vector3();
      return () => (part && part.parent ? part.getWorldPosition(v) : mid);
    }

function eyeCamLoadPrefs() {
      try { Object.assign(eyeCam.prefs, JSON.parse(localStorage.getItem(EYECAM_PREFS_KEY) || '{}')); } catch (e) {}
    }
function eyeCamSavePrefs() {
      try { localStorage.setItem(EYECAM_PREFS_KEY, JSON.stringify(eyeCam.prefs)); } catch (e) {}
    }

// Switch to his eyes (the frame loop does the rest)
function eyeCamStart() {
      if (typeof exploreCam !== 'undefined') { exploreCam.fly = null; exploreLetGo?.(); exploreHideSpotMenu?.(); exploreTogglePlaces?.(false); }
      state.cameraMode = 'eyes';
      if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
    }

function eyeCamToggle() {
      if (state.cameraMode === 'eyes') { if (typeof exploreFlyToKelo === 'function') exploreFlyToKelo(); else state.cameraMode = 'follow'; }
      else eyeCamStart();
    }

// Is he working with his hands or holding something? Then show them.
function eyeCamHandsBusy() {
      const holding = typeof carriedObject !== 'undefined' && carriedObject;
      const tool = (keloDrillToolGroup && keloDrillToolGroup.visible) || (keloWeldTorchGroup && keloWeldTorchGroup.visible);
      return Boolean(holding || tool || keloAnim.mode === 'dig' || keloAnim.mode === 'weld' || state.currentLocKey === 'cyber');
    }

// Outdoor work with no named spot (digging, welding at his table, painting, building, planting,
// chopping, fixing things): look at his hands' work, or at the ground in front of him when he digs or
// crouches to look. Smoothed, so the swing of a shovel or a brush doesn't shake the view.
const eyeWork = { p: null, on: false };
function eyeCamWorkFocus(dt) {
      if (typeof asrsActiveOrder !== 'undefined' && asrsActiveOrder && asrsActiveOrder.worldPos) {
        const p = asrsActiveOrder.worldPos;
        _eyeWant.set(p.x, p.y, p.z);
        if (!eyeWork.p) eyeWork.p = _eyeWant.clone();
        else eyeWork.p.lerp(_eyeWant, 1 - Math.exp(-5 * dt));
        return eyeWork.p;
      }
      if (typeof laHeliRide !== 'undefined' && laHeliRide.on) { eyeWork.p = null; return null; }   // (in LA's helicopter: the point stayed behind it, and he looked back at his own chair)
      const pose = state.microPose;
      const working = !state.isWalking && !state.riding && !state.isSleeping && (
        eyeCamHandsBusy() || state.currentLocKey === 'weld' || pose === 'digging' || pose === 'crouch_inspect' || pose === 'procedural_custom'
        || keloAnim.mode === 'other' || state.isBuilding);
      if (!working || typeof handsWorldPosition !== 'function') { eyeWork.p = null; return null; }
      let want;
      const fwd = _eyeFwd.set(Math.sin(keloGroup.rotation.y), 0, Math.cos(keloGroup.rotation.y));
      if (pose === 'digging' || keloAnim.mode === 'dig' || pose === 'crouch_inspect') {
        const x = keloGroup.position.x + fwd.x * 1.6, z = keloGroup.position.z + fwd.z * 1.6;
        want = _eyeWant.set(x, getIslandGroundHeight(x, z) + 0.05, z);
      } else {
        want = _eyeWant.copy(handsWorldPosition()).addScaledVector(fwd, 0.7);
      }
      if (!eyeWork.p) eyeWork.p = want.clone();
      else eyeWork.p.lerp(want, 1 - Math.exp(-3 * dt));
      return eyeWork.p;
    }

// Where his eyes are and which way his head faces, in the world
const _eyeReadRes = { eye: _eyeRead, yaw: 0, pitch: 0 };
function eyeCamRead() {
      keloGroup.updateMatrixWorld(true);
      keloHead.localToWorld(_eyeRead.set(0, 0.3, 0.1));
      keloHead.getWorldQuaternion(_eyeQ);
      _eyeDir.set(0, 0, 1).applyQuaternion(_eyeQ);
      _eyeReadRes.yaw = Math.atan2(_eyeDir.x, _eyeDir.z);
      _eyeReadRes.pitch = -Math.asin(Math.max(-1, Math.min(1, _eyeDir.y)));
      return _eyeReadRes;
    }

function eyeCamEnter() {
      eyeCam.on = true;
      eyeCam.saved = { fov: camera.fov, near: camera.near, maxPolar: controls.maxPolarAngle, minDist: controls.minDistance };
      controls.maxPolarAngle = Math.PI;   // he can look up at the sky
      controls.minDistance = 0.5;
      camera.near = 0.08;   // (his hands come no closer than this; the body that could is hidden)
      const r = eyeCamRead();
      eyeCam.pos = r.eye.clone();
      eyeCam.yaw = r.yaw; eyeCam.pitch = r.pitch;
      eyeCam.lookYaw = eyeCam.lookPitch = 0; eyeCam.zoom = 1;
      eyeCam.from = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov };
      eyeCam.entered = keloClock();
      eyeCam.glideClear = undefined;
      keloHead.visible = false;
      eyeCamHideBody(true);
      document.body.classList.add('eyecam-on');
      eyeCamRenderHud(true);
    }

function eyeCamLeave() {
      eyeCam.on = false;
      if (keloHead) keloHead.visible = true;
      eyeCamHideBody(false);
      eyeCamShowNear();
      eyeCamHideLabels(false);
      const s = eyeCam.saved;
      if (s) {
        camera.fov = s.fov; camera.near = s.near; camera.updateProjectionMatrix();
        controls.maxPolarAngle = s.maxPolar; controls.minDistance = s.minDist;
      }
      // Leave the aim point a little ahead and below, so the next camera starts from this view
      const fwd = _eyeFwd.set(Math.sin(eyeCam.yaw), 0, Math.cos(eyeCam.yaw));
      controls.target.copy(camera.position).addScaledVector(fwd, 6);
      controls.target.y = Math.min(controls.target.y, camera.position.y - 1.2);
      if (typeof exploreCam !== 'undefined') exploreCam.driving = false;
      document.body.classList.remove('eyecam-on');
      eyeCamRenderHud(false);
    }

// Look-around input (pixels dragged), and zoom (factor > 1 zooms out)
function eyeCamLook(dx, dy) {
      eyeCam.lastInput = performance.now();
      eyeCam.lookYaw -= dx * 0.005 * eyeCam.zoom;
      eyeCam.lookPitch += dy * 0.004 * eyeCam.zoom;
      eyeCam.lookYaw = Math.max(-2.6, Math.min(2.6, eyeCam.lookYaw));
      eyeCam.lookPitch = Math.max(-1.0, Math.min(1.0, eyeCam.lookPitch));
    }
function eyeCamZoom(factor) {
      eyeCam.lastInput = performance.now();
      eyeCam.zoom = Math.max(0.6, Math.min(1.2, eyeCam.zoom * factor));
    }

// Every frame, from exploreCameraUpdate() (js/explore.js). Returns true when it placed the camera.
function eyeCamFrame(dt) {
      if (state.cameraMode !== 'eyes') { if (eyeCam.on) eyeCamLeave(); return false; }
      if (!keloGroup || !keloHead || !camera || !controls) return false;
      if (!eyeCam.on) eyeCamEnter();
      keloHead.visible = false;   // in case something else showed it
      eyeCamHideBody(true);
      const r = eyeCamRead();
      const inCab = state.riding && typeof cabRiding === 'function' && cabRiding();
      const cabPreset = inCab ? eyeCamCabPreset() : null;
      if (cabPreset && cabPreset.eyeY) r.eye.y += cabPreset.eyeY;
      const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
      const teleported = r.eye.distanceTo(eyeCam.pos) > 4;
      if (teleported) eyeCam.pos.copy(r.eye);

      // Keys, held buttons and the joystick look around
      if (typeof exploreCam !== 'undefined') {
        const k = exploreCam.keys, h = exploreCam.held, s = exploreCam.stick;
        const turn = (k.KeyA || k.ArrowLeft || k.KeyQ || h.left || h.turnLeft ? 1 : 0) - (k.KeyD || k.ArrowRight || k.KeyE || h.right || h.turnRight ? 1 : 0) - s.x;
        const tilt = (k.KeyS || k.ArrowDown || k.KeyF || h.down ? 1 : 0) - (k.KeyW || k.ArrowUp || k.KeyR || h.up || h.tiltUp ? 1 : 0) + s.y;
        const zoom = (k.Equal || k.NumpadAdd || h.zoomIn ? 1 : 0) - (k.Minus || k.NumpadSubtract || h.zoomOut ? 1 : 0);
        if (turn || tilt) eyeCamLook(-turn * 380 * dt, tilt * 300 * dt);
        if (zoom) eyeCamZoom(Math.exp(-zoom * 0.8 * dt));
      }
      // With nobody looking around for a moment, drift back to where he looks
      if (performance.now() - eyeCam.lastInput > 2500) {
        eyeCam.lookYaw = dampTo(eyeCam.lookYaw, 0, 1.6, dt);
        eyeCam.lookPitch = dampTo(eyeCam.lookPitch, 0, 1.6, dt);
      }

      // Stabilise: follow his eyes sideways closely, filter the up-and-down bob of his steps down to a
      // slight sway, and ease the turn of his head
      const busy = eyeCamHandsBusy();
      eyeCam.pos.x = dampTo(eyeCam.pos.x, r.eye.x, 16, dt);
      eyeCam.pos.z = dampTo(eyeCam.pos.z, r.eye.z, 16, dt);
      // (the walk's own up-and-down, js/kelo-mocap.js, is taken out first: a run bounces more)
      const stepLift = state.isWalking && !state.riding ? (keloAnim.stepLift || 0) : 0;
      r.eye.y -= stepLift * 0.85;
      eyeCam.pos.y = dampTo(eyeCam.pos.y, r.eye.y, 4.5, dt);
      // ...but never more than a few cm off his real eyes (a lift, a squat or sitting down moves
      // them far faster than the filter follows)
      const lag = _eyeDir.subVectors(eyeCam.pos, r.eye), lagLen = lag.length();
      if (lagLen > EYECAM_MAX_LAG) eyeCam.pos.copy(r.eye).addScaledVector(lag, EYECAM_MAX_LAG / lagLen);
      r.eye.y += stepLift * 0.85;
      const bob = 0.01 * (keloAnim.stepAct || 0) * Math.sin(keloAnim.phase * 2);
      // Working on something: look at it (the part moving in a machine, the screen, the plate),
      // not just the way his head points. Kept within what he could see by turning his head.
      const named = keloFocusPoint();
      const focus = named || eyeCamWorkFocus(dt);
      // (in a cab, a per-vehicle pitch preset so the dash, dials and view out match the machine: js/cabs.js)
      const cabPitch = cabPreset ? cabPreset.pitch : 0.38;
      const swimNow = typeof keloSwimState === 'function' ? keloSwimState() : null;
      let wantYaw = r.yaw, wantPitch = swimNow && swimNow.active
        ? (swimNow.lessonFloat ? -0.32 : -0.05)
        : Math.max(-0.7, Math.min(0.95, r.pitch)) + (busy ? 0.42 : inCab ? cabPitch : 0.1);
      if (focus) {
        const dx = focus.x - eyeCam.pos.x, dy = focus.y - eyeCam.pos.y, dz = focus.z - eyeCam.pos.z;
        const flat = Math.hypot(dx, dz);
        if (flat > 0.05) {
          const fy = Math.atan2(dx, dz), body = keloGroup.rotation.y;
          wantYaw = body + Math.max(-1.6, Math.min(1.6, wrap(fy - body)));
        }
        wantPitch = Math.max(-0.7, Math.min(named ? 1.25 : 0.95, Math.atan2(-dy, Math.max(0.05, flat))));
      }
      eyeCam.yaw += wrap(wantYaw - eyeCam.yaw) * (1 - Math.exp(-(focus ? 4 : 6) * dt));
      eyeCam.pitch = dampTo(eyeCam.pitch, wantPitch, focus ? 4 : 5, dt);

      const yaw = eyeCam.yaw + eyeCam.lookYaw;
      const pitch = Math.max(-1.3, Math.min(1.35, eyeCam.pitch + eyeCam.lookPitch));
      const pos = _eyeV.copy(eyeCam.pos); pos.y += bob;
      const dir = _eyeDir.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const target = _eyeTarget.copy(pos).addScaledVector(dir, 6);
      const fov = Math.max(40, Math.min(90, (EYECAM_FOV + (busy ? 6 : 0)) * eyeCam.zoom * (typeof weldEyeZoom === 'function' ? weldEyeZoom() : 1)));

      // Against a wall his eyes stay on his side of it: the lens comes back toward his middle (at eye
      // height) to just in front of the wall (js/explore.js exploreClearShare, the camera's wall rule)
      if (typeof exploreClearShare === 'function' && !inCab) {
        const mid = _eyeMid.set(keloGroup.position.x, pos.y, keloGroup.position.z);
        const share = exploreClearShare(mid, pos);
        if (share < 1) pos.lerpVectors(mid, pos, share);
      }
      // Glide in from the previous view for the first moment (a cut instead when a wall is between)
      const u = eyeCam.entered ? Math.min(1, eyeCam.entered() / 700) : 1;
      const e = exploreEase(u);
      if (u < 1 && eyeCam.from && eyeCam.glideClear === undefined) {
        eyeCam.glideClear = typeof exploreClearShare !== 'function' || exploreClearShare(eyeCam.from.pos, pos) >= 1;
      }
      if (u < 1 && eyeCam.from && eyeCam.glideClear) {
        camera.position.lerpVectors(eyeCam.from.pos, pos, e);
        controls.target.lerpVectors(eyeCam.from.target, target, e);
        camera.fov = eyeCam.from.fov + (fov - eyeCam.from.fov) * e;
      } else {
        camera.position.copy(pos);
        controls.target.copy(target);
        camera.fov = fov;
      }
      camera.updateProjectionMatrix();
      // (from his eyes on: not while gliding in from the view before)
      eyeCamHideNear(u < 1 && eyeCam.glideClear ? null : camera.position);
      eyeCamHideLabels(true);

      const now = performance.now();
      if (now - eyeCam.hudAt > 300) { eyeCam.hudAt = now; eyeCamRenderHud(true); }
      return true;
    }

// --- What he is looking at ------------------------------------------------------------------------
function eyeCamLookingAt() {
      if (typeof asrsActiveOrder !== 'undefined' && asrsActiveOrder) {
        const ao = asrsActiveOrder;
        const bay = ao.bayCode ? ` (${ao.bayCode})` : '';
        if (ao.phase === 'lookup') return `🖥️ Ordering ${ao.itemName}${bay}`;
        if (ao.phase === 'retrieving') return `🏗️ Retrieving ${ao.itemName}${bay}`;
        if (ao.phase === 'conveyor') return ao.mode === 'take' ? `📦 Conveyor: ${ao.itemName} arriving${bay}` : `📦 Conveyor: storing ${ao.itemName}${bay}`;
        if (ao.phase === 'arrived') return `✅ Arrived: ${ao.itemName} at pickup!`;
        if (ao.phase === 'checkin') return `🖥️ Logging ${ao.itemName}${bay}`;
        if (ao.phase === 'intake') return `📦 Placing ${ao.itemName} on belt${bay}`;
        if (ao.phase === 'storing') return `🏗️ Slotting ${ao.itemName}${bay}`;
        if (ao.phase === 'stored') return `✅ Stored: ${ao.itemName}${bay}`;
      }
      if (typeof laIsAway === 'function' && laIsAway()) {
        if (typeof laTrip !== 'undefined' && laTrip) {
          if (laTrip.shot) return laTrip.shot.label || '🎬 On set';
          if (laTrip.room) return `🏬 Inside ${laTrip.room.name}`;
          if (laTrip.cam === 'ride' || laTrip.phase === 'riding-out' || laTrip.phase === 'riding-home' || laTrip.phase === 'riding-back') {
            return '🚆 Riding the LA train';
          }
        }
        _eyeDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
        const places = typeof laWorld !== 'undefined' && laWorld && laWorld.places;
        if (places) {
          const p = camera.position;
          const ox = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.x : 0;
          const oz = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN.z : 0;
          const fx = _eyeDir.x, fz = _eyeDir.z, fl = Math.hypot(fx, fz) || 1;
          let bestName = null, bestScore = Infinity;
          for (const key in places) {
            const pl = places[key];
            if (!pl || !pl.door) continue;
            const dx = (pl.door.x + ox) - p.x;
            const dz = (pl.door.z + oz) - p.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.5 || d > 60) continue;
            const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (d * fl))));
            const allowed = 0.22 + Math.atan(3 / d);
            if (ang > allowed) continue;
            const score = ang / allowed + d / 120;
            if (score < bestScore) { bestScore = score; bestName = pl.name; }
          }
          if (bestName) return `🌴 ${bestName}`;
        }
        if (_eyeDir.y > 0.35) return '☁️ The sky';
        return '🌴 Los Angeles';
      }
      const p = camera.position;
      _eyeDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
      const fx = _eyeDir.x, fz = _eyeDir.z, fl = Math.hypot(fx, fz) || 1;
      const things = [];
      Object.values(TOWN_LOCATIONS || {}).forEach(l => { if (l.showPin !== false) things.push({ name: `${l.icon || '📍'} ${l.name}`, x: l.x, z: l.z, size: 3 }); });
      (state.vehicles || []).forEach(v => things.push({ name: `🚙 His ${String(v.name).replace(/^(an?|the)\s+/i, '').toLowerCase()}`, x: v.x, z: v.z, size: 1.5 }));
      (state.projects || []).filter(pr => Number.isFinite(pr.x)).forEach(pr => {
        const plan = typeof planFor === 'function' ? planFor(pr.key) : null;
        things.push({ name: `${plan ? plan.emoji : '🔨'} His ${plan ? plan.name.toLowerCase() : 'project'}`, x: pr.x, z: pr.z, size: 1.5 });
      });
      let best = null;
      things.forEach(o => {
        const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
        if (d < 0.5 || d > 60) return;
        const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fx + dz * fz) / (d * fl))));
        const allowed = 0.22 + Math.atan(o.size / d);
        if (ang > allowed) return;
        const score = ang / allowed + d / 120;
        if (!best || score < best.score) best = { name: o.name, score };
      });
      if (best) return best.name;
      if (_eyeDir.y > 0.35) return '☁️ The sky';
      // Otherwise the ground a few steps ahead
      const ahead = { x: p.x + fx / fl * 8, z: p.z + fz / fl * 8 };
      ahead.y = getAnalyticalGroundHeight(ahead.x, ahead.z);
      return typeof exploreDescribeSpot === 'function' ? exploreDescribeSpot(ahead, true).replace(/^📍 On /, '🌿 ') : '🌿 The valley';
    }

function eyeCamRenderHud(show) {
      const hud = document.getElementById('eyeCamHud');
      if (!hud) return;
      hud.classList.toggle('hidden', !show);
      if (!show) return;
      const body = hud.querySelector('[data-eyecam-body]');
      const btn = hud.querySelector('[data-eyecam-hud]');
      if (body) body.classList.toggle('hidden', !eyeCam.prefs.hud);
      const label = eyeCam.prefs.hud ? 'Hide' : 'Show';
      if (btn && btn.textContent !== label) { btn.textContent = label; btn.setAttribute('aria-pressed', String(eyeCam.prefs.hud)); }
      if (!eyeCam.prefs.hud) return;
      // Only what he looks at: what he says and thinks is in the activity card
      const look = hud.querySelector('[data-eyecam-look]');
      const seen = eyeCamLookingAt();
      if (look && look.textContent !== seen) look.textContent = seen;
    }

window.addEventListener('DOMContentLoaded', () => {
  eyeCamLoadPrefs();
  document.querySelector('#eyeCamHud [data-eyecam-hud]')?.addEventListener('click', () => {
    eyeCam.prefs.hud = !eyeCam.prefs.hud;
    eyeCamSavePrefs();
    eyeCamRenderHud(state.cameraMode === 'eyes');
  });
  document.querySelector('#eyeCamHud [data-eyecam-exit]')?.addEventListener('click', () => eyeCamToggle());
});
