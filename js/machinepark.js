// Kelo-bot-1 — js/machinepark.js
// Loaded after boarding.js. Room for the real-size heavy machines (js/heavymodels.js: an 8 m truck, a 9 m
// grader...), which no longer fit the old bays (the vehicle yard's are 3.4 units apart, the plant row's 4):
//   - Two wide work bays in the vehicle yard for the dump truck and the excavator (they work in the valley
//     most): side by side 5.3 units apart, the truck nose east, the excavator nose west, so both doors (on the
//     driver's left) open into the gap between them, away from the slope behind the yard.
//   - The Machine Park in the north yard: two rows of bays 6.4 units apart for the road machines (dozer,
//     grader, rollers, paver, the mixer), noses south toward the apron (they drive straight out), inside the route planner's grid (x <= 86): three bays
//     on the North Apron's north side (x 64-86) and two west of the taxiway reserve (x -2..12). The apron and
//     the open yard are in front of them to turn in. Overflow for the yard bays too.
//   - Small vehicles keep the old yard bays, except one that a parked heavy machine now covers.
//   - Parked machines are solid for him on foot (round obstacles along each one, rebuilt when one moves or
//     when he gets in), so he walks round them to the door, never through them.
//   - Old saves: a heavy machine left on an old bay is moved to its new bay once (state.machineParkV).

const MACHINE_PARK = [{ x0: 63, x1: 85, z0: -171, z1: -151 }, { x0: -3, x1: 12, z0: -171, z1: -151 }];
const MACHINE_PARK_BAYS = [[67, -161, -Math.PI / 2], [73.4, -161, -Math.PI / 2], [79.8, -161, -Math.PI / 2], [1.6, -161, -Math.PI / 2], [8, -161, -Math.PI / 2]];
// (the truck's door, on its left, faces the gap between the two; so does the excavator's, its nose the other way)
const YARD_HEAVY_BAYS = [[25.6, 0.9, 0], [25.6, -4.4, Math.PI]];
const PARK_HEAVY = new Set(['truck', 'excavator', 'dozer', 'grader', 'soilroller', 'tandemroller', 'paver', 'mixer']);
const PARK_VALLEY = new Set(['truck', 'excavator']);

function parkBaysFor(kind) {
      if (kind === 'truck') return [YARD_HEAVY_BAYS[0], ...MACHINE_PARK_BAYS];
      if (kind === 'excavator') return [YARD_HEAVY_BAYS[1], ...MACHINE_PARK_BAYS];
      return MACHINE_PARK_BAYS;
    }
// The footprint a parked heavy machine covers (for keeping small vehicles' bays clear)
function parkCovers(v, x, z, pad = 0.5) {
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      if (!m || typeof drvSize !== 'function') return Math.hypot(v.x - x, v.z - z) < 4;
      const d = drvSize(v, m), a = v.rotY || 0, dx = x - v.x, dz = z - v.z;
      const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
      return Math.abs(lx - d.cx) < d.len / 2 + pad && Math.abs(lz) < d.half + pad;
    }
if (typeof parkingSlotsFor === 'function') {
  const parkBaseSlots = parkingSlotsFor;
  parkingSlotsFor = function (type, name = '') {
      if (type && PARK_HEAVY.has(type.kind)) return parkBaysFor(type.kind);
      const base = parkBaseSlots(type, name);
      if (type && type.mode === 'land' && base === YARD_SLOTS) {
        const heavy = (state.vehicles || []).filter(v => PARK_HEAVY.has(v.kind));
        const free = base.filter(([x, z]) => !heavy.some(v => parkCovers(v, x, z, 1.5)));
        return free.length ? free : base;
      }
      return base;
    };
}
// A new heavy machine is parked facing the way its bay faces
if (typeof registerVehicle === 'function') {
  const parkBaseRegister = registerVehicle;
  registerVehicle = function (name) {
      const v = parkBaseRegister(name);
      if (v && PARK_HEAVY.has(v.kind)) {
        const bay = parkBaysFor(v.kind).find(([x, z]) => Math.abs(x - v.x) < 0.01 && Math.abs(z - v.z) < 0.01);
        if (bay) { v.rotY = bay[2]; if (typeof renderVehicles3D === 'function') renderVehicles3D(); }
      }
      return v;
    };
}
// Old saves: heavy machines on old bays go to their new ones (once)
function parkMoveOld() {
      if (!state.vehicles || state.machineParkV === 3) return;
      const oldSpots = [[26.5, 0.6], [26.5, -4.6], ...(typeof YARD_SLOTS !== 'undefined' ? YARD_SLOTS : []), ...((typeof rwParkingSlots === 'function' && rwParkingSlots()) || [])];
      state.vehicles.forEach(v => {
        if (!PARK_HEAVY.has(v.kind)) return;
        if (!oldSpots.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 0.6)) return;
        const used = new Set(state.vehicles.filter(o => o !== v).map(o => `${o.x},${o.z}`));
        const bay = parkBaysFor(v.kind).find(([x, z]) => !used.has(`${x},${z}`));
        if (bay) Object.assign(v, { x: bay[0], z: bay[1], rotY: bay[2] });
      });
      state.machineParkV = 3;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }
window.addEventListener('DOMContentLoaded', () => { setTimeout(() => { try { parkMoveOld(); } catch (e) { console.warn('machinepark:', e); } }, 50); });
// The Machine Park counts as a parking area (a road, for the route planner; nothing grows or is dug there)
if (typeof inParkingArea === 'function') {
  const parkBaseIn = inParkingArea;
  inParkingArea = function (x, z, r = 0) {
      return parkBaseIn(x, z, r) || MACHINE_PARK.some(P => x > P.x0 - r && x < P.x1 + r && z > P.z0 - r && z < P.z1 + r);
    };
}

// --- Parked machines are solid on foot ------------------------------------------------------------------
let parkObs = [], parkObsKey = '';
function parkObstaclesFrame() {
      if (!state.vehicles || typeof worldObstacles === 'undefined' || typeof vehicleMeshes === 'undefined') return;
      const list = state.vehicles.filter(v => PARK_HEAVY.has(v.kind) && v.id !== state.riding && vehicleMeshes[v.id]);
      const key = list.map(v => `${v.id}:${v.x},${v.z},${v.rotY || 0}`).join('|') + '|' + state.riding;
      if (key === parkObsKey) return;
      parkObsKey = key;
      if (parkObs.length) { worldObstacles = worldObstacles.filter(o => !o.parkedMachine); parkObs = []; }
      list.forEach(v => {
        const m = vehicleMeshes[v.id], d = typeof drvSize === 'function' ? drvSize(v, m) : { len: 6, half: 1.5, cx: 0 };
        const a = v.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a), n = Math.max(2, Math.ceil(d.len / (d.half * 1.6)));
        for (let i = 0; i < n; i++) {
          const s = d.cx - d.len / 2 + d.half * 0.9 + (d.len - d.half * 1.8) * (n > 1 ? i / (n - 1) : 0.5);
          const o = { x: v.x + fx * s, z: v.z + fz * s, r: d.half * 0.95, parkedMachine: v.id };
          parkObs.push(o);
        }
      });
      if (parkObs.length) addObstacle(parkObs); else obstacleVersion++;
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(parkObstaclesFrame);
// (the planner's own box for parked machines already keeps a driven machine clear: don't count them twice
// when it plans, or the bays' narrow aisles close)
if (typeof pathBlockedGrid === 'function') {
  const parkBaseBlocked = pathBlockedGrid;
  pathBlockedGrid = function (to, from) {
      if (!parkObs.length || !state.riding) return parkBaseBlocked(to, from);
      const keep = worldObstacles;
      worldObstacles = keep.filter(o => !o.parkedMachine);
      try { return parkBaseBlocked(to, from); } finally { worldObstacles = keep; }
    };
}
