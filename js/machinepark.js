// Kelo-bot-1 — js/machinepark.js
// Loaded after boarding.js. Room for the real-size heavy machines (js/heavymodels.js: an 8 m truck, a 9 m
// grader...), which no longer fit the old bays (the vehicle yard's are 3.4 units apart, the plant row's 4):
//   - A wide work bay in the vehicle yard for the dump truck (it hauls in the valley most), nose east. The
//     excavator parks in the Machine Park: with its boom it is 11 units long, too long to turn between the
//     yard's slope and a second bay (the yard is not levelled: the ground there only falls 0.5 units to the
//     helipad, so levelling gains no room, and the helipad stays as it is). Its second bay is kept free.
//   - The Machine Park in the north yard: two rows of bays for the road machines (dozer,
//     grader, rollers, paver, the mixer), noses south toward the apron (they drive straight out), inside the route planner's grid (x <= 86): four, each
//     as wide as its machine, on the North Apron's north side (x 50-86) and eight, 8.5 units apart, west of the taxiway reserve (x -58..12). (At 6.4 units
//     the two widest stood 0.9 u from each other: he climbed out between them and could not walk away.) The apron and
//     the open yard are in front of them to turn in. Overflow for the yard bays too.
//   - Small vehicles keep the old yard bays, except one that a parked heavy machine now covers.
//   - Parked machines are solid for him on foot (a turned box over each body, plus the bucket where it meets
//     the ground; rebuilt when one moves or when he gets in), so he walks round them to the door.
//   - Old saves: a heavy machine left on an old bay is moved to its new bay once (state.machineParkV).

const MACHINE_PARK = [{ x0: 49.3, x1: 86, z0: -171, z1: -151 }, { x0: -58, x1: 12, z0: -171, z1: -151 }];
// The east row by the machines' own widths (js/vehicles.js PARK_ROOM), 2.5 u between two of them, so that each has its place and he
// walks in between: grader, dozer, dump truck, excavator (the grader, 16.5 u, not east of Pass Road: its tail shut the lane behind the row, where the low-
// loader lets the paver down with LA, and its nose the truck's way if it stood nearer the street). Nothing between the dozer and the truck, x 62.4 to 71: there Pass Road comes down, and the
// low-loader with the jaw crusher on it swings its nose in there to turn west to the quarry. Even the short compactor there left it no way round, and
// with the grader there the quarry was never set up. The compactor stands in the west row
// The excavator not east of x 80.6: its boom reaches over the line the mixer and the wrecker, too long for the hall's front, back into the garage hall's bay 2
// from (x 86): at 81.4 there was no way to stand on it, and no work was done on either of them, BUG-609
const MACHINE_PARK_OWN = { grader: 51.9, dozer: 59.75, truck: 73.6, excavator: 80.65 };
// (and 3 u further back than the others, its tail in line with the dump truck's: its boom stood beside the door of the truck that backs in there, so he got out on the
// other side, 5 s with 12 cm of him in it)
const PARK_EXCAVATOR_Z = -164;
const PARK_WEST_OWN = { soilroller: -34.5 };   // (on the overflow ground, clear of the low-loader's own place: at -17.5 or -26 it stood on the straight the low-loader takes along the row to load the paver there, and the haul was lost with LA)
const MACHINE_PARK_BAYS = [
  ...Object.keys(MACHINE_PARK_OWN).map(k => [MACHINE_PARK_OWN[k], k === 'excavator' ? PARK_EXCAVATOR_Z : -161, -Math.PI / 2]),
  [8, -161, -Math.PI / 2], [-0.5, -161, -Math.PI / 2], [-9, -161, -Math.PI / 2], [-17.5, -161, -Math.PI / 2]
];
const MACHINE_PARK_OVERFLOW = [-26, -34.5, -43, -51.5].map(x => [x, -161, -Math.PI / 2]);
// (the truck's door, on its left, faces the gap between the two; so does the excavator's, its nose the other way)
const YARD_HEAVY_BAYS = [[25.6, 0.9, 0], [25.6, -4.4, Math.PI]];
const PARK_HEAVY = new Set(['truck', 'excavator', 'dozer', 'grader', 'soilroller', 'tandemroller', 'paver', 'mixer']);
// (the dump truck's home is the Machine Park now, coordinator 2026-12-22: in the yard it shut the pickup in, 1.6 u between them.
// One an old save has in the yard stands on the crate forklift's way there: reparkOldVehicles puts it into the Park as the save loads)
const PARK_VALLEY = new Set(['truck']);

// The longest machine (units, as drawn) each Machine Park bay can leave from: the west bays (x < 30) have
// only ~5 units of open ground between the park and Park Lane, too little to swing a long machine round
const PARK_BAY_MAX_LEN = b => (b[0] < 30 ? 10 : 18);
// Each kind's length (units, its drawn bounding box; the excavator with its boom at rest)
const PARK_KIND_LEN = { grader: 16.5, truck: 12.9, excavator: 11.3, dozer: 8.8, paver: 9.4, soilroller: 7, tandemroller: 4.1, graintruck: 14.6 };
function parkBaysFor(kind) {
      const len = PARK_KIND_LEN[kind] || 9, fit = MACHINE_PARK_BAYS.filter(b => len <= PARK_BAY_MAX_LEN(b));
      const own = MACHINE_PARK_OWN[kind] ?? PARK_WEST_OWN[kind], rest = fit.length ? [...fit, ...MACHINE_PARK_BAYS.filter(b => !fit.includes(b))] : [...MACHINE_PARK_BAYS];
      const west = rest.filter(b => b[0] < 30), east = rest.filter(b => b[0] >= 30);
      // (its own place first; one that has none leaves the others' alone while there is room in the west row)
      const bays = own !== undefined ? [...[...rest, ...MACHINE_PARK_OVERFLOW].filter(b => b[0] === own), ...west.filter(b => b[0] !== own), ...east.filter(b => b[0] !== own)] : [...west, ...east];
      const all = [...bays, ...MACHINE_PARK_OVERFLOW.filter(b => b[0] !== own)];
      return all;
    }
// The dump truck comes up from the street nose first, and straight in: the excavator stands close beside. Sent to the bay without a heading it came in aslant,
// from the street's side of it, its front reached the excavator's boom and there it was left, 40 degrees crooked (BUG-652)
function parkNoseIn(v, bay) {
      if (v.kind !== 'truck' || bay.x !== MACHINE_PARK_OWN.truck || !(v.z > bay.z + 12)) return null;
      return Math.atan2(Math.sin(bay.rotY + Math.PI), Math.cos(bay.rotY + Math.PI));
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
      if (type && type.kind === 'mixer') return [...parkBaseSlots(type, name), ...parkBaysFor('mixer')];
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
// Old saves: heavy machines on old bays go to their new ones (once, right after loading, before anything is drawn). All of them are
// taken off their old places first: one still standing on its neighbour's old bay would count as in the way there
const PARK_V4_X = [54.2, 60.6, 67, 73.4, 79.8, 8, 1.6, -4.8, -11.2, -17.6, -24, -30.4, -36.8, -43.2, -49.6, -56];   // (6.4 u apart: he could not walk out from between the two widest)
const PARK_V5_X = [52.4, 67.7, 75.5, 82.45];   // (excavator, grader, truck and compactor, before the lane at the end of Pass Road was left free)
function parkMoveOld() {
      if (!state.vehicles || state.machineParkV === 6) return;
      const v5 = state.machineParkV === 5, oldSpots = v5 ? PARK_V5_X.map(x => [x, -161]) : state.machineParkV === 4 ? [] : [[26.5, 0.6], [26.5, -4.6], ...(typeof YARD_SLOTS !== 'undefined' ? YARD_SLOTS : []), ...(typeof YARD_OLD_SLOTS !== 'undefined' ? YARD_OLD_SLOTS : []), ...((typeof rwParkingSlots === 'function' && rwParkingSlots()) || [])];
      const moving = [];
      state.vehicles.forEach(v => {
        // (in the middle of something: on the low-loader or waiting for it, broken down, being driven)
        if (!PARK_HEAVY.has(v.kind) || v.llHaul || v.broken || v.id === state.riding || state.vehicles.some(r => r.kind === 'lowloader' && r.load === v.id)) return;
        // (v3 parked the excavator in the yard's second bay: it now lives in the Machine Park)
        const spots = v.kind === 'excavator' && !v5 && state.machineParkV !== 4 ? [...oldSpots, YARD_HEAVY_BAYS[1]] : oldSpots;
        if (spots.some(([x, z]) => Math.hypot(v.x - x, v.z - z) < 0.6) || !v5 && PARK_V4_X.some(x => Math.hypot(v.x - x, v.z + 161) < 2.3)) moving.push({ v, x: v.x, z: v.z });
      });
      moving.sort((p, q) => (MACHINE_PARK_OWN[p.v.kind] === undefined) - (MACHINE_PARK_OWN[q.v.kind] === undefined));
      moving.forEach(({ v }) => { v.x = v.z = 1e6; });
      moving.forEach(({ v, x, z }) => {
        const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
        const bays = v.kind === 'mixer' && type && typeof parkingSlotsFor === 'function' ? parkingSlotsFor(type, v.name) : parkBaysFor(v.kind);
        const bay = typeof pickFreeParkingSlot === 'function' && type
          ? pickFreeParkingSlot(bays, type, v.name, v)
          : bays.find(([x, z]) => !state.vehicles.some(o => o !== v && Math.hypot(o.x - x, o.z - z) < 3.2));
        Object.assign(v, bay ? { x: bay[0], z: bay[1], rotY: bay[2] !== undefined ? bay[2] : 0 } : { x, z });
      });
      state.machineParkV = 6;
      if (typeof renderVehicles3D === 'function') renderVehicles3D();
    }
// (right behind the loading of the save, before there is a picture: from a timer, on a busy start, they stood on their old places for
// eight seconds and jumped before his eyes)
if (typeof loadPersistentBrainState === 'function') {
  const parkBaseLoad = loadPersistentBrainState;
  loadPersistentBrainState = function (...a) { const r = parkBaseLoad.apply(this, a); try { parkMoveOld(); } catch (e) { console.warn('machinepark:', e); } return r; };
}
// Relocate any saved vehicle stuck inside or clipping the Workshop front glass wall back to its proper bay
function parkUnstickFromWorkshop() {
      if (typeof state === 'undefined' || !state || !Array.isArray(state.vehicles)) return;
      if (typeof WORKSHOP_SITE === 'undefined') return;
      if (typeof workshopTrip !== 'undefined' && workshopTrip && workshopTrip.active) return;
      const S = WORKSHOP_SITE;
      const minX = S.x - S.w / 2 - 1.2, maxX = S.x + S.w / 2 + 1.2;
      const minZ = S.z - S.d / 2 - 1.2, maxZ = S.z + S.d / 2 + 3.2;
      let moved = false;
      state.vehicles.forEach(v => {
        if (!v || v.id === state.riding) return;
        // (a loaded low-loader and the machine on its deck, or one part way up or down its ramps, are never
        // jumped to a bay: the delivery or llResumeLoads, js/lowloader.js, carries on from where they are)
        if ((v.kind === 'lowloader' && v.load) || (v.broken && (v.broken.onLowloader || v.broken.loadingOnto))) return;
        if (state.vehicles.some(r => r && r.kind === 'lowloader' && r.load === v.id)) return;
        if (v.x >= minX && v.x <= maxX && v.z >= minZ && v.z <= maxZ) {
          const type = typeof vehicleTypeFor === 'function' ? vehicleTypeFor(v.name) : null;
          let bay = typeof homeBayFor === 'function' ? homeBayFor(v) : null;
          if (!bay && type && typeof parkingSlotsFor === 'function' && typeof pickFreeParkingSlot === 'function') {
            const slot = pickFreeParkingSlot(parkingSlotsFor(type, v.name), type, v.name, v);
            if (slot) bay = { x: slot[0], z: slot[1], rotY: slot[2] !== undefined ? slot[2] : 0 };
          }
          if (!bay) {
            const fb = (typeof MACHINE_PARK_BAYS !== 'undefined' ? MACHINE_PARK_BAYS[0] : null) || [75.5, -161, -Math.PI / 2];
            bay = { x: fb[0], z: fb[1], rotY: fb[2] !== undefined ? fb[2] : 0 };
          }
          Object.assign(v, { x: bay.x, z: bay.z, rotY: bay.rotY !== undefined ? bay.rotY : 0 });
          moved = true;
        }
      });
      if (moved) {
        if (typeof renderVehicles3D === 'function') renderVehicles3D();
        if (typeof savePersistentBrainState === 'function') savePersistentBrainState();
      }
    }
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { try { parkMoveOld(); parkUnstickFromWorkshop(); } catch (e) { console.warn('machinepark:', e); } }, 50);
  setTimeout(() => { try { parkUnstickFromWorkshop(); } catch (e) {} }, 1200);
});
// The Machine Park counts as a parking area (a road, for the route planner; nothing grows or is dug there)
if (typeof inParkingArea === 'function') {
  const parkBaseIn = inParkingArea;
  inParkingArea = function (x, z, r = 0) {
      return parkBaseIn(x, z, r) || MACHINE_PARK.some(P => x > P.x0 - r && x < P.x1 + r && z > P.z0 - r && z < P.z1 + r);
    };
}

// --- Parked machines are solid on foot ------------------------------------------------------------------
// One turned box over each machine's body (tracks/wheels, house, cab, blade or bed), from its drawn parts with
// the boom arm left out. The excavator's boom at rest is high enough to walk under (parkBody measures its
// underside), so only where the bucket meets the ground is solid (a round obstacle there); a boom that is too
// low counts as body.
const parkBodies = {};
const parkPoseKeys = {};
let parkLastRiding = null;
function invalidateParkBody(id) {
      if (id) { delete parkBodies[id]; delete parkPoseKeys[id]; }
    }
function parkPoseKey(m) {
      const u = m && m.userData;
      if (!u) return '';
      return ['bed', 'boom', 'stick', 'bucket', 'house', 'mast', 'carriage', 'lift'].map(k => {
        const p = u[k];
        if (!p || !p.isObject3D) return '';
        return k === 'carriage' ? p.position.y.toFixed(1) : k === 'house' ? p.rotation.y.toFixed(1) : p.rotation.z.toFixed(1);
      }).join(',') + (u.ramps && u.ramps.isObject3D && typeof LL_RAMP !== 'undefined' && Math.abs(u.ramps.rotation.z - LL_RAMP.down) < 0.05 ? ',ramps' : '');   // (the low-loader's ramps on the ground are part of what he walks round: he walked at them on his way to the far side, and stuck there)
    }
// A heavy machine that is not standing parked: the one he drives, the one on the tow, and a machine on a
// low-loader's deck or going up or down its ramps (it moves with the rig; rebuilding it as a parked obstacle every
// frame of the haul would replan every route every frame)
function parkMoving(v) {
      if (v.id === state.riding) return true;
      if (typeof maintTow !== 'undefined' && maintTow && maintTow.v && maintTow.v.id === v.id) return true;
      if (v.broken && (v.broken.onLowloader || v.broken.loadingOnto)) return true;
      return (state.vehicles || []).some(r => r.kind === 'lowloader' && r.load === v.id);
    }
function parkBody(v, m) {
      if (parkBodies[v.id]) return parkBodies[v.id];
      const r = m.rotation.y, tr = v.kind === 'lowloader' && m.userData && m.userData.trailer, ty = tr ? tr.rotation.y : 0; m.rotation.y = 0; if (tr) tr.rotation.y = 0; m.updateMatrixWorld(true);
      const arm = m.userData && m.userData.boom, inArm = o => { for (let q = o; q && q !== m; q = q.parent) if (q === arm) return true; return false; };
      const body = new THREE.Box3(), boom = new THREE.Box3(), tmp = new THREE.Box3();
      m.traverse(o => {
        if (!o.isMesh || !o.visible || o.name === 'cab' || (o.parent && o.parent.name === 'cab')) return;
        (inArm(o) ? boom : body).expandByObject(o);
      });
      let bucket = null, clear = null;
      if (arm && !boom.isEmpty()) {
        // the boom's lowest point beyond the body, and where the bucket stands
        clear = boom.min.y - m.position.y;
        const bk = m.userData.bucket;
        if (bk) { tmp.setFromObject(bk); bucket = { lx: (tmp.min.x + tmp.max.x) / 2 - m.position.x, r: Math.max(0.6, (tmp.max.x - tmp.min.x) / 2 + 0.3), low: tmp.min.y - m.position.y };
          // the arm between the body and the bucket: its underside over the gap
          const gap = new THREE.Box3(); m.traverse(o => { if (o.isMesh && inArm(o) && !(bk && (o === bk || o.parent === bk))) { tmp.setFromObject(o); if (tmp.min.x > body.max.x - 0.1) gap.union(tmp); } });
          clear = gap.isEmpty() ? null : gap.min.y - m.position.y; }
      }
      m.rotation.y = r; if (tr) tr.rotation.y = ty; m.updateMatrixWorld(true);
      const d = typeof drvSize === 'function' ? drvSize(v, m) : { half: 1.5 };
      // (Kelo stands about 2.2 units tall: a boom whose underside is lower than that is body)
      if (clear !== null && clear < 2.4) body.union(boom);
      return (parkBodies[v.id] = { cx: (body.min.x + body.max.x) / 2 - m.position.x, len: body.max.x - body.min.x, half: d.foot || d.half, bucket: clear !== null && clear >= 2.4 ? bucket : null, clear });
    }
// What stands out past that one box at the height of a man, as boxes of its own in the machine's frame: the dozer's blade, the grader's, a header.
// The box is as wide as the tracks: the way he was given led through the blade, and he stood pushing against it (BUG-684)
const PARK_OUT = { LOW: 0.36, HIGH: 2.2, PAST: 0.08 };
function parkStandsOut(v, m, b) {
      if (typeof vsBoxes !== 'function' || v.kind === 'lowloader') return [];
      const x0 = b.cx - b.len / 2, x1 = b.cx + b.len / 2, door = m.userData && m.userData.door, out = [];
      for (const q of vsBoxes(v.id, m).out) {
        if (q.y0 > PARK_OUT.HIGH || q.y1 < PARK_OUT.LOW || (door && q.part === door)) continue;
        const ex = Math.abs(q.ux) * q.hl + Math.abs(q.uz) * q.hw, ez = Math.abs(q.uz) * q.hl + Math.abs(q.ux) * q.hw;
        if (Math.abs(q.z) + ez > b.half + PARK_OUT.PAST || q.x - ex < x0 - PARK_OUT.PAST || q.x + ex > x1 + PARK_OUT.PAST) out.push({ x: q.x, z: q.z, hl: q.hl, hw: q.hw, a: Math.atan2(-q.uz, q.ux) });
      }
      // (measured in slices: those side by side are one box, where that takes next to no more room)
      for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
        const p = out[i], q = out[j]; if (Math.abs(p.a) > 0.02 || Math.abs(q.a) > 0.02) continue;
        const lo = (k, h) => Math.min(p[k] - p[h], q[k] - q[h]), hi = (k, h) => Math.max(p[k] + p[h], q[k] + q[h]), ax = lo('x', 'hl'), bx = hi('x', 'hl'), az = lo('z', 'hw'), bz = hi('z', 'hw');
        if ((bx - ax) * (bz - az) > 4 * (p.hl * p.hw + q.hl * q.hw) + 0.2) continue;
        out.splice(j, 1); out[i] = { x: (ax + bx) / 2, z: (az + bz) / 2, hl: (bx - ax) / 2, hw: (bz - az) / 2, a: 0 }; j = i;
      }
      return out;
    }
let parkObs = [], parkObsKey = '', parkTools = null;
function parkObstaclesFrame() {
      if (!state.vehicles || typeof worldObstacles === 'undefined' || typeof vehicleMeshes === 'undefined') return;
      if (state.riding !== parkLastRiding) {
        if (parkLastRiding) invalidateParkBody(parkLastRiding);
        if (state.riding) invalidateParkBody(state.riding);
        parkLastRiding = state.riding;
      }
      // (a machine on the tow chain, js/maintenance.js, moves every frame behind the one pulling it: not a parked obstacle)
      const list = state.vehicles.filter(v => PARK_HEAVY.has(v.kind) && vehicleMeshes[v.id] && !parkMoving(v));
      const key = list.map(v => {
        const pose = parkPoseKey(vehicleMeshes[v.id]);
        if (parkPoseKeys[v.id] !== pose) { delete parkBodies[v.id]; parkPoseKeys[v.id] = pose; }
        return `${v.id}:${v.x},${v.z},${v.rotY || 0}:${pose}${v.kind === 'lowloader' ? ':' + (Number(v.trailerYaw) || 0).toFixed(2) : ''}`;
      }).join('|') + '|' + state.riding + '|' + (typeof maintLiftHold !== 'undefined' && maintLiftHold && (maintLiftHold.work || '') + '/' + maintLiftHold.id || ''), tools = !state.riding && typeof farmToolsStanding === 'function' ? farmToolsStanding() : null;   // (and the farm's tools in their row: he brushed 7.5 cm into the mower's wheel on his way to the tractor)
      if (key === parkObsKey && tools === parkTools) return;
      parkObsKey = key; parkTools = tools;
      if (parkObs.length) { worldObstacles = worldObstacles.filter(o => !o.parkedMachine); parkObs = []; }
      list.forEach(v => {
        if (typeof maintLiftHold !== 'undefined' && maintLiftHold && maintLiftHold.work === v.id) return;   // (he hooks it up to the tow truck: js/maintenance.js maintLiftGround has its shape then)
        const b = parkBody(v, vehicleMeshes[v.id]), a = v.rotY || 0, fx = Math.cos(a), fz = -Math.sin(a);
        const two = v.kind === 'lowloader' && typeof llTwoBoxes === 'function' ? llTwoBoxes(v, v.x, v.z, a, b.cx - b.len / 2, b.cx + b.len / 2) : null;
        if (two) for (const q of two) parkObs.push(obstacleBox(q.x, q.z, q.hl, b.half, { rot: q.a, parkedMachine: v.id }));
        else parkObs.push(obstacleBox(v.x + fx * b.cx, v.z + fz * b.cx, b.len / 2, b.half, { rot: a, parkedMachine: v.id }));
        // (not the tow truck's wheel-lift while he works at it: its arm has a shape of its own then, js/maintenance.js maintLiftGround. This one shut the levers to him, 1.3 u off, and
        // the pickup was never lifted)
        if (!(typeof maintLiftHold !== 'undefined' && maintLiftHold && maintLiftHold.id === v.id)) for (const q of parkStandsOut(v, vehicleMeshes[v.id], b)) parkObs.push(obstacleBox(v.x + Math.cos(a) * q.x + Math.sin(a) * q.z, v.z - Math.sin(a) * q.x + Math.cos(a) * q.z, q.hl, q.hw, { rot: a + q.a, parkedMachine: v.id }));
        // (where its house has it: an excavator beside a truck it has loaded holds its arm over the dig, not ahead)
        const bm = b.bucket && vehicleMeshes[v.id], sw = a + (bm && bm.userData.house ? bm.userData.house.rotation.y : 0);
        if (b.bucket) parkObs.push({ x: v.x + Math.cos(sw) * b.bucket.lx, z: v.z - Math.sin(sw) * b.bucket.lx, r: b.bucket.r, parkedMachine: v.id });
      });
      if (tools) for (const t of tools) parkObs.push(obstacleBox(t.x, t.z, t.hl, t.hw, { rot: t.a || 0, parkedMachine: 'farmtool:' + t.key }));
      if (parkObs.length) addObstacle(parkObs); else obstacleVersion++;
    }
// He has just climbed into this machine: its parked box goes now, not at the next frame's rebuild. For the first
// sim step after boarding the box stayed in worldObstacles and pushOutOfObstacles shoved the machine out of its
// own box, up to 1.6 m (the dump truck, Kelo machine's live trial).
function parkReleaseOnMount(v) {
      if (!v || typeof worldObstacles === 'undefined') return;
      if (!parkObs.some(o => o.parkedMachine === v.id)) return;
      parkObs = parkObs.filter(o => o.parkedMachine !== v.id);
      worldObstacles = worldObstacles.filter(o => o.parkedMachine !== v.id);
      parkObsKey = '';
      if (typeof obstacleVersion !== 'undefined') obstacleVersion++;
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
