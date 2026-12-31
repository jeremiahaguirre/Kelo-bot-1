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
  // (on four wheels or tracks: out of the turn and hardly at all, for the whole of it is turned, its wheels too. It leaned in like a
  // bicycle, up to 11 degrees: the pickup's inner tyres 16 cm in the ground, its flank in the edge of the hangar's apron)
  land: { turnRate: 2.1, accel: 3.2, decel: 5.0, bank: -0.004, most: 0.02, pivot: false },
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
  back: false,         // walking backwards (js/pushroute.js)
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
      if (typeof segmentClear === 'function' && (!segmentClear(px, pz, aim.x, aim.z, target) || (typeof digsCross === 'function' && digsCross(px, pz, aim.x, aim.z, target)))) return null;
      return aim;
    }

// How far a ridden vehicle found inside something solid comes out of it in one step (units; 3 a second). keloEaseOut: p was put
// outside from (x, z); it goes only `most` of that way now, and the rest in the steps after, also when it is not driving
// on (its way may have been given up in there)
const KELO_EASE_OUT = 0.05;
let keloEasing = null;
function keloEaseOut(p, x, z, most) {
      const d = Math.hypot(p.x - x, p.z - z);
      if (d <= most) return false;
      p.x = x + (p.x - x) * most / d; p.z = z + (p.z - z) * most / d;
      keloEasing = state.riding;
      return true;
    }
if (typeof keloEveryStep === 'function') keloEveryStep(() => {
  if (!keloEasing) return;
  if (keloEasing !== state.riding || keloSim.walking || (typeof manState !== 'undefined' && manState.traj)) { if (keloEasing !== state.riding) keloEasing = null; return; }
  const p = state.botPos, x = p.x, z = p.z;
  pushOutOfObstacles(p, state.targetPos);
  if (!keloEaseOut(p, x, z, KELO_EASE_OUT)) keloEasing = null;
  state.targetPos = { x: p.x, z: p.z };
});

// Vehicle vs environment: road grip bonus, off-road roughness drag, slope climb/descent, and shoreline/mud drag
function vehicleTerrainFactor(p, heading) {
      if (!state.riding || (state.ridingMode !== 'land' && state.ridingMode !== 'snow')) return 1;
      const v = (state.vehicles || []).find(x => x.id === state.riding);
      const type = v && typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
      const kind = type ? type.kind : 'land';
      const onRoad = typeof tripOnRoad === 'function' && tripOnRoad(p.x, p.z);
      let grip = 1;
      if (state.ridingMode === 'land') {
        // Field implement speeds already specify the off-road working pace.
        // Slopes and wet ground still affect the vehicle below.
        if (typeof farmImplState !== 'undefined' && farmImplState.strip && farmImplState.strip.vehicle === state.riding) grip = 1;
        else if (onRoad) grip = 1.1;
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
      // Pushing a barrow, compactor or roller: a way with room for the tool, backing out where he can't turn (js/pushroute.js)
      m.back = false;
      const drilled = typeof quarryDrillStep === 'function' ? quarryDrillStep(m, p, dt) : null;   // (at the rock drill's levers: js/quarrydrill.js)
      if (drilled) return drilled;
      const pushed = typeof pushRouteStep === 'function' ? pushRouteStep(m, p, dt) : null;
      if (pushed) return pushed;
      // Which way the path wants him to go: a point a little way along it, so corners are rounded
      const slow = typeof pathSlow !== 'undefined' ? pathSlow : null; let dir;
      if (slow) slow.may = !state.riding;
      try { dir = nextPathDirection(p.x, p.z, state.targetPos, dt); } finally { if (slow) slow.may = false; }
      const [dx, dz] = dir;
      // (his way is looked for over a few frames, js/scene.js pathSoon: he comes to a stand in the way he was going, never into anything)
      if (slow && dir === PATH_STAND) {
        const v = Math.max(0, m.speed - KELO_GAIT.decel * dt), to = { x: p.x + Math.sin(m.heading) * v * dt, z: p.z + Math.cos(m.heading) * v * dt }, go = v > 0.05 && !pointBlocked(to.x, to.z, state.targetPos);
        m.speed = go ? v : 0; m.acc = 0; const was = { x: p.x, z: p.z }; if (go) { p.x = to.x; p.z = to.z; }
        // (and turns to where he wants to go meanwhile, as he would to set off: no standing stiff)
        const gx = state.targetPos.x - p.x, gz = state.targetPos.z - p.z, err = !go && Math.hypot(gx, gz) > 2 ? keloMotionWrap(Math.atan2(gx, gz) - m.heading) : 0, cap = typeof pushTurnCap === 'function' && pushTurnCap() || KELO_GAIT.pivotRate;
        const rate = Math.max(-cap, Math.min(cap, err * 6)), most = KELO_GAIT.turnAccel * dt; m.yawRate += Math.max(-most, Math.min(most, rate - m.yawRate)); if (go) m.yawRate = 0;
        const turn = m.yawRate * dt; if (Math.abs(turn) > Math.abs(err)) m.yawRate = 0; m.heading = keloMotionWrap(m.heading + (Math.abs(turn) > Math.abs(err) ? err : turn));
        m.lastX = p.x; m.lastZ = p.z; m.lastStep = [p.x - was.x, p.z - was.z];
        return [Math.sin(m.heading), Math.cos(m.heading), go ? v * dt : 0];
      }
      // (his way is only being looked for, js/driving.js drvAskAhead: he stands and does not steer by the stand-in for it)
      if (state.riding && typeof manState !== 'undefined' && manState.traj && manState.traj.ahead) {
        m.speed = 0; m.acc = 0; m.yawRate = 0; m.lastX = p.x; m.lastZ = p.z; m.lastStep = [0, 0];
        return [Math.sin(m.heading), Math.cos(m.heading), 0];
      }
      let wantX = dx, wantZ = dz;
      // (on a way his own body found, js/findaway.js wayBody, he keeps as near to things as that way does: with all his room he was held between two of them)
      const onBodyWay = !state.riding && typeof walkSqueezeTo !== 'undefined' && Boolean(walkSqueezeTo && walkSqueezeTo.body);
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
      if (!straight && typeof worldObstacles !== 'undefined' && m.speed > 0.8 && dist > 4 && !onBodyWay) {
        const ahead = Math.min(2.2, m.speed * 0.32);
        const fx = p.x + Math.sin(m.heading) * ahead, fz = p.z + Math.cos(m.heading) * ahead;
        const goal = walkGoalFor(state.targetPos);
        // (what he carries sticks out further than he does: round a corner at a run a bag of feed went 9 cm into the barn's wall)
        const wide = Math.max(KELO_RADIUS + 0.25, typeof pathLoadNeed === 'function' ? pathLoadNeed() : 0);
        const things = typeof obstaclesNear === 'function' ? obstaclesNear(fx, fz) : worldObstacles, cows = !state.riding && typeof farm2CowsAt === 'function' ? farm2CowsAt(fx, fz, 4) : null;   // (a cow that stands in his way: round her, no way is planned by where they stand)
        for (const o of cows ? things.concat(cows) : things) {
          if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, state.targetPos) || typeof walkRoomUnder === 'function' && walkRoomUnder(o)) continue;
          // Not the thing he is walking up to (a building whose door is his goal)
          if (obstacleProbe(o, goal.x, goal.z).d < KELO_RADIUS + 0.4) continue;
          // Distance from its edge (boxes and circles alike, js/scene.js obstacleProbe)
          const P = obstacleProbe(o, fx, fz), gap = P.d - wide;
          if (gap < 0.5) {
            const push = Math.min(0.85, (0.5 - gap) / 0.8) * 0.75;
            wantX += P.nx * push; wantZ += P.nz * push;
            // (a cow right before him: pushed straight back he went on straight into her. To the side she stands less on)
            if (o.cow && P.nx * dx + P.nz * dz < -0.3) { const side = dx * (o.cow.z - p.z) - dz * (o.cow.x - p.x) > 0 ? 1 : -1; wantX += dz * side * push; wantZ -= dx * side * push; }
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
      if (!gait && typeof pushTurnCap === 'function' && pushTurnCap()) maxRate = Math.min(maxRate, pushTurnCap());   // (a barrow or roller in his hands, js/pushtools.js)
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
      const factor = (state.ridingSpeed || 1) * (!skating && typeof snowWalkFactor === 'function' ? snowWalkFactor(p) : 1) * (typeof companionWaitPace === 'function' ? companionWaitPace(p, m.heading) : 1) * vehicleTerrainFactor(p, m.heading);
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
      if (state.riding && !(drv && drv.rev) && typeof manApproach === 'function') want = Math.min(want, manApproach(p));   // (slower on the way to a sharp corner)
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
      // (the small circles of drawn things are for his planner: the things themselves stop him, js/solid.js)
      // (only what this step can come to: every piece of it asked all 505 of them, three times over)
      const reach = step + 1.6, obstacles = (typeof obstaclesNear === 'function' ? obstaclesNear(x0, z0) : typeof worldObstacles !== 'undefined' ? worldObstacles : []).filter(o => { if (o.drawn || typeof walkRoomUnder === 'function' && walkRoomUnder(o)) return false; const r = reach + (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : Math.max(0, o.r || 0)); return Math.abs(o.x - x0) < r && Math.abs(o.z - z0) < r; });
      // (flying: buildings, trees and walls are below him, js/flight.js keeps the height over them)
      const aloft = typeof flyAloft === 'function' && flyAloft();
      for (let k = 0; k < pieces; k++) {
        // Brushing past something solid: slide along its edge rather than being shoved back out
        if (!aloft) for (const o of obstacles) {
          if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, state.targetPos)) continue;
          const P = obstacleProbe(o, p.x + sx * piece, p.z + sz * piece);
          if (P.d < (onBodyWay ? SQUEEZE_RADIUS : KELO_RADIUS) + 0.02) {
            const ux = P.nx, uz = P.nz, inward = sx * ux + sz * uz;
            if (inward < 0) { sx -= inward * ux; sz -= inward * uz; const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; }
          }
        }
        if (drv && drvBlockedMove(p, p.x + sx * piece, p.z + sz * piece, sx, sz)) { m.speed *= 0.25; m.acc = Math.min(0, m.acc); break; }
        p.x += sx * piece;
        p.z += sz * piece;
        const qx = p.x, qz = p.z;
        if (!aloft) pushOutOfObstacles(p, state.targetPos, obstacles);
        // (a vehicle that finds itself inside something, a thing set down where it stands, comes out of it a little each
        // step: put outside at once it jumped 2.4 u in one frame, BUG-138. Never less than it moved in)
        if (state.riding) keloEaseOut(p, qx, qz, piece + KELO_EASE_OUT);
      }
      // (he stood within something he was working on, and it is solid to him again now that he goes elsewhere: he walks
      // out of it over a few steps, not in one frame)
      const shoved = Math.hypot(p.x - x0, p.z - z0), most = step + 2.5 * dt;
      if (!drv && !state.riding && shoved > most && shoved < 1.5) { p.x = x0 + (p.x - x0) * most / shoved; p.z = z0 + (p.z - z0) * most / shoved; }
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
// (indoorTrip.carries: so on the roller coaster, js/lacoast.js: from 15 u/s on he was eased after it, 1.3 m behind his seat)
function keloOnMovingPlatform() {
      return typeof indoorTrip !== 'undefined' && Boolean(indoorTrip.ride || indoorTrip.rideTail > 0 || indoorTrip.carries || (typeof laTrip !== 'undefined' && laTrip.kuber));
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
      // (on the ladder, js/solarwork.js, he is where his rung is: in a slow frame a step up counted as a pop, and his feet
      // came off the rungs while it was eased out)
      const riding = platform || (typeof solarStand === 'function' && Boolean(solarStand())) || Boolean(state.riding && typeof keloCabRiding === 'function' && keloCabRiding());
      const flat = Math.hypot(dx, dz), all = Math.hypot(flat, dy);
      const speed = Math.max(keloMotion.speed, state.riding ? 30 : 9);
      const stepOk = speed * dt * 1.6 + 0.03;
      r.prev.copy(P);
      if (all > 4 || riding) {
        r.corr.set(0, 0, 0);             // a real teleport or moving platform/train: snap cleanly with zero drift
        if (r.vel) r.vel.set(0, 0, 0);
      } else if (keloJump.on) {
        // a jump is a real arc and a real dip, every frame of it (js/motion.js keloJumpLayer): nothing to smooth over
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
      // A left turn (heading increasing) leans to the left, on two wheels
      const most = gait.most || 0.2, want = Math.max(-most, Math.min(most, -yawRate * speed * gait.bank));
      m.bank = dampTo(m.bank, want, 4, dt);
      if (Math.abs(m.bank) < 1e-4) m.bank = 0;
      mesh.rotation.order = 'YXZ';
      mesh.rotation.x = m.bank;
      return m.bank;
    }

// --- A real jump ----------------------------------------------------------------------------------
// Kelo bends his knees and swings his arms back (crouch), pushes off (his hips rise as his legs straighten and
// his arms swing forward), flies a ballistic arc (gravity 9.81 m/s²), touches down with straight legs on the
// drawn ground where he lands, and gives at the knees (absorb). Real human numbers: a hop of up to 1.5 m with
// his hips 25-45 cm above where they stand at the top. Used to hop a curb, a low obstacle or a small gap on a
// route (js/latrip.js laWalk points marked `jump`) and when asked in chat ("jump").
// While he jumps keloClipHolds() is true, so the walkers (js/scene.js keloWalkStep, js/basements.js
// updateIndoorTrip) leave his position to this code; keloJumpLayer() moves it every frame from js/kelo-clips.js.
const KELO_JUMP = {
  g: 9.81,          // m/s²
  crouch: 0.22,     // s: bending down, arms back
  push: 0.13,       // s: legs straightening, feet still on the ground
  absorb: 0.15,     // s: down into the knees after touchdown
  rise: 0.2,        // s: back up to standing
  settle: 0.22,     // s: arms back to his sides
  dip: 0.12,        // m: how far his hips go down to push off
  maxLen: 1.5,      // m: the longest hop
  apexMin: 0.25,    // m: his hips above the higher end, a hop in place or a short one
  apexMax: 0.45     // m: ...and the long one
};
const keloJump = { on: false, plan: null, t: 0, src: null, done: null, last: null };

// The whole jump from a standing spot to a standing spot (units; 1.6 a metre). Pure: the tests check the numbers.
function keloJumpPlan(from, to) {
      const U = typeof SITE !== 'undefined' && SITE.unitsPerMetre ? SITE.unitsPerMetre : 1.6, J = KELO_JUMP;
      const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz) / U;
      const y0 = (from.y || 0) / U, y1 = (to.y || 0) / U;
      const apex = Math.max(y0, y1) + Math.min(J.apexMax, J.apexMin + 0.12 * len);
      const vy = Math.sqrt(2 * J.g * (apex - y0));
      const T = (vy + Math.sqrt(Math.max(0, vy * vy - 2 * J.g * (y1 - y0)))) / J.g;
      const vEnd = vy - J.g * T;   // m/s, downwards at touchdown
      // the hips travel on through the push and the absorb too (from rest and back to rest, evenly)
      const vx = len / (J.push / 2 + T + J.absorb / 2);
      const absorbDip = Math.max(0.09, Math.abs(vEnd) * J.absorb / 3);
      const t1 = J.crouch, t2 = t1 + J.push, t3 = t2 + T, t4 = t3 + J.absorb, t5 = t4 + J.rise, t6 = t5 + J.settle;
      return { U, from: { x: from.x, y: from.y || 0, z: from.z }, to: { x: to.x, y: to.y || 0, z: to.z }, len, apex, vy, vEnd, T, vx, absorbDip,
        dirX: len > 1e-6 ? dx / (len * U) : 0, dirZ: len > 1e-6 ? dz / (len * U) : 0, t1, t2, t3, t4, t5, t6 };
    }

// Cubic Hermite: from p0 with slope m0 to p1 with slope m1 over d seconds, at time t
function keloHermite(p0, m0, p1, m1, d, t) {
      const u = Math.max(0, Math.min(1, t / d)), u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * d * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * d * m1;
    }

// Where his feet-level root is at time t (units), how far his hips are bent down (metres) and the phase
function keloJumpAt(P, t) {
      const J = KELO_JUMP, U = P.U, y0 = P.from.y / U, y1 = P.to.y / U;
      const sPush = P.vx * J.push / 2, sFly = P.vx * P.T;   // metres along the jump at take-off and touchdown
      let s, y, dip, phase, air = false;
      if (t < P.t1) {
        const k = t / J.crouch, e = k * k * (3 - 2 * k);
        s = 0; y = y0; dip = J.dip * e; phase = 'crouch';
      } else if (t < P.t2) {
        const u = t - P.t1;
        s = P.vx * u * u / (2 * J.push); y = y0;
        dip = -keloHermite(-J.dip, 0, 0, P.vy, J.push, u); phase = 'push';
      } else if (t < P.t3) {
        const u = t - P.t2;
        s = sPush + P.vx * u; y = y0 + P.vy * u - J.g * u * u / 2; dip = 0; phase = 'flight'; air = true;
      } else if (t < P.t4) {
        const u = t - P.t3;
        s = sPush + sFly + P.vx * (u - u * u / (2 * J.absorb)); y = y1;
        dip = -keloHermite(0, P.vEnd, -P.absorbDip, 0, J.absorb, u); phase = 'absorb';
      } else if (t < P.t5) {
        const k = (t - P.t4) / J.rise, e = k * k * (3 - 2 * k);
        s = P.len; y = y1; dip = P.absorbDip * (1 - e); phase = 'rise';
      } else {
        s = P.len; y = y1; dip = 0; phase = t < P.t6 ? 'settle' : 'done';
      }
      s = Math.min(s, P.len);
      return { x: P.from.x + P.dirX * s * U, z: P.from.z + P.dirZ * s * U, y: y * U, dip: Math.max(0, dip) * U, phase, air };
    }

// Where his feet are along the jump, ahead (+) or behind (-) his root, in units. On the ground they stay where they
// stand: in the push his hips travel on over them (so they end up behind him as he leaves the ground), and in the
// absorb his hips come on over the spot where they touched down (so they land that far ahead of him). In the air
// his legs swing through from behind to ahead. The pose (js/kelo-clips.js keloJumpPose) angles his legs to put
// them there, so nothing jumps when the IK lets go at take-off or takes hold again (live: 16-17 cm in a frame).
function keloJumpFootAhead(P, t) {
      const J = KELO_JUMP, sPush = P.vx * J.push / 2, dLand = P.vx * J.absorb / 2;
      let d = 0;
      if (t < P.t1) d = 0;
      else if (t < P.t2) { const u = t - P.t1; d = -P.vx * u * u / (2 * J.push); }
      else if (t < P.t3) { const k = (t - P.t2) / Math.max(1e-6, P.T), e = k * k * (3 - 2 * k); d = -sPush + (sPush + dLand) * e; }
      else if (t < P.t4) { const u = t - P.t3; d = dLand - P.vx * (u - u * u / (2 * J.absorb)); }
      return Math.max(-0.5, Math.min(0.5, d)) * P.U;
    }

function keloJumpBusy() { return keloJump.on; }
function keloJumpAirborne() { return keloJump.on && Boolean(keloJump.last && keloJump.last.air); }
// (keloJump.last is null until he starts to crouch)

// Whose position the jump moves: his LA/indoor walk's, or his own at home
function keloJumpSource() {
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active && indoorTrip.pos) {
        return { pos: indoorTrip.pos, y: () => indoorTrip.pos.y, yaw: () => indoorTrip.rotY || 0, setYaw: a => { indoorTrip.rotY = a; }, trip: true };
      }
      return { pos: state.botPos, y: () => (typeof keloFloorAt === 'function' ? keloFloorAt(state.botPos.x, state.botPos.z) : 0),
        yaw: () => state.botRotY || 0, setYaw: a => { state.botRotY = a; }, trip: false };
    }

// Jump from where he stands to `to` ({ x, z, y }: y the drawn ground there; left out, the ground under it). Resolves
// true once he stands again (false: he is riding, sitting or already in the air)
function keloJumpTo(to, opts = {}) {
      if (keloJump.on || state.riding || state.isSleeping) return Promise.resolve(false);
      // (not out of a seat, a bed or a job's pose: those end with their own clip first, js/kelo-clips.js)
      if (typeof keloClip !== 'undefined' && keloClip.cur) return Promise.resolve(false);
      const src = keloJumpSource(), p = src.pos;
      // (at home only from a plain stand: a pose the scene holds him in, sitting on the shore stones or crouched at the
      // meadow, places his body every frame. Live, a jump from 'sit_shore' drew him 18 cm off the arc)
      if (!src.trip && state.microPose && state.microPose !== 'normal') return Promise.resolve(false);
      const from = { x: p.x, z: p.z, y: src.y() };
      const land = { x: to ? to.x : p.x, z: to ? to.z : p.z, y: 0 };
      land.y = to && Number.isFinite(to.y) ? to.y : src.trip ? from.y : (typeof keloFloorAt === 'function' ? keloFloorAt(land.x, land.z) : from.y);
      const P = keloJumpPlan(from, land);
      if (P.len > KELO_JUMP.maxLen + 1e-6 || Math.abs(land.y - from.y) / P.U > 0.5) return Promise.resolve(false);
      if (P.len > 0.05) src.setYaw(Math.atan2(P.dirX, P.dirZ));
      // (he crouches from a stand: a step he is still finishing, js/animations.js's settle step, ends first)
      return new Promise(resolve => {
        Object.assign(keloJump, { on: true, plan: P, t: 0, src, done: resolve, last: null, wait: 1.5, waited: 0, why: opts.why || '' });
      });
    }

// May he jump right now, when asked? In LA when he is on foot (not in a Kuber, a lift or a train); at home when free
function keloJumpCanNow() {
      if (keloJump.on || state.riding || state.isSleeping) return false;
      if (typeof laTrip !== 'undefined' && laTrip.phase !== 'home') {
        return laTrip.phase === 'la' && !laTrip.kuber && typeof indoorTrip !== 'undefined' && indoorTrip.active && !indoorTrip.ride;
      }
      return typeof keloIsFree !== 'function' || keloIsFree();
    }

// Asked in chat: a hop forward if the spot a metre ahead is clear ground he may stand on, else straight up
function keloJumpAsk(clear) {
      const src = keloJumpSource(), p = src.pos, yaw = src.yaw(), U = typeof SITE !== 'undefined' && SITE.unitsPerMetre ? SITE.unitsPerMetre : 1.6;
      const ahead = { x: p.x + Math.sin(yaw) * U, z: p.z + Math.cos(yaw) * U };
      const ok = typeof clear === 'function' ? clear(ahead.x, ahead.z) : keloJumpClear(ahead.x, ahead.z, src);
      return keloJumpTo(ok ? ahead : null, { why: 'asked' });
    }

// Can he land there? In LA: a sidewalk or a crosswalk's paint (never the road); at home: no obstacle, no water
function keloJumpClear(x, z, src) {
      if (src.trip) {
        if (typeof laWorld !== 'undefined' && laWorld && laWorld.walkMap && typeof laWalkKind === 'function' && typeof laTrip !== 'undefined' && laTrip.phase === 'la') {
          const L = typeof LA_ORIGIN !== 'undefined' ? LA_ORIGIN : { x: 0, z: 0 };
          const k = laWalkKind(laWorld, x - L.x, z - L.z);
          return k === 1 || k === 2;
        }
        return false;   // indoors: straight up only
      }
      if (typeof worldObstacles !== 'undefined' && typeof obstacleProbe === 'function') {
        // (where he lands and halfway there: a thin wall or a fence between is in the way too)
        const pad = (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.35) + 0.05, mx = (src.pos.x + x) / 2, mz = (src.pos.z + z) / 2;
        for (const o of worldObstacles) if (obstacleProbe(o, x, z).d < pad || obstacleProbe(o, mx, mz).d < pad) return false;
      }
      if (typeof WATER_LEVEL === 'number' && typeof keloFloorAt === 'function' && keloFloorAt(x, z) < WATER_LEVEL + 0.05) return false;
      return true;
    }

// Every frame, from keloClipLayer (js/kelo-clips.js), with keloGroup placed where the walkers put him this frame
function keloJumpLayer(out, dt) {
      const J = keloJump;
      if (!J.on) return;
      const P = J.plan;
      if (J.wait > 0) {
        // (a few frames for a settle step to begin once his walk has stopped, then until it ends; 1.5 s at most)
        const anim = typeof keloAnim !== 'undefined' ? keloAnim : null, stepping = Boolean(anim && anim.settle && anim.settle.step);
        J.waited = (J.waited || 0) + Math.max(0, Math.min(0.1, dt || 0));
        const walked = Boolean(anim && (anim.settle || state.isWalking || anim.mode === 'walk'));
        if ((stepping || (walked && J.waited < 0.15)) && J.waited < J.wait) return;
        J.wait = 0;
      }
      J.t += Math.max(0, Math.min(0.1, dt || 0));
      const S = keloJumpAt(P, J.t);
      J.last = S;
      // his position: the walker's source (so the next frame starts here) and this frame's root
      const p = J.src.pos;
      p.x = S.x; p.z = S.z;
      if (J.src.trip) { p.y = S.air ? p.y : S.y; state.botPos.x = S.x; state.botPos.z = S.z; }
      if (keloGroup) {
        keloGroup.position.x = S.x; keloGroup.position.z = S.z;
        // the whole body's height: the arc in the air, the dip of his hips on the ground
        // (set, not added: a pose a scene branch or a clip put under him this frame does not lift him off the arc)
        out.lift = (S.air ? S.y : S.y - S.dip) - keloGroup.position.y;
      }
      if (typeof keloJumpPose === 'function') keloJumpPose(out, S, P, J.t);
      if (S.phase === 'done') {
        const done = J.done;
        Object.assign(J, { on: false, plan: null, done: null, src: null, last: null });
        if (done) done(true);
      }
    }
