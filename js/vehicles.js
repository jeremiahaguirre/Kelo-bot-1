// Kelo-bot-1 — js/vehicles.js
// Loaded after storehouse.js. Things like a dump truck or a canoe are used, not carried:
// they are parked (land vehicles in a gravel yard east of the Post Office, boats off the dock),
// and Kelo-1 walks to them, climbs in and drives. With a dump truck and an excavator he really
// hauls dirt: the excavator scoops it into the truck and he drives the load to the Disposal Pit.
// Without a boat, wading into the lake teaches him he can't breathe underwater.

// Models come from js/gearmodels.js at full size; `scale` and `seatY` are only for anything without one
const VEHICLE_TYPES = [
  { kind: 'mixer', re: /concrete mixer truck|cement mixer truck|ready.?mix truck|transit mixer/i, mode: 'land', speed: 1.8, scale: 3.2, seatY: 1.1 },
  { kind: 'truck', re: /dump ?truck/i, mode: 'land', speed: 2.0, scale: 3.2, seatY: 1.1 },
  { kind: 'excavator', re: /excavator|digger|backhoe/i, mode: 'land', speed: 1.1, scale: 3.2, seatY: 1.0 },
  { kind: 'boat', re: /\b(boat|canoe|kayak|raft|rowboat|sailboat|paddle ?board)\b/i, mode: 'water', speed: 1.6, scale: 2.6, seatY: 0.25 },
  { kind: 'scooter', re: /\b(e-?scooter|electric scooter|scooter)\b/i, mode: 'land', speed: 2.35, scale: 1.0, seatY: 0.215, standRide: true },
  { kind: 'bike', re: /\b(bike|bicycle|skateboard)\b/i, mode: 'land', speed: 1.8, scale: 2.2, seatY: 0.3 },
  { kind: 'snowmobile', re: /snowmobile|snow ?machine/i, mode: 'snow', speed: 2.2, scale: 2.6, seatY: 0.6 },
  { kind: 'air', re: /helicopter|hot.?air balloon|glider|gyrocopter/i, mode: 'air', speed: 2.8, scale: 2.8, seatY: 0.6 }
];
// The vehicle yard: a gravel lot east of the Post Office (vehicles face +x). Its north part (z -2.9 to
// 3.1) is the aisle and the forklift's way to the Post Office's crate pad at its west end (SITE.poCratePad);
// the bays are in a row along the south strip, which runs 3.3 units further east than the rest (to x 35.5)
// so it holds two pickups nose to tail (Jeremiah, 2026-12-15: "yard option B, two bays"), clear of Main
// Street's east end and the Town bypass's start at its west end and of Workshop Road's start.
const VEHICLE_YARD = { minX: 17.4, maxX: 32.2, minZ: -6.2, maxZ: 3.8, south: { maxX: 35.5, maxZ: -2.9 } };
const YARD_SLOTS = [[24.2, -4.6], [31.95, -4.6]];
// The bays before 2026-12-15: a vehicle an old save left on one that is no longer a bay re-parks
const YARD_OLD_SLOTS = [[21.4, -4.6], [21.4, 2.2], [28.4, -4.6], [28.4, 2.2]];
// Is (x, z) in the yard (grown by r)? The main lot, or its longer south strip.
function inVehicleYard(x, z, r = 0) {
      const y = VEHICLE_YARD, s = y.south;
      return x > y.minX - r && z > y.minZ - r && (x < y.maxX + r && z < y.maxZ + r || x < s.maxX + r && z < s.maxZ + r);
    }
// Is (x, z) on the crate pad, its aisle or its turning circle (pad grows them)? Nothing parks there.
function onCratePadWay(x, z, pad = 0) {
      const C = SITE.poCratePad, A = C.aisle;
      if (Math.abs(x - C.x) < 0.8 * 1.6 + pad && Math.abs(z - C.z) < 0.78 * 1.6 + pad) return true;
      if (x > A.minX - pad && x < A.maxX + pad && z > A.minZ - pad && z < A.maxZ + pad) return true;
      return Math.hypot(x - C.turn.x, z - C.turn.z) < C.turn.r + pad;
    }
// Where the ferry pier comes to the shore (js/longterm-world.js: x 8.1 to 12.9 from z 8.45): kept free before it is built too. The bicycle stood
// there, in the finished pier, and he could not get to it any more
function onPierFoot(x, z, pad = 0) { return x > 7.5 - pad && x < 13.5 + pad && z > 7.3 - pad; }
// The yard before the garage hall's doors and behind bay 1's and 2's back doors (js/workshopnorth.js GARAGE_HALL, 90, -127), and the haul way along it:
// nothing is parked there. With the airplane on the helipad the helicopter stood before bay 1: neither the dump truck nor the low-loader got by, BUG-432
const HALL_YARD = { x0: 62, x1: 112, z0: -166, z1: -84 };
function onHallYard(x, z, pad = 0) { const Y = HALL_YARD; return x > Y.x0 - pad && x < Y.x1 + pad && z > Y.z0 - pad && z < Y.z1 + pad; }
// The ground behind the town, from Pass Road to West Road: no road, but the big trucks' only way west there. Nothing is parked on it: with both of the
// yard's bays taken his bicycle's place was (24.8, -29.8), and no truck had a way to West Road (BUG-685)
const TOWN_BACK_WAY = { half: 3.9, pts: [[62, -31], [44, -30], [9, -28], [-36, -28]] };   // (half: the widest rig's 2.8 and a hand's room each side)
function onTownBackWay(x, z, pad = 0) { return sitePolylineDistance(TOWN_BACK_WAY.pts, x, z) < TOWN_BACK_WAY.half + pad; }
// Helicopters need room for their rotors: a helipad past the yard. Balloons launch from the meadow.
const AIR_SLOTS = [[SITE.helipad.x, SITE.helipad.z]];   // (map 2026: the helipad's own site, js/sitedata.js SITE.helipad; it was at 38.5, -2)
// (map 2026: the balloon field is the open west meadow, js/sitedata.js SITE.balloonField; the spots it
// had before, west of the Bean & Byte, are old: a balloon parked there moves to the field)
const BALLOON_SLOTS = [[SITE.balloonField.x, SITE.balloonField.z]];
const BALLOON_OLD_SLOTS = [[-24.0, -2.5], [-28.8, 1.6]];
const PAD_RADIUS = 4.8;
// Boats tie up at the dock stern first, bow out toward the lake: the rowboat's and the kayak's middle 3 u (half their
// 3.75 m) and a hand's width off its edge, the 4.8 m canoe further out. (At 11.6 the stern lay 1.3 u inside
// the dock.)
// (2026-12-22: the dock and its berths moved out with the shore, DOCK_OUT; they were at z 8 and 13.2)
const DOCK_OUT = 5.0;
const DOCK_SLOTS = [[2.2, 18.2], [5.4, 18.2], [-1.0, 18.2]];
const BOAT_ROT_Y = -Math.PI / 2;

// Keep trees and rocks off the yard (js/scene.js asks before placing scenery)
function inParkingArea(x, z, r = 0) {
      return inVehicleYard(x, z, r)
        || [...AIR_SLOTS, ...BALLOON_SLOTS].some(([px, pz]) => Math.hypot(x - px, z - pz) < PAD_RADIUS + r)
        || onScooterDock(x, z, r);
    }
// The e-scooter's dock and the spot he stands at to plug it in (SITE.scooterDock): nothing else parks or grows there
function onScooterDock(x, z, pad = 0) {
      const D = SITE.scooterDock;
      return x > D.x - 1.6 - pad && x < D.x + 0.8 + pad && z > Math.min(D.postZ, D.z) - 0.9 - pad && z < D.z + 0.9 + pad;
    }

function parkingSlotsFor(type, name = '') {
      if (type.mode === 'water') { const out = Math.max(0, Math.round((boatHalfLength(name) - 3.04) * 10) / 10); return out ? DOCK_SLOTS.map(([x, z]) => [x, z + out]) : DOCK_SLOTS; }
      if (type.mode === 'air') return /balloon/i.test(name) ? BALLOON_SLOTS : AIR_SLOTS;
      if (type.kind === 'scooter') return typeof scooterDockSlots === 'function' ? scooterDockSlots() : [[-4.2, -10.8, Math.PI / 2]];
      return YARD_SLOTS;
    }
const WATER_LEVEL = -0.18;

const vehicleMeshes = {};
let dockGroup = null;

// (kept by name: every vehicle in the world is asked for several times a frame while he drives, a dozen text patterns each time)
const vehTypeKept = { n: -1, by: new Map() };
function vehicleTypeFor(name) {
      const K = vehTypeKept, n = VEHICLE_TYPES.length + (typeof tripVehicleType === 'function' ? 1000 : 0);
      if (K.n !== n || K.by.size > 2000) { K.n = n; K.by.clear(); }
      let t = K.by.get(name);
      if (t === undefined) K.by.set(name, t = vehicleTypeSort(name));
      return t && t.trailer ? { ...t } : t;   // (a trailer's is its own each time, as before)
    }
// Half a boat's length, as drawn: its berth is that far out, so that its stern lies at the boards and not over them (the sea kayak he
// builds himself, 17 ft, lay 0.9 over the dock and he stood in it, BUG-348)
function boatHalfLength(name) { return /canoe/i.test(name || '') ? 3.84 : /sea kayak/i.test(name || '') ? 4.17 : 3.01; }
function vehicleTypeSort(name) {
      // Trailers and pickups are vehicles; fuel, straps and other accessories named after one are not (js/trips.js)
      const sorted = typeof tripVehicleType === 'function' ? tripVehicleType(name) : undefined;
      if (sorted !== undefined) return sorted;
      return VEHICLE_TYPES.find(v => v.re.test(String(name || ''))) || null;
    }

function findVehicle(kind) {
      return state.vehicles.find(v => v.kind === kind) || null;
    }

// How much room each kind takes where it stands, as drawn (units: length, width, how far its middle is ahead of its point), for one
// whose model is not in yet (measured in the game, 2026-12-22)
const PARK_ROOM = { truck: [12.85, 5.05, 0.34], pickup: [7.75, 3.4, -0.2], excavator: [11.3, 4.4, 3.17], mixer: [15.3, 5.25, -1.9], dozer: [8.7, 5.3, 0.2], grader: [16.2, 5.55, -1], soilroller: [6.6, 3.7, -0.2], tandemroller: [4.05, 2.35, 0],
  paver: [9.45, 5, -0.3], wrecker: [16.4, 5.15, 0], farmtractor: [7.9, 4.05, 0.25], farmbigtractor: [13.5, 7.15, 0.2], combine: [14.4, 6.5, -0.8], graintruck: [13, 5.1, 0], boat: [6, 2.6, 0], trailer: [7.1, 2.7, 0.65], snowmobile: [4.7, 2.35, 0],
  bike: [3.75, 2.35, 0], scooter: [2, 1.1, 0], forklift: [6, 2.4, 0], kart: [3, 2.2, 0], lowloader: [25.8, 5.2, -6.25] };
const PARK_GAP = 0.2;   // (what is kept between two of them: the yard's two pickup bays are 0.25 u apart)
const PARK_WALK = 2.3;  // (and between two heavy machines: he walks in between to climb in, js/scene.js 0.73 u either side of him)
function parkRoomOf(kind, v) {
      // (the boat he is out in: measured with its oars laid in, as it lies at the dock; with them out it fitted none of its berths)
      const m = v && typeof vehicleMeshes !== 'undefined' && !(kind === 'boat' && state.riding === v.id) ? vehicleMeshes[v.id] : null, E = m && typeof vsExtent === 'function' ? vsExtent(v.id, m) : null;
      if (E) return [E.x1 - E.x0, E.half * 2, (E.x0 + E.x1) / 2];
      return PARK_ROOM[kind] || [7.5, 3, 0];
    }
function parkRoomBox(room, x, z, rot) {
      const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
      return { x: x + c * room[2], z: z - s * room[2], ux: c, uz: -s, hl: room[0] / 2, hw: room[1] / 2 };
    }
// Would a vehicle of this type stand in another one at (x, z, rotY)? By the room each really takes. (By distances between their
// middles a snowmobile's place lay inside the pickup's bay, and the pickup could not get out, BUG-233)
function parkingSlotOccupied(x, z, type, others, rotY) {
      const minDist = type && type.mode === 'air' ? PAD_RADIUS : 1.2, kind = type && type.kind;
      const same = (state.vehicles || []).find(v => v.kind === kind && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id]);
      // (a boat's berth names no turn: it lies with its stern to the dock. Taken as lying across, two of the three berths were never free
      // beside a boat, and the canoe and the kayak lay past the dock's end, 6 u from its boards, BUG-348)
      const turn = rotY === undefined && type && type.mode === 'water' ? BOAT_ROT_Y : rotY;
      const mine = type ? parkRoomBox(parkRoomOf(kind, same), x, z, turn) : null;
      const heavy = k => typeof PARK_HEAVY !== 'undefined' && PARK_HEAVY.has(k);
      return others.some(o => {
        if (!o || !Number.isFinite(o.x)) return false;
        if (Math.hypot(o.x - x, o.z - z) < minDist) return true;
        return Boolean(mine && typeof vsInto === 'function' && vsInto(mine, parkRoomBox(parkRoomOf(o.kind, o), o.x, o.z, o.rotY), heavy(kind) && heavy(o.kind) ? PARK_WALK : PARK_GAP) > 0);
      });
    }

// Water anywhere under a land vehicle's spot or where he climbs in: the slot's corners (half the spacing round
// it) and the boarding points on both sides (js/vehicles.js boardingSpot: 1.9 u out from the seat, plus a margin).
// Only the middle was checked: a 4WD parked at (51.6, 3.9) had its boarding spot (49.8, 0.4) in deep lake water.
function parkSpotWet(x, z, rot, spacing) {
      if (typeof getAnalyticalGroundHeight !== 'function') return false;
      const h = spacing / 2, c = Math.cos(rot || 0), sn = Math.sin(rot || 0);
      // (local a along the body, b across it: world = (x + c*a + sn*b, z - sn*a + c*b), boardingSpot's frame)
      const pts = [[0, 0], [h, h], [h, -h], [-h, h], [-h, -h], [0, -2.6], [0, 2.6], [0, -4.2], [0, 4.2]];
      return pts.some(([a, b]) => getAnalyticalGroundHeight(x + c * a + sn * b, z - sn * a + c * b) < WATER_LEVEL + 0.1);
    }
function overflowParkingSlot(slots, type, others) {
      const anchor = slots && slots.length ? slots[slots.length - 1] : [21.4, -4.6, 0];
      const baseRot = anchor[2] !== undefined ? anchor[2] : (type && type.mode === 'water' ? BOAT_ROT_Y : 0);
      if (type && type.mode === 'water') {
        for (let step = 1; step <= 24; step++) {
          for (const dir of [-1, 1]) {
            const x = Math.round((anchor[0] + dir * step * 3.2) * 10) / 10;
            const z = anchor[1];
            if (!parkingSlotOccupied(x, z, type, others, baseRot)) return [x, z, baseRot];
          }
        }
      }
      const spacing = type && type.mode === 'air' ? PAD_RADIUS * 2.2 : (typeof PARK_HEAVY !== 'undefined' && type && PARK_HEAVY.has(type.kind) ? 6.4 : 3.6);
      const land = type && (type.mode === 'land' || type.mode === 'snow') && !(typeof PARK_HEAVY !== 'undefined' && PARK_HEAVY.has(type.kind));
      for (let ring = 1; ring <= 12; ring++) {
        for (let dx = -ring; dx <= ring; dx++) {
          for (let dz = -ring; dz <= ring; dz++) {
            if (Math.abs(dx) !== ring && Math.abs(dz) !== ring) continue;
            const x = Math.round((anchor[0] + dx * spacing) * 10) / 10;
            const z = Math.round((anchor[1] + dz * spacing) * 10) / 10;
            if (type && type.mode === 'air' ? !airSpotClear(x, z) : typeof PATH_MIN_X === 'number' && (x < PATH_MIN_X + 2 || x > PATH_MAX_X - 2 || z < PATH_MIN_Z + 2 || z > PATH_MAX_Z - 2)) continue;
            if (parkSpotWet(x, z, baseRot, spacing)) continue;
            if (typeof townBuildingAt === 'function' && townBuildingAt(x, z, 1.5)) continue;
            if (typeof mapLayoutCovers === 'function' && mapLayoutCovers(x, z, 1.5)) continue;
            if (typeof keloRoadAt === 'function' && ((keloRoadAt(x, z) || {}).through || (typeof onShoreWay === 'function' && onShoreWay(x, z)))) continue;
            if (onCratePadWay(x, z, 1.5)) continue;
            if (onPierFoot(x, z, 2)) continue;
            if (onHallYard(x, z, 2)) continue;
            if (onTownBackWay(x, z, 2)) continue;
            if (onScooterDock(x, z, 1.5)) continue;
            if (typeof onRunwayReserve === 'function' && onRunwayReserve(x, z, 1.5)) continue;
            // (and clear of the Workshop's buildings: this runs on load before their walls exist as obstacles,
            // and an overflow slot once put a second forklift through the hangar's east wall)
            if (typeof workshopBuildingAt === 'function' && workshopBuildingAt(x, z, 2)) continue;
            if (land && !overflowBoxClear(x, z, others)) continue;
            if (!parkingSlotOccupied(x, z, type, others, baseRot)) return [x, z, baseRot];
          }
        }
      }
      return [anchor[0] + spacing, anchor[1], baseRot];
    }
// Room for a helicopter to stand beside its pad: level, no road, nothing in the way. (The pad lies off the walking grid, and every spot by it was
// refused: with the airplane on the pad the helicopter stood 130 u off, in the low-loader's way, BUG-432)
function airSpotClear(x, z) {
      const h = getAnalyticalGroundHeight(x, z), R = PAD_RADIUS;
      for (let a = 0; a < 8; a++) for (const r of [R * 0.6, R + 0.4]) {
        const px = x + Math.cos(a * Math.PI / 4) * r, pz = z + Math.sin(a * Math.PI / 4) * r;
        if (Math.abs(getAnalyticalGroundHeight(px, pz) - h) > 0.35 || (typeof keloRoadAt === 'function' && keloRoadAt(px, pz))) return false;
      }
      return typeof worldObstacles === 'undefined' || !worldObstacles.some(o => !o.parkedMachine && !o.drawn && Math.hypot(o.x - x, o.z - z) < R + (o.hw !== undefined ? Math.hypot(o.hw, o.hd) : Math.abs(o.r || 0)));
    }
// A place off its pad where the helicopter may set down, anywhere in the valley as it is today: level and dry, no road, no rails, no runway, no field, nothing
// solid or drawn under its rotor, no vehicle, no animal. (The old ground's edge at x 86 was the end of the world to it: from its pad at x 205 there was no
// place for a practice round at all, and every landing further east was moved back into the old valley, BUG-774)
const AIR_LANDING = { edge: 12, dry: 0.3, high: 0.6, rails: 6, short: 4.2 };   // (short: it comes down as far as that from the place it was sent to, its rotor stood in a tree beside it)
function airLandingClear(x, z) {
      const V = SITE.valley, L = AIR_LANDING, R = PAD_RADIUS + L.short, S = L.short;
      if (x < V.minX + L.edge || x > V.maxX - L.edge || z < V.minZ + L.edge || z > V.maxZ - L.edge) return false;
      if (getAnalyticalGroundHeight(x, z) < WATER_LEVEL + L.dry || ![[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]].every(([a, b]) => airSpotClear(x + a, z + b))) return false;
      if (typeof offLimits === 'function' && offLimits(x, z, R)) return false;
      if (typeof onRunwayReserve === 'function' && onRunwayReserve(x, z, R)) return false;
      if (typeof sitePolylineDistance === 'function' && SITE.railCorridor && sitePolylineDistance(SITE.railCorridor.pts, x, z) < R + L.rails) return false;
      const F = typeof farmSite === 'function' ? farmSite() : null;
      if (F && x > F.minX - R && x < F.maxX + R && z > F.minZ - R && z < F.maxZ + R) return false;
      if ((state.vehicles || []).some(o => Math.hypot(o.x - x, o.z - z) < R + PAD_RADIUS)) return false;
      if (typeof vsLivingNear === 'function') { const near = []; vsLivingNear(x, z, R + 2, near); if (near.length) return false; }
      if (typeof flyTopAt === 'function') for (let dx = -R; dx <= R; dx += R / 4) for (let dz = -R; dz <= R; dz += R / 4) if (Math.hypot(dx, dz) <= R + 0.1 && flyTopAt(x + dx, z + dz) > getAnalyticalGroundHeight(x + dx, z + dz) + L.high) return false;
      return true;
    }
// An overflow spot for a land vehicle (not a heavy machine, which has its own bays): room for a pickup,
// the longest of them (7.47 by 2.8 units, facing +x, 3.95 behind its point), with 0.25 to spare, clear of
// the yard's bays, of every other vehicle parked the same way and of every road (2026-12-15: with two
// bays, overflow is common, and spots 3.6 apart put pickups into each other and onto the bays).
const OVERFLOW_BOX = { back: 3.95 + 0.25, front: 3.52 + 0.25, half: 1.40 + 0.25 };
function overflowBoxClear(x, z, others) {
      const B = OVERFLOW_BOX, a = [x - B.back, z - B.half, x + B.front, z + B.half];
      const hit = ([bx, bz], r) => {
        const along = Math.abs(Math.sin(r || 0)) < 0.1;
        const b = along ? [bx - 3.95, bz - 1.40, bx + 3.52, bz + 1.40] : [bx - 3.95, bz - 3.95, bx + 3.95, bz + 3.95];
        return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      };
      if (YARD_SLOTS.some(sl => hit(sl, 0))) return false;
      if (others.some(o => o && typeof o.x === 'number' && hit([o.x, o.z], o.rotY))) return false;
      // and every part of it on dry ground, off roads, the forklift's way, the dock, buildings and the runway
      for (let px = a[0]; px <= a[2] + 1e-9; px += (a[2] - a[0]) / 8) for (let pz = a[1]; pz <= a[3] + 1e-9; pz += (a[3] - a[1]) / 3) {
        // (the shore's gravel is a yard as well as a road: free but for the ways across it)
        const road = typeof keloRoadAt === 'function' && keloRoadAt(px, pz); if (road && (!road.area || onShoreWay(px, pz))) return false;
        if (onCratePadWay(px, pz) || onScooterDock(px, pz) || onTownBackWay(px, pz)) return false;
        if (typeof getAnalyticalGroundHeight === 'function' && getAnalyticalGroundHeight(px, pz) < WATER_LEVEL + 0.1) return false;
        if (typeof townBuildingAt === 'function' && townBuildingAt(px, pz, 0.3)) return false;
        if (typeof mapLayoutCovers === 'function' && mapLayoutCovers(px, pz, 0.3)) return false;
        if (typeof workshopBuildingAt === 'function' && workshopBuildingAt(px, pz, 0.3)) return false;
        if (typeof onRunwayReserve === 'function' && onRunwayReserve(px, pz, 0)) return false;
      }
      return true;
    }

function pickFreeParkingSlot(slots, type, name = '', excludeVehicle = null) {
      const others = (state.vehicles || []).filter(o => o !== excludeVehicle && (!excludeVehicle || o.id !== excludeVehicle.id));
      const list = slots && slots.length ? slots : YARD_SLOTS;
      const free = list.find(([sx, sz, sr]) => !parkingSlotOccupied(sx, sz, type, others, sr));
      if (free) return free;
      return overflowParkingSlot(list, type, others);
    }

function homeBayFor(v) {
      if (!v) return null;
      const type = vehicleTypeFor(v.name);
      if (!type) return null;
      const slots = parkingSlotsFor(type, v.name);
      if (!slots || !slots.length) return null;
      const others = (state.vehicles || []).filter(o => o !== v && o.id !== v.id);
      const current = slots.find(([sx, sz, sr]) => Math.hypot(v.x - sx, v.z - sz) < 1.2 && !parkingSlotOccupied(sx, sz, type, others, sr));
      const slot = current || pickFreeParkingSlot(slots, type, v.name, v);
      return { x: slot[0], z: slot[1], rotY: slot[2] !== undefined ? slot[2] : (type.mode === 'water' ? BOAT_ROT_Y : 0) };
    }

const VEHICLE_FUEL_NEW = 12;   // percent of its tank
// A new vehicle arrives: give it a parking spot instead of a shelf
function registerVehicle(name) {
      const type = vehicleTypeFor(name);
      // A second gift with the same name gets its own spot too
      if (!type || state.vehicles.filter(v => v.name === name).length >= Math.max(1, ownedItemNames().filter(n => n === name).length)) return null;
      const slots = parkingSlotsFor(type, name);
      const slot = pickFreeParkingSlot(slots, type, name);
      const [x, z] = slot;
      const rotY = slot[2] !== undefined ? slot[2] : (type.mode === 'water' ? BOAT_ROT_Y : 0);
      // New vehicles arrive with a little fuel, enough to get to the pump, as from a dealer (BUG-297; aircraft and the
      // balloon empty: js/knowhow.js); electric scooters arrive charged at the dock
      // (two vehicles that came in the same millisecond could draw the same number: each was taken for the other when it was parked)
      let n = Math.floor(Math.random() * 1000), id;
      do id = 'veh-' + Date.now() + '-' + n++; while (state.vehicles.some(o => o.id === id));
      const v = { id, name, kind: type.kind, x, z, rotY, load: 0, fuel: type.mode === 'air' ? 0 : VEHICLE_FUEL_NEW, wear: 0 };
      if (type.kind === 'scooter') { v.charge = 100; v.plugged = true; }
      state.vehicles.push(v);
      state.unstoredItems = state.unstoredItems.filter(n => n !== name);
      renderVehicles3D();
      return v;
    }

// What wheels stand on at (x, z): a road's drawn top where one is laid (js/roads.js; they were 3 to 6 cm down in the asphalt), else
// the ground. (Not a kerb's top: this is asked under an axle's middle, not under its wheels.)
function wheelFloorAt(x, z) {
      const y = getIslandGroundHeight(x, z), r = typeof roadSurfaceTopAt === 'function' ? roadSurfaceTopAt(x, z) : null, s = wheelSlabAt(x, z);
      if (s !== null && s > y && !(r !== null && r > s)) return s;
      return r !== null && r > y - 0.05 && r < y + 0.12 ? r : y;
    }
// The concrete they drive on by the buildings: the Workshop hangar's floor, its apron and the road behind it, the north yard's
// halls. Without it a truck stood 12 cm down in the hangar's floor and its low parts went through the slab (BUG-481)
function wheelSlabAt(x, z) {
      const H = typeof WORKSHOP_HANGAR !== 'undefined' ? WORKSHOP_HANGAR : null;
      if (H && typeof WS_F1 === 'number' && Math.abs(x - H.x) < H.w / 2 && Math.abs(z - H.z) <= H.d / 2) return WORKSHOP_PAD_Y + WS_F1;
      const s = typeof workshopSlabTopAt === 'function' ? workshopSlabTopAt(x, z) : null;
      const h = s !== null ? s : typeof hallFloorAt === 'function' ? hallFloorAt(x, z) : null;
      return h !== null ? h : typeof quarryFloorAt === 'function' ? quarryFloorAt(x, z) : null;   // (the quarry's weighbridge, js/quarry.js, BUG-558)
    }
// Under its two axles, `half` before and behind its middle, the mean of both: parked and ridden alike, on both of them (BUG-501: parked it
// stood on the ground under its middle, and across a kerb it dropped 10 cm as he took it)
// mid: how far before the vehicle's own middle its wheels' middle lies. How it leans is worked out with it, for that lifts or drops its middle
// (asked half before and half behind its own middle instead, a grader stood with its front wheels 24 cm off a steep bank). The answer stays in _axles
const _axles = { y: 0, pitch: 0 }, _axleAt = new THREE.Vector3();
function axlesStand(x, z, yaw, half, mid = 0) {
      const c = Math.cos(yaw), s = -Math.sin(yaw); let f = 0, b = 0, k = 1;
      for (let i = 0; i < 3; i++) {   // (leaning, its wheels stand nearer together on the map: asked again there)
        const p = (mid + half) * k, q = (mid - half) * k;
        f = wheelFloorAt(x + c * p, z + s * p); b = wheelFloorAt(x + c * q, z + s * q);
        _axles.pitch = Math.max(-0.35, Math.min(0.35, Math.asin(Math.max(-1, Math.min(1, (f - b) / (2 * half))))));
        const was = k; k = Math.cos(_axles.pitch); if (Math.abs(k - was) < 0.002) break;
      }
      _axles.y = (f + b) / 2 - mid * Math.sin(_axles.pitch);
      return _axles;
    }
function axlesGroundY(x, z, yaw, half, mid = 0) { return axlesStand(x, z, yaw, half, mid).y; }
// Half its wheelbase, from its wheels, and where the middle of them is
function vehHalfBase(m, wheels = null) {
      const rs = vehicleRideStates.get(m); if (!wheels && rs) return rs.halfBase;
      const [lo, hi] = vehWheelEnds(m, wheels); return hi >= lo ? Math.max(0.6, (hi - lo) / 2) : 1.2;
    }
function vehMidBase(m, wheels = null) {
      const rs = vehicleRideStates.get(m); if (!wheels && rs) return rs.midBase || 0;
      const [lo, hi] = vehWheelEnds(m, wheels); return hi - lo > 1.2 ? (hi + lo) / 2 : 0;   // (one wheel only is counted on what stands on tracks: it says nothing)
    }
function vehWheelEnds(m, wheels) {
      // (in the vehicle's own frame: a concrete mixer's hang in a group 1.6 times as big, and its axles were asked 3.8 m too near together)
      let lo = Infinity, hi = -Infinity;
      const take = o => { let x = o.position.x; if (o.parent && o.parent !== m && o.parent.updateMatrix) { _axleAt.copy(o.position); for (let q = o.parent; q && q !== m; q = q.parent) { q.updateMatrix(); _axleAt.applyMatrix4(q.matrix); } x = _axleAt.x; } lo = Math.min(lo, x); hi = Math.max(hi, x); };
      if (wheels) wheels.forEach(take); else if (m.traverse) m.traverse(o => { if (o.userData && o.userData.wheelRadius) take(o); });
      return [lo, hi];
    }
function vehicleGroundY(v) {
      const type = vehicleTypeFor(v.name), m = vehicleMeshes[v.id];
      const ground = m && type && (type.mode === 'land' || type.mode === 'snow') ? axlesGroundY(v.x, v.z, v.rotY || 0, vehHalfBase(m), vehMidBase(m)) : wheelFloorAt(v.x, v.z);
      return type && type.mode === 'water' ? Math.max(ground, WATER_LEVEL) - 0.05 : ground;
    }

function buildVehicleMesh(v) {
      const type = vehicleTypeFor(v.name);
      const g = new THREE.Group();
      const model = buildItemModel3D(v.name, { label: false });
      if (model.userData.fullSize) {
        // Built at real size: just undo the miniature, and keep the moving parts handy
        model.userData.mini.scale.setScalar(1);
        vehicleFinish(model);
        g.add(model);
        Object.assign(g.userData, model.userData);
        return g;
      }
      model.scale.setScalar(type ? type.scale : 2.5);
      g.add(model);
      if (v.kind === 'truck') {
        // Dirt in the truck bed, shown when it is loaded
        const loadMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 1, flatShading: true }));
        loadMesh.scale.set(1.3, 0.7, 1.0);
        loadMesh.position.set(-0.2, 0.75, 0);
        g.add(loadMesh);
        g.userData.loadMesh = loadMesh;
      }
      if (v.kind === 'excavator') g.userData.boom = model.children.find(c => c.geometry && c.geometry.type === 'BoxGeometry' && c.rotation.z < -0.3) || null;
      return g;
    }

// Proper surfaces for the full-size vehicles: parts left on the plain default finish become glossy
// painted metal (it picks up the sky and the sun), and the near-black parts matte rubber and plastic.
// Parts with their own finish (chrome, glass, tyres, lamps, loads) keep it.
function vehicleFinish(root) {
      const done = new Set();
      root.traverse(o => {
        const m = o.isMesh && o.material;
        if (!m || Array.isArray(m) || done.has(m) || !m.isMeshStandardMaterial || m.map || m.transparent) return;
        done.add(m);
        if (m.roughness !== 0.55 || m.metalness !== 0 || (m.emissive && m.emissive.getHex() !== 0)) return;
        const c = m.color, lum = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
        if (lum < 0.03) { m.roughness = 0.78; return; }
        m.roughness = 0.36;
        m.metalness = 0.12;
      });
    }

// What a vehicle mesh left in the scene itself, not under the mesh (its boat wake rings, its headlight pool on
// the ground): taken out and disposed when the vehicle goes, however it goes (sold, or sunk in the Disposal Pit,
// js/disposal.js, which takes the mesh away itself)
function releaseVehicleSceneExtras(m) {
      const rs = m && typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
      if (!rs) return;
      if (rs.wakeRings) {
        rs.wakeRings.forEach(r => {
          scene.remove(r.mesh);
          if (r.mesh.material) r.mesh.material.dispose();
          if (r.mesh.geometry && r.mesh.geometry !== _wakeRingGeo) r.mesh.geometry.dispose();
        });
        rs.wakeRings = null;
      }
      if (rs.headPool) {
        scene.remove(rs.headPool);
        rs.headPool.geometry.dispose();
        rs.headPool.material.dispose();
        rs.headPool = null;
      }
    }

function renderVehicles3D() {
      if (!scene) return;
      Object.keys(vehicleMeshes).forEach(id => {
        if (!state.vehicles.some(v => v.id === id)) {
          const old = vehicleMeshes[id];
          releaseVehicleSceneExtras(old);
          // (the contact shadow and the headlight cone were made for this mesh alone)
          [old.userData.contactShadow, old.userData.headBeam].forEach(o => { if (o) { o.geometry.dispose(); o.material.dispose(); } });
          scene.remove(old);
          delete vehicleMeshes[id];
        }
      });
      state.vehicles.forEach(v => {
        let m = vehicleMeshes[v.id];
        if (!m) {
          m = buildVehicleMesh(v);
          // (a ground shadow and headlights for what drives on the ground: not boats, not aircraft, whose
          // mesh rises off the ground with them)
          const vt = vehicleTypeFor(v.name), grounded = vt && (vt.mode === 'land' || vt.mode === 'snow');
          if (grounded && !m.userData.contactShadow) {
            const sh = new THREE.Mesh(
              new THREE.CircleGeometry(v.kind === 'scooter' ? 0.55 : 1.5, 16).rotateX(-Math.PI / 2),
              new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false })
            );
            sh.position.y = 0.03;
            sh.scale.set(1.25, 1, 0.78);
            m.add(sh);
            m.userData.contactShadow = sh;
            const beamGeo = new THREE.ConeGeometry(0.9, 4.5, 10, 1, true);
            beamGeo.rotateZ(-Math.PI / 2);
            const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
            const beam = new THREE.Mesh(beamGeo, beamMat);
            beam.position.set(v.kind === 'scooter' ? 2.4 : 3.2, 0.55, 0);
            m.add(beam);
            m.userData.headBeam = beam;
          }
          scene.add(m);
          vehicleMeshes[v.id] = m;
        }
        if (m.userData.headBeam) {
          const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
          const riding = state.riding === v.id;
          m.userData.headBeam.material.opacity = riding && dark > 0.25 ? 0.16 * dark : 0;
          m.userData.headBeam.visible = m.userData.headBeam.material.opacity > 0.01;
        }
        if (state.riding !== v.id) {
          m.position.set(v.x, vehicleGroundY(v), v.z);
          m.rotation.y = v.rotY || 0;
          m.rotation.x = 0;   // no lean once parked
        }
        if (m.userData.loadMesh) { const rock = v.kind === 'truck' && typeof shotRockInTray === 'function' && shotRockInTray(v, m); m.userData.loadMesh.visible = (v.load || 0) > 0 && !rock; }   // (broken rock from the quarry: js/shotrock.js)
        if (!v.load && v.rock) delete v.rock;
        if (!v.load && v.stone) delete v.stone;
      });
      if (!dockGroup && state.vehicles.some(v => v.kind === 'boat')) buildDock3D();
    }

// Gravel ground, painted bay lines and a sign for the yard
function buildVehicleYard3D() {
      if (!terrainGroundMesh) return;
      const y = VEHICLE_YARD;
      const geo = terrainGroundMesh.geometry, pos = geo.attributes.position, col = geo.attributes.color;
      const gravel = new THREE.Color(0x9ca3af), dark = new THREE.Color(0x7c838f), pad = new THREE.Color(0x4b5563);
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vz = pos.getZ(i);
        if (!inParkingArea(vx, vz) || BALLOON_SLOTS.some(([px, pz]) => Math.hypot(vx - px, vz - pz) < PAD_RADIUS)) continue;
        const onPad = AIR_SLOTS.some(([px, pz]) => Math.hypot(vx - px, vz - pz) < PAD_RADIUS);
        const c = onPad ? pad : gravel.clone().lerp(dark, (Math.sin(vx * 3.1) * Math.cos(vz * 2.7) + 1) / 4);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      const paint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 });
      const lines = new THREE.Group();
      // The bays' outlines (a pickup is 7.47 long, 3.95 behind its bay point), laid in short pieces so
      // they follow the ground: the long sides, and an end line at each end and between the bays
      const bayZ0 = YARD_SLOTS[0][1] - 1.55, bayZ1 = YARD_SLOTS[0][1] + 1.55;
      const ends = [YARD_SLOTS[0][0] - 3.95 - 0.1, ...YARD_SLOTS.slice(1).map(([bx], i) => (YARD_SLOTS[i][0] + 3.52 + bx - 3.95) / 2), YARD_SLOTS[YARD_SLOTS.length - 1][0] + 3.52 + 0.02];
      [bayZ0, bayZ1].forEach(z => {
        for (let x = ends[0]; x < ends[ends.length - 1] - 0.3; x += 0.6) {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 0.12), paint);
          seg.position.set(x + 0.3, getAnalyticalGroundHeight(x + 0.3, z) + 0.03, z);
          lines.add(seg);
        }
      });
      ends.forEach(x => {
        for (let z = bayZ0; z < bayZ1 - 0.3; z += 0.6) {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.6), paint);
          seg.position.set(x, getAnalyticalGroundHeight(x, z + 0.3) + 0.03, z + 0.3);
          lines.add(seg);
        }
      });
      // Each helipad gets a painted ring and a big H
      const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.9 });
      AIR_SLOTS.forEach(([px, pz]) => {
        for (let k = 0; k < 28; k++) {
          const a = (k / 28) * Math.PI * 2, rx = px + Math.cos(a) * (PAD_RADIUS - 0.5), rz = pz + Math.sin(a) * (PAD_RADIUS - 0.5);
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.16), paint);
          seg.position.set(rx, getAnalyticalGroundHeight(rx, rz) + 0.03, rz);
          seg.rotation.y = -a + Math.PI / 2;
          lines.add(seg);
        }
        [[-0.9, 0, 0.3, 3.0], [0.9, 0, 0.3, 3.0], [0, 0, 1.5, 0.3]].forEach(([ox, oz, w, d]) => {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), yellow);
          bar.position.set(px + ox, getAnalyticalGroundHeight(px + ox, pz + oz) + 0.04, pz + oz);
          lines.add(bar);
        });
      });
      const sx = y.minX + 0.45,   // (between the street's lamp posts: one stood in front of its words)
         sz = y.maxZ + 0.6, sy = getAnalyticalGroundHeight(sx, sz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 }));
      post.position.set(sx, sy + 1.2, sz);
      const sign = makeSignMesh('VEHICLE YARD', { bg: '#1e3a8a', fg: '#f8fafc', width: 1.5, height: 0.3 });
      sign.position.set(sx, sy + 2.15, sz + 0.08);
      lines.add(post, sign);

      // Concrete wheel stops at the front of each bay + corner bollards + entry/exit aprons
      const stopMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.75 });
      const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 });
      const capMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.05, roughness: 0.3 });
      YARD_SLOTS.forEach(([bx, bz]) => {
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 2.1), stopMat);
        ws.position.set(bx + 2.4, getAnalyticalGroundHeight(bx + 2.4, bz) + 0.07, bz);
        ws.castShadow = false;
        lines.add(ws);
      });
      // (two corners lie in the ways out, Main Street's and Workshop Road's: that post stands beside the road, not in it)
      const offRoad = (cx, cz) => { for (let d = 0; d <= 6; d += 0.4) for (const s of [Math.sign(cz - (y.minZ + y.maxZ) / 2), -Math.sign(cz - (y.minZ + y.maxZ) / 2)]) { const z = cz + s * d; if (!inVehicleYard(cx, z, -0.05) && !(typeof KELO_ROADS !== 'undefined' && KELO_ROADS.some(r => !r.walkOnly && r.kind !== 'path' && roadCentreDistance(r, cx, z) < (r.w || 5.6) / 2 + 0.5))) return [cx, z]; } return [cx, cz]; };
      // (and none before the hangar's big door: his airplane, its trailer and the forklift come out there)
      const HG = typeof WORKSHOP_HANGAR !== 'undefined' ? WORKSHOP_HANGAR : null, atDoor = x => HG && Math.abs(x - HG.x) < HG.door.w / 2;
      [[y.minX, y.minZ], [y.south.maxX, y.minZ], [y.minX, y.maxZ], [y.maxX, y.maxZ]].filter(p => !atDoor(p[0])).map(p => offRoad(...p)).forEach(([cx, cz], bi) => {
        const cy = getAnalyticalGroundHeight(cx, cz);
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.9, 8), bollardMat);
        bol.position.set(cx, cy + 0.45, cz);
        bol.castShadow = false;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.14, 8), capMat);
        cap.position.set(cx, cy + 0.95, cz);
        cap.castShadow = false;
        if (bi === 0) cap.onBeforeRender = () => {
          const dark = typeof skyDarkness === 'function' ? skyDarkness() : 0;
          capMat.emissiveIntensity = 0.05 + dark * 1.4;
        };
        lines.add(bol, cap);
      });
      // Smooth gravel-to-yard entry/exit aprons connecting Main Street & Workshop Road
      const apronMat = floorMaterial('concrete', { color: 0xa29c91 });
      [[17.8, -3.6], [30.5, 2.6]].forEach(([ax, az]) => {
        const ap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 4.4), apronMat);
        ap.position.set(ax, getAnalyticalGroundHeight(ax, az) + 0.02, az);
        ap.castShadow = false;
        lines.add(ap);
      });

      scene.add(lines);
      // The painted lines and bars never move: one draw per material (js/perf.js)
      if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(lines);
    }

// Vehicles saved in the old yard beside the Storehouse, or at the old dock spots, move to the new ones
function reparkOldVehicles() {
      state.vehicles.forEach((v, idx) => {
        const type = vehicleTypeFor(v.name);
        if (!type) return;
        // (a loaded low-loader and the machine on its deck, or one part way up or down its ramps, stay where they were
        // saved: the haul carries on from there, js/lowloader.js llResumeLoads. Live: a rig saved loaded in the north
        // yard, on its through road, came back at its bay and the screen plant chained on it at a yard slot)
        if ((v.kind === 'lowloader' && v.load) || state.vehicles.some(r => r && r.kind === 'lowloader' && r.load === v.id)) return;
        if ((v.llHaul && (v.llHaul.onLowloader || v.llHaul.loadingOnto)) || (v.broken && (v.broken.onLowloader || v.broken.loadingOnto))) return;
        if (typeof planeOnItsWay === 'function' && planeOnItsWay(v)) return;   // (his airplane's trip goes on from where they stand, js/planehaul.js)
        const water = type.mode === 'water';
        // (also anything left where a town building now stands, or on the balloon field's old spot)
        // (a boat by the dock from a save made before the berths moved out, its stern inside the dock: out to a berth)
        // (and a boat left where the land south of the Workshop reaches now, 2026-12-22: siteShoreZ)
        // (or a boat beside the dock and not at one of its berths: the canoe and the kayak of older saves, BUG-348)
        const adrift = water && !parkingSlotsFor(type, v.name).some(([sx, sz]) => Math.hypot(v.x - sx, v.z - sz) < 1.2) && Math.abs(v.x - DOCK_DECK.x) < 14 && v.z > DOCK_DECK.z0 && v.z < DOCK_DECK.z1 + 6;
        const stale = water ? adrift || v.z > 8.5 && (v.z < 10.5 || v.z < siteShoreZ(v.x) + 2.5 || (v.z < DOCK_DECK.z1 + 2.7 && Math.abs(v.x - DOCK_DECK.x) < DOCK_DECK.len / 2 + 1.5)) : Math.hypot(v.x - STOREHOUSE.x, v.z - STOREHOUSE.z) < 7
          || (typeof townBuildingAt === 'function' && Boolean(townBuildingAt(v.x, v.z, 1.5)))
          || (typeof mapLayoutCovers === 'function' && mapLayoutCovers(v.x, v.z, 1.5))
          // (or inside Workshop North, where the overflow of a full yard put it until 2026-12-23; its own forklift lives there)
          || (type.mode !== 'air' && type.kind !== 'forklift' && typeof NORTH_BUILDING !== 'undefined' && Math.abs(v.x - NORTH_BUILDING.x) < NORTH_BUILDING.w / 2 + 0.5 && Math.abs(v.z - NORTH_BUILDING.z) < NORTH_BUILDING.d / 2 + 0.5)
          // (or on the LA line's rails, where nothing could drive on or off and the train went through it)
          || (v.z < -20 && typeof laExpansionOn === 'function' && laExpansionOn() && sitePolylineDistance(SITE.railCorridor.pts, v.x, v.z) < 5)
          // (or on the haul road and the north yard's roads, the only way over the range: road machines once
          // parked on the plant's west strip, and anything left in the yard where its roads now run)
          || (!water && type.mode !== 'air' && typeof keloRoadAt === 'function' && (Boolean((keloRoadAt(v.x, v.z) || {}).through) || onShoreWay(v.x, v.z)))
          // (or in town, where no vehicle stays since 2026-12-15: old saves' cars and machines go to the yard)
          || (!water && typeof inTownNoVehicles === 'function' && inTownNoVehicles(v.x, v.z, 0, type.kind === 'bike' || type.kind === 'scooter' || /scooter|bicycle|bike/i.test(v.name || '')))
          // (or on the Post Office's crate pad or the forklift's way to it: the yard's middle row, 2026-12-15)
          || (!water && type.mode !== 'air' && type.kind !== 'forklift' && onCratePadWay(v.x, v.z, 0.3))
          // (or on a yard bay that is no longer one, 2026-12-15)
          || (!water && type.mode === 'land' && YARD_OLD_SLOTS.some(([ox, oz]) => Math.hypot(v.x - ox, v.z - oz) < 1.2)
            && !YARD_SLOTS.some(([sx, sz]) => Math.hypot(v.x - sx, v.z - sz) < 1.2))
          || (!water && type.mode !== 'air' && onPierFoot(v.x, v.z, 1.5))
          // (or the e-scooter on a dock spot it had before, or anything else left on its dock now)
          || (type.kind === 'scooter' ? SITE.scooterDock.old.some(([ox, oz]) => Math.hypot(v.x - ox, v.z - oz) < 1.2) : !water && onScooterDock(v.x, v.z, 0.3))
          // (or the grain truck in the yard or behind it, across the way there, where it does not get out: js/farm.js parkingSlotsFor)
          || (type.kind === 'graintruck' && v.x > 14 && v.x < 62 && v.z > -40 && !(typeof farmSite === 'function' && farmSite()))
          // (or a helicopter before the garage hall's doors, and the quarry's two plants where they were parked until 2026-12-23, BUG-432, 343)
          || (type.kind === 'air' && onHallYard(v.x, v.z))
          || (typeof QM_PARK_OLD !== 'undefined' && QM_PARK_OLD[type.kind] && Math.hypot(v.x - QM_PARK_OLD[type.kind][0], v.z - QM_PARK_OLD[type.kind][1]) < 1.2)
          || (type.mode === 'air' && BALLOON_OLD_SLOTS.some(([bx, bz]) => Math.hypot(v.x - bx, v.z - bz) < 0.5));
        const minSep = type.mode === 'air' ? PAD_RADIUS : (typeof PARK_HEAVY !== 'undefined' && PARK_HEAVY.has(type.kind) ? 3.2 : 1.8);
        const stacked = state.vehicles.slice(0, idx).some(o => Math.hypot(o.x - v.x, o.z - v.z) < minSep);
        if (!stale && !stacked) return;
        const slots = parkingSlotsFor(type, v.name);
        const slot = pickFreeParkingSlot(slots, type, v.name, v);
        const rotY = slot[2] !== undefined ? slot[2] : (water ? BOAT_ROT_Y : 0);
        Object.assign(v, { x: slot[0], z: slot[1], rotY });
      });
    }

// The dock's boards: he walks on them (js/scene.js keloFloorAt); his feet were 0.38 u down in them, on the beach below
const DOCK_DECK = { x: 2.1, len: 8.5, z0: 13.0, z1: 14.92, top: 0.225 };
// The boards from the beach out to it, as wide as the dock: moved out with the shore it stood 2.5 u off the beach, he waded to it
// and could not get up (0.84 u over his feet), so he never rowed out
// (its foot lies on the dry gravel, 4 cm of board, and it rises 3 degrees to the deck)
const DOCK_WAY = { half: 0.96, z0: 9.3, y0: 0.07 };
function dockDeckTopAt(x, z) {
      if (!dockGroup || z > DOCK_DECK.z1 || z < DOCK_WAY.z0 || Math.abs(x - DOCK_DECK.x) > (z >= DOCK_DECK.z0 ? DOCK_DECK.len / 2 : DOCK_WAY.half)) return null;
      return z >= DOCK_DECK.z0 ? DOCK_DECK.top : DOCK_WAY.y0 + (DOCK_DECK.top - DOCK_WAY.y0) * (z - DOCK_WAY.z0) / (DOCK_DECK.z0 - DOCK_WAY.z0);
    }
function buildDock3D() {
      dockGroup = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0x9a6b3f, roughness: 0.9 });
      // A real dock: 1.2 m wide (DOCK_W 1.92 units; it was 0.75 m), its shore edge where it was (z 8.0),
      // widened out toward the boats, on two rows of posts
      const DOCK_W = DOCK_DECK.z1 - DOCK_DECK.z0, dockZ = DOCK_DECK.z0 + DOCK_W / 2;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(DOCK_DECK.len, 0.15, DOCK_W), wood);
      deck.position.set(DOCK_DECK.x, DOCK_DECK.top - 0.075, dockZ);
      dockGroup.add(deck);
      for (let i = 0; i < 6; i++) [dockZ - DOCK_W / 2 + 0.1, dockZ + DOCK_W / 2 - 0.1].forEach(pz => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8), wood);
        post.position.set(-1.9 + i * 1.6, -0.2, pz);
        dockGroup.add(post);
      });
      // (single boards across, with a finger's gap, on two bearers that lie on the beach and on posts in the water)
      const G = DOCK_WAY, run = DOCK_DECK.z0 - G.z0, tilt = Math.atan2(DOCK_DECK.top - G.y0, run), n = Math.round(run / 0.24), step = run / n, long = run / Math.cos(tilt);
      for (let i = 0; i < n; i++) {
        const z = G.z0 + (i + 0.5) * step, board = new THREE.Mesh(new THREE.BoxGeometry(G.half * 2, 0.06, step - 0.02), wood);
        board.position.set(DOCK_DECK.x, dockDeckTopAt(DOCK_DECK.x, z) - 0.03, z); board.rotation.x = -tilt; dockGroup.add(board);
      }
      [-1, 1].forEach(s => {
        const x = DOCK_DECK.x + s * (G.half - 0.12), bearer = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, long), wood);
        bearer.position.set(x, (G.y0 + DOCK_DECK.top) / 2 - 0.13, G.z0 + run / 2); bearer.rotation.x = -tilt; dockGroup.add(bearer);
        [10.6, 11.9].forEach(z => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 8), wood); post.position.set(x, -0.42, z); dockGroup.add(post); });
      });
      scene.add(dockGroup);
    }

// The height a land machine rides at: the ground under its two axles (not its centre alone), and climbing no faster
// than a tyre rolls up a step (VEH_CLIMB_RATE) nor dropping faster than VEH_DROP_RATE. From the centre alone it
// stepped a whole 15-21 cm curb in one frame (world-integrity #7). 1 u = 0.625 m.
const VEH_CLIMB_RATE = 1.6, VEH_DROP_RATE = 4.8;   // u/s: about 1 m/s up, 3 m/s down
function vehRideGroundY(m, centreY, t) {
      const u = m.userData || (m.userData = {});
      const rs = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
      const L = rs && rs.halfBase > 0 ? rs.halfBase : 0;
      // (while he gets on it stands where it stood, not where he is)
      const p = vehClimb && vehClimb.dir === 'in' && vehClimb.id === state.riding ? vehClimb.to : state.botPos;
      const want = L > 0 ? axlesGroundY(p.x, p.z, state.botRotY - Math.PI / 2, L, rs.midBase) : centreY;
      const dt = u.rideYT === undefined ? 0 : Math.max(0, Math.min(0.25, t - u.rideYT));
      u.rideYT = t;
      // (a new ride, or moved a long way since the last frame: starts on the ground where it is)
      if (u.rideY === undefined || u.rideYFor !== state.riding || dt === 0 || Math.abs(want - u.rideY) > 2) { u.rideY = want; u.rideYFor = state.riding; return want; }
      const d = want - u.rideY;
      u.rideY += d > 0 ? Math.min(d, VEH_CLIMB_RATE * dt) : Math.max(d, -VEH_DROP_RATE * dt);
      return u.rideY;
    }
// The ground an aircraft's height is counted from: over the edge of a floor (his house, a kerb) it is another in one step, and up there the whole
// basket hopped with it, 0.8 u in a frame. In the air it follows at a pace of its own, faster than any slope; down on the ground it is the ground
const AIR_FLOOR_PACE = 5;
function airFloor(u, floor, air, t) {
      const was = u.airFloorAt, dt = was ? t - was.t : 1;
      const y = !was || u.fixedWing || air < 0.3 || dt < 0 || dt > 0.5 ? floor : was.y + Math.max(-AIR_FLOOR_PACE * dt, Math.min(AIR_FLOOR_PACE * dt, floor - was.y));
      u.airFloorAt = { y, t };
      return y;
    }
// Every frame: a vehicle he is riding moves with him, and he sits on it
function updateVehicles(t) {
      vehFrameSeen = Date.now();
      vehClimbFrame();
      if (!state.riding) return;
      const v = state.vehicles.find(x => x.id === state.riding);
      const m = v && vehicleMeshes[v.id];
      if (!m) return;
      const type = vehicleTypeFor(v.name);
      // An aircraft's height is measured above the ground or the water, whichever is higher, so it never
      // sits on the lake bed (a planned airplane circuit moves him first, so it goes before the ground)
      const air = type.mode === 'air' ? airAltitude(m, v, t) : 0;
      // (while he climbs in, the vehicle stays where it stands and he moves to it: vehClimbFrame)
      const at = vehClimb && vehClimb.dir === 'in' && vehClimb.id === v.id ? vehClimb.to : state.botPos;
      let y = wheelFloorAt(at.x, at.z);
      if (type.mode === 'land' || type.mode === 'snow') y = vehRideGroundY(m, y, t);
      if (type.mode === 'water') y = Math.max(y, WATER_LEVEL) + Math.sin(t * 2.2) * 0.04;
      if (type.mode === 'air') y = airFloor(m.userData, Math.max(y, WATER_LEVEL), air, t) + air;
      else if (typeof railBridgeNoteBot === 'function') railBridgeNoteBot(y);
      m.position.set(at.x, y, at.z);
      m.rotation.y = state.botRotY - Math.PI / 2;
      vehOdoStep(v, type);
      const rsSync = typeof vehicleRideStates !== 'undefined' ? vehicleRideStates.get(m) : null;
      const bob = rsSync && rsSync.bob ? rsSync.bob : 0;
      const stand = Boolean(m.userData.standRide || (type && type.standRide));
      // Sit him in the seat (or stand him on the deck for stand-up e-scooters)
      const seat = stand ? (m.userData.deck || m.userData.seat) : m.userData.seat;
      const drop = stand ? 0 : keloSitPose(typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3, 1.3);
      // (the house he sits on turns its step of this frame first: placed on where it was going, he sat up to 0.16 rad ahead of it, 23 cm off its joysticks)
      const swing = m.userData.house && rsSync && rsSync.hyd ? rsSync.hyd.find(h => h.part === m.userData.house) : null; if (swing && !swing.done) { vehicleHydStep(swing, Math.min(0.1, keloAnim.dt || 1 / 60)); swing.done = true; }
      const houseYaw = m.userData.house ? m.userData.house.rotation.y : 0;
      const flies = m.userData.flight, pitch = flies ? flies.shownPitch || 0 : rsSync && rsSync.pitchSet ? rsSync.pitch : 0;
      if (seat) {
        const a = m.rotation.y + houseYaw;
        const pitchLift = Math.sin(pitch) * seat.x;
        keloGroup.position.set(
          at.x + Math.cos(a) * seat.x + Math.sin(a) * seat.z,
          y + bob + seat.y + pitchLift - drop,
          at.z - Math.sin(a) * seat.x + Math.cos(a) * seat.z
        );
      } else {
        keloGroup.position.set(at.x, y + bob + type.seatY - drop, at.z);
      }
      // Lean into turns with the vehicle (js/motion.js): the seat swings out with the lean
      let bank = typeof keloVehicleBank === 'function' ? keloVehicleBank(m, keloAnim.dt) : 0;
      if (m.userData.flight) { bank = m.userData.flight.shownBank ?? m.userData.flight.bank; m.rotation.order = 'YXZ'; m.rotation.x = bank; }
      if (bank) {
        const a = m.rotation.y + houseYaw, lean = Math.sin(bank) * (seat ? seat.y + (stand ? 0.5 : 0) : type.seatY);
        keloGroup.position.x += Math.sin(a) * lean;
        keloGroup.position.z += Math.cos(a) * lean;
      }
      keloGroup.rotation.order = 'YXZ';
      keloGroup.rotation.set(flies ? -pitch : stand ? pitch * 0.45 : pitch * 0.65, state.botRotY + houseYaw, bank);
      // (rotors and propellers spool up and down in vehicleRideFrame)
      if (typeof vehicleRideFrame !== 'function') {
        if (m.userData.rotor) m.userData.rotor.rotation.y = t * 14;
        if (m.userData.tailRotor) m.userData.tailRotor.rotation.z = t * 20;
      }
      // Climbing in, hands on the wheel / T-bar grips / oar grips, glancing about, and climbing out again
      if (type && type.mode === 'water') keloAction('row', boatHandsOn(v, m.userData));
      else if (stand) keloAction('scoot', { gripL: m.userData.gripL, gripR: m.userData.gripR });
      else keloAction('drive', { wheel: keloSteeringWheelOf(m) });
    }

// --- Ride feel: wheels, steering, suspension, pitch, hydraulics and rotors ---------------------------
// Runs every frame after the vehicles are placed (keloEveryFrame). It only adds to how they look:
// positions, headings and parking stay exactly what the driving code set.
//  - wheels (userData.wheelRadius, set in the models) roll with the distance really travelled,
//    front ones steer into turns and the cab's steering wheel turns with them;
//  - land vehicles pitch with the ground under their axles, squat a little when they speed up and
//    nose down when they brake, and the riding one rides on its springs over rough ground;
//  - boats rock gently;
//  - the dump bed, excavator boom and house and the forklift mast and carriage move at a hydraulic
//    pace toward wherever the code puts them, instead of jumping;
//  - rotors and propellers spool up when he flies and wind down after he lands.
const vehicleRideStates = new WeakMap();
// One hydraulic part a step toward where the code last put it, at the cylinder's pace
function vehicleHydStep(h, dt) {
      const now = h.part[h.prop][h.axis];
      if (now !== h.shown) h.goal = now;
      if (h.goal === undefined) return;
      const diff = h.goal - h.shown;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), h.rate * dt * Math.min(1, 0.25 + Math.abs(diff) * 4));
      h.shown += step;
      if (Math.abs(h.goal - h.shown) < 1e-4) { h.shown = h.goal; h.goal = undefined; }
      h.part[h.prop][h.axis] = h.shown;
    }
const HYDRAULIC_PARTS = [['bed', 'rotation', 'z', 0.9], ['boom', 'rotation', 'z', 0.8], ['stick', 'rotation', 'z', 1.0], ['bucket', 'rotation', 'z', 1.6], ['house', 'rotation', 'y', 1.2], ['mast', 'rotation', 'z', 0.5], ['carriage', 'position', 'y', 0.9]];
let vehicleRideLastNow = 0;
// Where a boat's spray and its wake begin, ahead of its middle and behind it: at its own stem and clear of its transom, as it is drawn (at 1.3 u
// ahead and 1.9 u behind both lay inside the hull, spray on the floorboards and a ring round his feet, BUG-463)
function boatEnds(v, m) {
      const E = typeof vsExtent === 'function' ? vsExtent(v.id, m) : null;
      return E ? { stem: E.x1 + 0.1, stern: 0.5 - E.x0 } : { stem: 1.3, stern: 1.9 };
    }
let _wakeRingGeo = null;

function vehicleRideStateFor(m) {
      let rs = vehicleRideStates.get(m);
      if (rs) return rs;
      rs = { x: m.position.x, z: m.position.z, yaw: m.rotation.y, speed: 0, acc: 0, steer: 0, pitch: 0, pitchSet: false, rotor: 0, rowPhase: 0, oarAmp: 0, wakeTimer: 0, wakeRings: null, wheels: [], front: [], steering: [], hyd: [] };
      let maxX = -Infinity;
      m.traverse(o => {
        if (o.userData && o.userData.wheelRadius) { rs.wheels.push(o); maxX = Math.max(maxX, o.position.x); }
        if (o.userData && o.userData.steeringWheel) rs.steering.push({ o });
      });
      // The front axle steers (wheels whose own axle is along z, from wheel() in gearmodels.js)
      if (rs.wheels.length >= 2) rs.front = rs.wheels.filter(w => w.position.x > maxX - 0.3 && w.userData.wheelAxis !== 'y' && !w.userData.noSteer);
      rs.halfBase = vehHalfBase(m, rs.wheels); rs.midBase = vehMidBase(m, rs.wheels);
      HYDRAULIC_PARTS.forEach(([key, prop, axis, rate]) => {
        const part = m.userData[key];
        if (part && part.isObject3D) rs.hyd.push({ part, prop, axis, rate, shown: part[prop][axis] });
      });
      vehicleRideStates.set(m, rs);
      return rs;
    }

const _vehDustPool = [], VEH_PUFF = 0.95;   // (a soft round cloud, drawn this wide at size 1)
// (made with the world, js/groundmarks.js, so its shader is ready before the first puff)
function _vehPuffPool() {
      if (!_vehDustPool.length) {
        const cloud = roundPointTexture();
        for (let i = 0; i < 28; i++) {
          const pm = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x9ca3af, map: cloud, transparent: true, opacity: 0, depthWrite: false }));
          pm.visible = false;
          scene.add(pm);
          _vehDustPool.push({ mesh: pm, age: 0, maxAge: 1, active: false, vx: 0, vy: 0, vz: 0, baseScale: 1 });
        }
      }
    }
function _vehEmitPuff(x, y, z, color, size, life, vx, vy, vz) {
      if (typeof scene === 'undefined' || !scene) return;
      _vehPuffPool();
      const slot = _vehDustPool.find(p => !p.active) || _vehDustPool.reduce((a, b) => (a.age > b.age ? a : b));
      slot.active = true;
      slot.age = 0;
      slot.maxAge = life;
      slot.vx = vx; slot.vy = vy; slot.vz = vz;
      slot.baseScale = size;
      slot.mesh.position.set(x, y, z);
      slot.mesh.scale.setScalar(size * VEH_PUFF);
      // (nothing lights a puff in the dark: by night it hung behind the truck like a lamp)
      slot.mesh.material.color.setHex(color).multiplyScalar(1 - 0.88 * (typeof skyDarkness === 'function' ? skyDarkness() : 0));
      slot.mesh.material.opacity = 0.35;
      slot.mesh.visible = true;
    }

const VEH_DUST = { gravel: 0xa89f91, soil: 0x9c8466, sand: 0xd8c9a6 };
function _vehTickDust(dt) {
      for (const p of _vehDustPool) {
        if (!p.active) continue;
        p.age += dt;
        if (p.age >= p.maxAge) { p.active = false; p.mesh.visible = false; continue; }
        const k = p.age / p.maxAge;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.scale.setScalar(p.baseScale * VEH_PUFF * (1 + k * 2.2));
        p.mesh.material.opacity = 0.32 * (1 - k);
      }
    }

// A canoe's or kayak's paddle stroke (the paddle node and its rest pose in his hands: js/gearmodels.js, fix/std-blender-
// vehicles), turned in the boat's frame from that rest pose at stroke phase p and amplitude amp (0..1, from the speed).
// Kayak (double blade, shaft across the cockpit): the shaft yaws fore and aft and rolls so each blade dips in turn, one
// stroke a side. Canoe (T-grip on top, one blade on the right): the blade swings from the bow back past his hip,
// pivoting near the top grip, and the grip lifts a little on the return.
const PADDLE_KAYAK = { yaw: 0.5, roll: 0.35 };
const PADDLE_CANOE = { swing: 0.45, lift: 0.06 };
function boatPaddleStroke(paddle, p, amp, kayak) {
      const d = paddle.userData || {};
      if (d.restPos) paddle.position.copy(d.restPos);
      const rest = d.restQuat ? d.restQuat : new THREE.Quaternion();
      const e = kayak
        ? new THREE.Euler(Math.sin(p) * PADDLE_KAYAK.roll * amp, Math.cos(p) * PADDLE_KAYAK.yaw * amp, 0)
        : new THREE.Euler(0, 0, Math.sin(p) * PADDLE_CANOE.swing * amp);
      paddle.quaternion.setFromEuler(e).multiply(rest);
      if (!kayak) paddle.position.y += 0.5 * (1 + Math.cos(p)) * PADDLE_CANOE.lift * amp;
    }
// The oars' (or the paddle's) stroke for this frame, from the boat's speed
// The boat whose oars or paddle lie inside the hull while he is in it: out of its berth and into it he glides between the other boats,
// 1 u off on either side, and the oars reach out 3 (BUG-348: they caught on the canoe, and he sat there)
let boatShipped = null;
const BOAT_SHIP_S = 0.9;   // the oars in, or out
const BOAT_TURN_ARM = 1.4;   // from her middle to where an oar pulls
// What his hands hold in a boat: the oars, the paddle, or the one he shoves off with
function boatHandsOn(v, u) {
      if (boatPush && boatPush.id === v.id) return { oarL: boatPush.l, oarR: boatPush.r };
      if (boatShipped === v.id) return {};
      const d = u.paddle && u.paddle.userData;
      return d ? { oarL: d.gripL, oarR: d.gripR } : { oarL: u.oarL, oarR: u.oarR };
    }
// Shoving off (BUG-363): the boats glided out of their berths by themselves. He takes one oar, or the paddle, where it lies beside
// him, sets its end against the dock's edge and pushes: the oar stays where it is, the boat and he go out from it by `stroke`,
// and the boat glides on from the speed that gives it. The oar goes along with him, its end lifted, until there is room to row.
// side, up: where the shaft passes him, out from his middle and over the water's y 0; tip: how far out its end is
// at: where on the shaft his hands are, from where it passes him to its handle: the one beside it, then the other across him.
// At the oars he faces the dock and his arms go out as he shoves; with a paddle he faces the bow and pushes past his hip.
// (The kayak's with one hand: its other blade goes by outside his arm, across him it went through his chest.)
// take: how far before him he takes hold of it as it lies there
const BOAT_PUSH = { stroke: 0.4, v0: 1.5, vEnd: 0.3, takeS: 0.9, setS: 1.3, liftS: 0.9, lift: 0.14, tipY: 0.16, second: 0.5, take: 0.3, over: 0.15,
  // in: how he brings her in (boatDrawIn): the blade in the water as deep as dip, drawn toward him by `stroke` (draw: from, to; the kayak's
  // not so far behind his hip, his hand came 31 cm short of it), lifted and set again in back s
  in: { dip: 0.95, acc: 1.9, top: 1.15, drag: 0.35, back: 0.7, clear: 0.12, last: 0.9 },
  rowboat: { side: 0.32, up: 0.72, tip: 1.2, at: [-0.26, 0.02] }, canoe: { side: 0.32, up: 0.62, tip: 0.75, at: [0.25, 0.5] }, kayak: { side: 0.47, up: 0.58, tip: 0.62, at: [0.2], draw: [0.12, -0.28] } };
let boatPush = null;   // { id, oar, tip, dir (from its end to its handle), out, rise, over (all in the hull's own frame), k 0..1 set, gone, up, near, far, l, r }
// (bay: he is still out on the water before it, and brings her in: the oar for the dock's edge as it will be there)
function boatPushStart(boat, bay = null) {
      const m = vehicleMeshes[boat.id], u = m && m.userData, oar = u && (u.paddle || u.oarR), S = oar && oar.userData.shaft;
      if (!S || !oar.parent || !u.seat) return null;
      const P = BOAT_PUSH, own = P[/canoe/i.test(boat.name) ? 'canoe' : /kayak/i.test(boat.name) ? 'kayak' : 'rowboat'], b = oar.parent;
      m.updateMatrixWorld(true);
      const c = Math.cos(m.rotation.y), s = -Math.sin(m.rotation.y), seat = (bay ? bay.z : m.position.z) + s * u.seat.x, back = (DOCK_DECK.z1 + 0.02 - seat) / s;   // (along its nose, from him to the dock's edge)
      if (!(s > 0.9) || back > -0.9 || back < -3) return null;                       // (only with its stern to the boards)
      const at = (f, side, y) => new THREE.Vector3(m.position.x + c * (u.seat.x + f) + s * side, y, m.position.z + s * (u.seat.x + f) - c * side);
      const way = (f, side, y) => b.worldToLocal(at(f, side, y)).sub(b.worldToLocal(at(0, 0, 0)));
      const tip = b.worldToLocal(at(back, own.tip, P.tipY)), dir = b.worldToLocal(at(0, own.side, own.up)).sub(tip), k = b.getWorldScale(new THREE.Vector3()).x, long = dir.length();
      dir.normalize();
      // (where the shaft lies beside him now: the spot a little before him, or its handle's end)
      const C = typeof keloCabOf === 'function' ? keloCabOf(m) : null, toDock = Boolean(C) && Math.cos(C.face || 0) < 0;
      const lies = S.along.clone().applyQuaternion(oar.userData.stowQuat), end = S.tip.clone().applyQuaternion(oar.userData.stowQuat).add(oar.userData.stowPos), row = S.row, hold = row[row.length - 1];
      const out = way(1, 0, 0), take = b.worldToLocal(at(toDock ? -P.take : P.take, 0, 0)).sub(end).dot(out) / (lies.dot(out) || 1);
      const grip = d => { const g = new THREE.Object3D(); g.userData.gripOffset = new THREE.Vector3(); g.userData.d = d; oar.add(g); return g; };
      const near = grip([Math.max(0.2, Math.min(hold, take)), long + own.at[0] / k, row[0]]), far = own.at.length > 1 ? grip([0, long + own.at[1] / k, row[1]]) : null;
      const mine = oar === u.oarR && u.oarL && u.oarL.userData.shaft && u.oarL.userData.stowPos ? boatSlideMake(u.oarL, b.worldToLocal(at(toDock ? -P.take : P.take, 0, 0)).x) : null;
      return (boatPush = { id: boat.id, oar, tip, dir, out, rise: way(0, 0, 1), over: way(0, -1, -0.8).normalize(), k: 0, gone: 0, up: 0, dip: 0, coming: Boolean(bay), near, far, slide: mine, draw: own.draw || [P.stroke, 0], toDock, l: null, r: null });
    }
// The rowboat's other oar goes out to its lock and comes in by his hand (it swung by itself, up to 2.5 u from him): his hand goes straight
// from where he takes hold of it as it lies to where he holds it as he rows, the shaft slides through it and its blade comes round, up over
// the side. take: how far before him, along the hull (his seat's x and BOAT_PUSH.take)
function boatSlideMake(oar, takeX) {
      const g = new THREE.Object3D(), d = oar.userData, S = d.shaft, lies = S.along.clone().applyQuaternion(d.stowQuat), end = S.tip.clone().applyQuaternion(d.stowQuat).add(d.stowPos), row = S.row[S.row.length - 1];
      const d0 = Math.max(0.3, Math.min(row, (takeX - end.x) / (lies.x || 1))), rest = d.restQuat || new THREE.Quaternion(), at = (q, p, n) => S.tip.clone().addScaledVector(S.along, n).applyQuaternion(q).add(p);
      g.userData = { gripOffset: new THREE.Vector3(), d: [d0, row], from: at(d.stowQuat, d.stowPos, d0), to: at(rest, d.restPos, row), rest }; oar.add(g); return g;
    }
function boatSlidePose(g, k) {   // (k: 1 as it lies, 0 at its lock)
      const o = g.parent, G = g.userData, S = o.userData.shaft, e = 1 - k;
      o.quaternion.copy(o.userData.stowQuat).slerp(G.rest, e);
      g.position.copy(S.tip).addScaledVector(S.along, G.d[0] + (G.d[1] - G.d[0]) * e);
      o.position.copy(G.from).lerp(G.to, e).sub(_bpH.copy(g.position).applyQuaternion(o.quaternion)); o.position.y += BOAT_PUSH.over * Math.sin(Math.PI * e);
    }
function boatPushEnd() {
      if (!boatPush) return;
      if (boatPush.slide) boatPush.slide.parent.remove(boatPush.slide);
      boatPush.oar.remove(boatPush.near); if (boatPush.far) boatPush.oar.remove(boatPush.far);
      boatPush = null;
    }
// The oar he pushes with, this frame: from where it lay (k 0) to its place against the dock, and from there to its lock
// (rs.oarIn 1..0). His near hand goes straight from the one to the other and the shaft slides through it; the end swings round
// that, up over the side where it has far to turn (the canoe's paddle lies with its blade to the bow: it swept down through the hull)
const _bpA = new THREE.Vector3(), _bpH = new THREE.Vector3(), _bpS = new THREE.Vector3(), _bpT = new THREE.Vector3();
function boatPushPose(rs) {
      const p = boatPush, o = p.oar, d = o.userData, S = d.shaft, out = boatShipped !== p.id || p.coming, rest = d.restQuat || new THREE.Quaternion();
      const e = out ? smoothstep(p.slide ? Math.max(0, Math.min(1, 2 * rs.oarIn - 1)) : Math.min(1, rs.oarIn)) : p.k, was = out ? 2 : 0;
      const q0 = out ? rest : d.stowQuat, p0 = out ? d.restPos : d.stowPos, up = (g, i) => _bpH.copy(S.tip).addScaledVector(S.along, g.userData.d[i]);
      const q1 = new THREE.Quaternion().setFromUnitVectors(_bpA.copy(S.along).applyQuaternion(rest).normalize(), p.dip ? _bpT.copy(p.dir).multiplyScalar(p.near.userData.d[1]).addScaledVector(p.rise, p.dip).normalize() : p.dir).multiply(rest);   // (dip: its end down into the water, his hand where it is)
      _bpS.copy(up(p.near, was)).applyQuaternion(q0).add(p0);
      _bpT.copy(p.tip).addScaledVector(p.dir, p.near.userData.d[1]).addScaledVector(p.out, 0.25 * (1 - e) - p.gone).addScaledVector(p.rise, p.up);   // (up to the edge from the water, not through the boards)
      if (!out && _bpA.copy(S.along).applyQuaternion(q0).dot(p.dir) < -0.2) {
        const via = new THREE.Quaternion().setFromUnitVectors(_bpA.normalize(), p.over).multiply(q0);
        if (e < 0.5) o.quaternion.copy(q0).slerp(via, e * 2); else o.quaternion.copy(via).slerp(q1, e * 2 - 1);
        _bpS.addScaledVector(p.rise, 0.35 * Math.sin(Math.PI * e));
      } else o.quaternion.copy(q0).slerp(q1, e);
      for (const g of [p.near, p.far]) { if (!g) continue; const D = g.userData.d; g.position.copy(S.tip).addScaledVector(S.along, (D[was] || D[1]) * (1 - e) + D[1] * e); }
      o.position.copy(_bpS).lerp(_bpT, e).sub(_bpH.copy(p.near.position).applyQuaternion(o.quaternion));
      // (his other hand comes to it once it is before him, and goes to its own oar after)
      if (p.slide) boatSlidePose(p.slide, smoothstep(Math.min(1, 2 * rs.oarIn)));
      const other = out && p.slide ? p.slide : !p.far || (out && !p.far.userData.d[2]) ? null : e > BOAT_PUSH.second || out ? p.far : null;
      p.l = p.toDock ? p.near : other; p.r = p.toDock ? other : p.near;
    }
function boatOarFrame(v, u, rs, riding, moving, speedAbs, dt) {
      const inside = riding && boatShipped !== v.id ? 0 : 1;
      // (the rowboat's two oars one after the other when he has the one he shoves off or fends with: one hand for each)
      const two = boatPush && boatPush.id === v.id && boatPush.slide, inS = two ? 2 * BOAT_SHIP_S : BOAT_SHIP_S;
      rs.oarIn = rs.oarIn === undefined ? inside : rs.oarIn + Math.max(-dt / inS, Math.min(dt / inS, inside - rs.oarIn));
      // (how fast the water goes by each side: turning on the spot he pulls on one oar and pushes the other, and going astern both strokes
      // go the other way. She turned and backed with the oars still, or rowing ahead)
      const sp = rs.speed || 0, tw = (rs.turnV || 0) * BOAT_TURN_ARM, sL = sp + tw, sR = sp - tw, most = Math.max(Math.abs(sL), Math.abs(sR), speedAbs), against = sL * sR < 0 && Math.min(Math.abs(sL), Math.abs(sR)) > 0.15;
      const wantAmp = riding && (moving || Math.abs(tw) > 0.1) && rs.oarIn <= 0 ? Math.min(1, most / 1.1) : 0;
      rs.oarAmp = dampTo(rs.oarAmp, wantAmp, wantAmp > rs.oarAmp ? 5 : 4, dt);
      if (rs.oarIn <= 0 && boatPush && boatPush.id === v.id && !boatPush.coming && boatShipped !== v.id) boatPushEnd();   // (both at their locks: his hands on them as he rows)
      if (rs.oarAmp > 0.005 && rs.oarIn <= 0) {
        const strokeRate = 1.6 + Math.min(2.4, most * 1.1), step = dt * strokeRate * Math.PI, T = Math.PI * 2, wayOf = q => q < -0.05 ? -1 : 1;
        rs.rowPhase = (rs.rowPhase + step * wayOf(against ? sL : sp) + T) % T;
        // (the right one with the left again once both go the same way, no faster than half a stroke more)
        const was = rs.rowPhaseR === undefined ? rs.rowPhase : rs.rowPhaseR + step * wayOf(against ? sR : sp), off = Math.atan2(Math.sin(rs.rowPhase - was), Math.cos(rs.rowPhase - was));
        rs.rowPhaseR = against ? (was + T) % T : (was + Math.max(-step / 2, Math.min(step / 2, off)) + T) % T;
        const p = rs.rowPhase, pR = rs.rowPhaseR, A = rs.oarAmp;
        const sweep = q => Math.sin(q) * 0.42 * A, dip = q => -Math.cos(q) * 0.24 * A, feather = q => 0.5 * (1 + Math.cos(q)) * 0.75 * A;
        if (typeof rowboatOarPose === 'function') rowboatOarPose(u, false);
        if (u.oarL) u.oarL.rotation.set(dip(p), sweep(p), feather(p));
        if (u.oarR) u.oarR.rotation.set(-dip(pR), -sweep(pR), -feather(pR));
        if (u.paddle) boatPaddleStroke(u.paddle, p, rs.oarAmp, /\bkayak\b/i.test(v.name || ''));
      } else if (typeof rowboatOarPose === 'function') {
        // at the oarlocks while he is in the boat; shipped inside the hull when it is parked (js/gearmodels.js,
        // fix/std-blender-vehicles)
        rowboatOarPose(u, smoothstep(two ? Math.min(1, 2 * rs.oarIn) : rs.oarIn));
        if (boatPush && boatPush.id === v.id) boatPushPose(rs);
      } else {
        if (u.oarL) u.oarL.rotation.set(0, 0, 0);
        if (u.oarR) u.oarR.rotation.set(0, 0, 0);
      }
    }
// The headlight's light on the ground ahead of a ridden vehicle at night: a soft beam, 5 m long, laid on what is drawn
// there, point by point. (A flat disc over the bare ground lay under the road; over the road's middle, its crown and
// slope cut it to a hard-edged sickle: BUG-20.)
const VEH_BEAM = { len: 5 * 1.6, near: 0.35, w0: 0.5, w1: 2.4, nu: 8, nv: 6, up: 0.04 };
let vehBeamTex = null;
function vehHeadPoolMake() {
      if (!vehBeamTex) {
        const n = 64, d = new Uint8Array(n * n * 4);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          // (u along the beam, v across it: up quickly from the wheel, away slowly ahead, soft to nothing at every edge)
          const u = (i + 0.5) / n, v = Math.abs((j + 0.5) / n * 2 - 1), a = Math.min(1, u / 0.22), b = Math.max(0, 1 - Math.max(0, u - 0.22) / 0.78), c = Math.cos(v * Math.PI / 2);
          d.fill(Math.round(255 * a * a * (3 - 2 * a) * b * b * c * c), (j * n + i) * 4, (j * n + i) * 4 + 4);
        }
        vehBeamTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
        vehBeamTex.magFilter = vehBeamTex.minFilter = THREE.LinearFilter; vehBeamTex.needsUpdate = true;
      }
      const B = VEH_BEAM, g = new THREE.PlaneGeometry(1, 1, B.nu, B.nv);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), B.len);   // (its points move every frame, never further than this)
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfef3c7, map: vehBeamTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));   // (the road surfaces are drawn with -2 to -3 of it, in front of what lies close over them)
      m.raycast = () => {};   // (light: nothing to bump into, click or keep a camera off)
      return m;
    }
// x, z: where the lamp is; fx, fz: ahead
function vehHeadPoolPlace(pool, x, z, fx, fz) {
      const B = VEH_BEAM, at = pool.geometry.attributes.position, cx = x + fx * B.len / 2, cz = z + fz * B.len / 2, y0 = keloFloorAt(cx, cz);
      pool.position.set(cx, y0 + B.up, cz);
      for (let j = 0, k = 0; j <= B.nv; j++) for (let i = 0; i <= B.nu; i++, k++) {
        const u = i / B.nu, s = (j / B.nv * 2 - 1) * (B.w0 + (B.w1 - B.w0) * u) , f = B.near + (B.len - B.near) * u;
        const px = x + fx * f - fz * s, pz = z + fz * f + fx * s;
        at.setXYZ(k, px - cx, keloFloorAt(px, pz) - y0, pz - cz);
      }
      at.needsUpdate = true;
    }
// The boat he rides has its oars posed before his pose each frame (js/scene.js calls finishKeloPose, which reads
// the grips through js/kelo-clips.js keloClipRideReach, before the frame hooks run vehicleRideFrame): posed
// after it, his hands trailed the oars by a frame (about 4.5 cm, fix/std-blender-kelo)
let boatOarLastNow = 0;
function boatOarsBeforePose() {
      const now = performance.now(), raw = boatOarLastNow ? (now - boatOarLastNow) / 1000 : 1 / 60;
      boatOarLastNow = now;
      const v = state.riding && (state.vehicles || []).find(x => x.id === state.riding), m = v && vehicleMeshes[v.id];
      const rs = m && vehicleRideStates.get(m), n = rs && rs.oarNext;
      if (rs && rs.steerNext === v && raw > 0) cabControlsFrame(v, m, rs, Math.min(0.05, raw), true);   // (js/cabcontrols.js)
      if (!n || n.v !== v || raw <= 0 || raw > 0.5) return;
      boatOarFrame(v, n.u, rs, true, n.moving, n.speedAbs, Math.min(0.05, Math.max(1 / 120, raw)));
    }
var vehicleKeloPoseBase = typeof finishKeloPose === 'function' ? finishKeloPose : null;
if (vehicleKeloPoseBase) {
  finishKeloPose = function (t) {
      try { boatOarsBeforePose(); } catch (e) { console.warn('vehicles.js oars:', e); }
      return vehicleKeloPoseBase(t);
    };
}
// How brightly a lamp on a vehicle glows, drawn or from its Blender file (the lens that is seen, whichever it is)
function vehGlow(o, much) { if (!o) return; if (o.isMesh && o.material && o.material.emissive) o.material.emissiveIntensity = much; o.children.forEach(c => vehGlow(c, much)); }
// The front wheels (and the wheel he holds, js/cabcontrols.js) turn at a hand's pace: the steering speeds up and slows down
// (VEH_STEER_ACC) up to VEH_STEER_RATE, and eases onto the angle it wants. The wanted angle jumps (a reverse leg flips
// its sign; stopping drops it to 0) and an easing toward it started the wheel at full speed in one frame (his grip
// on it went 0.8 -> 8.2 cm in a frame, fix/std-blender-kelo #11).
const VEH_STEER_RATE = 1.0, VEH_STEER_ACC = 6;   // rad/s and rad/s^2 at the road wheels
function vehSteerSlew(rs, want, dt) {
      const cur = rs.steer || 0, vel = rs.steerVel || 0, d = want - cur, h = VEH_STEER_ACC * dt / 2;
      // as fast as it can go and still stop on the angle (stepped a frame at a time)
      const wantV = Math.max(-VEH_STEER_RATE, Math.min(VEH_STEER_RATE, Math.sign(d) * (Math.sqrt(h * h + 2 * VEH_STEER_ACC * Math.abs(d)) - h)));
      const nv = vel + Math.max(-VEH_STEER_ACC * dt, Math.min(VEH_STEER_ACC * dt, wantV - vel));
      const next = cur + nv * dt;
      if (d === 0 || (d > 0 && next >= want) || (d < 0 && next <= want)) { rs.steer = want; rs.steerVel = 0; }
      else { rs.steer = next; rs.steerVel = nv; }
      return rs.steer;
    }
// No springs between their frame and what they stand on: they do not squat or dive. (Nodding by 2.3 degrees as it drove off, the grader's tail, 8.7 u
// behind its middle, came down 35 cm, to the ground, and went 66 cm into the edge of the house pad behind it, BUG-528)
const VEH_UNSPRUNG = new Set(['grader', 'dozer', 'excavator', 'soilroller', 'tandemroller', 'paver']);
// The Blender file a vehicle wears (on its mesh or on the model inside it), or nothing while it is still the drawn one
function vehGlbOf(m) { if (m.userData.glbModel) return m.userData.glbModel; for (const c of m.children) if (c.userData.glbModel) return c.userData.glbModel; return ''; }
function vehicleRideFrame(now) {
      const rawDt = vehicleRideLastNow ? (now - vehicleRideLastNow) / 1000 : 1 / 60;
      vehicleRideLastNow = now;
      if (rawDt <= 0 || rawDt > 0.5 || !state.vehicles || !state.vehicles.length) return;
      const dt = Math.min(0.05, Math.max(1 / 120, rawDt));
      _vehTickDust(dt);
      const t = now / 1000;
      const hourNow = typeof worldNow === 'function' ? worldNow().hour : 12, isDark = hourNow < 6.5 || hourNow > 18.5;
      for (const v of state.vehicles) {
        const m = vehicleMeshes[v.id];
        if (!m || !m.parent) continue;
        const rs = vehicleRideStateFor(m);
        const type = vehicleTypeFor(v.name);
        const mode = type ? type.mode : 'land';
        const riding = state.riding === v.id;
        // How far it went along its own nose (+x of the model) since last frame
        const a = m.rotation.y, fx = Math.cos(a), fz = -Math.sin(a);
        const dx = m.position.x - rs.x, dz = m.position.z - rs.z;
        rs.x = m.position.x; rs.z = m.position.z;
        const jump = Math.hypot(dx, dz) > 4; // parked somewhere else: not driven there
        const along = jump ? 0 : dx * fx + dz * fz;
        const speed = Math.max(-18, Math.min(18, along / dt));
        if (mode === 'water') { const da = a - (rs.yawAt === undefined ? a : rs.yawAt); rs.yawAt = a; rs.turnV = dampTo(rs.turnV || 0, jump ? 0 : Math.atan2(Math.sin(da), Math.cos(da)) / dt, 10, dt); }
        const rawAcc = Math.max(-12, Math.min(12, (speed - rs.speed) / dt));
        rs.acc = dampTo(rs.acc, rawAcc, 4, dt);
        rs.speed = dampTo(rs.speed, speed, 10, dt);
        const moving = Math.abs(rs.speed) > 0.05;
        // Wheels roll; front ones steer into turns and smoothly center when stopped
        if (rs.wheels.length && along) rs.wheels.forEach(w => { if (w.userData.wheelAxis === 'y') w.rotation.y -= along / w.userData.wheelRadius; else w.rotation.z -= along / w.userData.wheelRadius; });
        if (riding && type && type.kind === 'bike' && typeof bikeCranksRoll === 'function') bikeCranksRoll(m, along, rs.speed, rs.acc, dt);   // (js/boarding.js)
        const inside = !riding && rs.insideAt > 0 && now - rs.insideAt < 300;   // (he drives it indoors, js/workshopbuilding.js wsDrivePose: how fast it turns is asked of the vehicle)
        if (inside) { const da = a - (rs.insideYaw === undefined ? a : rs.insideYaw); rs.insideYaw = a; rs.insideV = dampTo(rs.insideV || 0, jump ? 0 : Math.atan2(Math.sin(da), Math.cos(da)) / dt, 10, dt); } else rs.insideYaw = undefined;
        const yawRate = inside ? rs.insideV : riding && typeof keloMotion !== 'undefined' && moving ? keloMotion.yawRate : 0;
        const steerWant = inside && !moving ? Math.max(-0.5, Math.min(0.5, 2 * rs.insideV)) : moving ? Math.max(-0.5, Math.min(0.5, Math.atan(yawRate / Math.max(0.4, Math.abs(rs.speed)) * rs.halfBase * 2) * (rs.speed >= 0 ? 1 : -1))) : 0;
        vehSteerSlew(rs, steerWant, dt);
        rs.front.forEach(w => { w.rotation.y = rs.steer; });
        // (the wheel he holds is turned before his pose, boatOarsBeforePose: turned here, after it, his hands trailed its grips a frame)
        if (riding && typeof vehicleKeloPoseBase === 'function') { rs.steerNext = v; rs.ctlRest = false; }
        else { rs.steerNext = null; if (rs.ctlRest === false && !inside) cabControlsFrame(v, m, rs, dt, false); }   // (left turned as he got out: back to the middle)
        // Its lamps, from its Blender file: lit while he drives it in the dark (set when that changes, or when the file has just come)
        if (typeof vglbLampsSet === 'function' && !m.userData.standRide) {
          const lit = riding && isDark, file = vehGlbOf(m);
          if (file && (rs.lampsLit !== lit || rs.lampsFile !== file)) { rs.lampsLit = lit; rs.lampsFile = file; vglbLampsSet(m, lit); }
        }
        // Stand-up e-scooter steered T-bar, kickstand, headlight/taillight & deck LEDs
        if (m.userData.standRide) {
          if (m.userData.steerPivot) m.userData.steerPivot.rotation.y = rs.steer * 0.65;
          if (m.userData.kickstand) m.userData.kickstand.rotation.z = dampTo(m.userData.kickstand.rotation.z || 0, riding ? -1.15 : 0, 10, dt);
          vehGlow(m.userData.taillight, riding ? (rs.acc < -0.5 ? 2.2 : 0.9) : (v.plugged ? 0.35 : 0.15));
          vehGlow(m.userData.headlight, riding ? (isDark ? 2.4 : 1.0) : 0.1);
          const led = riding ? 1.1 : (v.plugged ? 0.45 + 0.35 * Math.sin(t * 3) : 0.15);
          vehGlow(m.userData.ledL, led); vehGlow(m.userData.ledR, led);
        }
        if (mode === 'land' || mode === 'snow') {
          // Pitch with the ground under the axles, plus a little squat and dive
          const turned = rs.yaw !== a || jump;
          rs.yaw = a;
          // (the dive goes out of it once it stands: worked out only while it moved, the last braking frame's stayed for good, and
          // a forklift stood 2 degrees nose up with a sheet 10 cm over the router's bed)
          const settling = Math.abs(rs.acc) > 0.02;
          if (moving || turned || settling || !rs.pitchSet || Math.abs(rs.pitchGoal - rs.pitch) > 1e-3) {
            if (moving || turned || settling || !rs.pitchSet) {
              const slope = axlesStand(m.position.x, m.position.z, a, rs.halfBase, rs.midBase).pitch;
              rs.pitchGoal = Math.max(-0.35, Math.min(0.35, slope - (m.userData.rigid || VEH_UNSPRUNG.has(v.kind) ? 0 : Math.max(-0.04, Math.min(0.04, rs.acc * 0.01)))));   // (rigid: a forklift has no springs; nodding as it braked, it put its fork tips 4 cm into the pallet)
            }
            rs.pitch = rs.pitchSet ? dampTo(rs.pitch, rs.pitchGoal, 6, dt) : rs.pitchGoal;
            rs.pitchSet = true;
            m.rotation.order = 'YXZ';
            m.rotation.z = rs.pitch;
          }
          if (typeof bikeInHand === 'function' && bikeInHand() === m) bikeHandPose();   // (its rear wheel off the ground as he turns it round: js/bikehand.js)
          // On its springs: smooth hum on paved roads, livelier jounce over rough off-road terrain
          const onRoadNow = typeof tripOnRoad === 'function' && tripOnRoad(m.position.x, m.position.z);
          if (riding && moving && !m.userData.rigid) {
            const k = Math.min(1, Math.abs(rs.speed) / 1.6) * (onRoadNow ? 0.45 : 1.45);
            rs.bob = (Math.sin(t * 11.3) * 0.6 + Math.sin(t * 6.7 + 1.3) * 0.4) * 0.012 * k;
            m.position.y += rs.bob;
          } else {
            rs.bob = 0;
          }
          // Realistic terrain interaction: off-road dust, shallow-water splash, snow spray, earthmoving plumes, diesel exhaust & night headlights
          const heavy = /truck|excavator|dozer|grader|mixer|tractor/i.test(v.name || '');
          if (riding && (moving || (typeof dozerWork !== 'undefined' && dozerWork) || (typeof gradeWork !== 'undefined' && gradeWork))) {
            rs.dustTimer = (rs.dustTimer || 0) + dt;
            const snowy = typeof inSnow === 'function' && inSnow(m.position);
            const gHere = getIslandGroundHeight(m.position.x, m.position.z);
            const splashy = mode === 'land' && gHere < WATER_LEVEL + 0.08;
            const working = (typeof dozerWork !== 'undefined' && dozerWork) || (typeof gradeWork !== 'undefined' && gradeWork);
            const gap = working ? 0.14 : (splashy ? 0.18 : (heavy ? 0.22 : 0.34));
            // (dust from dry gravel, soil and sand, the gravel roads too; none from asphalt or grass: js/groundmarks.js)
            const under = rs.dustTimer < gap || snowy || splashy || working ? null : groundKindAt(m.position.x, m.position.z), dusty = under && groundIsDry() ? VEH_DUST[under] : 0;
            if ((dusty || snowy || splashy || working) && rs.dustTimer >= gap) {
              rs.dustTimer = 0;
              const px = working ? m.position.x + fx * 1.4 : m.position.x - fx * (rs.halfBase * 0.85);
              const pz = working ? m.position.z + fz * 1.4 : m.position.z - fz * (rs.halfBase * 0.85);
              const py = getIslandGroundHeight(px, pz) + 0.15;
              const col = splashy ? 0xbae6fd : (snowy ? 0xe2e8f0 : (working ? 0x92400e : dusty));
              _vehEmitPuff(px + (Math.random() - 0.5) * 0.4, py, pz + (Math.random() - 0.5) * 0.4, col, working ? 1.15 : (heavy ? 0.9 : 0.45), 0.75, -fx * 0.4, (splashy ? 0.75 : 0.45) + Math.random() * 0.3, -fz * 0.4);
            }
            if (heavy && (rs.acc > 0.35 || working)) {
              rs.exhaustTimer = (rs.exhaustTimer || 0) + dt;
              if (rs.exhaustTimer >= 0.26) {
                rs.exhaustTimer = 0;
                const ex = m.position.x - fx * 0.5 + fz * 0.45;
                const ez = m.position.z - fz * 0.5 - fx * 0.45;
                _vehEmitPuff(ex, m.position.y + 2.35, ez, 0x475569, 0.55, 0.9, -fx * 0.35, 1.15, -fz * 0.35);
              }
            }
          }
          if (typeof scene !== 'undefined' && scene) {
            if (riding && isDark && moving) {
              if (!rs.headPool) { rs.headPool = vehHeadPoolMake(); scene.add(rs.headPool); }
              vehHeadPoolPlace(rs.headPool, m.position.x + fx * rs.halfBase, m.position.z + fz * rs.halfBase, fx, fz);
              rs.headPool.visible = true;
            } else if (rs.headPool) {
              rs.headPool.visible = false;
            }
          }
        } else if (mode === 'water' && typeof tripOnTrailer === 'function' && tripOnTrailer(v)) {
          // (on its trailer it lies as the trailer stands, js/trips.js tripFrame: it rocked there as if afloat)
        } else if (mode === 'water') {
          // Boats rock on the swell, pitch slightly with speed, and heel into turns
          m.rotation.order = 'YXZ';
          m.rotation.z = Math.sin(t * 1.3 + (v.x || 0)) * 0.025 + (riding ? Math.max(-0.05, Math.min(0.06, rs.speed * 0.02)) : 0);
          const turnHeel = riding ? Math.max(-0.07, Math.min(0.07, yawRate * Math.abs(rs.speed) * 0.03)) : 0;
          if (!riding) m.rotation.x = Math.sin(t * 1.05 + (v.z || 0)) * 0.02;
          else m.rotation.x = dampTo(m.rotation.x || 0, Math.sin(t * 1.05 + (v.z || 0)) * 0.015 - turnHeel, 6, dt);
          // Oar sweep, dip and feather proportional to speed (the boat he rides: posed just before his pose,
          // boatOarsBeforePose, so his hands are on the grips where they are drawn this frame)
          const u = m.userData;
          const speedAbs = Math.abs(rs.speed);
          if (riding && typeof vehicleKeloPoseBase === 'function') rs.oarNext = { v, u, moving, speedAbs };
          else boatOarFrame(v, u, rs, riding, moving, speedAbs, dt);
          // Subtle bow-wave spray & stern wake rings behind the hull when moving
          if (typeof scene !== 'undefined' && scene) {
            const { stem, stern } = boatEnds(v, m);
            if (riding && moving && speedAbs > 0.45) {
              rs.sprayTimer = (rs.sprayTimer || 0) + dt;
              if (rs.sprayTimer >= 0.24) {
                rs.sprayTimer = 0;
                const side = Math.random() < 0.5 ? -1 : 1;
                _vehEmitPuff(m.position.x + fx * stem + fz * side * 0.35, WATER_LEVEL + 0.08, m.position.z + fz * stem - fx * side * 0.35, 0xe0f2fe, 0.35, 0.5, fz * side * 0.7, 0.5, -fx * side * 0.7);
              }
            }
            if (!rs.wakeRings && riding && moving) {
              if (!_wakeRingGeo) _wakeRingGeo = new THREE.RingGeometry(0.28, 0.36, 20);
              rs.wakeRings = Array.from({ length: 7 }, () => {   // (enough that one is never taken again before it has faded: with four they jumped)
                const ring = new THREE.Mesh(
                  _wakeRingGeo,
                  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
                );
                ring.rotation.x = -Math.PI / 2;
                ring.visible = false; ring.userData.popOk = 'a ring behind the boat, drawn faint to nothing at both ends';
                ring.userData.solidPass = true;   // (a ripple on the water is no thing: his own oars' rings held the boat, BUG-382)
                scene.add(ring);
                return { mesh: ring, age: 0, maxAge: 1.4, active: false };
              });
            }
            if (rs.wakeRings) {
              if (riding && moving && rs.speed > 0.45) {   // (under way ahead: hardly moving, or backing, a ring widened in under the stern)
                rs.wakeTimer += dt;
                const interval = Math.max(0.22, 0.55 - speedAbs * 0.14);
                if (rs.wakeTimer >= interval) {
                  rs.wakeTimer = 0;
                  const slot = rs.wakeRings.find(r => !r.active) || rs.wakeRings.reduce((a, b) => (a.age > b.age ? a : b));
                  slot.active = true;
                  slot.age = 0;
                  slot.mesh.position.set(m.position.x - fx * stern, WATER_LEVEL + 0.02, m.position.z - fz * stern);
                  slot.mesh.scale.setScalar(1);
                }
              }
              for (const r of rs.wakeRings) {
                if (!r.active) continue;
                r.age += dt;
                if (r.age >= r.maxAge) { r.active = false; r.mesh.visible = false; continue; }
                const k = r.age / r.maxAge;
                r.mesh.visible = true;
                r.mesh.scale.setScalar(1 + k * 2.2);
                r.mesh.material.opacity = 0.28 * Math.min(1, k * 6) * (1 - k);   // (it comes up out of the water, not all at once)
              }
            }
          }
        } else if (mode === 'air' && !m.userData.fixedWing) {
          m.rotation.order = 'YXZ';
          const uAir = m.userData;
          const airborne = (uAir.alt || 0) > 0.35;
          if (/balloon/i.test(v.name)) {
            const sway = airborne ? 1 : 0.15;
            m.rotation.z = dampTo(m.rotation.z || 0, Math.sin(t * 0.85 + (v.x || 0)) * 0.032 * sway, 3, dt);
            m.rotation.x = dampTo(m.rotation.x || 0, Math.cos(t * 0.68 + (v.z || 0)) * 0.026 * sway, 3, dt);
          } else {
            // Helicopter pitches nose-down when cruising forward, flares when braking, and banks into turns
            const fwdPitch = airborne ? Math.max(-0.22, Math.min(0.14, -rs.speed * 0.028 + rs.acc * 0.014)) : 0;
            const bankRoll = airborne ? Math.max(-0.2, Math.min(0.2, yawRate * Math.abs(rs.speed) * 0.025)) : 0;
            m.rotation.z = dampTo(m.rotation.z || 0, fwdPitch, 5, dt);
            m.rotation.x = dampTo(m.rotation.x || 0, -bankRoll, 5, dt);
          }
        }
        // Hydraulics: follow wherever the code last put each part, at the cylinder's pace
        rs.hyd.forEach(h => { if (h.done) h.done = false; else vehicleHydStep(h, dt); });
        // Rotors and propellers: spool up in the air, wind down on the ground
        const u = m.userData;
        if (u.rotor || u.tailRotor || u.prop) {
          const want = riding && (mode === 'air' || u.prop) && (mode !== 'air' || typeof seatbeltReady !== 'function' || seatbeltReady(state.riding)) ? (u.fixedWing && typeof planeThrottle === 'function' ? planeThrottle(u) : 1) : 0;
          rs.rotor = dampTo(rs.rotor, want, want > rs.rotor ? 0.9 : 0.35, dt);
          if (rs.rotor < 0.002) rs.rotor = 0;
          if (u.rotor) u.rotor.rotation.y += rs.rotor * 14 * dt;
          if (u.tailRotor) u.tailRotor.rotation.z += rs.rotor * 20 * dt;
          if (u.prop) { u.prop.rotation.x += rs.rotor * 54 * dt; if (u.fixedWing && typeof planePropLook === 'function') planePropLook(u, rs.rotor, dt); }
          // Realistic rotor downwash / runway prop-wash when low to the ground or lake
          if (riding && rs.rotor > 0.45 && (u.alt || 0) < 6.5) {
            rs.washTimer = (rs.washTimer || 0) + dt;
            if (rs.washTimer >= 0.2) {
              rs.washTimer = 0;
              const ang = Math.random() * Math.PI * 2, rad = u.fixedWing ? 0.6 : (1.2 + Math.random() * 1.4);
              const px = m.position.x + Math.cos(ang) * rad - (u.fixedWing ? fx * 1.8 : 0);
              const pz = m.position.z + Math.sin(ang) * rad - (u.fixedWing ? fz * 1.8 : 0);
              const gY = getIslandGroundHeight(px, pz);
              const overWater = gY < WATER_LEVEL;
              _vehEmitPuff(px, Math.max(gY, WATER_LEVEL) + 0.12, pz, overWater ? 0xe0f2fe : 0xa89f91, u.fixedWing ? 0.8 : 1.05, 0.7, Math.cos(ang) * 1.6, 0.35, Math.sin(ang) * 1.6);
            }
          }
        }
      }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(vehicleRideFrame);

// Aircraft climb smoothly to cruising height, hold there, and come gently down when `landing` is set.
// A balloon rises well above the trees with its burner roaring; a helicopter climbs faster and lower.
// `lift` (0..1) lets a crash in strong wind drop it out of the sky (js/wind.js).
const CRUISE_ALTITUDE = { balloon: 16, helicopter: 11 };
function airAltitude(m, v, t) {
      const u = m.userData, balloon = /balloon/i.test(v.name);
      // His home-built airplane rolls down the strip before it climbs (js/assembly.js)
      if (u.fixedWing && typeof planeAltitude === 'function') return planeAltitude(m, v, t, u);
      // Climbs and descends in the fixed simulation steps (js/scene.js keloSim), drawn between the last two
      const want = u.landing ? 0 : (balloon ? CRUISE_ALTITUDE.balloon : CRUISE_ALTITUDE.helicopter);
      const rate = balloon ? 1.6 : 3.2; // units per second
      const shown = airAltSteps(u, h => { const alt = u.alt || 0; u.alt = alt < want ? Math.min(want, alt + rate * h) : Math.max(want, alt - rate * 0.8 * h); });
      if (u.flame) balloonFlameTick(u, want, t);
      const bob = shown > 1 ? Math.sin(t * (balloon ? 0.8 : 1.3)) * (balloon ? 0.45 : 0.3) * Math.min(1, shown / 4) : 0;
      return (u.lift ?? 1) * (shown + bob);
    }

// Run this frame's simulation steps of an aircraft's height (step(h) moves u.alt) and return the height
// to draw, between the last two steps. A height set from outside (a landing, a new flight) starts fresh.
function airAltSteps(u, step) {
      const sim = typeof keloSim !== 'undefined' ? keloSim : null;
      if (u.altSim !== u.alt) u.altPrev = u.alt = u.alt || 0;
      const n = sim ? sim.steps : 1, h = sim ? KELO_SIM_H : 1 / 60;
      for (let i = 0; i < n; i++) { u.altPrev = u.alt || 0; step(h); }
      u.altSim = u.alt;
      const a = sim ? sim.alpha : 1;
      return u.altPrev + (u.alt - u.altPrev) * a;
    }

// Wait (up to `ms`) until an aircraft has climbed to `atLeast` or come down below `atMost`
async function waitForAltitude(v, test, ms = 25000) {
      const started = Date.now();
      while (Date.now() - started < ms) {
        const m = vehicleMeshes[v.id];
        if (!m || test(m.userData.alt || 0)) return;
        await new Promise(r => setTimeout(r, 150));
      }
    }

// Where he climbs aboard: the nearest dock or dry shoreline point for a boat, otherwise beside the driver's door
function boardingSpot(v) {
      if (vehicleTypeFor(v.name)?.mode === 'water') {
        // (at the dock's edge, where he steps over the stern)
        const dock = { x: Math.max(-1.6, Math.min(5.8, v.x)), z: DOCK_DECK.z1 - 0.52 };
        if (typeof getAnalyticalGroundHeight !== 'function') return dock;
        if (getAnalyticalGroundHeight(v.x, v.z) >= WATER_LEVEL + 0.05) return { x: v.x, z: v.z };
        let shore = null, bestD = Infinity;
        const angles = [0, -0.45, 0.45, -0.9, 0.9, -1.4, 1.4, Math.PI];
        for (const ang of angles) {
          const dx = Math.sin(ang), dz = -Math.cos(ang);
          for (let d = 0.5; d <= 60; d += 0.5) {
            const sx = v.x + dx * d, sz = v.z + dz * d;
            if (getAnalyticalGroundHeight(sx, sz) >= WATER_LEVEL + 0.05) {
              if (d < bestD) { bestD = d; shore = { x: Math.round(sx * 10) / 10, z: Math.round(sz * 10) / 10 }; }
              break;
            }
          }
        }
        const dockD = Math.hypot(dock.x - v.x, dock.z - v.z);
        return (!shore || dockD <= bestD + 1.5) ? dock : shore;
      }
      const m = vehicleMeshes[v.id];
      const seat = (m && m.userData.seat) || { x: 0, z: 0 };
      const a = v.rotY || 0;
      const side = sideZ => ({ x: v.x + Math.cos(a) * seat.x + Math.sin(a) * sideZ, z: v.z - Math.sin(a) * seat.x + Math.cos(a) * sideZ });
      // the driver's side, unless that is inside a building: then the other side (the e-scooter's dock stands
      // against the cafe; its door side, 1.9 u into the building, counted as reached at the building's door 6.8 u
      // away, and he was put on the deck from there)
      // (the airplane's struts and wires reach down on both sides: beside them, not in them)
      const own = m && typeof vehicleKindKey === 'function' && vehicleKindKey(v.name) === 'plane' ? [-1, 1].map(s => boardingSpotOwn(m, seat, s)) : null;
      const at = q => ({ x: v.x + Math.cos(a) * q.x + Math.sin(a) * q.z, z: v.z - Math.sin(a) * q.x + Math.cos(a) * q.z });
      const door = own && own[0] ? at(own[0]) : side(seat.z - 1.9);
      if (!boardingSpotInside(door)) return door;
      const other = own && own[1] ? at(own[1]) : side(seat.z + 1.9);
      if (!boardingSpotInside(other)) return other;
      return boardingSpotOpen(v, door);
    }
// Where he gets off v, `to` being the place beside its door: there, or where something drawn stands (the yard's bollards are in no list of
// obstacles: he was set down in one) the nearest place he may stand on, on the same side, as far from the vehicle and within his reach of it
function vehOutSpot(v, from, to) {
      if (typeof solidAround !== 'function' || typeof keloFloorAt !== 'function' || solid.pass < 2 || vehicleTypeFor(v.name)?.mode === 'water') return to;
      const y = keloFloorAt(to.x, to.z), own = vehicleMeshes[v.id], leaf = own && own.userData.door, R = SOLID.R + 0.08, its = o => { while (o) { if (o === own) return true; o = o.parent; } return false; };
      const all = solidAround(to.x, to.z, y, 2.6), list = all.filter(r => !its(r.o)), dx = to.x - v.x, dz = to.z - v.z, D = Math.hypot(dx, dz);
      // (and the second half of his way down to it, when there is such a place)
      const free = (x, z, way) => way.every(k => { const a = from.x + (x - from.x) * k, b = from.z + (z - from.z) * k; return solidRoom(list, a, b, y, R).d >= R && !solidWithin(list, a, b, y); });
      // (and there he stands clear of the machine he came out of, too: its door's leaf comes shut after him. BUG-684)
      const body = all.filter(r => { for (let o = r.o; o && o !== own; o = o.parent) if (o === leaf) return false; return its(r.o); }), off = (x, z) => solidRoom(body, x, z, y, R).d >= R && !solidWithin(body, x, z, y), clear = off(to.x, to.z);
      for (const way of [[1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.5], [1]]) {
        if (clear && free(to.x, to.z, way)) return to;
        for (let r = 0.1; r <= 1.6; r += 0.1) for (let k = 0; k < 16; k++) {
          const q = { x: to.x + Math.cos(k * Math.PI / 8) * r, z: to.z + Math.sin(k * Math.PI / 8) * r }, d = Math.hypot(q.x - v.x, q.z - v.z);
          if (d >= D - 0.15 && d <= Math.max(D, KELO_MOUNT_REACH) && (q.x - v.x) * dx + (q.z - v.z) * dz > 0 && !boardingSpotInside(q) && free(q.x, q.z, way) && off(q.x, q.z)) return q;
        }
      }
      return to;
    }
// The nearest place to the one 1.9 u beside the seat (s: -1 or 1, its side) where his body is clear of what is drawn of the vehicle itself, in
// the vehicle's own frame; worked out once for its model. He got out of the airplane and stood in its wing's struts, 12 cm deep
const _boardOwn = new WeakMap();
function boardingSpotOwn(m, seat, s) {
      let K = _boardOwn.get(m), n = 0; m.traverse(o => { if (o.isMesh) n++; });
      if (!K || K.n !== n) { K = { n }; _boardOwn.set(m, K); }
      if (K[s] !== undefined || typeof solidNearest !== 'function') return K[s] || null;
      m.updateMatrixWorld(true);
      const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), M = new THREE.Matrix4(), P = new THREE.Vector3(), tris = [], y0 = SOLID.FOOT, y1 = SOLID.TOP;
      m.traverse(o => {
        const g = o.isMesh && o.visible && !o.isInstancedMesh && o.geometry, pos = g && g.attributes.position;
        if (!pos) return;
        M.multiplyMatrices(inv, o.matrixWorld);
        for (let i = 0, c = g.index ? g.index.count : pos.count; i + 2 < c; i += 3) {
          const t = []; for (let j = 0; j < 3; j++) { P.fromBufferAttribute(pos, g.index ? g.index.getX(i + j) : i + j).applyMatrix4(M); t.push(P.x, P.y, P.z); }
          if (Math.max(t[1], t[4], t[7]) > y0 && Math.min(t[1], t[4], t[7]) < y1) tris.push(t);
        }
      });
      const R = SOLID.R + 0.08, free = (x, z) => tris.every(t => { if (Math.min(t[0], t[3], t[6]) > x + R || Math.max(t[0], t[3], t[6]) < x - R || Math.min(t[2], t[5], t[8]) > z + R || Math.max(t[2], t[5], t[8]) < z - R) return true; const q = solidNearest(t, x, z, y0, y1); return !q || q.d >= R; });
      const c = { x: seat.x, z: seat.z + s * 1.9 }; let best = null;
      for (let r = 0; r <= 2.4 && !best; r += 0.1) for (let k = 0; k < (r ? 32 : 1) && !best; k++) {
        const q = { x: c.x + Math.cos(k * Math.PI / 16) * r, z: c.z + Math.sin(k * Math.PI / 16) * r };
        if ((q.z - seat.z) * s > 0.6 && Math.hypot(q.x, q.z) < KELO_MOUNT_REACH - 0.2 && free(q.x, q.z)) best = q;
      }
      K[s] = best;
      return best;
    }
// Is that place in the forklift's own body, or nearer to it than he is thick? (its charger stands so near that the only spot
// clear of everything else was inside the truck)
function boardingSpotInBody(v, p) {
      const m = vehicleMeshes[v.id];
      if (!m || !m.userData.carriage || typeof FL_SIZE === 'undefined') return false;
      const a = v.rotY || 0, dx = p.x - v.x, dz = p.z - v.z, u = dx * Math.cos(a) - dz * Math.sin(a), w = dx * Math.sin(a) + dz * Math.cos(a), r = 0.36;
      return u > FL_SIZE.back - r && u < FL_SIZE.forkTip + r && Math.abs(w) < FL_SIZE.halfW + r;
    }
// The forklift's boarding spot p, moved clear of its own body when it is in it: the nearest such place next to it, else p
function boardingSpotClear(v, p) {
      if (!boardingSpotInBody(v, p)) return p;
      let best = null, bestD = Infinity;
      for (let r = 0.1; r <= 1.8 && !best; r += 0.1) for (let k = 0; k < 24; k++) {
        const q = { x: p.x + Math.cos(k * Math.PI / 12) * r, z: p.z + Math.sin(k * Math.PI / 12) * r }, d = Math.hypot(q.x - v.x, q.z - v.z);
        if (d <= KELO_MOUNT_REACH && d < bestD && !boardingSpotInBody(v, q) && !boardingSpotInside(q)) { best = q; bestD = d; }
      }
      return best || p;
    }
// A boarding spot he can stand on: p itself, or with p blocked, the nearest spot next to it he can stand on
// within his reach of the vehicle (the scooter's dock has the cafe east and a bench and a post west: his walk
// ended 1.01 u from the door spot, 2.61 u from the scooter, and he never got on, "I can't get over to the
// Stand-up electric scooter"). Also for a spot turned to the steps' side (js/kelo-cab.js).
function boardingSpotOpen(v, p) {
      if (!p || !boardingSpotInside(p)) return p;
      for (let r = 0.25; r <= 1.25; r += 0.25) {
        let best = null, bestD = Infinity;
        for (let k = 0; k < 16; k++) {
          const q = { x: p.x + Math.cos(k * Math.PI / 8) * r, z: p.z + Math.sin(k * Math.PI / 8) * r };
          const dv = Math.hypot(q.x - v.x, q.z - v.z);
          if (dv <= KELO_MOUNT_REACH && dv < bestD && !boardingSpotInside(q)) { best = q; bestD = dv; }
        }
        if (best) return { x: Math.round(best.x * 100) / 100, z: Math.round(best.z * 100) / 100 };
      }
      return p;
    }
function boardingSpotInside(p) {
      if (typeof worldObstacles === 'undefined' || typeof obstacleProbe !== 'function') return false;
      // (boxes and circles alike: the concrete plant's solids are circles, js/plantsite.js; counting boxes only left
      // him standing inside two of them at (174.1, -62) after a climb-out, stuck)
      const R = typeof KELO_RADIUS === 'number' ? KELO_RADIUS : 0.3, P = typeof window !== 'undefined' && window.keloFerryPierBox && typeof boatPierStanding === 'function' && boatPierStanding() ? window.keloFerryPierBox : null;
      // (the ferry pier's deck is in no list of things in the way: he got off the bike beside its end, his shins in the boards)
      if (P && p.x > P.x0 + 0.6 - R && p.x < P.x1 - 0.6 + R && p.z > P.z0 - R && p.z < P.z1 && (typeof getAnalyticalGroundHeight !== 'function' || getAnalyticalGroundHeight(p.x, p.z) < 0.45)) return true;
      return worldObstacles.some(o => (o.hw !== undefined || o.r > 0) && obstacleProbe(o, p.x, p.z).d < R);
    }

// The nearest place on a road, DRIVE_BESIDE at most from it, where a machine this long can stand facing any way (null: none)
function driveRoadBeside(dest, d, G) {
      if (typeof keloRoadAt !== 'function' || typeof drvBadGround !== 'function') return null;
      const R = d.len / 2;
      for (let r = 1; r <= DRIVE_BESIDE; r++) for (let k = 0, n = Math.max(8, Math.round(r * 4)); k < n; k++) {
        const x = dest.x + Math.cos(k * 2 * Math.PI / n) * r, z = dest.z + Math.sin(k * 2 * Math.PI / n) * r, i = G ? drvCell(x, z) : -1;
        if (keloRoadAt(x, z) && !drvBadGround(x, z) && obstacleClearAt(x, z, R) && !(i >= 0 && G[i] < R)) return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
      }
      return null;
    }

// Where a vehicle can really stop for this target: an aircraft sets down on open, dry, gentle ground
// (never on a roof, in a building or in the lake); a boat stays on the water short of the beach
function vehicleDestination(v, type, target, posed = false) {
      const dest = { x: target.x, z: target.z };
      // A land machine sent where its body has no room (a wall within its half width): the nearest open ground with
      // room for half its length, so it fits at any heading. The Row-Crop Tractor sent 1.0 unit from the Workshop's
      // wall got to 2.7 units of it and gave up its turn ("stuck"). A posed stop (a bay, opts.rotY) is its own.
      if (!posed && (type.mode === 'land' || type.mode === 'snow') && typeof drvSize === 'function' && typeof obstacleClearAt === 'function' && typeof openGroundNear === 'function') {
        const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null, d = m ? drvSize(v, m) : null;
        // (or something drawn there that no list has: js/vehiclesolid.js)
        const G = d && typeof vsNearGrid === 'function' ? vsNearGrid(vsHigh(v)) : null, i = G ? drvCell(dest.x, dest.z) : -1;
        if (d && (!obstacleClearAt(dest.x, dest.z, d.half + 0.3) || (i >= 0 && G[i] < d.half + 0.3))) {
          const open = openGroundNear(dest, d.len / 2);
          // (the yard's streets are no open ground to that: asked for a spot in the LA bridge's wall, 5 u from the street, it went 53 u off and
          // stopped there, BUG-483. Then the nearest road with room for it, if one is beside the place)
          return (!open || Math.hypot(open.x - dest.x, open.z - dest.z) > DRIVE_BESIDE) && driveRoadBeside(dest, d, G) || open || dest;
        }
      }
      if (type.mode === 'air' && type.kind !== 'plane' && typeof openGroundNear === 'function') {
        // Its own helipad or balloon field is made for landing on (the hangar wall beside the pad
        // would otherwise send it 10 units off the pad, and it would never come home)
        const pad = [...AIR_SLOTS, ...BALLOON_SLOTS].find(([x, z]) => Math.hypot(dest.x - x, dest.z - z) < 1.5);
        if (pad) return { x: pad[0], z: pad[1] };
        // (none near: the nearest open ground back in the valley; never the runway field or the north yard)
        const r = /balloon/i.test(v.name) ? 2.2 : 3.0;
        if (r === 3.0 && !openGroundAt(dest.x, dest.z, r) && airLandingClear(dest.x, dest.z)) return dest;   // (past the old ground's edge too)
        return openGroundNear(dest, r) || openGroundNear({ x: dest.x, z: Math.max(dest.z, WORLD_VALLEY_MIN_Z + 4) }, r) || dest;
      }
      if (type.mode === 'water') {
        const from = { x: state.botPos.x, z: state.botPos.z };
        const wet = (x, z) => getAnalyticalGroundHeight(x, z) < WATER_LEVEL - 0.02;
        if (!wet(dest.x, dest.z)) {
          // Back along the way it came until there is water under the hull
          const len = Math.hypot(dest.x - from.x, dest.z - from.z), steps = Math.ceil(len / 0.25);
          for (let i = 1; i <= steps; i++) {
            const k = 1 - i / steps, x = from.x + (dest.x - from.x) * k, z = from.z + (dest.z - from.z) * k;
            if (wet(x, z)) return { x, z };
          }
          return from;
        }
      }
      return dest;
    }

// Waits until he is there, as long as he is still getting somewhere: a long drive in a slow, heavy machine
// (or a manoeuvre, which can take it away from the goal for a while) is not cut off at a fixed time. It ends
// when he arrives (true), or when he has made no progress for stallMs, or after maxMs (false). The times are
// game time (the simulation's fixed steps, js/scene.js keloSimAdvance), so a very slow frame rate, where each
// second moves him less, does not give up early; with no simulation (the tests) it is the clock.
function driveGameMs() {
      return typeof keloSim === 'object' && keloSim && Number.isFinite(keloSim.step) ? keloSim.step * KELO_SIM_H * 1000 : Date.now();
    }
const DRIVE_NEAR_UNPOSED = 2.4;
// (or a quarter of its length, if that is more: the dump truck, 11.7 u long, had turned round and stood 2.5 u from its place, and planned
// and shuffled 12 s for the rest. Always nearer than what counts as there: the recovery truck, 16 u, stopped 4.02 u from its bay, and that was "not there")
function driveNearUnposed() { const me = typeof drvRiding === 'function' ? drvRiding() : null; return Math.max(DRIVE_NEAR_UNPOSED, me && !me.tracked && !me.artic ? Math.min(me.len / 4, DRIVE_ARRIVE_TOLERANCE - 0.3) : 0); }
const ARTIC_NEAR = 150;   // units: within this of a posed stop, an articulated rig's forward route into the pose is planned (js/lowloader.js articRoute: up to 160)   // units: near enough to a goal with no heading, rather than turning round for it
// (at the farm's gate he gets out, opens it and drives through, js/farmland.js farmGateCross: his target is his own spot meanwhile, and the drive took
// that for the end of it. He was back in the seat before the gate was open, and no combine ever got from the farm to the garage hall)
function driveAtGate() { return typeof keloSeeingTo === 'function' && keloSeeingTo(); }   // (js/holds.js)
// How far it still is along the way planned for him, or Infinity with none planned to there
function driveWayLeft(p, to) {
      const W = typeof currentPath !== 'undefined' && Array.isArray(currentPath) ? currentPath : [], end = W[W.length - 1];
      if (!end || Math.hypot(end.x - to.x, end.z - to.z) > 4) return Infinity;
      let L = 0, a = p;
      for (const q of W) { L += Math.hypot(q.x - a.x, q.z - a.z); a = q; }
      return L;
    }
// left units now, was a moment ago (Infinity: the first way), d straight there
function driveMuchLonger(left, was, d) { return state.riding && !(typeof manState !== 'undefined' && manState.traj && manState.traj.exact) && state.ridingMode === 'land' && (Number.isFinite(was) ? left > was + 100 : left > 1.5 * d + 120); }
function waitForDriveArrival(maxMs = 600000, stallMs = 40000, onCheck = null) {
      return new Promise(resolve => {
        const t0 = driveGameMs(), goal0 = { x: state.targetPos.x, z: state.targetPos.z };
        // (the scooter to its own dock: its turn is driven to the end. Near enough was up to 3.4 u out in the yard's road by the
        // corner, where the mixer then could not get round: 0 of 3, and 60 of 60 with it at its dock. The stop beside it is 1.2 u off, vehicleDestination)
        const small = (state.vehicles || []).find(o => o.id === state.riding && o.kind === 'scooter'), dock = small && typeof homeBayFor === 'function' ? homeBayFor(small) : null;
        const docking = Boolean(dock && Math.hypot(state.targetPos.x - dock.x, state.targetPos.z - dock.z) < 2);
        // (home to its bay from anything else, a practice run say: the mixer stood 3.1 u short of it backing in, that was not its bay to js/vehicles.js returnVehicleHome, and it
        // drove round the whole plant once more, 168 s, to park again; the tow truck and the grader the same)
        const rides = (state.vehicles || []).find(o => o.id === state.riding), ownBay = rides && state.ridingMode === 'land' && typeof homeBayFor === 'function' ? homeBayFor(rides) : null;
        const home = Boolean(ownBay && Math.hypot(state.targetPos.x - ownBay.x, state.targetPos.z - ownBay.z) < 0.5);
        let best = Infinity, least = Infinity, leftWas = Infinity, dWas = Infinity, lookAt = 0, lastAt = t0, last = { x: state.botPos.x, z: state.botPos.z };
        const check = () => {
          const tp = state.targetPos, p = state.botPos, now = driveGameMs();
          if (driveAtGate()) { best = Infinity; lastAt = now; last = { x: p.x, z: p.z }; setTimeout(check, 500); return; }
          const d = Math.hypot(tp.x - p.x, tp.z - p.z);
          const near = Math.max(0.6, typeof arrivalRadius === 'function' ? arrivalRadius(tp) + 0.15 : 0);
          const manoeuvring = state.riding && typeof manState !== 'undefined' && !!manState.traj;
          if (d < near && !manoeuvring) return resolve(true);
          // (an unposed drive that comes this close while it is still manoeuvring, or on its way to a spot to turn round
          // in, is there: it stops where it is. Soak6's pickup passed 1.6 u from a practice waypoint by yard B bay 1,
          // facing away, drove off to turn round 10 u away, came back, and again, then gave up: 94 s)
          const posedNow = typeof manPoseGoal !== 'undefined' && manPoseGoal;
          const detour = manoeuvring || (state.riding && typeof drvState !== 'undefined' && drvState.turnSpot);
          // (looked at every half second; and ten times a second whether it stands there already or goes away from it again: the dump truck, 2.1 u from its
          // place, was off on a loop round to it, 14 s and 46 u, before the next look)
          // (home to its bay it goes on for as long as that still brings it nearer: the grader and the wrecker were left 3.3 u short of theirs, crooked)
          const away = d >= dWas - 0.01, look = now >= lookAt, homing = home || typeof returningVehicleHome !== 'undefined' && returningVehicleHome; dWas = d;
          if (detour && (away || look && !homing) && !posedNow && !docking && !(manoeuvring && manState.traj.exact) && state.ridingMode === 'land' && d < driveNearUnposed()) {
            state.targetPos = { x: p.x, z: p.z };
            if (typeof drvState !== 'undefined') drvState.turnSpot = null;
            if (typeof drvNote === 'function') drvNote('near-enough', { d: +d.toFixed(2) });
            return resolve(true);
          }
          if (!look) { setTimeout(check, 100); return; }
          lookAt = now + 490;
          // progress: closer than ever, or (in a manoeuvre) moving at all
          if (d < best - 0.4 || (manoeuvring && Math.hypot(p.x - last.x, p.z - last.z) > 0.3)) { best = Math.min(best, d); lastAt = now; }
          // (or further along the way it follows, though that leads away from the place first: with LA the paver's way round to the road is 280 u long,
          // and after 40 s of it the drive was given up, BUG-572)
          const left = driveWayLeft(p, tp);
          // (suddenly very much longer: what stands there may drive off again, js/drivekeep.js)
          if (Number.isFinite(left)) {
            // (not of the spot he is told to stand still on: that wiped out the place he had had a way to, and he gave up there instead of waiting)
            if (state.riding && d > 2 && Math.hypot(tp.x - goal0.x, tp.z - goal0.z) < 2 && typeof drvState !== 'undefined') drvState.keepHad = { ride: state.riding, x: tp.x, z: tp.z, at: Date.now() };
            const at = leftWas; leftWas = left;
            if (driveMuchLonger(left, at, d) && typeof driveLongWay === 'function') {
              const v = (state.vehicles || []).find(o => o.id === state.riding);
              driveLongWay(v, { x: tp.x, z: tp.z }, left, at).catch(e => console.warn('drive: a long way round', e)).then(waited => {
                if (driveShiftNow()) return resolve(false);
                if (!waited) { lastAt = driveGameMs(); setTimeout(check, 100); return; }
                if (state.riding) state.targetPos = { x: tp.x, z: tp.z };
                if (typeof currentPathKey !== 'undefined') currentPathKey = '';
                best = Infinity; least = Infinity; leftWas = Infinity; dWas = Infinity; lastAt = driveGameMs(); setTimeout(check, 100);
              });
              return;
            }
          }
          if (left < least - 0.4) { least = left; lastAt = now; }
          last = { x: p.x, z: p.z };
          if (onCheck) { try { onCheck(d); } catch (e) {} }
          if (now - lastAt > stallMs || now - t0 > maxMs) return resolve(false);
          setTimeout(check, 100);
        };
        check();
      });
    }

// Climbing in is a step from beside the door (boardingSpot) into the seat: he must be at the door (within the
// arrival tolerance) or already closer to the vehicle than the door is. Nothing jumps him into a seat from
// wherever his walk stopped. (A step ashore from a boat is allowed up to KELO_MOUNT_REACH.)
const KELO_MOUNT_REACH = 3.2;
const DRIVE_ARRIVE_TOLERANCE = 4;   // how far short of its destination a drive still counts as there
const DRIVE_BESIDE = 12;   // the farthest the nearest free place may be from a taken one and still count as there (at (60, -20), in a building, it is 9 to 10)
const DRIVE_GAVE_UP_TOLERANCE = 1;  // the same for a drive that gave up on the way (walkGiveUp)
function keloAtVehicle(v) {
      if (!v || !state.botPos) return false;
      if (state.riding === v.id) return true;
      const b = boardingSpot(v), door = Math.hypot(b.x - v.x, b.z - v.z);
      // (by distance: a door spot inside a building counts as reached at the building's door, arrivalRadius, far away)
      const off = Math.hypot(state.botPos.x - b.x, state.botPos.z - b.z);
      if (off <= 0.9) return true;
      // (where it set him down, up to 1.6 u from its door spot to stand clear of its body (BUG-684), he is at it still, as long as neither has moved. The heavy wrecker's garage
      // jobs asked it there, got no, and were given up before they began, BUG-789)
      const S = vehSetDown;
      if (S && S.id === v.id && Math.hypot(state.botPos.x - S.x, state.botPos.z - S.z) < 0.4 && Math.hypot(S.x - b.x, S.z - b.z) < 1.8 && Math.hypot(v.x - S.vx, v.z - S.vz) < 0.2 && Math.abs(Math.sin(((v.rotY || 0) - S.rotY) / 2)) < 0.03) return true;
      // (a boat's shore spot with its own hull lying over it: as near as his body gets to that is there, js/solid.js. He stopped 1.7 u
      // from it, walked up three times and gave the boat trip up)
      if (vehicleTypeFor(v.name)?.mode === 'water' && typeof arrivalNear === 'function' && off <= Math.min(2.8, arrivalNear(b))) return true;
      return Math.hypot(state.botPos.x - v.x, state.botPos.z - v.z) <= Math.min(KELO_MOUNT_REACH, door);
    }
// Walk up to it (a blocked or timed-out walk is tried again, a few times). True once he is beside it.
async function keloWalkUpTo(v, timeoutMs = 60000, tries = 3) {
      for (let i = 0; i < tries && !keloAtVehicle(v); i++) {
        // (up the boards from the beach: straight at it from the side he stood in the water by the dock, 0.8 under its edge)
        const spot = boardingSpot(v), dock = p => dockDeckTopAt(p.x, p.z) !== null;
        if (dock(spot) && !dock(state.botPos)) { state.targetPos = dockFoot(); await waitForArrival(timeoutMs); }
        state.targetPos = spot;
        await waitForArrival(timeoutMs);
      }
      // (his snowshoes first, js/snowgear.js: then back to its door)
      if (keloAtVehicle(v) && typeof snowGearAboard === 'function' && await snowGearAboard(v) && !keloAtVehicle(v)) return keloWalkUpTo(v, timeoutMs, tries);
      return keloAtVehicle(v);
    }
// Put him at p: one small step when he is right there, otherwise he walks it (a blocked walk tried again a
// few times). True once he is there; false leaves him where his walk stopped.
async function keloGoTo(p, ms = 30000, tries = 3) {
      if (Math.hypot(state.botPos.x - p.x, state.botPos.z - p.z) <= 1.0) {
        state.botPos = { x: p.x, z: p.z }; state.targetPos = { x: p.x, z: p.z };
        return true;
      }
      for (let i = 0; i < tries; i++) {
        state.targetPos = { x: p.x, z: p.z };
        if (await waitForArrival(ms)) return true;
      }
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      return false;
    }
function keloCantReach(v) {
      const name = String((v && v.name) || 'it').replace(/^(an?|the)\s+/i, '');
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      state.speechBubble = `I can't get over to the ${name} from here, so I'll leave it for now.`;
      if (typeof renderAllUI === 'function') renderAllUI();
      return false;
    }

// Can he step from this boat to p? Ashore, within his reach of where he sits; onto the dock, with the boat's end at
// it: over the stern, half the boat's length and a step from there.
function boatStepOff(boat, p) {
      const d = Math.hypot(p.x - state.botPos.x, p.z - state.botPos.z);
      if (d <= KELO_MOUNT_REACH) return true;
      return dockDeckTopAt(p.x, p.z) !== null && d <= boatHalfLength(boat.name) + 1.1;
    }
// Into its berth from beside it: the last of the way and round until the stern is at the dock, rowed while he is
// still in it (it was set on its bay and turned there at once), then onto the dock along the climb-out
// The open water straight out from a berth, clear of the boats beside it and of Ogopogo: with the oars out his boat is 3 u to each side, and
// the canoe's bow lies 4.7 u out from its berth (7.5 out he caught it with an oar, backed off and came again, BUG-382)
const BOAT_OFF_NEAR = 2.5;   // near enough to it to turn and back in
function boatOffBerth(b) { return { x: b.x, z: Math.min(b.z + 7.95, BOAT_OGOPOGO.z0 - 3.85) }; }
// Where the boards begin, on the dry gravel
function dockFoot() { return { x: DOCK_DECK.x, z: DOCK_WAY.z0 + 0.3 }; }
// Does it lie at the dock, its stern to the boards?
function boatAtBerth(b) { return Math.abs(b.x - DOCK_DECK.x) < DOCK_DECK.len / 2 + 1 && b.z > DOCK_DECK.z1 && b.z < DOCK_DECK.z1 + 5; }
// He shoves off from the dock with an oar against its edge (boatPushStart), straight out past the boats on either side; then he
// puts the oars out and rows
async function boatShoveOff(boat) {
      const from = { x: state.botPos.x, z: state.botPos.z }, to = boatOffBerth(boat), far = Math.hypot(to.x - from.x, to.z - from.z), B = BOAT_PUSH;
      const P = far > 1.5 && typeof smPlay === 'function' ? boatPushStart(boat) : null;
      if (!P) { await boatSwingTo(boat, { ...to, rotY: boat.rotY }); boatShipped = null; return; }
      const edge = P.oar.parent.localToWorld(P.tip.clone()), look = () => edge;
      if (typeof setKeloFocus === 'function') setKeloFocus(look, 20000);
      await keloTween(B.takeS * 1000, () => {});   // (his hands on it first)
      await keloTween(B.setS * 1000, k => { P.k = smoothstep(k); });
      // (pushed evenly up to v0, then slowing down as a boat does)
      const tp = 2 * B.stroke / B.v0, tg = 2 * (far - B.stroke) / (B.v0 + B.vEnd), all = tp + tg;
      const gone = k => { const t = k * all, g = t - tp; return Math.min(far, t < tp ? B.v0 * t * t / (2 * tp) : B.stroke + B.v0 * g - (B.v0 - B.vEnd) * g * g / (2 * tg)); };
      const at = k => ({ x: from.x + (to.x - from.x) * gone(k) / far, z: from.z + (to.z - from.z) * gone(k) / far, rotY: boat.rotY });
      await smPlay(boat, all * 1000, at, k => {
        const p = at(k), d = gone(k), off = smoothstep(Math.max(0, Math.min(1, (k * all - tp) / B.liftS)));
        boatCarry(p);
        P.gone = Math.min(d, B.stroke) * (1 - off); P.up = B.lift * off;
        if (off > 0 && typeof clearKeloFocus === 'function') clearKeloFocus(look);
      });
      if (typeof clearKeloFocus === 'function') clearKeloFocus(look);
      boat.x = state.botPos.x; boat.z = state.botPos.z;
      boatShipped = null;
    }
async function boatTieUp(boat, bay) {
      // (from out in front of it he turns there, one oar against the other, clear of the boats on either side; then stern first in between them)
      if (Math.hypot(bay.x - state.botPos.x, bay.z - state.botPos.z) > 3) await boatSwingTo(boat, { x: bay.x, z: Math.max(state.botPos.z, boatOffBerth(bay).z), rotY: bay.rotY });
      if (!(await boatDrawIn(boat, bay))) {
        boatShipped = boat.id;
        if (typeof keloTween === 'function') await keloTween(BOAT_SHIP_S * 1000 + 100, () => {});
        await boatSwingTo(boat, bay);
      }
      state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
      await vehClimbOut(boat);
      boatShipped = null;
      state.targetPos = { ...state.botPos };
      // (ashore along the boards, not off the side of the dock into the water)
      if (dockDeckTopAt(state.botPos.x, state.botPos.z) !== null) await keloGoTo(dockFoot());
    }
// Stern first into the berth: one oar (or the paddle) set in the water astern and drawn toward him, stroke by stroke, there is no room to row
// between the other boats; then its end against the dock's edge, and he takes the way off her with his arms. She glided in by herself, the
// oars in. False: not from here
// The way in, worked out beforehand every 1/60 s: { d: how far she has come, gone, up, dip: the oar } (BOAT_PUSH.in)
function boatDrawWay(far, [hi, lo] = [BOAT_PUSH.stroke, 0]) {
      const I = BOAT_PUSH.in, long = hi - lo, dt = 1 / 60, out = []; let d = 0, v = 0, t = 0, what = 'stroke', from = 0;
      const put = (gone, up, dip) => out.push({ d, gone, up, dip });
      put(hi, 0, I.dip);
      while (out.length < 6000) {
        const left = far - d;
        if (what === 'stroke') {
          v = Math.min(I.top, v + I.acc * dt); d += v * dt; const g = hi - (d - from);
          if (g <= lo) { what = 'back'; t = 0; }
          put(Math.max(lo, g), 0, I.dip);
        } else if (what === 'back') {
          // (out of the water, astern again over it, and in)
          v -= v * I.drag * dt; d += v * dt; t += dt; const k = Math.min(1, t / I.back), more = left > hi + I.last;
          put(lo + long * smoothstep(k), I.clear * Math.sin(Math.PI * k), I.dip * (more ? Math.max(0, 1 - 3 * Math.min(k, 1 - k)) : Math.max(0, 1 - 3 * k)));
          if (k >= 1) { if (more) { what = 'stroke'; from = d; } else what = 'glide'; }
        } else if (left > hi) { v -= v * I.drag * dt; d += v * dt; put(hi, 0, 0); }
        else {
          // (its end at the edge: slower and slower to a stand)
          const a = v * v / (2 * left), T = 2 * left / v, d0 = d; for (let q = dt; q < T; q += dt) { d = d0 + v * q - a * q * q / 2; put(far - d, 0, 0); }
          d = far; put(0, 0, 0); return out;
        }
      }
      return null;
    }
async function boatDrawIn(boat, bay) {
      const from = { x: state.botPos.x, z: state.botPos.z }, far = Math.hypot(bay.x - from.x, bay.z - from.z), turn = bay.rotY + Math.PI / 2 - state.botRotY;
      if (far < 2.5 || Math.abs(bay.x - from.x) > 0.1 || Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 0.05 || typeof smPlay !== 'function') return false;
      const P = boatPushStart(boat, bay), way = P && boatDrawWay(far, P.draw); if (!way) { boatPushEnd(); return false; }
      const edge = new THREE.Vector3(bay.x, DOCK_DECK.top, DOCK_DECK.z1), look = () => edge;
      try {
        Object.assign(P, { k: 1, gone: P.draw[0], up: BOAT_PUSH.in.clear, dip: 0 });
        boatShipped = boat.id;
        if (typeof setKeloFocus === 'function') setKeloFocus(look, 40000);
        await keloTween(BOAT_SHIP_S * (P.slide ? 2000 : 1000) + 100, () => {});
        const n = way.length - 1, at = k => { const i = Math.min(n - 1, Math.floor(k * n)), f = k * n - i, a = way[i], b = way[i + 1], q = {}; for (const w in a) q[w] = a[w] + (b[w] - a[w]) * f; return q; };
        const pose = k => { const e = at(k).d / far; return { x: from.x + (bay.x - from.x) * e, z: from.z + (bay.z - from.z) * e, rotY: bay.rotY }; };
        // (its first stroke begins with the blade going in)
        await keloTween(350, k => { P.up = BOAT_PUSH.in.clear * (1 - k); P.dip = BOAT_PUSH.in.dip * k; });
        // (up to where the oar's end comes to the dock's edge it waits for what is in the way; from there it touches the dock, as it is meant to:
        // that touch held the kayak 5 cm short of her berth)
        const set = k => { const q = at(k); boatCarry(pose(k)); P.gone = q.gone; P.up = q.up; P.dip = q.dip; }, kEnd = way.findIndex(q => far - q.d <= P.draw[0]) / n, ms = n * 1000 / 60;
        if (await smPlay(boat, ms * kEnd, k => pose(k * kEnd), k => set(k * kEnd))) await keloTween(ms * (1 - kEnd), k => set(kEnd + (1 - kEnd) * k));
        // (and the oar laid down beside him)
        P.coming = false; await keloTween(BOAT_PUSH.setS * 1000, k => { P.k = 1 - smoothstep(k); });
      } finally { boatPushEnd(); if (typeof clearKeloFocus === 'function') clearKeloFocus(look); }
      boat.x = state.botPos.x; boat.z = state.botPos.z; boat.rotY = state.botRotY - Math.PI / 2;
      return true;
    }
// The boat goes with him in it to this pose (the script moves of boatShoveOff and boatSwingTo)
function boatCarry(p) { state.botPos = { x: p.x, z: p.z }; state.botRotY = p.rotY + Math.PI / 2; state.targetPos = { ...state.botPos }; }
async function boatSwingTo(boat, bay) {
      const from = { x: state.botPos.x, z: state.botPos.z, r: state.botRotY };
      const want = bay.rotY + Math.PI / 2, turn = Math.atan2(Math.sin(want - from.r), Math.cos(want - from.r));
      const ms = Math.max(600, Math.abs(turn) * 900 + Math.hypot(bay.x - from.x, bay.z - from.z) * 700);
      const at = k => { const e = k * k * (3 - 2 * k); return { x: from.x + (bay.x - from.x) * e, z: from.z + (bay.z - from.z) * e, rotY: from.r + turn * e - Math.PI / 2 }; };
      // (another boat in the way: it waits, and is tied up where it lies when that does not go, js/scriptmoves.js)
      const set = k => boatCarry(at(k));
      if (typeof smPlay === 'function') await smPlay(boat, ms, at, set); else if (typeof keloTween === 'function') await keloTween(ms, set); else set(1);
      boat.x = state.botPos.x; boat.z = state.botPos.z; boat.rotY = state.botRotY - Math.PI / 2;
    }
// Shore spots round the lake from p: in 16 directions, the first dry ground (nearest first)
function boatShoreSpots(p) {
      const out = [];
      for (let k = 0; k < 16; k++) {
        const a = k / 16 * Math.PI * 2, dx = Math.sin(a), dz = -Math.cos(a);
        for (let d = 1; d <= 160; d += 1) {
          const x = p.x + dx * d, z = p.z + dz * d;
          if (d > 3 && Math.abs(x - DOCK_DECK.x) < DOCK_DECK.len / 2 + 1.3 && z > DOCK_DECK.z0 - 0.5 && z < DOCK_DECK.z1) break;   // (the dock is in the way)
          if (getAnalyticalGroundHeight(x, z) >= WATER_LEVEL + 0.05) { out.push({ x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, d }); break; }
        }
      }
      return out.sort((a, b) => a.d - b.d);
    }
// Out on the lake in the boat with no way to the dock: he rows for the dock again, else the nearest shores in
// turn, backing off between tries, until he can step out onto dry ground within reach. He never stands in the
// lake and nothing jumps him ashore. While this runs he does nothing else (isPracticing). True once ashore.
async function boatRowAshore(boat, dockAt = null) {
      const type = vehicleTypeFor(boat.name);
      state.isPracticing = true;
      state.riding = boat.id; state.ridingSpeed = type ? type.speed : 1.6; state.ridingMode = 'water';
      state.moodTitle = `Rowing the ${boat.name.replace(/^(an?|the)\s+/i, '')} back to shore`;
      if (typeof renderAllUI === 'function') renderAllUI();
      for (let i = 0; i < 200; i++) {
        const spots = boatShoreSpots(state.botPos);
        const goal = dockAt && i % 3 === 0 ? dockAt : (spots[(i >> 1) % Math.max(1, spots.length)] || dockAt);
        if (goal) {
          // (to the water in front of the berth: with the oars out there is no room between the boats)
          const off = goal === dockAt ? boatOffBerth(dockAt) : goal;
          state.targetPos = vehicleDestination(boat, type, off);
          await waitForArrival(60000);
          if (goal === dockAt && Math.hypot(state.botPos.x - off.x, state.botPos.z - off.z) <= BOAT_OFF_NEAR) { await boatTieUp(boat, { rotY: BOAT_ROT_Y, ...dockAt }); return true; }
        }
        const near = boatShoreSpots(state.botPos)[0];
        const land = near && Math.hypot(near.x - state.botPos.x, near.z - state.botPos.z) <= KELO_MOUNT_REACH ? near : null;
        if (land) {
          boat.x = Math.round(state.botPos.x * 10) / 10; boat.z = Math.round(state.botPos.z * 10) / 10;
          state.riding = null; state.ridingSpeed = 1; state.ridingMode = null;
          vehClimbStart(boat, 'out', state.botPos, land); await vehWaitClimb();   // (over the side along the climb-out)
          state.targetPos = { ...state.botPos };
          if (typeof renderVehicles3D === 'function') renderVehicles3D();
          return true;
        }
        if (i === 1) { state.speechBubble = "I can't get back to the dock, so I'm rowing for the nearest bit of shore."; if (typeof renderAllUI === 'function') renderAllUI(); }
        await new Promise(r => setTimeout(r, Math.min(60000, 2000 * 2 ** Math.min(5, i))));
      }
      return false;
    }
// After a reload he is never left standing in the lake: if he was out in a boat, he is back in it and rows in
function keloBoatAfterLoad() {
      if (state.riding || !state.botPos || typeof waterDepthAt !== 'function' || waterDepthAt(state.botPos) < 0.3) return false;
      if (typeof iceFloorAt === 'function' && iceFloorAt(state.botPos) > -Infinity) return false;
      const boat = (state.vehicles || []).find(v => vehicleTypeFor(v.name)?.mode === 'water' && Math.hypot(v.x - state.botPos.x, v.z - state.botPos.z) <= 4);
      if (!boat) return false;
      state.botPos = { x: boat.x, z: boat.z };
      boatRowAshore(boat).finally(() => { state.isPracticing = false; }).catch(e => console.warn('boat: row ashore', e));
      return true;
    }
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { try { keloBoatAfterLoad(); } catch (e) { console.warn('boat: after load', e); } }, 0));
}

// Walk to a vehicle, climb in, drive to a target, and park there. opts.rotY: stop facing that way (the last
// stretch is planned as a manoeuvre into the pose, js/manoeuvre.js), after opts.via if given. Returns false
// when he could not reach the vehicle (he never jumps into it from afar), true once he has driven it; the
// caller checks where it stopped. A caller stops its job on false: the machine never moved.
// One drive at a time: a second drive asked for while one is under way (a skill practice picking the pickup he is
// driving, 2026-12-15) walked him to its boarding spot mid-drive and the first drive gave up. It is refused.
var vehDriveRunning = null;
// Climbing in and out: his place in the game moves along with the climb, from the spot beside the door to the
// vehicle's own place (where the drive keeps him while he rides) and back, never in one go. The concrete mixer's
// seat is 4.6 u ahead of its middle: put there at once he moved 5.1-5.6 u in a frame, both ways (soak SEED 42).
// It follows the 'drive' clip's in/out phase (js/kelo-clips.js), or VEH_CLIMB_MS of game time without one.
const VEH_CLIMB_MS = 3000;
var vehSetDown = null;   // where he was last set down out of a vehicle, clear of its body (vehOutSpot), and where that stood (keloAtVehicle)
var vehClimb = null;   // { id, dir: 'in' | 'out', from, to, t0 }
function vehClimbStart(v, dir, from, to) {
      if (dir === 'out') { to = vehOutSpot(v, from, to); vehSetDown = { id: v.id, x: to.x, z: to.z, vx: v.x, vz: v.z, rotY: v.rotY || 0 }; }
      vehClimb = { id: v.id, dir, from: { x: from.x, z: from.z }, to: { x: to.x, z: to.z }, t0: driveGameMs(), seen: false };
      state.targetPos = { x: from.x, z: from.z };
    }
// What he has under him between a boat and the dock or the shore while he climbs over its side: a step from the one to the other. With
// nothing there he went down to the lake's bed on the way, his head under water, and up again (BUG-348)
const BOAT_BOARDS = 0.12;   // a boat's bottom boards over the water
function boatClimbFloorAt(x, z) {
      const c = vehClimb; if (!c) return null;
      if (c.boat === undefined) { const v = (state.vehicles || []).find(q => q.id === c.id); c.boat = Boolean(v && (vehicleTypeFor(v.name) || {}).mode === 'water'); }
      if (!c.boat) return null;
      const [b, s] = c.dir === 'out' ? [c.from, c.to] : [c.to, c.from], dx = s.x - b.x, dz = s.z - b.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - b.x) * dx + (z - b.z) * dz) / L2));
      if (Math.hypot(x - b.x - dx * t, z - b.z - dz * t) > 1) return null;
      const deck = dockDeckTopAt(s.x, s.z), top = deck !== null ? deck : Math.max(WATER_LEVEL, getAnalyticalGroundHeight(s.x, s.z)), low = WATER_LEVEL + BOAT_BOARDS;
      // (up onto the dock's edge by the time he is over it)
      const edge = deck !== null ? Math.max(0.2, Math.min(1, (b.z - DOCK_DECK.z1 - 0.35) / Math.max(0.1, b.z - s.z))) : 1, k = Math.min(1, t / edge);
      return low + (top - low) * k * k * (3 - 2 * k);
    }
// How far along the climb is: the clip's own progress while its phase is the climb's, else by time
function vehClimbU(c) {
      const over = typeof stepOverU === 'function' ? stepOverU(c) : null; if (over !== null) return over;   // (a leg over a bike or the like, js/boarding.js: its own time)
      const cur = typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null;
      const byTime = Math.min(1, (driveGameMs() - c.t0) / VEH_CLIMB_MS);
      if (cur && cur.A && cur.A.name === 'drive' && cur.phase === c.dir && cur.clip && cur.clip.d > 0) { c.seen = true; c.u = Math.max(c.u || 0, Math.min(1, cur.t / cur.clip.d)); return c.u; }
      // (the clip went on to its loop or ended: done; not started yet: by time, at most to where it got to)
      if (c.seen) return 1;
      return Math.max(c.u || 0, byTime);
    }
// Every frame (updateVehicles): his place along the climb, and nothing walks or drives him meanwhile
function vehClimbFrame() {
      const c = vehClimb;
      if (!c) return;
      if (c.dir === 'in' ? state.riding !== c.id : state.riding) { vehClimb = null; return; }
      const u = vehClimbU(c), k = u * u * (3 - 2 * u);
      state.botPos = { x: c.from.x + (c.to.x - c.from.x) * k, z: c.from.z + (c.to.z - c.from.z) * k };
      state.targetPos = { x: state.botPos.x, z: state.botPos.z };
      if (u >= 1) vehClimb = null;
    }
// (only while frames run: with none (a hidden tab, a test with no frames) nothing is drawn and the game clock stands
// still, so the rest of the climb is done at once. A slow frame is still a frame: a second between frames (a hitch,
// or the soak's warp 10) did the rest at once, 5.3 u in a frame; VEH_NO_FRAMES_MS of page time without one is none)
// Real-size fuel use (coordinator, 2026-12-21: "give each vehicle a real-size consumption"; fix/fuel-real reuses
// this table). By the machine's know-how key (js/knowhow.js GEAR_KNOWHOW and the rules added in other files):
// tankL, the tank in litres, and lPer100km, litres per 100 km of driving. For a machine that is rated in litres an
// hour (tracked and site machines), lPer100km is its L/h at its travel speed: lPerH / kmh * 100 (both kept here).
// Source: typical published figures for each class of machine (makers' spec sheets and fleet averages), rounded;
// approximate, not taken from one model's sheet, and not checked against a source in this session.
// Per game unit at 1.6 u/m: litres = lPer100km / 100,000 m / 1.6; percent of the tank = that / tankL * 100.
// Not here (keep FUEL_PER_UNIT, js/knowhow.js): the hot-air balloon (propane by time aloft, balloonPropaneUnits)
// and the e-scooter (battery, SCOOTER_CHARGE_PER_UNIT).
const VEHICLE_FUEL = Object.freeze({
  truck:          { tankL: 350, lPer100km: 45 },                  // 3-axle rigid dump truck
  mixertruck:     { tankL: 300, lPer100km: 50 },                  // 8-9 m3 transit mixer
  graintruck:     { tankL: 400, lPer100km: 40 },
  lowloader:      { tankL: 800, lPer100km: 55 },                  // heavy-haul tractor unit, twin tanks, loaded lowboy
  wrecker:        { tankL: 600, lPer100km: 50 },                  // heavy tow truck, twin saddle tanks
  pickup:         { tankL: 80, lPer100km: 13 },                   // full-size petrol pickup
  kart:           { tankL: 8, lPerH: 3, kmh: 40, lPer100km: 7.5 },
  snowmobile:     { tankL: 40, lPer100km: 15 },
  // his home-built ultralight (js/bom.js: Rotax 582 two-stroke); est., ~60 L tank, 15-20 L/h at ~100 km/h
  airplane:       { tankL: 60, lPerH: 18, kmh: 100, lPer100km: 18 },
  // the Robinson R22 Beta II (js/gearmodels.js): 72 L main + 40 L auxiliary usable (POH, ~112 L), ~30 L/h
  // (8 US gal/h, est.) at ~165 km/h cruise; 100LL avgas
  helicopter:     { tankL: 112, lPerH: 30, kmh: 165, lPer100km: 18 },
  excavator:      { tankL: 400, lPerH: 15, kmh: 5, lPer100km: 300 },    // 20 t crawler excavator
  crusher:        { tankL: 400, lPerH: 25, kmh: 1, lPer100km: 2500 },   // tracked jaw crusher (LT106 class)
  screenplant:    { tankL: 300, lPerH: 12, kmh: 1, lPer100km: 1200 },   // tracked screen
  'rw-dozer':     { tankL: 400, lPerH: 20, kmh: 6, lPer100km: 333 },    // D6 class
  'rw-grader':    { tankL: 300, lPerH: 15, kmh: 30, lPer100km: 50 },
  'rw-soilroller':  { tankL: 250, lPerH: 10, kmh: 10, lPer100km: 100 },
  'rw-tandemroller': { tankL: 150, lPerH: 6, kmh: 10, lPer100km: 60 },
  'rw-paver':     { tankL: 300, lPerH: 15, kmh: 4, lPer100km: 375 },
  farmcompact:    { tankL: 40, lPerH: 4, kmh: 25, lPer100km: 16 },
  farmtractor:    { tankL: 150, lPerH: 12, kmh: 40, lPer100km: 30 },
  farmbigtractor: { tankL: 600, lPerH: 30, kmh: 40, lPer100km: 75 },
  combine:        { tankL: 750, lPerH: 40, kmh: 25, lPer100km: 160 }
});
// Its VEHICLE_FUEL row (null when it is not in the table), and the litres in its tank now (v.fuel stays a percent
// of the tank, as saved games have it)
function vehicleFuelSpec(v) {
      const rule = v && typeof knowHowRule === 'function' ? knowHowRule(v.name) : null;
      return (rule && VEHICLE_FUEL[rule.key]) || null;
    }
function vehicleFuelLitres(v) {
      const f = vehicleFuelSpec(v);
      return f && typeof fuelLeft === 'function' ? Math.round(fuelLeft(v) / 100 * f.tankL * 10) / 10 : null;
    }
// Percent of its tank a unit driven takes, from VEHICLE_FUEL; null when it is not in the table
function vehicleFuelRate(v) {
      const rule = v && typeof knowHowRule === 'function' ? knowHowRule(v.name) : null, f = rule && VEHICLE_FUEL[rule.key];
      if (!f) return null;
      const PU = typeof SITE !== 'undefined' && SITE.unitsPerMetre ? SITE.unitsPerMetre : 1.6;
      return f.lPer100km / 100000 / PU / f.tankL * 100;
    }
var vehFrameSeen = 0;
// The way a drive really went (coordinator, 2026-12-21): the tank used to be charged once, at the end, for the
// straight line from where he climbed in, so a truck could drive any distance and only "run dry" on arrival (live:
// 269 u from Bridge Lane to the plants on a 100-unit tank; its saved place then moved there in one step). Now each
// frame's distance is counted while he drives it; with the tank empty it stops there (walkGiveUp 'out-of-fuel'),
// and the drive is charged for the way it went (vehOdoTaken).
var vehOdo = null;
function vehOdoStart(v) {
      vehOdo = { id: v.id, x: state.botPos.x, z: state.botPos.z, d: 0 };
    }
function vehOdoStep(v, type) {
      if (!vehOdo || vehOdo.id !== v.id || type.mode === 'air' || (vehClimb && vehClimb.id === v.id)) return;
      const p = state.botPos, s = Math.hypot(p.x - vehOdo.x, p.z - vehOdo.z);
      vehOdo.x = p.x; vehOdo.z = p.z; vehOdo.d += s;
      if (typeof fuelNeededBy !== 'function' || !fuelNeededBy(v) || typeof fuelLeft !== 'function') return;
      const rate = fuelNeededBy(v) === 'charge' ? (typeof SCOOTER_CHARGE_PER_UNIT === 'number' ? SCOOTER_CHARGE_PER_UNIT : 0) : (typeof fuelPerUnit === 'function' ? fuelPerUnit(v) : 0);
      if (rate > 0 && fuelLeft(v) - vehOdo.d * rate <= 0 && state.targetPos && Math.hypot(state.targetPos.x - p.x, state.targetPos.z - p.z) > 0.05 && typeof walkGiveUp === 'function') walkGiveUp('out-of-fuel');
    }
// The distance this drive went: what was counted, never less than the straight line (frames not seen, as in a
// drive simulated without them, count the straight line)
function vehOdoTaken(v) {
      const straight = Math.hypot(state.botPos.x - v.x, state.botPos.z - v.z);
      const d = vehOdo && vehOdo.id === v.id ? Math.max(vehOdo.d, straight) : straight;
      vehOdo = null;
      return d;
    }
const VEH_NO_FRAMES_MS = 15000;
function vehFramesRunning() {
      if (typeof document !== 'undefined' && document.hidden) return false;
      return vehFrameSeen > 0 && Date.now() - vehFrameSeen < VEH_NO_FRAMES_MS;
    }
async function vehWaitClimb(maxMs = 12000) {
      const t0 = driveGameMs();
      while (vehClimb && driveGameMs() - t0 < maxMs && vehFramesRunning()) await new Promise(r => setTimeout(r, 50));
      // (held past the limit: the rest of the way at once, as before)
      if (vehClimb) { const c = vehClimb; vehClimb = null; state.botPos = { x: c.to.x, z: c.to.z }; state.targetPos = { ...state.botPos }; }
    }
// Getting off once he is no longer riding (state.riding cleared): from where he sits to beside the door along the
// climb-out, never set there at once (a forklift backed out of the yard row put him 1.9 u in a frame)
async function vehClimbOut(v) {
      vehClimbStart(v, 'out', state.botPos, boardingSpot(v));
      await vehWaitClimb();
    }
// Getting in once state.riding is v's: from beside the door to its place along the climb-in (the vehicle stays
// where it stands meanwhile, updateVehicles), never set into the seat at once
async function vehClimbIn(v) {
      vehClimbStart(v, 'in', state.botPos, { x: v.x, z: v.z });
      await vehWaitClimb();
    }
// Propane aloft: three 10 US gal cylinders, about 30 gal usable, at a sport balloon's burn of about 18 gal an hour,
// so about 1.7 hours up on a full load. Charged by the world time up (the world clock runs WORLD_DAY_MS to a day);
// by the straight-line distance at 0.9 % a unit, a 70 s drift of 160 u emptied the tank ("Out of propane").
const BALLOON_TANK_HOURS = 1.7;
function balloonPropaneUnits(v, gameMs) {
      const worldS = Math.max(0, gameMs) / 1000 * (86400000 / (typeof WORLD_DAY_MS === 'number' ? WORLD_DAY_MS : 43200000));
      const pct = worldS / (BALLOON_TANK_HOURS * 3600) * 100;
      return pct / (typeof fuelPerUnit === 'function' ? fuelPerUnit(v) : 0.9);
    }
// Until he is in the seat (his climb-in clip, js/kelo-cab.js keloCabBoarding): at most 12 s of game time
async function vehWaitBoarded(maxMs = 12000) {
      const t0 = driveGameMs();
      while (typeof keloCabBoarding === 'function' && keloCabBoarding() && driveGameMs() - t0 < maxMs) await new Promise(r => setTimeout(r, 50));
    }
// Until he has climbed out of the last cab (the 'drive' clip's 'out' phase, js/kelo-clips.js): at most 12 s of
// game time. A drive right after a drive (flyBalloon's way home 1.5 s after the way out, a practice session's
// laps) put him back on mid climb-out, and a wind crash then moved him 41-58 cm a frame (Kelo #13).
function keloClimbingOut() {
      const c = typeof keloClip !== 'undefined' && keloClip ? keloClip.cur : null;
      return Boolean(c && c.A && c.A.name === 'drive' && c.phase === 'out');
    }
async function vehWaitClimbedOut(maxMs = 12000) {
      const t0 = driveGameMs();
      while (keloClimbingOut() && driveGameMs() - t0 < maxMs) await new Promise(r => setTimeout(r, 50));
    }
async function driveVehicle(v, target, label, opts = {}) {
      if (vehDriveRunning) return false;
      if (typeof farmTooWide === 'function' && farmTooWide(v, target)) return false;
      // (no way there at all, asked a moment ago and nothing has moved: js/drivekeep.js)
      if (v && !state.riding && typeof driveNoneYet === 'function' && driveNoneYet(v, target)) { await driveKeepSleep(1000); return false; }
      vehDriveRunning = v && v.id || true;
      if (typeof drvState !== 'undefined') drvState.keepShift = null;
      const at = v && { x: v.x, z: v.z }; let began = Date.now();
      try {
        // (through the gap behind the Workshop with a wide truck: lined up before it, js/vehicles.js gapStops)
        let inSeat = false;
        for (const p of v && v.kind !== 'scooter' && !(opts && (opts.seated || opts.via || opts.rig || opts.planned)) ? await gapStops(v, target) : []) if (!(inSeat = (await driveVehicleRun(v, p, label, { rotY: p.h - Math.PI / 2, stayIn: true, seated: inSeat, lineUp: inSeat ? Math.abs(v.x - p.x) : 0 })) !== false)) break;   // (lineUp: on one straight line, not from cell to cell)
        let r = await driveVehicleRun(v, target, label, inSeat ? { ...opts, seated: true } : opts);
        // (a machine of his own shut the only way: driven away, and on to the same place, js/drivekeep.js)
        for (let i = 0; i < 4 && r === false && typeof driveKeepMove !== 'undefined' && driveKeepMove; i++) {
          const { v: o, way, room } = driveKeepMove; driveKeepMove = null;
          await vehWaitClimbedOut();
          if (state.riding || !(await driveOutOfWay(o, way, room))) break;
          await vehWaitClimbedOut();
          if (state.riding) break;
          r = await driveVehicleRun(v, target, label, { ...opts, seated: false });
        }
        if (typeof driveKeepMove !== 'undefined') driveKeepMove = null;
        // (his e-scooter, where he could not ride it off the spot: wheeled out by hand, and on, BUG-499)
        for (let i = 0; i < 2 && r === false && v && v.kind === 'scooter' && !v.broken && typeof scooterWheelFree === 'function' && Math.hypot(v.x - at.x, v.z - at.z) < 2 && Math.hypot(v.x - target.x, v.z - target.z) > 4; i++) {
          await vehWaitClimbedOut();
          if (!(await scooterWheelFree(v))) break;
          at.x = v.x; at.z = v.z;
          r = await driveVehicleRun(v, target, label, opts);
        }
        // (the bike: lifted round on its front wheel, js/bikehand.js, and on)
        for (let i = 0; i < 2 && r === false && v && v.kind === 'bike' && !v.broken && !state.riding && typeof bikeTurnByHand === 'function' && state.walkBlocked && state.walkBlocked.why === 'no-room-to-turn' && state.walkBlocked.at >= began; i++) {
          await vehWaitClimbedOut(); began = Date.now();
          if (!(await bikeTurnByHand(v, drvState.gaveTo))) break;
          r = await driveVehicleRun(v, target, label, opts);
        }
        if (r === false && typeof driveNone !== 'undefined' && driveNone && !driveNone.key && driveNone.v === v.id) driveNone.key = driveNoneKey(v, target);
        return r;
      } finally { vehDriveRunning = null; }
    }
// Driven past a point on the way, not stopped on it: on to the next once it is near enough for its turning circle (the
// last one closer), or past it. Waited for to the metre, the mixer circled the point: every curve planned to it ends
// further along, so it turned round again, 38 to 68 u each time, for 90 s a point (BUG-183, live at (132, -22)).
const DRIVE_PAST_STALL_MS = 30000;
async function drivePassing(v, wp, last = false) {
      const mesh = vehicleMeshes[v.id], me = typeof drvSize === 'function' && mesh ? drvSize(v, mesh) : null, wide = Math.max(8, ((me && me.turnR) || 0) + 1);
      state.targetPos = { x: wp.x, z: wp.z };
      let best = Infinity, bestAt = driveGameMs(), was = Infinity;
      while ((state.riding === v.id || driveAtGate()) && vehFramesRunning()) {
        if (driveAtGate()) { best = Infinity; bestAt = driveGameMs(); await new Promise(r => setTimeout(r, 250)); continue; }
        const d = Math.hypot(wp.x - state.botPos.x, wp.z - state.botPos.z), now = driveGameMs();
        if (d < (last ? Math.max(2, arrivalNear(state.targetPos)) : wide) || (best < wide && d > best + 3)) return true;
        if (d < best - 0.4) { best = d; bestAt = now; }
        // (suddenly a very long way there: what stands there may drive off again, js/drivekeep.js)
        const left = driveWayLeft(state.botPos, wp);
        if (Number.isFinite(left)) {   // (already as it begins to turn round for it)
          if (driveMuchLonger(left, was, d) && typeof driveLongWay === 'function' && await driveLongWay(v, { x: wp.x, z: wp.z }, left, was)) { if (driveShiftNow()) return false; state.targetPos = { x: wp.x, z: wp.z }; if (typeof currentPathKey !== 'undefined') currentPathKey = ''; best = Infinity; bestAt = driveGameMs(); }
          was = left;
        }
        if (now - bestAt > DRIVE_PAST_STALL_MS) return false;
        await new Promise(r => setTimeout(r, 50));
      }
      return false;
    }
// A crawler turned on the spot to face h (js/manoeuvre.js manSpinTo); nothing for any other vehicle, or with no room
async function driveManoeuvre(v, ms = 40000) {
      const t0 = driveGameMs();
      while (manState.traj && state.riding === v.id && vehFramesRunning() && driveGameMs() - t0 < ms) await new Promise(r => setTimeout(r, 50));
    }
async function driveSpin(v, h) {
      const mesh = vehicleMeshes[v.id], me = state.riding === v.id && mesh && typeof manSpinTo === 'function' && typeof drvSize === 'function' ? drvSize(v, mesh) : null;
      if (!me || !me.tracked || Math.abs(manWrap(state.botRotY - h)) < 0.05 || !manSpinTo(state.botPos, state.botRotY, h, me)) return false;
      await driveManoeuvre(v);
      return true;
    }
// Where it has no room to turn on its spot (the garage hall's yard) it turns a few units out and goes in straight (BUG-213)
async function driveSpinFirst(v, target, h) {
      const mesh = vehicleMeshes[v.id], me = mesh && typeof manSpinPlace === 'function' && typeof drvSize === 'function' ? drvSize(v, mesh) : null;
      // (close by, past the grid's edge: the whole way in one plan, js/manoeuvre.js manCrawl)
      const far = typeof pathOffGrid === 'function' && (pathOffGrid(state.botPos) || pathOffGrid(target)), plan = me && me.tracked && far && typeof manCrawl === 'function' ? manCrawl({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, target, h, me) : null;
      if (plan) {
        for (const q of plan) {
          if (state.riding !== v.id) return;
          if (q.spin !== undefined) { state.targetPos = { ...state.botPos }; await driveSpin(v, q.spin); if (Math.abs(manWrap(state.botRotY - q.spin)) > 0.1) return; continue; }
          state.targetPos = { x: q.x, z: q.z };
          manSpinRun(state.botPos, q, q.rev ? 1 : -1);
          await driveManoeuvre(v, 60000);
          if (Math.hypot(state.botPos.x - q.x, state.botPos.z - q.z) > 1) return;
        }
        return;
      }
      const at = me && me.tracked ? manSpinPlace(state.botPos, target, h, me) : null;
      if (!at) return;
      state.targetPos = { x: at.x, z: at.z };
      await waitForDriveArrival();
      if (state.riding !== v.id || Math.hypot(state.botPos.x - at.x, state.botPos.z - at.z) > 1.5) return;
      const line = Math.atan2(target.x - state.botPos.x, target.z - state.botPos.z) + (at.d > 0 ? Math.PI : 0);
      state.targetPos = { ...state.botPos };
      await driveSpin(v, line);
      if (state.riding !== v.id || Math.abs(manWrap(state.botRotY - line)) > 0.1) return;
      state.targetPos = { x: target.x, z: target.z };
      manSpinRun(state.botPos, target, at.d);
      await driveManoeuvre(v);
    }
// How far the low-loader backs out along its own tracks when it is held, the first time, the second and the third
const ARTIC_OUTS = [8, 16, 30];
async function driveVehicleRun(v, target, label, opts = {}) {
      const driveStartedAt = Date.now(), droveFrom = { x: v.x, z: v.z };
      const type = vehicleTypeFor(v.name);
      // Nothing parks on the runway field or its taxiway (js/agent.js)
      if (typeof runwayKeepOff === 'function') target = runwayKeepOff(target);
      // (already driving something else: not two at once)
      if (state.riding && state.riding !== v.id) return false;
      await vehWaitClimbedOut();
      // (seated: he is in the seat already, whoever left him there: no walking up to it, no climbing in. Asked for without a word that he is,
      // it was sent off to the spot beside its own door while he climbed in a second time, and as that climb let go of it it was put 2.5 u on
      // in one frame, BUG-781)
      if (state.riding === v.id && vehClimb && vehClimb.id === v.id && vehClimb.dir === 'in') await vehWaitClimb();
      const seated = state.riding === v.id;
      if (type.kind === 'scooter' && !seated && !state.riding && v.plugged && typeof scooterCableTo === 'function') {
        keloStepAt('Unplugging the e-scooter', 'the e-scooter', SCOOTER_DOCK);
        if (!(await scooterCableTo(v, false))) return keloCantReach(v);
        if (state.riding) return false;
      }
      if (type.kind === 'scooter' && !seated && !state.riding && typeof scooterRollOut === 'function' && Math.hypot(v.x - SCOOTER_DOCK.x, v.z - SCOOTER_DOCK.z) < 0.4) {
        state.moodTitle = 'Walking to the e-scooter';   // (it is wheeled off once he stands by it: js/escooter.js)
        renderAllUI();
        v.plugged = false;
        scooterDockShow(v);
        await scooterRollOut(v);
        if (state.riding) return false;
      }
      const board = seated ? { x: state.botPos.x, z: state.botPos.z } : boardingSpot(v);
      state.targetPos = board;
      if (!seated) state.moodTitle = `Walking to the ${v.name.replace(/^(an?|the)\s+/i, '')}`;
      renderAllUI();
      if (!seated && !(await keloWalkUpTo(v))) return keloCantReach(v);
      state.riding = v.id;
      // (its own parked box out of the world at once, js/machinepark.js)
      boatShipped = type.mode === 'water' && !seated && boatAtBerth(v) ? v.id : null;
      if (typeof parkReleaseOnMount === 'function') parkReleaseOnMount(v);
      state.ridingSpeed = type.speed;
      state.ridingMode = type.mode;
      // (every vehicle keeps facing the way it stands when he climbs in: its body follows his heading from now on
      // (updateVehicles), and taking the way he walked up spun a parked pickup 223 degrees in one frame, into the
      // trailer in the next bay; an articulated rig's trailer would fold)
      state.botRotY = (v.rotY || 0) + Math.PI / 2;
      if (type.kind === 'scooter') {
        v.plugged = false;
        if (typeof scooterDockShow === 'function') scooterDockShow(v);
      }
      // (from beside the door to its place as he climbs in: vehClimbFrame; the drive starts once he is in)
      if (!seated) vehClimbStart(v, 'in', state.botPos, { x: v.x, z: v.z });
      state.moodEmoji = type.kind === 'scooter' ? '🛴' : type.kind === 'boat' ? '🛶' : type.kind === 'plane' ? '✈️' : type.kind === 'air' ? (/balloon/i.test(v.name) ? '🎈' : '🚁') : '🚚';
      state.moodTitle = label || `Driving the ${v.name.replace(/^(an?|the)\s+/i, '')}`;
      renderAllUI();
      const air = type.mode === 'air', mesh = vehicleMeshes[v.id];
      // (an aircraft held on the ground while he climbs in: it rose 78 cm under him in the basket, Kelo #12)
      if (air && mesh) Object.assign(mesh.userData, { alt: 0, landing: true, lift: 1 });
      await vehWaitClimb();
      // (its arm was left over the dig: ahead over its tracks before it drives, js/earthworks.js)
      if (v.kind === 'excavator' && mesh && mesh.userData.house && typeof excavatorRest === 'function' && Math.abs(Math.sin(mesh.userData.house.rotation.y / 2)) > 0.02) await excavatorRest(v);
      if (boatShipped === v.id && state.riding === v.id) await boatShoveOff(v);
      vehOdoStart(v);
      const upAt = driveGameMs();
      if (air && mesh) {
        // Lift off first: climb most of the way up before heading anywhere. Not while he is still climbing into
        // the basket (js/kelo-cab.js keloCabBoarding)
        await vehWaitBoarded();
        if (typeof seatbeltOn === 'function') await seatbeltOn(v.id);   // (buckled in before the rotor starts, js/seatbelt.js)
        mesh.userData.landing = false;
        mesh.rotation.z = 0;
        state.targetPos = (typeof takeoffRunFor === 'function' && takeoffRunFor(v)) || { ...state.botPos };
        state.speechBubble = /balloon/i.test(v.name) ? 'Burner on... and up we go!' : 'Lifting off!';
        renderAllUI();
        await waitForAltitude(v, a => a > (/balloon/i.test(v.name) ? CRUISE_ALTITUDE.balloon : CRUISE_ALTITUDE.helicopter) * 0.75);
      }
      // A balloon in strong wind is blown off course and comes down in pieces (js/wind.js)
      if (typeof windWillCrash === 'function' && windWillCrash(v)) { await crashInWind(v, target); return false; }   // (it never got there)
      // (round the plants' one-way truck loop first, when the trip goes into, out of or about it: js/plantsite.js)
      // (not to or from the rail bridge's road, js/railbridge.js: its east half and ramp run through the plants' box
      // overhead, and a truck to the east ramp was sent round the loop first, under the Pass Road span or blocked,
      // live 2026-12-21)
      // (opts.lineUp, with rotY: from that far back along the way it is to face, on one curve that ends dead on the spot
      // and straight, for a truck under a chute)
      const lead = opts && opts.lineUp && Number.isFinite(opts.rotY) && type.mode === 'land' && !type.articulated
        ? { x: target.x - Math.cos(opts.rotY) * opts.lineUp, z: target.z + Math.sin(opts.rotY) * opts.lineUp } : null;
      const onBridge = p => typeof railBridgeRawSurfaceAt === 'function' && typeof laExpansionOn === 'function' && laExpansionOn() && railBridgeRawSurfaceAt(p.x, p.z) !== null;
      const loopWay = typeof plantLoopWaypoints === 'function' && !(opts && opts.rig && opts.rig.load) && !onBridge(target) && !onBridge(state.botPos) ? plantLoopWaypoints(v, type, state.botPos, lead || target) : [];
      for (let i = 0; i < loopWay.length && state.riding === v.id; i++) await drivePassing(v, loopWay[i], i === loopWay.length - 1);
      // (opts.rig, js/rigplan.js: a planned stop on one of its poses, a tow truck to what it lifts or to the shop with it on)
      let rigged = opts && opts.rig && type.mode === 'land' && typeof rigDrive === 'function' ? await rigDrive(v, target, opts.rig) : null;
      // An articulated rig with a pose to reach drives a forward-only path at its turning circle (js/lowloader.js
      // articRoute), point by point, taking the next point once it is within 8 units (no stopping at each)
      // (point by point along a planned forward route, taking the next point once within 8 units (the last within
      // 1.5); false if it stopped short of one)
      // (the low-loader by itself: held by what stands there it backs out along its own tracks and goes on from there, below)
      const solo = v.kind === 'lowloader' && !(opts && (opts.towArtic || opts.rig || opts.planned)) && state.riding === v.id && typeof articBackOut === 'function';
      // (given up as stuck on a plain way: held as well. It only left out what it could not turn into: the loaded rig swung wide on open ground, was
      // no nearer to its next point, gave up, and drove straight at the place itself, which it reached slanting: the quarry shift with LA)
      const wasBlocked = state.walkBlocked, heldUp = () => {
        const b = state.walkBlocked;
        if (solo && !drvState.articHeld && drvState.articSolo === v.id && state.riding === v.id && b && b.why === 'stuck' && b.at >= driveStartedAt && b !== wasBlocked) { state.walkBlocked = wasBlocked; drvArticHeld('stuck'); }
        return solo && Boolean(drvState.articHeld);
      };
      if (solo) { drvState.articSolo = v.id; drvState.articHeld = null; drvState.articMet = []; }
      const articFollowPts = async pts => {
        if (pts.length && typeof drvState !== 'undefined') { drvState.keepHad = { ride: v.id, x: target.x, z: target.z, at: Date.now() }; drvState.articFollow = true; drvState.articWay = v.kind === 'lowloader' && typeof articDense === 'function' ? articDense(pts) : null; }
        try { for (const wp of pts) {
          state.targetPos = { x: wp.x, z: wp.z };
          let best = Infinity, bestAt = driveGameMs();
          for (;;) {
            const d = Math.hypot(wp.x - state.botPos.x, wp.z - state.botPos.z), now = driveGameMs();
            if (d < (wp.last ? 1.5 : 8) || state.riding !== v.id || heldUp()) break;
            if (d < best - 0.4) { best = d; bestAt = now; }
            if (now - bestAt > 30000) break;
            await new Promise(r => setTimeout(r, 100));
          }
          if (heldUp() || state.riding !== v.id || Math.hypot(wp.x - state.botPos.x, wp.z - state.botPos.z) >= (wp.last ? 1.5 : 8)) return false;
        } } finally { if (typeof drvState !== 'undefined') { drvState.articFollow = false; drvState.articWay = null; } }
        return true;
      };
      // (its turning circle as it is now: wider with the trailer's telescope out, js/lowloader.js LL_ARTIC.sized)
      // (a truck with a trailer on its hitch, opts.towArtic { turnR, planWidth }, is driven the same way: forward
      // only, js/fueldepot.js. A backing manoeuvre would push the trailer.)
      const towArtic = (opts && opts.towArtic) || null;
      const artA = towArtic ? towArtic : type.articulated && typeof type.articulated.sized === 'function' ? type.articulated.sized(v) : type.articulated;
      // A leg longer than articRoute plans whose route sets off behind the rig: first a forward route at its
      // turning circle onto the route (js/lowloader.js articLeadIn); the route planner on from there
      // (the whole of it planned first where those ways would not take tractor and trailer there, js/lowloader.js articWholeWay)
      const artOn = opts && opts.via && Number.isFinite(opts.rotY) ? Math.hypot(target.x - opts.via.x, target.z - opts.via.z) : 0;   // (the run-in after the via, looked at with it)
      let whole = v.kind === 'lowloader' && !towArtic && state.riding === v.id && typeof articWholeWay === 'function' ? await articWholeWay(v, artA, (opts && opts.via) || target, opts && opts.rotY, false, artOn) : null;
      // (only as far as the grid's edge: to there, and the rest planned from there)
      if (whole && whole.gate) {
        await articFollowPts(whole); state.targetPos = { ...state.botPos }; currentPathKey = '';
        whole = !heldUp() && opts && Number.isFinite(opts.rotY) ? await articWholeWay(v, artA, opts.via || target, opts.rotY, false, artOn) : null; if (whole && whole.gate) whole = null;
      }
      // (as near as the whole rig can stand to a place that is taken, js/lowloader.js articWholeWay: there, no more shunting at it)
      const besideIt = way => {
        const e = way && way.beside && !heldUp() && state.riding === v.id ? way[way.length - 1] : null;
        if (!e || Math.hypot(state.botPos.x - e.x, state.botPos.z - e.z) > 3) return false;
        drvNote('near-enough', { d: +Math.hypot(state.botPos.x - target.x, state.botPos.z - target.z).toFixed(2), by: 'the rig' });
        drvState.nearEnough = { id: v.id, at: Date.now() }; state.targetPos = { ...state.botPos }; return true;
      };
      let stands = false;
      if (whole && !(opts && Number.isFinite(opts.rotY))) { await articFollowPts(whole); state.targetPos = { ...state.botPos }; currentPathKey = ''; stands = !(opts && opts.via) && besideIt(whole); }
      if (!whole && !heldUp() && type.articulated && typeof articLeadIn === 'function' && typeof findPath === 'function') {
        const g = (opts && opts.via) || target;
        // (or a nearer one with no forward route straight into its pose. Live: loaded in front of the garage hall facing
        // south, its way behind it, 105 u: it swung wide on the plain route and gave up, 'stuck')
        const posed0 = opts && Number.isFinite(opts.rotY) && typeof articRoute === 'function';
        if (Math.hypot(g.x - state.botPos.x, g.z - state.botPos.z) > 160
          || (posed0 && !(await articRouteSlow(v, artA, { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, { x: g.x, z: g.z, h: opts.rotY + Math.PI / 2 })).length)) {
          const from = { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, partial0 = currentPathPartial;
          if (typeof drvState !== 'undefined') drvState.noLeadIn = true;
          let route;
          try { route = findPath({ x: from.x, z: from.z }, { x: g.x, z: g.z }); } finally { if (typeof drvState !== 'undefined') drvState.noLeadIn = false; }
          const ok = !currentPathPartial;
          currentPathPartial = partial0; currentPathKey = '';
          // (with the telescope out, whichever way the route sets off: its first turn is planned with the trailer cutting
          // in. Live: the screen plant loaded in a 12 u lane, the plain route turned west at its end and the trailer's
          // middle ran onto the corner, 'no-room-for-the-rig')
          const ext = typeof llExt === 'function' && v.kind === 'lowloader' ? llExt(v) : 0;
          const lead = ok ? await (ext > 0 ? articLeadInSlow(v, artA, from, route, 0) : articLeadInSlow(v, artA, from, route)) : [];
          if (lead.length) { await articFollowPts(lead); state.targetPos = { ...state.botPos }; currentPathKey = ''; }
        }
      }
      // A posed stop farther than articRoute plans (160 u): on the route planner toward it, and from within
      // ARTIC_NEAR a forward route into the pose, tried every 10 units nearer until one fits. Live: the loaded rig
      // drove the plain route to its via at the quarry, arrived facing west for a run-in east, and stopped ('stuck')
      let near = whole;
      if (!near && !heldUp() && type.articulated && opts && Number.isFinite(opts.rotY) && typeof articRoute === 'function') {
        const g = opts.via || target, h = opts.rotY + Math.PI / 2, dg = () => Math.hypot(g.x - state.botPos.x, g.z - state.botPos.z);
        if (dg() > ARTIC_NEAR) {
          state.targetPos = { x: g.x, z: g.z };
          let best = Infinity, bestAt = driveGameMs(), tried = Infinity;
          for (;;) {
            const d = dg(), now = driveGameMs();
            if (heldUp() || state.riding !== v.id || (state.walkBlocked && state.walkBlocked.at >= driveStartedAt)) break;
            if (d <= ARTIC_NEAR && tried - d >= 10) {
              tried = d;
              // (planned while it rolls on, a few units at most: the points are 8 u apart and taken from 8 u off)
              const plan = () => articRouteSlow(v, artA, { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, { x: g.x, z: g.z, h });
              const x0 = state.botPos.x, z0 = state.botPos.z, gone = () => Math.hypot(state.botPos.x - x0, state.botPos.z - z0);
              let pts = await plan();
              // (a longer plan, and it had rolled past where the way begins: it stands and plans from there. Its first points lay
              // behind it, and the rig with the crusher on turned about before the quarry and gave up: BUG-362)
              if (pts.length && gone() > 4 && state.riding === v.id) {
                for (let was = null; !was || Math.hypot(state.botPos.x - was.x, state.botPos.z - was.z) > 0.02;) { was = { ...state.botPos }; state.targetPos = { ...state.botPos }; currentPathKey = ''; await new Promise(r => setTimeout(r, 400)); }
                pts = await plan();
                if (!pts.length) state.targetPos = { x: g.x, z: g.z };
              }
              if (pts.length) { near = pts; break; }
            }
            if (d < 8) break;
            if (d < best - 0.4) { best = d; bestAt = now; }
            if (now - bestAt > 40000) break;
            await new Promise(r => setTimeout(r, 100));
          }
        }
      }
      // (opts.planned: the whole way from where it stands, tractor and trailer, as poses it follows exactly, js/fueldepot.js fuelTowWay)
      const own = opts && opts.planned && state.riding === v.id ? await opts.planned({ x: state.botPos.x, z: state.botPos.z, h: state.botRotY }) : null;
      if (own) { target = own.goal; own.path.exact = true; Object.assign(manState, { traj: own.path, i: 0, s: 0, v: 0, pause: 0, goal: target, rider: v.id }); }
      let runIn = false;
      const intoPose = async near => {
        const g = opts.via || target, h = opts.rotY + Math.PI / 2;
        const pts = near || await articRouteSlow(v, artA, { x: state.botPos.x, z: state.botPos.z, h: state.botRotY }, { x: g.x, z: g.z, h });
        // (a straight run-in from the via to the stop, dead ahead on the pose's heading: driven on along the same
        // line, point by point, the last within 1.5 units. Planned afresh from the via, a stop off the route grid
        // stalled it: live, the loaded-for-the-road rig at the via 36 units short, 'stuck')
        const fx = Math.cos(opts.rotY), fz = -Math.sin(opts.rotY), ax = target.x - g.x, az = target.z - g.z, along = ax * fx + az * fz;
        if (pts.length && opts.via && along > 4 && Math.abs(-ax * fz + az * fx) < 1.5) {
          const n = Math.ceil(along / 8);
          for (let i = 1; i <= n; i++) pts.push({ x: g.x + ax * i / n, z: g.z + az * i / n, last: i === n });
          runIn = true;
        }
        if (!(await articFollowPts(pts))) runIn = false;
        if (runIn) state.targetPos = { ...state.botPos };
      };
      const intoPoseToo = !own && artA && opts && Number.isFinite(opts.rotY) && typeof articRoute === 'function';
      if (intoPoseToo && !heldUp()) await intoPose(near);
      let linedUp = Boolean(own);
      if (lead) {
        state.targetPos = { ...lead };
        await waitForDriveArrival();
        const me = state.riding === v.id && drvRiding(), here = { x: state.botPos.x, z: state.botPos.z };
        if (me && Math.hypot(here.x - target.x, here.z - target.z) < opts.lineUp + 4) {
          const hard = manHardGrid(target, here, me), others = drvOtherVehicles(me), fp = manFootprint(me);
          const start = manPoseHits(here.x, here.z, state.botRotY, me, hard, others, fp);
          const path = drvLineUpPath(here, state.botRotY, target, opts.rotY + Math.PI / 2, me.turnR, q => q.every((o, i) => i % 2 || manPoseHits(o.x, o.z, o.h, me, hard, others, fp) <= start));
          if (path) { path.exact = true; Object.assign(manState, { traj: path, i: 0, s: 0, v: 0, pause: 0, goal: target, rider: v.id }); linedUp = true; }
        }
      }
      let posed = !runIn && !linedUp && opts && Number.isFinite(opts.rotY) && !towArtic && type.mode === 'land' && typeof manSetPoseGoal === 'function';
      if (posed && opts.via && !heldUp()) { state.targetPos = { x: opts.via.x, z: opts.via.z }; await waitForDriveArrival(); }
      if (posed && rigged === null && !heldUp()) await driveSpinFirst(v, target, opts.rotY + Math.PI / 2);
      if (posed) manSetPoseGoal({ x: target.x, z: target.z, rotY: opts.rotY });
      const lastWay = async () => { try {
        state.targetPos = own ? { ...target } : vehicleDestination(v, type, target, posed);
        // a stop with a heading: once it is near, the route is planned again from there, which plans the
        // manoeuvre into the pose (js/manoeuvre.js manConsider)
        let replanned = false;
        await waitForDriveArrival(600000, 40000, posed ? d => {
          if (!replanned && d < 36 && !manState.traj && typeof currentPathKey !== 'undefined') { replanned = true; currentPathKey = ''; }
        } : null);
        // there but not lined up: one more manoeuvre from where it stands (a turn in a few legs)
        const want = opts.rotY + Math.PI / 2, err = Math.abs(Math.atan2(Math.sin(state.botRotY - want), Math.cos(state.botRotY - want)));
        if (posed && state.riding === v.id && err > 0.15 && Math.hypot(state.botPos.x - target.x, state.botPos.z - target.z) < 8) {
          manSetPoseGoal({ x: target.x, z: target.z, rotY: opts.rotY });
          if (typeof manConsider === 'function' && manConsider({ x: state.botPos.x, z: state.botPos.z }, [{ x: target.x, z: target.z }], { x: target.x, z: target.z }, true)) {
            state.targetPos = { x: target.x, z: target.z };
            await waitForDriveArrival(300000, 40000);
          }
        }
        // (a crawler still not facing its way: round on the spot)
        if (posed && Math.hypot(state.botPos.x - target.x, state.botPos.z - target.z) < 3) await driveSpin(v, opts.rotY + Math.PI / 2);
      } finally {
        if (posed) manSetPoseGoal(null);
      } };
      if (rigged === null && !own && type.mode === 'land' && typeof farmYardLeg === 'function') await farmYardLeg(v, target, posed ? opts.rotY : null);
      if (rigged === null && !heldUp() && !stands) await lastWay();
      // Held on the way: back out, further each time, and the whole of the way planned from there, tractor and trailer
      const onAgain = async out => {   // (false: no way on from here)
        drvState.articHeld = null; drvState.articSolo = v.id; state.targetPos = { ...state.botPos }; currentPathKey = '';
        const g = (opts && opts.via) || target;
        let on = await articWholeWay(v, artA, g, opts && opts.rotY, true, artOn);
        // (none that keeps further off what held it: then as close as the planner thinks right)
        if (!on && (drvState.articMet || []).length) { drvState.articMet = []; on = await articWholeWay(v, artA, g, opts && opts.rotY, true, artOn); }
        if (on && on.gate) { drvNote('artic-gate', { to: on.length }); await articFollowPts(on); state.targetPos = { ...state.botPos }; currentPathKey = ''; if (heldUp()) return true; on = await articWholeWay(v, artA, g, opts && opts.rotY, true, artOn) || []; }
        drvNote('artic-again', { out, way: on ? on.length : 0 });
        if (!on) { drvState.articHeld = 'no way'; return false; }
        runIn = false;
        if (intoPoseToo) { await intoPose(on.length ? on : null); posed = !runIn; if (!runIn && !heldUp()) { manSetPoseGoal({ x: target.x, z: target.z, rotY: opts.rotY }); await lastWay(); } }
        else { await articFollowPts(on); if (!heldUp() && ((opts && opts.via) || !besideIt(on))) await lastWay(); }
        return true;
      };
      // (the road itself is shut: no way as things stand, and there was one, or is with nothing parked there. Further back is no nearer to it, he waits for it here,
      // js/drivekeep.js. Backing out ever further, each time with the whole search anew, the loaded rig was minutes at it before it waited)
      const roadShut = async () => typeof driveWayNow === 'function' && (await driveWayNow(v, target)) === null
        && (Math.hypot(state.botPos.x - droveFrom.x, state.botPos.z - droveFrom.z) > 10 || Boolean(await driveWayNow(v, target, true)));
      const backAndOn = async () => {
        for (let n = 0; n < ARTIC_OUTS.length && heldUp() && state.riding === v.id; n++) {
          if (await roadShut()) break;
          drvState.articHeld = null; drvState.articSolo = null;
          const out = await articBackOut(v, ARTIC_OUTS[n]);
          if (state.riding !== v.id) break;
          await onAgain(out);
        }
      };
      if (solo) await backAndOn();
      // (got there, give or take a parking space; stopped short: false, after parking where it stopped)
      const isThere = note => {
        const arriveAt = own ? target : vehicleDestination(v, type, target, posed);
        // (a drive that gave up on the way, js/scene.js walkGiveUp: there only if it stopped right on the spot. The
        // tolerance alone counted a 4WD that gave up turning ('no-room-to-turn', 9 frames of riding) as there.)
        // (a bike whose place lies on a bank: there where the way was led to instead, js/driving.js, and on from there on foot, BUG-507)
        const mv = typeof drvState !== 'undefined' && drvState.movedTo, led = mv && mv.id === v.id && Math.hypot(mv.for.x - arriveAt.x, mv.for.z - arriveAt.z) < 1;
        const short = Math.min(Math.hypot(state.botPos.x - arriveAt.x, state.botPos.z - arriveAt.z), led ? Math.hypot(state.botPos.x - mv.x, state.botPos.z - mv.z) : Infinity);
        const gaveUp = state.walkBlocked && state.walkBlocked.at >= driveStartedAt;
        // (its nose at the place, and something stands on that: js/vehiclesolid.js vsStopped)
        // (the place itself is taken, a wall's corner 2 u from it: the way there was led beside it, js/driving.js, and as near as any drive ends is there. The
        // paver 2.4 u from its place gave up its last turn, and the whole haul was "not there". One that got nowhere from where it stood is not)
        const tk = typeof drvState !== 'undefined' && drvState.taken, besideTaken = !posed && gaveUp && tk && tk.id === v.id && tk.at >= driveStartedAt && Math.hypot(tk.x - arriveAt.x, tk.z - arriveAt.z) < 1 && Math.hypot(droveFrom.x - arriveAt.x, droveFrom.z - arriveAt.z) > DRIVE_ARRIVE_TOLERANCE * 2;
        const nose = !posed && !gaveUp && typeof drvState !== 'undefined' && drvState.nearEnough && drvState.nearEnough.id === v.id && drvState.nearEnough.at >= driveStartedAt;
        // (where there is no room for it at the place it stops at the nearest that has, and beside it is there. Not 19 u off: BUG-472)
        const size = type.mode === 'land' && mesh && typeof drvSize === 'function' ? drvSize(v, mesh) : null, beside = !size || Math.hypot(state.botPos.x - target.x, state.botPos.z - target.z) <= Math.max(DRIVE_BESIDE, size.len / 2 + DRIVE_ARRIVE_TOLERANCE);
        if (note && !beside && typeof drvNote === 'function') drvNote('not-there', { off: +Math.hypot(state.botPos.x - target.x, state.botPos.z - target.z).toFixed(1) });
        return rigged !== null ? rigged : beside && (Boolean(nose) || short <= (gaveUp && !besideTaken ? DRIVE_GAVE_UP_TOLERANCE : DRIVE_ARRIVE_TOLERANCE));
      };
      // (held up on the way: round it, another way, or he waits and goes on, to the same place, js/drivekeep.js)
      const mayKeep = /^(land|snow)$/.test(type.mode) && !own && !(opts && opts.oneOf) && !towArtic && (rigged === null || (opts.rig && opts.rig.load)) && typeof driveKeepOn === 'function' && state.riding === v.id;
      if (mayKeep) {
        const H = drvState.keepHad, to = rigged === null && !solo ? vehicleDestination(v, type, target, posed) : target;
        await driveKeepOn(v, to, {
          there: isThere, began: driveStartedAt, once: solo, move: !(opts && opts.seated && opts.stayIn), had: Boolean(H && H.ride === v.id && H.at >= driveStartedAt && Math.hypot(H.x - to.x, H.z - to.z) < 2) || (rigged !== null && Math.hypot(state.botPos.x - droveFrom.x, state.botPos.z - droveFrom.z) > 10),   // (a towing rig that got under way had a way)
          go: async () => {
            if (rigged !== null) { rigged = await rigDrive(v, target, opts.rig); return; }
            if (solo) { if (!(await onAgain(0)) || heldUp()) await backAndOn(); return; }
            if (posed) manSetPoseGoal({ x: target.x, z: target.z, rotY: opts.rotY });
            await lastWay();
          },
        });
      }
      if (solo) { drvState.articSolo = null; drvState.articHeld = null; }
      // (he is not in it any more, js/drivekeep.js: it stands where it stood, not where he is)
      if (mayKeep && state.riding !== v.id) return false;
      const reached = isThere(true);
      if (air && mesh) {
        // A gentle descent onto the spot
        mesh.userData.landing = true;
        await waitForAltitude(v, a => a < 0.05);
      }
      // (a balloon's burner uses propane by the time it is up, not the way the wind carried it, js/flight.js drift)
      if (typeof burnFuel === 'function') burnFuel(v, /balloon/i.test(v.name) ? balloonPropaneUnits(v, driveGameMs() - upAt) : vehOdoTaken(v));
      // Wear and tear, kept apart from fuel (js/garage.js services it away)
      if (typeof wearVehicle === 'function') wearVehicle(v, Math.hypot(state.botPos.x - v.x, state.botPos.z - v.z));
      // Every real trip is a little practice (js/skills.js)
      if (typeof gainSkill === 'function' && typeof skillCandidates === 'function') {
        const c = skillCandidates(v).find(x => x.vehicle === v);
        if (c && !skillSessionRunning) gainSkill(c.key, c.label, 2);
      }
      // (his own side shut in: on or back a little until it is free, js/ownside.js. Not when he stays in his seat)
      if (type.mode === 'land' && !(reached && opts && opts.stayIn) && typeof ownSideRoll === 'function') await ownSideRoll(v);
      // (to the millimetre: to a tenth it jumped up to 4 cm under him as he got off)
      v.x = Math.round(state.botPos.x * 1000) / 1000;
      v.z = Math.round(state.botPos.z * 1000) / 1000;
      v.rotY = state.botRotY - Math.PI / 2;
      // A boat afloat with no dock or dry shore within a step: he stays in it (stepping out there put him in deep
      // water: "Blub!", Kelo #10). The next leg goes on from the boat; with none he rows ashore (boatAfloatCheck).
      if (type.mode === 'water') {
        const ashore = boardingSpot(v);
        if (!boatStepOff(v, ashore)) {
          state.targetPos = { x: state.botPos.x, z: state.botPos.z };
          if (!(opts && opts.afloatOk)) boatAfloatCheck(v);   // (afloatOk: the caller rows it on itself)
          return reached;
        }
      }
      // (stayIn: got there, and the caller drives it on from the seat and gets him off itself, js/forklift.js)
      if (reached && opts && opts.stayIn) return true;
      if (air && typeof seatbeltOff === 'function') await seatbeltOff(v.id);
      state.riding = null;
      state.ridingSpeed = 1;
      state.ridingMode = null;
      renderVehicles3D();
      // Climb out beside the driver's door (a boat: onto the dock or the shore beside it) rather than standing
      // where the vehicle is: along the climb-out, from its place to there (vehClimbFrame)
      vehClimbStart(v, 'out', state.botPos, boardingSpot(v));
      await vehWaitClimb();
      scheduleReturnHome(v);
      return reached;
    }
// Left afloat after a drive: if no other drive takes the boat on within BOAT_AFLOAT_WAIT_MS of game time, he
// rows it in to its dock (or the nearest shore) and steps out there
const BOAT_AFLOAT_WAIT_MS = 8000;
function boatAfloatCheck(v) {
      const t0 = driveGameMs();
      const check = () => {
        if (state.riding !== v.id || !state.vehicles.includes(v)) return;
        if (vehDriveRunning || driveGameMs() - t0 < BOAT_AFLOAT_WAIT_MS) { setTimeout(check, 500); return; }
        const bay = typeof homeBayFor === 'function' ? homeBayFor(v) : null;
        boatRowAshore(v, bay ? { x: bay.x, z: bay.z } : null)
                    .catch(e => console.warn('boat: row ashore', e))
          .finally(() => { state.isPracticing = false; });
      };
      setTimeout(check, 500);
    }

let returningVehicleHome = false;
// The e-scooter home: ridden to behind its dock, wheeled in from there by hand and plugged in (js/escooter.js)
async function scooterRideHome(v, label) {
      const behind = scooterDockLine(3);
      // (straight behind it, or a little to one side when the way there is shut)
      const near = p => Math.hypot(v.x - p.x, v.z - p.z) <= 6;
      if (Math.hypot(v.x - SCOOTER_DOCK.x, v.z - SCOOTER_DOCK.z) > 4) for (const e of [0, 2.5, -2.5]) { await driveVehicle(v, { x: behind.x + e, z: behind.z }, label); if (near(behind) || state.riding || v.broken) break; }
      if (!near(behind) || !(await keloWalkUpTo(v)) || !(await scooterWheelIn(v))) return false;
      // (and its cable in by hand, js/escooter.js, when it wants charging: over half full it only stands there)
      if (scooterCharge(v) >= SCOOTER_PLUG_UNDER) { scooterDockShow(v); renderVehicles3D(); return true; }
      if (typeof scooterCableTo === 'function') { state.moodTitle = 'Plugging the e-scooter in'; if (!(await scooterCableTo(v, true))) return false; }
      v.plugged = true;
      scooterDockShow(v);
      renderVehicles3D();
      return true;
    }
async function returnVehicleHome(v) {
      if (!v || returningVehicleHome || state.riding || v.broken) return false;   // (broken down: js/maintenance.js)
      // (a low-loader with a machine on its deck stays where its haul stopped: it is never driven home loaded; the
      // haul is finished from there, js/lowloader.js)
      if (v.kind === 'lowloader' && v.load) return false;
      if (typeof keloIsFree === 'function' && !keloIsFree()) return false;
      const type = vehicleTypeFor(v.name);
      if (!type || type.mode === 'water') return false;
      // a flat e-scooter can't be ridden: he wheels it home to its dock by hand (js/escooter.js)
      if (type.kind === 'scooter' && typeof fuelLeft === 'function' && fuelLeft(v) <= 0 && typeof scooterPushHome === 'function') return scooterPushHome(v);
      if (typeof readyToOperate === 'function' && !readyToOperate(v.name, v, { quiet: true })) return false;
      if (type.mode === 'air' && typeof safeToFly === 'function' && !safeToFly(v)) return false;
      if (typeof maintTow !== 'undefined' && maintTow && maintTow.v && maintTow.v.id === v.id) return false;
      if (typeof tripLoadOf === 'function' && tripLoadOf(v)) return false;
      const bay = homeBayFor(v);
      if (!bay || Math.hypot(v.x - bay.x, v.z - bay.z) < (type.kind === 'scooter' ? 0.2 : 2.2)) return false;
      returningVehicleHome = true;
      state.isBusy = true;
      try {
        if (type.mode === 'land' && typeof canDriveWay === 'function' && !(await canDriveWay(v, bay, true))) return false;
        // (an articulated rig drives through its place: in straight from behind it, js/lowloader.js LL_RUN_IN,
        // and it is never turned on the spot into it)
        const A = type.articulated, ax = Math.cos(bay.rotY || 0), az = -Math.sin(bay.rotY || 0);
        const nose0 = !A && typeof parkNoseIn === 'function' ? parkNoseIn(v, bay) : null, nose = nose0 === null && typeof farmBayTurn === 'function' ? farmBayTurn(v, bay) : nose0;
        const opts = A ? { rotY: bay.rotY, via: { x: bay.x - ax * A.runIn, z: bay.z - az * A.runIn } } : nose === null ? undefined : { rotY: nose };
        // (the e-scooter: ridden to behind its dock and wheeled in from there by hand, js/escooter.js; it was left beside it, or stood behind the post)
        const dock = type.kind === 'scooter' && typeof scooterWheelIn === 'function' && Math.hypot(bay.x - SCOOTER_DOCK.x, bay.z - SCOOTER_DOCK.z) < 0.1;
        if (dock) {
          return await scooterRideHome(v, `Parking the ${v.name.replace(/^(an?|the)\s+/i, '')} at its dock`);
        }
        if ((await driveVehicle(v, { x: bay.x, z: bay.z }, `Parking the ${v.name.replace(/^(an?|the)\s+/i, '')} at its bay`, opts)) === false) return false;
        if (Math.hypot(v.x - bay.x, v.z - bay.z) < 2.2 && (!A || Math.abs(Math.atan2(Math.sin((v.rotY || 0) - bay.rotY), Math.cos((v.rotY || 0) - bay.rotY))) < 0.2)) {
          // (as it stands when it stopped a little crooked: set straight it turned on the spot before his eyes)
          if (Math.abs(Math.atan2(Math.sin((v.rotY || 0) - bay.rotY), Math.cos((v.rotY || 0) - bay.rotY))) < 0.03) v.rotY = bay.rotY;
          if (type.kind === 'scooter') {
            v.plugged = true;
            if (typeof scooterDockShow === 'function') scooterDockShow(v);
          }
          renderVehicles3D();
        }
        return true;
      } finally {
        state.isBusy = false;
        returningVehicleHome = false;
      }
    }

function scheduleReturnHome(v) {
      if (!v || returningVehicleHome || typeof doWhenFree !== 'function') return;
      if (typeof quarryJobActive !== 'undefined' && quarryJobActive) return;
      const type = vehicleTypeFor(v.name);
      if (!type || type.mode === 'water') return;
      const bay = homeBayFor(v);
      if (!bay || Math.hypot(v.x - bay.x, v.z - bay.z) < 2.5) return;
      doWhenFree(() => returnVehicleHome(v), { key: 'return-home-' + v.id, delayMs: 8000 });
    }
// One that stands on the way behind the town (its place in a save from before BUG-685 was cured): he drives it to its place now, when he is free.
// Not moved as the save loads: it would have jumped
function townBackWayClear() {
      if (state.riding || returningVehicleHome) return;
      const v = (state.vehicles || []).find(q => /^(land|snow)$/.test((vehicleTypeFor(q.name) || {}).mode) && !q.broken && onTownBackWay(q.x, q.z));
      if (v) scheduleReturnHome(v);
    }
if (typeof perfEvery === 'function') perfEvery(30000, townBackWayClear);

// (at a building's door, `door`: he leaves what he rides to one side of it, clear of the way in, and goes the last steps on foot. Left on the spot
// before the Workshop's staff door, its bar kept him from going in or out, 3 of 12 times)
const RIDE_BESIDE_DOOR = 2.3;   // (between the staff door and the big doors on either side of it)
function rideDoorSpot(door) {
      const p = state.botPos, open = q => (typeof obstacleClearAt !== 'function' || obstacleClearAt(q.x, q.z, 0.7)) && (typeof vsDrawnNear !== 'function' || !vsDrawnNear(q.x, q.z, 0.6));
      const sides = [-1, 1].map(s => ({ x: door.x + s * RIDE_BESIDE_DOOR, z: door.z + 0.3 })).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
      return sides.find(open) || door;
    }
// Is it worth taking out for that way? When it gets him there sooner than his feet, getting it out and putting it away counted in, or when he has not been out on
// it for three hours of his day (js/loopguard.js) and it stands nearer than where he is going. He took the e-scooter for every walk of 14 u and more: up to the dock,
// off the plug, out, home, on the plug, 14 times between 14:41 and 23:26, to the Workshop he walks to in 12 s (BUG-749)
const RIDE_WALK_UPS = 5, RIDE_FUSS_S = { scooter: 14, bike: 6, snowmobile: 8, air: 30 };   // (his own pace on the level; seconds)
function rideWorthIt(v, target, dist) {
      const to = Math.hypot(v.x - state.botPos.x, v.z - state.botPos.z), ride = Math.hypot(v.x - target.x, v.z - target.z), pace = (vehicleTypeFor(v.name) || {}).speed || 1;
      if (to / RIDE_WALK_UPS + (RIDE_FUSS_S[v.kind] || 10) + ride / (RIDE_WALK_UPS * pace) < dist / RIDE_WALK_UPS) return true;
      return /^(scooter|bike)$/.test(v.kind) && to < dist * 0.7 && !(typeof pursuitResting === 'function' && pursuitResting('ride:' + v.kind));
    }
// Long trips: if he has an e-scooter, bike, land vehicle or aircraft, he rides instead of walking
async function travelTo(target, label, { door = false } = {}) {
      const dist = Math.hypot(target.x - state.botPos.x, target.z - state.botPos.z);
      // Only something he knows how to use and that has fuel/charge in it (otherwise he walks)
      const usable = v => !v.broken && (typeof readyToOperate !== 'function' || readyToOperate(v.name, v, { quiet: true })) && (typeof safeToFly !== 'function' || safeToFly(v))
        && (v.kind !== 'scooter' || typeof scooterRangeOk !== 'function' || scooterRangeOk(v, target)); // charge for there and back to the dock
      // (both arms full of something big: on foot, a printer is not carried on a scooter)
      const full = typeof carriedObject !== 'undefined' && carriedObject && carriedObject.userData.onFoot;
      const kinds = dist > 14 && !full ? ['scooter', 'air', 'bike', ...(typeof inSnow === 'function' && inSnow(target) ? ['snowmobile'] : [])] : [];
      let ride = null;
      // its terrain all the way (js/trips.js)
      // (no aircraft that stands further off than where he is going: he walked 110 u to the helicopter to throw an umbrella away 47 u from him)
      const near = v => rideWorthIt(v, target, dist);
      for (const v of kinds.flatMap(k => state.vehicles.filter(o => o.kind === k))) if (near(v) && usable(v) && (typeof canDriveWay !== 'function' || await canDriveWay(v, target))) { ride = v; break; }
      if (ride && typeof pursuitDone === 'function' && /^(scooter|bike)$/.test(ride.kind)) pursuitDone('ride:' + ride.kind);
      // (one he could not get to: he walks instead)
      if (ride && (await driveVehicle(ride, door ? rideDoorSpot(target) : target, label)) !== false) {
        state.targetPos = { x: state.botPos.x, z: state.botPos.z };
        return;
      }
      state.targetPos = { x: target.x, z: target.z };
      await waitForArrival(90000);
    }

// --- Hauling dirt: the excavator loads the truck, he drives it to the Disposal Pit ----------
// Called from inside a dig session (flags already set by digAt)
// Where the excavator stands to load from the dirt pile: as far from its middle as its bucket's teeth come down (measured on
// the model: 5.6 to 7.1 u from its own middle, js/earthworks.js excavatorCycle). At 3.5 u it stood with a track on the
// pile's stones and dug behind it (BUG-494)
const DIG_REACH = 6.3, DIG_REACH_MIN = 5.8, DIG_REACH_MAX = 7;
// How far what of it is drawn stays from the point p with the machine at (x, z), nose toward h
function digBodyGap(v, x, z, h, p) {
      const m = vehicleMeshes[v.id], S = m && m.isObject3D && typeof vsBoxes === 'function' ? vsBoxes(v.id, m).out : null, me = drvSize(v, m);
      const list = S && S.length ? S : [{ x: me.cx || 0, z: 0, ux: 1, uz: 0, hl: me.len / 2, hw: me.half }], fx = Math.sin(h), fz = Math.cos(h);
      const dx = p.x - x, dz = p.z - z, along = dx * fx + dz * fz, side = -dx * fz + dz * fx;
      let d = Infinity;
      for (const b of list) {
        const a = along - b.x, c = side - b.z;
        d = Math.min(d, Math.hypot(Math.max(0, Math.abs(a * b.ux + c * b.uz) - b.hl), Math.max(0, Math.abs(-a * b.uz + c * b.ux) - b.hw)));
      }
      return d;
    }
// (nothing of it on the pile's stones, nor its arm over them as it stands)
function digClearOfPile(v, site, pile) {
      const r = (typeof pileShape === 'function' ? pileShape(site).r : 2) + 0.2;
      return (x, z, h) => digBodyGap(v, x, z, h, pile) >= r;
    }
// On open ground it can really stop on (js/driving.js drvOpenSpotNear), clear of the hole and of the Disposal Pit's rim,
// the nearest such spot to it
function digExcavatorSpot(ex, site, pile) {
      const cands = [];
      for (let a = 0; a < 12; a++) {
        const p = { x: pile.x + Math.cos(a / 12 * Math.PI * 2) * DIG_REACH, z: pile.z + Math.sin(a / 12 * Math.PI * 2) * DIG_REACH };
        if (Math.hypot(p.x - site.x, p.z - site.z) < 4.6) continue;
        if (typeof DISPOSAL_PIT !== 'undefined' && Math.hypot(p.x - DISPOSAL_PIT.x, p.z - DISPOSAL_PIT.z) < DISPOSAL_PIT.r + 4) continue;
        const open = typeof drvOpenSpotNear === 'function' ? drvOpenSpotNear(ex, p, 0.8) : p;
        if (open) cands.push(open);
      }
      cands.sort((a, b) => Math.hypot(a.x - ex.x, a.z - ex.z) - Math.hypot(b.x - ex.x, b.z - ex.z));
      return cands[0] || { x: pile.x - DIG_REACH, z: pile.z + 0.4 };
    }
// The excavator to its dig. From another site it comes on the low-loader (js/lowloader.js), and that wants a straight run to let it down
// and a way there and home: on the slope behind the town there is none, and it stayed chained on the deck for good (BUG-496). So
// it is let down at the nearest place that has all that, and goes the last stretch on its own tracks, as real ones do; and none
// such, it is not loaded at all
async function digDropSpot(ll, ex, at) {
      if (typeof llUnloadSpot !== 'function' || typeof llDropsNear !== 'function') return at;
      for (const p of typeof llDropsSteps === 'function' ? await articInSlices(llDropsSteps(ll, ex, at)) : llDropsNear(ll, ex, at)) if ((await llTracksOn(ex, p, at)) && (await llUnloadSpot(ll, ex, [p]))) return p.r ? { x: p.x, z: p.z } : at;
      return null;
    }
// (where no rig got near: he picks no dig there again, js/mining.js chooseDigSpot)
// Of himself he picks one near ground the rig is known to get to: close behind the houses the dump truck has no room beside it either
// (DIG_GAP: the way between the Workshop's wall at z -26.8 and its north building's at -33.5, gapStops below, from x 27 to 62. SIDE: that much to the
// right of the middle: a dump truck's left mirror stands out 3.3 u, its right side less)
const DIG_GAP = { x: 50, z: -30.15, SIDE: 0.2, JOIN: 10, EAST: [80, 78, 76, 74, 72, 70, 68], WEST: [8, 10, 12, 14, 16, 18, 20], WEST_OUT: [19, 18, 20, 22, 24, 27], EAST_OUT: [70, 71, 69, 68, 66] };
const digNoRig = [], DIG_NO_RIG_R = 25, DIG_PICK_NEAR = 30;
function digRigShut(x, z) {
      if (digNoRig.some(p => Math.hypot(p.x - x, p.z - z) < DIG_NO_RIG_R)) return true;
      if (digNoWay(x)) return true;
      return typeof llDropsKnown === 'function' && typeof hasEquipment === 'function' && hasEquipment('excavator') && !llDropsKnown({ x, z }, DIG_PICK_NEAR).length;
    }
// (with LA the railway cuts the ground west of the gap behind the Workshop off: neither the excavator nor the loaded truck gets there. Close
// by its track the truck is loaded with no room left to drive off)
const DIG_LA_EAST = 100, DIG_LA_SOUTH = -19;   // (south of that lies the strip between the yard and the East Road)
function digNoWay(x) { return typeof laExpansionOn === 'function' && laExpansionOn() && (x < DIG_GAP.x || x > DIG_LA_EAST) && typeof hasEquipment === 'function' && hasEquipment('excavator'); }
// Asked to dig at a new place by hand: will the machines get to its pile, the truck above all? What stops them, or null. Asked before he sets
// off (js/mining.js digAt): close behind the houses the excavator got there and the truck did not, and the pile lay there for good (BUG-503)
async function digNoHaul(x, z, side) {
      const truck = findVehicle('truck'), ex = findVehicle('excavator');
      if (!truck || !ex || !vehicleMeshes[truck.id] || !vehicleMeshes[ex.id] || typeof manOpenPoseNear !== 'function' || typeof drvPlanFor !== 'function') return null;
      if (typeof laExpansionOn === 'function' && laExpansionOn() && x > DIG_GAP.x && z > DIG_LA_SOUTH) return 'the loaded dump truck does not get out of that strip';
      if (digNoWay(x)) return x > DIG_LA_EAST ? 'the dump truck has no room to turn beside the railway' : 'the railway cuts that ground off from my excavator and dump truck';
      if (digNoRig.some(p => Math.hypot(p.x - x, p.z - z) < DIG_NO_RIG_R)) return 'the low-loader does not get near there';
      const site = { x, z, dirt: 6, pile: side || undefined }, pile = pileOffset(site);
      const q = manOpenPoseNear(truck, pile, 5, 12, null, truck, digClearOfPile(truck, site, pile));
      if (!q || (await drvPlanFor(truck, q)) === null) return 'the dump truck does not get in beside a pile there';
      const e = manOpenPoseNear(ex, pile, DIG_REACH, DIG_REACH_MAX, null, null, digClearOfPile(ex, site, pile)), from = digOwnTracks(ex, pile) || typeof llDropsKnown !== 'function' ? ex : llDropsKnown(pile)[0];
      if (!e || (from && (await drvPlanFor({ ...ex, x: from.x, z: from.z }, e)) === null)) return 'the excavator does not get in beside a pile there';
      return null;
    }
// With LA the low-loader has no room to turn round in the field beside the Workshop: it let the excavator down, wedged itself at the bridge on
// its way home and shut the dump truck in behind it (BUG-502). And to meet it at all the excavator tracked 83 u the other way. From
// the north yard to that field is not much further, down Pass Road and under the bridge: it tracks there by itself
const DIG_OWN_TRACKS = 190;
function digOwnTracks(ex, at) {
      return typeof laExpansionOn === 'function' && laExpansionOn() && at.x > DIG_GAP.x && ex.x > 0 && ex.x < 112 && !(ex.llHaul && ex.llHaul.onLowloader) && Math.hypot(ex.x - at.x, ex.z - at.z) < DIG_OWN_TRACKS;
    }
async function digBringExcavator(ex, at, opts) {
      const label = 'Driving the excavator to the dig', ll = typeof lowloaderFor === 'function' ? lowloaderFor(ex) : null;
      if (digOwnTracks(ex, at)) return (await driveVehicle(ex, at, 'Tracking the excavator to the dig', { ...opts, ownPower: true })) !== false;
      if (!ll || typeof llTransportWanted !== 'function' || !llTransportWanted(ex, at, opts)) return (await driveVehicle(ex, at, label, opts)) !== false;
      state.speechBubble = 'Working out where the low-loader has room to let the excavator down near the dig.';
      renderAllUI();
      // (looked for as he walks over to it: he stood where he was for 13 to 47 s, BUG-496)
      const search = digDropSpot(ll, ex, at);
      if (typeof boardingSpot === 'function' && vehicleMeshes[ex.id]) {
        const b = boardingSpot(ex), d = Math.hypot(b.x - ex.x, b.z - ex.z) || 1;   // (a step clear of its door)
        await keloGoTo({ x: b.x + (b.x - ex.x) / d * 1.5, z: b.z + (b.z - ex.z) / d * 1.5 }, 60000, 1);   // (not there: the drive walks him up to it itself)
      }
      const drop = await search;
      if (!drop) { digNoRig.push({ x: at.x, z: at.z }); state.speechBubble = 'No low-loader gets near that dig, so the excavator stays where it is. The dirt waits.'; renderAllUI(); return false; }
      if ((await driveVehicle(ex, drop, label, drop === at ? opts : {})) === false) return false;
      return drop === at || (await driveVehicle(ex, at, 'Tracking the excavator the last stretch to the dig', { ...opts, ownPower: true })) !== false;
    }
// With LA the railway shuts the way round, and a wide truck gets from the yard's side to the field behind the town only between the Workshop
// and its north building, 5.9 u wide for a truck of 5 u. Out of the turn before it, it went in askew, its side in the wall, or stuck in
// there. So where its way goes through there it lines up first, on the middle of it, nose toward it, and goes straight through: the stops
// before the drive proper, [{ x, z, h }]
const DIG_GAP_TRACKED = 2.3;   // units, half its width
async function gapStops(v, to) {
      const G = typeof DRV_GAP !== 'undefined' ? DRV_GAP : null, m = vehicleMeshes[v.id], west = p => p.x < DIG_GAP.x;
      if (!G || !(typeof laExpansionOn === 'function' && laExpansionOn()) || !m || typeof manOpenPoseNear !== 'function' || typeof drvPlanFor !== 'function') return [];
      const me = drvSize(v, m);
      // (one on tracks turns where it stands, and a narrow one needs no lining up. The paver, 5 u wide, cut the corner going in, its side a centimetre in the wall, and
      // found no way on from there: BUG-821)
      if (me.half < (me.tracked ? Math.max(G.half, DIG_GAP_TRACKED) : G.half) || me.artic) return [];
      // (where does its way cross the line between the two, and which way? Further north it is the yard's street or the bridge's lane. A way
      // that is told only as far as its first stretch, short of the line: through there if it is from or to the ground behind the town. The one to
      // the quarry is told so too, and went a long way round through here)
      const way = await drvPlanFor(v, to);
      let through = 0, crossed = false;   // (-1: westward)
      for (let i = 0; way && i < way.length && !through; i++) {
        const p = way[i - 1] || v, q = way[i];
        if (west(p) === west(q)) continue;
        const z = p.z + (q.z - p.z) * (DIG_GAP.x - p.x) / (q.x - p.x); crossed = true;
        if (z > G.z0 && z < G.z1) through = Math.sign(q.x - p.x);
      }
      const back = west(to) ? to : v;
      if (!crossed && west(v) !== west(to) && back.x > -62 && back.z > -75 && back.z < -20) through = Math.sign(to.x - v.x);
      if (!through) return [];
      // Three stops: well before it, on its line ten units on (still in front of it: a curve that ended only at the far end lay askew all the way
      // through), and out at the other end, tail and all; a little nearer where something stands there
      const h = through * Math.PI / 2, at = x => manOpenPoseNear(v, { x, z: DIG_GAP.z + through * DIG_GAP.SIDE }, 0, 0, () => h), E = through < 0 ? [DIG_GAP.EAST, DIG_GAP.WEST_OUT] : [DIG_GAP.WEST, DIG_GAP.EAST_OUT];
      const a = E[0].map(at).find(Boolean), b = a && at(a.x + through * DIG_GAP.JOIN), c = b && E[1].map(at).find(Boolean);
      drvNote('gap', { through, a, b, c });
      return [a, b, c].filter(Boolean);
    }
// Where the truck stands to be loaded there: its tray where the bucket comes over it (js/earthworks.js excavatorLoadSpots), whole
// clear and off the pile, the shortest swing from the pile first, its nose the way it goes from there
function digTruckSpots(ex, truck, site, pile, out) {
      if (typeof excavatorLoadSpots !== 'function' || typeof manOpenPoseNear !== 'function') return [];
      const m = vehicleMeshes[ex.id], clear = digClearOfPile(truck, site, pile), found = [];
      if (!m) return [];
      const a0 = Math.atan2(pile.z - m.position.z, pile.x - m.position.x);
      for (let i = 4; i <= 12 && found.length < 6; i++) for (const k of i < 12 ? [1, -1] : [1]) {
        const a = a0 + k * i * Math.PI / 12;
        for (const q of excavatorLoadSpots(ex, truck, { x: m.position.x + Math.cos(a) * 7, z: m.position.z + Math.sin(a) * 7 }, out)) {
          if (manOpenPoseNear(truck, q, 0, 0, () => q.rotY + Math.PI / 2, null, clear)) found.push(q);
        }
      }
      return found;
    }
// (a dirt haul holds him from the first drive to the pit dump: keloIsFree and the busy watchdog in js/agent.js read
// this, so the dig's lock is never cleared as stale while he loads or rides the truck and nothing free-time, such
// as a NetNode visit, takes his target in the middle of it)
let haulDirtRunning = false;
// A machine works with him in its seat: in (walking to it, unless he sits there already), the work, out again (js/quarry.js quarryInSeat). false: he could not get to it
async function workFromSeat(v, work, title) { return typeof quarryInSeat === 'function' ? quarryInSeat(v, work, title) : work(); }
async function haulDirt(site) {
      if (haulDirtRunning) return 0;
      haulDirtRunning = true;
      try { return await haulDirtRun(site); } finally { haulDirtRunning = false; }
    }
async function haulDirtRun(site) {
      const truck = findVehicle('truck');
      const excavator = findVehicle('excavator');
      if (!truck || !excavator) return 0;
      // Both machines need know-how and fuel before they'll do anything
      if (typeof readyToOperate === 'function' && !(readyToOperate(truck.name, truck) && readyToOperate(excavator.name, excavator))) return 0;
      const pile = typeof pileOffset === 'function' ? pileOffset(site) : { x: site.x + 2.4, z: site.z };
      // A blocked final trip already took this dirt from the pile.
      if (truck.dirtFrom && truck.load > 0) return deliverDugLoad(truck, truck.load, truck.dirtFrom);
      // 1. Bring the excavator to the pile if it isn't there yet
      const exOff = Math.hypot(excavator.x - pile.x, excavator.z - pile.z);
      if (exOff < DIG_REACH_MIN || exOff > DIG_REACH_MAX) {
        // (of the spots round the pile, an open one clear of it, the hole and the Disposal Pit, the nearest to it)
        const exPose = typeof manOpenPoseNear === 'function' ? manOpenPoseNear(excavator, pile, DIG_REACH, DIG_REACH_MAX, null, excavator, digClearOfPile(excavator, site, pile)) : null;
        const exAt = exPose || digExcavatorSpot(excavator, site, pile);
        if (!(await digBringExcavator(excavator, exAt, exPose ? { rotY: exPose.h - Math.PI / 2, stayIn: true } : { stayIn: true }))) return 0;
      }
      // 2. Its arm round to the pile, out of the way, then the truck side on to it, its tray under the bucket's swing
      let there = false;
      if (vehicleMeshes[excavator.id] && typeof excavatorReady === 'function') { if ((await workFromSeat(excavator, async () => { await excavatorReady(excavator, pile); return true; }, 'Swinging the excavator round to the dirt pile')) === false) return 0; }
      else if (state.riding === excavator.id && typeof farmUnboard === 'function') await farmUnboard(excavator);
      for (const q of digTruckSpots(excavator, truck, site, pile, (typeof dirtTipFor === 'function' && dirtTipFor(pile)) || (typeof DISPOSAL_PIT !== 'undefined' ? DISPOSAL_PIT : pile)).slice(0, 2)) if ((there = (await driveVehicle(truck, q, 'Driving the dump truck to the dirt pile', { rotY: q.rotY })) !== false)) break;
      // (no room there: where the whole truck stands clear, within reach, js/manoeuvre.js manOpenPoseNear)
      if (!there) {
        const tkPose = typeof manOpenPoseNear === 'function' ? manOpenPoseNear(truck, excavator, 5, 12, null, truck, digClearOfPile(truck, site, pile)) : null;
        const tkAt = tkPose || { x: pile.x - 1.5, z: pile.z + 5.0 };
        if ((await driveVehicle(truck, tkAt, 'Driving the dump truck to the dirt pile', tkPose ? { rotY: tkPose.h - Math.PI / 2 } : {})) === false) return 0;
      }
      // 3. Climb into the excavator and load the truck: the boom swings between pile and truck bed
      state.moodEmoji = '🏗️';
      state.moodTitle = 'Loading dirt into the dump truck';
      state.speechBubble = 'Scoop... swing... dump. Scoop... swing... dump.';
      renderAllUI();
      const exMesh = vehicleMeshes[excavator.id];
      const amount = Math.min(site.dirt - 1, 4);
      if (amount <= 0) return 0;
      truck.dirtFrom = { x: site.x, z: site.z, depth: site.depth };
      // (from its seat: it had dug and swung by itself with him beside it)
      let loaded = 0;
      await workFromSeat(excavator, async () => {
        for (let i = 0; i < 4; i++) {
          if (exMesh && exMesh.userData.house && typeof excavatorCycle === 'function') {
            // A whole bucketful: reach into the pile, curl, lift, swing over the truck's box, dump (js/earthworks.js)
            const tm = vehicleMeshes[truck.id];
            if ((await excavatorCycle(excavator, { x: pile.x, z: pile.z }, { x: tm ? tm.position.x : truck.x, z: tm ? tm.position.z : truck.z, truck }, 0.5, true)) === null) return false;   // (its arm did not get there)
          } else if (exMesh && exMesh.userData.house) {
            // Turn the house toward the pile, dip the boom, then swing over the truck bed
            exMesh.userData.house.rotation.y = i % 2 ? 1.2 : -0.3;
            exMesh.userData.boom.rotation.z = i % 2 ? 0.95 : 0.35;
            await new Promise(r => setTimeout(r, 1100));
          } else if (exMesh) { exMesh.rotation.y = (excavator.rotY || 0) + (i % 2 ? 0.9 : -0.6); await new Promise(r => setTimeout(r, 1100)); }
          site.dirt = Math.max(1, Math.round((site.dirt - amount / 4) * 100) / 100);
          truck.load = (truck.load || 0) + amount / 4; loaded += amount / 4;
          if (typeof updateDirtPile3D === 'function') updateDirtPile3D(site);
          renderVehicles3D();
        }
        if (exMesh && exMesh.userData.house && typeof excavatorReady === 'function') await excavatorReady(excavator, pile);
        else if (exMesh && exMesh.userData.house) {
          exMesh.userData.house.rotation.y = 0;
          exMesh.userData.boom.rotation.z = 0.75;
        } else if (exMesh) exMesh.rotation.y = excavator.rotY || 0;
        return true;
      }, 'Loading dirt into the dump truck');
      if (!loaded) { delete truck.dirtFrom; return 0; }
      return deliverDugLoad(truck, loaded, site);
    }
async function deliverDugLoad(truck, amount, site) {
      try { return await tipDugLoad(truck, amount, site); }
      finally { if (!truck.load) delete truck.dirtFrom; }
    }
async function tipDugLoad(truck, amount, site) {
      // 4. Where does the dirt go? His plant's bins if they want aggregate (js/plants.js), into the lake if he is
      // making new land (js/landfill.js), otherwise the Disposal Pit
      if (typeof tipDugAggregateAtPlant === 'function' && await tipDugAggregateAtPlant(truck, amount, site)) return amount;
      // Now and then, rather than throw good dirt away, he decides to build land with it
      if (typeof startLandFill === 'function' && !activeLandFill() && Math.random() < 0.25) startLandFill(null, 'It seemed a waste to throw good dirt in a pit.');
      // (an old fill off the town's shore, where no truck may drive: the dirt goes to the pit, js/landfill.js)
      if (typeof dumpIntoLake === 'function' && activeLandFill() && !(typeof landFillTipInTown === 'function' && landFillTipInTown(activeLandFill()))) {
        // (a drive to the shore that stopped short: the dirt is still in the truck, nothing hauled)
        if ((await dumpIntoLake(truck, amount)) === false) return 0;
        return amount;
      }
      // (backed up to the rim where it can really stand: within 3 u of the usual spot, else the drive says it can't)
      // its tailgate to the rim, the whole truck on firm ground, nose pointing away from the pit
      const tkLen = typeof drvSize === 'function' && vehicleMeshes[truck.id] ? drvSize(truck, vehicleMeshes[truck.id]).len : 7;
      // (or to the dirt tip in the field it is in, js/disposal.js dirtTipFor, BUG-502)
      const tip = typeof dirtTipFor === 'function' ? dirtTipFor(truck) : null, pit = tip || DISPOSAL_PIT, name = tip ? 'dirt tip' : 'Disposal Pit';
      const rimR = pit.r + tkLen / 2 + 0.4;
      const rimPose = typeof manOpenPoseNear === 'function' ? manOpenPoseNear(truck, pit, rimR, rimR + 3, (x, z) => Math.atan2(x - pit.x, z - pit.z), truck) : null;
      const rimAt = rimPose || { x: pit.x - pit.r - 4.4, z: pit.z + 1.0 };
      // (the tailgate to the pit either way: tipDirtIntoPit no longer turns it there)
      const rimRotY = rimPose ? rimPose.h - Math.PI / 2 : Math.atan2(pit.z - rimAt.z, -(pit.x - rimAt.x));
      if ((await driveVehicle(truck, rimAt, 'Driving the loaded dump truck to the ' + name, { rotY: rimRotY, stayIn: true })) === false) return 0;
      if ((await workFromSeat(truck, () => tipDirtIntoPit(truck, tip), 'Tipping the dirt')) === false) return 0;
      renderVehicles3D();
      state.speechBubble = `Tipped ${amount.toFixed(1)} loads of dirt ${tip ? 'onto' : 'into'} the ${name}.`;
      renderAllUI();
      return amount;
    }

// --- The lake -------------------------------------------------------------------------------
// Whether any stage of the ferry pier is built (its piles stand in the water)
function boatPierStanding() {
      try {
        const api = globalThis.keloLongTermApi, lt = api && api.liveLongTerm ? api.liveLongTerm(window.localStorage) : null;
        return Boolean(lt && ((lt.megaProgress && lt.megaProgress.ferry_pier > 0) || (lt.megaCompleted || []).includes('ferry_pier')));
      } catch (e) { return false; }
    }
// Where Ogopogo swims to and fro, js/scene.js: 6 u each way about (6, 31), itself 5.7 u to each side. All of it is in the way, wherever it
// is just now: it swam into the boat's side
const BOAT_OGOPOGO = { x0: -5.7, x1: 17.7, z0: 30, z1: 32 };
// Round what floats or stands in the water ahead (Ogopogo, a moored boat, a buoy, a pile): boats go straight, and rowed up to it, stopped
// and never came on. The next point to row for: the target itself, or the first corner of the shortest way round it
const BOAT_AHEAD = 16, BOAT_BY = { near: 3.3, round: [3.7, 6] }, boatSteer = { at: -1e9, id: null, key: '', p: null, back: null, things: null };
function boatThings(x, z, r) {   // (what one model draws is one thing: { x0, x1, z0, z1 })
      if (typeof vsReady !== 'function' || !vsReady()) return [];
      const own = [vehicleMeshes[state.riding], keloGroup], by = new Map();
      for (const q of vsRecsOver(x - r, z - r, x + r, z + r, WATER_LEVEL)) {
        const b = q.b; if (b[4] < WATER_LEVEL + 0.05 || b[1] > WATER_LEVEL + 2 || b[3] - b[0] > 30 || b[5] - b[2] > 30) continue;
        let top = q.o, mine = false; for (let o = q.o; o && o !== scene; o = o.parent) { if (own.includes(o)) mine = true; if (o.parent && o.parent !== scene && !o.parent.isScene) top = o.parent; }
        if (mine) continue;
        if (typeof ogopogoGroup !== 'undefined' && top === ogopogoGroup) { by.set('ogopogo', { top, ...BOAT_OGOPOGO }); continue; }
        const near = [...by.values()].find(t => t.top === top && b[0] < t.x1 + 4 && b[3] > t.x0 - 4 && b[2] < t.z1 + 4 && b[5] > t.z0 - 4);
        if (near) { near.x0 = Math.min(near.x0, b[0]); near.x1 = Math.max(near.x1, b[3]); near.z0 = Math.min(near.z0, b[2]); near.z1 = Math.max(near.z1, b[5]); }
        else by.set(q, { top, x0: b[0], x1: b[3], z0: b[2], z1: b[5] });
      }
      for (const v of state.vehicles) {   // (his other boats)
        const m = v.id !== state.riding && (vehicleTypeFor(v.name) || {}).mode === 'water' && vehicleMeshes[v.id]; if (!m || Math.hypot(m.position.x - x, m.position.z - z) > r + 4) continue;
        const c = Math.abs(Math.cos(m.rotation.y)), s = Math.abs(Math.sin(m.rotation.y)), L = Math.max(3.2, boatHalfLength(v.name)), hx = L * c + 1.1 * s, hz = L * s + 1.1 * c; by.set(v.id, { x0: m.position.x - hx, x1: m.position.x + hx, z0: m.position.z - hz, z1: m.position.z + hz });
      }
      return [...by.values()];
    }
// How far along a to b (0 to 1) it comes into the box t with m round it; Infinity: it does not
function boatInto(a, b, t, m) {
      let k0 = 0, k1 = 1;
      for (const [p, d, lo, hi] of [[a.x, b.x - a.x, t.x0 - m, t.x1 + m], [a.z, b.z - a.z, t.z0 - m, t.z1 + m]]) {
        if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return Infinity; continue; }
        k0 = Math.max(k0, Math.min((lo - p) / d, (hi - p) / d)); k1 = Math.min(k1, Math.max((lo - p) / d, (hi - p) / d));
      }
      return k0 < k1 ? k0 : Infinity;
    }
function boatInBox(p, t, m) { return p.x > t.x0 - m && p.x < t.x1 + m && p.z > t.z0 - m && p.z < t.z1 + m; }
function boatRoundPoint(from, to, things, wet) {
      const N = BOAT_BY.near, off = (p, t) => Math.max(t.x0 - p.x, p.x - t.x1, t.z0 - p.z, p.z - t.z1);
      // (half its length to spare, for its ends swing out as it turns; nearer than that already, or bound for a place beside it as his berth
      // by the dock is: no nearer than there)
      const list = things.map(t => ({ ...t, m: Math.min(N, off(from, t) - 0.05, off(to, t) - 0.05) })).filter(t => t.m > 0), clear = (a, b) => !list.some(t => boatInto(a, b, t, t.m) < Infinity);
      if (clear(from, to)) return to;
      // The shortest way over the corners of what stands there, close by and with more room
      const P = [{ ...from, d: 0 }, { ...to, d: Infinity }];
      for (const t of list) for (const R of BOAT_BY.round) for (const x of [t.x0 - R, t.x1 + R]) for (const z of [t.z0 - R, t.z1 + R]) if (wet(x, z) && !list.some(q => boatInBox({ x, z }, q, q.m))) P.push({ x, z, d: Infinity });
      for (;;) {
        let c = null; for (const q of P) if (!q.done && q.d < Infinity && (!c || q.d < c.d)) c = q;
        // (no way: between the trailer and the beach he rowed at the trailer over and over. Out to open water first, the nearest to where he is bound)
        if (!c) { let best = null; for (const r of [6, 10, 14]) for (let a = 0; a < 16; a++) { const q = { x: from.x + Math.cos(a * Math.PI / 8) * r, z: from.z + Math.sin(a * Math.PI / 8) * r }; if (!wet(q.x, q.z) || !clear(from, q)) continue; const d = r + 2 * Math.hypot(to.x - q.x, to.z - q.z) + (clear(q, to) ? 0 : 40); if (!best || d < best.d) best = { ...q, d }; } return best ? { x: best.x, z: best.z } : to; }
        if (c === P[1]) { while (c.by !== P[0]) c = c.by; return { x: c.x, z: c.z }; }
        c.done = true;
        for (const q of P) { if (q.done) continue; const d = c.d + Math.hypot(q.x - c.x, q.z - c.z) + 0.5; if (d < q.d && (c !== P[0] || Math.hypot(q.x - c.x, q.z - c.z) > 0.3) && clear(c, q)) { q.d = d; q.by = c; } }
      }
    }
// Held, its bow at something: after two seconds he backs water, half its length, and rows on round it from there. Something astern too (its
// stern or an oar at the buoy): straight ahead as far, without a turn (turning is what brought the oar to it, BUG-401)
const BOAT_BACK = { MS: 2000, FAR: 3, TURN_MS: 600 };   // (TURN_MS: a bob of the buoy or a stroke of the oars at it is no reason to go the other way)
function boatHeld(ms) {
      const B = boatSteer; if (B.back) { if (ms < BOAT_BACK.TURN_MS) return false; B.back = B.back.ahead ? null : { id: state.riding, x: state.botPos.x, z: state.botPos.z, ahead: true }; return true; }
      if (ms < BOAT_BACK.MS) return false;
      B.back = { id: state.riding, x: state.botPos.x, z: state.botPos.z }; return true;
    }
function boatBackStep(p) {
      const B = boatSteer, b = B.back; if (!b) return null;
      if (b.id !== state.riding || Math.hypot(p.x - b.x, p.z - b.z) >= BOAT_BACK.FAR) { B.back = null; B.at = -1e9; return null; }
      return { rev: !b.ahead, rateCap: 0, creep: 0.8, hold: false };
    }
// Water under the whole of a boat that turns there (its corner by Ogopogo's east end lay over the rocks of the shore)
function boatAfloatAt(x, z) { return [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([a, b]) => getAnalyticalGroundHeight(x + a, z + b) < WATER_LEVEL - 0.45); }
// How fast he rows with something near: easy beside it, for at speed the boat turns too wide to follow its way round
function boatCap(p) {
      const B = boatSteer; if (B.id !== state.riding || !B.things) return Infinity;
      let d = Infinity; for (const t of B.things) d = Math.min(d, Math.hypot(Math.max(t.x0 - p.x, 0, p.x - t.x1), Math.max(t.z0 - p.z, 0, p.z - t.z1)));
      return Math.max(1.2, 1.2 + (d - BOAT_BY.near) * 0.6);
    }
function boatNextPoint(x, z, target) {
      const B = boatSteer, now = performance.now(), key = target.x.toFixed(1) + ',' + target.z.toFixed(1);
      if (B.id === state.riding && B.key === key && now - B.at < 250 && now >= B.at) return B.p || target;
      const things = boatThings(x, z, BOAT_AHEAD), p = boatRoundPoint({ x, z }, target, things, boatAfloatAt);
      Object.assign(B, { at: now, id: state.riding, key, p: p === target ? null : p, things });
      return p;
    }
async function goBoating(originLabel = 'Out on the Lake', which = null) {
      const boat = which || findVehicle('boat');   // (a trip by canoe is by canoe: it was the first boat he had, always)
      if (!boat || state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      if (typeof lakeFrozen === 'function' && lakeFrozen()) {
        state.speechBubble = 'The lake is frozen solid. The boat stays at the dock until spring.';
        return false;
      }
      if (typeof readyToOperate === 'function' && !readyToOperate(boat.name, boat)) return false;
      // A boat on its trailer in the yard is towed to the water first (js/trips.js)
      if (typeof boatOnLand === 'function' && boatOnLand(boat)) return takeTrip(boat.name, 'lake', 'I want to go out on the lake.', originLabel);
      const dockBay = homeBayFor(boat);   // (its own berth, before he leaves it)
      let boatStuck = false;   // (out on the lake with no way ashore: he stays aboard)
      state.isPracticing = true;
      if (typeof pursuitDone === 'function') pursuitDone('ride:boat');   // (however it ends, as with the balloon)
      try {
        // (once the ferry pier stands, js/longterm-world.js, he rows west of it: the docks are west of it, so
        // every straight row stays clear of its piles)
        const pier = typeof window !== 'undefined' && window.keloFerryPierBox && boatPierStanding() ? window.keloFerryPierBox : null;
        const maxX = pier ? Math.min(20, pier.x0 - 1) : 20;
        // (as far out from the shore as ever, the new one too)
        // (none where Ogopogo swims to and fro, js/scene.js, or right beside something: he would wait there, or run up to it)
        const spots = Array.from({ length: 3 }, () => { let p; for (let i = 0; i < 40; i++) { const x = randRange(-20, maxX); p = { x, z: Math.min(36, siteLakeZ(x, randRange(14, 32))) }; if (!boatInBox(p, BOAT_OGOPOGO, 3) && !boatThings(p.x, p.z, 4).length) break; } return p; });
        if ((await driveVehicle(boat, spots[0], `Rowing the ${boat.name.replace(/^(an?|the)\s+/i, '')} out onto the lake`, { afloatOk: true })) === false) return false;
        for (const s of spots.slice(1)) {
          state.riding = boat.id;
          state.ridingSpeed = 1.6;
          state.ridingMode = 'water';
          state.targetPos = s;
          await waitForArrival(60000);
        }
        state.speechBubble = pick(['The island looks so small from out here.', 'I can see Ogopogo\'s ripples!', 'The water is so calm today.']);
        renderAllUI();
        // (the card said "out onto the lake" all the way home, and on as he stood ashore)
        const boatName = boat.name.replace(/^(an?|the)\s+/i, '');
        state.moodTitle = `Rowing the ${boatName} back to the dock`;
        renderAllUI();
        const dock = dockBay ? [dockBay.x, dockBay.z] : DOCK_SLOTS[0];
        const dockAt = { x: dock[0], z: dock[1] };
        let docked = false;
        const off = boatOffBerth(dockAt);   // (and home the same way: to the water in front of it, then in)
        for (let i = 0; i < 3 && !docked; i++) { state.targetPos = { ...off }; docked = await waitForArrival(60000) || Math.hypot(state.botPos.x - off.x, state.botPos.z - off.z) <= BOAT_OFF_NEAR; }
        if (docked) {
          state.moodTitle = `Bringing the ${boatName} in at the dock`;
          await boatTieUp(boat, { x: dock[0], z: dock[1], rotY: dockBay ? dockBay.rotY : BOAT_ROT_Y });
        } else if (!(await boatRowAshore(boat, dockAt))) {
          boatStuck = true;   // (only if something stopped the rowing itself: he stays aboard)
          return false;
        }
        state.targetPos = { ...state.botPos };
        state.moodTitle = 'Back from the lake';
        renderVehicles3D();
        state.diaryEntries.unshift({
          time: originLabel, location: 'Okanagan Lake', mood: '🛶 Out on the lake',
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: `Dear Diary, I took the ${boat.name.replace(/^(an?|the)\s+/i, '')} out on the lake. ${state.speechBubble}`
        });
        state.happiness = Math.min(100, state.happiness + 8);
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        if (!boatStuck) {
          state.riding = null;
          state.ridingSpeed = 1;
          state.ridingMode = null;
        }
        state.isPracticing = false;
      }
    }

// --- Deep water: he can wade, but once it's over his head he can't breathe -------------------
const HEAD_UNDER_DEPTH = 2.2; // water this deep reaches over Kelo-1's head (he is about 2.8 tall)
let lastNearDrowning = 0;

function waterDepthAt(p) {
      return WATER_LEVEL - getAnalyticalGroundHeight(p.x, p.z);
    }

// Checked a few times a second: walking (not riding a boat) into water over his head
function checkDeepWater() {
      if (state.riding || state.isSleeping) return;
      // Over the side of a boat, or on the dock's boards: the water is under him, not over his head (BUG-348: "I can't breathe" half way
      // out of his rowboat, each time)
      if (vehClimb || (typeof keloFloorAt === 'function' && keloFloorAt(state.botPos.x, state.botPos.z) > WATER_LEVEL)) return;
      // After swimming lessons he floats instead (js/pastimes.js); before them, deep water is deep water
      if (typeof canSwim === 'function' && canSwim()) return;
      // Standing on lake ice that holds him (js/weather.js)
      if (typeof iceFloorAt === 'function' && iceFloorAt(state.botPos) > -Infinity) return;
      if (waterDepthAt(state.botPos) < HEAD_UNDER_DEPTH || Date.now() - lastNearDrowning < 8000) return;
      lastNearDrowning = Date.now();
      nearlyDrown();
    }

function nearlyDrown() {
      const firstTime = !state.knowsLakeDanger;
      // Turn straight back to the nearest dry sand
      state.targetPos = { x: state.botPos.x, z: siteLakeZ(state.botPos.x, 8.3) };
      state.currentLocKey = 'custom';
      state.customPlaceName = 'the lake shore';
      state.moodEmoji = '😨';
      state.moodTitle = "Can't breathe!";
      state.speechBubble = "Blub! The water's over my head. I CAN'T BREATHE! Back, back, back!";
      state.wonderLevel = Math.max(5, state.wonderLevel - 8);
      state.calmLevel = Math.max(5, state.calmLevel - 25);
      state.health = Math.max(5, state.health - 6);
      if (firstTime) {
        state.knowsLakeDanger = true;
        state.diaryEntries.unshift({
          time: 'Nearly Drowned', location: 'the lake', mood: "😨 I can't breathe underwater",
          vitals: typeof needsVitalsText === 'function' ? needsVitalsText() : '',
          text: "Dear Diary, I walked out into the lake and the bottom just dropped away. The water closed over my head and I couldn't breathe. I scrambled back to the sand. Deep water is not for walking: I need something that floats."
        });
        addConcept({ name: 'Water Over My Head', emoji: '🌊', definition: 'Deep water is not for walking; I need something that floats to go out on the lake.', builtFrom: ['nearly drowning'] }, 'Learned the hard way');
      }
      if (!findVehicle('boat')) addItemRequest('A small rowboat', 'vehicle', 'I tried walking into the lake and nearly drowned. I would love to go out on the water safely.', '');
      savePersistentBrainState();
      renderAllUI();
    }

// Is it something to pick by himself now? With a boat it is the boat he takes, so that has to have had its rest: he rowed out at 20:54, and once more at 21:10 by way of this
function wadeOpen() { return !state.knowsLakeDanger && !(findVehicle('boat') && typeof pursuitResting === 'function' && pursuitResting('ride:boat')); }
// Without a boat he wades in... and finds out the hard way that he can't breathe underwater
async function wadeIntoLake(originLabel = 'Curious About the Water') {
      if (state.isBusy || state.isBuilding || state.isPracticing || state.isSleeping) return false;
      // In winter the lake is ice: he finds out whether it holds him instead (js/weather.js)
      if (typeof lakeFrozen === 'function' && lakeFrozen()) return iceOuting(originLabel);
      if (findVehicle('boat')) return goBoating(originLabel);
      state.isPracticing = true;
      try {
        const x = Math.round(randRange(-10, 12) * 10) / 10;
        state.currentLocKey = 'custom';
        state.customPlaceName = 'the edge of the lake';
        state.moodEmoji = '🌊';
        state.moodTitle = state.knowsLakeDanger ? 'Off to look at the deep water' : 'Off to the lake';   // (the card says what he does: he wades once he is there, BUG-566)
        renderAllUI();
        if (!(await walkThere({ x, z: siteLakeZ(x, 9.4) }, 'the edge of the lake'))) return false;
        state.moodTitle = state.knowsLakeDanger ? 'Looking at the deep water' : 'Wading into the lake';
        if (state.knowsLakeDanger) {
          state.speechBubble = 'I know better than to go in deeper. I need a boat.';
        } else {
          // Walk on in: once the water is over his head the deep-water watcher (checkDeepWater)
          // turns him back to the sand, and he learns about deep water there
          state.targetPos = { x, z: siteLakeZ(x, 13.2) };
          state.speechBubble = 'The water is getting deeper...';
          renderAllUI();
          // (the first walk ends in deep water, turned back, or out there; the second is the way back to the sand. One
          // that gave up with the water still shallow: he has been in no deep water, and turns back himself)
          const wentIn = await waitForArrival(20000), out = await waitForArrival(20000);
          if (!state.knowsLakeDanger && (wentIn === false || out === false)) {
            state.speechBubble = "I can't get any further in here. Back to the sand.";
            if (!(await walkThere({ x, z: siteLakeZ(x, 8.3) }, 'the sand'))) return false;
          }
        }
        savePersistentBrainState();
        renderAllUI();
        return true;
      } finally {
        state.isPracticing = false;
      }
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    // Anything vehicle-like he already owns gets a parking spot
    ownedItemNames()
      .filter(n => vehicleTypeFor(n) && !state.vehicles.some(v => v.name === n))
      .forEach(registerVehicle);
    reparkOldVehicles();
    if (typeof perfEvery === 'function') perfEvery(300, checkDeepWater);
    else setInterval(checkDeepWater, 300);
    state.riding = null;
    state.ridingSpeed = 1;
    setTimeout(() => {
      buildVehicleYard3D();
      setTimeout(() => renderVehicles3D(), 0);
    }, 0);
  }, 0);
});
