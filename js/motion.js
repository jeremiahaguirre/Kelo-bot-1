// Kelo-bot-1 — js/motion.js
// Loaded right after animations.js. How Kelo-1 (and whatever he drives) moves through the world:
//   - he speeds up and slows down smoothly instead of jumping to full speed and stopping dead,
//     and brakes early enough to come to rest right at his target;
//   - he turns at a limited, eased rate and walks where he faces, so corners become curves; for a
//     big change of direction he slows down and turns on the spot first;
//   - he steers toward a point a little way along his path (not the next grid cell), so the A* path
//     (js/scene.js) becomes one smooth line around obstacles instead of a zig-zag;
//   - vehicles accelerate more slowly than he walks, turn wider, and bank (lean) into turns;
//   - sudden jumps of his body (sitting down, standing up, climbing into a seat) slide smoothly
//     instead of popping, while anything far away (a real teleport) still snaps.
// scene.js calls keloLocomote() each frame he is on the move; animations.js calls
// keloSmoothRoot() at the end of finishKeloPose(); vehicles.js calls keloVehicleBank().

const KELO_GAIT = {
  accel: 5.0,          // units/s² when setting off on foot
  decel: 7.0,          // units/s² when braking
  jerk: 22,            // how quickly the acceleration itself builds (units/s³)
  turnRate: 6.5,       // fastest turn while walking (rad/s)
  pivotRate: 4.2,      // fastest turn on the spot (rad/s)
  turnAccel: 30,       // how quickly a turn builds up (rad/s²)
  pivotAngle: 1.75,    // a change of direction bigger than this (about 100°) is turned on the spot
  resumeAngle: 0.45,   // ...and he walks on once he faces within this of the way
  lookahead: 1.15      // how far along the path he aims (units)
};
// Vehicles: turn rate (rad/s), acceleration (units/s²) and how far they lean into a turn
const KELO_VEHICLE_GAIT = {
  land: { turnRate: 2.1, accel: 3.2, decel: 5.0, bank: 0.03, pivot: false },
  snow: { turnRate: 2.4, accel: 3.6, decel: 5.0, bank: 0.06, pivot: false },
  water: { turnRate: 1.3, accel: 2.0, decel: 2.4, bank: 0.05, pivot: false },
  air: { turnRate: 1.1, accel: 2.4, decel: 3.0, bank: 0.06, pivot: true },
  bike: { turnRate: 2.8, accel: 4.0, decel: 6.0, bank: 0.08, pivot: false },
  scooter: { turnRate: 3.4, accel: 5.5, decel: 7.5, bank: 0.14, pivot: true }
};
// Ice skating: low friction coasting glide, wide carved turns, and leaning into arcs
const KELO_SKATE_GAIT = {
  turnRate: 2.4,
  accel: 4.4,
  decel: 1.85,
  glideDrag: 0.42,
  bank: 0.14,
  pivot: false,
  lookahead: 2.2
};
// Swimming: water drag, steady stroke acceleration, smooth turns
const KELO_SWIM_GAIT = {
  turnRate: 2.2,
  accel: 2.6,
  decel: 2.2,
  bank: 0.08,
  pivot: false,
  lookahead: 1.6
};

const keloMotion = {
  speed: 0,            // units/s along his heading
  acc: 0,              // units/s²
  heading: null,       // which way he (or his vehicle) faces, radians
  yawRate: 0,          // rad/s
  desiredYaw: 0,       // which way his path wants him to go
  yawError: 0,         // desiredYaw - heading (for the head leading the body, js/humanize.js)
  pivot: false,        // turning on the spot
  lastCall: -1,
  frameT: null,        // the time of the last frame that finished (keloSmoothRoot)
  lastX: null, lastZ: null,
  aim: null,           // the point on his path he steers toward
  bank: 0,             // vehicle / skate lean
  pitch: 0,            // vehicle nose up/down when speeding up or braking
  skatePhase: 0,       // push/glide cycle (radians)
  skatePush: 0,        // 0..1 active push-off intensity
  skateFoot: 'L',      // which skate is pushing off ('L' or 'R')
  root: { corr: null, prev: null, yawCorr: 0 }
};

function keloMotionWrap(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }

// The gait for whatever he is doing now: on foot, skating, swimming, or the kind of vehicle he rides
function keloGaitNow() {
      if (!state.riding) {
        if (state.isSkating) return KELO_SKATE_GAIT;
        if (typeof keloSwimState === 'function' && keloSwimState().active) return KELO_SWIM_GAIT;
        return null;
      }
      const v = (state.vehicles || []).find(x => x.id === state.riding);
      const type = v && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      if (type && type.kind === 'scooter') return KELO_VEHICLE_GAIT.scooter;
      if (type && type.kind === 'bike') return KELO_VEHICLE_GAIT.bike;
      return KELO_VEHICLE_GAIT[state.ridingMode] || KELO_VEHICLE_GAIT.land;
    }

// The point `ahead` units along his remaining path, if he can walk to it in a straight line.
// This rounds the corners of the A* path into curves (pure-pursuit steering).
function keloPathAim(px, pz, target, ahead) {
      const pts = (typeof currentPath !== 'undefined' && currentPath.length) ? currentPath : [target];
      let ax = px, az = pz, left = ahead, aim = null;
      for (let i = 0; i < pts.length; i++) {
        const seg = Math.hypot(pts[i].x - ax, pts[i].z - az);
        if (seg >= left) { const k = left / seg; aim = { x: ax + (pts[i].x - ax) * k, z: az + (pts[i].z - az) * k }; break; }
        left -= seg; ax = pts[i].x; az = pts[i].z;
      }
      if (!aim) { const last = pts[pts.length - 1]; aim = { x: last.x, z: last.z }; }
      if (typeof segmentClear === 'function' && !segmentClear(px, pz, aim.x, aim.z, target)) return null;
      return aim;
    }

// Vehicle vs environment: road grip bonus, off-road roughness drag, slope climb/descent, and shoreline/mud drag
function vehicleTerrainFactor(p, heading) {
      if (!state.riding || (state.ridingMode !== 'land' && state.ridingMode !== 'snow')) return 1;
      const v = (state.vehicles || []).find(x => x.id === state.riding);
      const type = v && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      const kind = type ? type.kind : 'land';
      const onRoad = typeof tripOnRoad === 'function' && tripOnRoad(p.x, p.z);
      let grip = 1;
      if (state.ridingMode === 'land') {
        if (onRoad) grip = 1.1;
        else if (kind === 'scooter' || kind === 'bike') grip = 0.78;
        else if (kind === 'excavator' || kind === 'dozer') grip = 0.92;
        else grip = 0.86;
      }
      let slopeMul = 1, wetMul = 1;
      if (typeof getIslandGroundHeight === 'function') {
        const h0 = getIslandGroundHeight(p.x, p.z);
        const waterLvl = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
        if (state.ridingMode === 'land' && h0 < waterLvl + 0.08) wetMul = 0.6;
        const fx = Math.sin(heading || 0) * 0.8, fz = Math.cos(heading || 0) * 0.8;
        const h1 = getIslandGroundHeight(p.x + fx, p.z + fz);
        const slope = (h1 - h0) / 0.8;
        slopeMul = slope > 0 ? Math.max(0.62, 1 - slope * 0.75) : Math.min(1.15, 1 - slope * 0.35);
      }
      return grip * slopeMul * wetMul;
    }

// One frame of moving toward state.targetPos. `dist` is how far away it is. Moves state.botPos,
// sets state.botRotY to his heading, and returns [sx, sz, step]: the direction he moved and how far.
function keloLocomote(dist, dt, t) {
      const m = keloMotion, p = state.botPos;
      const gait = keloGaitNow();
      // A fresh start: he stood still last frame, or was put somewhere new
      const jumped = m.lastX === null || Math.hypot(p.x - m.lastX, p.z - m.lastZ) > 1.5;
      // "Last frame" is the frame keloSmoothRoot saw end, so this holds at any frame rate (dt is capped
      // at 0.1 s, and comparing times made every frame look like a fresh start on a slow computer)
      // With the fixed-step simulation (js/scene.js keloSim) it is simply "did the previous step move him"
      const sim = typeof keloSim !== 'undefined' ? keloSim : null;
      const movedLastFrame = sim ? m.simStep === sim.step - 1 : Number.isFinite(m.frameT) ? m.lastCall === m.frameT : t - m.lastCall <= dt * 1.5 + 0.02;
      if (sim) m.simStep = sim.step;
      if (jumped || !movedLastFrame || m.heading === null) {
        m.speed = 0; m.acc = 0; m.yawRate = 0; m.pivot = false;
        const shown = typeof keloAnim !== 'undefined' && keloAnim.yaw !== null && !state.riding ? keloAnim.yaw : state.botRotY;
        m.heading = Number.isFinite(shown) ? shown : 0;
      }
      m.lastCall = t;
      // Last step was taken back (he stumbled, js/needs.js): he has stopped, and sets off again gently
      if (m.lastStep && Math.hypot(p.x - (m.lastX - m.lastStep[0]), p.z - (m.lastZ - m.lastStep[1])) < 1e-5 && Math.hypot(m.lastStep[0], m.lastStep[1]) > 1e-5) {
        m.speed = 0; m.acc = 0;
      }

      // Climbing into a real cab (js/kelo-cab.js): the vehicle stays where it is, not turning, until he is in the
      // seat (it used to drive off under him while he was still on the steps, taking him along)
      if (state.riding && typeof keloCabBoarding === 'function' && keloCabBoarding()) {
        m.speed = 0; m.acc = 0; m.yawRate = 0; m.pivot = false;
        m.lastX = p.x; m.lastZ = p.z; m.lastStep = [0, 0];
        return [Math.sin(m.heading), Math.cos(m.heading), 0];
      }
      // A planned manoeuvre (js/manoeuvre.js: leaving a bay, turning round, backing in): follow its poses exactly
      if (state.riding && typeof manPose === 'function' && manState.traj) {
        const P = manPose(dt);
        if (P) {
          const x0 = p.x, z0 = p.z;
          p.x = P.x; p.z = P.z; m.heading = P.h; m.speed = P.v; m.yawRate = 0; m.acc = 0;
          const mx = p.x - x0, mz = p.z - z0, moved = Math.hypot(mx, mz);
          m.lastX = p.x; m.lastZ = p.z; m.lastStep = [mx, mz];
          state.botRotY = m.heading;
          // (the trip log follows the manoeuvre too: without it the distance driven in it was written down as one
          // 'biggestJump' of up to 14 u when the path took over again, js/scene.js pathTripTrack)
          if (typeof pathTripTrack === 'function') pathTripTrack(p.x, p.z, state.targetPos);
          return [moved > 1e-9 ? mx / moved : Math.sin(m.heading), moved > 1e-9 ? mz / moved : Math.cos(m.heading), moved];
        }
      }
      // Which way the path wants him to go: a point a little way along it, so corners are rounded
      const [dx, dz] = nextPathDirection(p.x, p.z, state.targetPos, dt);
      let wantX = dx, wantZ = dz;
      const straight = state.riding && (state.ridingMode === 'water' || state.ridingMode === 'air');
      if (!straight) {
        const look = gait && gait.lookahead ? gait.lookahead : KELO_GAIT.lookahead;
        const aim = keloPathAim(p.x, p.z, state.targetPos, Math.min(look, dist));
        if (aim) {
          const ax = aim.x - p.x, az = aim.z - p.z, al = Math.hypot(ax, az);
          if (al > 0.05) { wantX = ax / al; wantZ = az / al; }
        }
        m.aim = aim;
      }
      // Looking ahead: if where he will be in a moment is too close to something solid, ease away from it
      // (not in the last few units: there he brakes onto the spot, often right beside a wall)
      if (!straight && typeof worldObstacles !== 'undefined' && m.speed > 0.8 && dist > 4) {
        const ahead = Math.min(2.2, m.speed * 0.32);
        const fx = p.x + Math.sin(m.heading) * ahead, fz = p.z + Math.cos(m.heading) * ahead;
        const goal = walkGoalFor(state.targetPos);
        for (const o of worldObstacles) {
          if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, state.targetPos)) continue;
          // Not the thing he is walking up to (a building whose door is his goal)
          if (obstacleProbe(o, goal.x, goal.z).d < KELO_RADIUS + 0.4) continue;
          // Distance from its edge (boxes and circles alike, js/scene.js obstacleProbe)
          const P = obstacleProbe(o, fx, fz), gap = P.d - KELO_RADIUS - 0.25;
          if (gap < 0.5) {
            const push = Math.min(0.85, (0.5 - gap) / 0.8) * 0.75;
            wantX += P.nx * push; wantZ += P.nz * push;
          }
        }
        // Never let repulsion reverse direction away from the path (prevents stop-and-jitter pivot loops)
        if (wantX * dx + wantZ * dz < 0.15) { wantX = dx; wantZ = dz; }
        const l = Math.hypot(wantX, wantZ) || 1; wantX /= l; wantZ /= l;
      }
      m.desiredYaw = Math.atan2(wantX, wantZ);
      const err = keloMotionWrap(m.desiredYaw - m.heading);
      m.yawError = err;
      // Driving rules for a land vehicle (js/driving.js): turning circle, three-point turns, waiting
      const drv = state.riding && typeof drvStep === 'function' ? drvStep(m, err, p, dist, dt) : null;

      // Turning on the spot for a big change of direction (on foot, or a hovering aircraft)
      const canPivot = !gait || gait.pivot;
      if (canPivot && !m.pivot && Math.abs(err) > KELO_GAIT.pivotAngle && m.speed < 0.8) m.pivot = true;
      if (m.pivot && Math.abs(err) < KELO_GAIT.resumeAngle) m.pivot = false;

      // Turn: the rate eases in and out (no instant snaps), and is capped
      let maxRate = gait ? gait.turnRate : (m.pivot ? KELO_GAIT.pivotRate : KELO_GAIT.turnRate);
      if (drv && drv.rateCap !== undefined) maxRate = Math.min(maxRate, drv.rateCap);
      // (an articulated rig may steer away from the way it wants to go, to swing wide: drv.steerErr, js/driving.js)
      const steer = drv && drv.steerErr !== undefined ? drv.steerErr : err;
      const wantRate = Math.max(-maxRate, Math.min(maxRate, steer * (gait ? 2.5 : 6)));
      const dRate = wantRate - m.yawRate, maxD = KELO_GAIT.turnAccel * (gait ? 0.4 : 1) * dt;
      m.yawRate += Math.max(-maxD, Math.min(maxD, dRate));
      // Never swing past the way he wants to face
      let turn = m.yawRate * dt;
      if (Math.abs(turn) > Math.abs(steer) && Math.sign(turn) === Math.sign(steer)) { turn = steer; m.yawRate = steer / Math.max(dt, 1e-3) * 0.5; }
      m.heading = keloMotionWrap(m.heading + turn);

      // Speed: cruise (longer strides on long trips), slower when facing away from the path, and
      // braking early enough to stop right at the target
      const skating = !state.riding && Boolean(state.isSkating);
      const factor = (state.ridingSpeed || 1) * (!skating && typeof snowWalkFactor === 'function' ? snowWalkFactor(p) : 1) * vehicleTerrainFactor(p, m.heading);
      const cruise = (0.082 + 0.058 * smoothstep((dist - 8) / 8)) * 60 * factor;
      const facing = Math.max(0, Math.cos(err));
      const accel = (gait ? gait.accel : KELO_GAIT.accel) * Math.sqrt(factor);
      const decel = (gait ? gait.decel : KELO_GAIT.decel) * Math.sqrt(factor);
      // Braking for where he really stops: the door or edge of a building whose middle is the target
      const goal = walkGoalFor(state.targetPos), goalOff = Math.hypot(goal.x - state.targetPos.x, goal.z - state.targetPos.z);
      const arriveR = goalOff > 0.01 ? 0.16 : (typeof arrivalRadius === 'function' ? arrivalRadius(state.targetPos) : 0.16);
      const brakeDist = Math.max(0, (goalOff > 0.01 ? Math.hypot(goal.x - p.x, goal.z - p.z) : dist) - arriveR);
      const stopSpeed = Math.sqrt(2 * decel * (skating ? 0.85 : 0.8) * brakeDist);
      let want = m.pivot ? 0 : Math.min(cruise * (skating ? Math.max(0.35, facing) : facing * facing), stopSpeed);
      if (!m.pivot && brakeDist > 0) want = Math.max(want, Math.min(0.2, cruise) * facing);  // creep the last bit
      if (drv) {
        if (drv.rev) want = Math.min(cruise * 0.35, Math.max(0.3, stopSpeed));
        else if (drv.creep) want = Math.max(want, Math.min(drv.creep, cruise));
        if (drv.hold) want = 0;
      }

      // Push-and-glide cadence on ice: alternate strong blade push-offs with low-friction coasting
      let wantAcc = Math.max(-decel, Math.min(accel, (want - m.speed) * 5));
      if (skating) {
        const braking = stopSpeed < cruise * 0.92 || brakeDist < 2.2;
        if (!braking && want > 0.4) {
          m.skatePhase = (m.skatePhase + dt * (1.25 + m.speed * 0.16)) % 2;
          const sub = m.skatePhase % 1;
          m.skateFoot = m.skatePhase < 1 ? 'L' : 'R';
          // 0..0.40 is the push-off stroke; 0.40..1.0 is the low-friction glide
          m.skatePush = sub < 0.4 ? Math.sin((sub / 0.4) * Math.PI) : 0;
          if (m.skatePush > 0.05) {
            wantAcc = Math.max(-decel, Math.min(accel * (0.7 + 0.65 * m.skatePush), (want * 1.08 - m.speed) * 4.5));
          } else {
            // Coasting glide: minimal ice drag preserves momentum between pushes
            wantAcc = -KELO_SKATE_GAIT.glideDrag * m.speed;
          }
        } else {
          m.skatePush = Math.max(0, m.skatePush - dt * 4);
        }
        const targetBank = Math.max(-0.22, Math.min(0.22, m.yawRate * m.speed * KELO_SKATE_GAIT.bank));
        m.bank = m.bank + (targetBank - m.bank) * (1 - Math.exp(-8 * dt));
      } else {
        m.skatePush = 0;
      }

      // Build up acceleration gradually (jerk-limited) when speeding up. Braking for the target uses
      // the deceleration that stops him exactly there (v² / 2d), so he never arrives still moving fast.
      if (!m.pivot && stopSpeed < cruise * facing * facing && m.speed > want * 0.9 && brakeDist > 0.01) {
        wantAcc = Math.min(wantAcc, -Math.min(decel * (skating ? 1.2 : 1.5), m.speed * m.speed / (2 * brakeDist)));
      }
      const jerk = wantAcc < m.acc ? KELO_GAIT.jerk * 3 : KELO_GAIT.jerk;
      m.acc += Math.max(-jerk * dt, Math.min(jerk * dt, wantAcc - m.acc));
      m.speed = Math.max(0, m.speed + m.acc * dt);
      if (m.speed > want && m.acc > 0 && !skating) m.acc = 0;
      if (want === 0 && m.speed < 0.05) { m.speed = 0; m.acc = Math.min(0, m.acc); }

      let sx = Math.sin(m.heading), sz = Math.cos(m.heading);
      if (drv && drv.rev) { sx = -sx; sz = -sz; }
      const step = Math.min(dist, m.speed * dt);
      // Swept: a fast vehicle moves in pieces no longer than KELO_SUBSTEP, each checked against the
      // obstacles, so nothing slips through a thin wall between one step and the next
      const x0 = p.x, z0 = p.z, pieces = Math.max(1, Math.ceil(step / KELO_SUBSTEP)), piece = step / pieces;
      const obstacles = typeof worldObstacles !== 'undefined' ? worldObstacles : [];
      // (flying: buildings, trees and walls are below him, js/flight.js keeps the height over them)
      const aloft = typeof flyAloft === 'function' && flyAloft();
      for (let k = 0; k < pieces; k++) {
        // Brushing past something solid: slide along its edge rather than being shoved back out
        if (!aloft) for (const o of obstacles) {
          if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, state.targetPos)) continue;
          const P = obstacleProbe(o, p.x + sx * piece, p.z + sz * piece);
          if (P.d < KELO_RADIUS + 0.02) {
            const ux = P.nx, uz = P.nz, inward = sx * ux + sz * uz;
            if (inward < 0) { sx -= inward * ux; sz -= inward * uz; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; }
          }
        }
        if (drv && drvBlockedMove(p, p.x + sx * piece, p.z + sz * piece, sx, sz)) { m.speed *= 0.25; m.acc = Math.min(0, m.acc); break; }
        p.x += sx * piece;
        p.z += sz * piece;
        if (!aloft) pushOutOfObstacles(p, state.targetPos);
      }
      const mx = p.x - x0, mz = p.z - z0, moved = Math.hypot(mx, mz);
      if (moved > 1e-9) { sx = mx / moved; sz = mz / moved; }
      if (step > 0.02 && moved < step * 0.25) { m.speed *= 0.4; m.acc = Math.min(0, m.acc); }
      m.lastX = p.x; m.lastZ = p.z;
      m.lastStep = [mx, mz];
      state.botRotY = m.heading;
      return [sx, sz, moved];
    }
const KELO_SUBSTEP = 0.12;

// The walk cycle (animations.js) and the camera read his real speed from here while he moves
function keloMotionSpeed(t) {
      const m = keloMotion, now = typeof keloAnim !== 'undefined' ? keloAnim.lastT : null;
      return t - m.lastCall < 0.2 || m.lastCall === now || m.lastCall === m.frameT ? m.speed : 0;
    }

// --- No popping ---------------------------------------------------------------------------------
// Called at the very end of finishKeloPose() with keloGroup already placed. A sudden jump of his
// body (more than a step's worth in one frame, less than 4 units) is absorbed into a correction
// that fades over about a third of a second, so sitting, standing, climbing in and out of seats and
// collapsing all slide smoothly. Steady motion (walking, terrain, an aircraft climbing) is untouched.
// Riding an elevator car (js/basements.js tripRide) his height follows the car exactly: that is
// steady motion, however fast it looks in one slow frame, never a pop to smooth over
function keloOnMovingPlatform() {
      return typeof indoorTrip !== 'undefined' && Boolean(indoorTrip.ride || indoorTrip.rideTail > 0 || (typeof laTrip !== 'undefined' && laTrip.kuber));
    }

function keloSmoothRoot(dt) {
      // The end of a frame: keloLocomote compares with this to know whether he was moving just now
      keloMotion.frameT = typeof keloAnim !== 'undefined' ? keloAnim.lastT : null;
      if (!keloGroup) return;
      const r = keloMotion.root, P = keloGroup.position;
      if (!r.prev) { r.prev = P.clone(); r.corr = new THREE.Vector3(); return; }
      const dx = P.x - r.prev.x, dy = P.y - r.prev.y, dz = P.z - r.prev.z;
      // (in a cab with anchors js/kelo-cab.js puts him on the seat or the climb path every frame: that is where he
      // is. Live, the driving code moved the snowmobile 1.5 m in each of two frames; eased after it as a pop of his
      // own, his hips were 149-286 cm off the seat for 130 frames)
      const platform = keloOnMovingPlatform();
      if (platform && !indoorTrip.ride) indoorTrip.rideTail--;
      const riding = platform || Boolean(state.riding && typeof keloCabRiding === 'function' && keloCabRiding());
      const flat = Math.hypot(dx, dz), all = Math.hypot(flat, dy);
      const speed = Math.max(keloMotion.speed, state.riding ? 30 : 9);
      const stepOk = speed * dt * 1.6 + 0.03;
      r.prev.copy(P);
      if (all > 4 || riding) {
        r.corr.set(0, 0, 0);             // a real teleport or moving platform/train: snap cleanly with zero drift
        if (r.vel) r.vel.set(0, 0, 0);
      } else if (flat > stepOk || Math.abs(dy) > 0.06 + flat * 1.5) {
        r.corr.x -= flat > stepOk ? dx : 0;
        r.corr.z -= flat > stepOk ? dz : 0;
        r.corr.y -= dy;
      }
      // Ease the leftover offset out on a critically damped spring: it starts gently and lands
      // softly, instead of leaping off at full speed (exact for any frame time)
      if (!r.vel) r.vel = new THREE.Vector3();
      if (all > 4) r.vel.set(0, 0, 0);
      const w = 15, e = Math.exp(-w * dt);
      ['x', 'y', 'z'].forEach(ax => {
        const tmp = (r.vel[ax] + w * r.corr[ax]) * dt;
        r.corr[ax] = (r.corr[ax] + tmp) * e;
        r.vel[ax] = (r.vel[ax] - w * tmp) * e;
      });
      if (r.corr.lengthSq() < 1e-8 && r.vel.lengthSq() < 1e-6) { r.corr.set(0, 0, 0); r.vel.set(0, 0, 0); }
      P.add(r.corr);
    }

// --- Vehicles: lean into turns ------------------------------------------------------------------
// Called by updateVehicles() (js/vehicles.js) while he rides. Rolls the vehicle about its own
// forward axis (+x) and returns the lean, so his seat and his body can lean with it.
function keloVehicleBank(mesh, dt) {
      const m = keloMotion;
      const moving = keloMotionSpeed(keloAnim.lastT || 0) > 0;
      const gait = keloGaitNow() || KELO_VEHICLE_GAIT.land;
      const speed = moving ? m.speed : 0, yawRate = moving ? m.yawRate : 0;
      // A left turn (heading increasing) leans to the left
      const want = Math.max(-0.2, Math.min(0.2, -yawRate * speed * gait.bank));
      m.bank = dampTo(m.bank, want, 4, dt);
      if (Math.abs(m.bank) < 1e-4) m.bank = 0;
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = m.bank;
      return m.bank;
    }
