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
let boardLastRiding = null, boardLastNow = 0;
function boardFrame(now) {
      const dt = boardLastNow ? Math.min(0.1, (now - boardLastNow) / 1000) : 1 / 60;
      boardLastNow = now;
      if (!state.vehicles || typeof vehicleMeshes === 'undefined') return;
      // in or out just now: the door opens for a moment
      if (state.riding !== boardLastRiding) {
        const id = state.riding || boardLastRiding, v = state.vehicles.find(x => x.id === id);
        if (v) { boardDoors.set(v.id, { until: now + 1800 }); boardNote(state.riding ? 'climbed in' : 'climbed out', v); }
        boardLastRiding = state.riding;
      }
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id], door = m && m.userData.door;
        if (!door) continue;
        // walking up to its door to get in: open it when he is a step away
        let want = false;
        const D = boardDoors.get(v.id);
        if (D && now < D.until) want = true;
        if (!state.riding && state.isWalking && typeof boardingSpot === 'function') {
          const b = boardingSpot(v), t = state.targetPos;
          if (t && Math.hypot(t.x - b.x, t.z - b.z) < 0.3 && Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z) < 2.2) want = true;
        }
        const sign = m.userData.doorHinge === 'front' ? -1 : 1, goal = want ? BOARD_OPEN * sign : 0;
        const cur = door.rotation.y;
        if (cur !== goal) {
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
      const d = drvSize(v, m), seat = m.userData.seat || { x: 0, z: 0 }, a = v.rotY || 0;
      const at = sideZ => ({ x: v.x + Math.cos(a) * seat.x + Math.sin(a) * sideZ, z: v.z - Math.sin(a) * seat.x + Math.cos(a) * sideZ });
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
