// Kelo-bot-1 — js/kelo-cab.js
// Loaded after js/cabs.js. Kelo-1 in a real Blender cab (GEMINI.md section 3 "Real cab interiors"). A cab
// model from the vehicles-models machine carries anchor points (js/vehicleglb.js userData.anchors, units in
// the model's own frame: hpoint, eye, grip_L/R, pedal_brake/throttle, floor_heel, grab_L, step_1/2) and its
// controls on their own pivots (userData.controls: steering, brake, throttle...). When the vehicle he rides
// has them:
//   - his hip joints sit on the seat's H-point (not the old seat-height guess);
//   - his hands hold the wheel at the grip anchors, which are hung on the wheel so they turn with it;
//   - his right foot is on the throttle, moving across to the brake when he brakes, and his left foot
//     rests on the floor at the heel point (js/kelo-ik.js keloApplyPedals asks keloCabFeetTargets);
//   - he climbs in up the two steps holding the grab handle, facing the cab, and turns into the seat; he
//     climbs out the same way down. Everything is eased (AAA criterion 4: no snapping).
// A vehicle without anchors is untouched (js/vehicles.js and js/cabs.js as before).

const KELO_CAB = { inDur: 3.0, outDur: 2.8 };
const keloCab = { last: null, out: null };
const _kcbV = new THREE.Vector3(), _kcbW = new THREE.Vector3(), _kcbQ = new THREE.Quaternion(), _kcbE = new THREE.Euler(0, 0, 0, 'YXZ');
const _kcbFeet = { L: new THREE.Vector3(), R: new THREE.Vector3() }, _kcbGrab = { l: null, r: new THREE.Vector3() };

// The cab anchors of a vehicle mesh (it or the model inside it), with the marks that ride on a control hung on it
function keloCabOf(m) {
      if (!m || !m.userData) return null;
      if (m.userData.keloCab) return m.userData.keloCab;
      const wrap = m.userData.anchors ? m : (m.children || []).find(c => c.userData && c.userData.anchors && c.userData.anchors.hpoint);
      const A = wrap && wrap.userData.anchors;
      if (!A || !A.hpoint) return null;
      const C = { m, wrap, A, grip: {}, pad: {} }, ctl = wrap.userData.controls || {};
      const hang = (name, host) => {
        if (!A[name]) return null;
        host = host || wrap;
        // placed with the control at rest, so it moves exactly as the control does
        const q = host.quaternion.clone();
        if (host.userData.restQuaternion) host.quaternion.copy(host.userData.restQuaternion);
        m.updateMatrixWorld(true);
        const o = new THREE.Object3D();
        o.name = 'keloCab:' + name;
        o.position.copy(host.worldToLocal(wrap.localToWorld(_kcbV.copy(A[name]))));
        host.add(o);
        host.quaternion.copy(q);
        m.updateMatrixWorld(true);
        return o;
      };
      C.grip.L = hang('grip_L', ctl.steering); C.grip.R = hang('grip_R', ctl.steering);
      C.pad.brake = hang('pedal_brake', ctl.brake); C.pad.throttle = hang('pedal_throttle', ctl.throttle);
      C.pad.heel = hang('floor_heel', null);
      C.grab = hang('grab_L', null);
      m.userData.keloCab = C;
      return C;
    }

// Model-frame point -> world (the vehicle's matrix must be current)
function keloCabWorld(C, local, out) { return C.wrap.localToWorld(out.copy(local)); }

// Where his root stands on a step (the step tread, his body a little out from the cab side)
function keloCabStepRoot(C, name, out) {
      const s = C.A[name];
      return out.set(s.x, s.y, s.z + Math.sign(s.z || -1) * 0.1);
    }
// His root with his hip joints on the H-point (seated upright in the cab's frame)
function keloCabSeatRoot(C, out) { return out.set(C.A.hpoint.x, C.A.hpoint.y - KELO_LEG_Y, C.A.hpoint.z); }

// The climb path (model frame) at u (0-1): from where he stood, up step 1, step 2, and into the seat
function keloCabPath(pts, ks, u, out) {
      let i = 0;
      while (i < ks.length - 1 && u > ks[i + 1]) i++;
      const k = smoothstep((u - ks[i]) / Math.max(1e-6, ks[i + 1] - ks[i]));
      return out.copy(pts[i]).lerp(pts[i + 1], k);
    }
const KELO_CAB_IN_K = [0, 0.3, 0.55, 1], KELO_CAB_OUT_K = [0, 0.45, 0.7, 1];

// After js/vehicles.js has placed him on the vehicle he rides: on the H-point, or on the way up the steps
if (typeof updateVehicles === 'function') {
  const keloCabBaseUpdate = updateVehicles;
  updateVehicles = function (t) {
      keloCabBaseUpdate(t);
      if (!state.riding) return;
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null;
      const C = keloCabOf(m);
      if (!C) { keloCab.last = null; return; }
      m.updateMatrixWorld(true);
      const cur = keloClip.cur, P = keloGroup.position, rot = keloGroup.rotation;
      const seatYaw = rot.y, faceYaw = seatYaw - Math.PI / 2;   // (facing the cab side, the door on his left of the seat)
      const local = keloCabSeatRoot(C, new THREE.Vector3());
      let yawOff = 0;
      if ((!cur || cur.A.name !== 'drive') && keloClip.last) {
        // the frame he gets in (the clip starts after this): still where he stood, so the clip's own root glide
        // (js/kelo-clips.js keloClipRoot) has nothing to add and the climb below starts from here
        local.copy(C.wrap.worldToLocal(keloClip.last.clone()));
        yawOff = -Math.PI / 2;
        C.climbU = 0;
      } else if (cur && cur.A.name === 'drive' && cur.phase === 'in') {
        cur.sp = cur.clip.d / KELO_CAB.inDur;
        if (!C.inFrom || C.inCur !== cur) {
          // (where he stood when he started up: the end of the last frame)
          C.inCur = cur;
          C.inFrom = C.wrap.worldToLocal(keloClip.last ? keloClip.last.clone() : P.clone());
        }
        const pts = [C.inFrom, keloCabStepRoot(C, 'step_1', new THREE.Vector3()), keloCabStepRoot(C, 'step_2', new THREE.Vector3()), local.clone()];
        const u = Math.min(1, cur.t / cur.clip.d);
        if (C.A.step_1 && C.A.step_2) keloCabPath(pts, KELO_CAB_IN_K, u, local);
        yawOff = -Math.PI / 2 * (1 - smoothstep((u - 0.55) / 0.4));
        C.climbU = u;
      } else { C.inCur = null; C.climbU = 1; }
      // the hip joints (in his frame) go on the point: undo his own tilt with the vehicle
      rot.y = seatYaw + yawOff;
      _kcbE.set(rot.x, rot.y, rot.z, 'YXZ');
      const hipUp = _kcbW.set(0, KELO_LEG_Y, 0).applyEuler(_kcbE).sub(_kcbV.set(0, KELO_LEG_Y, 0));
      keloCabWorld(C, local, P).sub(hipUp);
      // hands on the grips (they turn with the wheel), through the drive clip's ride reach (js/kelo-clips.js)
      keloAction('drive', { wheel: typeof keloSteeringWheelOf === 'function' ? keloSteeringWheelOf(m) : null, gripL: C.grip.L, gripR: C.grip.R });
      // remembered for climbing out (the parked vehicle may be rebuilt once he is out): world points
      const W = n => keloCabWorld(C, n, new THREE.Vector3());
      keloCab.last = {
        seat: W(keloCabSeatRoot(C, new THREE.Vector3())),
        s2: C.A.step_2 ? W(keloCabStepRoot(C, 'step_2', new THREE.Vector3())) : null,
        s1: C.A.step_1 ? W(keloCabStepRoot(C, 'step_1', new THREE.Vector3())) : null,
        grab: C.grab ? C.grab.getWorldPosition(new THREE.Vector3()) : null,
        seatYaw, faceYaw, at: t
      };
    };
}

// His right hand on the grab handle while he climbs in (then the drive clip's grips take over)
if (typeof keloClipRideReach === 'function') {
  const keloCabBaseReach = keloClipRideReach;
  keloClipRideReach = function () {
      const cur = keloClip.cur;
      if (cur && cur.A.name === 'drive' && cur.phase === 'in' && state.riding) {
        const C = keloCabOf(typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null);
        if (C && C.grab && C.climbU < 0.8) { C.grab.getWorldPosition(_kcbGrab.r); return _kcbGrab; }
      }
      return keloCabBaseReach();
    };
}

// Climbing out: the getOut clip runs once he is no longer riding, so the path is taken from the last
// riding frame (world points): seat, step 2, step 1, then down to where the driving code stood him
if (typeof keloClipRoot === 'function') {
  const keloCabBaseRoot = keloClipRoot;
  keloClipRoot = function (dt) {
      const P = keloGroup.position, rot = keloGroup.rotation;
      const pre = _kcbW.copy(P), preYaw = rot.y;
      keloCabBaseRoot(dt);
      const cur = keloClip.cur, L = keloCab.last;
      const out = cur && cur.A.name === 'drive' && cur.phase === 'out' && !state.riding && L && L.s1 && L.s2 ? cur : null;
      if (!out) {
        if (keloCab.out) { keloCab.out = null; keloCab.last = null; if (keloReach.fn === keloCabGrabOut) keloReach.fn = null; }
        return;
      }
      out.sp = out.clip.d / KELO_CAB.outDur;
      let first = false;
      if (!keloCab.out || keloCab.out.cur !== out) {
        keloCab.out = { cur: out, u: 0 };
        keloReach.fn = keloCabGrabOut; keloReach.until = Date.now() + 60000;
        first = true;
      }
      const u = Math.min(1, out.t / out.clip.d);
      keloCabPath([L.seat, L.s2, L.s1, pre.clone()], KELO_CAB_OUT_K, u, P);
      // turn to face the cab side going down, then to the way the driving code faces him
      const face = L.faceYaw, a = smoothstep(u / 0.35), b = smoothstep((u - 0.7) / 0.3);
      const d = Math.atan2(Math.sin(preYaw - face), Math.cos(preYaw - face));
      rot.y = L.seatYaw + (face - L.seatYaw) * a + d * b;
      keloCab.out.u = u;
      // (js/motion.js must not ease from where the driving code stood him to here: this is the real path)
      if (first && typeof keloMotion !== 'undefined' && keloMotion.root && keloMotion.root.prev) keloMotion.root.prev.copy(P);
    };
}
// (his right hand on the grab handle on the way down, let go near the ground)
function keloCabGrabOut() {
      const L = keloCab.last, O = keloCab.out;
      return L && L.grab && O && (O.u || 0) < 0.8 ? { r: L.grab } : null;
    }

// The cab with anchors he is riding now, if any
function keloCabRiding() { return state.riding && typeof vehicleMeshes !== 'undefined' ? keloCabOf(vehicleMeshes[state.riding]) : null; }

// Feet while he drives (js/kelo-ik.js keloApplyPedals): world ankle targets, or null for the old pedals
function keloCabFeetTargets() {
      if (!state.riding) return null;
      const cur = keloClip.cur;
      if (!cur || cur.A.name !== 'drive' || cur.phase !== 'loop') return null;
      const C = keloCabOf(typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null);
      if (!C || !C.pad.heel || !(C.pad.throttle || C.pad.brake)) return null;
      const fwd = _kcbV.set(1, 0, 0).transformDirection(C.wrap.matrixWorld), up = _kcbW.set(0, 1, 0).transformDirection(C.wrap.matrixWorld);
      // braking (js/motion.js): the right foot goes across to the brake, lifting clear on the way
      const braking = typeof keloMotion !== 'undefined' && keloMotion.acc < -0.6 && keloMotion.speed > 0.05;
      C.brakeW = dampTo(C.brakeW || 0, braking && C.pad.brake ? 1 : 0, 7, keloAnim.dt || 1 / 60);
      const pad = (o, out) => o.getWorldPosition(out).addScaledVector(fwd, -0.75 * KELO_IK.toe).addScaledVector(up, KELO_IK.ankle);
      const thr = pad(C.pad.throttle || C.pad.brake, _kcbFeet.R), brk = C.pad.brake ? pad(C.pad.brake, new THREE.Vector3()) : thr;
      thr.lerp(brk, C.brakeW).addScaledVector(up, 0.06 * Math.sin(Math.PI * C.brakeW));
      C.pad.heel.getWorldPosition(_kcbFeet.L).addScaledVector(fwd, -KELO_IK.heel).addScaledVector(up, KELO_IK.ankle);
      return _kcbFeet;
    }
