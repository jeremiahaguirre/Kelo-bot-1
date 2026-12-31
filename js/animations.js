// Kelo-1's body language: smooth blending between poses, a weighted walk cycle, breathing and
// glancing around while he stands, actions with a wind-up and follow-through, and emotes.
// Loaded after house.js.
//
// How it fits together: every frame scene.js calls beginKeloPose(), which puts his joints back at
// rest. It then writes the pose it wants for whatever he is doing (vehicles.js does too while he
// rides). finishKeloPose() treats what was written as a target, eases the real joints toward it so
// nothing snaps, and layers the walk cycle, idle life and any emote on top.

const keloAnim = {
  mode: 'other',   // 'walk', 'idle', 'dig', 'weld' or 'other', set by scene.js each frame
  rate: 1,         // how snappy this frame's pose is; quick actions like a dig swing turn it up
  lastT: null,
  dt: 1 / 60,
  base: null,      // the smoothed pose, one number per channel
  yaw: null,
  groupX: 0,
  groupZ: 0,
  speed: 0,        // how fast he is really moving over the ground (units per second)
  phase: 0,        // where he is in the walk cycle
  walkW: 0,        // how much of the walk cycle is showing (0 standing, 1 walking)
  idleW: 0,
  lookW: 0,
  ramp: 0,         // eases his speed up as he sets off
  look: { x: 0, y: 0, z: 0 },
  lookTarget: { x: 0, y: 0, z: 0 },
  nextLookAt: 0,
  shift: 0,
  shiftTarget: 0,
  nextShiftAt: 0,
  idleSince: 0,
  lastX: null,
  lastZ: null
};

// The emote playing now, if any: { name, start, dur, w }
let keloEmote = null;

// Shoulders, hips, head and upper body, then the joints further down each limb (js/kelo-body.js).
// Elbows and knees bend about x (an elbow forward with a negative angle, a knee back with a positive
// one); hands and feet turn at the wrist and ankle. Feet level themselves unless a pose says otherwise.
// His hip joints, so far aside of where they are at rest (js/kelo-body.js)
function keloHipsAt(l, r, x) { for (const g of [l, r]) { if (g.userData.hipX === undefined) g.userData.hipX = g.position.x; g.position.x = g.userData.hipX + x; } }
const KELO_JOINTS = [
  ['lArm', () => keloLeftArm], ['rArm', () => keloRightArm],
  ['lLeg', () => keloLeftLeg], ['rLeg', () => keloRightLeg],
  ['head', () => keloHead], ['body', () => keloBody],
  ['lElbow', () => keloLeftElbow], ['rElbow', () => keloRightElbow],
  ['lHand', () => keloLeftHand], ['rHand', () => keloRightHand],
  ['lKnee', () => keloLeftKnee], ['rKnee', () => keloRightKnee],
  ['lFoot', () => keloLeftFoot], ['rFoot', () => keloRightFoot]
];
// Channels an emote may still move while he walks or rides (his legs are busy)
const KELO_UPPER_CHANNELS = /^(lArm|rArm|head|lElbow|rElbow|lHand|rHand|lGrip|rGrip)/;

const clamp01 = x => Math.max(0, Math.min(1, x));
const smoothstep = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
// Frame-rate independent easing: move a fraction of the way toward the target
const dampTo = (cur, target, rate, dt) => cur + (target - cur) * (1 - Math.exp(-rate * dt));
// Frame-rate independent critically damped spring (exact for any dt, so it never blows up on a slow
// frame): returns the new value and velocity. omega is how stiff it is (about 2x a dampTo rate).
const _keloSpring = { x: 0, v: 0 };
function keloSpringTo(x, v, target, omega, dt) {
      if (!(dt > 0) || !isFinite(x)) { _keloSpring.x = isFinite(x) ? x : target; _keloSpring.v = 0; return _keloSpring; }
      const off = x - target, e = Math.exp(-omega * dt), tmp = (v + omega * off) * dt;
      _keloSpring.x = target + (off + tmp) * e;
      _keloSpring.v = (v - omega * tmp) * e;
      return _keloSpring;
    }

// Start of Kelo-1's part of the frame: work out the frame time and put every joint at rest
function beginKeloPose(t) {
      keloAnim.dt = keloAnim.lastT === null ? 1 / 60 : Math.max(0, Math.min(0.1, t - keloAnim.lastT));
      keloAnim.lastT = t;
      keloAnim.mode = 'other';
      keloAnim.rate = 1;
      // Anything scene.js doesn't set this frame stays where it was (without an emote's spin)
      if (keloGroup && keloAnim.yaw !== null) keloGroup.rotation.set(keloAnim.groupX, keloAnim.yaw, keloAnim.groupZ);
      if (keloBody) {
        KELO_JOINTS.forEach(([, get]) => get().rotation.set(0, 0, 0));
        keloBody.position.set(0, KELO_HIP_Y, 0);
        keloLeftHand.userData.grip = KELO_REST_GRIP;
        keloRightHand.userData.grip = KELO_REST_GRIP;
      }
      return keloAnim.dt;
    }

// Bend his knees into a squat that lowers his hips by `drop`, feet staying under him. Returns the
// hip angle; the caller lowers keloGroup by the same drop.
function keloSquat(drop, lean = 0) {
      const a = Math.acos(Math.max(0.2, 1 - Math.max(0, drop) / (KELO_THIGH + KELO_SHIN)));
      keloLeftLeg.rotation.x = keloRightLeg.rotation.x = -a - lean;
      keloLeftKnee.rotation.x = keloRightKnee.rotation.x = 2 * a;
      return a;
    }

// Sit with his thighs level and his shins hanging down (vehicle seats, a ledge). Returns how far
// to lower keloGroup so the underside of his thighs rests `seatAbove` above where his feet would be.
function keloSitPose(seatAbove, kneeBend = 1.35) {
      keloLeftLeg.rotation.x = keloRightLeg.rotation.x = -1.45;
      keloLeftKnee.rotation.x = keloRightKnee.rotation.x = kneeBend;
      return KELO_LEG_Y - KELO_THIGH_R - seatAbove;
    }

// For sitting on the ground: with his hips hipH above the ground and thighs raised to hip angle a
// (more negative is higher), how far his knees must bend for his feet to rest flat on the ground
function keloSitKnee(a, hipH) {
      const ankleY = KELO_LEG_Y - KELO_THIGH - KELO_SHIN;
      const kneeY = hipH - KELO_THIGH * Math.cos(a);
      const shin = Math.acos(Math.max(-1, Math.min(1, (kneeY - ankleY) / KELO_SHIN)));
      return -a - shin;
    }

// --- Action poses, called by scene.js -------------------------------------------------------

// Digging: the clip comes from the tool in his hands (shovel, pickaxe, axe, rake, trowel, jackhammer;
// the built-in core drill with none), js/kelo-clips.js
function keloDigPose(t) {
      keloAnim.mode = 'dig';
      const holding = typeof carriedObject !== 'undefined' && carriedObject;
      keloAction(keloDigActFor(holding ? carriedObject : null));
    }

// Welding: lean in, the torch walks small circles along the seam, the other hand steadies the work;
// now and then he lifts the torch and leans back to look at it. Returns whether the torch is lit.
function keloWeldPose(t) {
      keloAnim.mode = 'weld';
      keloAction('weld');
      return keloClipValue('lit', 0) > 0.5;
    }

// --- Emotes ---------------------------------------------------------------------------------
// Each one returns the channels it moves, given seconds since it started (e) and seconds left (r).
// Channels: <joint>X/Y/Z for lArm, rArm, lLeg, rLeg, head, body; bodyLift and bodyShift move his
// upper body; lift raises his whole body; yaw turns him around.
// Hip angle for a squat that lowers him by `drop` (the knee bends twice as far)
const squatAngle = drop => Math.acos(Math.max(0.2, 1 - Math.max(0, drop) / (KELO_THIGH + KELO_SHIN)));

const KELO_EMOTES = {
  // wave, think, celebrate and sit are hand-keyed clips (js/kelo-clips.js)
  wave: { ms: 2400, pose: (e, r) => keloActPose('greet', e, r) },
  cheer: {
    ms: 2600,
    pose(e) {
      const p = { lArmZ: -2.85, rArmZ: 2.85, lArmX: 0, rArmX: 0, lElbowX: -0.15, rElbowX: -0.15, lGrip: 1, rGrip: 1, headX: -0.2 };
      if (e < 2.0) {
        const u = e % 1.0;   // each jump starts in a crouch
        if (u < 0.3) {
          const k = smoothstep(u / 0.3), a = squatAngle(0.14 * k);
          Object.assign(p, { lift: -0.14 * k, bodyX: 0.22 * k, lArmZ: -0.3, rArmZ: 0.3, lArmX: 0.45 * k, rArmX: 0.45 * k, lElbowX: -0.5 * k, rElbowX: -0.5 * k,
            lLegX: -a, rLegX: -a, lKneeX: 2 * a, rKneeX: 2 * a, headX: 0.1 });
        } else if (u < 0.75) {
          const k = (u - 0.3) / 0.45;
          // in the air his knees tuck up a little and his toes point down
          Object.assign(p, { lift: 0.75 * Math.sin(Math.PI * k), bodyX: -0.08, lLegX: -0.35, rLegX: 0.15, lKneeX: 0.7, rKneeX: 0.35, lFootX: 0.5, rFootX: 0.4 });
        } else {
          const k = (u - 0.75) / 0.25, a = squatAngle(0.1 * Math.sin(Math.PI * k));
          Object.assign(p, { lift: -0.1 * Math.sin(Math.PI * k), bodyX: 0.12 * Math.sin(Math.PI * k), lLegX: -a, rLegX: -a, lKneeX: 2 * a, rKneeX: 2 * a });
        }
      } else {
        p.lArmZ += Math.sin(e * 16) * 0.12;
        p.rArmZ -= Math.sin(e * 16) * 0.12;
      }
      return p;
    }
  },
  dance: {
    ms: 6000,
    pose(e) {
      const ph = e * Math.PI * 2 * 1.1;
      const s = Math.sin(ph);
      const bob = Math.abs(s);
      const a = squatAngle(0.1 * (1 - bob));
      return {
        bodyZ: s * 0.14, bodyY: Math.sin(ph * 0.5) * 0.35, bodyShift: s * 0.08, lift: bob * 0.12 - 0.1 * (1 - bob),
        lArmX: -0.7 + s * 0.45, rArmX: -0.7 - s * 0.45, lArmZ: -0.45 + Math.cos(ph) * 0.25, rArmZ: 0.45 + Math.cos(ph) * 0.25,
        lElbowX: -1.2 - s * 0.3, rElbowX: -1.2 + s * 0.3, lGrip: 0.8, rGrip: 0.8,
        lLegX: -a + Math.max(0, s) * -0.45, rLegX: -a + Math.max(0, -s) * -0.45,
        lKneeX: 2 * a + Math.max(0, s) * 0.7, rKneeX: 2 * a + Math.max(0, -s) * 0.7,
        headZ: -s * 0.15, headX: Math.sin(ph * 2) * 0.1, headY: Math.sin(ph * 0.5) * -0.2
      };
    }
  },
  think: { ms: 4000, pose: (e, r) => keloActPose('think', e, r) },
  stretch: {
    ms: 3600,
    pose(e) {
      const up = smoothstep(e / 0.9) * (1 - smoothstep((e - 2.7) / 0.8));
      const side = e > 1.2 && e < 2.7 ? Math.sin((e - 1.2) / 1.5 * Math.PI * 2) * 0.25 : 0;
      return {
        lArmZ: -2.95 * up - 0.15, rArmZ: 2.95 * up + 0.15, lArmX: 0, rArmX: 0,
        lElbowX: 0.1 * up, rElbowX: 0.1 * up, lGrip: 0.3 - 0.3 * up, rGrip: 0.3 - 0.3 * up, lHandZ: -0.4 * up, rHandZ: 0.4 * up,
        bodyX: -0.16 * up, bodyZ: side, lift: 0.05 * up, lFootX: 0.25 * up, rFootX: 0.25 * up, headX: -0.3 * up, headZ: -side * 0.5
      };
    }
  },
  shiver: {
    ms: 3500,
    pose(e) {
      const tremble = Math.sin(e * 48);
      const rub = Math.sin(e * 9) * 0.1;
      // Arms wrapped around himself, rubbing his upper arms
      return {
        lArmX: -0.75 + rub, lArmY: 0.6, lArmZ: 0.45, rArmX: -0.75 - rub, rArmY: -0.6, rArmZ: -0.45,
        lElbowX: -1.75, rElbowX: -1.75, lHandY: 0.4, rHandY: -0.4, lGrip: 0.45, rGrip: 0.45,
        bodyZ: tremble * 0.035, bodyX: 0.1, bodyLift: -0.04, headX: 0.22, headY: tremble * 0.05,
        lLegZ: 0.06, rLegZ: -0.06, lKneeX: 0.12, rKneeX: 0.12
      };
    }
  },
  sit: { ms: 8000, pose: (e, r) => keloActPose('sitGround', e, r) },
  celebrate: { ms: 3500, pose: (e, r) => keloActPose('celebrate', e, r) }
};

// Play an emote by name ('wave', 'cheer', 'dance', 'think', 'stretch', 'shiver', 'sit', 'celebrate').
// Returns false for an unknown name. While walking or riding only his arms and head join in.
function playEmote(name, durationMs) {
      const key = String(name || '').toLowerCase().trim().replace(/^sit[ _-]?down$/, 'sit').replace(/^jump$/, 'cheer');
      const emote = KELO_EMOTES[key];
      if (!emote) return false;
      const now = keloAnim.lastT || 0;
      const dur = Math.max(0.6, Math.min(20, (Number(durationMs) || emote.ms) / 1000));
      keloEmote = { name: key, start: now, dur, w: keloEmote ? keloEmote.w : 0 };
      return true;
    }

// --- The blend, every frame -----------------------------------------------------------------

const _keloHandL = new THREE.Vector3(), _keloHandR = new THREE.Vector3(), _keloGrip = new THREE.Vector3(),
  _keloCarryBox = new THREE.Box3(), _keloCarryRot = new THREE.Euler();

const KELO_STRIDE_Y = 1.35;           // the height his knee comes up to in front of him, walking
const KELO_CHEST = 0.3;            // how far his chest comes out in front of his middle
// How big a carried thing is, measured once in its own upright position (keloGroup's turn aside)
// How wide a held thing is, and where its middle is, at the height of his palms: a plant is held by its pot, not by
// its leaves' reach (BUG-126). In his frame, turned the way he carries it.
const _keloBandA = new THREE.Vector3(), _keloBandB = new THREE.Vector3();
// Held by its own two handles: how high they are and how far apart (metres, middle of the grips; js/realmodels.js)
const KELO_HANDLES = [{ re: /\bpost ?(driver|pounder)\b/i, y: 0.815, w: 0.426 }];
function keloHandlesOf(obj) {
      const u = obj.userData;
      if (u.handles === undefined) u.handles = u.realSize && KELO_HANDLES.find(e => e.re.test(u.itemName || '')) || null;
      return u.handles;
    }
function keloCarryGripY(h, obj = null) {
      const H = obj && keloHandlesOf(obj);
      const G = !H && obj && typeof keloGrips === 'function' ? keloGrips(obj) : null;   // (where his palms find a face of it, js/kelo-handoff.js)
      return H ? H.y * obj.scale.x : G ? G.hold.y : keloCarryGripLow(h);
    }
function keloCarryGripLow(h) { return Math.min(h * 0.45, h > 0.9 ? h * 0.33 : 0.3); }
const keloCarrySoft = obj => (typeof softBends === 'function' ? softBends(obj) : Boolean(obj.userData.soft));   // (js/softness.js)
function keloCarryBand(obj) {
      const u = obj.userData, size = keloCarrySize(obj);
      if (u.carryBand) return u.carryBand;
      const c = keloCarryCentre(obj), turn = u.carryTurn || 0, whole = { w: size.x, x: c.x * Math.cos(turn) + c.z * Math.sin(turn), z: c.z * Math.cos(turn) - c.x * Math.sin(turn) };
      if (u.realModelPending) return whole;
      const H = keloHandlesOf(obj);
      if (H) return (u.carryBand = { w: H.w * obj.scale.x, x: whole.x, z: 0 });
      if (size.y < 0.5 || keloCarrySoft(obj)) return (u.carryBand = whole);
      const at = c.y - size.y / 2 + keloCarryGripY(size.y, obj), parent = obj.parent, p = obj.position.clone(), q = obj.quaternion.clone();
      let lo = 1e9, hi = -1e9, zl = 1e9, zh = -1e9;
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.rotation.set(0, turn, 0);
      obj.updateMatrixWorld(true);
      obj.traverse(o => {
        if (!o.isMesh || !o.visible || !o.geometry.attributes.position || (o.userData && o.userData.isLabel)) return;
        const pos = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : pos.count, vert = (i, v) => v.fromBufferAttribute(pos, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
        for (let i = 0; i + 2 < n; i += 3) for (let e = 0; e < 3; e++) {
          const a = vert(i + e, _keloBandA), b = vert(i + (e + 1) % 3, _keloBandB);
          if ((a.y - at) * (b.y - at) > 0 || a.y === b.y) continue;
          a.lerp(b, (at - a.y) / (b.y - a.y));
          lo = Math.min(lo, a.x); hi = Math.max(hi, a.x); zl = Math.min(zl, a.z); zh = Math.max(zh, a.z);
        }
      });
      obj.position.copy(p); obj.quaternion.copy(q);
      if (parent) parent.add(obj);
      obj.updateMatrixWorld(true);
      // (only what is much narrower there: anything else is held as before)
      return (u.carryBand = hi - lo > 0.12 && hi - lo < size.x * 0.8 ? { w: hi - lo, x: (lo + hi) / 2, z: (zl + zh) / 2 } : whole);
    }
function keloCarrySize(obj) {
      if (obj.userData.carrySize) return obj.userData.carrySize;
      _keloCarryRot.copy(keloGroup.rotation);
      keloGroup.rotation.set(0, 0, 0);
      keloGroup.updateMatrixWorld(true);
      _keloCarryBox.setFromObject(obj);
      keloGroup.rotation.copy(_keloCarryRot);
      keloGroup.updateMatrixWorld(true);
      const size = _keloCarryBox.isEmpty() ? new THREE.Vector3(0.4, 0.4, 0.4) : _keloCarryBox.getSize(new THREE.Vector3());
      // (much longer front to back than side to side: he turns it across in front of him, else its end is in his chest. A small thin one too, a watch
      // by its strap's two ends: his hands stood as wide apart as it is long, 10 cm from it on either side)
      obj.userData.carryTurn = size.z > 0.7 && size.z > size.x * 1.25 || size.z > 0.3 && size.z > size.x * 2.5 ? Math.PI / 2 : 0;
      if (obj.userData.carryTurn) { const x = size.x; size.x = size.z; size.z = x; }
      obj.userData.carrySize = size;
      return size;
    }

// One leg at a time steps from the pose he stopped in to standing under him, the other planted
function keloSettleStep(a, out, dt) {
      const S = a.settle;
      const away = P => Math.abs(P.hip) > 0.012 || Math.abs(P.knee) > 0.03 || Math.abs(P.foot) > 0.03;
      if (!S.step) {
        let side = S.first && away(S[S.first]) ? S.first : null;
        if (!side) side = away(S.L) || away(S.R) ? (Math.abs(S.L.hip) + S.L.knee * 0.3 >= Math.abs(S.R.hip) + S.R.knee * 0.3 ? 'L' : 'R') : null;
        if (side && !away(S[side])) side = side === 'L' ? 'R' : 'L';
        S.first = null;
        if (!side) { a.settle = null; return; }
        const from = { ...S[side] }, reach = clamp01(Math.abs(from.hip) / 0.3);
        S.step = { side, from, t: 0, dur: keloMcStopStep(0).dur * (0.7 + 0.4 * reach), lift: 0.75 + 0.45 * reach };
      }
      const st = S.step;
      st.t += dt;
      // The foot lifts clear and travels home along the path the last step of a real stop takes
      // (motion capture, js/kelo-mocap.js): the knee folds, the thigh comes forward a little
      const M = keloMcStopStep(st.t / st.dur), P = S[st.side];
      P.hip = st.from.hip * (1 - M.w) + M.hip * st.lift;
      P.knee = st.from.knee * (1 - M.w) + Math.max(M.knee * st.lift, 0.3 * st.lift * Math.sin(Math.PI * clamp01(st.t / st.dur)));
      P.foot = st.from.foot * (1 - M.w);
      if (st.t >= st.dur) { S[st.side] = { hip: 0, knee: 0, foot: 0 }; S.step = null; }
      out.lLegX += S.L.hip; out.lKneeX += S.L.knee; out.lFootX += S.L.foot;
      out.rLegX += S.R.hip; out.rKneeX += S.R.knee; out.rFootX += S.R.foot;
    }

// What a walking step moves above his hips
const KELO_STEP_UP = ['lArmX', 'rArmX', 'lArmZ', 'rArmZ', 'lElbowX', 'rElbowX', 'bodyX', 'bodyY', 'bodyZ', 'headX', 'headY', 'headZ', 'bodyShift'];
// More than this in one frame is a leap, not a step (at rest, and for every second of the frame): his arms, his back, his hips to the side
const KELO_STEP_LEAP = KELO_STEP_UP.map(n => (/Arm|Elbow/.test(n) ? [0.25, 8] : /^body[XYZ]/.test(n) ? [0.06, 2] : n === 'bodyShift' ? [0.02, 0.5] : null));
// The most his arms (rad/s) and back turn while he works standing inside: about 3 m/s at the hand (BUG-162)
const KELO_CALM_TOP = { lArmX: 3.4, rArmX: 3.4, lElbowX: 3.4, rElbowX: 3.4, bodyX: 1.5 };
// An arm folded in front of him, his hand on his belly (his left's own numbers; mirrored for his right). Any tighter and his forearm is inside him
const KELO_FOLD = { ArmX: -0.2, ArmY: 0.7, ArmZ: -0.08, ElbowX: -2.2 }, KELO_FOLD_BACK = 0.8, KELO_FOLD_SIDES = [['l', 1], ['r', -1]];
// (broad skins hold them further out, or a forearm goes up to 8 cm into the chest; measured for each with scripts/arm-body.cjs)
const KELO_FOLD_BROAD = { ArmX: -0.4, ArmY: -0.1, ArmZ: -0.02, ElbowX: 0.2 };
const KELO_FOLD_SKIN = { copper_foundry: 1.5, explorer: 1, marshmallow: 1, kitbot: 1, titanium_pro: 1, aegis: 0.7, ember: 0.7, cobalt_racer: 0.6, clockwork: 0.6, spark: 0.6, cyber_synth: 1, nebula_violet: 1,
  arctic_rescue: 0.7, autumn_maple: 1.5, glacial_frost: 2, solar_flare: 1, okanagan_pine: 0.4, lake_emerald: 0.5, hollywood_noir: 0.5 };
function finishKeloPose(t) {
      if (!keloBody) return;
      const a = keloAnim, dt = a.dt;
      const riding = Boolean(state.riding);
      const walking = state.isWalking && !riding;
      const resting = !state.isWalking && (state.microPose === 'collapsed' || state.currentLocKey === 'bed' || keloBedOn() || (typeof indoorTrip !== 'undefined' && indoorTrip.inBed === true) || (state.isSleeping && typeof farmLife !== 'undefined' && Boolean(farmLife.pose && farmLife.pose.rx)));
      const holding = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.parent === keloGroup;
      if (!state.isWalking) a.ramp = 0;

      // Carrying something: forearms out in front, palms angled inward and hands gripping it from the sides
      if (holding && !riding && (a.mode === 'walk' || a.mode === 'idle')) {
        const size = keloCarrySize(carriedObject);
        const reach = Math.max(-0.35, Math.min(0.12, (Math.min(keloCarryBand(carriedObject).w, 0.9) / 2 + (keloCarrySoft(carriedObject) ? -0.05 : 0.03) - KELO_SHOULDER.x) / ((KELO_UPPER_ARM + KELO_FOREARM) * 0.75)));
        const free = Boolean(carriedObject.userData.bySide), was = free && [keloLeftArm, keloLeftElbow, keloLeftHand].map(o => o.rotation.clone()), wasGrip = keloLeftHand.userData.grip;   // (a ladder at his side: this arm swings free)
        keloLeftArm.rotation.set(-0.38, 0, -Math.asin(reach));
        keloRightArm.rotation.set(-0.38, 0, Math.asin(reach));
        keloLeftElbow.rotation.x = keloRightElbow.rotation.x = -1.05;
        keloLeftHand.rotation.set(0.08, -0.18, 0);
        keloRightHand.rotation.set(0.08, 0.18, 0);
        const grip = typeof keloLongFlat === 'function' && keloLongFlat(carriedObject) ? 0.04 : size.x > 0.45 ? 0.65 : 0.8;   // (a surfboard lies on his open palms: no fist closes into it)
        keloLeftHand.userData.grip = keloRightHand.userData.grip = grip;
        if (free) { [keloLeftArm, keloLeftElbow, keloLeftHand].forEach((o, i) => o.rotation.copy(was[i])); keloLeftHand.userData.grip = wasGrip; }
      }

      // Read what was written as the target and ease toward it
      const target = {};
      KELO_JOINTS.forEach(([name, get]) => {
        const r = get().rotation;
        target[name + 'X'] = r.x; target[name + 'Y'] = r.y; target[name + 'Z'] = r.z;
      });
      target.lGrip = keloLeftHand.userData.grip;
      target.rGrip = keloRightHand.userData.grip;
      target.bodyLift = keloBody.position.y - KELO_HIP_Y;
      target.bodyShift = keloBody.position.x;
      // Relaxed joints are never quite straight: elbows and knees a touch bent, arms clear of his sides
      target.lElbowX -= 0.16; target.rElbowX -= 0.16;
      target.lArmZ -= 0.1; target.rArmZ += 0.1;
      target.lKneeX += 0.04; target.rKneeX += 0.04;
      if (!a.base) { a.base = { ...target }; a.vel = {}; }
      // (standing at his work inside: a big change of pose, down to a part on the floor, went at 9 m/s at his hands)
      const calm = !state.isWalking && !riding && a.rate === 1 && typeof indoorTrip !== 'undefined' && indoorTrip.active;
      const out = {};
      for (const ch in target) {
        const rate = (/^(lLeg|rLeg|lKnee|rKnee|lFoot|rFoot)/.test(ch) ? 12 : /^body/.test(ch) ? 8 : 10) * a.rate;
        // A critically damped spring rather than a plain ease: a new pose starts moving gently
        // (no kink at the start of a blend, e.g. walk to sit, idle to dig) and settles without
        // overshoot. 2x the rate keeps the same overall timing as the old ease.
        const v = keloSpringTo(a.base[ch], a.vel[ch] || 0, target[ch], 2 * rate, dt);
        const top = calm ? KELO_CALM_TOP[ch] : 0;
        if (top && Math.abs(v.x - a.base[ch]) > top * dt) { v.v = Math.sign(v.x - a.base[ch]) * top; v.x = a.base[ch] + v.v * dt; }
        a.base[ch] = v.x;
        a.vel[ch] = v.v;
        out[ch] = a.base[ch];
      }
      out.lift = 0;
      out.yaw = 0;
      // --- Hand-keyed action clips (js/kelo-clips.js): sitting, sleeping, digging, welding, eating...
      if (typeof keloClipLayer === 'function') keloClipLayer(out, t, dt, { walking, riding, resting, holding });

      // His whole-body tilt (falling asleep, stumbling) and turning to face where he goes
      const g = keloGroup.rotation;
      // (riding, the tilt is the vehicle's, exactly: js/kelo-cab.js puts his hip joints on the seat's H-point with
      // it, so an eased copy swung them off the seat as the vehicle banked, 13-25 cm in the ultralight's turns)
      if (riding) { a.groupX = g.x; a.groupZ = g.z; }
      else {
        a.groupX = dampTo(a.groupX, g.x, resting ? 4 : 9, dt);
        a.groupZ = dampTo(a.groupZ, g.z, 8, dt);
      }
      // Walking, js/motion.js already eases his heading; standing, a new way to face is turned
      // toward at an eased, limited rate (he shuffles his feet round for a big one, below)
      const locoOn = walking && typeof keloMotion !== 'undefined' && t - keloMotion.lastCall < 0.2;
      if (a.yaw === null || riding) { a.yaw = g.y; a.yawVel = 0; }
      else if (locoOn) { a.yaw = g.y; a.yawVel = keloMotion.yawRate; }
      else if (!keloMcTurnYaw(a, g.y, dt, !riding && !resting && (a.mode === 'idle' || a.mode === 'walk') && (!walking || a.speed < 0.3))) {
        // (a big new way to face is stepped round to with the turn clip, js/kelo-mocap.js)
        const err = Math.atan2(Math.sin(g.y - a.yaw), Math.cos(g.y - a.yaw));
        const wantVel = Math.max(-4.5, Math.min(4.5, err * 7));
        a.yawVel = Math.max(-4.5, Math.min(4.5, (a.yawVel || 0) + Math.max(-28 * dt, Math.min(28 * dt, wantVel - (a.yawVel || 0)))));
        let turn = a.yawVel * dt;
        if (Math.abs(turn) >= Math.abs(err) && Math.sign(turn) === Math.sign(err)) { turn = err; a.yawVel = 0; }
        a.yaw += turn;
      }
      a.turnErr = Math.atan2(Math.sin(g.y - a.yaw), Math.cos(g.y - a.yaw));

      // How fast he really moves over the ground drives the walk cycle, so his feet keep up
      const p = state.botPos;
      let raw = 0;
      if (a.lastX !== null && dt > 0) raw = Math.hypot(p.x - a.lastX, p.z - a.lastZ) / dt;
      if (raw > 30) raw = 0;  // a jump to a new place, not a step
      a.lastX = p.x; a.lastZ = p.z;
      // (getting on a vehicle mid-walk, the walk cycle fades out at the pace of its own weight: dropped at 30/s, the
      // speed that picks stroll, walk or run fell from walk to stroll in a frame and swung an arm 18 cm)
      a.speed = locoOn ? dampTo(a.speed, keloMotion.speed, 30, dt) : dampTo(a.speed, walking ? raw : 0, walking ? 16 : riding ? 6 : 30, dt);
      a.walkW = dampTo(a.walkW, walking ? 1 : 0, 8, dt);

      // --- Walking and running, from motion capture (js/kelo-mocap.js): the stroll, walk and run
      // cycles blended by his real speed, with the cadence and stride matched to it so his feet
      // don't skate; the start clip as he sets off; and turning on the spot, he steps round.
      const v = a.speed;
      const onFeet = !riding && !resting && (a.mode === 'idle' || a.mode === 'walk');
      const swim = typeof keloSwimState === 'function' ? keloSwimState() : { active: false, k: 0, lessonFloat: false };
      const swimming = swim.active && onFeet;
      const skating = !swimming && Boolean(state.isSkating) && onFeet && typeof keloSkatesOn !== 'undefined' && keloSkatesOn;
      if (skating) out.lift += 0.045;
      const shuffle = (skating || swimming) ? 0 : keloMcTurnStep(a, dt, locoOn, onFeet, walking, v);
      const cycW = a.walkW * clamp01(v / 0.2);
      const act = Math.max(cycW, shuffle);
      const wasCyc = a.cycW || 0;
      a.stepAct = act;
      a.cycW = cycW;
      // Stopping: once his body stops over the ground (or he stops walking), the legs don't fade back
      // to standing while the root is still (that drags the planted foot along the ground). The leg
      // pose he stopped in is held, and each leg that isn't under him steps home in turn: the one in
      // the air first, then the other, lifting its foot (keloSettleStep). Moving again blends it out.
      const rootStill = !walking || v < 0.08;
      if (a.settle && (swimming || skating || shuffle > 0.05 || (walking && v > 0.15) || !onFeet)) { a.settleFade = { ...a.settle, k: 1 }; a.settle = null; }
      if (!swimming && !skating && !a.settle && rootStill && onFeet && shuffle < 0.01 && a.legHold && a.legHold.act > 0.02) {
        a.settle = { L: { ...a.legHold.L }, R: { ...a.legHold.R }, first: a.legHold.swing, step: null, t: 0 };
        a.settleFade = null;
      }
      if (act <= 0.001 || a.settle || shuffle > 0.3 || skating || swimming) a.legHold = null;
      a.stepLift = 0;
      if (act <= 0.001) { a.ikPhase = null; a.mcStart = null; }
      // setting off from standing still
      if (!swimming && !skating && walking && onFeet && wasCyc < 0.05 && cycW > 0 && !a.mcStart && !keloMotion.back && (shuffle < 0.05 || (a.turn && a.turn.end))) keloMcStartOff(a);
      const up = a.stepUp || (a.stepUp = { own: new Float32Array(KELO_STEP_UP.length), last: new Float32Array(KELO_STEP_UP.length), left: new Float32Array(KELO_STEP_UP.length), was: new Float32Array(KELO_STEP_UP.length), k: 0, walking: false, act: 0 });
      if (swimming) {
        const yawRate = locoOn ? keloMotion.yawRate : (a.yawVel || 0);
        keloSwimPose(a, out, t, dt, v, yawRate, swim, holding);
      } else if (skating) {
        const yawRate = locoOn ? keloMotion.yawRate : (a.yawVel || 0);
        keloSkatePose(a, out, t, dt, v, yawRate, cycW, holding);
      } else if (act > 0.001) {
        for (let i = 0; i < KELO_STEP_UP.length; i++) up.own[i] = out[KELO_STEP_UP[i]];
        const yawRate = locoOn ? keloMotion.yawRate : (a.yawVel || 0) * (shuffle > 0.05 ? 0 : 1);
        const P = keloMcPose(a, dt, v, cycW, shuffle, walking, yawRate), I = keloMcI;
        if (!a.settle) {
          // (off again before he had come to rest: the walk comes in as fast as the pose he stopped in goes out. Both at once
          // folded his knee twice, and the foot in the air went up 11 cm in one frame, BUG-268)
          const w = a.settleFade ? 1 - a.settleFade.k * Math.exp(-12 * dt) : 1;
          out.lLegX += P[I.lLegX] * w; out.rLegX += P[I.rLegX] * w;
          out.lLegZ += P[I.lLegZ] * w; out.rLegZ += P[I.rLegZ] * w;
          out.lKneeX += P[I.lKneeX] * w; out.rKneeX += P[I.rKneeX] * w;
          out.lFootX += P[I.lFootX] * w; out.rFootX += P[I.rFootX] * w;
          out.lift += P[I.lift];
          a.stepLift = P[I.lift];   // (js/eyecam.js takes it back out)
          const ph = a.ikPhase;
          if (shuffle <= 0.3) a.legHold = { act, swing: ph.uL >= ph.sf ? 'L' : ph.uR >= ph.sf ? 'R' : null,
            L: { hip: P[I.lLegX], knee: P[I.lKneeX], foot: P[I.lFootX] }, R: { hip: P[I.rLegX], knee: P[I.rKneeX], foot: P[I.rFootX] } };
        }
        // Arms swing as captured, but yield to carrying (forearms out holding it) and to a tool
        const holdingTool = (keloDrillToolGroup && keloDrillToolGroup.visible) || (keloWeldTorchGroup && keloWeldTorchGroup.visible);
        // (eased over: a thing out of his arms in mid walk swung them out 13-27 cm in one frame, BUG-86)
        const wantL = holding ? 0.1 : 1, wantR = holding ? 0.1 : holdingTool ? 0.3 : 1;
        const armL = a.armSwL = wasCyc > 0 && Number.isFinite(a.armSwL) ? dampTo(a.armSwL, wantL, 6, dt) : wantL;
        const armR = a.armSwR = wasCyc > 0 && Number.isFinite(a.armSwR) ? dampTo(a.armSwR, wantR, 6, dt) : wantR;
        out.lArmX += P[I.lArmX] * armL; out.rArmX += P[I.rArmX] * armR;
        out.lArmZ += P[I.lArmZ] * armL; out.rArmZ += P[I.rArmZ] * armR;
        out.lElbowX += P[I.lElbowX] * armL; out.rElbowX += P[I.rElbowX] * armR;
        // His body as captured (lean, the shoulders turning against the hips, weight over the planted
        // foot), plus leaning into speeding up and into turns
        const accLean = locoOn ? Math.max(-0.05, Math.min(0.06, keloMotion.acc * 0.012)) : 0;
        const turnLean = locoOn ? Math.max(-0.08, Math.min(0.08, keloMotion.yawRate * v * 0.008)) : 0;
        const lean = P[I.bodyX] + accLean;
        out.bodyX += lean;
        out.bodyY += P[I.bodyY];
        out.bodyZ += P[I.bodyZ] - turnLean;
        out.bodyShift += P[I.shift];
        // Head stays level while the body moves under it
        out.headX -= lean * 0.75;
        out.headY -= P[I.bodyY] * 0.85;
        out.headZ -= (P[I.bodyZ] - turnLean) * 0.8;
        for (let i = 0; i < KELO_STEP_UP.length; i++) up.own[i] = out[KELO_STEP_UP[i]] - up.own[i];
      } else up.own.fill(0);
      // (as a walk or a turn ends, what the step gives his arms and back runs on into the standing pose over a moment.
      // Changed in one frame his back swung 13 degrees and his hands 17 cm as he reached for a machine, BUG-162)
      // (and the other way round: off again before it had run out, between two legs of a way, they were there in one frame, 17 to 26 cm)
      // (and when his speed falls away in a frame and with it a run becomes a stroll: 40 cm at the hand)
      // (his back twisted 10 to 15 degrees and his hips went 12 cm to the side in one frame, and his hands with them, BUG-256)
      let leap = false;
      for (let i = 0; i < KELO_STEP_UP.length; i++) { const L = KELO_STEP_LEAP[i]; if (L && Math.abs(up.own[i] - up.was[i]) > L[0] + L[1] * dt) leap = true; }
      up.was.set(up.own);
      // (while one such moment is still young the next leap goes into it, from where he is, and it ends when it would have:
      // begun again as his legs came to rest, his shoulders turned longer and swung a broom's head 34 cm in one frame)
      const fresh = smoothstep(up.k);
      if (up.walking !== walking || act <= 0.001 && up.act > 0.05 || leap && fresh <= 0.8) {
        for (let i = 0; i < KELO_STEP_UP.length; i++) up.left[i] = up.last[i];
        up.k = 1;
      } else if (leap) for (let i = 0; i < KELO_STEP_UP.length; i++) up.left[i] = up.own[i] + (up.last[i] - up.own[i]) / fresh;
      if (riding) up.k = 0;   // (not as he gets into bed: his hips went 9 cm to the side in the frame he stopped beside it)
      const upK = smoothstep(up.k);
      for (let i = 0; i < KELO_STEP_UP.length; i++) {
        // (from what it was then over into what the step gives now: the step itself is gone in two frames as he stands)
        const more = (up.left[i] - up.own[i]) * upK;
        up.last[i] = up.own[i] + more;
        if (upK > 0) out[KELO_STEP_UP[i]] += more;
      }
      up.k = Math.max(0, up.k - dt / 0.35); up.walking = walking; up.act = act;

      if (a.settle) keloSettleStep(a, out, dt);
      if (a.settleFade) {
        const F = a.settleFade;
        F.k *= Math.exp(-12 * dt);
        out.lLegX += F.L.hip * F.k; out.lKneeX += F.L.knee * F.k; out.lFootX += F.L.foot * F.k;
        out.rLegX += F.R.hip * F.k; out.rKneeX += F.R.knee * F.k; out.rFootX += F.R.foot * F.k;
        if (F.k < 0.01) a.settleFade = null;
      }

      // --- Breathing, always (slower when he sleeps)
      const breathRate = resting ? 1.1 : 1.8;
      const b = Math.sin(t * breathRate);
      out.bodyLift += 0.014 * b;
      out.bodyX -= 0.01 * b;
      out.lArmZ -= 0.02 * (1 + b);
      out.rArmZ += 0.02 * (1 + b);
      out.headX += 0.012 * b;

      // --- Standing around: looking about now and then, and shifting his weight
      const onSeat = typeof makerSeat !== 'undefined' && Boolean(makerSeat);   // (sitting down on a log or a stool of his own, on it, getting up: js/shopmaker.js makerSit. No stretch, no fidget: his arms flew out sideways)
      const idle = a.mode === 'idle' && !walking && !onSeat && !(typeof keloClipActive === 'function' && keloClipActive());
      a.idleW = dampTo(a.idleW, idle ? 1 : 0, 3, dt);
      // (climbing in or out he minds where he puts his head: he looked about at random, up to half a radian aside, and by luck a hat was in the door's
      // post or clear of it, 15 cm or 3 for the same bow, BUG-667)
      const climbs = typeof vehClimb !== 'undefined' && Boolean(vehClimb);
      a.lookW = dampTo(a.lookW, (idle || riding) && !climbs ? 1 : 0, climbs ? 8 : 3, dt);
      if (a.lookW > 0.01 && t > a.nextLookAt) {
        const wide = riding ? 0.5 : 0.75;
        a.lookTarget = Math.random() < 0.35 ? { x: 0, y: 0, z: 0 }
          : { x: -0.2 + Math.random() * 0.35, y: (Math.random() * 2 - 1) * wide, z: (Math.random() * 2 - 1) * 0.12 };
        a.nextLookAt = t + 2.5 + Math.random() * 4.5;
      }
      ['x', 'y', 'z'].forEach(ax => { a.look[ax] = dampTo(a.look[ax], a.lookTarget[ax], 3.5, dt); });
      out.headX += a.look.x * a.lookW;
      out.headY += a.look.y * a.lookW;
      out.headZ += a.look.z * a.lookW;
      out.bodyY += a.look.y * 0.15 * a.idleW;   // a big look turns his shoulders a little too
      if (a.idleW > 0.01 && t > a.nextShiftAt) {
        a.shiftTarget = [-1, 0, 1][Math.floor(Math.random() * 3)];
        a.nextShiftAt = t + 3 + Math.random() * 5;
      }
      a.shift = dampTo(a.shift, a.shiftTarget, 1.8, dt);
      const sh = a.shift * a.idleW;
      out.bodyShift += sh * 0.04;
      out.bodyZ += sh * 0.03;
      // The leg without his weight on it relaxes: the hip comes forward and the knee bends twice as
      // much (0.12 of it in js/humanize.js), which leaves that foot where it stands (thigh and shin
      // are about the same length)
      out.lLegX -= Math.max(0, sh) * 0.08;
      out.rLegX -= Math.max(0, -sh) * 0.08;
      out.lKneeX += Math.max(0, sh) * 0.04;
      out.rKneeX += Math.max(0, -sh) * 0.04;
      out.bodyLift -= Math.abs(sh) * 0.015;   // (his hips settle; his feet stay on the ground)
      // A long time standing still: sometimes he stretches or stops to think
      // (never while he picks something up or puts it down: his back straightened halfway, his hands 52 cm short of it; nor
      // with a thing in his hands: a rake went 13 cm into the ground)
      const handing = onSeat || (typeof keloHandoffBusy === 'function' && keloHandoffBusy());
      if (handing && keloEmote) keloEmote.dur = Math.min(keloEmote.dur, Math.max(0, t - keloEmote.start));
      if (idle && !keloEmote && !handing && !(typeof carriedObject !== 'undefined' && carriedObject)) {
        if (!a.idleSince) a.idleSince = t;
        if (t - a.idleSince > 25 && Math.random() < dt * 0.03) {
          playEmote(Math.random() < 0.5 ? 'stretch' : 'think');
          a.idleSince = t;
        }
      } else if (!idle) {
        a.idleSince = 0;
      }

      // --- Riding: small steering movements
      if (riding) {
        out.lArmX += Math.sin(t * 1.1) * 0.05;
        out.rArmX -= Math.sin(t * 1.1) * 0.05;
        out.bodyZ += Math.sin(t * 0.9) * 0.02;
      }

      // --- Human touches: gaze, the head leading turns, gestures as he talks, fidgets (js/humanize.js)
      if (typeof keloHumanize === 'function') keloHumanize(out, t, dt, { walking, riding, resting, idle, holding, locoOn });

      // --- Emote on top, faded in and out
      if (keloEmote) {
        const em = keloEmote, e = t - em.start, r = em.dur - e;
        const allowed = !resting;
        em.w = dampTo(em.w, allowed && r > 0 ? 1 : 0, r > 0 ? 9 : 7, dt);
        if (r <= 0 && em.w < 0.01) {
          keloEmote = null;
        } else {
          const pose = KELO_EMOTES[em.name].pose(Math.min(e, em.dur), Math.max(0, r));
          // (nor does it take his legs and hips while he sits, lies or is getting up: waking, his stretch lifted him off the mattress)
          const upperOnly = walking || riding || (typeof keloClip !== 'undefined' && Boolean(keloClip.cur && keloClip.cur.A.hold));
          // (the arms that hold something stay with it: a wave took a hen up over his head)
          const busyArms = !holding ? null : Math.max(keloCarrySize(carriedObject).x, keloCarrySize(carriedObject).z) < 0.5 ? /^r(Arm|Elbow|Hand|Grip)/ : /^[lr](Arm|Elbow|Hand|Grip)/;
          for (const ch in pose) {
            if (upperOnly && !KELO_UPPER_CHANNELS.test(ch)) continue;
            if (busyArms && busyArms.test(ch)) continue;
            out[ch] = (out[ch] || 0) + (pose[ch] - (out[ch] || 0)) * em.w;
          }
        }
      }

      // --- His hips take his legs along: as he shifts his weight the sockets go with them, and both legs lean back to where his feet stand (not on a
      // seat or in a cab, whose own code places his hips)
      a.hipW = dampTo(a.hipW === undefined ? 1 : a.hipW, riding || resting || (typeof keloCabOwnsRoot === 'function' && keloCabOwnsRoot()) ? 0 : 1, 10, dt);
      const hips = out.bodyShift * a.hipW, leanBack = Math.asin(Math.max(-0.5, Math.min(0.5, hips / (KELO_THIGH + KELO_SHIN))));
      out.lLegZ -= leanBack; out.rLegZ -= leanBack; if (resting) { out.lFootZ += leanBack; out.rFootZ += leanBack; }

      // --- Beside something close his arms give way: forearms up and folded in front of him, each as much as its side needs (js/solid.js)
      const near = onFeet && !swimming && !skating && !holding && (walking || shuffle > 0.05) && typeof solidArmRoom === 'function' ? solidArmRoom(v) : null;
      const broad = (typeof keloSkinBuilt !== 'undefined' && keloSkinBuilt && KELO_FOLD_SKIN[keloSkinBuilt.skin]) || 0;
      for (const [n, s] of KELO_FOLD_SIDES) {
        const F = keloSpringTo(a[n + 'Fold'] || 0, a[n + 'FoldV'] || 0, near ? near[n] : 0, near && near[n] ? 8.5 : 8, dt), w = a[n + 'Fold'] = Math.max(0, F.x); a[n + 'FoldV'] = F.v;
        if (w < 0.004) continue;
        const swing = (out[n + 'ArmX'] || 0) * 0.15;   // (a little of the step stays in it)
        // (half way the elbow is drawn back: bending with the upper arm still, his hand swung a forearm's length out in front, into the bench)
        out[n + 'ArmX'] += KELO_FOLD_BACK * 4 * w * Math.max(0, 1 - w);
        for (const ch in KELO_FOLD) out[n + ch] += ((ch === 'ArmX' ? swing : 0) + (KELO_FOLD[ch] + broad * KELO_FOLD_BROAD[ch]) * (/[YZ]$/.test(ch) ? s : 1) - out[n + ch]) * w;
      }

      // --- Feet stay level with the ground under him (on top of any heel-and-toe roll)
      if (!resting) {
        out.lFootX -= out.lLegX + out.lKneeX;
        out.rFootX -= out.rLegX + out.rKneeX;
        out.lFootZ -= out.lLegZ;
        out.rFootZ -= out.rLegZ;
      }

      // --- Write it all back
      KELO_JOINTS.forEach(([name, get]) => get().rotation.set(out[name + 'X'], out[name + 'Y'], out[name + 'Z']));
      setKeloGrip(keloLeftHand, out.lGrip);
      setKeloGrip(keloRightHand, out.rGrip);
      // Blinking, his mood on his face, and the bounce of his antenna (js/kelo-body.js)
      if (typeof updateKeloFace === 'function') updateKeloFace(t, dt, resting);
      keloBody.position.set(out.bodyShift, KELO_HIP_Y + out.bodyLift, 0);
      keloHipsAt(keloLeftLeg, keloRightLeg, hips);
      // (climbing in or out of a Blender cab his height is the climb path's and his feet are on the treads,
      // js/kelo-cab.js: the clip's own lift would bob him off them)
      keloGroup.position.y += typeof keloCabOwnsRoot === 'function' && keloCabOwnsRoot() ? 0 : out.lift;
      keloGroup.rotation.set(a.groupX, a.yaw + out.yaw, a.groupZ);
      // Gliding onto a seat, the bed or into a cab with the clip (js/kelo-clips.js)
      if (typeof keloClipRoot === 'function') keloClipRoot(dt);
      // Sitting, standing and climbing in or out slide instead of popping (js/motion.js)
      if (typeof keloSmoothRoot === 'function') keloSmoothRoot(dt);
      // Feet on the real ground, hands on what he reaches for (js/kelo-ik.js)
      if (typeof keloApplyIK === 'function') keloApplyIK(t, dt, { walking, riding, resting });
      // On his surfboard in LA he is placed whole, on the water of this very frame (js/lasurfer.js)
      if (typeof laSurferFrame === 'function') laSurferFrame();

      if (holding) keloHoldInHands(riding || resting ? null : a.mode);
      // Things on their way into or out of his hands (js/kelo-handoff.js)
      if (typeof keloHandoffFrame === 'function') keloHandoffFrame(dt);
      // Soft things bend over his hands (js/softness.js)
      if (typeof softFrame === 'function') softFrame(dt);
      // and what he lies or sits on gives under him (js/softrest.js)
      if (typeof softRestFrame === 'function') softRestFrame(dt);
      // a big head keeps out of the machine he stands at (js/skins.js)
      if (typeof skinLook === 'function') skinLook(dt);
      if (typeof keloClipEndFrame === 'function') keloClipEndFrame();
      // His surfboard's leash, from where the board and his ankle are now (js/lasurfmark.js)
      if (typeof laSurfLeashFrame === 'function') laSurfLeashFrame();
    }

// Whatever he carries sits in his hands: held between them while carrying, and gripped like a tool while digging
// The way his palm faces (toward the thing in his fist), a unit vector in keloGroup's space
const _keloPalmA = new THREE.Vector3();
function keloPalmFacing(hand, out) {
      const s = hand.userData.side || 1;
      hand.localToWorld(_keloPalmA.set(0, -KELO_PALM, 0));
      hand.localToWorld(out.set(-s, -KELO_PALM, 0));
      keloGroup.worldToLocal(_keloPalmA);
      return keloGroup.worldToLocal(out).sub(_keloPalmA).normalize();
    }
// Where a carried thing's middle sits from its origin, upright, in keloGroup units (measured once)
function keloCarryCentre(obj) {
      const u = obj.userData;
      if (u.carryCentre) return u.carryCentre;
      const parent = obj.parent, p = obj.position.clone(), q = obj.quaternion.clone();
      if (parent) parent.remove(obj);
      obj.position.set(0, 0, 0); obj.quaternion.identity();
      obj.updateMatrixWorld(true);
      _keloCarryBox.setFromObject(obj);
      u.carryCentre = _keloCarryBox.isEmpty() ? new THREE.Vector3() : _keloCarryBox.getCenter(new THREE.Vector3());
      obj.position.copy(p); obj.quaternion.copy(q);
      if (parent) parent.add(obj);
      obj.updateMatrixWorld(true);
      return u.carryCentre;
    }

// How far his palms are out with what he carries as he walks (js/kelo-handoff.js keloHandoffKeep): it hangs between them, and is not to run off before them
// (s0: as far out as it was when his palms' places on it were taken. Left out, a crate he took walking ran 6 cm on before them)
const keloHeldShift = () => { const K = typeof keloHand !== 'undefined' && keloHand.keep; return K && K.on ? (K.shift || 0) + 0.1 * (K.s0 || 0) : 0; };
// Getting up from a seat or down on it he leans over what he has between his palms: his chest comes that much further out at its height (an empty salad bowl
// went 7 cm into it)
function keloSeatLean(y) {
      const w = typeof keloHand !== 'undefined' ? smoothstep(Math.max(keloHand.seatW || 0, keloHand.seat || 0)) : 0;
      return w > 0 && keloBody ? w * Math.max(0, Math.sin(keloBody.rotation.x)) * Math.max(0, y + 0.1 - KELO_HIP_Y) : 0;
    }
function keloHoldInHands(mode) {
      const obj = carriedObject;
      // A long tool at its real length: both hands on its handle, its head on the work (js/longtools.js)
      if (typeof keloLongHold === 'function' && keloLongHold(mode === null)) return;
      // (in one arm while his other hand is on a door, js/additive.js amDoor)
      if (obj.userData.armHold) { obj.position.copy(obj.userData.armHold.p); obj.quaternion.copy(obj.userData.armHold.q); return; }
      const oneHand = typeof keloClip !== 'undefined' && keloClip.hand === 'r';
      if (oneHand) {
        // In his right hand (a paintbrush, a trowel), turned by the clip's tool channels
        keloGroup.updateMatrixWorld(true);
        keloPalmLocal(keloRightHand, _keloHandL);
        if (!obj.userData.gripHeight) obj.userData.gripHeight = Math.max(0.05, keloCarrySize(obj).y * 0.8);
        obj.rotation.set(-0.2 + keloClipValue('tool'), keloClipValue('toolY'), keloClipValue('toolZ'));
        _keloGrip.set(0, obj.userData.gripHeight, 0).applyEuler(obj.rotation);
        obj.position.copy(_keloHandL).sub(_keloGrip);
        return;
      }
      if (mode !== 'dig' && mode !== 'walk' && mode !== 'idle' && !(keloLeftHand && keloRightHand)) {
        obj.position.x = 0;
        obj.position.z = 0.62;
        obj.rotation.set(0, 0, 0);
        return;
      }
      // (every other pose holds it between his palms like walking does, so it never floats in front of him)
      if (mode !== 'dig' && mode !== 'walk' && mode !== 'idle') mode = 'walk';
      keloGroup.updateMatrixWorld(true);
      keloPalmLocal(keloLeftHand, _keloHandL);
      keloPalmLocal(keloRightHand, _keloHandR);
      const handGap = _keloHandL.distanceTo(_keloHandR);
      _keloHandL.add(_keloHandR).multiplyScalar(0.5);
      const own = keloHandlesOf(obj);
      if (own) {
        // By its own two handles, at work, standing and walking alike: how far its foot swings out ahead and how far it is
        // held off his chest ease from the one to the other (setting off, it jumped 30 cm in a frame). Walking, it swings
        // its foot out ahead of him, turned in his fists: clear of the ground and his shins.
        const u = obj.userData, dt = keloAnim.dt || 0, band = keloCarryBand(obj), dig = mode === 'dig', off = dig ? 0 : Math.max(0, KELO_CHEST + keloCarrySize(obj).z / 2 - _keloHandL.z);
        u.tipped = u.tipped === undefined ? 0 : dampTo(u.tipped, dig ? 0.2 - keloClipValue('tool') : state.isWalking ? 0.6 : 0, 6, dt);
        u.heldOff = u.heldOff === undefined ? off : dampTo(u.heldOff, off, 6, dt);
        obj.rotation.set(-u.tipped, 0, 0);
        obj.position.copy(_keloHandL).sub(_keloGrip.set(band.x, own.y * obj.scale.x, band.z).applyEuler(obj.rotation));
        obj.position.z += u.heldOff;
        return;
      }
      if (mode === 'dig') {
        // Grip it near the top: the handle sits in his hands and the business end points down
        const frac = typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.A.grip || 0.8;
        obj.userData.gripHeight = Math.max(0.2, keloCarrySize(obj).y * frac);
        // (the clip swings it in all three axes: over his shoulder and down for a pickaxe, across and
        // down with a roll for an axe, turned over to tip a shovel's load off to the side)
        const cv = typeof keloClipValue === 'function' ? keloClipValue : () => 0;
        obj.rotation.set(-0.2 + cv('tool'), cv('toolY'), cv('toolZ'));
        _keloGrip.set(0, obj.userData.gripHeight, 0).applyEuler(obj.rotation);
        // a two-handed tool hangs from his right hand; his left hand holds the handle further along it
        // (js/kelo-clips.js keloToolReach puts it there)
        if (typeof keloToolSep === 'function' && keloToolSep() > 0) keloPalmLocal(keloRightHand, _keloHandL);
        obj.position.copy(_keloHandL).sub(_keloGrip);
      } else {
        // Something small or wide sits between his palms; something tall is held a third of the way up
        const size = keloCarrySize(obj), h = size.y;
        obj.rotation.set(0, 0, 0);
        const hang = obj.userData.hangAt;
        if (hang) { // a bag by its grab loop, in his right hand (hangLeft: a basket by its handle, in his left), its wide side along his way; it swings a little as he walks
          if (obj.userData.hangLeft) keloPalmLocal(keloLeftHand, _keloHandR);
          const u = obj.userData, S = obj.scale.x, sway = u.sway = dampTo(u.sway || 0, state.isWalking ? 1 : 0, 3, keloAnim.dt || 0), t = clock.elapsedTime;
          obj.rotation.set(sway * 0.07 * Math.sin(t * 9.5 - 0.9), Math.PI / 2, sway * 0.03 * Math.sin(t * 4.75), 'YXZ');
          obj.position.copy(_keloHandR).sub(_keloGrip.set(hang[0] * S, hang[1] * S, hang[2] * S).applyEuler(obj.rotation));
          return;
        }
        if (typeof softInOneHand === 'function' && softInOneHand(obj)) { // gloves, a cap, a rag: over his right hand, hanging from it (js/softness.js)
          obj.position.copy(_keloHandR).sub(keloCarryCentre(obj)); obj.position.y -= size.y * 0.2;
          return;
        }
        // (in one fist or between both palms: it doesn't go from the one to the other as his hands sway a little)
        const across = Math.max(size.x, size.z), u = obj.userData;
        // (nothing wider than a hand span and a half in one fist: a guitar stood 23 cm off his other hand. And not decided anew while
        // his arms come up with it: apart from the clip for a moment, he had a watering can in one fist for a few steps, BUG-173)
        const rising = typeof keloHand !== 'undefined' && (keloHand.up || keloHand.after);
        // (a thing of js/bites.js by the point of it that lies in his palm, leaning to his mouth; the point moves along as he eats it up)
        if (u.fist) {
          const F = u.fist, now = F.now || (F.now = F.at.slice()), S = obj.scale.x;
          for (let i = 0; i < 3; i++) now[i] = dampTo(now[i], F.at[i], 5, keloAnim.dt || 0);
          u.inFist = true;
          if (F.q) obj.quaternion.copy(F.q); else obj.rotation.set(F.tilt ? F.tilt[0] : 0, 0, F.tilt ? F.tilt[1] : 0);
          keloPalmFacing(keloRightHand, _keloGrip);
          obj.position.copy(_keloHandR).addScaledVector(_keloGrip, F.thick * S);
          obj.position.sub(_keloGrip.set(now[0] * S, now[1] * S, now[2] * S).applyQuaternion(obj.quaternion));
          return;
        }
        // (and what he has between his palms stays there: on a chair his hands lie wide apart, his notice went into one fist and hung beside the other hand all the way after, BUG-754)
        // (eaten on his feet: in the one hand that goes to his mouth, however wide it is, BUG-689)
        if (typeof keloClip !== 'undefined' && keloClip.cur && keloClip.cur.A.fist) u.inFist = true;
        else if (!(u.inFist === false && typeof keloHand !== 'undefined' && keloHand.keep && keloHand.keep.obj === obj && keloHand.keep.fits) && (u.inFist === undefined || !rising)) u.inFist = across < Math.min(handGap * (u.inFist === undefined ? 0.7 : u.inFist ? 0.85 : 0.5), u.inFist ? 0.5 : 0.45);
        if (u.inFist) {
          // too small to span his hands: it sits in his right fist, its side against his palm and its middle
          // level with the palm's (his fingers close round it), not hanging half below his hand
          keloPalmFacing(keloRightHand, _keloGrip);
          // (level with his palm: a hand tipped forward or down doesn't let it hang lower)
          if (Math.hypot(_keloGrip.x, _keloGrip.z) > 0.3) { _keloGrip.y = 0; _keloGrip.normalize(); }
          const half = Math.abs(_keloGrip.x) * size.x / 2 + Math.abs(_keloGrip.y) * size.y / 2 + Math.abs(_keloGrip.z) * size.z / 2;
          const c = keloCarryCentre(obj);
          obj.position.copy(_keloHandR).addScaledVector(_keloGrip, half).sub(c);
          return;
        }
        // (its own middle between his palms, wherever the model's origin is, and its back clear of his chest)
        const c = keloCarryCentre(obj), turn = obj.userData.carryTurn || 0, band = keloCarryBand(obj), cx = band.x, cz = band.z;
        obj.rotation.y = turn;
        obj.position.set(_keloHandL.x - cx, _keloHandL.y - keloCarryGripY(h, obj) - (c.y - h / 2), Math.max(_keloHandL.z - keloHeldShift(), KELO_CHEST + size.z / 2 + keloSeatLean(_keloHandL.y)) - cz);
        // (what hangs down before his thighs is held a little further off as he walks, eased: his knees went 5 cm into a printer, a cello, a bundle of logs)
        const low = state.isWalking && obj.position.y + c.y - h / 2 < KELO_STRIDE_Y ? 1 : 0; u.stride = u.stride === undefined ? low : dampTo(u.stride, low, 5, keloAnim.dt || 0); obj.position.z += 0.1 * u.stride;
      }
    }

function keloSkatePose(a, out, t, dt, v, yawRate, cycW, holding) {
      const m = typeof keloMotion !== 'undefined' ? keloMotion : null;
      const move = clamp01(Math.max(cycW, v / 1.2));
      const push = m ? (m.skatePush || 0) * move : 0;
      const foot = m ? m.skateFoot : 'L';
      const dir = foot === 'L' ? -1 : 1; // -1 = left pushes, +1 = right pushes
      const bank = m ? (m.bank || 0) : Math.max(-0.18, Math.min(0.18, yawRate * v * 0.12));

      // Athletic skating crouch: knees bent, slight forward torso lean
      const crouch = 0.12 + 0.18 * move + 0.06 * push;
      const kneeBend = 0.24 + 0.22 * move;
      out.bodyLift -= 0.025 + 0.03 * move;
      out.bodyX += 0.06 + crouch * 0.85;
      out.bodyZ -= bank * 0.85;
      out.headX -= (0.06 + crouch * 0.85) * 0.75;
      out.headZ += bank * 0.65;
      a.groupZ = dampTo(a.groupZ, -bank * 0.55, 8, dt);

      // Push-off leg extends back & laterally out; glide leg carries weight forward
      const pushHipX = 0.34 * push;
      const pushHipZ = dir * 0.28 * push;
      const pushKnee = -0.14 * push;
      const pushFoot = 0.26 * push;

      // Subtle staggered two-foot glide between pushes
      const glideSplit = (1 - push) * move * 0.12 * dir;
      if (foot === 'L') {
        out.lLegX += -kneeBend * 0.5 + pushHipX + glideSplit;
        out.lLegZ += pushHipZ - 0.04 * move;
        out.lKneeX += kneeBend + pushKnee;
        out.lFootX += pushFoot;
        out.rLegX += -kneeBend * 0.55 - glideSplit;
        out.rLegZ += 0.03 * move;
        out.rKneeX += kneeBend + 0.06 * push;
      } else {
        out.rLegX += -kneeBend * 0.5 + pushHipX + glideSplit;
        out.rLegZ += pushHipZ + 0.04 * move;
        out.rKneeX += kneeBend + pushKnee;
        out.rFootX += pushFoot;
        out.lLegX += -kneeBend * 0.55 - glideSplit;
        out.lLegZ -= 0.03 * move;
        out.lKneeX += kneeBend + 0.06 * push;
      }

      // Weight shift over the gliding skate
      out.bodyShift += -dir * (0.045 * push + 0.02 * move);
      out.bodyY += dir * (0.1 * push);

      // Counter-swinging arms + wide balance during glides
      if (!holding) {
        const armSwing = 0.42 * push * dir + Math.sin(t * 2.2) * 0.04 * (1 - push) * move;
        out.lArmX += -armSwing + 0.1 * move;
        out.rArmX += armSwing + 0.1 * move;
        out.lArmZ += -0.14 * move - Math.max(0, -bank) * 0.4;
        out.rArmZ += 0.14 * move + Math.max(0, bank) * 0.4;
        out.lElbowX += -0.25 * move;
        out.rElbowX += -0.25 * move;
      }
    }

function keloSwimPose(a, out, t, dt, v, yawRate, swim, holding) {
      const k = swim.k;
      const move = swim.lessonFloat ? 0 : clamp01(v / 0.9);
      const bob = Math.sin(t * 2.3) * 0.045;
      const waterY = (typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18);
      // Target root Y so his head/visor stays cleanly above the waterline
      const baseY = Number.isFinite(state.botAltitudeY) ? state.botAltitudeY : keloGroup.position.y;
      const floatY = swim.lessonFloat
        ? (waterY - 1.18 + bob)
        : (waterY - (1.42 - 0.34 * move) + bob);
      const wantY = baseY + (floatY - baseY) * k;
      out.lift += (wantY - keloGroup.position.y);

      if (swim.lessonFloat) {
        // Back-float lesson in the shallows: lie back, arms spread out, gentle flutter kick
        a.groupX = dampTo(a.groupX, -1.15, 3.5, dt);
        a.groupZ = dampTo(a.groupZ, Math.sin(t * 1.1) * 0.05, 4, dt);
        out.headX += 0.42;
        if (!holding) {
          out.lArmX += -0.35 + Math.sin(t * 2.0) * 0.12;
          out.rArmX += -0.35 + Math.cos(t * 2.0) * 0.12;
          out.lArmZ += -0.95;
          out.rArmZ += 0.95;
          out.lElbowX += -0.2;
          out.rElbowX += -0.2;
        }
        const kick = Math.sin(t * 4.5);
        out.lLegX += kick * 0.22;
        out.rLegX -= kick * 0.22;
        out.lKneeX += 0.18 + Math.max(0, -kick) * 0.18;
        out.rKneeX += 0.18 + Math.max(0, kick) * 0.18;
        return;
      }

      // Swimming forward (horizontal freestyle/crawl) vs treading water (upright sculling)
      const stroke = t * (2.6 + v * 1.1);
      const roll = move * Math.sin(stroke) * 0.22;
      a.groupX = dampTo(a.groupX, 0.96 * move * k, 4.5, dt);
      a.groupZ = dampTo(a.groupZ, roll - Math.max(-0.18, Math.min(0.18, yawRate * v * 0.12)), 5, dt);

      // Keep head tilted up so his visor stays above the surface
      out.headX += -0.62 * move * k;
      out.bodyZ += roll * 0.45;

      // Flutter kick
      const kickFreq = move > 0.1 ? 6.5 : 3.2;
      const kickAmp = move > 0.1 ? 0.34 : 0.18;
      const kick = Math.sin(t * kickFreq);
      out.lLegX += kick * kickAmp;
      out.rLegX -= kick * kickAmp;
      out.lKneeX += 0.22 + Math.max(0, -kick) * 0.28;
      out.rKneeX += 0.22 + Math.max(0, kick) * 0.28;
      out.lFootX += 0.35 * move;
      out.rFootX += 0.35 * move;

      // Alternating crawl strokes when moving; gentle sculling when treading water
      if (!holding) {
        if (move > 0.15) {
          const sL = stroke, sR = stroke + Math.PI;
          out.lArmX += -1.35 + Math.cos(sL) * 1.25;
          out.rArmX += -1.35 + Math.cos(sR) * 1.25;
          out.lArmZ += -0.22 - Math.max(0, Math.sin(sL)) * 0.35;
          out.rArmZ += 0.22 + Math.max(0, Math.sin(sR)) * 0.35;
          out.lElbowX += -0.35 - Math.max(0, -Math.sin(sL)) * 0.55;
          out.rElbowX += -0.35 - Math.max(0, -Math.sin(sR)) * 0.55;
        } else {
          const scull = Math.sin(t * 2.8);
          out.lArmX += -0.45 + scull * 0.25;
          out.rArmX += -0.45 - scull * 0.25;
          out.lArmZ += -0.55 - Math.cos(t * 2.8) * 0.25;
          out.rArmZ += 0.55 + Math.cos(t * 2.8) * 0.25;
          out.lElbowX += -0.5;
          out.rElbowX += -0.5;
        }
      }
    }


