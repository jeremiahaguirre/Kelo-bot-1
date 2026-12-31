// Kelo-bot-1 — js/latrip.js
// The trip to LA and back (only with state.unlockedFeatures.laExpansion on).
//
// HOOK API (for the home map's railway, js/railway.js on agent/map2026, and anything else):
//   laTripStart(reason) -> Promise<bool>   the whole outbound trip from wherever he is
//   laTripReturn()      -> Promise<bool>   the whole trip home (only while he is in LA)
//   laIsAway()          -> bool            true from boarding at home until he steps off at home again;
//                                          home life (farm, plant care, agenda, goals, his own whims) waits
//   laTripPhase()       -> 'home' | 'to-station' | 'ticket' | 'waiting' | 'boarding' | 'riding-out' |
//                          'tunnel-out' | 'la' | 'leaving-la' | 'riding-back' | 'tunnel-back' | 'arriving'
//   laSceneEnter() / laSceneExit()         hide the home world and build LA / dispose LA and show home
//   laTrainOnLine()     -> null | { s, x, z, dir }   the train on the home line (crossing lights)
//   laTripAbortHome()                      straight back home at once (the expansion switched off mid-trip)
//   events: window 'kelo:la' CustomEvent, detail { phase }
// What it asks the home map for (all optional; a stand-in station is drawn while they are missing):
//   railHomeStationInfo() -> { stop:{x,y,z,rotY}, platformY, doorSide, ticketMachine:{x,y,z,rotY}, waitSpot:{x,z}, entrance:{x,z} }
//   railLinePoints()      -> [{x,y,z}] rail top, from the home station towards and into the portal
//
// How it works. He walks to the station's entrance the normal way (pathfinding). From there the trip
// takes him over with the same scripted-walk engine the Storehouse, Museum and town interiors use
// (indoorTrip, js/basements.js): scene.js leaves his position to it, foot IK stands him on the
// trip's own floors (platforms, the train's floor), and a save mid-trip puts him at the station door.
// The LA world is built far east of the home map (LA_ORIGIN) on its own camera layer: while he is
// there the camera draws only that layer, so nothing of home is drawn, and home life waits.

const LA_ORIGIN = { x: 12000, z: 0 };
const LA_LAYER = 5;
// Tickets (owner's rule): he needs one in each direction and it is free (a $0.00 "free pass"); the fare never
// touches his balance. No ticket, no boarding: he goes back to the machine first.
const LA_TRAIN_SPEED = 52;                  // world units a second at line speed (32.5 m/s, 117 km/h)
const LA_TRAIN_ACCEL = 1.6;                 // units/s², speeding up and braking (1.0 m/s², a commuter train's)
const LA_WALK = 1.9;                        // his walking pace on the trip's scripted paths
// Tests on slow machines shorten rides and pauses with this (1 = real time)
let LA_TIME_SCALE = 1;

function laDefault() {
      return { v: 1, trips: 0, bag: [], bought: [], roles: [], lastTripAt: 0, fares: 0, resume: null };
    }
// Created before main.js loads the save (so it is restored); old saves get this default
if (typeof state !== 'undefined' && state && !state.la) state.la = laDefault();
function laState() {
      if (!state.la || typeof state.la !== 'object' || Array.isArray(state.la)) state.la = laDefault();
      const L = state.la, d = laDefault();
      Object.keys(d).forEach(k => { if (L[k] === undefined || (Array.isArray(d[k]) && !Array.isArray(L[k]))) L[k] = d[k]; });
      return L;
    }

const laTrip = {
  phase: 'home', busy: false, train: null, homePath: null, homeStopS: 0, station: null,
  walkRoot: null, inLA: false, cam: null, camCur: null, rideCur: null, camAt: null, cabCur: null, reason: '', abort: false, ticket: null,
  saved: null, homeHidden: false, inHall: false, overBridge: false, dark: false
};

function laTripPhase() { return laTrip.phase; }
// toasts from home held while he is away (LA's own toasts pass through laToast)
let laToastOk = false;
const laToastHeld = [];
// the news from home that came while he was away, told once he is back, one after another
function laTellHeldNews() {
      laToastHeld.splice(0).forEach((msg, i) => setTimeout(() => { if (typeof showToast === 'function') showToast(msg); }, 1500 + i * 3800));
    }
function laToast(msg) { laToastOk = true; try { if (typeof showToast === 'function') showToast(msg); } finally { laToastOk = false; } }
function laIsAway() { return !['home', 'to-station', 'ticket', 'waiting'].includes(laTrip.phase); }
function laSetPhase(p) {
      laTrip.phase = p;
      try { window.dispatchEvent(new CustomEvent('kelo:la', { detail: { phase: p } })); } catch (e) {}
    }

// --- The home station: the home map's own, or a stand-in -----------------------------------------
function laHomeStation() {
      // the home map's own station (js/railway.js) and its line; without them there is no trip (guard: null)
      try {
        if (typeof railHomeStationInfo === 'function' && typeof railLinePoints === 'function') {
          const s = railHomeStationInfo(), line = s && railLinePoints();
          if (s && s.stop && s.entrance && line && line.length >= 2) return { ...s, own: true, line };
        }
      } catch (e) { console.warn('LA: home station', e); }
      return null;
    }


// A ticket machine: a blue cabinet with a lit screen, a slot and a little light; faces +z of rotY
function laBuildTicketMachine(parent, at) {
      const M = laTrainMaterials(), g = new THREE.Group();
      g.position.set(at.x, at.y, at.z);
      g.rotation.y = at.rotY || 0;
      laBox(g, 0.9, 2.1, 0.6, M.stripe, 0, 1.05, 0);
      laBox(g, 0.94, 0.12, 0.64, M.seatTrim, 0, 2.16, 0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.46), new THREE.MeshBasicMaterial({ map: laSignTexture('TICKETS', { bg: '#0b3b2e', fg: '#9ff5c8', w: 256, h: 192, font: 'bold 44px Inter, Arial, sans-serif' }) }));
      scr.position.set(0, 1.55, 0.305);
      g.add(scr);
      laBox(g, 0.3, 0.05, 0.06, M.under, 0.18, 1.08, 0.31, { shadow: false });
      laBox(g, 0.06, 0.06, 0.03, M.head, -0.3, 1.1, 0.31, { shadow: false });
      parent.add(g);
      // where he stands to use it, and the screen he reaches for (world)
      const f = at.rotY || 0;
      at.stand = { x: at.x + Math.sin(f) * 0.85, z: at.z + Math.cos(f) * 0.85, faceY: f + Math.PI };
      at.screen = { x: at.x + Math.sin(f) * 0.34, y: at.y + 1.5, z: at.z + Math.cos(f) * 0.34 };
      at.slot = { x: at.x + Math.sin(f) * 0.36 + Math.cos(f) * 0.18, y: at.y + 1.08, z: at.z + Math.cos(f) * 0.36 - Math.sin(f) * 0.18 };
      return g;
    }

// Used tickets: kept as one stack of stubs (a count), not a pile of items
function laKeepStub() {
      const L = laState();
      L.stubs = (L.stubs || 0) + 1;
      const name = 'Stack of Valley–LA train ticket stubs';
      if (Array.isArray(state.belongings) && !state.belongings.some(b => b && b.name === name)) {
        state.belongings.unshift({ name, category: 'other', emoji: '🎫', from: 'the LA line' });
        if (Array.isArray(state.unstoredItems)) state.unstoredItems.push(name);
      }
    }
// His paper ticket (carried in his hands, then pocketed). Every ticket shares one printed material: a
// stowed ticket only frees its own geometry (keloHandoffDispose), so a new texture each time would leak.
let laTicketMat = null;
function laTicketMesh() {
      if (!laTicketMat) laTicketMat = new THREE.MeshStandardMaterial({ map: laSignTexture('VALLEY ⇄ LA · FREE PASS $0.00', { bg: '#fef3c7', fg: '#1d4ed8', w: 512, h: 128, font: 'bold 34px Inter, Arial, sans-serif' }), roughness: 0.8 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.012, 0.12), laTicketMat);
      m.scale.setScalar(1.001);
      m.userData.laTicket = true;
      return m;
    }

// --- The home line -----------------------------------------------------------------------------------
function laHomeLine(st) {
      let pts = null;
      pts = st.line;
      const path = laMakePath(pts);
      // the stop: the distance along the line nearest the station's stop point
      let best = 0, bd = Infinity;
      for (let s = 0; s <= path.len;) { const p = laPathAt(path, s); const d = Math.hypot(p.x - st.stop.x, p.z - st.stop.z); if (d < bd) { bd = d; best = s; } s += Math.max(1, Math.floor((d - bd) / 0.5)) * 0.5; }   // (along the line nobody comes nearer by more than he goes: those between cannot be the nearest)
      // the train's front sits half its length ahead of the stop point (its middle at the stop)
      const T = 2 * LA_CAR.len + LA_CAR.gap;
      return { path, stopS: Math.min(path.len, best + T / 2) };
    }

const _laPlatInv = new THREE.Matrix4(), _laPlatVec = new THREE.Vector3();
// Which side of the train (car +z = +1) the platform is on, from where the platform is
function laPlatformSide(train, platformPoint) {
      const car = train.cars[0];
      car.group.updateMatrixWorld(true);
      _laPlatInv.copy(car.group.matrixWorld).invert();
      _laPlatVec.set(platformPoint.x, 0, platformPoint.z).applyMatrix4(_laPlatInv);
      return _laPlatVec.z >= 0 ? 1 : -1;
    }

// --- Scripted walking (indoorTrip) --------------------------------------------------------------------
function laTakeOver(site, door) {
      const p = state.botPos;
      Object.assign(indoorTrip, {
        active: true, site, pos: { x: p.x, y: state.botAltitudeY || getIslandGroundHeight(p.x, p.z), z: p.z },
        rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0, door
      });
    }
function laRelease(at) {
      indoorTrip.path = null;
      const hold = indoorTrip.resolve;
      indoorTrip.resolve = null;
      if (hold) hold();
      indoorTrip.active = false;
      indoorTrip.into = null;
      indoorTrip.site = null;
      indoorTrip.pose = null;
      indoorTrip.crouch = 0;
      indoorTrip.door = null;
      if (at) { state.botPos = { x: at.x, z: at.z }; state.targetPos = { x: at.x, z: at.z }; }
    }
async function laWalk(points, speed = LA_WALK) {
      if (laTrip.abort) throw new Error('aborted');
      // a point marked `jump` is jumped to from the one before (a curb, a low obstacle, a small gap the route chose to
      // hop, js/motion.js keloJumpTo): he walks up to it, jumps, and walks on. If the jump is refused he steps it.
      const j = typeof keloJumpTo === 'function' ? points.findIndex(p => p && p.jump) : -1;
      if (j >= 0) {
        if (j > 0) await laWalk(points.slice(0, j), speed);
        const p = points[j], to = { x: p.x, z: p.z, y: p.y !== undefined ? p.y : indoorTrip.pos.y };
        if (!(await keloJumpTo(to, { why: 'route' }))) await laWalk([to], speed);
        if (laTrip.abort) throw new Error('aborted');
        if (j < points.length - 1) await laWalk(points.slice(j + 1), speed);
        return;
      }
      const gait = speed === LA_GAIT;
      if (gait) laGait.on = true;
      try {
        await tripWalk(points.map(p => ({ x: p.x, y: p.y !== undefined ? p.y : indoorTrip.pos.y, z: p.z })), gait ? Math.max(LA_GAIT_MIN, laGait.v) : speed);
      } finally { if (gait) laGait.on = false; }
      if (laTrip.abort) throw new Error('aborted');
    }
// On the streets he walks and runs the way he does at home (js/motion.js keloMotionStep): his cruising pace grows
// with the way still to go (a brisk walk on a short way, his run on a long one; the motion-capture cycles blend walk
// to run by his real speed, js/animations.js), he speeds up and brakes at KELO_GAIT's rates, stops right at the end,
// and slows for a sharp corner. laWalk(points, LA_GAIT); the speed is set each frame (laGaitStep).
const LA_GAIT = 'gait';
const LA_GAIT_MIN = 0.6;        // units/s: the slowest he creeps (setting off, the last bit)
const LA_GAIT_CORNER = 2.2;     // units/s round a corner sharper than 45 degrees
const LA_GAIT_RUN = 0.14 * 60;  // units/s (5.25 m/s): his run, the pace of a long way
// hurry: asked to run (chat "run", "hurry up", js/lalife.js laRunAsk): his run on any way, short ones too, until the
// walk he is asked to run ends (still braking for corners and the end, so he never overshoots)
const laGait = { on: false, v: 0, hurry: false };
function laGaitCruise(dist) {
      if (laGait.hurry) return LA_GAIT_RUN;
      const k = Math.max(0, Math.min(1, (dist - 8) / 8)), sm = k * k * (3 - 2 * k);
      return (0.082 + 0.058 * sm) * 60;
    }
// The speed he wants with rem units still to go, the next sharp corner cornerD ahead
function laGaitWant(rem, cornerD) {
      const G = typeof KELO_GAIT !== 'undefined' ? KELO_GAIT : { accel: 5, decel: 7 }, b = 2 * G.decel * 0.8;
      let want = Math.min(laGaitCruise(rem), Math.sqrt(b * rem));
      if (cornerD < Infinity) want = Math.min(want, Math.sqrt(LA_GAIT_CORNER * LA_GAIT_CORNER + b * cornerD));
      return Math.max(LA_GAIT_MIN, want);
    }
function laGaitStep(dt) {
      if (!laGait.on || !indoorTrip.path || !indoorTrip.path.length || !indoorTrip.pos) { if (!indoorTrip.path) laGait.v = 0; return; }
      const P = indoorTrip.path, pos = indoorTrip.pos;
      let rem = Math.hypot(P[0].x - pos.x, P[0].z - pos.z), cornerD = Infinity, px = pos.x, pz = pos.z;
      for (let i = 0; i < P.length; i++) {
        if (i > 0) rem += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
        const q = P[i + 1];
        if (q && cornerD === Infinity) {
          const ax = P[i].x - px, az = P[i].z - pz, bx = q.x - P[i].x, bz = q.z - P[i].z, la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
          if (la > 1e-3 && lb > 1e-3 && (ax * bx + az * bz) / (la * lb) < Math.SQRT1_2) cornerD = rem;
        }
        px = P[i].x; pz = P[i].z;
      }
      const G = typeof KELO_GAIT !== 'undefined' ? KELO_GAIT : { accel: 5, decel: 7 };
      const want = laGaitWant(rem, cornerD);
      laGait.v = want > laGait.v ? Math.min(want, Math.max(LA_GAIT_MIN, laGait.v) + G.accel * dt) : Math.max(want, laGait.v - G.decel * dt);
      indoorTrip.speed = Math.max(LA_GAIT_MIN, laGait.v);
    }
function laFace(yaw) { indoorTrip.rotY = yaw; }
// A look through the coin binoculars of a viewpoint: up to them, a hand on either side, his eyes behind them, and up again. at: the middle of their head (world),
// half: half its width. (He said what he saw through them, and wrote it in his diary, with his arms hanging beside them)
async function laCoinLook(at, half, ms) {
      await laStepNear(at, 0.8); if (laTrip.abort) return;
      const l = new THREE.Vector3(), r = new THREE.Vector3(), nl = new THREE.Vector3(), nr = new THREE.Vector3(), reach = () => {
        const y = keloGroup.rotation.y, cx = Math.cos(y), sz = -Math.sin(y), w = half + 0.03, b = 0.08;   // (his own x in the world; a little to his side of the middle)
        nl.set(-cx, 0, -sz); nr.set(cx, 0, sz); l.set(at.x - cx * w + sz * b, at.y - 0.02, at.z - sz * w - cx * b); r.set(at.x + cx * w + sz * b, at.y - 0.02, at.z + sz * w - cx * b);
        return { l, r, own: true, nl, nr, gl: 0.3, gr: 0.3 }; };
      setKeloReach(reach, 20 * 60000, { held: true }); const pose = () => keloAction('coinLook'); indoorTrip.pose = pose;
      try { await laWait(ms); } finally { clearKeloReach(reach); if (indoorTrip.pose === pose) indoorTrip.pose = null; }
      await laWait(600);
    }
// A step or two up to a point (world), till it is `want` in front of him or something stands before it. How far it is then
async function laStepNear(at, want = 0.55) {
      const p = indoorTrip.pos, x = p.x, z = p.z, dx = at.x - x, dz = at.z - z, d = Math.hypot(dx, dz);
      if (d < 0.05) return d;
      laFace(Math.atan2(dx, dz));
      let go = 0;
      for (let s = 0.08; s <= d - want; s += 0.08) {
        const to = { x: x + dx / d * s, z: z + dz / d * s }, m = typeof solidMove === 'function' ? solidMove({ x: x + dx / d * go, z: z + dz / d * go }, to, p.y) : to;
        if (Math.hypot(m.x - to.x, m.z - to.z) > 0.03) break;
        go = s;
      }
      if (go > 0.1) await tripWalk([{ x: x + dx / d * go, y: p.y, z: z + dz / d * go }], 1.8);
      return Math.hypot(at.x - indoorTrip.pos.x, at.z - indoorTrip.pos.z);
    }
// A thing into his hands from where it stands: he goes up to it, leans in to it, takes it, stands up. (Taken from where he looked at it, it flew
// to him over a metre and more.) served: handed to him over a counter, on its near edge; back: a step back to where he stood; put: its own way
// to lie there
async function laTake(obj, from, { served = false, back = false, put = null, want = 0.55, squat = false, near = null } = {}) {
      if (typeof setCarriedObject !== 'function') return;
      const p0 = { x: indoorTrip.pos.x, y: indoorTrip.pos.y, z: indoorTrip.pos.z }, d = await laStepNear(near || from, want), at = from.clone();
      if (served && d > 0.62) { const k = 0.6 / d, q = indoorTrip.pos; at.x = q.x + (from.x - q.x) * k; at.z = q.z + (from.z - q.z) * k; }
      if (served) obj.userData.popOk = 'handed to him over the counter';
      const down = !served && typeof garageBendTo === 'function' ? await garageBendTo(at, obj, 600, squat) : null;
      setCarriedObject(obj, 0, { from: at });
      if (put) put();
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      delete obj.userData.popOk;
      if (down) await down();
      if (back && Math.hypot(indoorTrip.pos.x - p0.x, indoorTrip.pos.z - p0.z) > 0.1) { indoorTrip.back = true; try { await tripWalk([p0], 1.6); } finally { indoorTrip.back = false; } }
      if (laTrip.abort) throw new Error('aborted');
    }
// Real ms still to spend on an LA job started at t0 (js/jobtimes.js), at the trip's time scale. Activities repeat
// a visible working step while this is above zero, so the job takes its game time doing things, never idling.
// (called home, there is none left: he finishes the step he is at and goes)
function laJobLeft(key, t0) { return laCalledHome() ? 0 : typeof jobFillLeftMs === 'function' ? jobFillLeftMs(key, t0, LA_TIME_SCALE) : 0; }
// Spend the rest of an LA job's time on a repeating visible step: await step(k, msLeft) until the time is used
async function laJobFill(key, t0, step, maxSteps = 80) {
      for (let k = 0; k < maxSteps && laJobLeft(key, t0) > 0; k++) await step(k, laJobLeft(key, t0));
    }
// What he says at step k of such a time: each thing once, and then he is quiet and just does it (the same three went round and round: "Another round!",
// "High score…", "One more go." six times over at one machine)
function laSayOnce(lines, k) { state.speechBubble = lines[k] || ''; }
// "Come home" was pressed while he is doing something here: he ends it early (laWait, laJobLeft, laSitFor and the
// longer activities ask this), but always properly: off the ride at its gate, the board and the bike handed back
// (the same when Jeremiah asks him to go somewhere, a Kuber or on foot, while he is at something: he said "right after" and sat on for two
// and a half minutes. Not in the middle of a take: the scene is played to its end)
function laCalledHome() {
      if (typeof laLifeNow === 'undefined') return false;
      return (laLifeNow.stop === true && laTrip.phase === 'leaving-la') || Boolean(laLifeNow.errand && laTrip.phase === 'la' && laLifeNow.inAct && laLifeNow.arrivedInAct && !laTrip.shot);
    }
const LA_LONG_WAIT_MS = 2000;   // (longer than this he is taking his time: watching, sitting, eating)
async function laWait(ms) {
      if (laTrip.abort) throw new Error('aborted');
      if (ms > LA_LONG_WAIT_MS) {
        const end = Date.now() + ms * LA_TIME_SCALE;
        for (let left; !laCalledHome() && !laTrip.abort && (left = end - Date.now()) > 0;) await new Promise(r => setTimeout(r, Math.min(250, left)));
        ms = laCalledHome() ? Math.min(400, Math.max(0, end - Date.now())) : 0;
      }
      if (ms > 0) await new Promise(r => setTimeout(r, ms * LA_TIME_SCALE));
      if (laTrip.abort) throw new Error('aborted');
    }
// Run fn(k) every frame for ms (k 0..1 by the clock); keeps going in a hidden tab
async function laTween(ms, fn) {
      if (laTrip.abort) throw new Error('aborted');
      if (typeof keloTween === 'function') await keloTween(ms, k => fn(k));
      else fn(1);
      if (laTrip.abort) throw new Error('aborted');
    }

// Down on to a seat, and up off it: his place is the seat's at once, and the sit clip carries him there (its root channel, js/kelo-clips.js
// keloClipRoot), his hips back and down as his knees bend. Moved along by hand as well he sank through the seat's edge on straight legs
async function laTakeSeat(to) {
      indoorTrip.pos.x = to.x; indoorTrip.pos.y = to.y; indoorTrip.pos.z = to.z;
      indoorTrip.pose = () => keloAction('sit');
      await laTween(1300, () => {});
    }
async function laLeaveSeat(to) {
      indoorTrip.pose = null;
      indoorTrip.pos.x = to.x; indoorTrip.pos.y = to.y; indoorTrip.pos.z = to.z;
      await laTween(1350, () => {});
    }
// At a table out of doors, facing it, his legs under it and his hands over its top all the while: from before he sits down to after he is up (he held his
// food at his knees, through the board). q: the seat { x, y, z, yaw }, the table's top (its height in the world) and edge (how far before him it begins),
// turn: how far he turns on the seat, his legs going under the table from the bench's open end. Gives back { eat(on), up() }
const LA_BITE = { every: 5.2, up: 1.4, there: 2.3, down: 3.2 };   // s: a bite, his hand on its way up from, at his mouth from and till, down again by
async function laTableSeat(q) {
      const stood = { ...indoorTrip.pos }, yaw = q.yaw, clock = keloClock(), M = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
      let from = null, dish = null, food = null; const P = new THREE.Vector3(), T = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
      const reach = () => {
        const k = keloGroup.position, a = keloGroup.rotation.y, fx = Math.sin(a), fz = Math.cos(a), at = (v, ahead, side, h) => v.set(k.x + fx * ahead + fz * side, h, k.z + fz * ahead - fx * side);
        at(L, q.edge + 0.12, -0.2, q.top + 0.07); at(R, q.edge + 0.14, 0.15, q.top + 0.19);
        // (his food on the table before him: one hand by it, the other over it)
        if (dish) { at(L, q.edge + 0.2, -0.17, q.top + 0.05); at(T, q.edge + 0.24, 0.02, q.top + dish.high * 1.6); at(R, q.edge + 0.13, 0.09, q.top + (dish.high + dish.len * 0.8) * 1.6 + 0.05); }
        if (from !== null) {
          const t = ((clock() - from) / 1000) % LA_BITE.every, up = ease((t - 0.5) / (LA_BITE.up - 0.5)) * (1 - ease((t - LA_BITE.there) / (LA_BITE.down - LA_BITE.there)));
          keloMouth.getWorldPosition(M); M.x += fx * 0.13 + fz * 0.05; M.z += fz * 0.13 - fx * 0.05; M.y -= 0.1;
          // (a mug by its handle, that hand's side of it: its rim comes to his mouth, and it tips as he drinks)
          const mug = typeof carriedObject !== 'undefined' && carriedObject && !dish && !food && carriedObject.userData.sip && carriedObject.userData.fist;
          if (mug && mug.tilt) { keloMouth.getWorldPosition(M); M.x += fx * 0.14 + fz * 0.13; M.z += fz * 0.14 - fx * 0.13; M.y -= 0.1; mug.tilt[0] = -0.45 * ease((t - LA_BITE.up) / 0.4) * (1 - ease((t - LA_BITE.there + 0.3) / 0.4)); }
          // (what goes to his mouth is the end of it, not his fist)
          if (food) { keloMouth.getWorldPosition(P); P.x += fx * 0.05; P.z += fz * 0.05; eatOutTip(food, M); keloRightHand.localToWorld(T.set(0, -KELO_PALM, 0)); M.sub(T); M.x = P.x - M.x; M.y = P.y - M.y; M.z = P.z - M.z; }
          else if (dish) { const l = dish.len * 1.6; keloMouth.getWorldPosition(P); M.set(P.x + fx * (0.05 + l * 0.8) + fz * l * 0.5, P.y - l * 0.35, P.z + fz * (0.05 + l * 0.8) - fx * l * 0.5); T.lerp(P, up); }
          R.lerp(M, up); R.x += fx * 0.05 * Math.sin(Math.PI * up); R.z += fz * 0.05 * Math.sin(Math.PI * up);
        }
        return { l: L, r: R, gr: !dish && typeof carriedObject !== 'undefined' && carriedObject ? 0.75 : undefined };   // (his fingers round the mug he drinks from: his hand was open on it)
      };
      // (the piece in his fingers, pointing at what it goes to: laid there after his arm is where it goes)
      const lay = () => {
        if (!dish || from === null) return; const t = ((clock() - from) / 1000) % LA_BITE.every, on = t > 0.45 && t < LA_BITE.there || dish.fork; dish.piece.visible = on; if (!on) return;
        keloRightHand.localToWorld(M.set(0, -KELO_PALM, 0.02)); P.copy(T).sub(M); if (P.lengthSq() < 1e-6) return; P.normalize(); dish.piece.position.copy(M).addScaledVector(P, dish.len * 1.6); dish.piece.quaternion.setFromUnitVectors(Y, P);
      };
      const from0 = yaw - (q.turn || 0), out = q.perch || 0;
      const place = k => { const p = indoorTrip.pos; p.x = q.x + Math.sin(from0) * out * (1 - k); p.z = q.z + Math.cos(from0) * out * (1 - k); };   // (down on the chair's front edge first, then back on it as he turns: his shins went 5 cm into its seat)
      const turnTo = async (a, b, coming) => { if (q.turn) await laTween(1500, k => { laFace(a + (b - a) * ease(k)); place(coming ? ease(k) : 1 - ease(k)); }); };
      // (the table he eats at never fades before the lens: his food was over nothing. js/followcam.js)
      const row = q.table && q.table.row, keep = on => { if (row) row.userData.fcamKeep = on; }, letGo = () => { keep(false); clearKeloReach(reach); };
      keep(true); laFace(yaw - (q.turn || 0));
      // (with a dish in his hands they stay on it till it stands on the table: sent to the table's edge already, his palms were 5 to 6 cm off his bowl as he turned round on the bench)
      const has = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.eatOut && carriedObject.userData.eatOut.dish;
      if (!has) setKeloReach(reach, 20 * 60000, { held: true });
      try { await laTakeSeat({ ...q, x: q.x + Math.sin(from0) * out, z: q.z + Math.cos(from0) * out }); await turnTo(from0, yaw, true); } catch (e) { letGo(); throw e; }
      return {
        reach,
        // What he has with him down on the table before him (a tray, a plate, a bowl), or in his fist. Gives what takes the empty dish up again into his hands
        serve: async () => {
          const o = typeof carriedObject !== 'undefined' ? carriedObject : null, F = o && o.userData.eatOut; if (!F) return null;
          if (!F.dish) { food = F.tips ? o : null; return async () => { food = null; }; }
          const a = keloGroup.rotation.y, d = q.edge + 0.26, at = new THREE.Vector3(q.x + Math.sin(a) * d, q.top, q.z + Math.cos(a) * d);
          clearKeloReach(reach); await new Promise(done => { setCarriedObject(null, 0, { to: at, placed: done }); setTimeout(done, 4000); }); await keloHandoffSettled();
          const src = o.userData.piece, piece = new THREE.Group(); piece.add(src); src.visible = true; src.position.set(0, 0, 0); piece.scale.copy(o.scale); piece.traverse(laSeen); piece.visible = false; piece.name = 'la-bite'; scene.add(piece);
          dish = { ...F, piece, fork: F.len > 0.06 }; laWorld.ticks.push(lay); setKeloReach(reach, 20 * 60000, { held: true });
          return async () => {
            dish = null; const i = laWorld ? laWorld.ticks.indexOf(lay) : -1; if (i >= 0) laWorld.ticks.splice(i, 1); if (piece.parent) piece.parent.remove(piece);
            if (!o.parent || carriedObject) return; clearKeloReach(reach); setCarriedObject(o, 0, { lies: true }); await keloHandoffSettled(); setKeloReach(reach, 20 * 60000, { held: true });
          };
        },
        eat: on => { from = on ? clock() : null; },
        up: async () => { try { await turnTo(yaw, from0, false); await laLeaveSeat(stood); } finally { letGo(); } await laPackRest(); }
      };
    }
// (where he sits at a round table p of laTables, on the chair that looks along yaw: on and off it from its side, LA_TABLE.cafe.by from it, round under the table on it)
function laChairAt(p, yaw) {
      const T = LA_TABLE.cafe;
      return { x: p.x - Math.sin(yaw) * T.at + LA_ORIGIN.x, y: p.y + T.bench - (KELO_LEG_Y - KELO_THIGH_R), z: p.z - Math.cos(yaw) * T.at + LA_ORIGIN.z, yaw, turn: Math.PI / 2, perch: 0.16, top: p.y + T.top, edge: T.at - T.half, table: p };
    }
// The empty tray, plate or cup he got up with into his pack
async function laPackRest() { if (typeof carriedObject === 'undefined' || !carriedObject) return; setCarriedObject(null, 0, { pack: true }); await keloHandoffSettled(); }
// The food itself in his hands, the model with its bites in it where there is one (js/bites.js)
async function laMeal(item) { return (await eatOutMeal(item.name)) || laItemModel(item); }
// What he bought to eat or drink, eaten: bite after bite (sip after sip) at his mouth, less of it each time, until the job's time is up. (It went
// into his bag, and he said "Mmm".) On his feet, or seated at a table; the card says what he has
const LA_BITES = 8;
async function laEatIt(name, { seated = false, drink = false, key = null, t0 = Date.now(), lines = [], title = '', cup = null, table = null, keep = false, done = () => {} } = {}) {
      const o = typeof carriedObject !== 'undefined' ? carriedObject : null, was = state.moodTitle, n = String(name).replace(/^./, c => c.toLowerCase());
      state.moodTitle = title || `${drink ? 'Drinking' : 'Eating'} ${/s$/.test(n) || /^(fresh|seafood|lemonade)/.test(n) ? '' : /^[aeiou]/.test(n) ? 'an ' : 'a '}${n}`;
      const pose = () => keloAction(cup || table ? 'sit' : seated ? 'eat' : 'eatStand'), full = o ? o.scale.x : 1;
      indoorTrip.pose = pose;
      const meal = o && o.userData.eatOut, cleared = table && !cup && meal && table.serve ? await table.serve() : null;
      if (table && !cup) table.eat(true);
      try {
        const ms = Math.max(14000, (key ? laJobLeft(key, t0) : 0) / (LA_TIME_SCALE || 1)) / LA_BITES;
        for (let b = 1; b <= LA_BITES; b++) {
          await laWait(ms);
          if (cup) cup.sip(b / LA_BITES);   // (out of a cup on the table, with a spoon: js/lacoast.js laCupAndSpoon)
          else if (o && o.userData.sip) o.userData.sip(b / LA_BITES);   // (its own way of getting less: the drink sinks in the cup)
          else if (meal) biteShow(o, Math.min(6, Math.round(b * 6 / LA_BITES)));   // (js/bites.js)
          else if (o && !drink && carriedObject === o) o.scale.setScalar(full * (1 - 0.6 * b / LA_BITES));
          if (lines.length && b % 2 === 0) state.speechBubble = lines[(b / 2 - 1) % lines.length];
        }
        done();
      } finally {
        if (table) table.eat(false);
        if (cleared) { try { await cleared(); } catch (e) { /* (called off) */ } }
        if (indoorTrip.pose === pose) indoorTrip.pose = seated ? () => keloAction('sit') : null;
        // (eaten up: gone. A tray, a plate, a cup, a stick goes into his pack: at a table once he is up from it, laPackRest)
        if (o && carriedObject === o) { const rest = drink || meal && (meal.dish || /corn/.test(meal.file)); if (!rest) setCarriedObject(null, 0, { stow: true }); else if (!table && !keep) { setCarriedObject(null, 0, { pack: true }); if (typeof keloHandoffSettled === 'function') await keloHandoffSettled(); } }
        if (!title && /^(Eating|Drinking) /.test(state.moodTitle || '')) state.moodTitle = was;
      }
    }
// --- Riding: the train moves and he moves with it (in the frame that draws them) ----------------------
// How far along a run of D units the train is after tau seconds, and how long the run takes, at its real
// acceleration and braking (LA_TRAIN_ACCEL) and line speed (LA_TRAIN_SPEED). profile: 'stop' arrives (at line
// speed, or as fast as it can still stop from, then brakes to a stand), 'go' departs (from a stand up to line
// speed), 'both' a whole run.
function laRunPlan(D, profile) {
      const a = LA_TRAIN_ACCEL, V = LA_TRAIN_SPEED, dB = V * V / (2 * a);
      if (profile === 'stop') {
        if (D <= dB) { const v0 = Math.sqrt(2 * a * D); return { T: v0 / a, at: t => v0 * t - a * t * t / 2 }; }
        const tc = (D - dB) / V;
        return { T: tc + V / a, at: t => t < tc ? V * t : (D - dB) + V * (t - tc) - a * (t - tc) * (t - tc) / 2 };
      }
      if (profile === 'go') {
        if (D <= dB) return { T: Math.sqrt(2 * D / a), at: t => a * t * t / 2 };
        const t1 = V / a;
        return { T: t1 + (D - dB) / V, at: t => t < t1 ? a * t * t / 2 : dB + V * (t - t1) };
      }
      const vp = Math.min(V, Math.sqrt(a * D)), t1 = vp / a, d1 = vp * vp / (2 * a), tc = (D - 2 * d1) / vp, T = 2 * t1 + tc;
      return { T, at: t => t < t1 ? a * t * t / 2 : t < t1 + tc ? d1 + vp * (t - t1) : D - a * (T - t) * (T - t) / 2 };
    }
// The train's front goes from s0 to s1 along path at its real speeds (laRunPlan); onFrame(k, s) runs each
// frame after it moves (k: 0..1 of the run's time)
async function laRun(path, s0, s1, profile = 'both', onFrame = null) {
      if (laTrip.abort) throw new Error('aborted');
      const D = Math.abs(s1 - s0), dir = Math.sign(s1 - s0), plan = laRunPlan(D, profile); laTrip.runDir = dir;
      await tripRide(plan.T * 1000 * LA_TIME_SCALE, (e, t) => {
        const s = s0 + dir * Math.min(D, plan.at(t * plan.T));
        laTrainPlace(laTrip.train, path, s);
        laSeatFollow();
        if (onFrame) try { onFrame(t, s); } catch (err) {}
      });
      if (laTrip.abort) throw new Error('aborted');
    }
// Seated: his place follows his seat in the moving car
function laSeatFollow() {
      const seat = laTrip.seat;
      if (!seat || !laTrip.train) return;
      const car = laTrip.train.cars[seat.car];
      const p = laCarToWorld(car, seat.x, LA_CAR.floor + seat.h - (KELO_LEG_Y - KELO_THIGH_R), seat.z, laSeatTmp);
      indoorTrip.pos.x = p.x; indoorTrip.pos.y = p.y; indoorTrip.pos.z = p.z;
      indoorTrip.rotY = laCarYaw(car, seat.dir, 0);
    }
const laSeatTmp = new THREE.Vector3();

// Doors on the platform side open or shut (with a chime)
async function laDoors(side, open) {
      const t = laTrip.train;
      if (!t) return;
      const from = t.cars[0].doors.find(d => d.side === side);
      const a = from ? from.open : open ? 0 : 1, b = open ? 1 : 0;
      await laTween(1300, k => laTrainSetDoors(t, side, a + (b - a) * k));
    }

// Head lights lead, tail lights trail: dir +1 = cars[0]'s cab leads
function laTrainLights(train, dir) {
      const M = laTrainMaterials();
      train.group.traverse(o => {
        if (!o.isMesh) return;
        if (o.material === M.head || o.material === M.tail) {
          const car = train.cars.find(c => { let p = o; while (p && p !== c.group) p = p.parent; return p === c.group; });
          if (!car) return;
          const leading = (car.cab > 0 && dir > 0) || (car.cab < 0 && dir < 0);
          o.material = leading ? M.head : M.tail;
        }
      });
      train.cars.forEach(c => { if (c.light) c.light.intensity = LA_TRAIN_LAMP; });
    }

// --- Boarding and getting off --------------------------------------------------------------------------
// The door nearest a platform point, a free aisle seat near it, and the walk in (world points)
function laPickDoorAndSeat(train, side, near) {
      let best = null, bd = Infinity;
      train.cars.forEach((car, ci) => car.doors.forEach(d => {
        if (d.side !== side) return;
        const p = laCarToWorld(car, d.x, 0, side * (LA_CAR.w / 2 + 0.9));
        const dd = Math.hypot(p.x - near.x, p.z - near.z);
        if (dd < bd) { bd = dd; best = { car: ci, door: d }; }
      }));
      const car = train.cars[best.car];
      const seats = car.seats.filter(s => s.aisle && s.side === side && !s.taken);
      seats.sort((a, b) => Math.abs(a.x - best.door.x) - Math.abs(b.x - best.door.x));
      const seat = seats[0];
      return { ...best, seat: { ...seat, car: best.car } };
    }
async function laBoard(platformY, side) {
      const train = laTrip.train, F = LA_CAR.floor;
      const pick = laPickDoorAndSeat(train, side, indoorTrip.pos);
      const car = train.cars[pick.car], d = pick.door, seat = pick.seat;
      const W = (x, y, z) => { const p = laCarToWorld(car, x, y, z); return { x: p.x, y: p.y, z: p.z }; };
      const out = W(d.x, F, side * (LA_CAR.w / 2 + 0.9)), sill = W(d.x, F, side * (LA_CAR.w / 2 - 0.25));
      const aisle = W(d.x, F, 0), gapX = seat.x + seat.dir * 0.82;
      const gapAisle = W(gapX, F, 0), gapSeat = W(gapX, F, seat.z);
      out.y = platformY;
      await laWalk([out]);
      // no ticket, no boarding: back to the machine first
      if (!laTrip.ticket && laTrip.ticketMachine) {
        state.speechBubble = 'Oops, no ticket. Back to the machine.';
        const here = { x: indoorTrip.pos.x, z: indoorTrip.pos.z, y: platformY };
        await laBuyTicket(laTrip.ticketMachine.tm, platformY, laTrip.ticketMachine.to, laTrip.ticketMachine.via);
        await laWalk([here, out]);
      }
      // he shows the ticket at the door's validator (his hand to the yellow reader by the door)
      const reader = new THREE.Vector3(); laCarToWorld(car, d.x + 1.45, F + 1.2, side * (LA_CAR.w / 2 + 0.12), reader);
      const tap = () => ({ l: null, r: reader });
      { const by = W(d.x + 1.3, F, side * (LA_CAR.w / 2 + 0.75)); by.y = platformY; await laWalk([by]); }   // (up to it: from before the door his hand stayed 65 cm short)
      laFace(Math.atan2(reader.x - indoorTrip.pos.x, reader.z - indoorTrip.pos.z));
      if (typeof setKeloReach === 'function') setKeloReach(tap);
      await laCaption('Validator: ✓ Free pass accepted', 1300);
      if (typeof clearKeloReach === 'function') clearKeloReach(tap);
      // the used ticket goes in his pocket: one keepsake stack of stubs
      if (typeof setCarriedObject === 'function' && carriedObject && carriedObject.userData.laTicket) { setCarriedObject(null, 0, { pack: true }); await keloHandoffSettled(); }
      laKeepStub();
      laTrip.ticket = null;
      laTrip.camAt = { car: pick.car, door: d.x, side, seat };
      laTrip.cam = 'board'; laTrip.stopAt = null;
      await laWalk([out, sill, aisle, gapAisle, gapSeat], 1.5);
      seat.taken = true;
      laTrip.seat = seat;
      laTrip.boardedAt = { car: pick.car, door: d.x, side };
      // turn round and sit
      laFace(laCarYaw(car, seat.dir, 0));
      await laWait(350);
      indoorTrip.pose = t => keloAction('sit');
      indoorTrip.into = car.group;   // (js/solid.js: in its seat the train carries him)
      laSeatFollow();
      laTrip.cam = 'ride';
      await laWait(1400);
    }
// Up from the seat and out of the nearest door on the platform side, onto the platform
async function laAlight(platformY, side) {
      const train = laTrip.train, F = LA_CAR.floor, seat = laTrip.seat;
      if (!seat) return;
      const car = train.cars[seat.car];
      const d = car.doors.filter(x => x.side === side).sort((a, b) => Math.abs(a.x - seat.x) - Math.abs(b.x - seat.x))[0];
      const W = (x, z, y = F) => { const p = laCarToWorld(car, x, y, z); return { x: p.x, y: p.y, z: p.z }; };
      const gapX = seat.x + seat.dir * 0.82;
      const stand = W(gapX, seat.z);
      laTrip.camAt = Object.assign(laTrip.camAt || { car: seat.car, seat }, { door: d.x, side });
      laTrip.cam = 'alight';
      laTrip.seat = null;
      seat.taken = false;
      indoorTrip.pose = null;
      indoorTrip.pos.x = stand.x; indoorTrip.pos.y = stand.y; indoorTrip.pos.z = stand.z;
      await laWait(1200);   // the clip stands him up (js/kelo-clips.js)
      indoorTrip.into = null;
      const out = W(d.x, side * (LA_CAR.w / 2 + 1.0)); out.y = platformY;
      await laWalk([W(gapX, 0), W(d.x, 0), W(d.x, side * (LA_CAR.w / 2 - 0.25)), out], 1.5);
    }

// He walks on; the doors shut once he and the lens are clear of them
async function laDoorsAfterHim(side) {
      const t0 = Date.now();
      while (laTrip.cam === 'alight' && !laTrip.abort && Date.now() - t0 < 6000) await laWait(100);
      if (laTrip.cam === 'alight') laRideCamOff();
      await laDoors(side, false);
    }

// --- The camera ---------------------------------------------------------------------------------------
// On the train (follow view): in by the door with him, then behind the whole train (laRideCamFrame, laTrainCamFrame).
// Everywhere else the game's own follow and explore views work (the LA ground and bounds are known).
const laCamTmp = { p: new THREE.Vector3(), t: new THREE.Vector3() };
const LA_KUBER_VIEW = { side: 0.75, pitch: 0.3, dist: 7.2, ahead: 0.8, soft: 2 };   // (the lens in a Kuber: so far round to the left of behind him, how high, how far)
function laCamFrame(dt) {
      if (laTrip.shot && state.cameraMode === 'follow') {
        // a framed shot (the film set): eased to it
        if (!laTrip.camCur) laTrip.camCur = { p: camera.position.clone(), t: controls.target.clone() };
        const e = 1 - Math.exp(-3 * dt);
        laTrip.camCur.p.lerp(laTrip.shot.pos, e); laTrip.camCur.t.lerp(laTrip.shot.look, e);
        camera.position.copy(laTrip.camCur.p); controls.target.copy(laTrip.camCur.t);
        return true;
      }
      const cab = laTrip.cabCur;
      if (cab && laTrip.room !== cab.room) {
        // (he steps out of a lift: the lens stays in the cab, goes to its back wall and looks after him until he is through the door, so the follow
        // view takes him over from behind. Let go at once it flew through his head, out past him and round in front of him, BUG-668's kind)
        if (state.cameraMode === 'follow' && laCabCamAfter(dt, cab.room)) return true;
        laTrip.cabCur = null;
      }
      if (laTrip.room && state.cameraMode === 'follow') return laRoomFollows(laTrip.room) ? false : laRoomCamFrame(dt);
      if (laTrip.kuber && state.cameraMode === 'follow' && typeof fcamRigStep === 'function') return false;   // (all of the car from behind: js/followrig.js)
      if (laTrip.kuber && state.cameraMode === 'follow') {
        const car = laTrip.kuber, yaw = car.rotation.y, fwdX = Math.cos(yaw), fwdZ = -Math.sin(yaw);
        // (from straight behind the roof's edge hid his head for the whole ride. From the left behind he is seen through the rear window, the street ahead of them
        // beside him; and over there is road: on his side the palms went by right before the lens. js/lalife.js: he sits on the right, 0.7 behind the middle)
        const V = LA_KUBER_VIEW, bx = -fwdX * 0.75 - fwdZ * 0.7, bz = -fwdZ * 0.75 + fwdX * 0.7, back = V.dist * Math.cos(V.pitch) * Math.cos(V.side), left = V.dist * Math.cos(V.pitch) * Math.sin(V.side);
        const look = laCamTmp.t.set(car.position.x + bx + fwdX * V.ahead, car.position.y + 1.25, car.position.z + bz + fwdZ * V.ahead);
        const want = laCamTmp.p.set(car.position.x + bx - fwdX * back + fwdZ * left, car.position.y + 1.3 + V.dist * Math.sin(V.pitch), car.position.z + bz - fwdZ * back - fwdX * left);
        if (!laTrip.camCur) { laTrip.camCur = { p: camera.position.clone(), t: controls.target.clone() }; laTrip.kuberAt = 0; if (laTrip.camCur.p.distanceTo(want) > 25) { laTrip.camCur.p.copy(want); laTrip.camCur.t.copy(look); } }
        // (there softly from the kerb, then close after it)
        laTrip.kuberAt = Math.min(1, (laTrip.kuberAt || 0) + dt / V.soft);
        const k = 1 - Math.exp(-(2.5 * Math.min(1, laTrip.kuberAt * V.soft / 0.4) + 13.5 * laTrip.kuberAt * laTrip.kuberAt) * dt);   // (from standing: it set off at 26 u a second)
        // (round behind the car, no nearer to it on the way: straight across it went in from 6.7 to 4.2 u and out to 8.6 as each ride began)
        const C = laTrip.camCur, off = () => Math.hypot(C.p.x - look.x, C.p.z - look.z), least = Math.min(off(), Math.hypot(want.x - look.x, want.z - look.z));
        C.p.lerp(want, k); C.t.lerp(look, k);
        const now = off(); if (now < least && now > 0.5) { C.p.x = look.x + (C.p.x - look.x) * least / now; C.p.z = look.z + (C.p.z - look.z) * least / now; }
        camera.position.copy(C.p); controls.target.copy(C.t);
        return true;
      }
      if (!laTrip.cam || !laTrip.train || !laTrip.camAt) return false;
      const at = laCamTmp.him || (laCamTmp.him = new THREE.Vector3());
      laTrip.train.cars[laTrip.camAt.car].group.updateMatrixWorld(true);
      laTrip.train.cars[laTrip.camAt.car].group.worldToLocal(at.set(indoorTrip.pos.x, indoorTrip.pos.y, indoorTrip.pos.z));
      // (he is off the train and on his way, the lens out of the door after him: the follow view goes on from here. The view inside, js/insidecam.js, says so itself once it is out)
      if (laTrip.cam === 'alight' && !(typeof insideCam !== 'undefined' && insideCam.on) && laAlongPlatform(at) > (laTrip.rideCur && laTrip.rideCur.p.z * laTrip.camAt.side < 3.1 ? 5 : 2.6)) { laRideCamOff(); return false; }
      if (state.cameraMode !== 'follow') return false;
      return laRideCamFrame(dt, at);
    }
// (how far he has gone from the door's foot, once he is out on the platform; him in the car's own frame)
const LA_DOOR_FOOT = 3.3;   // (laAlight's last step: half the car's width and 1.0)
function laAlongPlatform(him) {
      const A = laTrip.camAt, z = him.z * A.side;
      return z > LA_DOOR_FOOT - 0.4 ? Math.hypot(him.x - A.door, z - LA_DOOR_FOOT) : 0;
    }
// He gets in, and the lens with him, by the open door behind him ('board'). From beside the train it climbed over the hill at every tunnel (nothing but ground in the picture), stood behind the
// platforms' posts, and flew in through the wall when he got up (BUG-668). It gets in and out as he does, by the open door behind
// him ('board', 'alight'): the follow view stood outside and turned half the train to glass.
// All of it in the car's own frame. laTrip.camAt: { car, door (its x), side (the platform's), seat }
const LA_RIDE_CAM = { back: 2.2, up: 2.6, ahead: 0.7, lookUp: 1.55, aside: [2.3, 2.0, 1.6, 1.2, 0.7], pole: 0.4, speed: 6 };
function laRideSpot(seat) {
      if (seat.cam) return seat.cam;
      const C = LA_RIDE_CAM, x = seat.x - seat.dir * C.back, to = seat.z;
      // (past the poles by the door, not with one across him)
      let z = to, best = -1;
      for (const a of C.aside) {
        const from = seat.z - seat.side * a;
        let gap = 9;
        for (const d of [-LA_CAR.doorX, LA_CAR.doorX]) for (const ox of [-1, 1]) {
          const t = (d + ox * 1.45 - x) / (seat.x - x);
          if (t > 0.05 && t < 1) gap = Math.min(gap, Math.abs(from + (to - from) * t - 0.55 * ox));
        }
        if (Math.min(gap, C.pole) > best + 0.01) { best = Math.min(gap, C.pole); z = from; }
      }
      return seat.cam = { p: new THREE.Vector3(x, LA_CAR.floor + C.up, z), t: new THREE.Vector3(seat.x + seat.dir * C.ahead, LA_CAR.floor + C.lookUp, seat.z + seat.side * 0.3) };
    }
// (how far he has walked in, the lens's z on the platform's side, its x from the door along his seat's way, its height)
const LA_BOARD_WAY = [[0.3, 6.3, 0, 2.4], [3.3, 3.3, 0, 2.25], [4.6, 2.5, 0, 2.25], [5.4, 1.6, -0.2, 2.35], [6.4, 0.3, -0.2, 2.5]];
function laRideCamWant(him, want, look) {
      const A = laTrip.camAt, spot = laRideSpot(A.seat), F = LA_CAR.floor, z = him.z * A.side;
      want.copy(spot.p); look.copy(spot.t);
      if (laTrip.cam === 'ride') return;
      look.set(him.x, him.y + 1.35, him.z);
      {
        // (behind him before the door, at the door as he stands in the aisle, and through it before he is far to one side: else
        // the door post is all there is to see. A step back from him meanwhile, then to its place behind the seat)
        const gone = A.gone = Math.max(A.gone || 0, Math.max(0, LA_DOOR_FOOT - z) + (z < 0.6 ? Math.abs(him.x - A.door) : 0)), K = LA_BOARD_WAY;   // (only ever further in: the step to a seat on the platform's side is no way out)
        let i = 1; while (i < K.length - 1 && gone > K[i][0]) i++;
        const a = K[i - 1], b = K[i], k = Math.max(0, Math.min(1, (gone - a[0]) / (b[0] - a[0]))), v = n => a[n] + (b[n] - a[n]) * k;
        want.set(A.door + v(2) * A.seat.dir, F + v(3), A.side * v(1));
        return;
      }
    }
function laRideCamFrame(dt, him) {
      const A = laTrip.camAt, g = laTrip.train.cars[A.car].group; let c = laTrip.rideCur;
      if (!c || (c.at !== A && laTrip.cam === 'board')) {
        // (taken on from where the follow view stood, if that was by him; else at once)
        c = laTrip.rideCur = { at: A, p: g.worldToLocal(camera.position.clone()), t: g.worldToLocal(controls.target.clone()), yaw: 0, pitch: 0, zoom: 1, seen: null, leg: null, far: 0 };
        c.far = c.p.distanceTo(him);
      }
      if (laTrip.cam !== 'board') return laTrainCamFrame(dt, him, c);
      const want = laCamTmp.p, look = laCamTmp.t;
      laRideCamWant(him, want, look);
      if (c.far > 9) { c.p.copy(want); c.t.copy(look); c.far = 0; }
      const k = 1 - Math.exp(-4 * dt), far = c.p.distanceTo(want) * k;
      c.p.lerp(want, k * Math.min(1, LA_RIDE_CAM.speed * dt / Math.max(1e-6, far)));
      c.t.lerp(look, k);
      g.localToWorld(camera.position.copy(c.p));
      g.localToWorld(controls.target.copy(c.t));
      laCamClose();
      return true;
    }
// The ride itself: the whole train from behind, along its rails and a little from above (Jeremiah, 2026-12-30, BUG-729; the size and the place by js/followrig.js
// fcamRigPlace, like every other vehicle's). As he sits down the lens goes out by the door that still stands open, and behind the train as it sets off; as it runs in it
// comes forward to the platform beside his door and sees him step out.
const LA_TRAIN_CAM = { wide: 0.6, side: 6.3, up: 2.5, out: 4.6, near: 2.5, leg: 4.5, along: 3.4, by: 3.5 };   // (what a bend adds to the train's half width; the place on the platform; u a second out of the door; the train's speed as it comes forward; s it takes; so far beside the door; how close it goes along the train)
// (how far along the rails a place in one of its cars is)
const laPathS = (T, car, x) => T.s - car * (LA_CAR.len + LA_CAR.gap) - LA_CAR.len / 2 + x;
function laTrainCamFrame(dt, him, c) {
      const T = laTrip.train, A = laTrip.camAt, C = LA_TRAIN_CAM, g = T.cars[A.car].group, F = LA_CAR.floor, n = T.cars.length, tmp = laCamTmp.a || (laCamTmp.a = new THREE.Vector3()), goal = typeof exploreCam !== 'undefined' && exploreCam.goal;
      // (how fast it goes, and which end is its nose)
      if (dt > 0 && c.s !== undefined && c.path === T.path) c.v = (T.s - c.s) / dt; else c.v = 0;
      c.s = T.s; c.path = T.path; if (Math.abs(c.v) > 0.02) c.dir = Math.sign(c.v); const dir = c.dir || -(laTrip.runDir || -1);   // (it leaves by the end it came in by)
      // (the middle of the train; seen from behind along the rails)
      const long = (n * (LA_CAR.len + LA_CAR.gap)) / 2, a = T.cars[0].group.position, b = T.cars[n - 1].group.position;
      // (on a slope it reaches higher, in a bend wider: taken in quickly, given back slowly)
      const wide = LA_CAR.w / 2 + C.wide + LA_CAR.len / 2 * Math.abs(Math.sin(T.cars[0].group.rotation.y - T.cars[n - 1].group.rotation.y)), tall = 3.6 + Math.abs(a.y - b.y);
      c.wide = c.wide === undefined ? wide : c.wide + (wide - c.wide) * fcamDamp(wide > c.wide ? 3 : 0.5, dt); c.tall = c.tall === undefined ? tall : c.tall + (tall - c.tall) * fcamDamp(tall > c.tall ? 3 : 0.5, dt);
      const place = fcamRigPlace(long, c.tall, c.wide, 0.12, camera.fov, camera.aspect, laCamTmp.place || (laCamTmp.place = {}));
      const mid = laCamTmp.t.set((a.x + b.x) / 2, (a.y + b.y) / 2 + 3.4, (a.z + b.z) / 2);
      // (the player turns, tips and zooms it round the train; let go, it comes back)
      const drag = goal && exploreCam.drag && exploreCam.drag.moved, held = goal && (drag || Date.now() - fcamState.lastUserOrbitAt < 3000);
      if (held && c.seen) { c.yaw += goal.yaw - c.seen.yaw; c.pitch = Math.max(-0.4, Math.min(0.9, c.pitch + goal.pitch - c.seen.pitch)); c.zoom = Math.max(FCAM_ZOOM[0], Math.min(FCAM_ZOOM[1], c.zoom * goal.dist / c.seen.dist)); }
      else if (!held) { c.yaw = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)) * Math.exp(-2 * dt); c.pitch *= Math.exp(-2 * dt); }
      if (goal) c.seen = { yaw: goal.yaw, pitch: goal.pitch, dist: goal.dist };
      const D = place.dist * c.zoom, flat = D * Math.cos(place.pitch + c.pitch), at = laPathAt(T.path, T.s - long - dir * flat, laCamTmp.at || (laCamTmp.at = {})), x = at.x - mid.x, z = at.z - mid.z, r = Math.hypot(x, z) || 1, y0 = Math.atan2(x, z) + c.yaw;
      const want = laCamTmp.p.set(mid.x + Math.sin(y0) * r, mid.y + D * Math.sin(place.pitch + c.pitch), mid.z + Math.cos(y0) * r);
      if (typeof exploreSolidGroundAt === 'function') want.y = Math.max(want.y, exploreSolidGroundAt(want.x, want.z) + 1.4);
      const high = want.y, alight = laTrip.cam === 'alight';
      if (!c.out) {
        // out by the open door
        const door = c.dirDoor || (c.dirDoor = { x: A.door, side: A.side }), way = c.way || (c.way = [new THREE.Vector3(door.x, F + 2.4, door.side * 1.2), new THREE.Vector3(door.x, F + 2.4, door.side * 3), new THREE.Vector3(door.x, F + C.up, door.side * C.side)]);
        for (let go = C.out * dt; way.length && go > 0;) { const L = c.p.distanceTo(way[0]); if (L <= go) { c.p.copy(way.shift()); go -= L; } else { c.p.lerp(way[0], go / L); go = 0; } }
        c.t.lerp(tmp.set(him.x, him.y + 1.35, him.z), 1 - Math.exp(-4 * dt));
        g.localToWorld(camera.position.copy(c.p)); g.localToWorld(controls.target.copy(c.t));
        if (!way.length) { c.out = true; c.leg = { to: 'behind', t: 0, p: camera.position.clone(), l: controls.target.clone() }; }
        laCamClose(); return true;
      }
      // (it runs in: forward to the platform, beside the door he will come out by)
      const stops = laTrip.stopAt && laTrip.stopAt.path === T.path && Math.abs(laTrip.stopAt.s - T.s) < C.near * C.near / (2 * LA_TRAIN_ACCEL);
      if ((stops || alight) && (!c.leg || c.leg.to !== 'door')) c.leg = { to: 'door', t: 0, p: camera.position.clone(), l: controls.target.clone() };
      if (c.leg && c.leg.to === 'door') {
        const side = laPlatformSide(T, laTrip.stopAt ? laTrip.stopAt.spot : camera.position), door = alight ? A.door : c.door !== undefined ? c.door : (c.door = laTrip.boardedAt ? laTrip.boardedAt.door : A.door), to = laTrip.stopAt && laTrip.stopAt.goes ? g.worldToLocal(tmp.set(laTrip.stopAt.goes.x, 0, laTrip.stopAt.goes.z)).x : 0;
        c.leg.x = c.leg.x === undefined || c.leg.t < 0.5 ? door - Math.sign(to - door || 1) * C.along : c.leg.x; c.leg.side = side; if (alight) mid.set(indoorTrip.pos.x, indoorTrip.pos.y + 1.35, indoorTrip.pos.z); else g.localToWorld(mid.set(door, F + 1.5, side * LA_CAR.w / 2));
      }
      // (from the platform to behind the train and back: beside the train under the platform's roof to its tail, and only there up. Straight across it went through that roof)
      const l = c.leg; if (l) l.high = high;
      if (l) {
        l.t = Math.min(1, l.t + dt / C.leg); const e = l.t * l.t * (3 - 2 * l.t), k = l.to === 'behind' ? e : 1 - e, up = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
        const doorX = (l.to === 'behind' ? c.dirDoor.x : l.x), u0 = (laPathS(T, A.car, doorX) - (T.s - long)) * -dir, U = u0 + (flat - u0) * k, tail = long + 2, q = up((U - tail) / Math.max(1, flat - tail)), w = (C.side + (C.by - C.side) * up(Math.abs(U - u0) / 14)) * (1 - q) * (l.to === 'behind' ? c.dirDoor.side : l.side);
        const o = laPathAt(T.path, T.s - long - dir * U, laCamTmp.o || (laCamTmp.o = {})), low = o.y + F + C.up; tmp.set(o.x + Math.sin(o.yaw) * w, low + (l.high - low) * q, o.z + Math.cos(o.yaw) * w);
        const j = up(l.t * 6);   // (taken up from where it stood)
        camera.position.lerpVectors(l.p, tmp, j); if (l.to === 'behind') controls.target.lerpVectors(l.l, mid, up(l.t * 1.6)); else controls.target.lerpVectors(l.l, mid, e); if (l.t >= 1) { if (l.to === 'behind') c.leg = null; }
      } else { camera.position.copy(want); controls.target.copy(mid); }
      if (alight) { c.p.copy(camera.position); g.worldToLocal(c.p); }
      laCamClose();
      return true;
    }
// He gets up: the follow view goes on from where this lens stands
function laRideCamOff() {
      const was = laTrip.rideCur;
      laTrip.cam = laTrip.rideCur = laTrip.camAt = null;
      if (!was || state.cameraMode !== 'follow' || typeof exploreCam === 'undefined' || !exploreCam.ready) return;
      try { exploreSyncFromCamera(); exploreCam.goalWas = null; if (typeof fcamLetGo === 'function') fcamLetGo(); } catch (e) {}
    }
// The orbit controls keep a lens 4 away from what it looks at: one that belongs nearer was pushed back, out through the train's
// wall and roof, and out of the lift's cab into its shaft (BUG-668). As in js/followcam.js
function laCamClose() {
      if (typeof exploreCam === 'undefined') return;
      if (exploreCam.orbitMin === undefined) exploreCam.orbitMin = controls.minDistance;
      controls.minDistance = Math.min(exploreCam.orbitMin, camera.position.distanceTo(controls.target) * 0.98);
    }
// In LA's rooms the lens follows him over his shoulder as everywhere else (js/followcam.js). A lift's cab is too small
// for that and moves: it keeps the view below
function laRoomFollows(r) { return Boolean(r) && !r.camSnap && typeof fcamFrame === 'function' && typeof fcamLensInRoom === 'function'; }
// In a lift's cab with him: in the corner beside the door, high, with a wide view. In front of the cab, where it was, its own shut
// doors and the shaft's wall were all there was to see for the whole way up (BUG-668)
const LA_CAB_CAM = { x: 1.02, y: 2.95, z: 0.86, door: 1.3, back: -0.9, gone: 4.3, fov: 76, near: 0.07 };
function laCabCamAfter(dt, r) {
      const him = laCamTmp.him || (laCamTmp.him = new THREE.Vector3()), k = indoorTrip.pos;
      if (!r.g || !k) return false;
      r.g.updateMatrixWorld(true); r.g.worldToLocal(him.set(k.x, k.y, k.z));
      return him.z < LA_CAB_CAM.gone && Math.abs(him.x) < 1.5 && Math.abs(him.y) < 1 && laCabCamFrame(dt, r, r.g, true);
    }
function laCabCamFrame(dt, r, g, after) {
      const C = LA_CAB_CAM, him = laCamTmp.him || (laCamTmp.him = new THREE.Vector3()), k = indoorTrip.pos;
      g.worldToLocal(him.set(k.x, k.y, k.z));
      let c = laTrip.cabCur;
      if (!c || c.room !== r) {
        // (from where the follow view stood behind him, in by the open door; from anywhere else at once)
        c = laTrip.cabCur = { room: r, at: 0, p: g.worldToLocal(camera.position.clone()), t: g.worldToLocal(controls.target.clone()) };
        if (c.p.distanceTo(him) > 9) { c.p.set(C.x, C.y, C.z); c.t.set(him.x, him.y + 1.15, him.z); }
      }
      // (through the middle of the door first, then to its corner)
      const out = c.p.z > C.door, want = after ? laCamTmp.p.set(C.x * (c.p.z > 0 ? 1 : 0.3), C.y - 0.2, C.back) : laCamTmp.p.set(out ? 0.35 : C.x, C.y, C.z), look = laCamTmp.t.set(him.x, him.y + 1.15, him.z);
      const e = 1 - Math.exp(-5 * dt);
      c.p.lerp(want, e); c.t.lerp(look, e);
      g.localToWorld(camera.position.copy(c.p)); g.localToWorld(controls.target.copy(c.t));
      // (the follow view eases the width back afterwards: js/followcam.js fcamFovStep)
      if (typeof fcamView !== 'undefined') {
        if (!fcamView.fov) { fcamView.fov = camera.fov; fcamView.near = camera.near; }
        camera.fov += (C.fov - camera.fov) * e; camera.near += (C.near - camera.near) * e; camera.updateProjectionMatrix();
      }
      laCamClose();
      return true;
    }
// Inside a room of LA that the follow view does not know
function laRoomCamFrame(dt) {
      const r = laTrip.room, g = r.g || r.frame, k = indoorTrip.pos;
      if (!g || !k) return false;
      g.updateMatrixWorld(true);
      if (r.camSnap) return laCabCamFrame(dt, r, g);
      const inv = laCamTmp.inv || (laCamTmp.inv = new THREE.Matrix4());
      inv.copy(g.matrixWorld).invert();
      const loc = laCamTmp.loc || (laCamTmp.loc = new THREE.Vector3());
      loc.set(k.x, k.y, k.z).applyMatrix4(inv);
      const want = g.localToWorld(laCamTmp.p.set(loc.x * 0.6, (r.camH || 15), loc.z + (r.camOut || 11)));
      const look = laCamTmp.t.set(k.x, k.y + 1.0, k.z);
      // (a room with cutIn starts from its own framing, a cut, not a pan from wherever the camera was)
      if (!laTrip.camCur) laTrip.camCur = r.cutIn ? { p: want.clone(), t: look.clone() } : { p: camera.position.clone(), t: controls.target.clone() };
      const e = 1 - Math.exp(-4 * dt);
      laTrip.camCur.p.lerp(want, e);
      laTrip.camCur.t.lerp(look, e);
      camera.position.copy(laTrip.camCur.p);
      controls.target.copy(laTrip.camCur.t);
      laCamClose();
      return true;
    }
// Put the camera somewhere at once (a cut) and tell the explore view
function laCamCut(pos, target) {
      camera.position.set(pos.x, pos.y, pos.z);
      controls.target.set(target.x, target.y, target.z);
      laTrip.camCur = null;
      if (typeof controls.update === 'function') controls.update();
      if (typeof exploreSyncFromCamera === 'function' && typeof exploreCam !== 'undefined' && exploreCam.ready) { try { exploreSyncFromCamera(); } catch (e) {} }
    }

// --- The screen goes black in the tunnel ---------------------------------------------------------------
function laFadeEl() {
      let el = document.getElementById('laTunnelFade');
      if (!el) {
        el = document.createElement('div');
        el.id = 'laTunnelFade';
        el.setAttribute('aria-hidden', 'true');
        el.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity 0.7s ease;z-index:60;display:flex;align-items:flex-end;justify-content:center;';
        el.innerHTML = '<div id="laTunnelText" style="color:#cbd5e1;font:500 13px Inter,Arial,sans-serif;letter-spacing:0.08em;margin-bottom:12vh;opacity:0.85"></div>';
        document.body.appendChild(el);
      }
      return el;
    }
function laFade(on, text = '') {
      const el = laFadeEl();
      document.getElementById('laTunnelText').textContent = text;
      el.style.opacity = on ? '1' : '0';
      const w = laWait(750); w.catch(() => {});   // (broken off with the trip it throws: whoever waits for it hears that; if nobody does it is no error of the page: BUG-540)
      return w;
    }

// --- Home and LA: which world the camera draws -----------------------------------------------------------
// The home world stays in memory (it is his home), but while he is in LA the camera draws only the LA
// layer, so none of it is drawn. LA is built on entering and thrown away on leaving.
function laShowLayers(inLA) {
      if (typeof camera === 'undefined' || !camera) return;
      if (inLA) camera.layers.set(LA_LAYER);
      else camera.layers.set(0);
      // the sky and the sun, moon and sky light light both worlds
      scene.traverse(o => {
        if (o.isDirectionalLight || o.isHemisphereLight || o.isAmbientLight || o === (typeof skyDome !== 'undefined' ? skyDome : null) || (o.isMesh && o.material && o.material.type === 'ShaderMaterial' && /sky/i.test(o.name || ''))) o.layers.enable(LA_LAYER);
      });
      // the sky (three's Sky, the old dome, stars, the moon, the clouds) is drawn over both worlds
      [typeof skyDome !== 'undefined' ? skyDome : null, typeof skyMesh !== 'undefined' ? skyMesh : null, typeof starField !== 'undefined' ? starField : null,
        typeof moonSprite !== 'undefined' ? moonSprite : null, typeof cloudGroup !== 'undefined' ? cloudGroup : null, typeof rainfall !== 'undefined' ? rainfall : null].forEach(o => { if (o && o.traverse) o.traverse(c => c.layers.enable(LA_LAYER)); });
      laKeloOnLayer();
      // the home map's pins and labels
      // the home map's pins, labels and minimap are not shown in LA
      ['poiLabelsContainer', 'exploreMinimapWrap', 'btnShowMinimap'].forEach(id => { const el = document.getElementById(id); if (el) el.style.visibility = inLA ? 'hidden' : ''; });
      // LA's own sun, and its own glow round the lamps (js/realism.js, js/lalook.js)
      if (typeof skyOver === 'function') skyOver(inLA);
      if (typeof laLookGlow === 'function') laLookGlow(inLA);
      // (the follow view's list of what is solid in LA, made here once: js/explore.js)
      if (inLA && typeof exploreArmKeep === 'function' && typeof laWorld !== 'undefined' && laWorld && laWorld.group.parent) exploreArmKeep(laWorld.group);
      if (inLA || !(typeof laWorld !== 'undefined' && laWorld && laTrip.building)) laCountLamps();
    }
// The camera draws the other world from the next picture on. three.js counts the lamps for a picture after it has drawn its
// shadows, so that first picture's shadows would be made for the lamps of the world it left (4 to 8 shaders nobody needs
// again, in that one frame). Counted here, before it.
function laCountLamps() {
      if (!laCanWarm()) return;
      // (as a picture counts them: what is one too many waits. Counted as behind the black, LA's lamps, still in the scene as he
      // leaves, made home's count 21 and 9 instead of 15 and 0, for good)
      try { laHoldLights(camera, true); renderer.compile(new THREE.Group(), camera, scene); } catch (e) { /* counted by the picture itself, as before */ }
    }
function laKeloOnLayer() {
      if (typeof keloGroup !== 'undefined' && keloGroup) keloGroup.traverse(o => o.layers.enable(LA_LAYER));
    }
// Everything in the LA world is drawn on both layers (layer 0 too, so it casts shadows); home is
// layer 0 only, and is far away from it
function laOnLayers(root) {
      root.traverse(o => o.layers.enable(LA_LAYER));
    }

function laTransitionFlash(ms = 420) {
      if (typeof document === 'undefined' || !document.body) return;
      let el = document.getElementById('laTransitionCurtain');
      if (!el) {
        el = document.createElement('div');
        el.id = 'laTransitionCurtain';
        el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9998;background:radial-gradient(circle at center,rgba(15,23,42,0.55),#020617 85%);opacity:0;transition:opacity ' + Math.round(ms * 0.45) + 'ms ease-out;';
        document.body.appendChild(el);
      }
      el.style.opacity = '0.92';
      setTimeout(() => { el.style.opacity = '0'; }, Math.round(ms * 0.5));
    }

// Every palm of the city is in one mesh (js/lacity.js laPalms: the trunks, then their crowns, the same number the same palm): the one that
// stands before him can fade, as home's trees do (js/followcam.js fcamRowLook; let go of in fcamForget). It filled the picture (BUG-668)
function laPalmRows(W) {
      W.group.traverse(o => {
        if (!o.isInstancedMesh || !/^palm fronds/.test(o.userData.fx || '')) return;
        const all = o.parent.children, trunks = all[all.indexOf(o) - 1];
        if (trunks && trunks.isInstancedMesh && trunks.count === o.count) (window.KELO_ROWS = window.KELO_ROWS || []).push([trunks, o]);
      });
    }
function laWorldIntoScene(W) {
      laOnLayers(W.group);
      (W.solidPieces || []).forEach(o => o.layers.disableAll());   // (js/lamap.js laSolidPieces: no camera and no ray meets them, only his body)
      // LA chose its own shadows (interiors and, on Low, small props and people cast none): the home caster sweep
      // (updateShadowCasters) leaves them as they are
      const lowShadows = typeof laLowShadows === 'function' && laLowShadows();
      W.group.traverse(o => {
        if (!o.isMesh) return;
        if (lowShadows && o.isSkinnedMesh) o.castShadow = false;
        o.userData.castLocked = true;
      });
      laPalmRows(W);
      scene.add(W.group);
    }

// --- From one world to the other without a freeze ---------------------------------------------------------
// Behind the tunnel's black, in the frames that go on underneath it: LA is built a few milliseconds a frame (it is in
// the scene only when it is whole), its shaders are prepared ahead, and its things are drawn for the first time a few
// a frame (that is when the graphics card gets their shapes and pictures). The black lifts when all of it is done.
const LA_SLICE_MS = 16;         // work a frame behind the black, on top of the frame itself
const LA_SLICE_SEEN_MS = 6;     // work a frame while the world is seen (the train's lights, on the way to the station)
const LA_SHAPES_A_FRAME = 48;   // shapes sent to the graphics card a frame behind the black
const LA_HOLD_LAYER = 6;        // nothing is on it: the camera draws nothing while home's shaders are prepared
// (a step that yields true wants the next one to start in a fresh frame)
async function laInFrames(steps, slice = LA_SLICE_MS) {
      let r;
      do {
        const t0 = performance.now();
        do r = steps.next(); while (!r.done && r.value !== true && performance.now() - t0 < slice);
        laTrip.sliceMs = Math.max(laTrip.sliceMs || 0, performance.now() - t0);   // (the longest: scripts/la-entry-probe.cjs)
        // (a hidden tab draws no frames: nothing to keep smooth, so it goes straight on)
        if (!r.done && !document.hidden) { await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); }
      } while (!r.done);
      return r.value;
    }
// laSceneEnter over many frames (the trip). The first drawing is laFirstDraw's, once the train and he are placed.
async function laSceneEnterFrames() {
      laViewWorld(null);
      if (laTrip.inLA) return laWorld;
      const t0 = performance.now(), steps = laBuildWorldSteps();
      let W = null;
      laTrip.building = true;
      laModelGate.shut = true;
      // (home is not drawn under the black meanwhile: in the dark the lamp count grows at once, and a lamp that had waited its turn,
      // the asphalt plant's burner, made all of home's shaders anew for a picture nobody sees)
      const seen = typeof camera !== 'undefined' && camera ? camera.layers.mask : 1;
      if (laCanWarm()) camera.layers.set(LA_HOLD_LAYER);
      try {
        W = steps.next().value;
        await keloNextFrame();
        laTrip.sliceMs = 0;
        await laInFrames(steps);
        if (laTrip.abort) throw new Error('aborted');
        laWorld = W;
        // (not in the scene yet: its lamps would count for home, which is still drawn, and rebuild home's shaders)
        await laLetModelsIn();
        laWorldIntoScene(W);
        // (its first round through the scene in a frame of its own; the camera draws nothing yet)
        await keloNextFrame();
        if (laTrip.abort) throw new Error('aborted');
      } catch (e) {
        if (typeof camera !== 'undefined' && camera && camera.layers.mask === 1 << LA_HOLD_LAYER) camera.layers.mask = seen;
        if (W && laWorld === W) laWorld = null;
        if (W) laWorldDispose(W);
        throw e;
      } finally {
        laTrip.building = false;
        laModelGate.shut = false;
        laModelGate.waiting.splice(0).forEach(go => go());
      }
      laTrip.enterAt = t0;
      laTrip.inLA = true;
      // (still in the dark until laFirstDraw is done: taken for a picture he sees, all of LA's shaders were made a second time beside the
      // real ones, for lamps without the train's, up to 14 in one frame: 283 ms. BUG-164)
      laTrip.dark = true;
      if (laWorld && typeof solid !== 'undefined') laWorld.solidFrom = Math.max(1, solid.pass);   // (js/lacity.js laWalkFree: the index knows LA two rounds from here)
      laShowLayers(true);
      laSetBounds(true);
      // (what is solid here is known before the black lifts, and before its people come: js/solid.js)
      // (nothing is drawn meanwhile: LA whole in one picture, before its shaders are there, stood 133 ms)
      if (laCanWarm()) camera.layers.set(LA_HOLD_LAYER);
      try {
        if (typeof solid !== 'undefined') for (let i = 0; i < 240 && solid.pass < W.solidFrom + 2; i++) { solidScanFrame(LA_SLICE_MS / 2); await keloNextFrame(); }
      } finally { if (typeof camera !== 'undefined' && camera && camera.layers.mask === 1 << LA_HOLD_LAYER) camera.layers.set(LA_LAYER); }
      return laWorld;
    }
// laSceneExit over many frames (the trip home): LA is out of the scene at once, and thrown away a little a frame. The
// camera draws nothing (it is black) until laHomeFirstDraw has home ready.
async function laSceneExitFrames() {
      const W = laWorld;
      laViewWorld(null);
      if (!W) return laSceneExit();
      laTrip.building = true;   // (no looking at the other world meanwhile)
      laTrip.inLA = false;
      laShowLayers(false);
      laSetBounds(false);
      laWorld = null;
      if (laCanWarm()) camera.layers.set(LA_HOLD_LAYER);
      const steps = laWorldDisposeSteps(W);
      try { await laInFrames(steps); } finally { laRunAll(steps); laTrip.building = false; }   // (called off: the rest at once)
    }
// The models that were already loaded take their stand-ins' places, a few a frame
async function laLetModelsIn() {
      let t0 = performance.now();
      while (laModelGate.waiting.length) {
        laModelGate.waiting.shift()();
        for (let i = 0; i < 8; i++) await null;   // (its swap runs now)
        if (performance.now() - t0 > LA_SLICE_MS && !document.hidden) { await keloNextFrame(); t0 = performance.now(); }
        if (laTrip.abort) throw new Error('aborted');
      }
    }

const laCanWarm = () => typeof renderer !== 'undefined' && renderer && renderer.properties && typeof renderer.compile === 'function'
      && !document.hidden && !window.KELO_SHADER_WARM_OFF;
const laDrawn = o => o.isMesh || o.isPoints || o.isLine || o.isSprite;
const laMaterialsOf = o => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
// One of each kind of thing to prepare a shader for (its material, and how it is drawn)
function laShaderKinds(objects) {
      const seen = new Set(), out = [];
      objects.forEach(o => {
        const key = laMaterialsOf(o).map(m => m.uuid).join() + (o.isInstancedMesh ? (o.instanceColor ? 'c' : 'i') : '') + (o.isSkinnedMesh ? 's' : '') + (o.receiveShadow ? 'r' : '');
        if (!seen.has(key)) { seen.add(key); out.push(o); }
      });
      return out;
    }
// Prepare the shaders of these things for what cam sees (its lights), as the real frame will draw them. (into the target the frame is drawn into: js/shaderwarm.js does the same)
function laPrepareShaders(objects, cam) {
      const group = new THREE.Group(), was = renderer.getRenderTarget();
      const target = (typeof postComposer !== 'undefined' && postComposer) ? postComposer.readBuffer : null;
      objects.forEach(o => { group.children.push(shaderWarmProxy(o)); });
      try {
        if (target !== was) renderer.setRenderTarget(target);
        renderer.compile(group, cam, typeof shaderWarmScene === 'function' ? shaderWarmScene() : scene);   // (only its lamps are looked for)
      } catch (e) { /* they are then built on their first draw, as ever */ }
      finally { if (renderer.getRenderTarget() !== was) renderer.setRenderTarget(was); }
    }
// All of these things' shaders, one new one at a time and the next when the driver has it (one that compiles in the background
// gets two): asked for together, a picture waited for all of them. around(fn): what must be so while asking.
async function laPrepareInFrames(objects, cam, slice = LA_SLICE_MS, around = fn => fn()) {
      const kinds = laShaderKinds(objects), L = renderer.info.programs, seen = slice === LA_SLICE_SEEN_MS;
      const calmUntil = performance.now() + 20000;   // (a slow machine: not for so long that the train is late)
      const parallel = Boolean(renderer.extensions && renderer.extensions.has('KHR_parallel_shader_compile')), most = parallel ? 2 : 1;   // (eight at once behind the black may take every core of a laptop: BUG-646)
      const frame = async () => { await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); };
      if (!seen) shaderWarm.away++;   // (behind the black nothing else is asked for meanwhile)
      try {
        for (let i = 0; i < kinds.length;) {
          const t0 = performance.now(), had = L.length, calm = t0 < calmUntil;
          around(() => { do laPrepareShaders([kinds[i++]], cam); while (i < kinds.length && L.length - had < (calm ? most : 6) && performance.now() - t0 < slice); });
          await frame();
          if (calm && L.length > had) for (let j = 0; j < 60 && !shaderWarmLink(slice); j++) await frame();
          // (while the world is seen there is time, he walks for a while: two frames of peace after each new one)
          if (seen && calm && !parallel && L.length > had) { await frame(); await frame(); }
        }
        // (what draws their shadows: a few kinds for all of them, js/shaderwarm.js)
        if (typeof shaderWarmDepth === 'function') for (let i = 0; i < objects.length;) {
          const had = L.length;
          around(() => { do shaderWarmDepth(objects.slice(i, i += 50), cam); while (i < objects.length && L.length === had); });
          if (L.length > had) for (let j = 0; j < 60; j++) { await frame(); if (shaderWarmLink(slice)) break; }
        }
        // (every program not used yet, not just each material's own: a see-through one drawn in two passes has two)
        for (const until = performance.now() + 8000; !shaderWarmLink(slice) && performance.now() < until;) await frame();
      } finally { if (!seen) shaderWarm.away--; }
    }
// LA drawn for the first time, a few things a frame, behind the black (the camera is on LA's layer; a thing not on it
// yet is not drawn). At the end everything is on the layer, whatever happened.
async function laFirstDraw() {
      if (!laCanWarm()) { laTrip.dark = false; return; }
      const held = [], cam = camera.clone();
      const hold = () => { const from = held.length; scene.traverse(o => { if (laDrawn(o) && o.layers.isEnabled(LA_LAYER)) { o.layers.disable(LA_LAYER); held.push(o); } }); return held.slice(from); };
      hold();
      // (what comes in meanwhile, a person's model, is not drawn before its shader is there either: the camera draws nothing until then)
      cam.layers.set(LA_LAYER);
      cam.updateMatrixWorld();
      camera.layers.set(LA_HOLD_LAYER);
      laTrip.warming = true;
      shaderWarm.away++;
      let done = 0, last = [];
      const shown = new Set(), insideOf = o => { for (let p = o.parent; p; p = p.parent) if (p.userData.laInterior) return p; return null; };
      try {
        const frame = async () => { await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); };
        // (the drawn surfaces are fitted to the shapes first: a shape fitted later would go to the graphics card twice)
        for (const until = performance.now() + 6000; typeof surfaceFitWaits === 'function' && surfaceFitWaits() && performance.now() < until;) await frame();
        // (the things that are alike: their copies' shaders are made with the rest, js/twins.js)
        if (typeof twinsAhead === 'function') { await twinsAhead(frame, LA_SLICE_MS); if (twins.root) twins.root.children.forEach(o => { o.layers.disable(LA_LAYER); held.push(o); }); }
        // (for the lamps the picture will have, the train's too; more of them meanwhile: once again for those)
        const lamps = () => (typeof steadyLights !== 'undefined' ? steadyLights.want.point + ',' + steadyLights.want.spot : '');
        for (let round = 0, was; round < 3; round++) {
          laHoldLights(cam); was = lamps();
          await laPrepareInFrames(held, cam, LA_SLICE_MS, fn => { laHoldLights(cam); return fn(); });
          for (let late = hold(), n = 0; late.length && n < 3; late = hold(), n++) await laPrepareInFrames(late, cam, LA_SLICE_MS, fn => { laHoldLights(cam); return fn(); });
          laHoldLights(cam);
          if (lamps() !== was) continue;
          if (typeof steadyLights !== 'undefined') steadyLights.made = { ...steadyLights.want };   // (all of LA is made for them: not again once he sees it)
          break;
        }
        // The files still on their way (a slow line): LA is not shown before they are there, 12 s after it began at the latest; what comes
        // later, or never, shows its plain colour until then (js/picturestandins.js)
        if (typeof picturesOnTheirWay === 'function') {
          const mats = new Set(), pics = new Set(); held.forEach(o => laMaterialsOf(o).forEach(m => mats.add(m)));
          mats.forEach(m => picturesOnTheirWay(m, pics));
          while ([...pics].some(pictureOnItsWay) && performance.now() - laTrip.enterAt < 12000) await frame();
          laPicturesHeld = null;
        }
        // Then their pictures, every one a material uses, a few milliseconds a frame
        held.forEach(o => laMaterialsOf(o).forEach(shaderWarmTexturesOf));
        while (shaderWarmPictures.queue.length || shaderWarmArrived.length) { shaderWarmSend(LA_SLICE_MS); await frame(); }
        // And their shapes, the same way: the first drawing sent up to 208 in one frame
        if (typeof shaderWarmShapeOf === 'function') {
          held.forEach(o => { if (o.isMesh) shaderWarmShapeOf(o); });
          while (!shaderWarmShapeSend(LA_SLICE_MS, LA_SHAPES_A_FRAME, 4 << 20)) await frame();
        }
        hold();
        camera.layers.set(LA_LAYER);
        laCountLamps();
        // (a frame with nothing new in it, to tell what the new things cost)
        const at = performance.now();
        let per = 120;
        await keloNextFrame();
        const idle = performance.now() - at;
        while (done < held.length) {
          const t0 = performance.now(), batch = [];
          shown.forEach(g => { g.visible = false; });
          shown.clear();
          while (done < held.length && batch.length < per && performance.now() - t0 < LA_SLICE_MS) {
            const o = held[done++];
            o.layers.enable(LA_LAYER);
            // (drawn this once wherever the camera looks, so that its shape is on the card before he walks up to it)
            // (a shop's inside too, which is shown only close by)
            if (o.frustumCulled) { o.frustumCulled = false; batch.push(o); }
            const inside = insideOf(o);
            if (inside && !inside.visible) { inside.visible = true; shown.add(inside); }
          }
          const drew = renderer.info.render.frame;
          for (let k = 0; k < 6 && renderer.info.render.frame === drew; k++) await keloNextFrame();
          last.forEach(o => { o.frustumCulled = true; });
          last = batch;
          const ms = performance.now() - t0;
          per = ms > idle + 30 ? Math.max(120, per >> 1) : Math.min(600, per * 2);
          if (laTrip.abort) throw new Error('aborted');
        }
        await keloNextFrame();
      } finally {
        laTrip.warming = laTrip.dark = false;
        if (camera.layers.mask === 1 << LA_HOLD_LAYER) camera.layers.set(LA_LAYER);
        shaderWarm.away--;
        shown.forEach(g => { g.visible = false; });   // (js/lashops.js shows the near ones again)
        last.forEach(o => { o.frustumCulled = true; });
        for (; done < held.length; done++) held[done].layers.enable(LA_LAYER);
      }
    }
// Home drawn again: its shaders for the lights there are now, behind the black, before the camera sees any of it
async function laHomeFirstDraw() {
      if (!laCanWarm()) { if (typeof camera !== 'undefined' && camera && !laTrip.inLA) camera.layers.set(0); return; }
      const cam = camera.clone(), list = [];
      cam.layers.set(0);
      cam.updateMatrixWorld();
      camera.layers.set(LA_HOLD_LAYER);
      laTrip.building = true;
      try {
        scene.traverseVisible(o => { if (laDrawn(o) && o.layers.isEnabled(0)) list.push(o); });
        // (and what is hidden just now but was drawn before: the oil corner's joined things came back with four shaders in one frame, 133 ms)
        const shown = new Set(list);
        scene.traverse(o => { if (laDrawn(o) && o.layers.isEnabled(0) && !shown.has(o) && laMaterialsOf(o).some(m => renderer.properties.get(m).currentProgram)) list.push(o); });
        // (a lamp that came on meanwhile: what was made before it is made for the new count too)
        const lamps = () => (typeof steadyLights !== 'undefined' ? steadyLights.want.point + ',' + steadyLights.want.spot : '');
        for (let round = 0, was; round < 3; round++) {
          laHoldLights(cam); was = lamps();
          await laPrepareInFrames(list, cam, LA_SLICE_MS, fn => { laHoldLights(cam); return fn(); });
          laHoldLights(cam);
          if (lamps() === was) break;
        }
      } finally { laTrip.building = false; if (!laTrip.inLA) { camera.layers.set(0); laCountLamps(); } }
    }
// (the steady light count, js/shaderwarm.js, as it is for a frame drawn by this camera)
function laHoldLights(cam, inPlay = false) { if (typeof steadyLightsFrame === 'function') try { steadyLightsFrame(cam, inPlay); } catch (e) {} }
// The train's lights are more lamps than home has had on, and every lit shader counts the lamps: the first train of the
// day made all of home's shaders rebuild in the frame it appeared. They are prepared while he walks to the station.
async function laPrepareForTrain(train) {
      if (!laCanWarm() || typeof steadyLights === 'undefined' || !steadyLights.group) return;
      let lamps = 0;
      train.group.traverse(o => { if (o.isPointLight) lamps++; });
      let on = 0;
      steadyLights.known.forEach(l => { if (l.isPointLight && steadyLightsCounted(l, camera)) on++; });
      const list = [];
      train.group.traverse(o => { if (laDrawn(o)) list.push(o); });
      if (on + lamps > steadyLights.want.point) scene.traverseVisible(o => { if (laDrawn(o) && o.layers.isEnabled(0)) list.push(o); });
      await laPrepareInFrames(list, camera, LA_SLICE_SEEN_MS, fn => {
        // (the train is in the scene only while the shaders are asked for; nothing is drawn meanwhile)
        const want = { ...steadyLights.want }, grown = steadyLights.grown, loose = !train.group.parent;
        if (loose) scene.add(train.group);
        try { laHoldLights(camera); return fn(); } finally {
          if (loose) scene.remove(train.group);
          Object.assign(steadyLights.want, want); steadyLights.grown = grown;
          laHoldLights(camera);
        }
      });
    }

let laWorld = null;   // { group, floors, station, ground(x,z), ... } (js/lamap.js)
function laSceneEnter() {
      laViewWorld(null);
      if (laTrip.inLA) return laWorld;
      laTransitionFlash(450);
      if (!laWorld) {
        const t0 = performance.now();
        laWorld = typeof laBuildWorld === 'function' ? laBuildWorld() : null;
        if (laWorld) laWorldIntoScene(laWorld);
        laTrip.buildMs = Math.round(performance.now() - t0);
      }
      laTrip.inLA = true;
      if (laWorld && typeof solid !== 'undefined') laWorld.solidFrom = Math.max(1, solid.pass);   // (js/lacity.js laWalkFree: the index knows LA two rounds from here)
      laShowLayers(true);
      laSetBounds(true);
      return laWorld;
    }
function laSceneExit() {
      laViewWorld(null);
      if (!laTrip.inLA && !laWorld) return;
      laTransitionFlash(450);
      laTrip.inLA = false;
      laShowLayers(false);
      laSetBounds(false);
      if (laWorld) {
        if (typeof laWorldDispose === 'function') laWorldDispose(laWorld);
        else { scene.remove(laWorld.group); laWorld.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
        laWorld = null;
      }
    }

// The viewer (the Places list, js/explore.js) may look at the other world from where he is: at a home place while he
// is in LA (the camera draws home's layer, the limits are home's), or at an LA place while he is at home (LA is built
// to be looked at, still: its cars and people don't move, and it is thrown away again when the view comes back to
// him). Nothing of his own moves. which: 'home', 'la', or null (back to the world he is in).
const laView = { world: null, builtForView: false };
function laViewWorld(which) {
      const here = laTrip.inLA ? 'la' : 'home';
      const want = which && which !== here ? which : null;
      if (want === laView.world) return true;
      // undo the last view
      if (laView.world === 'home' && laTrip.inLA) { laShowLayers(true); laSetBounds(true); }
      if (laView.world === 'la' && !laTrip.inLA) {
        laShowLayers(false); laSetBounds(false);
        if (laView.builtForView && laWorld) {
          if (typeof laWorldDispose === 'function') laWorldDispose(laWorld);
          else scene.remove(laWorld.group);
          laWorld = null;
        }
        laView.builtForView = false;
      }
      laView.world = null;
      if (!want) return true;
      if (want === 'home') { laShowLayers(false); laSetBounds(false); laView.world = 'home'; return true; }
      if (laTrip.building) return false;   // (the trip is building it: he is about to be there)
      // an LA place from home: LA built for the look (only with the expansion owned)
      if (typeof laUnlocked === 'function' && !laUnlocked()) return false;
      if (!laWorld) {
        laWorld = typeof laBuildWorld === 'function' ? laBuildWorld() : null;
        if (!laWorld) return false;
        laWorldIntoScene(laWorld);
        laView.builtForView = true;
      }
      laShowLayers(true); laSetBounds(true);
      laView.world = 'la';
      return true;
    }

// The player looks round by hand (Explore) while he goes from one world to the other: the lens stayed where it was, over
// the empty edge of the map he has just come to. Behind the black it is put at the station he arrives at, turned as it was.
function laExploreAt(p, y) {
      if (state.cameraMode !== 'explore' || typeof exploreCam === 'undefined' || !exploreCam || !exploreCam.goal) return;
      exploreCam.fly = null;
      for (const c of [exploreCam.cur, exploreCam.goal]) if (c && c.target) { c.target.set(p.x, y + 1.5, p.z); c.dist = Math.min(40, Math.max(16, c.dist)); c.pitch = Math.max(0.35, c.pitch); }
    }
// The explore view's limits take in LA while he is there
let laBoundsSaved = null;
function laSetBounds(on) {
      if (typeof EXPLORE_BOUNDS === 'undefined') return;
      if (on && !laBoundsSaved && laWorld && laWorld.bounds) {
        laBoundsSaved = { ...EXPLORE_BOUNDS };
        Object.assign(EXPLORE_BOUNDS, laWorld.bounds);
      } else if (!on && laBoundsSaved) {
        Object.assign(EXPLORE_BOUNDS, laBoundsSaved);
        laBoundsSaved = null;
      }
    }
function laInLaArea(x, z) {
      return x > LA_ORIGIN.x - 2000;
    }

// --- The whole trip there --------------------------------------------------------------------------
async function laTripStart(reason = 'Off to LA') {
      if (!laUnlocked() || laTrip.busy || laTrip.phase !== 'home') return false;
      if (state.isSleeping || state.riding || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      // Never on top of a home activity (a bike practice, a build, the post): callers queue the trip with doWhenFree
      // or try again later, so the activity can't carry on into the trip
      if (typeof keloIsFree === 'function' && !keloIsFree()) return false;
      if (!laHomeStation()) { console.warn('LA: no home station on this map, no trip'); return false; }
      if (typeof gloveHomeNeeded === 'function' && gloveHomeNeeded()) {
        await gloveHomeFirst();
        if (laTrip.busy || laTrip.phase !== 'home' || (typeof keloIsFree === 'function' && !keloIsFree())) return false;
      }
      laTrip.busy = true;
      laTrip.abort = false;
      laTrip.reason = reason;
      laTrip.began = Date.now();
      state.isBusy = true;
      laState().resume = { at: Date.now(), reason, wantActivity: (typeof window !== 'undefined' && window._laWantActivity) || null };
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      let ok = false;
      try {
        if (typeof laPicturesAhead === 'function') laPicturesAhead();
        laSetPhase('to-station');
        state.moodTitle = 'Going to the station';
        state.moodEmoji = '🚉';
        state.speechBubble = 'I\'m taking the train to LA!';
        const st = laHomeStation();
        laTrip.station = st;
        const line = laHomeLine(st);
        laTrip.homePath = line.path; laTrip.homeStopS = line.stopS;
        const walking = laWalkTo(st.entrance);
        walking.catch(() => {});   // (broken off while the train is made: said below, once)
        // (the train is made now, a few ms a frame while he walks, and drawn when it comes; its lights are prepared for on the way)
        if (!document.hidden) { await keloNextFrame(); await keloNextFrame(); if (laTrip.abort) throw new Error('aborted'); }   // (not in the frame he sets off in: his way is looked for in that one)
        if (typeof laTrainInsideLoad === 'function') await laTrainInsideLoad();   // (its inside's model; here already as a rule)
        laTrip.train = await laInFrames(laBuildTrainSteps(), LA_SLICE_SEEN_MS);
        const trainReady = laPrepareForTrain(laTrip.train).catch(e => { if (String(e && e.message) !== 'aborted') console.warn('LA train', e); });
        // (the station's own shapes and the train's go to the graphics card on the way too, a few a frame: js/shaderwarm.js)
        if (typeof shaderWarmShapesAt === 'function') {
          shaderWarmShapesAt(new THREE.Vector3(st.entrance.x, st.platformY, st.entrance.z), 60);
          laTrip.train.group.traverse(o => { if (o.isMesh) shaderWarmShapeOf(o, true); });
        }
        const reached = await walking;
        if (reached && typeof snowGearOffFirst === 'function') await snowGearOffFirst();   // (his snowshoes stay by the station: js/snowgear.js)
        if (laTrip.abort) throw new Error('aborted');
        if (!reached) throw new Error('could not reach the station');
        // From the entrance the trip walks him (up the ramp, along the platform)
        laTrip.walkRoot = new THREE.Group();
        laTrip.walkRoot.name = 'la-walk-home';
        if (st.floors) laTrip.walkRoot.add(st.floors);
        scene.add(laTrip.walkRoot);
        laTakeOver({ key: 'la-home-station', name: 'Station', group: laTrip.walkRoot, w: 6, d: 60, camDist: 10, cutFlat: 4, floorY: st.platformY }, { x: st.entrance.x, z: st.entrance.z });
        const py = st.platformY;
        if (st.ramp) await laWalk(st.ramp.map((p, i) => ({ x: p.x, z: p.z, y: p.y !== undefined ? p.y : i === st.ramp.length - 1 ? py : getIslandGroundHeight(p.x, p.z) })));   // (steps carry their own y)
        // The ticket machine
        laSetPhase('ticket');
        state.moodTitle = 'Buying a ticket';
        await laBuyTicket(st.ticketMachine, py, 'LA');
        laTrip.ticketMachine = { tm: st.ticketMachine, to: 'LA' };
        // Wait on the platform
        laSetPhase('waiting');
        state.moodTitle = 'Waiting for the train';
        await laWalk([{ x: st.waitSpot.x, z: st.waitSpot.z, y: py }]);
        // The train comes out of the tunnel and runs in (its far cab leading), stopping at the platform
        await trainReady;
        if (laTrip.abort) throw new Error('aborted');
        laTrip.walkRoot.add(laTrip.train.group);
        laTrainLights(laTrip.train, -1);
        const path = laTrip.homePath, stopS = laTrip.homeStopS, from = Math.min(path.len, stopS + 260);
        laTrainPlace(laTrip.train, path, from);
        laFace(laTrainFaceYaw(st.waitSpot));
        const focus = () => laTrip.train.cars[0].group.position;
        if (typeof setKeloFocus === 'function') setKeloFocus(focus);
        state.speechBubble = 'Here it comes.';
        await laRun(path, from, stopS, 'stop');
        const side = laPlatformSide(laTrip.train, st.waitSpot);
        await laWait(600);
        // Doors open; on he gets
        laSetPhase('boarding');
        await laDoors(side, true);
        if (typeof clearKeloFocus === 'function') clearKeloFocus(focus);
        await laBoard(py, side);
        await laWait(500);
        await laDoors(side, false);
        // Away: home life waits until he is back
        laSetPhase('riding-out');
        laState().trips++;
        laState().lastTripAt = Date.now();
        state.moodTitle = 'On the train to LA';
        state.moodEmoji = '🚆';
        state.speechBubble = 'Next stop, Los Angeles.';
        laTrainLights(laTrip.train, 1);
        let faded = false;
        const mouthS = laHomeMouthS(path) - LA_TRAIN_SPEED * 0.8;   // (black takes 0.7 s to come)
        await laRun(path, stopS, path.len + 40, 'go', (k, s) => {
          if (!faded && s > mouthS) { faded = true; laFade(true, 'In the tunnel…'); }
        });
        if (!faded) await laFade(true, 'In the tunnel…');
        // Black: the home world is hidden and LA is built
        laSetPhase('tunnel-out');
        await laWait(400);
        if (laTrip.walkRoot.parent) scene.remove(laTrip.walkRoot);
        const W = await laSceneEnterFrames();
        if (!W) throw new Error('LA did not build');
        await laArriveLA(W);
        ok = true;
        return true;
      } catch (e) {
        if (String(e && e.message) !== 'aborted') console.warn('LA trip', e);
        laTripAbortHome(true);
        return false;
      } finally {
        laTrip.busy = laTrip.dark = false;
        if (!ok && laTrip.phase === 'home') state.isBusy = false;
        if (typeof renderAllUI === 'function') try { renderAllUI(); } catch (e) {}
      }
    }

// The way to face a platform point's track (he looks at the train coming in)
function laTrainFaceYaw(at) {
      const st = laTrip.station;
      return Math.atan2(st.stop.x - at.x, st.stop.z - at.z);
    }

// At the ticket machine: walk up, reach for the screen, pay, the ticket comes out and he takes it
async function laBuyTicket(tm, y, to) {
      // (the home map's own machine: its stand spot if it gives one, else worked out from where it is)
      const f = tm.rotY || 0;
      if (!tm.stand) tm.stand = { x: tm.x + Math.sin(f) * 0.85, z: tm.z + Math.cos(f) * 0.85, faceY: f + Math.PI };
      if (tm.stand.faceY === undefined) tm.stand.faceY = Number.isFinite(tm.stand.rotY) ? tm.stand.rotY : Math.atan2(tm.x - tm.stand.x, tm.z - tm.stand.z);
      if (!tm.screen) tm.screen = { x: tm.x + Math.sin(f) * 0.34, y: y + 1.5, z: tm.z + Math.cos(f) * 0.34 };
      if (!tm.slot) tm.slot = { x: tm.x + Math.sin(f) * 0.36, y: y + 1.08, z: tm.z + Math.cos(f) * 0.36 };
      await laWalk([{ x: tm.stand.x, z: tm.stand.z, y }]);
      laFace(tm.stand.faceY);
      const scr = new THREE.Vector3(tm.screen.x, tm.screen.y, tm.screen.z), slot = new THREE.Vector3(tm.slot.x, tm.slot.y, tm.slot.z);
      const reachScr = () => ({ l: null, r: scr });
      await laStepNear(scr, 0.6);   // (from where he had read it his hand stayed 46 cm short)
      if (typeof setKeloFocus === 'function') setKeloFocus(() => scr);
      if (typeof setKeloReach === 'function') setKeloReach(reachScr);
      state.speechBubble = `One ticket to ${to}, please.`;
      await laWait(1600);
      // the screen: a free pass, $0.00 (nothing is taken from his balance)
      laCaption(`Ticket machine: ${to === 'LA' ? 'Valley → LA' : 'LA → Valley'} · Free pass · $0.00 · printing…`, 1800);
      laState().fares++;
      const reachSlot = () => ({ l: null, r: slot });
      if (typeof setKeloReach === 'function') setKeloReach(reachSlot);
      await laWait(1100);
      if (typeof clearKeloReach === 'function') { clearKeloReach(reachScr); clearKeloReach(reachSlot); }
      if (typeof clearKeloFocus === 'function') clearKeloFocus();
      { const t = laTicketMesh(); t.userData.popOk = 'printed: out of the slot'; await laTake(t, slot); }
      laTrip.ticket = { to, at: Date.now() };
      state.speechBubble = `My free pass to ${to}. Got it!`;
      await laWait(700);
    }

// Home's tunnel is only a dark mouth in the hill: past it the hill's own ground lies in the car. So it is black while any of
// his car is in there. How far along the line the train's front is when his car's nose is at the mouth (its line ends 40 inside)
const LA_HOME_BORE = 40;
function laHomeMouthS(path) { return path.len - LA_HOME_BORE + (laTrip.seat ? laTrip.seat.car : 0) * (LA_CAR.len + LA_CAR.gap); }
// Out of the tunnel at LA, into LA Station, off the train, out to the plaza
async function laArriveLA(W) {
      const L = W.station, path = W.line;
      // the train is in the LA tunnel; the camera waits beside the line
      laTrip.walkRoot = new THREE.Group();
      laTrip.walkRoot.name = 'la-walk-la';
      laTrip.walkRoot.add(laTrip.train.group);
      laTrip.walkRoot.add(W.floors);
      laOnLayers(laTrip.walkRoot);
      scene.add(laTrip.walkRoot);
      indoorTrip.site = { key: 'la-station', name: 'LA Station', group: laTrip.walkRoot, w: 20, d: 60, camDist: 12, cutFlat: 4, floorY: L.platformY };
      indoorTrip.door = null;
      laTrainLights(laTrip.train, 1);
      const startS = L.portalS !== undefined ? Math.max(0, L.portalS + 4) : 0;
      laTrainPlace(laTrip.train, path, startS);
      laSeatFollow();
      laTrip.camCur = null;
      laExploreAt(L.waitSpot, L.platformY);
      laKeloOnLayer();
      await laFirstDraw();
      if (laTrip.abort) throw new Error('aborted');
      // (the time it took to build and draw LA counts towards the black)
      if (laTrip.enterAt) laTrip.buildMs = Math.round(performance.now() - laTrip.enterAt);
      await laWait(Math.max(300, 1500 - (laTrip.buildMs || 0)));
      laFade(false, '');
      laTrip.stopAt = { path, s: L.stopS, spot: L.waitSpot, goes: L.toPlaza[0] };
      await laRun(path, startS, L.stopS, 'stop');
      const side = laPlatformSide(laTrip.train, L.waitSpot);
      laSetPhase('arriving-la');
      await laWait(500);
      await laDoors(side, true);
      // (the card still said "On the train to LA" all the way through the station and over the footbridge)
      state.moodTitle = 'Arriving in Los Angeles'; state.moodEmoji = '🌴';
      await laAlight(L.platformY, side);
      laDoorsAfterHim(side).catch(() => {});
      // the train stays in the station (its doors shut) until he goes home. Out to the street, or (half the
      // time) up to the footbridge and over it to the downtown plaza (js/labridge.js)
      const SB = laWorld.stationBridge;
      laTrip.overBridge = Boolean(SB && Math.random() < 0.5);
      if (laTrip.overBridge) {
        await laWalk(L.toPlaza.slice(0, 3).map(p => ({ x: p.x, z: p.z, y: p.y })));
        await laWalk(SB.down.map(p => ({ x: p.x + LA_ORIGIN.x, z: p.z + LA_ORIGIN.z, y: p.y })), 1.4);
      } else await laWalk(L.toPlaza.map(p => ({ x: p.x, z: p.z, y: p.y })));
      indoorTrip.door = null;
      laSetPhase('la');
      state.moodTitle = 'In Los Angeles';
      state.moodEmoji = '🌴';
      state.speechBubble = 'Los Angeles! Where first?';
      state.currentLocKey = 'custom'; state.customPlaceName = null;
      if (typeof laLife === 'function') laLife();
    }

// --- The whole trip home ---------------------------------------------------------------------------
async function laTripReturn() {
      if (laTrip.phase !== 'la' || laTrip.busy || !laWorld) return false;
      laTrip.busy = true;
      laTrip.abort = false;
      try {
        laSetPhase('leaving-la');
        // (on his way home: a reload from here on leaves him at home, js/latrip.js resume below)
        laState().resume = null;
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
        if (typeof laLifeStop !== 'function' || !(await laLifeStop())) {
          if (!laTrip.abort && laWorld && laTrip.phase === 'leaving-la') {
            laSetPhase('la');
            state.speechBubble = 'I couldn’t reach the station. I’ll try again later.';
            if (typeof laLife === 'function') laLife(true);
          }
          return false;
        }
        const W = laWorld, L = W.station;
        // (no train in the station yet: one is waiting on platform 1)
        if (!laTrip.train) {
          if (typeof laTrainInsideLoad === 'function') await laTrainInsideLoad();
          laTrip.train = laBuildTrain();
          laTrip.walkRoot.add(laTrip.train.group);
          laOnLayers(laTrip.train.group);
          laTrainPlace(laTrip.train, W.line, L.stopS);
        }
        state.moodTitle = 'Going home';
        state.speechBubble = 'Time to go home.';
        // (over the footbridge he is already in the hall)
        if (laTrip.inHall) laTrip.inHall = false;
        else await laWalk(L.fromPlaza.map(p => ({ x: p.x, z: p.z, y: p.y })));
        await laBuyTicket(L.ticketMachine, L.platformY, 'the Valley');
        laTrip.ticketMachine = { tm: L.ticketMachine, to: 'the Valley' };
        await laWalk([...L.toPlatform, { x: L.waitSpot.x, z: L.waitSpot.z, y: L.platformY }]);
        // the train is waiting; it leaves the way it came (back into the tunnel), its other cab leading
        const side = laPlatformSide(laTrip.train, L.waitSpot);
        laTrainLights(laTrip.train, -1);
        await laDoors(side, true);
        await laBoard(L.platformY, side);
        await laDoors(side, false);
        laSetPhase('riding-back');
        const portalS = L.portalS !== undefined ? L.portalS : 91.5;
        const endS = Math.max(4, portalS - 18);
        let faded = false;
        await laRun(W.line, L.stopS, endS, 'go', (k, s) => {
          if (!faded && s < portalS + 18) { faded = true; laFade(true, 'In the tunnel…'); }
        });
        if (!faded) await laFade(true, 'In the tunnel…');
        laSetPhase('tunnel-back');
        // the train leaves LA's world; LA is thrown away and home is drawn again
        laTrip.walkRoot.remove(laTrip.train.group);
        scene.remove(laTrip.walkRoot);
        await laSceneExitFrames();
        await laArriveHome();
        return true;
      } catch (e) {
        console.warn('LA trip home', e);
        laTripAbortHome(true);
        return false;
      } finally {
        laTrip.busy = false;
      }
    }

async function laArriveHome() {
      const st = laHomeStation();
      // (no home station after all, e.g. a different map: straight home without the train)
      if (!st) { laTripAbortHome(true); return; }
      laTrip.station = st;
      const line = laHomeLine(st);
      laTrip.homePath = line.path; laTrip.homeStopS = line.stopS;
      laTrip.walkRoot = new THREE.Group();
      laTrip.walkRoot.name = 'la-walk-home';
      if (st.floors) laTrip.walkRoot.add(st.floors);
      laTrip.walkRoot.add(laTrip.train.group);
      scene.add(laTrip.walkRoot);
      indoorTrip.site = { key: 'la-home-station', name: 'Station', group: laTrip.walkRoot, w: 6, d: 60, camDist: 10, cutFlat: 4, floorY: st.platformY };
      indoorTrip.door = { x: st.entrance.x, z: st.entrance.z };
      const path = line.path, from = laHomeMouthS(path) - 1;   // (out of the black as his car comes out of the hill)
      laTrainLights(laTrip.train, -1);
      laTrainPlace(laTrip.train, path, from);
      laSeatFollow();
      laTrip.camCur = null;
      laExploreAt(st.waitSpot, st.platformY);
      const t0 = performance.now();
      await laHomeFirstDraw();
      await laWait(Math.max(300, 1200 - (performance.now() - t0)));
      laFade(false, '');
      laSetPhase('arriving');
      laTrip.stopAt = { path, s: line.stopS, spot: st.waitSpot, goes: st.ramp ? st.ramp[st.ramp.length - 1] : st.entrance };
      await laRun(path, from, line.stopS, 'stop');
      const side = laPlatformSide(laTrip.train, st.waitSpot);
      await laWait(400);
      await laDoors(side, true);
      await laAlight(st.platformY, side);
      const shut = laDoorsAfterHim(side);
      // He is home: what he bought comes with him
      laUnpackBag();
      // The train goes back into the tunnel while he walks off the platform
      laTrainLights(laTrip.train, 1);
      const leave = shut.then(() => laRun(path, line.stopS, path.len + 40, 'go'));
      const back = st.ramp ? st.ramp.slice().reverse() : [];
      const gy = getIslandGroundHeight(st.entrance.x, st.entrance.z);
      await laWalk([...back.map((p, i) => ({ x: p.x, z: p.z, y: p.y !== undefined ? p.y : i === back.length - 1 ? gy + 0.2 : getIslandGroundHeight(p.x, p.z) })), { x: st.entrance.x, z: st.entrance.z, y: gy }]);
      laFinishHome(st.entrance);
      leave.then(() => laClearTrain());
    }

function laClearTrain() {
      if (laTrip.train) { laDisposeTrain(laTrip.train); laTrip.train = null; }
      if (laTrip.walkRoot && laTrip.walkRoot.parent) laTrip.walkRoot.parent.remove(laTrip.walkRoot);
      laTrip.walkRoot = null;
    }

function laFinishHome(at) {
      laTrip.seat = null;
      laGait.hurry = false;
      laTrip.cam = laTrip.rideCur = laTrip.camAt = null;
      laRelease(at);
      laSetPhase('home');
      state.isBusy = false;
      laState().resume = null;
      state.moodTitle = 'Back home';
      state.moodEmoji = '🏡';
      state.speechBubble = 'Home again.';
      laTellHeldNews();
      if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }

// Straight home at once: LA hidden and thrown away, the train gone, him at the home station's door.
// (switched off mid-trip, an error, or a reload)
function laTripAbortHome(quiet) {
      laTrip.abort = true;
      laTrip.overBridge = false;   // (an arrival over the footbridge cut short: nowhere to start from)
      laGait.hurry = false;
      laState().resume = null;
      if (typeof laSurfer !== 'undefined' && laSurfer.on) laSurferOff();   // (out on the waves: js/lasurfer.js)
      if (typeof laSurfMark !== 'undefined') laSurfMarkOff();
      try { if (typeof laLifeStop === 'function') laLifeStop(); } catch (e) {}
      try { laSceneExit(); } catch (e) {}
      if (typeof camera !== 'undefined' && camera && camera.layers && camera.layers.isEnabled(LA_HOLD_LAYER)) camera.layers.set(0);   // (called off while the camera was held blank)
      const st = laTrip.station || (laUnlocked() ? laHomeStation() : null);
      laTrip.seat = null;
      laTrip.cam = laTrip.rideCur = laTrip.camAt = null;
      laTrip.room = null;
      laTrip.shot = null;
      laFade(false, '');
      laUnpackBag();
      if (laTrip.train) { laDisposeTrain(laTrip.train); laTrip.train = null; }
      if (laTrip.walkRoot && laTrip.walkRoot.parent) laTrip.walkRoot.parent.remove(laTrip.walkRoot);
      laTrip.walkRoot = null;
      if (indoorTrip.active && indoorTrip.site && /^la-/.test(indoorTrip.site.key)) laRelease(st ? st.entrance : null);
      if (typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.laTicket) setCarriedObject(null, 0, { stow: true });
      const was = laTrip.phase;
      laSetPhase('home');
      state.isBusy = false;
      if (!quiet && was !== 'home') state.speechBubble = 'Back home.';
      laTellHeldNews();
    }

// What he bought in LA: carried home and put with his other things
function laUnpackBag() {
      const L = laState();
      const bag = L.bag.splice(0);
      bag.forEach(it => {
        try {
          // (too big to carry home, js/lashops.js laLeaveForPost: a parcel at the Post Office; with no room there, another time)
          if (it.parcel && typeof postMail === 'function') {
            if (!postMail({ kind: 'request', full: true, from: it.shop || 'a shop in LA', name: it.name, category: it.category || (it.kind === 'toy' ? 'toy' : 'other'), emoji: '📦', bought: true, note: 'Bought and paid for in the shop, too big to carry: sent on by the shop.' })) L.bag.push(it);
            return;
          }
          if (typeof laDeliverPurchase === 'function') laDeliverPurchase(it);
          else if (Array.isArray(state.unstoredItems)) { state.toolInventory.push(it.name); state.unstoredItems.push(it.name); }
        } catch (e) { console.warn('LA purchase home', e); }
      });
      if (bag.length && typeof savePersistentBrainState === 'function') savePersistentBrainState();
    }

// For tests and the owner's checks only: straight to LA Station's street door, no train (the LA world is
// built, home hidden, his life in LA starts). laTripAbortHome() brings him back.
function laTripTeleport() {
      if (!laUnlocked() || laTrip.phase !== 'home' || laTrip.busy || !laHomeStation()) return false;
      // Same rule as a real trip: never on top of a home activity (a bike practice would carry on into LA)
      if (state.isSleeping || state.riding || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return false;
      if (typeof keloIsFree === 'function' && !keloIsFree()) return false;
      laTrip.overBridge = false;   // (he starts at the station's door)
      const W = laSceneEnter();
      if (!W) return false;
      laTrip.station = laHomeStation();
      const st = W.station.street;
      laTrip.walkRoot = new THREE.Group();
      laTrip.walkRoot.name = 'la-walk-la';
      laTrip.walkRoot.add(W.floors);
      scene.add(laTrip.walkRoot);
      state.botPos = { x: st.x, z: st.z };
      state.botAltitudeY = st.y;
      laTakeOver({ key: 'la-station', name: 'LA Station', group: laTrip.walkRoot, w: 20, d: 60, camDist: 12, cutFlat: 4, floorY: st.y }, null);
      indoorTrip.pos.y = st.y;
      laSetPhase('la');
      state.isBusy = true;
      state.moodTitle = 'In Los Angeles';
      state.moodEmoji = '🌴';
      state.speechBubble = 'Los Angeles! Where first?';
      state.currentLocKey = 'custom'; state.customPlaceName = null;
      laCamCut({ x: st.x - 8, y: st.y + 7, z: st.z + 10 }, { x: st.x, y: st.y + 1.2, z: st.z });
      laKeloOnLayer();
      if (typeof laLife === 'function') laLife();
      return true;
    }

// The train on the home line (for crossing lights): null when it isn't there
function laTrainOnLine() {
      const t = laTrip.train;
      if (!t || laTrip.inLA || !t.path || t.path !== laTrip.homePath) return null;
      const p = laPathAt(t.path, t.s);
      return { s: t.s, x: p.x, z: p.z, dir: laTrip.phase === 'riding-out' ? 1 : -1 };
    }

// --- Hooks into the game -----------------------------------------------------------------------------
// The trip's camera on the train comes before the explore view; in LA the explore view knows LA's
// ground; the Storehouse/Museum cutaway camera stays out of the trip
function laInstallHooks() {
      if (typeof exploreCameraUpdate === 'function') {
        const orig = exploreCameraUpdate;
        exploreCameraUpdate = function () {
          if (laTrip.cam || laTrip.room || laTrip.shot || laTrip.kuber) {
            const now = performance.now(), dt = laTrip.camLast && laTrip.camHad ? Math.min(0.2, (now - laTrip.camLast) / 1000) : 1 / 60;   // (it had not the view in the frame before: its first step is one frame long. By its clock from the ride before the lens leapt 3 to 4.6 u as each Kuber set off)
            laTrip.camLast = now;
            // (what his own view had faded comes back while another has the camera: two walls of the sound stage stayed see-through for a whole shoot)
            if (laCamFrame(dt)) { laTrip.camHad = true; if (typeof fcamFadeRest === 'function') fcamFadeRest(dt); return true; }
          }
          // (his own view goes on from where the trip's left the lens. It went on from where it had itself been last, the kerb he got into the Kuber at:
          // for two seconds of getting out neither he nor the cab was in the picture, BUG-687)
          if (laTrip.camHad) {
            laTrip.camHad = false; laTrip.camCur = null;
            if (state.cameraMode === 'follow' && exploreCam.ready) { exploreSyncFromCamera(); exploreCam.goalWas = null; if (typeof fcamLetGo === 'function') fcamLetGo(); }
          }
          return orig.apply(this, arguments);
        };
      }
      if (typeof basementCamClaims === 'function') {
        const orig = basementCamClaims;
        basementCamClaims = function () {
          if (indoorTrip.active && indoorTrip.site && /^la-/.test(indoorTrip.site.key)) return false;
          return orig.apply(this, arguments);
        };
      }
      if (typeof exploreGroundAt === 'function') {
        const orig = exploreGroundAt;
        exploreGroundAt = function (x, z) {
          // (LA looked at from home, js/latrip.js laViewWorld, too: the camera frames LA's ground, not the home map's)
          if ((laTrip.inLA || laView.world === 'la') && laWorld && laInLaArea(x, z)) return laWorld.ground(x, z);
          return orig.apply(this, arguments);
        };
      }
      if (typeof getIslandGroundHeight === 'function') {
        const orig = getIslandGroundHeight;
        getIslandGroundHeight = function (x, z) {
          if (laTrip.inLA && laWorld && laInLaArea(x, z)) return laWorld.ground(x, z);
          return orig.apply(this, arguments);
        };
      }
      // A save made on the train or in LA: he is saved at the home station's door (his bag is unpacked
      // when the save loads), so a reload always wakes him at home
      if (typeof indoorTripSaveSpot === 'function') {
        const orig = indoorTripSaveSpot;
        indoorTripSaveSpot = function () {
          if (laTrip.busy || laIsAway() || laTrip.inLA) {
            const st = laTrip.station || (laUnlocked() ? laHomeStation() : null);
            if (st && st.entrance) return { x: st.entrance.x, z: st.entrance.z };
            return { x: -9.5, z: -4.6 };
          }
          return orig.apply(this, arguments);
        };
      }
      // home-only news (discoveries, dreams, the farm) waits while he is away: no toasts about home in LA
      if (typeof showToast === 'function') {
        const orig = showToast;
        showToast = function (msg) { if (laIsAway() && !laToastOk) { laToastHeld.push(msg); if (laToastHeld.length > 6) laToastHeld.shift(); return; } return orig.apply(this, arguments); };
      }
      // where he is, in the diary and the panels
      if (typeof currentPlaceLabel === 'function') {
        const orig = currentPlaceLabel;
        currentPlaceLabel = function () {
          if (laTrip.inLA) { const W = laWorld, at = typeof laLifeNow !== 'undefined' && W && W.places && W.places[laLifeNow.at]; return at ? `${at.name}, Los Angeles` : 'Los Angeles'; }
          if (laIsAway()) return 'the train to LA';
          return orig.apply(this, arguments);
        };
      }
      if (typeof getAnalyticalGroundHeight === 'function') {
        const orig = getAnalyticalGroundHeight;
        getAnalyticalGroundHeight = function (x, z) {
          if (laTrip.inLA && laWorld && laInLaArea(x, z)) return laWorld.ground(x, z);
          return orig.apply(this, arguments);
        };
      }
      // Home life waits while he is away
      const pauseWhileAway = name => {
        if (typeof window[name] !== 'function') return;
        const orig = window[name];
        // (async ones hand back a settled promise, since callers chain .then/.catch on them)
        const isAsync = orig.constructor && orig.constructor.name === 'AsyncFunction';
        window[name] = function () { if (laIsAway() || laTrip.busy) return isAsync ? Promise.resolve(undefined) : undefined; return orig.apply(this, arguments); };
      };
      ['farmSimulate', 'pcSyncAll', 'agendaTick', 'goalsTick', 'runAutonomousLifeTick', 'runFamiliarRoutineTick', 'plantCareJobNow', 'runFreeQueue',
        'decideNextAction', 'directKeloToActivity', 'synthesizeUnboundedExperience', 'checkDeepWater', 'noticeNewPlaces', 'catchUpOnGrowth',
        // (home practice: a bike or kite session, whoever asks for it, never starts on the train or in LA)
        'practiseSkill', 'practiceHobby'].forEach(pauseWhileAway);
      // (the deep-water watcher runs on its own timer: on the train or in LA there is no lake under him)
      if (typeof waterDepthAt === 'function') {
        const orig = waterDepthAt;
        waterDepthAt = function () { if (laIsAway() || (laTrip.busy && indoorTrip.active)) return -1; return orig.apply(this, arguments); };
      }
      // and nothing else counts him free while the trip has him
      const laBusyTick = () => { if (laTrip.busy || laIsAway()) state.isBusy = true; };
      if (typeof perfEvery === 'function') perfEvery(400, laBusyTick); else setInterval(laBusyTick, 400);
      // the home routines that usually refresh the activity card are paused while he is away: keep it in step
      // with what he is doing (only when it shows something else)
      const laUiTick = () => {
        if (!(laTrip.busy || laIsAway()) || typeof renderAllUI !== 'function') return;
        const t = document.getElementById('bubbleMoodTitle'), sp = document.getElementById('bubbleSpeech');
        const want = typeof stripCoords === 'function' ? stripCoords(state.moodTitle || '') : (state.moodTitle || '');
        if ((t && t.textContent !== want) || (sp && state.speechBubble && !sp.textContent.includes(String(state.speechBubble).slice(0, 24)))) try { renderAllUI(); } catch (e) {}
      };
      if (typeof perfEvery === 'function') perfEvery(1000, laUiTick); else setInterval(laUiTick, 1000);
      // LA's moving things (the wheel, the coaster, the crowds...) move in the frame that draws them
      if (typeof keloEveryFrame === 'function') {
        let last = 0;
        keloEveryFrame(now => {
          const dt = last ? Math.min(0.25, (now - last) / 1000) : 1 / 60;
          last = now;
          if (!laTrip.inLA || !laWorld || !laWorld.ticks) return;
          laWorld.frameAt = now;
          laGaitStep(dt);
          for (const f of laWorld.ticks) { try { f(now / 1000, dt); } catch (e) { if (!f.failed) { f.failed = true; console.warn('LA tick', e); } } }
        });
      }
      // keep him on the LA layer as things are added to him (a carried thing, a new skin)
      const laLayerTick = () => { if (laTrip.inLA && !laTrip.warming) laKeloOnLayer(); };
      if (typeof perfEvery === 'function') perfEvery(500, laLayerTick); else setInterval(laLayerTick, 500);
    }

laOnReady(() => setTimeout(() => {
      try { laState(); laInstallHooks(); } catch (e) { console.warn('LA hooks', e); }
      // A save from partway through a trip: he is at the home station's door and what he bought is home
      try { if (laState().bag.length) laUnpackBag(); } catch (e) {}
      // (a save from a build without the rule above, or a crash: never leave him out in the LA area)
      try {
        if (state.botPos && state.botPos.x > LA_ORIGIN.x - 2000) {
          const st = laUnlocked() ? laHomeStation() : null, at = st && st.entrance ? st.entrance : { x: -9.5, z: -4.6 };
          state.botPos = { x: at.x, z: at.z }; state.targetPos = { ...state.botPos };
        }
      } catch (e) {}
      try {
        const res = laState().resume;
        // (LA's code came in because he is setting off right now: that note is this trip's own. Taken for an old one, he went to
        // LA a second time the moment he was home)
        if (res && laTrip.busy) { /* on his way */ } else if (laUnlocked() && res && res.at && Date.now() - res.at < 2 * 3600 * 1000) {
          // (once, when he is next free: he is often busy already by the time LA's code is in. The note goes as the trip
          // starts, or when it is too old, so that no later reload sends him off again)
          const forget = () => { const L = laState(); if (L.resume && L.resume.at === res.at) { L.resume = null; savePersistentBrainState(); } };
          doWhenFree(() => {
            forget();
            if (laTrip.phase !== 'home' || laTrip.busy || !laUnlocked()) return false;
            if (res.wantActivity && typeof window !== 'undefined') window._laWantActivity = res.wantActivity;
            return laTripStart(res.reason || 'Resuming LA trip');
          }, { key: 'la-resume', delayMs: 1500, maxWaitMs: Math.max(60000, 2 * 3600 * 1000 - (Date.now() - res.at)), onDrop: forget });
        } else if (res) {
          laState().resume = null;
        }
      } catch (e) {}
    }, 0));
