// Kelo-bot-1 — js/boarding.js
// Loaded after driving.js. Getting in and out of the heavy machines properly:
//   - Each heavy model has a door node (js/heavymodels.js userData.door; the truck's is hinged at the front,
//     the cabs' at the back pillar). The door swings open as he comes up to it, stays open while he climbs
//     the steps into the seat (the drive clip's root channel glides him up, js/kelo-clips.js), and shuts
//     behind him; getting out it opens, he climbs down, and it shuts.
//   - He gets in and out beside the door, clear of the machine: never inside its footprint (the boarding
//     spot is pushed out past half the machine's width).
//   - boardLog keeps the opens and shuts for the tests.

const BOARD_OPEN = 1.25;     // radians the door swings open
const boardDoors = new Map(); // vehicle id -> { open, until }
const boardLog = [];
function boardNote(what, v) { boardLog.push({ t: Math.round(performance.now()), what, kind: v.kind }); if (boardLog.length > 60) boardLog.shift(); }
// How far from a machine's middle he can be and still be 2.2 from its boarding spot: half its length and width, and with room to spare
// what the spot is moved out by (1.9 beside it, up to 1.8 further round what stands there)
function boardReach(v, m) { const d = typeof drvSize === 'function' ? drvSize(v, m) : null; return d ? d.len / 2 + d.half + 6 : Infinity; }
// On foot at work on it in the garage hall: his place at an excavator's drain plug is where he would get in, its door swung open on him
// there and stayed open, he 12 cm in it (BUG-407)
const boardWorkedOn = v => typeof indoorTrip !== 'undefined' && indoorTrip.active && typeof wnTrip !== 'undefined' && wnTrip.vehicle === v;
// How long a door is from its hinge, in the frame it hangs in (measured once, when it is drawn)
const _boardAt = typeof THREE !== 'undefined' ? new THREE.Vector3() : null;
function boardDoorLen(door) {
      if (door.userData.boardLen) return door.userData.boardLen;
      let len = 0; door.updateWorldMatrix(true, true);
      door.traverse(o => { const g = o.isMesh && o.geometry; if (!g || !g.attributes.position) return; if (!g.boundingBox) g.computeBoundingBox();
        for (let i = 0; i < 8; i++) { door.worldToLocal(o.localToWorld(_boardAt.set(i & 1 ? g.boundingBox.max.x : g.boundingBox.min.x, i & 2 ? g.boundingBox.max.y : g.boundingBox.min.y, i & 4 ? g.boundingBox.max.z : g.boundingBox.min.z))); len = Math.max(len, Math.abs(_boardAt.x)); } });
      if (len > 0) door.userData.boardLen = len * door.scale.x;
      return len * door.scale.x;
    }
// Does he stand where the open door would swing shut? (the excavator's went 12.5 cm into his trunk as he stood by it, just out of it)
const BOARD_CLEAR = 0.3 * 1.6, BOARD_WAITS = 3000;
function boardInSwing(m, door) {
      if (state.riding || !_boardAt || !door.parent || !door.parent.worldToLocal) return false;
      const len = boardDoorLen(door); if (!len) return false;
      const k = door.getWorldScale(_boardAt).x / (door.scale.x || 1) || 1, q = door.parent.worldToLocal(_boardAt.set(state.botPos.x, m.position.y, state.botPos.z)), out = Math.sign(door.position.z) || -1, way = m.userData.doorHinge === 'front' ? -1 : 1;
      const x = (q.x - door.position.x) * way, z = (q.z - door.position.z) * out, r = Math.hypot(x, z), room = BOARD_CLEAR / k;
      if (r > len + room || r < 1e-6) return false;
      const a = Math.atan2(z, x), side = Math.asin(Math.min(1, room / r));
      return a > -side && a < Math.abs(door.rotation.y) + side;
    }
// The open door stands across his way: round its free edge first, by two points put before the next one of his way. No route knows it (it is open for
// some seconds): he stood against the excavator's till it shut, on him
const BOARD_ROUND = 0.42;
function boardRoundDoor(m, door) {
      if (!_boardAt || !door.parent || !door.parent.worldToLocal || typeof currentPath === 'undefined' || !currentPath.length || currentPath[0].door || (typeof keloSim !== 'undefined' && !keloSim.walking)) return;
      const len = boardDoorLen(door), P = door.parent, H = door.position, way = m.userData.doorHinge === 'front' ? -1 : 1; if (!len) return;
      const ux = Math.cos(door.rotation.y) * way, uz = -Math.sin(door.rotation.y) * way, at = q => { const l = P.worldToLocal(_boardAt.set(q.x, m.position.y, q.z)), x = l.x - H.x, z = l.z - H.z; return { along: x * ux + z * uz, off: x * uz - z * ux }; };
      const a = at(state.botPos), b = at(currentPath[0]), k = door.getWorldScale(_boardAt).x / (door.scale.x || 1) || 1, room = BOARD_ROUND / k;
      if (Math.hypot(a.along, a.off) > len + 3 * room || a.off * b.off >= 0) return;   // (away from it, or his next point is on his own side of it)
      const t = a.off / (a.off - b.off), cut = a.along + (b.along - a.along) * t; if (cut < -room || cut > len + room) return;
      const s = Math.sign(a.off), put = (d, o) => { const l = P.localToWorld(_boardAt.set(H.x + ux * d + uz * o, 0, H.z + uz * d - ux * o)); return { x: l.x, z: l.z, door: true }; };
      currentPath.unshift(put(len + 1.2 * room, s * 0.9 * room), put(len + 1.4 * room, -s * 0.7 * room));
    }
let boardLastRiding = null, boardLastNow = 0;
function boardFrame(now) {
      const dt = boardLastNow ? Math.min(0.1, (now - boardLastNow) / 1000) : 1 / 60;
      boardLastNow = now;
      if (!state.vehicles || typeof vehicleMeshes === 'undefined') return;
      // in or out just now: the door opens for a moment
      if (state.riding !== boardLastRiding) {
        const id = state.riding || boardLastRiding, v = state.vehicles.find(x => x.id === id);
        const vm = v && vehicleMeshes[v.id]; if (v) { boardDoors.set(v.id, { until: now + (vm && vm.userData.doorHold || 1800) }); boardNote(state.riding ? 'climbed in' : 'climbed out', v); }
        boardLastRiding = state.riding;
      }
      // A door opens for him when his way ends at its boarding spot (0.3) and he is 2.2 from that: so never while his way ends 2.5 away
      // or more, and only at a machine next to him. The spot itself is dear to work out (its cab, what stands round it): asked for every
      // machine with a door, every frame he walked, it was a third of the farm's frame
      const t = state.targetPos, p = state.botPos, near = !state.riding && state.isWalking && typeof boardingSpot === 'function' && Boolean(t) && Math.hypot(t.x - p.x, t.z - p.z) < 2.5;
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id], door = m && m.userData.door;
        if (!door) continue;
        // (shut, and nobody comes, climbs or has just left: whose hand works it was asked for every vehicle in every frame)
        const D = boardDoors.get(v.id);
        if (!near && door.rotation.y === 0 && !(D && now < D.until) && !(typeof vehClimb !== 'undefined' && vehClimb && vehClimb.id === v.id) && !door.userData.boardWaits) continue;
        if (typeof keloDoorByHand === 'function' && keloDoorByHand(v, m)) continue;   // (by his hand: js/cabdoors.js)
        // walking up to its door to get in: open it when he is a step away
        let want = false, coming = false;
        if (D && now < D.until) want = true;
        if (typeof vehClimb !== 'undefined' && vehClimb && vehClimb.id === v.id) want = true;   // (as long as he climbs: it shut on him on the steps, BUG-504)
        if (near && !boardWorkedOn(v) && Math.hypot(v.x - p.x, v.z - p.z) < boardReach(v, m)) {
          const b = boardingSpot(v);
          if (Math.hypot(t.x - b.x, t.z - b.z) < 0.3 && Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z) < 2.2) want = coming = true;
        }
        const sign = (m.userData.doorHinge === 'front' ? -1 : 1) * (door.position.z > 0 ? -1 : 1), goal = want ? (m.userData.doorOpen || BOARD_OPEN) * sign : 0;   // (the big tractor's right back, clear of his shoulder on the top steps)
        const cur = door.rotation.y;
        // (only as he leaves: on his way in the door is what he goes to)
        if (D && now < D.until + BOARD_WAITS && !coming && !state.riding && Math.abs(cur) > 0.3 && Math.abs(m.position.x - p.x) + Math.abs(m.position.z - p.z) < 14) boardRoundDoor(m, door);
        // (it waits for him to step out of its way, BOARD_WAITS ms at most: standing open it can be what keeps him there)
        const W = !goal && cur && boardInSwing(m, door) ? (door.userData.boardWaits = door.userData.boardWaits || now) : (door.userData.boardWaits = 0);
        if (cur !== goal && !(W && now - W < BOARD_WAITS)) {
          const was = Math.abs(cur) > 0.05;
          door.rotation.y = cur + Math.sign(goal - cur) * Math.min(Math.abs(goal - cur), 2.6 * dt);
          const is = Math.abs(door.rotation.y) > 0.05;
          if (is && !was) boardNote('door open', v);
          if (!is && was) boardNote('door shut', v);
        }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(boardFrame);
// The boarding spot: beside the door, out past the side of the machine
if (typeof boardingSpot === 'function') {
  const boardBaseSpot = boardingSpot;
  boardingSpot = function (v) {
      const p = boardBaseSpot(v);
      const type = vehicleTypeFor(v.name), m = vehicleMeshes[v.id];
      if (!m || !type || type.mode !== 'land' || typeof drvSize !== 'function') return p;
      const d = drvSize(v, m), seat = m.userData.seat || { x: 0, z: 0 }, along = m.userData.boardX === undefined ? seat.x : m.userData.boardX, a = v.rotY || 0;   // (boardX: beside its steps, not beside its seat: the combine's front tyre stands between)
      const at = sideZ => ({ x: v.x + Math.cos(a) * along + Math.sin(a) * sideZ, z: v.z - Math.sin(a) * along + Math.cos(a) * sideZ });
      const door = at(Math.min(seat.z - 1.9, -(d.half + 0.9)));
      // (the door side inside something: the other side; both: the nearest spot by the door he can stand on,
      // js/vehicles.js. The e-scooter's dock has the cafe east and a bench and a post west: the door spot stayed
      // between them, 1.01 u past where his walk could end, and he never got on)
      if (typeof boardingSpotInside !== 'function' || !boardingSpotInside(door)) return door;
      const other = at(Math.max(seat.z + 1.9, d.half + 0.9));
      if (!boardingSpotInside(other)) return other;
      return typeof boardingSpotOpen === 'function' ? boardingSpotOpen(v, door) : door;
    };
}

// --- A leg over it: getting on and off what he sits astride, and the scooter he stands on (BUG-497) -----------------------------
// He glided from where he stood straight into the saddle, through it. Now he steps up beside it, both hands on the bars, stands on the
// outer foot (on the ground, or on the pedal, board or stirrup where the saddle is as high as his hips), swings the inner leg over behind
// the saddle and sits down; getting off is the same film backwards. The pose is laid over the frame's own once that is done
// (keloClipEndFrame): it starts from how he was drawn the frame before and goes over into how the ride draws him.
// Keys: seconds from the first, metres in the thing's own frame: [along its nose, over the ground, out to his side]. hips: the middle
// of his hip joints; out, in: the ankles of the outer and the inner foot; toe: how far the inner foot's toes point down (rad); lean: over
// the bars; turn: toward it; hold: his hands on the grips; knee: how far the inner knee turns out as it goes over; splay: both. 'seat', 'stand': the ride's own.
// tip: the outer foot up on its toes; wide: how much further out than in the ride it stands on a pedal. (His hip joints are 0.65 m up, his legs 0.556 m to the ankle, his arms 0.46 m.)
const STEP_OVER = {
  // a bicycle: up on the near pedal, which is down; the leg goes over the back wheel
  cruiser: { stand: { hips: [-0.1, 0.64, 0.37], out: [-0.03, 0, 0.44], in: [-0.2, 0, 0.3], lean: 0.1, turn: 0.25, hold: 1 }, foot: 'out', wide: 0.045, keys: [
    { t: 0.4, hips: [-0.09, 0.65, 0.33], out: 'seat', lean: 0.14, turn: 0.2 },
    { t: 0.75, hips: [-0.09, 0.745, 0.29], out: 'seat', in: [-0.36, 0.45, 0.35], toe: 0.7, lean: 0.2, knee: 0 },
    { t: 1, hips: [-0.09, 0.765, 0.21], out: 'seat', tip: 0.5, in: [-0.56, 0.8, 0.13], toe: 0.9, lean: 0.24, knee: 0.5 },
    { t: 1.22, hips: [-0.08, 0.77, 0.13], out: 'seat', tip: 0.5, in: [-0.56, 0.82, -0.1], toe: 0.8, lean: 0.26, knee: 1 },
    { t: 1.45, hips: [-0.06, 0.77, 0.08], out: 'seat', tip: 0.5, in: [-0.36, 0.7, -0.28], toe: 0.4, lean: 0.28, knee: 0.7 }], sit: 1.8 },
  bike: { stand: { hips: [0, 0.64, 0.36], out: [0.05, 0, 0.43], in: [-0.13, 0, 0.29], lean: 0.12, turn: 0.3, hold: 1 }, foot: 'out', keys: [
    { t: 0.4, hips: [0, 0.655, 0.3], out: 'seat', lean: 0.2, turn: 0.25 },
    { t: 0.85, hips: [0, 0.795, 0.26], out: 'seat', tip: 0.3, in: [-0.32, 0.5, 0.31], toe: 0.7, lean: 0.32, knee: 0 },
    { t: 1.1, hips: [0, 0.825, 0.21], out: 'seat', tip: 0.7, in: [-0.52, 0.87, 0.13], toe: 0.9, lean: 0.5, knee: 0.4 },
    { t: 1.32, hips: [0, 0.825, 0.13], out: 'seat', tip: 0.7, in: [-0.5, 0.89, -0.1], toe: 0.8, lean: 0.5, knee: 1 },
    { t: 1.57, hips: [-0.03, 0.82, 0.03], out: 'seat', tip: 0.7, in: [-0.3, 0.76, -0.27], toe: 0.4, lean: 0.42, knee: 0.7 }], sit: 1.95 },
  // a snowmobile: up on the near running board, the leg over the seat behind him
  snowmobile: { stand: { hips: [-0.1, 0.64, 0.62], out: [-0.02, 0, 0.69], in: [-0.24, 0, 0.56], lean: 0.12, turn: 0.3, hold: 1 }, foot: 'out', keys: [
    { t: 0.4, hips: [-0.1, 0.66, 0.56], out: 'seat', lean: 0.22, turn: 0.25 },
    { t: 0.85, hips: [-0.08, 0.92, 0.42], out: 'seat', in: [-0.34, 0.62, 0.53], toe: 0.7, lean: 0.32, knee: 0 },
    { t: 1.1, hips: [-0.08, 0.945, 0.34], out: 'seat', in: [-0.5, 0.91, 0.26], toe: 0.8, lean: 0.44, knee: 0.5 },
    { t: 1.35, hips: [-0.1, 0.94, 0.2], out: 'seat', in: [-0.48, 0.93, -0.12], toe: 0.7, lean: 0.44, knee: 1 },
    { t: 1.62, hips: [-0.16, 0.88, 0.05], out: 'seat', in: [-0.22, 0.72, -0.4], toe: 0.3, lean: 0.34, knee: 0.6 }], sit: 2 },
  // the stand-up scooter: the inner foot up on its deck, then the other behind it
  scooter: { stand: { hips: [-0.02, 0.64, 0.24], out: [-0.05, 0, 0.32], in: [-0.02, 0, 0.17], lean: 0.05, hold: 1 }, foot: 'in', keys: [
    { t: 0.4, hips: [-0.03, 0.7, 0.14], in: 'seat', lean: 0.1 }], sit: 0.85 },
  // a roller coaster's car at its platform, its floor level with it (js/lacoast.js): over its low side, 0.34 high, one foot in, down on the bench, the other after it, under the lap bar
  coaster: { stand: { hips: [0.05, 0.64, 0.78], out: [0.06, 0, 0.85], in: [0.04, 0, 0.71], lean: 0.05, hold: 1 }, foot: 'in', keys: [
    { t: 0.35, hips: [0.05, 0.655, 0.76], in: [0.06, 0.48, 0.64], toe: 0.2, lean: 0.1, knee: 0.1 },
    { t: 0.65, hips: [0.05, 0.665, 0.6], in: [0.1, 0.5, 0.42], toe: 0.1, lean: 0.12, knee: 0.1 },
    { t: 0.96, hips: [0.06, 0.62, 0.42], in: [0.3, 0.42, 0.16], toe: 0, lean: 0.1 },
    { t: 1.26, hips: [0.07, 0.52, 0.24], in: 'seat', out: [0.1, 0.3, 0.72], lean: 0.02 },
    { t: 1.52, hips: [0.08, 0.47, 0.12], in: 'seat', out: [0.12, 0.5, 0.58], lean: -0.05 },
    { t: 1.78, hips: [0.08, 0.45, 0.05], in: 'seat', out: [0.24, 0.46, 0.34], lean: -0.05 }], sit: 2.18 },
  // a carousel horse, stopped with its stirrup low, from the step beside it (js/lacoast.js): up in the stirrup, the leg over its back
  horse: { stand: { hips: [-0.04, 0.64, 0.55], out: [0.03, 0, 0.62], in: [-0.18, 0, 0.49], lean: 0.04, turn: 0.35, hold: 1 }, foot: 'out', keys: [
    { t: 0.45, hips: [-0.04, 0.87, 0.5], out: 'seat', lean: 0.12, turn: 0.3 },
    { t: 0.95, hips: [-0.03, 1.19, 0.37], out: 'seat', in: [-0.3, 0.95, 0.43], toe: 0.7, lean: 0.22, knee: 0.4 },
    { t: 1.22, hips: [-0.03, 1.235, 0.3], out: 'seat', tip: 0.4, in: [-0.46, 1.25, 0.22], toe: 0.9, lean: 0.34, knee: 0.9 },
    { t: 1.48, hips: [-0.03, 1.24, 0.17], out: 'seat', tip: 0.4, in: [-0.46, 1.28, -0.1], toe: 0.8, lean: 0.34, knee: 1 },
    { t: 1.75, hips: [-0.03, 1.23, 0.03], out: 'seat', tip: 0.4, in: [-0.2, 1.08, -0.4], toe: 0.3, lean: 0.2, knee: 0.8, splay: 0.4 }], sit: 2.15 }
};
const STEP_FOOT_S = 0.34, STEP_TAIL_S = 0.3;   // one step up to it; into the ride's own pose
let keloStepOver = null;   // { on, id, spec, dir, t, T, frame, seat, sd, K (keys), was (joints as drawn), done }
const _ovrV = new THREE.Vector3(), _ovrW = new THREE.Vector3(), _ovrT = new THREE.Vector3(), _ovrP = new THREE.Vector3(), _ovrQ = new THREE.Quaternion(), _ovrQ2 = new THREE.Quaternion(), _ovrE = new THREE.Euler();
const stepOverJoints = () => [keloBody, keloHead, keloLeftLeg, keloLeftKnee, keloLeftFoot, keloRightLeg, keloRightKnee, keloRightFoot, keloLeftArm, keloLeftElbow, keloLeftHand, keloRightArm, keloRightElbow, keloRightHand];
// Along each number of the keys without ever going past one: a foot that stands, stands (monotone cubic)
function stepOverAt(T, V, t) {
      const n = T.length - 1; if (t <= T[0]) return V[0]; if (t >= T[n]) return V[n];
      let i = 0; while (t > T[i + 1]) i++;
      const s = j => (V[j + 1] - V[j]) / (T[j + 1] - T[j]), m = j => { if (j === 0 || j === n) return 0; const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); };
      const h = T[i + 1] - T[i], u = (t - T[i]) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * V[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * V[i + 1] + (u3 - u2) * h * m(i + 1);
    }
// A world point in the thing's frame (metres), and back. F: { x, y, z (the middle on the ground), yaw (its nose) }, sd: his side
function stepOverIn(F, sd, p) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), dx = p.x - F.x, dz = p.z - F.z; return [(dx * s + dz * c) / 1.6, (p.y - F.y) / 1.6, (dx * c - dz * s) * sd / 1.6]; }
function stepOverOut(F, sd, a, out) { const c = Math.cos(F.yaw), s = Math.sin(F.yaw), f = a[0] * 1.6, r = a[2] * 1.6 * sd; return out.set(F.x + f * s + r * c, F.y + a[1] * 1.6, F.z + f * c - r * s); }
// The ankle p of a foot that points its toes `from`, when it points them `to` with the ball where it is
function stepOverTip(p, from, to) { const a = KELO_IK.ankle / 1.6, b = 0.1 / 1.6, f = th => [a * Math.sin(th) - b * Math.cos(th), a * Math.cos(th) + b * Math.sin(th)], u = f(from), v = f(to); return [p[0] + v[0] - u[0], p[1] + v[1] - u[1], p[2]]; }
// How he stands with his hips' middle over h (metres, its frame), his feet under him: the end he comes from and goes to
function stepOverStood(F, sd, at, yaw, floor) {
      const turn = Math.atan2(Math.sin(yaw - F.yaw), Math.cos(yaw - F.yaw)) * -sd, w = Math.abs(keloLeftLeg.position.x), foot = s => { _ovrV.set(at.x + Math.cos(yaw) * w * s, 0, at.z - Math.sin(yaw) * w * s); _ovrV.y = floor(_ovrV.x, _ovrV.z) + KELO_IK.ankle; return stepOverIn(F, sd, _ovrV); };
      _ovrW.set(at.x, floor(at.x, at.z) + KELO_LEG_Y - 0.02, at.z);
      return { hips: stepOverIn(F, sd, _ovrW), out: foot(sd), in: foot(-sd), toe: 0, lean: 0, turn, hold: 0, knee: 0, splay: 0, tip: 0 };
    }
// stay: he keeps this pose, riding, until the way back begins (the horse).
// o: { id, kind, dir 'in' | 'out', frame(): F, seat(F, sd): { hips, out, in, lean, toe }, grips(): [world, world], floor(x, z), at: { x, z, yaw } where he stands before it or will }
function keloStepOverStart(o) {
      const spec = STEP_OVER[o.kind], F = o.frame(), ank = KELO_IK.ankle / 1.6, sd = stepOverIn(F, 1, _ovrV.set(o.at.x, F.y, o.at.z))[2] < 0 ? -1 : 1, G = keloGroup;
      G.updateMatrixWorld(true);
      const P = { toe: 0, lean: 0, turn: 0, hold: 1, knee: 0, splay: 0, tip: 0 }, S = { ...P, ...spec.stand }, seat = { ...P, ...o.seat(F, sd) }, free = stepOverStood(F, sd, o.at, o.at.yaw, o.floor);
      if (o.dir === 'in') {   // (from his feet as they are drawn)
        const L = stepOverIn(F, sd, keloLeftFoot.getWorldPosition(_ovrV)), R = stepOverIn(F, sd, keloRightFoot.getWorldPosition(_ovrV)), a = stepOverIn(F, sd, keloLeftLeg.getWorldPosition(_ovrV)), b = stepOverIn(F, sd, keloRightLeg.getWorldPosition(_ovrV));
        Object.assign(free, { hips: a.map((q, i) => (q + b[i]) / 2), out: sd > 0 ? R : L, in: sd > 0 ? L : R });
      }
      const lift = (p, up = 0) => { stepOverOut(F, sd, p, _ovrV); return [p[0], (o.floor(_ovrV.x, _ovrV.z) - F.y) / 1.6 + ank + p[1] + up, p[2]]; }, mid = (p, q, k = 0.5) => p.map((v, i) => v + (q[i] - v) * k);
      S.out = lift(S.out); S.in = lift(S.in); S.hips = [S.hips[0], S.hips[1] + S.in[1] - ank, S.hips[2]];
      // up to it (always worked out from where he stands to beside it, whichever way he goes): the inner foot, the outer, and the inner once more when it is far
      const d = Math.hypot(free.hips[0] - S.hips[0], free.hips[2] - S.hips[2]), keys = [{ ...free, t: 0 }], n = d < 0.12 ? 1 : d < 0.62 ? 2 : 3;
      let t = 0, now = { ...free };
      for (let i = 0; i < n; i++) {
        const foot = i % 2 ? 'out' : 'in', to = n === 3 && i === 0 ? lift([mid(free.in, S.in)[0], 0, mid(free.in, S.in)[2]]) : S[foot], k = (i + 1) / n, body = q => ({ hips: mid(free.hips, S.hips, q), turn: free.turn + (S.turn - free.turn) * q, lean: S.lean * q, hold: n === 1 ? q : Math.max(0, q * 2 - 1) });
        const stepS = Math.max(n === 1 ? 0.5 : STEP_FOOT_S, Math.hypot(...to.map((v, q) => v - now[foot][q])) / 1.8), up = mid(now[foot], to); up[1] = Math.max(now[foot][1], to[1]) + 0.07;
        keys.push({ ...now, ...body(k - 0.5 / n), [foot]: up, t: t + stepS / 2 }); t += stepS; now = { ...now, ...body(k), [foot]: to }; keys.push({ ...now, t });
      }
      Object.assign(now, { hips: S.hips, out: S.out, in: S.in, turn: S.turn, lean: S.lean, hold: 1 }); Object.assign(keys[keys.length - 1], now);
      for (const q of spec.keys) { const p = { ...now, turn: 0, ...q }; for (const f of ['hips', 'out', 'in']) if (p[f] === 'seat') p[f] = seat[f]; if (q.out === 'seat') { if (q.tip === undefined) p.tip = seat.tip; p.out = stepOverTip(seat.out, seat.tip, p.tip); p.out[2] += spec.wide || 0; } now = p; keys.push({ ...p, t: t + q.t }); }
      if (spec.foot) { const i = keys.findIndex(q => q.t > t), a = keys[i - 1], b = keys[i], f = spec.foot, up = mid(a[f], b[f]); up[1] = Math.max(a[f][1], b[f][1]) + 0.04; keys.splice(i, 0, { ...a, hips: mid(a.hips, b.hips), [f]: up, t: (a.t + b.t) / 2 }); }
      // the outer foot from the ground to where it rides, as he sits down
      const T = t + spec.sit; if (Math.hypot(...now.out.map((v, i) => v - seat.out[i])) > 0.02) { const h = mid(now.out, seat.out); h[1] += 0.03; h[2] = Math.max(h[2], now.out[2] * 0.75); keys.push({ ...now, hips: mid(now.hips, seat.hips, 0.8), in: mid(now.in, seat.in, 0.8), lean: (now.lean + seat.lean) / 2, toe: now.toe / 2, knee: 0, out: now.out, t: T - 0.25 }); keys.push({ ...seat, out: h, t: T - 0.08 }); }
      keys.push({ ...seat, t: T + 0.05 });
      const end = T + 0.05; if (o.dir === 'out') { keys.reverse(); keys.forEach(q => { q.t = end - q.t; }); }
      const K = { T: keys.map(q => q.t) }; for (const f of ['toe', 'lean', 'turn', 'hold', 'knee', 'splay', 'tip']) K[f] = keys.map(q => q[f]); for (const f of ['hips', 'out', 'in']) K[f] = [0, 1, 2].map(i => keys.map(q => q[f][i]));
      keloStepOver = { ...o, on: true, t: 0, T: end, sd, K, was: stepOverSnap(), base: null, begun: false, held: {} };
      keloStepOver.done = new Promise(r => { keloStepOver.end = r; });
      return keloStepOver;
    }
// How he is drawn now, into S (or a new one)
function stepOverSnap(S = { p: new THREE.Vector3(), q: new THREE.Quaternion(), b: new THREE.Vector3(), j: stepOverJoints().map(() => new THREE.Quaternion()) }) {
      S.p.copy(keloGroup.position); S.q.copy(keloGroup.quaternion); S.b.copy(keloBody.position); stepOverJoints().forEach((o, i) => S.j[i].copy(o.quaternion)); return S;
    }
function keloStepOverPose() {
      const S = keloStepOver; if (!S) { return; }
      const dt = Math.min(0.1, (typeof keloAnim !== 'undefined' && keloAnim.dt) || 1 / 60), first = !S.begun;
      if (first) S.begun = true; else S.t += dt;
      const F = S.frame(); if (!F || (S.off && S.off())) { S.on = false; S.end(false); keloStepOver = null; return; }
      const t = Math.min(S.t, S.T), K = S.K, sd = S.sd, at = f => stepOverAt(K.T, K[f], t), p3 = (f, out) => stepOverOut(F, sd, K[f].map(V => stepOverAt(K.T, V, t)), out);
      const lean = at('lean'), hold = at('hold'), knee = at('knee'), toe = at('toe'), splay = at('splay'), tip = at('tip'), base = S.base = stepOverSnap(S.base || undefined), J = stepOverJoints();
      // his body from his hips
      const G = keloGroup, yaw = F.yaw - at('turn') * sd; p3('hips', _ovrP);
      G.quaternion.setFromEuler(_ovrE.set(0, yaw, 0)); G.position.set(_ovrP.x, _ovrP.y - KELO_LEG_Y, _ovrP.z);
      const off = (keloLeftLeg.position.z + keloRightLeg.position.z) / 2; G.position.x -= Math.sin(yaw) * off; G.position.z -= Math.cos(yaw) * off;
      keloBody.position.set(0, KELO_HIP_Y, 0); keloBody.rotation.set(lean, 0, 0); keloHead.rotation.set(0.12 - lean * 0.6, 0, 0);
      G.updateMatrixWorld(true);
      for (const [f, leg, kn, foot] of [[sd > 0 ? 'out' : 'in', keloRightLeg, keloRightKnee, keloRightFoot], [sd > 0 ? 'in' : 'out', keloLeftLeg, keloLeftKnee, keloLeftFoot]]) {
        const k = Math.max(splay, f === 'in' ? knee : 0), th = f === 'in' ? toe : tip, s = Math.sign(leg.position.x);
        G.worldToLocal(p3(f, _ovrT)); kn.rotation.set(keloIkSolve(leg.position, _ovrT, KELO_THIGH, KELO_SHIN, _ovrW.set(s * (0.12 + k), 0.25 + 0.25 * k, 1 - 0.7 * k).normalize(), 1, _ovrQ), 0, 0); leg.quaternion.copy(_ovrQ);
        foot.quaternion.copy(_ovrQ2.copy(leg.quaternion).multiply(kn.quaternion).invert()).multiply(_ovrQ.setFromEuler(_ovrE.set(th, 0, 0)));
      }
      // from how he was, into how the ride (or his walk) draws him; his arms to the grips and off them
      const ease = k => smoothstep(Math.max(0, Math.min(1, k))), a = 1 - ease(S.t / 0.3), b = S.stay ? 0 : ease((S.t - S.T) / STEP_TAIL_S);
      const free = S.dir === 'in' ? S.was : base, grips = S.grips ? S.grips() : null;
      for (const i of [8, 9, 10, 11, 12, 13]) J[i].quaternion.copy(free.j[i]);
      if (grips && hold > 0) {
        keloBody.updateMatrixWorld(true); const left = stepOverIn(F, 1, grips[0])[2] < stepOverIn(F, 1, grips[1])[2] ? 0 : 1, g = grips.map(q => keloBody.worldToLocal(_ovrV.copy(q)).clone());
        [[keloLeftArm, keloLeftElbow, keloLeftHand, g[left]], [keloRightArm, keloRightElbow, keloRightHand, g[1 - left]]].forEach(([sh, el, hand, T]) => {
          // (a grip out of his arm's reach yet: his hand comes to it as he does)
          const far = sh.position.distanceTo(T) - (KELO_UPPER_ARM + KELO_FOREARM + KELO_PALM), want = hold * (1 - smoothstep(Math.max(0, Math.min(1, (far - 0.02) / 0.28)))), side = sh === keloLeftArm ? 'l' : 'r', had = S.held[side], w = S.held[side] = had === undefined ? want : had + Math.max(-dt / 0.35, Math.min(dt / 0.35, want - had));
          T.y += 0.35 * w * (1 - w);   // (down onto it from over it, not up through what is under it)
          const x = keloIkSolve(sh.position, T, KELO_UPPER_ARM, KELO_FOREARM + KELO_PALM, _ovrW.set(Math.sign(sh.position.x) * 0.55, -0.35, -1).normalize(), -1, _ovrQ);
          sh.quaternion.slerp(_ovrQ, w); el.quaternion.slerp(_ovrQ2.setFromEuler(_ovrE.set(Math.min(-0.08, x), 0, 0)), w); hand.quaternion.slerp(_ovrQ2.identity(), w);
          if (typeof setKeloGrip === 'function') setKeloGrip(hand, 0.9 * w);
        });
      }
      const mix = (q, k) => { if (k <= 0) return; G.position.lerp(q.p, k); G.quaternion.slerp(q.q, k); keloBody.position.lerp(q.b, k); J.forEach((o, i) => o.quaternion.slerp(q.j[i], k)); };
      mix(S.was, a); mix(base, b);
      G.updateMatrixWorld(true);
      if (S.t >= S.T && S.on) { S.on = false; S.end(true); }
      if (b >= 1) keloStepOver = null;
    }
if (typeof keloClipEndFrame === 'function') {
  const stepOverBaseEnd = keloClipEndFrame;
  keloClipEndFrame = function () {
      const r = stepOverBaseEnd.apply(this, arguments);
      if (keloStepOver) { stepOverClip(); keloStepOverPose(); if (keloClip.last) { keloClip.last.copy(keloGroup.position); } }
      return r;
    };
}
// The film he plays below it all goes at the same pace (js/kelo-clips.js), and the way of the code that moves him (js/vehicles.js vehClimbU)
function stepOverClip() {
      const S = keloStepOver, c = keloClip.cur; if (!c || !c.clip || (c.A.name !== 'drive' && c.A.name !== 'scoot') || c.phase !== S.dir) return;
      c.t = c.clip.d * Math.min(1, S.t / S.T);
    }
function stepOverU(c) { return keloStepOver && keloStepOver.climb === c ? Math.min(1, keloStepOver.t / keloStepOver.T) : null; }
// --- A bicycle's cranks and pedals -----------------------------------------------------------------------------------------------------
// The model has its pedals in one piece with the cranks: they turned over with them. Here each becomes a part of its own on its axle, which stays level as the
// cranks go round. o: the cranks' node; far: how far out a pedal's end is (m), from: where it begins; axles: [x, y, z] of each in the node's own frame (m)
function bikePedals(o, far, from, axles) {
      if (o.userData.pedals) return o.userData.pedals;
      o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), M = new THREE.Matrix4(), v = new THREE.Vector3(), list = []; o.traverse(q => { if (q.isMesh && !q.isInstancedMesh && q.geometry && q.geometry.attributes.position) list.push(q); });
      const own = list.map(q => { const P = q.geometry.attributes.position, m = M.clone().multiplyMatrices(inv, q.matrixWorld), at = []; for (let i = 0; i < P.count; i++) at.push(v.fromBufferAttribute(P, i).applyMatrix4(m).clone()); return { q, m, at }; });
      let most = 0; for (const w of own) for (const p of w.at) most = Math.max(most, Math.abs(p.z)); const unit = (most || far) / far, G = axles.map(e => { const g = new THREE.Group(); g.name = 'bike pedal'; g.position.set(...e).multiplyScalar(unit); o.add(g); return g; });
      for (const { q, m, at } of own) {
        const I = q.geometry.index, n = I ? I.count : at.length, sets = [[], [], []];
        for (let i = 0; i < n; i += 3) { const t = [0, 1, 2].map(k => (I ? I.getX(i + k) : i + k)), z = t.map(k => at[k].z); sets[z.every(e => Math.abs(e) > from * unit) ? (Math.sign(z[0]) === Math.sign(axles[0][2]) ? 1 : 2) : 0].push(...t); }
        if (!sets[1].length && !sets[2].length) continue;
        const part = ix => { const g = new THREE.BufferGeometry(); for (const k in q.geometry.attributes) g.setAttribute(k, q.geometry.attributes[k]); g.setIndex(ix); return g; };
        [1, 2].forEach(k => { if (!sets[k].length) return; const w = new THREE.Mesh(part(sets[k]), q.material); w.castShadow = q.castShadow; w.receiveShadow = q.receiveShadow; w.layers.mask = q.layers.mask; w.name = q.name; const l = m.clone(); l.elements[12] -= G[k - 1].position.x; l.elements[13] -= G[k - 1].position.y; l.elements[14] -= G[k - 1].position.z; l.decompose(w.position, w.quaternion, w.scale); G[k - 1].add(w); });
        q.geometry = part(sets[0]);
      }
      G.unit = unit; return (o.userData.pedals = G);
    }
function bikePedalsLevel(o, turned) { const G = o.userData.pedals; if (G) for (const g of G) g.rotation.z = -turned; }
// His own bikes (assets/models/vehicles/bike.glb): the cranks go round with the wheels as he pedals, his feet on the pedals; he lets them come round to where he gets
// off as he stops. k: half a turn for the side he boards on (the pedal there down); a: how far he has pedalled since
const BIKE_GEAR = 2.6, BIKE_CRANK = 0.17;
function bikeRig(C) {
      const o = C && C.model.userData.controls && C.model.userData.controls.cranks, L = C && C.pad.left, R = C && C.pad.right; if (!o || !L || !R) return null;
      const u = o.userData; if (u.bikeRig) return u.bikeRig;
      const c = BIKE_CRANK, G = bikePedals(o, 0.175, 0.083, [[0.6 * c, -0.8 * c, 0.13], [-0.6 * c, 0.8 * c, -0.13]]);
      [[R, G[0]], [L, G[1]]].forEach(([pad, g]) => { g.add(pad); pad.position.set(0, 0.011 * G.unit, 0); pad.quaternion.identity(); });   // (his feet go with the pedals)
      return (u.bikeRig = { o, q: o.quaternion.clone(), k: 0, a: 0 });
    }
function bikeCranksSet(S) { const th = Math.PI * S.k - S.a; S.o.quaternion.copy(S.q).multiply(_ovrQ.setFromAxisAngle(_ovrV.set(0, 0, 1), th)); bikePedalsLevel(S.o, th); S.o.updateMatrixWorld(true); }
// (js/vehicles.js, every frame he rides it: along, how far it rolled)
function bikeCranksRoll(m, along, speed, acc, dt) {
      const C = m.userData.keloCab; if (!C || !C.model.userData.controls || !C.model.userData.controls.cranks) return; const S = bikeRig(C); if (!S) return;
      if (speed < 0.35 || (speed < 1.6 && acc < -0.4)) { const off = Math.atan2(Math.sin(S.a), Math.cos(S.a)); S.a = Math.abs(off) < 1e-4 ? 0 : off - Math.sign(off) * Math.min(Math.abs(off), 5 * dt); }
      else if (along > 0) S.a += along / BIKE_R / BIKE_GEAR;
      S.due = true;   // (turned right before his feet go to them, js/kelo-cab.js: turned here they were a frame ahead of his feet, 6 cm)
    }
function bikeCranksDue(C) { const c = C && C.model.userData.controls, S = c && c.cranks && c.cranks.userData.bikeRig; if (S && S.due) { S.due = false; bikeCranksSet(S); } }
// The pedal on his side down (it is up when the bike comes: he boards on the left): half a turn
function stepOverCranks(C, near) {
      const S = bikeRig(C); if (!S) return; const e = near > 0 ? 1 : 0; if (S.k === e && !S.a) return; S.k = e; S.a = 0; bikeCranksSet(S);
    }
// What he can step over of his vehicles, and how it is held and sat on: null for the rest (they have a cab, a basket, a deck of their own)
function stepOverOf(v) {
      const m = v && vehicleMeshes[v.id], type = v && vehicleTypeFor(v.name); if (!m || !type || !STEP_OVER[type.kind]) return null;
      const frame = () => { const q = vehicleMeshes[v.id]; return q ? { x: q.position.x, y: q.position.y, z: q.position.z, yaw: q.rotation.y + Math.PI / 2 } : null; };
      const floor = (x, z) => (typeof wheelFloorAt === 'function' ? wheelFloorAt(x, z) : keloFloorAt(x, z)), w = o => o.getWorldPosition(new THREE.Vector3());
      if (type.kind === 'scooter') {
        const u = m.userData, D = u.deck || u.seat; if (!D || !u.gripL || !u.gripR) return null;
        // (his feet on its deck as the ride stands him: js/kelo-clips.js scoot)
        const seat = (F, sd) => { const y = D.y / 1.6, q = s => [D.x / 1.6 + (s < 0 ? 0.03 : -0.13), y + KELO_IK.ankle / 1.6, s * sd * 0.075]; return { hips: [D.x / 1.6, y + KELO_LEG_Y / 1.6 - 0.02, 0], out: q(sd), in: q(-sd), lean: 0.13 }; };
        return { kind: 'scooter', frame, floor, seat, grips: () => [w(u.gripL), w(u.gripR)] };
      }
      const C = typeof keloCabOf === 'function' ? keloCabOf(m) : null; if (!C || !C.hand.l || !C.hand.r || !C.pad.left || !C.pad.right) return null;
      const seat = (F, sd, turn = true) => {
        if (type.kind === 'bike' && turn) stepOverCranks(C, sd);
        m.updateMatrixWorld(true); const f = keloCabSeatFeet(C), at = p => stepOverIn(F, sd, C.wrap.localToWorld(p)), r = at(f.R), l = at(f.L);
        return { hips: stepOverIn(F, sd, w(C.hp)), out: sd > 0 ? r : l, in: sd > 0 ? l : r, lean: type.kind === 'bike' ? 0.4 : 0.06 };
      };
      return { kind: type.kind, frame, floor, seat, grips: () => [w(C.hand.l), w(C.hand.r)] };
    }
if (typeof vehClimbStart === 'function') {
  const stepOverBaseClimb = vehClimbStart;
  vehClimbStart = function (v, dir, from, to) {
      const r = stepOverBaseClimb.apply(this, arguments), c = vehClimb;
      keloStepOver = null;
      if (typeof keloGroup === 'undefined' || !keloGroup || !c || typeof keloClipEndFrame !== 'function' || !vehFramesRunning()) return r;
      const o = stepOverOf(v); if (!o) return r;
      const at = dir === 'in' ? { ...c.from, yaw: keloGroup.rotation.y } : { ...c.to, yaw: state.botRotY };
      if (dir === 'out') { const own = o.seat; o.seat = o.kind === 'scooter' ? stepOverDrawn : (F, sd) => own(F, sd, false); }
      keloStepOverStart({ ...o, id: v.id, dir, at, climb: c, off: () => (dir === 'in' ? state.riding !== v.id : Boolean(state.riding)) });
      return r;
    };
}
// Where he sits now, as he is drawn: getting off begins there
function stepOverDrawn(F, sd) {
      keloGroup.updateMatrixWorld(true); const at = o => stepOverIn(F, sd, o.getWorldPosition(_ovrV)), a = at(keloLeftLeg), b = at(keloRightLeg), l = at(keloLeftFoot), r = at(keloRightFoot);
      return { hips: a.map((q, i) => (q + b[i]) / 2), out: sd > 0 ? r : l, in: sd > 0 ? l : r, lean: keloBody.rotation.x };
    }
