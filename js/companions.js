// Kelo-bot-1 — js/companions.js
// Loaded after wildlife.js. Two features from js/wishfeatures.js that keep Kelo-1 company:
// - friend: a small robot on one wheel, cream-white and orange, with a name he picked. It roams
//   near him, comes when he calls (rolling over, never popping up beside him), keeps him company
//   while he works (it watches; it can't do the work), hands him tools at the welding table when he
//   has called it along, and keeps watch by his bed at night when it gets there.
// - pet: a dog (or a cat, if that's what he asked for) that roams near him, comes when called,
//   plays real fetch by the house (the ball flies, bounces and rolls, the dog has to reach it and
//   bring it back), eats the treats he carries over from his own supplies, and sleeps on the rug.
// Both only read keloGroup's position and rotation (never his body parts), so they keep working
// whatever his body looks like.
//
// Real sizes, at 1.6 world units per metre (js/sitedata.js):
// - the dog is a medium dog like a border collie (withers 0.46-0.56 m): its back is 0.50 m up, the
//   top of its head 0.61 m, nose to tail 0.91 m, 0.32 m wide;
// - the cat is a domestic short-hair (shoulder 0.23-0.25 m): the same model at 0.55, back 0.28 m,
//   head top 0.34 m, 0.50 m long;
// - the robot is about the size of a child-height home robot: 1.06 m to the antenna tip, 0.49 m
//   wide, on one wheel 0.275 m across (radius 0.22 units after its 1.1 scale);
// - the fetch ball is a tennis ball, 6.7 cm across.
//
// Every timer that drives what they do runs on the game clock (seconds since the page started, the
// same `t` that moves them), not on Date.now(). Nothing in the per-frame update allocates: paths are
// planned only when a goal changes or they get stuck, at most about once a second each.

const COMPANION_U = 1.6;                       // world units per metre
const COMPANION_TRAIL_STEP = 0.35;
const COMPANION_CALL_SECS = 20;                // how long a Call keeps them following him
const COMPANION_CALL_DURATION_MS = COMPANION_CALL_SECS * 1000;   // (kept for older callers)
// Speeds and accelerations, m/s converted to units/s. Dog: walk 1.3, trot 2.6, gallop 6 m/s;
// a playful dog accelerates at about 6 m/s². Cat: walk 0.8, trot 1.5, a dash at 4 m/s.
// hz: stride frequency at that speed (a medium dog walks about 1.6 strides/s, trots 2.6, gallops 3).
// duty: the share of a stride a foot is on the ground. leg: hip to paw in model units.
const PET_SPECIES = {
  dog: { scale: 1, walk: 1.3 * COMPANION_U, trot: 2.6 * COMPANION_U, gallop: 6.0 * COMPANION_U, accel: 6 * COMPANION_U, turn: 5,
    hz: { walk: 1.6, trot: 2.6, gallop: 3.0 }, keep: 1.4, nose: 0.79 },
  cat: { scale: 0.55, walk: 0.8 * COMPANION_U, trot: 1.5 * COMPANION_U, gallop: 4.0 * COMPANION_U, accel: 6 * COMPANION_U, turn: 6,
    hz: { walk: 1.9, trot: 3.0, gallop: 3.6 }, keep: 1.0, nose: 0.79 }
};
const PET_LEG = 0.44;
const PET_GAITS = {
  // fraction of a stride each leg is behind: [front-left, front-right, hind-left, hind-right]
  walk: { off: [0.25, 0.75, 0, 0.5], duty: 0.62, bob: 0.012 },        // lateral-sequence walk, four beats
  trot: { off: [0, 0.5, 0.5, 0], duty: 0.5, bob: 0.03 },              // diagonal pairs
  gallop: { off: [0, 0.1, 0.65, 0.55], duty: 0.35, bob: 0.06 }        // rotary gallop
};
const PET_MAX_SWING = 0.68;   // radians; past this the stride frequency rises instead
// Robot: rolls at about a brisk walk (1.0-1.4 m/s), 2.4 m/s at most, and speeds up at 1.5 m/s²
const BOT_SPEC = { roam: 1.0 * COMPANION_U, walk: 1.4 * COMPANION_U, run: 2.4 * COMPANION_U, accel: 1.5 * COMPANION_U, turn: 3, wheelR: 0.22, keep: 1.05 };
const COMPANION_BALL_R = 0.0335 * COMPANION_U;  // a tennis ball: 6.7 cm across
const COMPANION_G = 9.81 * COMPANION_U;         // gravity in units/s²
const COMPANION_TREAT_EAT_SECS = 2.5;
const COMPANION_TREAT_WAIT = { ms: 20000 };
const COMPANION_TREAT_REACH = 1.2;   // how far his hand reaches crouching (0.75 m)   // how long he waits for the pet to come for a treat

// Spots round the house. companionHomeSpot fills one shared object per spot (used every frame);
// COMPANION_HOME's getters hand out a fresh copy for callers that keep it.
const _companionHomeOut = { bedside: { x: 0, z: 0 }, rug: { x: 0, z: 0 }, weld: { x: 0, z: 0 }, yard: { x: 0, z: 0 } };
function companionHomeSpot(which) {
      const o = _companionHomeOut[which];
      if (which === 'weld') {
        const w = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.weld) || { x: -1.2, z: -14.7 };
        o.x = w.x - 1.15; o.z = w.z + 2.0;
        return o;
      }
      const h = (typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.house) || (typeof HOUSE !== 'undefined' ? HOUSE : { x: -9.5, z: -15.2 });
      if (which === 'bedside') { o.x = h.x - 0.6; o.z = h.z - 1.0; }
      else if (which === 'rug') { o.x = h.x - 1.1; o.z = h.z + 1.3; }
      else { o.x = h.x - 3.7; o.z = h.z + 6.1; }
      return o;
    }
const COMPANION_HOME = {
  get bedside() { const o = companionHomeSpot('bedside'); return { x: o.x, z: o.z }; },
  get rug() { const o = companionHomeSpot('rug'); return { x: o.x, z: o.z }; },
  get weld() { const o = companionHomeSpot('weld'); return { x: o.x, z: o.z }; },
  get yard() { const o = companionHomeSpot('yard'); return { x: o.x, z: o.z }; }
};

let companionTrail = [];       // where Kelo-1 has walked lately, used while they follow him
let companionBot = null;       // { group, wheel, body, head, eyes, antennaTip, armL, armR, crate, tool, pos, heading, ... }
let companionPet = null;       // { group, kind, head, tail, legs, pos, heading, ... }
let companionBubbleEl = null;
let petBubbleEl = null;
let companionViewportEl = null;
let companionBubbleUntil = 0;
let petBubbleUntil = 0;
let companionNextChat = 0;
let companionNextDiary = 0;
let companionWasSleeping = false;
let companionWeldSince = 0;
let companionFetch = null;     // the fetch game in progress: { phase, ball, petGoal, ... }
let companionTreat = null;     // a treat he put down: { mesh, x, z, eatenFor }
const companionLostTreats = [];   // treats left lying where he couldn't get back to them: the pet finds them later
let companionLooseBall = null; // the ball, when a game ended with it out where he couldn't reach it: { x, y, z, state }
let companionPetHappyUntil = 0;   // game-clock seconds
let companionLastBarkAt = 0;
let companionGameClock = 0;    // the latest frame time (seconds), for code that runs between frames
const _companionBubbleVec = new THREE.Vector3();
const COMPANION_NOWHERE = { x: 999, z: 999 };
const _companionTrailOut = { x: 0, z: 0 };
const _companionSep = { x: 0, z: 0 };

// --- The world clock, read once a second (worldNow and isRaining build new objects) -----------
const companionWorld = { at: -10, night: false, hour: 12, season: 'Summer', raining: false };
function companionWorldTick(t) {
      if (t - companionWorld.at < 1 && t >= companionWorld.at) return companionWorld;
      companionWorld.at = t;
      const w = typeof worldNow === 'function' ? worldNow() : null;
      companionWorld.night = Boolean(w && w.isNight);
      companionWorld.hour = w ? w.hour : 12;
      companionWorld.season = w ? w.season : 'Summer';
      companionWorld.raining = typeof isRaining === 'function' ? Boolean(isRaining()) : false;
      return companionWorld;
    }

// --- Kelo-1's trail: when called they follow in his footsteps, through doors and round buildings
function recordCompanionTrail() {
      const p = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null;
      if (!p) return;
      const last = companionTrail[companionTrail.length - 1];
      if (!last || Math.hypot(p.x - last.x, p.z - last.z) > COMPANION_TRAIL_STEP) {
        // A jump (a ride, a trip into a basement) starts a fresh trail
        if (last && Math.hypot(p.x - last.x, p.z - last.z) > 6) companionTrail.length = 0;
        // (the oldest point is reused, so a long walk doesn't allocate every step)
        const pt = companionTrail.length >= 60 ? companionTrail.shift() : { x: 0, z: 0 };
        pt.x = p.x; pt.z = p.z;
        companionTrail.push(pt);
      }
    }

// The point on his trail about `behind` units back from where he is now (one shared result)
function companionTrailPoint(behind) {
      const out = _companionTrailOut;
      let left = behind;
      for (let i = companionTrail.length - 1; i > 0; i--) {
        const a = companionTrail[i], b = companionTrail[i - 1];
        const seg = Math.hypot(a.x - b.x, a.z - b.z);
        if (seg >= left) { out.x = a.x + (b.x - a.x) * (left / seg); out.z = a.z + (b.z - a.z) * (left / seg); return out; }
        left -= seg;
      }
      const first = companionTrail[0];
      if (first) { out.x = first.x; out.z = first.z; }
      else { out.x = state.botPos.x; out.z = state.botPos.z; }
      return out;
    }

function companionSignedAngleDiff(from, to) {
      let d = to - from;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    }

function companionAngleTo(cur, target, rate, dt) {
      return cur + companionSignedAngleDiff(cur, target) * (1 - Math.exp(-rate * dt));
    }

function companionGroundY(x, z) {
      return typeof getIslandGroundHeight === 'function' ? getIslandGroundHeight(x, z) : getAnalyticalGroundHeight(x, z);
    }

function companionSlopePitch(x, z, heading, span = 0.45) {
      const fx = Math.sin(heading) * span;
      const fz = Math.cos(heading) * span;
      const groundFn = typeof getAnalyticalGroundHeight === 'function' ? getAnalyticalGroundHeight : companionGroundY;
      const yFwd = groundFn(x + fx, z + fz);
      const yBack = groundFn(x - fx, z - fz);
      return Math.max(-0.45, Math.min(0.45, -Math.atan2(yFwd - yBack, span * 2)));
    }

function companionUpdateGround(c, x, z, heading, span, asleep) {
      const movedEnough = c._groundY === undefined || Math.hypot(x - c._groundX, z - c._groundZ) > 0.02;
      if (movedEnough) {
        c._groundY = companionGroundY(x, z);
        c._groundX = x;
        c._groundZ = z;
      }
      if (!asleep && (movedEnough || c._targetPitch === undefined || Math.abs(companionSignedAngleDiff(c._pitchHeading || 0, heading)) > 0.05)) {
        c._targetPitch = companionSlopePitch(x, z, heading, span);
        c._pitchHeading = heading;
      }
      const out = c._groundOut || (c._groundOut = { gy: 0, targetPitch: 0 });
      out.gy = c._groundY;
      out.targetPitch = asleep ? 0 : (c._targetPitch || 0);
      return out;
    }

// --- Where they may go ---------------------------------------------------------------------------
function companionLakeMaxZ(x = 0) {
      return typeof siteShoreZ === 'function' && typeof SITE !== 'undefined' && SITE.southShore ? siteShoreZ(x) - 0.35 : 7.15;
    }

// Water is the lake, nothing else. At home the only water body is the lake south of SITE.lake.shoreZ
// (js/sitedata.js); north of the beach the ground can sit a little below the lake's level (the town
// is at about -0.25 against WATER_LEVEL -0.18) and is still dry ground, so height alone is only
// asked on the wet sand by the shore.
const COMPANION_SHORE_BAND = 1.5;
function companionInWater(x, z) {
      if (z > companionLakeMaxZ(x)) return true;
      const shore = companionLakeMaxZ(x) + 0.35;
      if (z < shore - COMPANION_SHORE_BAND) return false;
      const level = typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18;
      return typeof getAnalyticalGroundHeight === 'function' && level - getAnalyticalGroundHeight(x, z) > -0.08;
    }

// Places they keep out of, by their shape (not by name): the lake, the Disposal Pit's hole, the
// works sites and the vehicle yard (machines move there), and the fenced farm (its fences and
// animals: they wait outside the gate). Their house, the town and the roads are fine.
function companionNoGo(x, z) {
      if (companionInWater(x, z)) return 'the lake';
      if (typeof DISPOSAL_PIT !== 'undefined' && Math.hypot(x - DISPOSAL_PIT.x, z - DISPOSAL_PIT.z) < DISPOSAL_PIT.r + 0.6) return 'the Disposal Pit';
      if (typeof onReservedSite === 'function' && onReservedSite(x, z, 0.5)) return 'a works site';
      if (typeof inParkingArea === 'function' && inParkingArea(x, z, 0.5)) return 'the vehicle yard';
      const farm = typeof state !== 'undefined' && state.farm;
      if (farm && farm.site && farm.land && farm.land.fenced > 0) {
        const s = farm.site;
        if (x > s.minX - 0.5 && x < s.maxX + 0.5 && z > s.minZ - 0.5 && z < s.maxZ + 0.5) return 'the farm';
      }
      return null;
    }

// (among: only these are asked, what stands near it, companionThings. Asked of every thing in the world its walk cost 0.35 to 0.55 ms a frame in a grown game, live 0.15)
function companionPosBlocked(x, z, goal, among) {
      if (companionNoGo(x, z)) return true;
      if (among) { const tgt = goal || COMPANION_NOWHERE; for (const o of among) if (!obstacleHoldsTarget(o, tgt) && obstacleProbe(o, x, z).d < KELO_RADIUS) return true; return false; }
      if (typeof pointBlocked === 'function' && pointBlocked(x, z, goal || COMPANION_NOWHERE)) return true;
      return false;
    }

function companionSafeSpot(x, z, goal) {
      const maxZ = companionLakeMaxZ(x);
      const cz = Math.min(maxZ, z);
      if (!companionPosBlocked(x, cz, goal)) return { x, z: cz };
      for (let r = 0.6; r <= 3.0; r += 0.6) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
          const tx = x + Math.cos(a) * r;
          const tz = Math.min(maxZ, cz + Math.sin(a) * r);
          if (!companionPosBlocked(tx, tz, goal)) return { x: tx, z: tz };
        }
      }
      return { x, z: cz };
    }

// What stands within some 12 units of it, kept while it walks about there (js/scene.js obstaclesNear); undefined: all there is
function companionThings(c) { return typeof obstaclesNear === 'function' && typeof obstacleHoldsTarget === 'function' ? obstaclesNear(c.pos.x, c.pos.z, c.nearThings || (c.nearThings = { of: null })) : undefined; }
function companionMinObstacleDist(x, z, goal, among = typeof worldObstacles === 'undefined' ? [] : worldObstacles) {
      if (typeof worldObstacles === 'undefined' || typeof obstacleProbe !== 'function') return Infinity;
      const tgt = goal || COMPANION_NOWHERE;
      let minD = Infinity;
      for (const o of among) {
        if (typeof obstacleHoldsTarget === 'function' && obstacleHoldsTarget(o, tgt)) continue;
        const d = obstacleProbe(o, x, z).d;
        if (d < minD) minD = d;
      }
      return minD;
    }

// Already in a blocked spot (built there, or a wall went up round it): a step that gets it further
// from the nearest obstacle is allowed, so it can always work its way out
function companionEscapesBlock(cx, cz, tx, tz, goal, among) {
      if (!companionPosBlocked(tx, tz, goal, among)) return true;
      const maxZ = companionLakeMaxZ(cx);
      if (cz > maxZ && tz < cz) return true;
      // Inside a keep-out area (a save from before, or a works site marked round it): it may walk out
      if (companionNoGo(cx, cz)) return true;
      const curD = companionMinObstacleDist(cx, cz, goal, among);
      const nextD = companionMinObstacleDist(tx, tz, goal, among);
      if (curD < (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.55) && nextD > curD + 1e-4) return true;
      return false;
    }

// The way out of a margin it may no longer be in. For a ball beside a wall the wall's margin is open to it; with the next goal it is shut again and it stood there
// for as long as that lasted, a planned way before it whose first step was not allowed (11 of 26 balls round the yard, 20 s and more behind the house). The nearest
// free spot it gets to without coming nearer to anything on the way; null when there is none
function companionWayOut(c, goal) {
      // (near: at most 8, further off nothing is known of here. Of the things near it only those that can come so close on the 3 units it looks round)
      const x = c.pos.x, z = c.pos.z, tgt = goal || COMPANION_NOWHERE, all = companionThings(c), near = Math.min(8, companionMinObstacleDist(x, z, goal, all)), maxZ = companionLakeMaxZ(x);
      const among = (all || (typeof worldObstacles === 'undefined' ? [] : worldObstacles)).filter(o => !(Math.hypot(o.x - x, o.z - z) - (o.hw !== undefined ? Math.hypot(o.hw, o.hd || 0) : o.r || 0) > Math.max(near, 0.6) + 3.1));
      const been = new Array(16).fill(0);   // (how far each way has been walked, tenths of a unit; -1: it comes nearer to something, there and all further on)
      for (let n = 1; n <= 15; n++) for (let i = 0; i < 16; i++) {
        if (been[i] < 0) continue;
        const a = i * Math.PI / 8, sx = Math.cos(a), sz = Math.sin(a), tx = x + sx * n * 0.2, tz = z + sz * n * 0.2;
        if (tz > maxZ || companionPosBlocked(tx, tz, tgt, typeof obstacleHoldsTarget === 'function' ? among : undefined)) continue;
        while (been[i] >= 0 && been[i] < n * 2 - 1) { const q = (been[i] + 1) * 0.1; been[i] = companionMinObstacleDist(x + sx * q, z + sz * q, goal, among) >= near - 0.03 ? been[i] + 1 : -1; }
        if (been[i] >= 0) return { x: tx, z: tz };
      }
      return null;
    }

// --- Paths: the game's A* (js/scene.js findPath), only when the goal changes or they are stuck ---
function companionNavState(c) {
      return c.nav || (c.nav = { path: [], idx: 0, gx: NaN, gz: NaN, goal: { x: 0, z: 0 }, nextPlanAt: -1, direct: true, plans: 0 });
    }

function companionPlan(c, gx, gz, t) {
      const N = companionNavState(c);
      N.gx = gx; N.gz = gz;
      N.goal.x = gx; N.goal.z = gz;
      N.nextPlanAt = t + 1;
      N.idx = 0;
      N.path.length = 0;
      N.plans++;
      const direct = typeof segmentClear !== 'function' || segmentClear(c.pos.x, c.pos.z, gx, gz, N.goal);
      if (direct) {
        // The walls are clear; the keep-out areas (the A* grid doesn't know them) get a way round
        const via = companionNoGoDetour(c.pos.x, c.pos.z, gx, gz);
        if (via) { N.path.push(via); N.direct = false; return; }
      }
      if (direct || typeof findPath !== 'function') { N.direct = true; return; }
      // findPath is Kelo's own walker's: keep his "partial path" flag as it was
      const keep = typeof currentPathPartial !== 'undefined' ? currentPathPartial : false;
      let path = null;
      try { path = findPath({ x: c.pos.x, z: c.pos.z }, { x: gx, z: gz }); } catch (e) { path = null; }
      if (typeof currentPathPartial !== 'undefined') currentPathPartial = keep;
      if (!path || !path.length) { N.direct = true; return; }
      for (let i = 0; i < path.length; i++) N.path.push(path[i]);
      N.direct = false;
    }

// A straight line that crosses a keep-out area (the pit, a works site, the vehicle yard): a waypoint
// off to the side that both legs clear, or null if the line is fine (planning time only)
function companionNoGoLineHit(ax, az, bx, bz) {
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
      const startIn = companionNoGo(ax, az);
      for (let i = 1; i < n; i++) {
        const k = i / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k;
        if (companionNoGo(x, z) && !(startIn && k < 0.35)) return k;
      }
      return -1;
    }
function companionNoGoDetour(ax, az, bx, bz) {
      const k = companionNoGoLineHit(ax, az, bx, bz);
      if (k < 0) return null;
      const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1, px = -dz / len, pz = dx / len;
      const mx = ax + dx * k, mz = az + dz * k;
      for (const off of [4, 7, 11, 16]) {
        for (const side of [1, -1]) {
          const wx = mx + px * off * side, wz = Math.min(companionLakeMaxZ(wx) - 0.5, mz + pz * off * side);
          if (companionPosBlocked(wx, wz, null)) continue;
          if (companionNoGoLineHit(ax, az, wx, wz) >= 0 || companionNoGoLineHit(wx, wz, bx, bz) >= 0) continue;
          if (typeof segmentClear === 'function' && (!segmentClear(ax, az, wx, wz, COMPANION_NOWHERE) || !segmentClear(wx, wz, bx, bz, COMPANION_NOWHERE))) continue;
          return { x: wx, z: wz };
        }
      }
      return null;
    }

// Where to steer this frame: the next waypoint, or the goal itself once the way is clear
function companionWaypoint(c, gx, gz, t, out) {
      const N = companionNavState(c);
      const goalMoved = !(Math.abs(gx - N.gx) < 1.2 && Math.abs(gz - N.gz) < 1.2);
      if ((goalMoved || (c.stuckTime > 1.0 && !N.direct)) && t >= N.nextPlanAt) companionPlan(c, gx, gz, t);
      else if (c.stuckTime > 1.0 && N.direct && t >= N.nextPlanAt) companionPlan(c, gx, gz, t);
      if (!N.direct) {
        while (N.idx < N.path.length && Math.hypot(N.path[N.idx].x - c.pos.x, N.path[N.idx].z - c.pos.z) < 0.45) N.idx++;
        // (an A* path ends at the goal itself; a detour is a single waypoint before it)
        const last = N.path.length - (N.path.length === 1 ? 0 : 1);
        if (N.idx < last) { out.x = N.path[N.idx].x; out.z = N.path[N.idx].z; return out; }
      }
      out.x = gx; out.z = gz;
      return out;
    }

// Out of the way of a machine that is moving: his robot friend stood behind the electric forklift as it backed out with a pallet, 1.1 m deep in it
// (2026-12-28). Near one that went anywhere in the last seconds they step aside, across its way, and further off before and behind it than beside it
const COMPANION_VEHICLE = { near: 16, still: 4, side: 1.3, ends: 4.5, push: 2.5 };
const companionVehicles = new Map();   // (vehicle id: where it was, and when it last moved)
function companionFromVehicles(c, out) {
      if (typeof vehicleMeshes === 'undefined' || !state.vehicles || typeof drvSize !== 'function') return out;
      const K = COMPANION_VEHICLE, t = companionGameClock;
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id]; if (!m || !m.position) continue;
        const p = m.position, dx = c.pos.x - p.x, dz = c.pos.z - p.z; let w = companionVehicles.get(v.id);
        if (!w) companionVehicles.set(v.id, w = { x: p.x, z: p.z, at: -1e9 });
        if (Math.hypot(p.x - w.x, p.z - w.z) > 0.05) { w.x = p.x; w.z = p.z; w.at = t; }
        if (Math.hypot(dx, dz) > K.near || (t - w.at > K.still && state.riding !== v.id)) continue;
        const me = drvSize(v, m), h = m.rotation.y + Math.PI / 2, fx = Math.sin(h), fz = Math.cos(h);   // (vehicles look along +x of their mesh)
        const along = dx * fx + dz * fz - (me.cx || 0), across = dx * fz - dz * fx, L = me.len / 2 + K.ends, W = me.half + K.side;
        if (Math.abs(along) >= L || Math.abs(across) >= W) continue;
        const side = across >= 0 ? 1 : -1, k = K.push * (0.4 + 0.6 * (1 - Math.abs(across) / W));
        out.x += fz * side * k; out.z += -fx * side * k;
      }
      return out;
    }

// Keep apart: from the other companion, and out of Kelo-1's body (and out of his way when he walks)
function companionSeparation(c, keep, out) {
      out.x = 0; out.z = 0;
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : null;
      if (kp) {
        const dx = c.pos.x - kp.x, dz = c.pos.z - kp.z, d = Math.hypot(dx, dz);
        if (d < keep && d > 1e-4) { const k = (keep - d) / keep; out.x += dx / d * k * 2; out.z += dz / d * k * 2; }
        // In front of him while he walks: step to the side
        if (state.isWalking && keloGroup && d < 2.4 && d > 1e-4) {
          const fx = Math.sin(keloGroup.rotation.y), fz = Math.cos(keloGroup.rotation.y);
          const ahead = (dx * fx + dz * fz) / d;
          if (ahead > 0.6) { const side = (dx * fz - dz * fx) >= 0 ? 1 : -1; out.x += fz * side * 0.8; out.z += -fx * side * 0.8; }
        }
      }
      const other = c === companionBot ? companionPet : companionBot;
      if (other) {
        const gap = (c === companionBot ? 0.4 : 0.5 * (c.species ? c.species.scale : 1)) + (other === companionBot ? 0.4 : 0.5 * (other.species ? other.species.scale : 1)) + 0.25;
        const dx = c.pos.x - other.pos.x, dz = c.pos.z - other.pos.z, d = Math.hypot(dx, dz);
        if (d < gap) {
          const k = (gap - d) / gap;
          if (d > 1e-4) { out.x += dx / d * k * 2; out.z += dz / d * k * 2; }
          else { out.x += c === companionBot ? 1 : -1; }
        }
      }
      return companionFromVehicles(c, out);
    }

// Move toward a goal: speed changes no faster than `accel`, the heading turns at a real rate, it
// slows down to stop at the goal, and it slides along walls. Returns the distance moved.
const _companionWp = { x: 0, z: 0 };
function companionStep(c, goal, speed, dt, opts) {
      const among = companionThings(c);
      const t = companionGameClock;
      const accel = (opts && opts.accel) || 6;
      const turn = (opts && opts.turn) || 4;
      const keep = (opts && opts.keep) || 0;
      const arrive = (opts && opts.arrive) || 0.25;
      const dg = Math.hypot(goal.x - c.pos.x, goal.z - c.pos.z);
      let wp = dg > arrive ? companionWaypoint(c, goal.x, goal.z, t, _companionWp) : null;
      if (c.wayOut && (Math.hypot(c.wayOut.x - c.pos.x, c.wayOut.z - c.pos.z) < 0.08 || t > c.wayOut.until)) { c.wayOut = null; c.stuckTime = 0; const N = companionNavState(c); N.gx = NaN; N.nextPlanAt = t; }   // (free: the way anew from here)
      else if (!c.wayOut && wp && c.stuckTime > 0.7 && !(t < (c.wayOutNext || 0)) && companionPosBlocked(c.pos.x, c.pos.z, goal, among)) { c.wayOutNext = t + 1; c.wayOut = companionWayOut(c, goal); if (c.wayOut) c.wayOut.until = t + 4; else c.wayOutNext = t + 5; }
      if (c.wayOut && wp) { wp = _companionWp; wp.x = c.wayOut.x; wp.z = c.wayOut.z; }
      const sep = keep ? companionSeparation(c, keep, _companionSep) : null;
      let dirX = 0, dirZ = 0;
      if (wp) {
        const dx = wp.x - c.pos.x, dz = wp.z - c.pos.z, d = Math.hypot(dx, dz) || 1;
        dirX = dx / d; dirZ = dz / d;
      }
      const sepMag = sep ? Math.hypot(sep.x, sep.z) : 0;
      if (sepMag > 0.01) { dirX += sep.x; dirZ += sep.z; }
      // Stop gently at the goal: no faster than it can still brake for
      let want = wp ? Math.min(speed, Math.sqrt(2 * accel * 0.7 * Math.max(0, dg - arrive * 0.6)) + 0.15) : 0;
      // Close to the goal it slows so its turning circle (speed / turn rate) fits inside the distance
      // left: no circling round the spot
      if (wp) want = Math.min(want, Math.max(0.05, dg * turn * 0.5));
      if (sepMag > 0.05) want = Math.max(want, Math.min(speed, 0.6 + sepMag));
      const dirLen = Math.hypot(dirX, dirZ);
      if (dirLen > 1e-4) {
        const wantHeading = Math.atan2(dirX, dirZ);
        const diff = companionSignedAngleDiff(c.heading, wantHeading);
        c.heading += Math.max(-turn * dt, Math.min(turn * dt, diff));
        // A sharp turn needs a slower pace (it pivots instead of skidding)
        if (Math.abs(diff) > 1.2) want = Math.min(want, speed * 0.35);
      } else want = 0;
      const dv = want - c.speed;
      c.speed += Math.max(-accel * 1.5 * dt, Math.min(accel * dt, dv));
      if (c.speed < 0.005) { c.speed = 0; return 0; }
      const step = c.speed * dt;
      const nx = c.pos.x + Math.sin(c.heading) * step;
      const nz = c.pos.z + Math.cos(c.heading) * step;
      let fx = nx, fz = nz;
      if (companionPosBlocked(nx, nz, goal, among)) {
        const wasBlocked = companionPosBlocked(c.pos.x, c.pos.z, goal, among);
        if (wasBlocked && c.wayOut && wp && Math.hypot(nx - wp.x, nz - wp.z) < Math.hypot(c.pos.x - wp.x, c.pos.z - wp.z)) {
          fx = nx; fz = nz;
        } else if (wasBlocked && companionEscapesBlock(c.pos.x, c.pos.z, nx, nz, goal, among)) {
          fx = nx; fz = nz;
        } else if (!companionPosBlocked(nx, c.pos.z, goal, among)) {
          fz = c.pos.z;
        } else if (!companionPosBlocked(c.pos.x, nz, goal, among)) {
          fx = c.pos.x;
        } else {
          fx = c.pos.x; fz = c.pos.z;
          // Against something: it brakes (no dead stop in one frame)
          c.speed = Math.max(0, c.speed - accel * 2 * dt);
        }
      }
      fz = Math.min(fz, companionLakeMaxZ(fx));
      const moved = Math.hypot(fx - c.pos.x, fz - c.pos.z);
      c.pos.x = fx;
      c.pos.z = fz;
      return moved;
    }

function companionIsNightOrSleep() {
      if (keloAsleepInBed()) return true;
      return companionWorld.night;
    }

// A spot to stroll to within a home range round Kelo-1 (a dog stays within a few dozen metres of its
// person): `minR`..`maxR` units from him, inside the world, on dry open ground
function companionPickRoamTarget(c) {
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      const R = c === companionBot ? [3, 16] : c.kind === 'cat' ? [2.5, 9] : [3, 13];
      const maxZ = companionLakeMaxZ(kp.x);
      const minX = typeof WORLD_MIN_X === 'number' ? WORLD_MIN_X + 1 : -59, maxX = typeof WORLD_MAX_X === 'number' ? WORLD_MAX_X - 1 : 59;
      const minZ = typeof WORLD_MIN_Z === 'number' ? WORLD_MIN_Z + 1 : -59;
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2, r = R[0] + Math.random() * (R[1] - R[0]);
        const x = Math.max(minX, Math.min(maxX, kp.x + Math.sin(a) * r));
        const z = Math.max(minZ, Math.min(maxZ - 0.5, kp.z + Math.cos(a) * r));
        if (Math.hypot(x - c.pos.x, z - c.pos.z) < 1.5) continue;
        if (!companionPosBlocked(x, z, null)) {
          c.target.x = x;
          c.target.z = z;
          return;
        }
      }
      // Nowhere open round him (he is inside somewhere): back toward him
      c.target.x = kp.x;
      c.target.z = Math.min(maxZ - 0.5, kp.z);
    }

function companionPickActiveJobSite(c) {
      const sites = [];
      // 1. Active build site
      if (typeof state !== 'undefined') {
        if (state.isBuilding && state.botPos) {
          sites.push({ x: state.botPos.x - 1.5, z: state.botPos.z + 1.2, label: 'the build site', kind: 'build' });
        }
        if (Array.isArray(state.projects)) {
          for (let i = 0; i < state.projects.length; i++) {
            const p = state.projects[i];
            if (p && (p.status === 'gathering' || p.status === 'building')) {
              const w = companionHomeSpot('weld');
              const px = Number.isFinite(p.x) ? p.x : (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.weld ? TOWN_LOCATIONS.weld.x : w.x);
              const pz = Number.isFinite(p.z) ? p.z : (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.weld ? TOWN_LOCATIONS.weld.z : w.z);
              sites.push({ x: px - 1.4, z: pz + 1.2, label: 'the build site', kind: 'build' });
              break;
            }
          }
        }
        // 2. Workshop (welding forge / workshop building)
        const wsActive = state.currentLocKey === 'weld' || state.currentLocKey === 'workshop'
          || (state.workshop && ((Array.isArray(state.workshop.queue) && state.workshop.queue.length > 0) || state.workshop.active));
        if (wsActive) {
          const w = (typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.workshop) || companionHomeSpot('weld');
          sites.push({ x: w.x, z: w.z, label: 'the workshop', kind: 'workshop' });
        }
        // 3. Garden (the farm is fenced: it watches from outside, see companionNoGo)
        const gardenActive = (Array.isArray(state.gardenPlots) && state.gardenPlots.some(p => p && (p.crop || p.planted || p.ripe || (typeof p.water === 'number' && p.water < 0.65))))
          || (Array.isArray(state.plantings) && state.plantings.length > 0);
        if (gardenActive && typeof MAP_LAYOUT !== 'undefined' && MAP_LAYOUT.garden) {
          sites.push({ x: MAP_LAYOUT.garden.x - 1.1, z: MAP_LAYOUT.garden.z + 1.2, label: 'the garden', kind: 'garden' });
        }
      }
      // Only sites near him: it keeps him company, it doesn't wander off to an empty site
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      const near = sites.filter(s => Math.hypot(s.x - kp.x, s.z - kp.z) < 30);
      if (!near.length) return null;
      const chosen = near[Math.floor(Math.random() * near.length)];
      const safe = companionSafeSpot(chosen.x, chosen.z, chosen);
      chosen.x = safe.x;
      chosen.z = safe.z;
      return chosen;
    }

// Where it was and what it was doing, kept in the save so a reload doesn't move it
function companionRemember(c, entry) {
      if (!entry) return;
      if (!entry.spot || typeof entry.spot !== 'object') entry.spot = { x: 0, z: 0, mode: 'roam' };
      entry.spot.x = Math.round(c.pos.x * 100) / 100;
      entry.spot.z = Math.round(c.pos.z * 100) / 100;
      entry.spot.mode = c.mode === 'rest' ? 'rest' : 'roam';
    }
function companionStartSpot(entry, fx, fz) {
      const s = entry && entry.spot;
      if (s && Number.isFinite(s.x) && Number.isFinite(s.z) && !companionPosBlocked(s.x, s.z, null)) return { x: s.x, z: s.z };
      return companionSafeSpot(fx, fz, state.botPos);
    }

// Small parts don't cast shadows on the lower graphics levels (graphics().castMin, js/realism.js)
function companionApplyShadows(group, level) {
      const q = typeof graphics === 'function' ? graphics() : null;
      const min = q ? q.castMin : 0.15;
      group.userData.shadowLevel = level;
      group.traverse(o => {
        if (!o.isMesh || !o.geometry) return;
        if (!o.geometry.boundingSphere && o.geometry.computeBoundingSphere) o.geometry.computeBoundingSphere();
        const bs = o.geometry.boundingSphere;
        let s = 1;
        for (let p = o; p; p = p.parent) s *= p.scale ? Math.max(p.scale.x, p.scale.y, p.scale.z) : 1;
        o.castShadow = bs ? bs.radius * 2 * s >= min : true;
      });
    }
function companionShadowCheck(c) {
      const lvl = typeof graphicsLevel !== 'undefined' ? graphicsLevel : 'balanced';
      if (c.group.userData.shadowLevel !== lvl) companionApplyShadows(c.group, lvl);
    }

// The home world's surface finishes (js/materials.js), when they are there
function companionFinish(mat, key, opts) {
      if (typeof finishMaterial === 'function') { try { finishMaterial(mat, key, opts || {}); } catch (e) {} }
      return mat;
    }

function companionDisposeGroup(g) {
      if (!g) return;
      if (g.parent) g.parent.remove(g);
      g.traverse(o => {
        if (o.geometry && !o.userData.sharedGeometry && o.geometry.dispose) o.geometry.dispose();
        const m = o.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach(x => { if (x && x.dispose) x.dispose(); });
      });
    }

// --- The robot friend -------------------------------------------------------------------------
function buildCompanionBot3D() {
      if (companionBot || typeof scene === 'undefined' || !scene) return;
      // Cream-white and orange powder-coat over steel, so nobody mixes it up with Kelo-1
      const shellM = companionFinish(new THREE.MeshStandardMaterial({ color: 0xf1ede4, metalness: 0.25, roughness: 0.35 }), 'painted', { seed: 3 });
      const orange = companionFinish(new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.2, roughness: 0.5 }), 'painted', { seed: 5 });
      const dark = companionFinish(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.35 }), 'painted', { seed: 7 });
      const rubber = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
      const glow = new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 1.2 });
      const tipGlow = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 1.0 });
      const g = new THREE.Group();
      g.name = 'Robot friend';
      g.userData.solidLiving = true;   // (no furniture to his ways: it makes way for him. js/solid.js)
      g.rotation.order = 'YXZ';
      const add = (parent, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
      // One wheel with a hub, in a fork
      const wheel = new THREE.Group();
      wheel.position.set(0, 0.2, 0);
      const tyre = add(wheel, new THREE.TorusGeometry(0.15, 0.05, 8, 18), rubber, 0, 0, 0);
      tyre.rotation.y = Math.PI / 2;
      const hub = add(wheel, new THREE.CylinderGeometry(0.09, 0.09, 0.08, 12), orange, 0, 0, 0);
      hub.rotation.z = Math.PI / 2;
      add(wheel, new THREE.BoxGeometry(0.06, 0.24, 0.03), dark, 0, 0, 0);
      g.add(wheel);
      [-1, 1].forEach(s => add(g, new THREE.BoxGeometry(0.03, 0.3, 0.06), dark, s * 0.08, 0.33, 0));
      // The body leans and bobs on top of the wheel
      const body = new THREE.Group();
      body.position.set(0, 0.42, 0);
      g.add(body);
      const shell = add(body, new THREE.SphereGeometry(0.3, 18, 14), shellM, 0, 0.22, 0);
      shell.scale.set(1, 0.95, 0.9);
      add(body, new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), orange, 0, 0.2, 0.25).rotation.x = Math.PI / 2;
      add(body, new THREE.CircleGeometry(0.06, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.6 }), 0, 0.2, 0.275);
      // Head: a dome with a dark visor and two glowing eyes
      const head = new THREE.Group();
      head.position.set(0, 0.5, 0);
      body.add(head);
      add(head, new THREE.SphereGeometry(0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), shellM, 0, 0.02, 0);
      add(head, new THREE.CylinderGeometry(0.2, 0.2, 0.06, 18), orange, 0, 0, 0);
      const visor = add(head, new THREE.SphereGeometry(0.19, 16, 10, -0.9, 1.8, 0.75, 0.7), dark, 0, 0.03, 0.012);
      visor.rotation.y = 0;
      const eyes = [-1, 1].map(s => add(head, new THREE.SphereGeometry(0.032, 10, 8), glow, s * 0.065, 0.1, 0.18));
      const antenna = add(head, new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6), dark, 0.06, 0.28, -0.02);
      antenna.rotation.z = -0.15;
      const antennaTip = add(head, new THREE.SphereGeometry(0.04, 10, 8), tipGlow, 0.077, 0.4, -0.02);
      // Two small arms with pincer hands
      const arm = (s) => {
        const pivot = new THREE.Group();
        pivot.position.set(s * 0.3, 0.27, 0);
        add(pivot, new THREE.SphereGeometry(0.055, 10, 8), orange, 0, 0, 0);
        add(pivot, new THREE.CylinderGeometry(0.03, 0.025, 0.28, 8), dark, 0, -0.15, 0);
        const hand = new THREE.Group();
        hand.position.set(0, -0.3, 0);
        [-1, 1].forEach(f => { const c = add(hand, new THREE.BoxGeometry(0.025, 0.08, 0.04), orange, f * 0.025, -0.03, 0); c.rotation.z = f * 0.25; });
        pivot.add(hand);
        body.add(pivot);
        return { pivot, hand };
      };
      const armL = arm(1), armR = arm(-1);
      // Things it can hold: a little crate (hauling) and a tool (at the welding table)
      const crateMat = companionFinish(new THREE.MeshStandardMaterial({ color: 0xb7834f, roughness: 0.85 }), 'wood', { seed: 2 });
      const crate = new THREE.Group();
      add(crate, new THREE.BoxGeometry(0.36, 0.24, 0.3), crateMat, 0, 0, 0);
      const slatMat = companionFinish(new THREE.MeshStandardMaterial({ color: 0x8a5a34 }), 'wood', { seed: 4 });
      [-0.1, 0.1].forEach(y => add(crate, new THREE.BoxGeometry(0.37, 0.03, 0.31), slatMat, 0, y, 0));
      crate.position.set(0, 1.0, 0.05);
      crate.visible = false;
      body.add(crate);
      const tool = new THREE.Group();
      const steel = companionFinish(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.3 }), 'steel');
      const wrench = new THREE.Group();
      add(wrench, new THREE.BoxGeometry(0.03, 0.26, 0.015), steel, 0, 0, 0);
      add(wrench, new THREE.TorusGeometry(0.035, 0.012, 6, 10, Math.PI * 1.5), steel, 0, 0.15, 0);
      const hammer = new THREE.Group();
      add(hammer, new THREE.CylinderGeometry(0.014, 0.014, 0.26, 6), companionFinish(new THREE.MeshStandardMaterial({ color: 0x92400e }), 'wood'), 0, 0, 0);
      add(hammer, new THREE.BoxGeometry(0.11, 0.045, 0.045), steel, 0, 0.13, 0);
      const rod = new THREE.Group();
      add(rod, new THREE.CylinderGeometry(0.008, 0.008, 0.3, 5), new THREE.MeshStandardMaterial({ color: 0xd4a017, metalness: 0.7 }), 0, 0, 0);
      tool.add(wrench, hammer, rod);
      tool.userData.kinds = [{ m: wrench, name: 'the wrench' }, { m: hammer, name: 'the hammer' }, { m: rod, name: 'a filler rod' }];
      tool.visible = false;
      tool.position.set(0, -0.08, 0);
      armR.hand.add(tool);
      // A soft night-light glow when it keeps watch (configured in KELO_LIGHTING.lamps.companionNight).
      // It stays in the scene at 0 when off: adding and removing a light changes the light count, which
      // recompiles every lit material in the world (a visible hitch), so switching its brightness is cheaper.
      const nightCfg = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.companionNight)
        || { intensity: 2.8, distance: 4.5, decay: 1.5 };
      const nightLight = new THREE.PointLight(0xfbbf24, 0, nightCfg.distance, nightCfg.decay);
      // (over the amber tip of its antenna, 1.32 up: at 1.0 it was inside its own white head, and on Medium at night the picture of him asleep was one white blaze)
      nightLight.position.set(0.08, 1.62, -0.02);
      g.add(nightLight);
      g.scale.setScalar(1.1);
      const entry = state.unlockedFeatures && state.unlockedFeatures.friend;
      const start = companionStartSpot(entry, state.botPos.x - 1.4, state.botPos.z - 1.2);
      g.position.set(start.x, companionGroundY(start.x, start.z), start.z);
      scene.add(g);
      companionBot = {
        group: g, wheel, body, head, eyes, antennaTip, armL, armR, crate, tool, nightLight, glow,
        pos: { x: start.x, z: start.z },
        target: { x: start.x, z: start.z },
        _goal: { x: start.x, z: start.z },
        _stepOpts: { accel: BOT_SPEC.accel, turn: BOT_SPEC.turn, keep: BOT_SPEC.keep, arrive: 0.3 },
        _groundOut: { gy: 0, targetPitch: 0 },
        mode: entry && entry.spot && entry.spot.mode === 'rest' ? 'rest' : 'roam', modeUntil: 0, followUntil: 0, clock: 0,
        nextAssistAt: 18, assistSite: null, stuckTime: 0, restStuck: 0, restHere: false,
        heading: 0, slopePitch: 0, speed: 0, roll: 0, toolIdx: 0, handOut: 0,
        wasHauling: false, asleepSecs: 0, watchSecs: 0, togetherSecs: 0, rememberAt: 0
      };
      companionApplyShadows(g, typeof graphicsLevel !== 'undefined' ? graphicsLevel : 'balanced');
      companionPickRoamTarget(companionBot);
      companionNextChat = 15;
      companionNextDiary = 4 * 60;
      if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
    }

function companionName() {
      return (state.unlockedFeatures && state.unlockedFeatures.friend && state.unlockedFeatures.friend.name) || 'Pip';
    }

function petName() {
      return (state.unlockedFeatures && state.unlockedFeatures.pet && state.unlockedFeatures.pet.name) || 'Biscuit';
    }

function petKind() {
      return (state.unlockedFeatures && state.unlockedFeatures.pet && state.unlockedFeatures.pet.kind) || 'dog';
    }

function keloAsleepInBed() {
      return state.currentLocKey === 'bed' || (state.isSleeping && Math.hypot(state.botPos.x - TOWN_LOCATIONS.bed.x, state.botPos.z - TOWN_LOCATIONS.bed.z) < 2);
    }

function updateCompanionBot(t) {
      const c = companionBot;
      if (!c) return;
      const dt = companionDt(c, t);
      companionGameClock = t;
      companionWorldTick(t);
      c.clock += dt;
      const now = c.clock;
      const kp = keloGroup.position;
      const kd = Math.hypot(kp.x - c.pos.x, kp.z - c.pos.z);

      // Follow only when Called, until followUntil runs out
      if (c.mode === 'follow') {
        recordCompanionTrail();
        if (now > c.followUntil) {
          c.mode = 'roam';
          companionPickRoamTarget(c);
        }
      }

      const asleep = keloAsleepInBed();
      const nightRest = asleep || (companionIsNightOrSleep() && c.mode !== 'follow');
      const welding = c.mode === 'follow' && state.currentLocKey === 'weld' && !state.isWalking;
      // What he has in his hands: a load he hauls, not a tool he works with (a hammer at the bench)
      const held = typeof carriedObject !== 'undefined' ? carriedObject : null;
      if (held !== c.heldChecked) { c.heldChecked = held; c.heldIsTool = companionHeldIsTool(held); }
      const carrying = c.mode === 'follow' && held && !c.heldIsTool && !state.riding;
      // It only carries a crate (and counts it) beside him, and only hands tools (and counts them) once it
      // is at its spot by the welding table with him there: not while it is still rolling over.
      // The crate comes out within 4 units of him and goes away past 5.5 (no flicker at the edge, or when
      // he pauses mid-haul); each thing he hauls counts once.
      // (it starts only when he sets off walking with the load: standing at a bench isn't hauling)
      c.crateOn = Boolean(carrying && (c.crateOn ? kd < 5.5 : kd < 4 && state.isWalking));
      const hauling = c.crateOn;
      const weldSpot = companionHomeSpot('weld');
      const atWeld = welding && kd < 3.5 && Math.hypot(weldSpot.x - c.pos.x, weldSpot.z - c.pos.z) < 0.8;
      const chatting = Boolean(c.mode === 'wait' || (state.isPracticing && kd < 4.5 && !companionFetch && c.mode !== 'rest'));

      // State transitions for its own roaming
      if (c.mode === 'wait') {
        if (now > c.modeUntil) { c.mode = 'roam'; companionPickRoamTarget(c); }
      } else if (nightRest) {
        if (c.mode !== 'rest') { c.mode = 'rest'; c.restStuck = 0; c.restHere = false; }
      } else if (c.mode === 'rest') {
        c.mode = 'roam';
        companionPickRoamTarget(c);
      } else if (c.mode !== 'follow' && !chatting) {
        if (c.mode === 'roam') {
          const td = Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z);
          if (td < 0.45 || c.stuckTime > 3.0) {
            c.stuckTime = 0;
            c.mode = Math.random() < 0.4 ? 'inspect' : 'idle';
            c.modeUntil = now + 3 + Math.random() * 4;
          } else if (now > c.nextAssistAt) {
            c.nextAssistAt = now + 45 + Math.random() * 35;
            const site = companionPickActiveJobSite(c);
            if (site) { c.assistSite = site; c.target.x = site.x; c.target.z = site.z; c.mode = 'assist'; c.stuckTime = 0; }
          }
        } else if (c.mode === 'assist') {
          const td = Math.hypot(c.target.x - c.pos.x, c.target.z - c.pos.z);
          if (td < 0.65 || c.stuckTime > 3.0) {
            c.stuckTime = 0;
            c.mode = 'assist_work';
            c.modeUntil = now + 6.5 + Math.random() * 3;
            if (c.assistSite && Date.now() > companionBubbleUntil + 3000 && Math.random() < 0.65) {
              // It watches and keeps him company; it doesn't do any of the work, so it doesn't say it does
              const kind = c.assistSite.kind;
              const line = kind === 'garden'
                ? pick(['The garden looks thirsty. Do you want to water it?', 'I like watching things grow.', 'I\'ll keep you company out here.'])
                : kind === 'workshop'
                  ? pick(['Can I watch how you do that?', 'I\'ll stay out of your way.', 'So many tools!'])
                  : pick(['I\'ll watch from here.', 'How do you know where everything goes?', 'Keeping you company!']);
              companionSay(line, 3600);
            }
          }
        } else if (c.mode === 'assist_work' || c.mode === 'idle' || c.mode === 'inspect') {
          if (now > c.modeUntil) {
            const site = now > c.nextAssistAt ? companionPickActiveJobSite(c) : null;
            if (now > c.nextAssistAt) c.nextAssistAt = now + 45 + Math.random() * 35;
            if (site) { c.assistSite = site; c.target.x = site.x; c.target.z = site.z; c.mode = 'assist'; c.stuckTime = 0; }
            else { c.mode = 'roam'; companionPickRoamTarget(c); }
          }
        }
      }

      // Goal selection (no per-frame allocations)
      const goal = c._goal;
      let moveSpeed = BOT_SPEC.roam;
      c._stepOpts.arrive = 0.3;
      if (c.mode === 'rest') {
        const bed = companionHomeSpot('bedside');
        if (c.restHere) { goal.x = c.pos.x; goal.z = c.pos.z; }
        else { goal.x = bed.x; goal.z = bed.z; }
        moveSpeed = BOT_SPEC.walk;
        c._stepOpts.arrive = 0.2;
      } else if (chatting) {
        goal.x = c.pos.x; goal.z = c.pos.z;
      } else if (c.mode === 'follow') {
        moveSpeed = kd > 8 ? BOT_SPEC.run : BOT_SPEC.walk;
        if (welding) {
          const w = companionHomeSpot('weld');
          goal.x = w.x; goal.z = w.z;
        } else if (kd > 6) {
          // Far off: it makes its own way over (the A* path), then falls in behind him
          goal.x = kp.x; goal.z = kp.z;
        } else if (state.isWalking || kd > 2.4) {
          const tp = companionTrailPoint(hauling ? 1.6 : 2.3);
          goal.x = tp.x; goal.z = tp.z;
        } else {
          const sx = kp.x - Math.cos(keloGroup.rotation.y) * 1.5;
          const sz = kp.z + Math.sin(keloGroup.rotation.y) * 1.5;
          const sd = Math.hypot(sx - c.pos.x, sz - c.pos.z);
          if (sd > 0.3 && sd < 3) { goal.x = sx; goal.z = sz; }
          else { goal.x = c.pos.x; goal.z = c.pos.z; }
        }
      } else if (c.mode === 'roam' || c.mode === 'assist') {
        goal.x = c.target.x; goal.z = c.target.z;
        moveSpeed = c.mode === 'assist' ? BOT_SPEC.walk : BOT_SPEC.roam;
      } else {
        goal.x = c.pos.x; goal.z = c.pos.z;
      }

      c._stepOpts.keep = c.mode === 'rest' && !companionMakesWay(c) ? 0 : BOT_SPEC.keep;
      if (c.mode === 'rest' && companionMakesWay(c)) companionStandClear(c, goal);
      const moved = companionStep(c, goal, moveSpeed, dt, c._stepOpts);
      const goalD = Math.hypot(goal.x - c.pos.x, goal.z - c.pos.z);
      if (moved < 0.002 && goalD > 0.5 && !chatting && c.mode !== 'idle' && c.mode !== 'inspect' && c.mode !== 'assist_work') c.stuckTime += dt;
      else c.stuckTime = 0;
      // Night: if it can't get to the bedside, it parks where it is (and the diary won't say it kept watch)
      if (c.restHere && c.mode === 'rest' && moved > 0.004) { c.restHere = false; c.restStuck = 0; }
      if (c.mode === 'rest' && !c.restHere) {
        if (goalD > 0.35 && moved < 0.003) { c.restStuck += dt; c.stuckTime = c.restStuck; } else c.restStuck = 0;
        if (c.restStuck > 6) c.restHere = true;
      }

      // The wheel turns once per 2·π·r it rolls (radius 0.22 units after the 1.1 scale)
      c.roll += moved / BOT_SPEC.wheelR;
      c.wheel.rotation.x = c.roll;

      const faceKelo = Math.atan2(kp.x - c.pos.x, kp.z - c.pos.z);
      const restingAtBed = c.mode === 'rest' && !c.restHere && goalD < 0.35;
      if (moved < 0.002) {
        let idleFace = c.heading;
        if (restingAtBed) idleFace = Math.atan2(TOWN_LOCATIONS.bed.x - c.pos.x, TOWN_LOCATIONS.bed.z - c.pos.z);
        else if (chatting || c.mode === 'follow' || kd < 3.5) idleFace = faceKelo;
        else if (c.mode === 'inspect') idleFace = c.heading + Math.sin(t * 0.5) * 0.01;
        c.heading = companionAngleTo(c.heading, idleFace, 3, dt);
      }

      const ground = companionUpdateGround(c, c.pos.x, c.pos.z, c.heading, 0.45, restingAtBed);
      const gy = ground.gy;
      c.slopePitch = (c.slopePitch || 0) + (ground.targetPitch - (c.slopePitch || 0)) * (1 - Math.exp(-8 * dt));
      c.group.position.set(c.pos.x, gy, c.pos.z);
      c.group.rotation.y = c.heading;
      c.group.rotation.x = c.slopePitch;

      const assisting = c.mode === 'assist_work';
      const inspecting = c.mode === 'inspect';
      const lean = assisting ? 0.12 + Math.sin(t * 1.3) * 0.03 : inspecting ? 0.12 : Math.min(0.3, c.speed * 0.08);
      c.body.rotation.x = c.body.rotation.x + (lean - c.body.rotation.x) * (1 - Math.exp(-6 * dt));
      c.body.position.y = 0.42 + Math.sin(t * 3.1) * 0.015;

      // Head tracking
      const lookYaw = (c.mode === 'follow' || chatting || kd < 4.5) ? companionSignedAngleDiff(c.heading, faceKelo) : 0;
      const idleScan = moved < 0.002 ? Math.sin(t * 0.7) * 0.3 + Math.sin(t * 1.9) * 0.1 : 0;
      const targetHeadY = restingAtBed ? 0 : Math.max(-0.85, Math.min(0.85, lookYaw + idleScan));
      const headDy = (kp.y + 1.8) - (gy + 1.0);
      const targetHeadX = restingAtBed ? 0.35 : (inspecting || assisting) ? 0.18 + Math.sin(t * 1.1) * 0.05 : kd < 6 ? Math.max(-0.45, Math.min(0.25, -Math.atan2(headDy, Math.max(1.2, kd)))) : 0;
      c.head.rotation.y = companionAngleTo(c.head.rotation.y, targetHeadY, 6, dt);
      c.head.rotation.x = companionAngleTo(c.head.rotation.x, targetHeadX, 6, dt);

      const blink = (t % 4.3) < 0.12 ? 0.15 : 1;
      for (let i = 0; i < c.eyes.length; i++) c.eyes[i].scale.y = restingAtBed ? 0.25 : blink;
      c.glow.emissiveIntensity = restingAtBed ? 0.3 : 1.2;
      c.antennaTip.position.x = 0.077 + Math.sin(t * 5) * (c.speed > 0.5 ? 0.02 : 0.006);

      const nightCfg = (typeof KELO_LIGHTING !== 'undefined' && KELO_LIGHTING.lamps && KELO_LIGHTING.lamps.companionNight)
        || { intensity: 2.8 };
      c.nightLight.intensity = restingAtBed ? nightCfg.intensity : 0;

      // Holding things: a crate when he hauls something (while following), tools at the welding table
      c.crate.visible = Boolean(hauling);
      if (hauling && c.haulObj !== carriedObject) { companionBumpStat('cratesCarried'); c.haulObj = carriedObject; }
      let armL = 0.15, armR = 0.15;
      if (hauling) { armL = armR = Math.PI - 0.25; }
      if (atWeld) {
        if (!companionWeldSince) companionWeldSince = t;
        const cycle = (t - companionWeldSince) % 6;
        c.tool.visible = true;
        const kinds = c.tool.userData.kinds;
        for (let i = 0; i < kinds.length; i++) kinds[i].m.visible = i === c.toolIdx;
        c.handOut = cycle < 2.5 ? Math.min(1, cycle / 0.6) : Math.max(0, 1 - (cycle - 2.5) / 0.6);
        armR = 0.15 + c.handOut * 1.35;
        if (cycle > 5.9) c.toolIdx = (c.toolIdx + 1) % 3;
        if (cycle < 0.05 && Date.now() > companionBubbleUntil + 4000 && Math.random() < 0.5) {
          companionSay(pick([`Here, ${kinds[c.toolIdx].name}!`, `${kinds[c.toolIdx].name.replace(/^the |^a /, '').replace(/^./, x => x.toUpperCase())}? Got it.`, 'Steady hands, Kelo!']));
          companionBumpStat('toolsHanded');
        }
      } else {
        companionWeldSince = 0;
        c.tool.visible = false;
        if (assisting) {   // watching: arms folded in a little, head tilting now and then
          armL = 0.45;
          armR = 0.45;
        }
      }
      c.armL.pivot.rotation.x = -armL + (c.speed > 0.3 && !hauling ? Math.sin(t * 8) * 0.25 : 0);
      c.armR.pivot.rotation.x = -armR + (c.speed > 0.3 && !hauling && !atWeld ? -Math.sin(t * 8) * 0.25 : 0);

      // Time actually spent near him, and nights actually spent by his bed
      if (kd < 6 && !asleep) c.togetherSecs += dt;
      if (asleep) { c.asleepSecs += dt; if (restingAtBed) c.watchSecs += dt; }
      if (now > c.rememberAt) { c.rememberAt = now + 3; companionRemember(c, state.unlockedFeatures && state.unlockedFeatures.friend); companionShadowCheck(c); }
      companionChatterTick(asleep, restingAtBed);
      updateCompanionBubble();
    }

// Seconds since this companion's last frame
function companionDt(c, t) {
      const dt = c.lastT === undefined || t < c.lastT ? 0.016 : Math.min(0.1, t - c.lastT);
      c.lastT = t;
      return dt || 0.016;
    }

// Is the thing in his hands a tool (or a gadget) rather than a load to haul? Asked once per thing he picks up.
function companionHeldIsTool(o) {
      const name = o && o.userData && o.userData.itemName;
      if (!name) return false;
      if (Array.isArray(state.toolInventory) && state.toolInventory.includes(name)) return true;
      const k = typeof itemKindOf === 'function' ? itemKindOf(name) : null;
      return Boolean(k && /tool|hammer|saw|drill|welder|axe|knife|rock breaker|detector|fishing rod|camera|binoculars|telescope|instrument/.test(k.kind));
    }

function companionBumpStat(key) {
      const f = state.unlockedFeatures && state.unlockedFeatures.friend;
      if (!f) return;
      if (!f.stats) f.stats = {};
      f.stats[key] = (f.stats[key] || 0) + 1;
    }

// --- Speech bubbles & soft bark audio -------------------------------------------------------
function companionPlayBark(kind = 'dog') {
      try {
        if (typeof state !== 'undefined' && state.soundMuted) return;
        const now = Date.now();
        if (now - companionLastBarkAt < 2500) return;
        companionLastBarkAt = now;
        let ctx = (typeof pastimeAudio !== 'undefined' && pastimeAudio && pastimeAudio.state === 'running') ? pastimeAudio : null;
        if (!ctx && typeof pastimeAudioCtx === 'function') ctx = pastimeAudioCtx();
        if (!ctx || ctx.state !== 'running') return;
        const at = ctx.currentTime + 0.02;
        if (kind === 'cat') {
          const out = ctx.createGain();
          out.connect(keloAudioOut(ctx));
          out.gain.setValueAtTime(0.0001, at);
          out.gain.exponentialRampToValueAtTime(0.035, at + 0.06);
          out.gain.exponentialRampToValueAtTime(0.0001, at + 0.36);
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(520, at);
          osc.frequency.exponentialRampToValueAtTime(660, at + 0.14);
          osc.frequency.exponentialRampToValueAtTime(420, at + 0.34);
          osc.connect(out);
          osc.start(at);
          osc.stop(at + 0.38);
          return;
        }
        // Two quick playful dog barks
        for (let b = 0; b < 2; b++) {
          const bt = at + b * 0.19;
          const out = ctx.createGain();
          out.connect(keloAudioOut(ctx));
          out.gain.setValueAtTime(0.0001, bt);
          out.gain.exponentialRampToValueAtTime(0.045, bt + 0.02);
          out.gain.exponentialRampToValueAtTime(0.0001, bt + 0.13);
          const osc = ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(b === 0 ? 340 : 390, bt);
          osc.frequency.exponentialRampToValueAtTime(170, bt + 0.12);
          osc.connect(out);
          osc.start(bt);
          osc.stop(bt + 0.14);
        }
      } catch (e) {}
    }

function companionShowBubble(who, text, ms = 4200) {
      const host = companionViewportEl || (companionViewportEl = document.getElementById('dioramaViewport'));
      if (!host) return;
      const clean = typeof stripCoords === 'function' ? stripCoords(text) : String(text || '');
      if (who === 'pet') {
        if (!companionPet) return;
        if (!petBubbleEl) {
          petBubbleEl = document.createElement('div');
          petBubbleEl.id = 'petBubble';
          petBubbleEl.className = 'absolute pointer-events-none px-2.5 py-1 rounded-2xl bg-amber-50/95 text-amber-900 text-2xs font-semibold shadow-lg border border-amber-300 max-w-[200px] text-center';
          petBubbleEl.style.transform = 'translate(-50%, -100%)';
          petBubbleEl.style.zIndex = '5';
          petBubbleEl.style.transition = 'opacity 0.3s';
          host.appendChild(petBubbleEl);
        }
        petBubbleEl.textContent = `${petName()}: ${clean}`;
        petBubbleUntil = Date.now() + ms;
        return;
      }
      if (!companionBot) return;
      if (!companionBubbleEl) {
        companionBubbleEl = document.createElement('div');
        companionBubbleEl.id = 'companionBubble';
        companionBubbleEl.className = 'absolute pointer-events-none px-2.5 py-1 rounded-2xl bg-teal-50/95 text-teal-900 text-2xs font-semibold shadow-lg border border-teal-300 max-w-[200px] text-center';
        companionBubbleEl.style.transform = 'translate(-50%, -100%)';
        companionBubbleEl.style.zIndex = '5';
        companionBubbleEl.style.transition = 'opacity 0.3s';
        host.appendChild(companionBubbleEl);
      }
      companionBubbleEl.textContent = `${companionName()}: ${clean}`;
      companionBubbleUntil = Date.now() + ms;
    }

function companionSay(text, ms = 4200) {
      companionShowBubble('bot', text, ms);
    }

function petSay(text, ms = 3800) {
      companionShowBubble('pet', text, ms);
    }

function updateOneCompanionBubble(el, comp, until, yOffset, now, host) {
      if (!el || !comp) return;
      if (now >= until) {
        if (el.style.opacity !== '0') el.style.opacity = '0';
        return;
      }
      if (!host || !host.clientWidth || !host.clientHeight || typeof camera === 'undefined' || !camera) {
        if (el.style.opacity !== '0') el.style.opacity = '0';
        return;
      }
      el.style.opacity = '1';
      _companionBubbleVec.set(comp.pos.x, comp.group.position.y + yOffset, comp.pos.z).project(camera);
      if (_companionBubbleVec.z > 1 || _companionBubbleVec.z < -1) { el.style.opacity = '0'; return; }
      el.style.left = `${(_companionBubbleVec.x * 0.5 + 0.5) * host.clientWidth}px`;
      el.style.top = `${(-_companionBubbleVec.y * 0.5 + 0.5) * host.clientHeight}px`;
    }

function updateCompanionBubble() {
      const now = Date.now();
      const host = companionViewportEl || (companionViewportEl = document.getElementById('dioramaViewport'));
      updateOneCompanionBubble(companionBubbleEl, companionBot, companionBubbleUntil, 1.75, now, host);
      const petY = companionPet && companionPet.kind === 'cat' ? 0.85 : 1.15;
      updateOneCompanionBubble(petBubbleEl, companionPet, petBubbleUntil, petY, now, host);
    }

// What it pipes up with, depending on what's going on
function companionLine() {
      const n = companionName();
      const lines = [];
      if (state.isWalking) lines.push('Wait for me!', 'Where are we going?', 'Left wheel, right wheel... I mean, wheel, wheel.', 'I like walking with you.');
      else lines.push('What should we do next?', 'Did you hear that? I think it was a bird.', 'My antenna says the wind is changing.', 'I counted 14 clouds today.');
      if (state.currentLocKey === 'meadow' || /meadow/i.test(state.customPlaceName || '')) lines.push('The meadow smells like warm grass. I think. I don\'t have a nose.');
      if (featureOn('wildlife')) lines.push('Shh. The deer are out.', 'I saw a robin pull a whole worm out of the ground!');
      if (featureOn('pet')) lines.push(`${petName()} keeps sniffing my wheel.`);
      if (state.hobbies.length) lines.push(`Will you practise ${state.hobbies[0].name.toLowerCase()} again soon?`);
      if (companionWorld.night) lines.push('The stars are out. Do you know their names?');
      if (companionWorld.season === 'Winter') lines.push('Snow gets in my wheel. Brrr.');
      if (companionWorld.raining) lines.push('Rain on my dome sounds like tiny drums.');
      if (state.fullness < 30 && state.knownNeeds.food) lines.push('Your tummy servos sound empty. Snack time?');
      if (state.health < 30 && state.knownNeeds.sleep) lines.push('You look tired, Kelo. Bed soon?');
      return pick(lines).replace(/\bKelo\b/, Math.random() < 0.5 ? 'Kelo' : 'friend').replace(n + ':', '');
    }

function companionChatterTick(asleep, restingAtBed) {
      const c = companionBot;
      const now = c ? c.clock : 0;
      if (asleep) {
        if (!companionWasSleeping) { companionSay(pick(['Goodnight, Kelo.', 'Sleep well.', 'Night, Kelo. I\'ll roll over to your room.'])); if (c) { c.asleepSecs = 0; c.watchSecs = 0; c.saidNightLight = false; } }
        if (c && restingAtBed && !c.saidNightLight) { c.saidNightLight = true; companionSay('Night-light on. I\'ll keep watch.', 3000); }
        companionWasSleeping = true;
        return;
      }
      if (companionWasSleeping) {
        companionWasSleeping = false;
        // Only a night it really spent by the bed (most of his sleep) counts, and goes in the diary
        const kept = c && c.asleepSecs > 20 && c.watchSecs >= c.asleepSecs * 0.8;
        if (kept) {
          companionBumpStat('nightsKept');
          companionSay(pick(['Good morning! Nothing happened all night. I checked. Twice.', 'You\'re awake! I kept watch the whole time.']));
          wishDiary('Morning', `🤖 ${companionName()} kept watch`, `Dear Diary, ${companionName()} stayed by my bed all night with its little light on. When I woke up it said nothing had happened, and that it had checked twice.`, 'his bed');
        } else {
          companionSay(pick(['Good morning!', 'You\'re up! Good morning, Kelo.']));
        }
      }
      if (now > companionNextChat && !state.isBusy) {
        companionNextChat = now + 40 + Math.random() * 40;
        companionSay(companionLine());
        // Sometimes he answers out loud
        if (Math.random() < 0.3 && !state.isPracticing) {
          setTimeout(() => {
            state.speechBubble = pick([`Ha! You always say that, ${companionName()}.`, 'I was thinking the same thing.', `Good idea, ${companionName()}.`, 'Mm-hm.']);
            renderAllUI();
          }, 2500);
        }
      }
      if (now > companionNextDiary && !state.isBusy && !state.isPracticing) {
        companionNextDiary = now + 10 * 60 + Math.random() * 10 * 60;
        const s = (state.unlockedFeatures.friend && state.unlockedFeatures.friend.stats) || {};
        const bits = [];
        if (s.toolsHanded) bits.push(`it has handed me tools at the welding table ${s.toolsHanded} time${s.toolsHanded === 1 ? '' : 's'}`);
        if (s.cratesCarried) bits.push(`it has carried a crate beside me ${s.cratesCarried} time${s.cratesCarried === 1 ? '' : 's'} when I hauled something`);
        if (s.nightsKept) bits.push(`it has kept watch by my bed ${s.nightsKept} night${s.nightsKept === 1 ? '' : 's'}`);
        const mins = c ? Math.round(c.togetherSecs / 60) : 0;
        if (c) c.togetherSecs = 0;
        const together = mins >= 2 ? `${companionName()} was near me for about ${mins} minutes since I last wrote about it.` : `${companionName()} has been off exploring on its own lately.`;
        wishDiary('A Thought', `🤖 About ${companionName()}`,
          `Dear Diary, ${together} ${bits.length ? 'So far ' + bits.join(', and ') + '.' : 'It mostly looks around and asks questions.'} It is nice to not be the only robot here.`);
        renderAllUI();
      }
    }

// Kelo-1 walks over to one of them (it waits for him), up to the distance he stands to talk or crouch.
// Returns true once he is there.
async function companionWalkTo(c, stand = 1.3, timeoutMs = 60000) {
      if (!c) return false;
      c.mode = 'wait';
      c.modeUntil = c.clock + timeoutMs / 1000 + 10;
      const from = state.botPos;
      const a = Math.atan2(from.x - c.pos.x, from.z - c.pos.z);
      const spot = companionSafeSpot(c.pos.x + Math.sin(a) * stand, c.pos.z + Math.cos(a) * stand, c.pos);
      if (Math.hypot(spot.x - state.botPos.x, spot.z - state.botPos.z) > 0.5) {
        state.targetPos = { x: spot.x, z: spot.z };
        renderAllUI();
        await waitForArrival(timeoutMs);
      }
      const there = Math.hypot(c.pos.x - state.botPos.x, c.pos.z - state.botPos.z) < stand + 1.2;
      state.botRotY = Math.atan2(c.pos.x - state.botPos.x, c.pos.z - state.botPos.z);
      if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = state.botRotY;
      return there;
    }
function companionReleaseWait(c, holdSecs = 2) {
      if (c && c.mode === 'wait') c.modeUntil = c.clock + holdSecs;
    }
function companionSleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const COMPANION_MEET_U = 40;
function companionTooFarToMeet() { const c = companionBot, f = state.unlockedFeatures.friend || {}; return Boolean(c) && !f.met && Math.hypot(c.pos.x - state.botPos.x, c.pos.z - state.botPos.z) > COMPANION_MEET_U; }
// A real chat: he goes over to his friend (or, the first time, it rolls up to him), they talk for a bit
async function chatWithCompanion(originLabel = 'Talking With a Friend') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!companionBot) buildCompanionBot3D();
      if (!companionBot) return false;
      const c = companionBot, f = state.unlockedFeatures.friend || {}, first = !f.met;
      // (the first time it rolls up to him, in 40 s at most: from across the valley it never came, and he stood a minute "meeting" nobody. They meet when it is about)
      if (companionTooFarToMeet()) return false;
      state.isPracticing = true;
      try {
        const n = companionName();
        state.moodEmoji = '🤖';
        state.moodTitle = first ? 'Meeting a new robot friend' : `Going over to talk with ${n}`;
        let there;
        if (first) {
          // It comes to him: it rolls up along the way it can find
          c.mode = 'follow';
          c.followUntil = c.clock + 40;
          state.targetPos = { x: state.botPos.x, z: state.botPos.z };
          renderAllUI();
          for (let i = 0; i < 160 && Math.hypot(c.pos.x - state.botPos.x, c.pos.z - state.botPos.z) > 2.6; i++) await companionSleep(250);
          there = await companionWalkTo(c, 1.4, 15000);
        } else {
          there = await companionWalkTo(c, 1.4, 60000);
        }
        if (!there) {
          state.speechBubble = `I couldn't get over to ${n} just now.`;
          companionReleaseWait(c, 0);
          renderAllUI();
          return false;
        }
        state.moodTitle = first ? 'Meeting a new robot friend' : `Chatting with ${n}`;
        const lastNote = (state.wildlifeNotes || [])[0];
        const talk = first
          ? [['kelo', 'Oh! Hello! Another robot? Here?'], ['bot', 'Hi! I just rolled in. I don\'t have a name yet.'], ['kelo', `Then I'll call you ${n}. Is that okay?`], ['bot', `${n}! I love it. Can I stay with you?`], ['kelo', 'Yes, please. Stay. Everyone else always has to leave.']]
          : pick([
            [['kelo', `${n}, what do you think the mountains are made of?`], ['bot', 'Rocks, mostly. And snow. And maybe gold?'], ['kelo', 'I found gold up there once! Well, a glint.']],
            [['bot', 'Kelo, why do you write in your diary every day?'], ['kelo', 'So I remember who I was yesterday.'], ['bot', 'Can I be in it?'], ['kelo', 'You already are.']],
            lastNote ? [['kelo', `Did you know? ${lastNote.fact.split(/(?<=[.!?])\s/)[0]}`], ['bot', 'Whoa. Tell me another one!'], ['kelo', `I learned it watching a ${lastNote.species.toLowerCase()}.`]]
              : [['bot', 'If you could build anything, what would it be?'], ['kelo', 'A bridge to somewhere nobody has been.'], ['bot', 'I\'ll watch you build it.']],
            [['kelo', `${n}, are you ever lonely?`], ['bot', 'Not since I met you.'], ['kelo', 'Me neither.']]
          ]);
        for (const [who, line] of talk) {
          c.modeUntil = c.clock + 10;
          if (who === 'kelo') { state.speechBubble = line; renderAllUI(); } else companionSay(line, 3200);
          await companionSleep(3200);
        }
        f.met = true;
        state.unlockedFeatures.friend = f;
        state.happiness = Math.min(100, state.happiness + 10);
        state.calmLevel = Math.min(100, state.calmLevel + 6);
        state.chatLog.push({ sender: 'Kelo-1', text: `(to ${n}) ${talk[talk.length - 1][1]}`, time: 'Just now', isBot: true });
        wishDiary(originLabel, first ? `🤖 Meeting ${n}` : `🤖 Talking with ${n}`,
          first
            ? `Dear Diary, a little robot rolled up to me today, cream-white and orange, on one wheel, with an antenna that wobbles. I named it ${n}. It asked if it could stay. Yes.`
            : `Dear Diary, I went over to ${n} and we talked for a while. ${talk.map(([w, l]) => `${w === 'kelo' ? 'I said' : n + ' said'} "${l}"`).slice(0, 3).join(' ')}`);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        companionReleaseWait(c, 3);
        state.isPracticing = false;
      }
    }

// --- The pet ----------------------------------------------------------------------------------
function buildPet3D() {
      if (typeof scene === 'undefined' || !scene) return;
      const kind = petKind();
      // Asked for the other kind of pet since it was built: the old one is taken down first
      if (companionPet && companionPet.kind !== kind) disposeCompanionPet();
      if (companionPet) return;
      const cat = kind === 'cat';
      const species = PET_SPECIES[cat ? 'cat' : 'dog'];
      const coat = cat ? 0x8d8a86 : 0xc98a45, light = cat ? 0xe7e3dc : 0xf3e3c8, dark = cat ? 0x3f3d3b : 0x3b2a1e;
      // A soft fur finish (the fibre texture, js/materials.js), smooth-shaded
      const fur = (c, seed) => {
        const m = companionFinish(new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), 'nylon', { texture: 'fibres', seed });
        m.roughness = 0.9; m.metalness = 0; m.flatShading = false;
        return m;
      };
      const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
      const coatM = fur(coat, 11), lightM = fur(light, 13), darkM = fur(dark, 17);
      const g = new THREE.Group();
      g.name = cat ? 'Pet cat' : 'Pet dog';
      g.userData.solidLiving = true;   // (no furniture to his ways: it gets up and makes way for him. js/solid.js)
      g.rotation.order = 'YXZ';
      const add = (parent, geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; parent.add(o); return o; };
      const s = species.scale;   // see the size notes at the top of this file
      const body = new THREE.Group();
      g.add(body);
      add(body, new THREE.IcosahedronGeometry(0.3, 2), coatM, 0, 0.56, 0, 0.85, 0.8, 1.4);
      add(body, new THREE.IcosahedronGeometry(0.24, 2), lightM, 0, 0.5, 0.24, 0.85, 0.85, 0.8);
      if (cat) [-0.12, 0.02, 0.16].forEach(z => add(body, new THREE.BoxGeometry(0.42, 0.04, 0.05), darkM, 0, 0.8, z)); // tabby stripes
      // Head with a snout (dog) or a round face (cat)
      const head = new THREE.Group();
      head.position.set(0, 0.8, 0.44);
      body.add(head);
      add(head, new THREE.IcosahedronGeometry(0.19, 2), coatM, 0, 0, 0, 1, 0.95, 1);
      if (cat) {
        add(head, new THREE.IcosahedronGeometry(0.09, 1), lightM, 0, -0.06, 0.13, 1.1, 0.7, 0.7);
        [-1, 1].forEach(sd => { const ear = add(head, new THREE.ConeGeometry(0.07, 0.15, 4), coatM, sd * 0.1, 0.17, -0.02); ear.rotation.z = -sd * 0.25; });
        add(head, new THREE.SphereGeometry(0.02, 6, 4), mat(0xf4a6b7), 0, -0.03, 0.19);
        [-1, 1].forEach(sd => add(head, new THREE.SphereGeometry(0.032, 8, 6), mat(0x84cc16), sd * 0.075, 0.03, 0.16, 1, 1.3, 0.6));
      } else {
        add(head, new THREE.IcosahedronGeometry(0.11, 1), lightM, 0, -0.05, 0.17, 0.85, 0.75, 1.3);
        add(head, new THREE.SphereGeometry(0.04, 8, 6), darkM, 0, -0.02, 0.31);
        [-1, 1].forEach(sd => { const ear = add(head, new THREE.IcosahedronGeometry(0.09, 0), darkM, sd * 0.16, 0.02, -0.03, 0.45, 1.25, 0.8); ear.rotation.z = sd * 0.35; });
        [-1, 1].forEach(sd => add(head, new THREE.SphereGeometry(0.028, 8, 6), mat(0x111111), sd * 0.08, 0.06, 0.15));
        add(head, new THREE.BoxGeometry(0.06, 0.01, 0.08), mat(0xf472b6), 0, -0.12, 0.2).visible = false;
      }
      const tongue = head.children[head.children.length - 1];
      // Tail on a pivot: wags (dog) or curls up (cat)
      const tail = new THREE.Group();
      tail.position.set(0, 0.66, -0.4);
      body.add(tail);
      const tailMesh = add(tail, new THREE.CylinderGeometry(cat ? 0.035 : 0.045, cat ? 0.03 : 0.025, cat ? 0.55 : 0.36, 6), coatM, 0, cat ? 0.26 : 0.17, 0);
      tail.rotation.x = cat ? -0.3 : -0.7;
      // Four legs: front-left, front-right, hind-left, hind-right
      const legs = [[0.14, 0.3], [-0.14, 0.3], [0.14, -0.3], [-0.14, -0.3]].map(([x, z]) => {
        const hip = new THREE.Group();
        hip.position.set(x, 0.48, z);
        add(hip, new THREE.CylinderGeometry(0.075, 0.055, PET_LEG, 7), coatM, 0, -PET_LEG / 2, 0);
        add(hip, new THREE.SphereGeometry(0.065, 8, 6), lightM, 0, -PET_LEG, 0.025, 1, 0.6, 1.3);
        body.add(hip);
        return hip;
      });
      // A tennis ball for fetch (6.7 cm), kept out of sight in his pocket until they play
      const ball = new THREE.Mesh(new THREE.SphereGeometry(COMPANION_BALL_R, 14, 10), companionFinish(new THREE.MeshStandardMaterial({ color: cat ? 0xf43f5e : 0xd9f99d, roughness: 0.85 }), 'nylon', { texture: 'fibres' }));
      ball.castShadow = true;
      ball.visible = false;
      scene.add(ball);
      g.scale.setScalar(s);
      const entry = state.unlockedFeatures && state.unlockedFeatures.pet;
      const start = companionStartSpot(entry, state.botPos.x + 1.2, state.botPos.z - 0.8);
      g.position.set(start.x, companionGroundY(start.x, start.z), start.z);
      scene.add(g);
      companionPet = {
        group: g, body, head, tail, tailMesh, tongue: cat ? null : tongue, legs, ball, kind, species,
        pos: { x: start.x, z: start.z },
        target: { x: start.x, z: start.z },
        alertTarget: { x: start.x, z: start.z },
        _goal: { x: start.x, z: start.z },
        _stepOpts: { accel: species.accel, turn: species.turn, keep: species.keep, arrive: 0.25 },
        _groundOut: { gy: 0, targetPitch: 0 },
        mode: entry && entry.spot && entry.spot.mode === 'rest' ? 'rest' : 'roam', modeUntil: 0, followUntil: 0, alertUntil: 0, stuckTime: 0, clock: 0,
        restStuck: 0, restHere: false, rememberAt: 0,
        heading: 0, slopePitch: 0, speed: 0, gait: 0, gaitName: 'walk', legOff: PET_GAITS.walk.off.slice(), sit: 0, lie: 0, sniff: 0, eat: 0, carrying: false
      };
      companionApplyShadows(g, typeof graphicsLevel !== 'undefined' ? graphicsLevel : 'balanced');
      companionUpgradePetGlb(companionPet);
      companionPickRoamTarget(companionPet);
      if (typeof renderCompanionsUI === 'function') renderCompanionsUI();
    }

// Cached sculpted Blender GLB loader for pet dog/cat (assets/models/animals/dog.glb, cat.glb, CC0).
// Procedural geometry renders instantaneously, then swaps cleanly to the articulated GLB parts once loaded.
const companionPetGlbCache = new Map();
let companionPetGlbLoader = null;
function companionLoadPetGlb(kind) {
      const file = kind === 'cat' ? 'cat.glb' : 'dog.glb';
      let rec = companionPetGlbCache.get(file);
      if (rec) return rec.promise;
      rec = { scene: null, failed: false, promise: null };
      companionPetGlbCache.set(file, rec);
      if (typeof window === 'undefined' || typeof THREE.GLTFLoader !== 'function') {
        rec.failed = true;
        rec.promise = Promise.resolve(null);
        return rec.promise;
      }
      if (!companionPetGlbLoader) companionPetGlbLoader = new THREE.GLTFLoader();
      rec.promise = new Promise(resolve => {
        companionPetGlbLoader.load('assets/models/animals/' + file, gltf => {
          gltf.scene.traverse(o => {
            if (!o.isMesh) return;
            o.userData.sharedGeometry = true;
            o.userData.realModel = true;
          });
          rec.scene = gltf.scene;
          resolve(rec.scene);
        }, undefined, () => {
          rec.failed = true;
          resolve(null);
        });
      });
      return rec.promise;
    }
function companionUpgradePetGlb(pet) {
      if (!pet) return;
      const file = pet.kind === 'cat' ? 'cat.glb' : 'dog.glb';
      companionLoadPetGlb(pet.kind).then(root => {
        if (!root || companionPet !== pet || !pet.group || !pet.group.parent) return;
        const sc = COMPANION_U / (pet.species.scale || 1);
        const clonePart = (name) => {
          const src = root.getObjectByName(name);
          if (!src) return null;
          const c = src.clone(true);
          c.position.set(0, 0, 0);
          c.rotation.set(0, 0, 0);
          c.scale.setScalar(sc);
          c.traverse(o => {
            if (!o.isMesh) return;
            o.castShadow = true;
            o.receiveShadow = true;
            o.userData.sharedGeometry = true;
            o.userData.realModel = true;
            o.material = Array.isArray(o.material) ? o.material.map(m => m.clone()) : o.material.clone();
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
              if (typeof matchRendererEncoding === 'function') matchRendererEncoding(m);
            });
          });
          return c;
        };
        const replaceMeshes = (pivot, rep) => {
          if (!pivot || !rep) return;
          for (let i = pivot.children.length - 1; i >= 0; i--) {
            const ch = pivot.children[i];
            if (ch.isMesh) {
              pivot.remove(ch);
              if (ch.geometry && !ch.userData.sharedGeometry && ch.geometry.dispose) ch.geometry.dispose();
              if (ch.material) (Array.isArray(ch.material) ? ch.material : [ch.material]).forEach(m => { if (m && m.dispose) m.dispose(); });
            }
          }
          pivot.add(rep);
        };
        const b = clonePart('Body'), h = clonePart('Head'), t = clonePart('Tail');
        const legNames = ['LegFL', 'LegFR', 'LegBL', 'LegBR'];
        const ls = legNames.map(clonePart);
        if (!b || !h || !t || ls.some(x => !x)) return;
        replaceMeshes(pet.body, b);
        replaceMeshes(pet.head, h);
        const tongue = pet.kind === 'cat' ? null : clonePart('Tongue');
        if (tongue) {
          tongue.visible = false;
          pet.head.add(tongue);
          pet.tongue = tongue;
        }
        replaceMeshes(pet.tail, t);
        pet.tailMesh = t;
        for (let i = 0; i < pet.legs.length; i++) replaceMeshes(pet.legs[i], ls[i]);
        pet.group.userData.blenderModel = file;
        companionApplyShadows(pet.group, typeof graphicsLevel !== 'undefined' ? graphicsLevel : 'balanced');
      });
    }

// Take the pet out of the world and free its meshes (used when it is rebuilt as another kind)
function disposeCompanionPet() {
      const p = companionPet;
      if (!p) return;
      companionDisposeGroup(p.group);
      companionDisposeGroup(p.ball);
      companionPet = null;
    }
function disposeCompanionBot() {
      if (!companionBot) return;
      companionDisposeGroup(companionBot.group);
      companionBot = null;
    }

// Mail came in at the Post Office. The pet only notices if it is within earshot of the Post Office
// (about 22 units, 14 m): it trots over and sniffs at the door. It can't know about mail from anywhere else.
function onCompanionParcelArrival(entry) {
      if (typeof featureOn === 'function' && !featureOn('pet')) return;
      if (!companionPet && typeof buildPet3D === 'function') buildPet3D();
      const p = companionPet;
      if (!p || keloAsleepInBed() || companionFetch || p.mode === 'wait' || p.mode === 'eat') return;
      const po = typeof TOWN_LOCATIONS !== 'undefined' && TOWN_LOCATIONS.post_office;
      if (!po || Math.hypot(po.x - p.pos.x, po.z - p.pos.z) > 22) return;
      const safe = companionSafeSpot(po.x - 1.4, po.z + 1.4, po);
      p.alertTarget.x = safe.x;
      p.alertTarget.z = safe.z;
      p.mode = 'alert';
      p.alertUntil = p.clock + 9;
      p.stuckTime = 0;
      companionPetHappyUntil = p.clock + 6.5;
      companionPlayBark(p.kind);
      petSay(p.kind === 'cat' ? 'Mrrp? (ears turned to the Post Office)' : 'Woof! (heard something at the Post Office)', 4500);
    }

// A message came in for him. Nobody is physically here, so the pet doesn't run to greet anyone; if it
// is near him it just perks up because he does.
function onCompanionVisitorEvent(kind, visitor, text) {
      if (typeof featureOn === 'function' && !featureOn('pet')) return;
      const p = companionPet;
      if (!p || keloAsleepInBed() || companionFetch) return;
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      if (Math.hypot(kp.x - p.pos.x, kp.z - p.pos.z) > 8) return;
      companionPetHappyUntil = p.clock + 4;
      petSay(p.kind === 'cat' ? 'Mrrp?' : 'Woof?', 2500);
    }

// Lying on its rug or parked by his bed it stays where it is while he sleeps or stands about; as he comes walking by it gets up and makes
// way, and goes back when he is past. (Its rug lies in the only way out from beside his bed: it slept there at night and in the rain, and
// he was shut in for good, BUG-512)
function companionMakesWay(c) { return companionInWay(c) || Boolean(state.isWalking || (typeof hobbyRolls !== 'undefined' && hobbyRolls)) && !state.riding && Math.hypot(state.botPos.x - c.pos.x, state.botPos.z - c.pos.z) < 3; }
// Lying or sitting where something on wheels is coming: it gets up and goes to the side as well (BUG-710: asleep in the road the mixer went over it)
const _companionWay = { x: 0, z: 0 };
function companionInWay(c) { if (!state.riding) return false; _companionWay.x = _companionWay.z = 0; companionFromVehicles(c, _companionWay); return Math.hypot(_companionWay.x, _companionWay.z) > 0.05; }

// Where to meanwhile: straight off from him, not back to its place while he is still going by (it ran a ring and came back under his feet)
function companionStandClear(c, goal) {
      if (companionInWay(c)) { const w = _companionWay, l = Math.hypot(w.x, w.z); goal.x = c.pos.x + w.x / l * 2; goal.z = c.pos.z + w.z / l * 2; return; }
      const dx = c.pos.x - state.botPos.x, dz = c.pos.z - state.botPos.z, d = Math.hypot(dx, dz) || 1, go = d < 1.9 ? 1.2 : 0;
      goal.x = c.pos.x + dx / d * go; goal.z = c.pos.z + dz / d * go;
    }
// His pace meanwhile: a slow step while it gets up in front of him, and close by he all but waits for it to be out of his way, his feet not
// in it. Three seconds at most: cornered, it does not hold him
const COMPANION_WAIT = { FAR: 1.7, NEAR: 1.15, S: 3 };
function companionWaitPace(p, heading) {
      if (state.riding) return 1;
      const now = companionGameClock;
      for (const c of [companionPet, companionBot]) {
        if (!c || c.mode !== 'rest' || !companionMakesWay(c)) continue;
        const dx = c.pos.x - p.x, dz = c.pos.z - p.z, d = Math.hypot(dx, dz);
        if (d > COMPANION_WAIT.FAR || dx * Math.sin(heading) + dz * Math.cos(heading) < d * 0.2) continue;
        if (d > COMPANION_WAIT.NEAR) return 0.35;
        if (!(now - c.waitAt < 12)) c.waitAt = now;
        return now - c.waitAt < COMPANION_WAIT.S ? 0.04 : 0.6;
      }
      return 1;
    }

// How close its centre comes to his: its nose stays outside his body (KELO_RADIUS)
function petKeepDist(p) {
      const S = p.species;
      return S.keep * S.scale + (1 - S.scale) * 0.55;
    }

// A treat left lying within its nose's range (about 10 units): it goes for it. Looked at once a second.
function companionPetSniffsTreat(p, now) {
      if (now < (p.nextSniffAt || 0)) return false;
      p.nextSniffAt = now + 1;
      let best = null, bestD = 10;
      for (let i = 0; i < companionLostTreats.length; i++) {
        const T = companionLostTreats[i], d = Math.hypot(T.x - p.pos.x, T.z - p.pos.z);
        if (now < (T.skipUntil || 0)) continue;   // it couldn't get to this one a little while ago
        if (d < bestD && !companionPosBlocked(T.x, T.z, T)) { bestD = d; best = T; }
      }
      if (!best) return false;
      best.eatenFor = 0;
      // The pet's own target (not companionTreat, which is only the treat he is giving it now), so
      // whatever calls it away from it (fetch, a Call, the Post Office, Kelo coming over) leaves the
      // treat on the ground for later
      p.lostTarget = best;
      p.mode = 'eat';
      p.modeUntil = now + 30;
      p.lostUntil = now + 20;
      return true;
    }

// A lost treat it was going for: dropped as soon as something else calls it away (the treat stays on
// the ground for later), and given up on (left there, skipped for 2 minutes) if it can't get to it in
// 20 s or is stuck for 6
function companionPetLostTreatTick(p, now) {
      if (!p.lostTarget) return;
      if (p.mode !== 'eat' || companionTreat) { p.lostTarget = null; return; }
      // (only while it is still on its way: once it has got there and started eating, it finishes)
      if (!(p.lostTarget.eatenFor > 0) && (now > p.lostUntil || p.stuckTime > 6)) {
        p.lostTarget.skipUntil = now + 120;
        p.lostTarget = null;
        p.mode = 'roam';
        p.stuckTime = 0;
        companionPickRoamTarget(p);
      }
    }

// Which gait for this speed, with a little hysteresis so it doesn't flicker between two
function petGaitFor(p, speed) {
      const S = p.species;
      const cur = p.gaitName;
      const toTrot = (S.walk + S.trot) / 2, toGallop = (S.trot + S.gallop) / 2;
      if (cur === 'gallop') return speed < toGallop * 0.88 ? (speed < toTrot ? 'walk' : 'trot') : 'gallop';
      if (cur === 'trot') return speed > toGallop * 1.05 ? 'gallop' : speed < toTrot * 0.88 ? 'walk' : 'trot';
      return speed > toGallop * 1.05 ? 'gallop' : speed > toTrot * 1.05 ? 'trot' : 'walk';
    }

function updatePetAnimal(t) {
      const p = companionPet;
      if (!p) return;
      const dt = companionDt(p, t);
      companionGameClock = t;
      companionWorldTick(t);
      p.clock += dt;
      const now = p.clock;
      const S = p.species;
      const kp = keloGroup.position;
      const kd = Math.hypot(kp.x - p.pos.x, kp.z - p.pos.z);

      if (p.mode === 'follow') {
        recordCompanionTrail();
        if (now > p.followUntil) {
          p.mode = 'roam';
          companionPickRoamTarget(p);
        }
      }

      const asleep = keloAsleepInBed();
      // Rain (and a nap in the early afternoon) send it indoors to the rug too
      const shelter = companionWorld.raining || (companionWorld.hour >= 13.5 && companionWorld.hour < 15);
      const nightRest = asleep || ((companionIsNightOrSleep() || shelter) && p.mode !== 'follow' && p.mode !== 'alert' && p.mode !== 'wait' && p.mode !== 'eat' && !companionFetch);

      companionPetLostTreatTick(p, now);

      // State transitions
      if (companionFetch) {
        p.mode = 'fetch';
      } else if (p.mode === 'fetch') {
        p.mode = 'roam';
        companionPickRoamTarget(p);
      } else if (p.mode === 'wait' || p.mode === 'eat') {
        if (now > p.modeUntil && !(p.mode === 'eat' && companionTreat)) { p.mode = 'roam'; p.lostTarget = null; companionPickRoamTarget(p); }
      } else if (nightRest) {
        if (p.mode !== 'rest') { p.mode = 'rest'; p.restStuck = 0; p.restHere = false; }
      } else if (p.mode === 'rest') {
        p.mode = 'roam';
        companionPickRoamTarget(p);
      } else if (p.mode === 'alert') {
        if (now > p.alertUntil) {
          p.mode = 'roam';
          companionPickRoamTarget(p);
        }
      } else if (p.mode !== 'follow' && !companionTreat && companionLostTreats.length && companionPetSniffsTreat(p, now)) {
        // (found a treat left lying: it goes and eats it)
      } else if (p.mode !== 'follow') {
        if (p.mode === 'roam') {
          const td = Math.hypot(p.target.x - p.pos.x, p.target.z - p.pos.z);
          if (td < 0.45 || p.stuckTime > 3.0) {
            p.stuckTime = 0;
            p.mode = Math.random() < 0.45 ? 'sniff' : 'idle';
            p.modeUntil = now + 3 + Math.random() * 4;
          }
        } else if (p.mode === 'idle' || p.mode === 'sniff') {
          if (now > p.modeUntil) {
            p.mode = 'roam';
            companionPickRoamTarget(p);
          }
        }
      }

      // Goal & speed (no per-frame allocations)
      const goal = p._goal;
      let speed = S.walk;
      p._stepOpts.arrive = 0.25;
      if (companionFetch) {
        const fg = companionFetch.petGoal;
        goal.x = fg.x; goal.z = fg.z;
        speed = companionFetch.petSpeed || S.gallop;
        p._stepOpts.arrive = companionFetch.petArrive || 0.2;
      } else if (p.mode === 'eat' && (companionTreat || p.lostTarget)) {
        const TT = companionTreat || p.lostTarget;
        // Nose over the treat
        const a = Math.atan2(TT.x - p.pos.x, TT.z - p.pos.z);
        const reach = 0.72 * S.scale;
        goal.x = TT.x - Math.sin(a) * reach; goal.z = TT.z - Math.cos(a) * reach;
        speed = S.trot;
        p._stepOpts.arrive = 0.08;
      } else if (p.mode === 'wait') {
        goal.x = p.pos.x; goal.z = p.pos.z;
      } else if (p.mode === 'rest') {
        const rug = companionHomeSpot('rug');
        if (p.restHere) { goal.x = p.pos.x; goal.z = p.pos.z; } else { goal.x = rug.x; goal.z = rug.z; }
        speed = S.walk;
        p._stepOpts.arrive = 0.15;
      } else if (p.mode === 'alert') {
        goal.x = p.alertTarget.x; goal.z = p.alertTarget.z;
        speed = S.trot;
      } else if (p.mode === 'follow') {
        speed = kd > 7 ? S.gallop : kd > 3 ? S.trot : S.walk;
        if (kd > 6) {
          goal.x = kp.x; goal.z = kp.z;   // far off: its own way over (A*), then his trail
        } else if (state.isWalking || kd > 2.2) {
          const tp = companionTrailPoint(1.5);
          goal.x = tp.x; goal.z = tp.z;
        } else {
          const sx = kp.x + Math.cos(keloGroup.rotation.y) * 1.5;
          const sz = kp.z - Math.sin(keloGroup.rotation.y) * 1.5;
          if (Math.hypot(sx - p.pos.x, sz - p.pos.z) <= 3) { goal.x = sx; goal.z = sz; }
          else { goal.x = p.pos.x; goal.z = p.pos.z; }
        }
      } else if (p.mode === 'roam') {
        goal.x = p.target.x; goal.z = p.target.z;
        speed = kd > 20 ? S.trot : S.walk;
      } else {
        goal.x = p.pos.x; goal.z = p.pos.z;
      }

      // Keeps its nose off Kelo-1 (and clear of the robot); at fetch delivery it comes in close on purpose
      const up = p.mode === 'rest' && companionMakesWay(p);   // (at once, and a little further off than when it walks beside him)
      p._stepOpts.keep = ((p.mode === 'rest' && !up) || (companionFetch && companionFetch.phase === 'carry')) ? 0 : petKeepDist(p) + (up ? 0.5 : 0);
      if (up) { companionStandClear(p, goal); speed = S.trot; }
      const moved = companionStep(p, goal, speed, dt, p._stepOpts);
      const goalD = Math.hypot(goal.x - p.pos.x, goal.z - p.pos.z);
      // Not getting anywhere toward a goal (any mode): counts as stuck, so the way is planned again
      if (moved < 0.002 && goalD > 0.5 && p.mode !== 'wait' && p.mode !== 'idle' && p.mode !== 'sniff') p.stuckTime += dt;
      else p.stuckTime = 0;
      // Can't reach the rug: it curls up where it is
      if (p.restHere && p.mode === 'rest' && moved > 0.004) { p.restHere = false; p.restStuck = 0; }   // (up, to make way for him)
      if (p.mode === 'rest' && !p.restHere) {
        if (goalD > 0.3 && moved < 0.003) { p.restStuck += dt; p.stuckTime = p.restStuck; } else p.restStuck = 0;
        if (p.restStuck > 6) p.restHere = true;
      }

      const faceKelo = Math.atan2(kp.x - p.pos.x, kp.z - p.pos.z);
      const restingOnRug = p.mode === 'rest' && (p.restHere || goalD < 0.3);
      if (moved < 0.002 && !companionFetch && p.mode !== 'eat') {
        const idleFace = restingOnRug ? p.heading : (p.mode === 'alert' || p.mode === 'follow' || p.mode === 'wait' || kd < 3.5) ? faceKelo : p.heading;
        p.heading = companionAngleTo(p.heading, idleFace, 2.5, dt);
      }

      const ground = companionUpdateGround(p, p.pos.x, p.pos.z, p.heading, 0.45 * S.scale, restingOnRug);
      const gy = ground.gy;
      p.slopePitch = (p.slopePitch || 0) + (ground.targetPitch - (p.slopePitch || 0)) * (1 - Math.exp(-8 * dt));
      p.group.position.set(p.pos.x, gy, p.pos.z);
      p.group.rotation.y = p.heading;
      p.group.rotation.x = p.slopePitch;

      const eatT = p.mode === 'eat' ? (companionTreat || p.lostTarget) : null;
      const eating = Boolean(eatT) && goalD < 0.15;
      const lieGoal = restingOnRug ? 1 : 0;
      const sniffing = !restingOnRug && moved < 0.002 && !companionFetch && !eating && (p.mode === 'sniff' || (p.mode === 'idle' && now > companionPetHappyUntil && Math.sin(t * 0.35 + 2) > 0.7));
      const sitGoal = !lieGoal && !sniffing && !eating && p.speed < 0.15 && p.mode !== 'alert' && !(companionFetch && companionFetch.phase !== 'hold') ? 1 : 0;
      p.lie += (lieGoal - p.lie) * (1 - Math.exp(-2 * dt));
      p.sit += (sitGoal - p.sit) * (1 - Math.exp(-3 * dt));

      // Legs: a walk, trot or gallop by speed; the stride is timed by distance, so the paws on the
      // ground keep pace with the ground (no sliding). Past the leg's swing the cadence rises instead.
      const gname = petGaitFor(p, p.speed);
      p.gaitName = gname;
      const G = PET_GAITS[gname];
      const legLen = PET_LEG * S.scale;
      const fNominal = S.hz[gname] * Math.sqrt(Math.max(0.05, p.speed) / S[gname]);
      const fNoSlide = p.speed * G.duty / (2 * legLen * Math.sin(PET_MAX_SWING));
      const freq = Math.max(fNominal, fNoSlide);
      const stride = freq > 0 ? p.speed / freq : 0;
      const swing = Math.asin(Math.min(Math.sin(PET_MAX_SWING), stride * G.duty / (2 * legLen)));
      if (p.speed > 0.02) p.gait = (p.gait + freq * dt) % 1;
      const walkAmt = Math.min(1, p.speed / 0.3);
      const blend = 1 - Math.exp(-6 * dt);
      for (let i = 0; i < p.legs.length; i++) {
        let d = G.off[i] - p.legOff[i];
        d -= Math.round(d);
        p.legOff[i] += d * blend;
        const leg = p.legs[i];
        const front = i < 2;
        let r = Math.sin((p.gait + p.legOff[i]) * Math.PI * 2) * swing * walkAmt;
        if (!front) r -= p.sit * 1.3;
        r -= p.lie * (front ? -1.35 : 1.35);
        leg.rotation.x = r;
      }
      p.body.rotation.x = -p.sit * 0.45 + (eating ? 0.25 : 0);
      p.body.position.y = -p.lie * 0.36 - p.sit * 0.08 + (walkAmt > 0.1 ? Math.abs(Math.sin(p.gait * Math.PI * 2)) * G.bob : 0);
      p.body.position.z = -p.sit * 0.06;

      const lookTarget = (companionFetch && !p.carrying && companionFetch.ball && companionFetch.ball.state !== 'kelo')
        ? Math.atan2(companionFetch.ball.x - p.pos.x, companionFetch.ball.z - p.pos.z)
        : faceKelo;
      const trackKelo = p.mode === 'follow' || p.mode === 'alert' || p.mode === 'wait' || Boolean(companionFetch) || kd < 4.5;
      const targetHeadY = (p.lie > 0.5 || sniffing || eating || !trackKelo) ? 0 : Math.max(-0.75, Math.min(0.75, companionSignedAngleDiff(p.heading, lookTarget)));
      const targetHeadX = p.lie > 0.5 ? 0.5 : eating ? 1.05 + Math.sin(t * 11) * 0.06 : sniffing ? 0.9 + Math.sin(t * 9) * 0.08 : p.sit * 0.35 - 0.12;
      p.head.rotation.y = companionAngleTo(p.head.rotation.y, targetHeadY, 6, dt);
      p.head.rotation.x = companionAngleTo(p.head.rotation.x, targetHeadX, 6, dt);

      const happy = (kd < 4 || now < companionPetHappyUntil || p.mode === 'alert') && !restingOnRug;
      if (p.kind === 'cat') p.tail.rotation.set(-0.3 - p.lie * 1.0, Math.sin(t * (now < companionPetHappyUntil ? 4 : 1.4)) * 0.35, 0);
      else p.tail.rotation.set(-0.7 + p.lie * 1.2, Math.sin(t * (happy ? 14 : 4)) * (happy ? 0.6 : 0.2), 0);
      if (p.tongue) p.tongue.visible = p.speed > S.trot * 0.9 || (happy && p.sit > 0.5);

      // Eating the treat he put down
      if (eating) {
        eatT.eatenFor += dt;
        if (eatT.eatenFor >= COMPANION_TREAT_EAT_SECS) {
          const E = eatT;
          if (E.mesh) E.mesh.visible = false;
          E.done = true;
          if (E.lost) {
            const k = companionLostTreats.indexOf(E);
            if (k >= 0) companionLostTreats.splice(k, 1);
            if (E.mesh) companionDisposeGroup(E.mesh);
          }
          if (companionTreat === E) companionTreat = null;
          if (p.lostTarget === E) p.lostTarget = null;
          p.modeUntil = now + 1.5;
          companionPetHappyUntil = now + 8;
        }
      }

      if (companionFetch) companionFetchFrame(p, dt, gy);
      if (now > p.rememberAt) { p.rememberAt = now + 3; companionRemember(p, state.unlockedFeatures && state.unlockedFeatures.pet); companionShadowCheck(p); }
      if (!companionBot) updateCompanionBubble();
    }

// --- Fetch -------------------------------------------------------------------------------------
// The ball: in his hand, flying (gravity only), bouncing and rolling on the grass (a tennis ball keeps
// about 55% of its speed off the ground and rolls to a stop at about 1.5 m/s²), in the pet's mouth,
// or lying still.
const COMPANION_BALL_BOUNCE = 0.55, COMPANION_BALL_ROLL_DECEL = 1.5 * COMPANION_U;
// In the palm that throws it (it hung in the air beside him, and he stood there with open hands)
function companionBallHand(ball) {
      if (typeof keloRightHand !== 'undefined' && keloRightHand && keloRightHand.localToWorld && typeof KELO_PALM === 'number') {
        keloRightHand.updateWorldMatrix(true, false);
        const v = keloRightHand.localToWorld(_companionPalm.set(0, -KELO_PALM - COMPANION_BALL_R * 0.8, 0.02));
        ball.x = v.x; ball.y = v.y; ball.z = v.z;
        return;
      }
      const kp = keloGroup.position, ry = keloGroup.rotation.y;
      ball.x = kp.x + Math.sin(ry) * 0.25 + Math.cos(ry) * -0.32;
      ball.z = kp.z + Math.cos(ry) * 0.25 - Math.sin(ry) * -0.32;
      ball.y = companionGroundY(kp.x, kp.z) + 1.45;
    }

// The solid thing the ball touches at (x, z), by its real radius (one shared result), or null
const _companionBallHitOut = { nx: 0, nz: 0 };
// The posts js/house.js stands along its walls (for walking) are left to the wall lines below, so the
// two tests never disagree (a ball held at the wall face would otherwise sit inside a post)
let companionHouseWallPosts = null, companionHouseWallPostsFor = null;
function companionIsHouseWallPost(o) {
      if (typeof HOUSE === 'undefined' || !HOUSE || !Array.isArray(HOUSE.obstacles)) return false;
      if (companionHouseWallPostsFor !== HOUSE.obstacles) {
        companionHouseWallPostsFor = HOUSE.obstacles;
        companionHouseWallPosts = new Set();
        const w2 = HOUSE.w / 2, d2 = HOUSE.d / 2;
        HOUSE.obstacles.forEach(q => {
          const lx = q.x - HOUSE.x, lz = q.z - HOUSE.z;
          const onNS = Math.abs(Math.abs(lz) - d2) < 0.05 && Math.abs(lx) <= w2 + 0.05;
          const onEW = Math.abs(Math.abs(lx) - w2) < 0.05 && Math.abs(lz) <= d2 + 0.05;
          if (onNS || onEW) companionHouseWallPosts.add(q);
        });
      }
      return companionHouseWallPosts.has(o);
    }
function companionBallHit(x, z) {
      if (typeof worldObstacles === 'undefined' || typeof obstacleProbe !== 'function') return null;
      for (let i = 0; i < worldObstacles.length; i++) {
        if (companionIsHouseWallPost(worldObstacles[i])) continue;
        const P = obstacleProbe(worldObstacles[i], x, z);
        if (P.d < COMPANION_BALL_R) { _companionBallHitOut.nx = P.nx; _companionBallHitOut.nz = P.nz; return _companionBallHitOut; }
      }
      return null;
    }
// The house's walls as solid lines (js/house.js keeps them as a row of posts for walking, with gaps a
// ball fits through): where along this step the ball first touches one, with its doorway left open.
// Moves the ball to the touch point and bounces it; returns true on a hit. Allocation-free.
function companionBallWallLine(ball, dx, dz, along, wall, lo, hi, doorHalf, centre) {
      // along: 'z' for a wall at z = wall (running in x), 'x' for one at x = wall (running in z)
      // (it touches the wall's face: the walls are 0.2 thick, js/house.js)
      const R = COMPANION_BALL_R + 0.1;
      const p = along === 'z' ? ball.z : ball.x, dp = along === 'z' ? dz : dx;
      const side = p >= wall ? 1 : -1;
      if (dp * side >= 0) return -1;   // moving away from it (or along it)
      const t = (wall + side * R - p) / dp;
      if (t < 0 || t > 1) return -1;
      const q = along === 'z' ? ball.x + dx * t : ball.z + dz * t;
      if (q < lo - R || q > hi + R) return -1;
      if (doorHalf > 0 && Math.abs(q - centre) < doorHalf - R) return -1;
      return t;
    }
function companionBallHouseHit(ball, dx, dz) {
      if (typeof HOUSE === 'undefined' || !HOUSE || !HOUSE.w) return false;
      const hx = HOUSE.x, hz = HOUSE.z, w2 = HOUSE.w / 2, d2 = HOUSE.d / 2;
      // The front door slides open only while Kelo is within 2.8 units of it (js/house.js), and the
      // opening is only door-high: otherwise the whole front wall is shut
      const bp = state.botPos;
      const doorOpen = bp && Math.hypot(bp.x - hx, bp.z - (hz + d2)) < 2.8 && state.currentLocKey !== 'bed'
        && ball.y < companionGroundY(hx, hz + d2) + (HOUSE.doorH || 3.1);
      const door = doorOpen ? (HOUSE.doorW || 1.8) / 2 : 0;
      let best = 2, axis = 0, t;
      if ((t = companionBallWallLine(ball, dx, dz, 'z', hz - d2, hx - w2, hx + w2, 0, hx)) >= 0 && t < best) { best = t; axis = 2; }
      if ((t = companionBallWallLine(ball, dx, dz, 'z', hz + d2, hx - w2, hx + w2, door, hx)) >= 0 && t < best) { best = t; axis = 2; }
      if ((t = companionBallWallLine(ball, dx, dz, 'x', hx - w2, hz - d2, hz + d2, 0, hz)) >= 0 && t < best) { best = t; axis = 1; }
      if ((t = companionBallWallLine(ball, dx, dz, 'x', hx + w2, hz - d2, hz + d2, 0, hz)) >= 0 && t < best) { best = t; axis = 1; }
      if (!axis) return false;
      ball.x += dx * best; ball.z += dz * best;
      if (axis === 2) { ball.vz = -ball.vz * 0.5; ball.vx *= 0.8; } else { ball.vx = -ball.vx * 0.5; ball.vz *= 0.8; }
      return true;
    }
// One step of the ball across the ground, swept: the house walls as lines, then everything else in
// sub-steps no longer than the ball's radius, so a long step (a slow frame) can't jump through anything
function companionBallMoveXZ(ball, dt, F) {
      const dx = ball.vx * dt, dz = ball.vz * dt;
      if (companionBallHouseHit(ball, dx, dz)) { F.wallHits = (F.wallHits || 0) + 1; return true; }
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / COMPANION_BALL_R));
      for (let i = 0; i < n; i++) {
        const nx = ball.x + dx / n, nz = ball.z + dz / n;
        if (companionBallHit(nx, nz)) { companionBallReflect(ball); F.wallHits = (F.wallHits || 0) + 1; return true; }
        ball.x = nx; ball.z = nz;
      }
      return false;
    }
// Bounce its sideways speed off the surface it hit (a tennis ball keeps about half off a wall)
function companionBallReflect(ball) {
      const n = _companionBallHitOut, vn = ball.vx * n.nx + ball.vz * n.nz;
      if (vn < 0) { ball.vx -= 1.5 * vn * n.nx; ball.vz -= 1.5 * vn * n.nz; }
      ball.vx *= 0.8; ball.vz *= 0.8;
    }

// One step of the ball on its own: in the air, bouncing, rolling to where it lies
function companionBallStep(ball, dt, F) {
      if (ball.state === 'flight') {
        ball.vy -= COMPANION_G * dt;
        // A wall, post or trunk in the way: it bounces off (everything solid at home stands taller than
        // a thrown ball flies: the house walls are 3.6 units)
        companionBallMoveXZ(ball, dt, F);
        ball.y += ball.vy * dt;
        const wet = companionInWater(ball.x, ball.z);
        const floor = wet ? (typeof WATER_LEVEL === 'number' ? WATER_LEVEL : -0.18) + COMPANION_BALL_R * 0.4 : companionGroundY(ball.x, ball.z) + COMPANION_BALL_R;
        if (ball.y <= floor) {
          ball.y = floor;
          if (wet) { ball.vx = 0; ball.vy = 0; ball.vz = 0; ball.state = 'float'; }   // it floats where it came down
          else if (Math.abs(ball.vy) * COMPANION_BALL_BOUNCE > 1.2) { ball.vy = -ball.vy * COMPANION_BALL_BOUNCE; ball.vx *= 0.8; ball.vz *= 0.8; F.bounces++; }
          else { ball.vy = 0; ball.state = 'roll'; }
        }
      } else {
        const v = Math.hypot(ball.vx, ball.vz);
        const nv = Math.max(0, v - COMPANION_BALL_ROLL_DECEL * dt);
        if (nv <= 0.02) { ball.vx = 0; ball.vz = 0; ball.state = 'rest'; }
        else { ball.vx *= nv / v; ball.vz *= nv / v; }
        const nx = ball.x + ball.vx * dt, nz = ball.z + ball.vz * dt;
        // Off a wall it rolls back a little; at the water's edge (or the pit's rim) it stops
        if (companionNoGo(nx, nz)) { ball.vx = 0; ball.vz = 0; ball.state = 'rest'; }
        else companionBallMoveXZ(ball, dt, F);
        ball.y = companionGroundY(ball.x, ball.z) + COMPANION_BALL_R;
        ball.roll += v * dt / COMPANION_BALL_R;
      }
    }

function companionFetchFrame(p, dt, petGy) {
      const F = companionFetch, ball = F.ball, S = p.species;
      if (ball.state === 'kelo') companionBallHand(ball);
      else if (ball.state === 'flight' || ball.state === 'roll') {
        companionBallStep(ball, dt, F);
      } else if (ball.state === 'mouth') {
        const reach = 0.78 * S.scale;
        ball.x = p.pos.x + Math.sin(p.heading) * reach;
        ball.z = p.pos.z + Math.cos(p.heading) * reach;
        ball.y = petGy + (0.72 + p.body.position.y) * S.scale;
      } else if (ball.state === 'rest') {
        ball.y = companionGroundY(ball.x, ball.z) + COMPANION_BALL_R;
      }
      p.ball.position.set(ball.x, ball.y, ball.z);
      p.ball.rotation.x = ball.roll;
      p.ball.visible = ball.state !== 'pocket';

      // The pet's side: chase it, pick it up when its mouth is at the ball, bring it back
      if (F.phase === 'chase') {
        // Its mouth to the ball: the body stops a head's length short of it
        const da = Math.atan2(ball.x - p.pos.x, ball.z - p.pos.z), reach0 = 0.72 * S.scale;
        F.petGoal.x = ball.x - Math.sin(da) * reach0; F.petGoal.z = ball.z - Math.cos(da) * reach0;
        F.petSpeed = S.gallop;
        F.petArrive = 0.15;
        const mx = p.pos.x + Math.sin(p.heading) * 0.72 * S.scale, mz = p.pos.z + Math.cos(p.heading) * 0.72 * S.scale;
        const atBall = Math.hypot(mx - ball.x, mz - ball.z) < 0.28 + 0.1 * S.scale;
        if ((ball.state === 'roll' || ball.state === 'rest') && atBall && Math.hypot(ball.vx, ball.vz) < 3) {
          if (F.cat && Math.random() < 0.5) { F.phase = 'bat'; F.batUntil = p.clock + 2.5; }
          else { ball.state = 'mouth'; p.carrying = true; F.phase = 'carry'; }
        }
      } else if (F.phase === 'carry') {
        // To his feet, its nose at the edge of his reach
        const kp = keloGroup.position;
        const a = Math.atan2(p.pos.x - kp.x, p.pos.z - kp.z);
        const standOff = (typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.55) + 0.78 * S.scale + 0.12;
        F.petGoal.x = kp.x + Math.sin(a) * standOff; F.petGoal.z = kp.z + Math.cos(a) * standOff;
        F.petSpeed = S.trot;
        F.petArrive = 0.2;
        if (Math.hypot(p.pos.x - F.petGoal.x, p.pos.z - F.petGoal.z) < 0.3 && p.speed < 0.4) {
          // Drops it at his feet
          ball.state = 'rest';
          const reach = 0.78 * S.scale;
          ball.x = p.pos.x + Math.sin(p.heading) * reach; ball.z = p.pos.z + Math.cos(p.heading) * reach;
          p.carrying = false;
          F.phase = 'delivered';
        }
      } else if (F.phase === 'bat') {
        // The cat pats at it and sits by it: it doesn't bring it back
        F.petGoal.x = p.pos.x; F.petGoal.z = p.pos.z;
        if (p.clock > F.batUntil) F.phase = 'left';
      } else if (F.phase === 'hold' || F.phase === 'left' || F.phase === 'delivered' || F.phase === 'gaveup') {
        if (F.phase === 'hold') {
          // Waiting beside him, eyes on the ball
          const kp = keloGroup.position, ry = keloGroup.rotation.y;
          F.petGoal.x = kp.x + Math.cos(ry) * 1.6; F.petGoal.z = kp.z - Math.sin(ry) * 1.6;
          F.petSpeed = S.trot;
        } else { F.petGoal.x = p.pos.x; F.petGoal.z = p.pos.z; }
      }
      if (F.phase === 'chase' && p.clock > F.chaseUntil) F.phase = 'gaveup';
    }

// A clear throw from where he stands: open dry ground 5-13 units off (3-8 m), with nothing between
// him and it at ground level (so it never flies through the house), away from the lake
function pickFetchLandingSpot(origin, throwNo) {
      // (9 units back from the water: bounces and the roll carry it up to about 11 units past where
      // it first lands, and the throws go every way)
      const valid = (x, z) => {
        if (z > companionLakeMaxZ(x) - 9.0) return false;
        if (companionPosBlocked(x, z, null)) return false;
        if (typeof segmentClear === 'function' && !segmentClear(origin.x, origin.z, x, z, COMPANION_NOWHERE)) return false;
        return true;
      };
      const base = throwNo * 2.1;
      let first = null, looked = 0;
      for (let attempt = 0; attempt < 48; attempt++) {
        const ang = base + attempt * 2.399;   // round the compass, a different way each throw
        const dist = 5 + ((attempt * 0.618 + throwNo * 0.3) % 1) * 8;
        const x = origin.x + Math.sin(ang) * dist;
        const z = origin.z + Math.cos(ang) * dist;
        if (!valid(x, z)) continue;
        const land = { x, z };
        if (!first) first = land;
        if (looked++ >= FETCH_LOOKS) break;
        if (fetchRestsFree(origin, land)) return land;
      }
      return first;
    }
// Where the ball comes to lie when he throws it there: in the open, with room round it for the dog's nose. It bounces and rolls on for 6 units and more;
// the first throw of every game rolled in beside something by the house, the dog ran round it for 25 s and he had to fetch the ball himself
const FETCH_LOOKS = 16, FETCH_ROOM = 1.3, FETCH_HAND = { up: 2.6, ahead: 0.45 };   // (his hand as he lets go)
function fetchRestsFree(origin, land) {
      if (typeof worldObstacles === 'undefined') return true;
      const k = FETCH_HAND.ahead / (Math.hypot(land.x - origin.x, land.z - origin.z) || 1), from = { x: origin.x + (land.x - origin.x) * k, y: companionGroundY(origin.x, origin.z) + FETCH_HAND.up, z: origin.z + (land.z - origin.z) * k };
      const ball = { ...from, state: 'flight', roll: 0 }, F = {}, all = worldObstacles;
      companionThrowVelocity(from, land, ball);
      const near = all.filter(o => Math.hypot(o.x - origin.x, o.z - origin.z) - (o.hw !== undefined ? Math.hypot(o.hw, o.hd || 0) : o.r || 0) < 26);
      worldObstacles = near;
      try { for (let i = 0; i < 600 && (ball.state === 'flight' || ball.state === 'roll'); i++) companionBallStep(ball, 1 / 30, F); } finally { worldObstacles = all; }
      return ball.state === 'rest' && companionMinObstacleDist(ball.x, ball.z, null, near) > FETCH_ROOM && (typeof segmentClear !== 'function' || segmentClear(origin.x, origin.z, ball.x, ball.z, COMPANION_NOWHERE));
    }

// The launch speed for a throw from height h0 to a spot d away at 35° (gravity only)
function companionThrowVelocity(from, land, out) {
      const dx = land.x - from.x, dz = land.z - from.z, d = Math.hypot(dx, dz) || 1;
      const h0 = from.y - (companionGroundY(land.x, land.z) + COMPANION_BALL_R);
      const th = 35 * Math.PI / 180, c = Math.cos(th);
      const v = Math.sqrt(COMPANION_G * d * d / (2 * c * c * Math.max(0.1, d * Math.tan(th) + h0)));
      out.vx = dx / d * v * c; out.vz = dz / d * v * c; out.vy = v * Math.sin(th);
      return v;
    }

// He walks to the ball and picks it up himself (when the pet didn't bring it)
const _companionPalm = new THREE.Vector3();
if (typeof keloEveryFrame === 'function') keloEveryFrame(() => { const F = companionFetch, p = companionPet; if (F && p && p.ball && F.ball.state === 'kelo') { companionBallHand(F.ball); p.ball.position.set(F.ball.x, F.ball.y, F.ball.z); } });
// Over his shoulder and forward; done when his hand lets go (in his own frame: +x his throwing arm, +z ahead)
async function companionThrowArm() {
      if (typeof setKeloReach !== 'function' || typeof KELO_SHOULDER === 'undefined' || typeof keloNextFrame !== 'function') { if (typeof playEmote === 'function') playEmote('wave', 900); await companionSleep(450); return; }
      const c = keloClock(), y = KELO_SHOULDER.y, K = [[0, 0.40, -0.45, 0.25], [420, 0.46, 0.42, -0.18], [560, 0.40, 0.55, 0.10], [700, 0.24, 0.34, 0.50], [980, 0.05, -0.35, 0.42]], r = new THREE.Vector3();
      const arm = () => { const t = Math.min(980, c()); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = (t - a[0]) / (b[0] - a[0]); keloGroup.localToWorld(r.set(a[1] + (b[1] - a[1]) * k, y + a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k)); return { l: null, r, own: true }; };
      setKeloReach(arm, 1100, { held: true });
      while (c() < 680) await keloNextFrame();
      setTimeout(() => clearKeloReach(arm), 500);
    }
// Down to it, his hand on it, and up with it
async function companionPickBall(ball) {
      if (typeof keloDoing === 'function') keloDoing('inspect');
      await companionSleep(600);
      const v = new THREE.Vector3(), to = () => ({ l: null, r: v.set(ball.x, ball.y, ball.z), own: true }), reach = typeof setKeloReach === 'function';
      if (reach) setKeloReach(to, 2000, { held: true });
      await companionSleep(600);
      ball.state = 'kelo';
      if (reach) clearKeloReach(to);
      if (typeof keloDoing === 'function') keloDoing(null);
    }
async function companionKeloFetchesBall(F) {
      const ball = F.ball;
      for (let i = 0; i < 40 && ball.state === 'flight'; i++) await companionSleep(100);
      const spot = companionSafeSpot(ball.x, ball.z, ball);
      state.targetPos = { x: spot.x, z: spot.z };
      renderAllUI();
      await waitForArrival(45000);
      const near = Math.hypot(ball.x - state.botPos.x, ball.z - state.botPos.z) < 1.3;
      if (near) { state.botRotY = Math.atan2(ball.x - state.botPos.x, ball.z - state.botPos.z); await companionPickBall(ball); }
      return near;
    }

// Fetch by the house: he throws the ball, the dog runs for it and brings it back (the cat... sometimes)
async function playFetch(originLabel = 'Playing Fetch') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (!companionPet) buildPet3D();
      const p = companionPet;
      if (!p) return false;
      const n = petName();
      if (companionWorldTick(companionGameClock).night) {
        state.speechBubble = `It's too dark to see a ball, ${n}. We'll play in the morning.`;
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      const cat = p.kind === 'cat';
      try {
        const yard = companionHomeSpot('yard');
        // Last time the ball ended up somewhere he couldn't get to: he goes for it first
        if (companionLooseBall) {
          const L = companionLooseBall;
          companionFetch = {
            phase: 'left', cat, petGoal: { x: p.pos.x, z: p.pos.z }, petSpeed: p.species.trot, petArrive: 0.3,
            ball: { x: L.x, y: L.y, z: L.z, vx: 0, vy: 0, vz: 0, roll: 0, state: L.state }, chaseUntil: 0, batUntil: 0, bounces: 0, wallHits: 0
          };
          state.speechBubble = 'First I need the ball back from where it ended up.';
          renderAllUI();
          if (!(await companionKeloFetchesBall(companionFetch))) {
            state.speechBubble = 'The ball is still out where I can\'t reach it. No fetch today.';
            renderAllUI();
            return false;
          }
          companionLooseBall = null;
        }
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the yard by his house';
        state.targetPos = { x: yard.x, z: yard.z };
        state.moodEmoji = cat ? '🐈' : '🐕';
        state.moodTitle = cat ? `Playing with ${n}` : `Playing fetch with ${n}`;
        state.speechBubble = cat ? `${n}! Want to chase the ball?` : `${n}! Who wants the ball? Who wants it?`;
        // The pet comes along to the yard
        p.mode = 'follow'; p.followUntil = p.clock + 60;
        renderAllUI();
        await waitForArrival(60000);
        const F = companionFetch || (companionFetch = {
          phase: 'hold', cat, petGoal: { x: p.pos.x, z: p.pos.z }, petSpeed: p.species.trot, petArrive: 0.3,
          ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, roll: 0, state: 'kelo' }, chaseUntil: 0, batUntil: 0, bounces: 0, wallHits: 0
        });
        F.phase = 'hold';
        F.ball.state = 'kelo';
        companionBallHand(F.ball);
        // Wait for the pet to come up beside him
        for (let i = 0; i < 60 && Math.hypot(p.pos.x - state.botPos.x, p.pos.z - state.botPos.z) > 3; i++) await companionSleep(250);
        let fetched = 0, picked = 0, thrown = 0;
        for (let throwNo = 0; throwNo < 3; throwNo++) {
          const land = pickFetchLandingSpot(state.botPos, throwNo);
          if (!land) { state.speechBubble = 'There\'s no clear spot to throw it from here.'; renderAllUI(); break; }
          state.botRotY = Math.atan2(land.x - state.botPos.x, land.z - state.botPos.z);
          if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.rotation.y = state.botRotY;
          F.phase = 'hold';
          await companionThrowArm();
          // Let go: it flies from his hand, before his shoulder
          companionBallHand(F.ball);
          companionThrowVelocity(F.ball, land, F.ball);
          F.ball.state = 'flight';
          thrown++;
          const chases = !cat || Math.random() < 0.7;
          state.speechBubble = pick(['Go get it!', 'Fetch!', 'There it goes!']);
          renderAllUI();
          if (chases) {
            await companionSleep(300);
            F.phase = 'chase';
            F.chaseUntil = p.clock + 25;
            p.stuckTime = 0;
          }
          // Wait for what really happens: brought back, left lying (the cat), or given up on
          for (let i = 0; i < 240 && F.phase !== 'delivered' && F.phase !== 'left' && F.phase !== 'gaveup' && (chases || F.ball.state !== 'rest'); i++) await companionSleep(250);
          if (F.phase === 'delivered') {
            fetched++;
            state.speechBubble = pick([`Good ${cat ? 'kitty' : 'dog'}, ${n}!`, 'You brought it back!', 'Again? Okay, again!']);
            state.happiness = Math.min(100, state.happiness + 4);
            renderAllUI();
            // He bends down and picks it up from where it was dropped at his feet
            state.botRotY = Math.atan2(F.ball.x - state.botPos.x, F.ball.z - state.botPos.z);
            await companionPickBall(F.ball);
          } else {
            F.phase = 'hold';
            state.speechBubble = !chases ? `${n} just watched it roll away. Cats. I'll get it.` : F.cat && F.ball.state !== 'mouth' ? `${n} batted it about and sat down next to it. I'll get it.` : `${n} lost track of it. I'll go and get it.`;
            renderAllUI();
            if (F.ball.state === 'mouth') { F.ball.state = 'rest'; p.carrying = false; }
            if (await companionKeloFetchesBall(F)) picked++;
            else { state.speechBubble = 'I can\'t get to the ball from here. I\'ll leave it.'; renderAllUI(); break; }
            state.targetPos = { x: yard.x, z: yard.z };
            await waitForArrival(45000);
          }
          await companionSleep(1200);
        }
        state.calmLevel = Math.min(100, state.calmLevel + 5);
        state.moodEmoji = '🥰';
        state.moodTitle = `Played with ${n}`;
        const times = k => `${k} time${k === 1 ? '' : 's'}`;
        wishDiary(originLabel, `${cat ? '🐈' : '🐕'} Playing with ${n}`,
          cat
            ? `Dear Diary, I threw the ball for ${n} ${times(thrown)}. ${n} brought it back ${fetched ? times(fetched) : 'not once'}${picked ? `; I fetched it myself ${times(picked)} while ${n} watched me like I was the silly one` : ''}. I think cats play by their own rules.`
            : `Dear Diary, ${n} and I played fetch in the yard by the house. I threw the ball ${times(thrown)} and ${n} brought it back ${fetched ? times(fetched) : 'not once'}${picked ? ` (I went and got it ${times(picked)})` : ''}${fetched ? ', tail going so fast it was a blur' : ''}. I could do this all day.`,
          'the yard by his house');
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        // In his hand: he puts it back in his pocket. Still out there (he couldn't reach it): it stays
        // where it lies, in sight, until he goes for it at the start of the next game
        let leftOut = false;
        if (companionFetch) {
          const F = companionFetch, b = F.ball;
          if (b.state === 'flight' || b.state === 'roll' || b.state === 'rest' || b.state === 'float' || b.state === 'mouth') {
            if (b.state === 'mouth') { b.state = 'rest'; b.y = companionGroundY(b.x, b.z) + COMPANION_BALL_R; }
            if (b.state === 'flight' || b.state === 'roll') { b.state = 'rest'; b.y = companionGroundY(b.x, b.z) + COMPANION_BALL_R; }
            companionLooseBall = { x: b.x, y: b.y, z: b.z, state: b.state };
            if (p) p.ball.position.set(b.x, b.y, b.z);
            leftOut = true;
          } else b.state = 'pocket';
        }
        companionFetch = null;
        if (p) { p.carrying = false; p.ball.visible = leftOut; p.mode = 'roam'; companionPickRoamTarget(p); }
        state.isPracticing = false;
      }
    }

// --- Companion interaction controls (Call / Pet / Fetch / Treat / Chat) -----------------------
// Call: they come over at a real pace (the A* way round buildings, then his trail), never popping up beside him
function callCompanions() {
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasFriend && !hasPet) return false;
      if (state.isSleeping) { if (typeof showToast === 'function') showToast('Kelo-1 is asleep right now.'); return false; }
      if (hasFriend && !companionBot) buildCompanionBot3D();
      if (hasPet && !companionPet) buildPet3D();
      const kp = typeof keloGroup !== 'undefined' && keloGroup ? keloGroup.position : state.botPos;
      let far = 0;
      if (companionBot) {
        far = Math.max(far, Math.hypot(companionBot.pos.x - kp.x, companionBot.pos.z - kp.z));
        companionBot.mode = 'follow';
        companionBot.followUntil = companionBot.clock + COMPANION_CALL_SECS + Math.min(60, far / BOT_SPEC.walk);
        companionSay(pick(['Coming!', 'On my way!', 'Rolling over!']), 3000);
      }
      if (companionPet) {
        far = Math.max(far, Math.hypot(companionPet.pos.x - kp.x, companionPet.pos.z - kp.z));
        companionPet.mode = 'follow';
        companionPet.followUntil = companionPet.clock + COMPANION_CALL_SECS + Math.min(60, far / companionPet.species.trot);
        companionPetHappyUntil = companionPet.clock + 4.5;
        companionPlayBark(companionPet.kind);
      }
      if (!state.isBusy && !state.isPracticing && typeof playEmote === 'function') playEmote('wave', 800);
      const names = [hasFriend ? companionName() : null, hasPet ? petName() : null].filter(Boolean);
      state.speechBubble = far > 30 ? `Here, ${names.join(' and ')}! (${names.length > 1 ? 'They are' : 'It is'} a way off; on the way now.)` : `Here, ${names.join(' and ')}!`;
      renderAllUI();
      return true;
    }

function companionBusyToast() {
      if (typeof showToast === 'function') showToast('Wait until Kelo-1 finishes what he is doing.');
    }

// Petting: he walks over, crouches and pets it (or pats the robot's dome)
async function petCompanion() {
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasFriend && !hasPet) return false;
      if (state.isSleeping) { if (typeof showToast === 'function') showToast('Kelo-1 is asleep right now.'); return false; }
      if (state.isBusy || state.isBuilding || state.isPracticing) { companionBusyToast(); return false; }
      if (hasPet && !companionPet) buildPet3D();
      if (hasFriend && !companionBot) buildCompanionBot3D();
      const c = companionPet || companionBot;
      if (!c) return false;
      state.isPracticing = true;
      try {
        const who = c === companionPet ? petName() : companionName();
        state.moodEmoji = c === companionPet ? (c.kind === 'cat' ? '🐈' : '🐕') : '🤖';
        state.moodTitle = `Going over to ${who}`;
        const there = await companionWalkTo(c, c === companionPet ? petKeepDist(c) + 0.05 : 1.2, 60000);
        if (!there) { state.speechBubble = `I couldn't get over to ${who} just now.`; renderAllUI(); return false; }
        if (typeof keloDoing === 'function') keloDoing('inspect');
        if (c === companionPet) {
          companionPetHappyUntil = c.clock + 6;
          state.speechBubble = c.kind === 'cat' ? `Good kitty, ${petName()}. *purr*` : `Who's a good dog, ${petName()}? You are!`;
          if (companionBot && Math.hypot(companionBot.pos.x - c.pos.x, companionBot.pos.z - c.pos.z) < 6) companionSay(pick([`${petName()} loves that!`, 'Aww.']), 2600);
        } else {
          companionSay(pick(['*happy beep*', 'Thanks, Kelo!', 'My antenna is tingling!']), 3200);
          state.speechBubble = `Good to see you, ${companionName()}.`;
        }
        renderAllUI();
        await companionSleep(2600);
        if (typeof keloDoing === 'function') keloDoing(null);
        state.happiness = Math.min(100, (state.happiness || 0) + 3);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 2);
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        companionReleaseWait(c, 2);
        state.isPracticing = false;
      }
    }

// The pet's treats: a bag of dog (or cat) treats he got through the Post Office (js/itemuse.js
// 'pet treats', a bag holds 10). Returns the name of the bag he has, or null.
function petTreatSupply() {
      return typeof ownedItemFor === 'function' ? ownedItemFor('feed pet') : null;
    }

function companionTreatMesh() {
      if (companionTreat && companionTreat.mesh) return companionTreat.mesh;
      if (!companionTreatMesh.mesh && typeof scene !== 'undefined' && scene) {
        // A bone-shaped biscuit about 5 cm long
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, 0.025), companionFinish(new THREE.MeshStandardMaterial({ color: 0xc08a4a, roughness: 0.9 }), 'seed'));
        m.castShadow = false;
        m.visible = false;
        scene.add(m);
        companionTreatMesh.mesh = m;
      }
      return companionTreatMesh.mesh || null;
    }

// A treat: he takes the bag (from the Storehouse if it is put away), walks over to the pet, crouches,
// takes one treat out and puts it down in front of it, and the pet eats it
async function dropPetTreat() {
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      if (!hasPet || state.isSleeping) return false;
      if (state.isBusy || state.isBuilding || state.isPracticing) { companionBusyToast(); return false; }
      if (!companionPet) buildPet3D();
      const p = companionPet;
      if (!p) return false;
      const n = petName();
      const bag = petTreatSupply();
      if (!bag) {
        const ask = `A bag of ${p.kind === 'cat' ? 'cat' : 'dog'} treats`;
        const asked = typeof awaitingFor === 'function' && awaitingFor('feed pet');
        const added = !asked && typeof addItemRequest === 'function' && addItemRequest(ask, 'thing', `For ${n}: I have no treats to give.`, 'Treats');
        state.speechBubble = `I have no treats for ${n}.${added ? ' I asked for a bag.' : asked ? ' A bag is on its way, I hope.' : ''}`;
        if (typeof showToast === 'function') showToast(`🦴 No treats for ${n}: they come through the Post Office.`);
        renderAllUI();
        return false;
      }
      state.isPracticing = true;
      try {
        state.moodEmoji = p.kind === 'cat' ? '🐈' : '🐕';
        state.moodTitle = `A treat for ${n}`;
        renderAllUI();
        // The bag, from his Storehouse shelf if it was put away
        const stored = typeof storedItems === 'function' && storedItems().some(i => i.name === bag);
        if (stored && typeof fetchFromStorehouse === 'function') await fetchFromStorehouse(bag);
        state.moodTitle = `Taking a treat over to ${n}`;
        const stand = petKeepDist(p) + 0.05;
        const there = await companionWalkTo(p, stand, 60000);
        if (!there) { companionReleaseWait(p, 0); state.speechBubble = `I couldn't get over to ${n} just now.`; renderAllUI(); return false; }
        if (typeof keloDoing === 'function') keloDoing('inspect');
        await companionSleep(900);
        // (the bag's count goes down when the treat is eaten, not when it is put down: one the pet leaves
        // goes back in the bag)
        // Down on the ground between them, within his reach
        const ry = state.botRotY, put = Math.min(0.75, stand - 0.25);
        const tx = state.botPos.x + Math.sin(ry) * put, tz = state.botPos.z + Math.cos(ry) * put;
        const mesh = companionTreatMesh();
        const T = companionTreat = { mesh, x: tx, z: tz, eatenFor: 0, done: false };
        if (mesh) { mesh.position.set(tx, companionGroundY(tx, tz) + 0.012, tz); mesh.rotation.y = ry + 0.6; mesh.visible = true; }
        await companionSleep(600);
        if (typeof keloDoing === 'function') keloDoing(null);
        state.speechBubble = `Here's a crunchy treat for ${n}!`;
        p.mode = 'eat';
        p.modeUntil = p.clock + 20;
        renderAllUI();
        const until = Date.now() + COMPANION_TREAT_WAIT.ms;
        while (!T.done && Date.now() < until) await companionSleep(250);
        if (!T.done) {
          // It never got to it: he goes to the treat, crouches, picks it up and puts it back in the bag
          // (the bag's count was never touched). Until he is there it lies in the grass where he put it.
          if (companionTreat === T) companionTreat = null;
          companionReleaseWait(p, 0);
          if (p.mode === 'eat') { p.mode = 'roam'; companionPickRoamTarget(p); }
          state.speechBubble = `${n} didn't come for it. I'll pick it up.`;
          renderAllUI();
          const back = companionSafeSpot(T.x - Math.sin(ry) * 0.6, T.z - Math.cos(ry) * 0.6, T);
          if (Math.hypot(back.x - state.botPos.x, back.z - state.botPos.z) > 0.4) { state.targetPos = { x: back.x, z: back.z }; await waitForArrival(30000); }
          // Only if he really got to it (crouching, his hand reaches about 1.2 units); otherwise it stays
          // where it lies, and it's out of the bag now, so the bag counts one less
          if (Math.hypot(T.x - state.botPos.x, T.z - state.botPos.z) > COMPANION_TREAT_REACH) {
            T.lost = true;
            // It keeps its own biscuit in the grass (the next treat gets a new one), for the pet to find
            if (companionTreatMesh.mesh === T.mesh) companionTreatMesh.mesh = null;
            companionLostTreats.push(T);
            if (typeof useUpItem === 'function') useUpItem(bag, 1, { quiet: true, why: `a treat ${n} left lying` });
            state.speechBubble = `I couldn't get back to the treat. It's still lying there.`;
            renderAllUI();
            return false;
          }
          state.speechBubble = 'Back in the bag it goes.';
          if (typeof keloDoing === 'function') keloDoing('inspect');
          await companionSleep(900);
          if (T.mesh) T.mesh.visible = false;
          T.returned = true;
          if (typeof keloDoing === 'function') keloDoing(null);
          renderAllUI();
          return false;
        }
        // Eaten: one less in the bag now
        const used = typeof useUpItem === 'function' ? useUpItem(bag, 1, { quiet: true, why: `giving ${n} treats` }) : { used: 1, left: 0 };
        T.used = used ? used.used : 0;
        state.happiness = Math.min(100, (state.happiness || 0) + 4);
        state.calmLevel = Math.min(100, (state.calmLevel || 0) + 3);
        const left = typeof supplyNote === 'function' ? supplyNote(bag) : '';
        if (typeof showToast === 'function') showToast(`🦴 ${n} ate a treat${left ? ` (${left})` : ''}`);
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (typeof keloDoing === 'function') keloDoing(null);
        state.isPracticing = false;
      }
    }

function initCompanionsUI() {
      const section = document.getElementById('companionsSection');
      if (!section || section.dataset.bound) return;
      section.dataset.bound = '1';
      const byId = id => document.getElementById(id);
      const callBtn = byId('btnCompanionCall');
      const petBtn = byId('btnCompanionPet');
      const fetchBtn = byId('btnCompanionFetch');
      const treatBtn = byId('btnCompanionTreat');
      const chatBtn = byId('btnCompanionChat');
      if (callBtn) callBtn.addEventListener('click', () => callCompanions());
      if (petBtn) petBtn.addEventListener('click', () => petCompanion());
      if (treatBtn) treatBtn.addEventListener('click', () => dropPetTreat());
      if (fetchBtn) fetchBtn.addEventListener('click', () => {
        if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) { companionBusyToast(); return; }
        playFetch('Playing Fetch');
      });
      if (chatBtn) chatBtn.addEventListener('click', () => {
        if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) { companionBusyToast(); return; }
        if (companionTooFarToMeet()) { callCompanions(); return; }
        chatWithCompanion('Talking With a Friend');
      });
    }

function renderCompanionsUI() {
      initCompanionsUI();
      const section = document.getElementById('companionsSection');
      if (!section) return;
      const hasFriend = typeof featureOn === 'function' ? featureOn('friend') : Boolean(companionBot);
      const hasPet = typeof featureOn === 'function' ? featureOn('pet') : Boolean(companionPet);
      const any = hasFriend || hasPet;
      section.classList.toggle('hidden', !any);
      if (!any) return;
      const names = [hasFriend ? companionName() : null, hasPet ? petName() : null].filter(Boolean);
      const meta = document.getElementById('companionsMeta');
      if (meta) meta.textContent = names.join(' & ');
      const busy = Boolean(state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping);
      const callBtn = document.getElementById('btnCompanionCall');
      const petBtn = document.getElementById('btnCompanionPet');
      const fetchBtn = document.getElementById('btnCompanionFetch');
      const treatBtn = document.getElementById('btnCompanionTreat');
      const chatBtn = document.getElementById('btnCompanionChat');
      const bag = hasPet ? petTreatSupply() : null;
      if (callBtn) callBtn.disabled = Boolean(state.isSleeping);
      if (petBtn) petBtn.disabled = busy;
      if (treatBtn) { treatBtn.classList.toggle('hidden', !hasPet); treatBtn.disabled = busy; treatBtn.title = bag ? `Takes a treat from ${bag} over to ${petName()}` : 'No treats yet: they come through the Post Office'; }
      if (fetchBtn) { fetchBtn.classList.toggle('hidden', !hasPet); fetchBtn.disabled = busy; }
      if (chatBtn) { chatBtn.classList.toggle('hidden', !hasFriend); chatBtn.disabled = busy; }
      const note = document.getElementById('companionsNote');
      if (note) {
        const parts = [];
        if (hasFriend) parts.push(`${companionName()} roams near Kelo-1, keeps him company while he works (it watches; it can't do the work), and keeps watch by his bed at night when it can get there`);
        if (hasPet) {
          const left = bag && typeof supplyNote === 'function' ? supplyNote(bag) : '';
          parts.push(`${petName()} roams near him, comes when called, plays fetch by day, and eats the treats he carries over (${bag ? (left || 'a bag left') : 'none yet: ask the Post Office'})`);
        }
        note.textContent = parts.join('. ') + '.';
      }
    }
