// Kelo-bot-1 — js/garagehall.js
// Loaded after maintenance.js. The car garage in the north yard's garage hall (js/workshopnorth.js GARAGE_HALL):
// its machines (WORKSHOP_MACHINES with building: 'hall', registered in js/garage.js) at real size, and the whole
// vehicle job there. He drives the vehicle in through a bay door, it goes up on the two-post lift, the four-post
// lift or the column lifts, he works round it at the hall's machines, and he backs it out again.
// (Jeremiah, 2026-12-21: the car garage leaves Workshop floor 2.) The Workshop's lift is its freight elevator.

const HALL_FLOOR_Y = 0.12;                       // the hall's floor over its group's origin (units)
const hallModels = {};                           // key -> built model
const hallTrip = { active: false, floor: 1 };    // he is at work in the hall (on foot, js/basements.js indoorTrip)

// The hall's floor is a 7.5 cm slab on the yard: what stands or drives in the hall is on the slab, up a short steel ramp
// in each doorway (HALL_RAMP long, drawn below). (Vehicles stood with their wheels in the slab.)
const HALL_RAMP = 1.1;
function hallFloorRise(x, z) {
      const dx = Math.abs(x - GARAGE_HALL.x) - GARAGE_HALL.w / 2, dz = Math.abs(z - GARAGE_HALL.z) - GARAGE_HALL.d / 2;
      return dx > 0 || dz >= HALL_RAMP ? 0 : HALL_FLOOR_Y * (dz <= 0 ? 1 : 1 - dz / HALL_RAMP) + hallRunwayRise(x - GARAGE_HALL.x, z - GARAGE_HALL.z);
    }
// Wheels on the four-post lift stand on its runways, up their ramps from the bay's door (garage-lift4.glb, measured: 0.19 m up, 1.0 m either side,
// the ramps from 2.5 to 3.6 m from the middle). They went through them.
const HALL_RUNWAY = { up: 0.304, half: 1.6, end: 4.0, foot: 5.78 };
function hallRunwayRise(lx, lz) {
      const d = typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES.lift4, R = HALL_RUNWAY; if (!d || !d.at) return 0;
      const x = Math.abs(lx - d.at.x), z = lz - d.at.z;
      return x > R.half || z < -R.end || z >= R.foot ? 0 : R.up * Math.min(1, (R.foot - z) / (R.foot - R.end));
    }
// The two hangars the same (BUG-274: vehicles, trailers and his airplane stood 7.5 cm in their slabs): the floor's top inside, a slope in each doorway
// (drawn: js/workshopnorth.js hangarSill), and the top of the Workshop hangar's apron. The height there, or null
const HANGAR_SILL = 1.1, HANGAR_FLOOR = 0.12;
function hangarStandAt(x, z) {
      if (x < 5 || x > 65 || z > 12 || z < -150 || typeof WORKSHOP_HANGAR === 'undefined') return null;
      if (z > -30) {
        const H = WORKSHOP_HANGAR, dz = Math.abs(z - H.z) - H.d / 2;
        if (dz <= 0) return Math.abs(x - H.x) <= H.w / 2 ? WORKSHOP_PAD_Y + HANGAR_FLOOR : null;
        const slab = workshopSlabTopAt(x, z), R = H.rearDoor;
        if (z < H.z && dz < HANGAR_SILL && R && Math.abs(x - H.x - R.x) <= R.w / 2) return WORKSHOP_PAD_Y + HANGAR_FLOOR + (slab === null ? -HANGAR_FLOOR : slab - WORKSHOP_PAD_Y - HANGAR_FLOOR) * dz / HANGAR_SILL;
        return slab;
      }
      if (z > -100 || typeof NORTH_HANGAR === 'undefined') return workshopSlabTopAt(x, z);
      const H = NORTH_HANGAR, dz = Math.abs(z - H.z) - H.d / 2, dx = Math.abs(x - H.x);
      if (dz <= 0) return dx <= H.w / 2 ? WORKSHOP_PAD_Y + HANGAR_FLOOR : null;
      return dz < HANGAR_SILL && dx <= (z < H.z ? H.door.w : H.backDoor) / 2 ? WORKSHOP_PAD_Y + HANGAR_FLOOR * (1 - dz / HANGAR_SILL) : null;
    }
if (typeof getIslandGroundHeight === 'function') {
  const hallBaseGround = getIslandGroundHeight;
  getIslandGroundHeight = function (x, z, fromY) {   // (fromY goes on: under the rail bridge it counts)
    const rise = hallFloorRise(x, z), y = hallBaseGround(x, z, fromY);
    if (rise > 0) return Math.max(y, WORKSHOP_PAD_Y + rise);
    const stand = hangarStandAt(x, z); return stand !== null && stand > y ? stand : y;
  };
}
function hallRampsDraw() {
      const g = wnBuilt.hall, G = GARAGE_HALL, a = Math.atan2(HALL_FLOOR_Y, HALL_RAMP);
      if (!g || g.userData.ramps) return;
      g.userData.ramps = mmGroup(g, 0, 0, 0);
      const ramp = (x, s) => { const r = mmBox(g.userData.ramps, G.door.w - 0.2, 0.02, HALL_RAMP / Math.cos(a), 'duct', x, 0, 0); r.position.set(x, HALL_FLOOR_Y / 2 - 0.01, s * (G.d / 2 + HALL_RAMP / 2)); r.rotation.x = s * a; };
      GARAGE_HALL_BAYS.forEach(b => { ramp(b.x, 1); if (b.back) ramp(b.x, -1); });
    }

// --- The hall's light: nine round LED high bays (tools/blender/workshop/highbay.py) on chains under the three inner roof beams, over the lines
// between the bays, and one real light. It is the north building's lamp (js/workshopnorth.js wnLampAt; he is never in both), so the hall costs no
// light of its own: over him while he works here, or over whoever looks round in here, as strong as it is dark outside.
const HALL_LAMPS = { x: [-7.85, 0, 7.85], z: [-8.4, 0, 8.4], beam: 8.95 };
const HALL_LAMP = { y: 7.4, intensity: 62, distance: 23, side: 7, end: 6, lag: 0.55 };
const hallLit = { on: false, k: 0, x: 0, z: 0, ran: null, t: 0 };
function hallLampsBuild(g) {
      const at = HALL_LAMPS.x.flatMap(x => HALL_LAMPS.z.map(z => [x, z])), lamps = mmGroup(g, 0, 0, 0);
      lamps.name = 'hall lamps'; lamps.userData.wholeParts = true;
      g.userData.lamps = lamps;
      // (a matt lens of their own: the real light passes close by them and made a star on the shared one)
      const lens = wnLightMat.clone(); lens.roughness = 1; lens.metalness = 0;
      if (typeof wsLights !== 'undefined') wsLights.push({ mesh: { material: lens } });
      const rec = garageGlb('highbay.glb');
      rec.promise.then(src => {
        if (!src) { at.forEach(([x, z]) => { mmCyl(lamps, 0.01, 0.48, 'steel', x, HALL_LAMPS.beam - 0.24, z); mmCyl(lamps, 0.26, 0.2, 'black', x, HALL_LAMPS.beam - 0.6, z); mmCyl(lamps, 0.23, 0.02, lens, x, HALL_LAMPS.beam - 0.71, z); }); return; }
        src.updateMatrixWorld(true);
        src.traverse(o => {
          if (!o.isMesh) return;
          const list = at.map(([x, z]) => ({ g: o.geometry.clone().applyMatrix4(o.matrixWorld).scale(WOOD_U, WOOD_U, WOOD_U).translate(x, HALL_LAMPS.beam, z) }));
          const q = new THREE.Mesh(mlJoined(list), o.material.name === 'lamp_lens' ? lens : woodGlbMat(o.material));
          q.castShadow = false; q.receiveShadow = false; lamps.add(q);
        });
      });
      return lamps;
    }
// Where someone is in the hall: him, or the camera when he is not
function hallLitAt() {
      const G = GARAGE_HALL, inIt = p => p && Math.abs(p.x - G.x) < G.w / 2 && Math.abs(p.z - G.z) < G.d / 2;
      const p = hallTrip.active && indoorTrip.active ? indoorTrip.pos : state.botPos;
      if (inIt(p)) return p;
      return camera && camera.position.y < WORKSHOP_PAD_Y + G.h && inIt(camera.position) ? camera.position : null;
    }
function hallLampFrame() {
      const n = wnBuilt.north, lamp = n && n.userData.lamp, H = hallLit;
      if (!lamp || !wnBuilt.hall) return;
      const others = wnJobTrip.active || wnForkliftLit || (typeof shopVisit !== 'undefined' && shopVisit.on && shopVisit.cutBld === 'north'), C = KELO_LIGHTING.lamps.workshopBay;
      const p = others ? null : hallLitAt(), dark = p && typeof skyDarkness === 'function' ? smoothstep((skyDarkness() - 0.1) / 0.6) : 0;
      if (!H.on) {
        if (!(dark > 0)) return;
        Object.assign(H, { on: true, k: 0, ran: keloClock(), t: 0, x: p.x, z: p.z });
        lamp.distance = HALL_LAMP.distance;
      }
      if (others) { H.on = false; lamp.distance = C.distance; return; }   // (it is wanted over there: they have set it already)
      const ran = H.ran(), dt = (ran - H.t) / 1000; H.t = ran;
      H.k += Math.max(-dt / 0.6, Math.min(dt / 0.6, dark - H.k));
      if (p) { const e = 1 - Math.exp(-dt / HALL_LAMP.lag); H.x += (p.x - H.x) * e; H.z += (p.z - H.z) * e; }
      if (!p && H.k < 0.01) { H.on = false; lamp.intensity = 0; lamp.distance = C.distance; return; }
      const G = GARAGE_HALL, c = (v, m) => Math.max(-m, Math.min(m, v));
      lamp.position.set(G.x + c(H.x - G.x, G.w / 2 - HALL_LAMP.side) - n.position.x, HALL_LAMP.y, G.z + c(H.z - G.z, G.d / 2 - HALL_LAMP.end) - n.position.z);
      lamp.intensity = HALL_LAMP.intensity * H.k * (state.roofCutaway ? 0.68 : 1);
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(hallLampFrame);

// Models for the machines: Blender, metres, tools/blender/workshop/garage.py. Moving parts are named nodes.
function garageGlb(file) { return typeof woodGlb === 'function' ? woodGlb(file) : { scene: null, failed: true, promise: Promise.resolve(null) }; }
function garageHallMachineKeys() { return Object.values(WORKSHOP_MACHINES).filter(d => d.building === 'hall' && d.at); }
// A model's part and where it rests (acts move parts from there: a drawn stand-in rests elsewhere than the real one)
function garageMove(part, axis, by) {
      if (!part) return;
      if (!part.userData.rest) part.userData.rest = part.position.clone();
      part.position[axis] = part.userData.rest[axis] + by;
    }

function hallMachineModel(key) {
      const def = WORKSHOP_MACHINES[key];
      if (!def || def.building !== 'hall' || !def.at || !def.model) return null;
      if (hallModels[key]) return hallModels[key];
      if (!wnBuilt.hall) buildGarageHall3D();
      const g = wnBuilt.hall, room = g && g.userData.inside;
      if (!room) return null;
      let m;
      try { m = def.model(); } catch (e) { console.warn('garage hall machine', key, e); return null; }
      m.position.set(def.at.x, HALL_FLOOR_Y, def.at.z);
      m.rotation.y = def.at.ry || 0;
      m.userData.machineKey = key;
      room.add(m);
      hallModels[key] = m;
      if (typeof machineLook === 'function') { try { machineLook(m, key, def); } catch (e) { console.warn('machine look', key, e); } }   // (js/machinelooks.js)
      // (an engine out of its truck in an unfinished job hangs on the hoist, a reloaded game too)
      if (key === 'hoist' && m.userData.engine && (state.vehicles || []).some(v => v.engineOut)) { m.userData.engine.visible = true; hallHoistPose(m.userData, HOIST_BOOM.bay); }
      return m;
    }
// (the real model came after the stand-in was built: rebuilt, unless he is at it)
function hallModelLoaded(key) {
      const def = WORKSHOP_MACHINES[key], old = hallModels[key];
      if (!old || old.userData.glb || !def || hallTrip.active || wnTrip.active) return;
      if (old.parent) old.parent.remove(old);
      old.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); });
      delete hallModels[key];
      hallMachineModel(key);
    }
function hallMachinesBuild() { hallRampsDraw(); oilKitBuild(); garageHallMachineKeys().forEach(d => hallMachineModel(d.key)); }

// What stands in the hall, as walk circles (hall-local): the machines' own footprints. A lift is its posts, the
// floor between them is where the vehicle and he go.
function hallMachineCircles(def) {
      if (!def.posts) return machineCircles(def);
      const a = def.at.ry || 0;
      return def.posts.map(p => ({ x: def.at.x + p.x * Math.cos(a) + p.z * Math.sin(a), z: def.at.z - p.x * Math.sin(a) + p.z * Math.cos(a), r: p.r }));
    }
const HALL_COLUMNS = [[-2.3, -3.6], [2.3, -3.6], [-2.3, 3.6], [2.3, 3.6]];
// Out of the lane while a machine drives in or out (the front one by bay 4 behind its neighbour, the engine hoist goes past there); they are
// on their own wheels, paired to the console, and he has them roll to the machine's wheels: k 0 out .. 1 at the wheels, along the lane first
const HALL_COLUMNS_OUT = [[-3.9, -3.6], [3.9, -3.6], [-3.9, 3.6], [3.9, -1.9]];
function hallColumnsRoll(k, parts = wnBuilt.hall && wnBuilt.hall.userData.parts) {
      if (!parts || !parts.stands) return;
      parts.rolled = k;
      const ease = q => { const c = Math.max(0, Math.min(1, q)); return c * c * (3 - 2 * c); }, ez = ease(k * 1.8), ex = ease((k - 0.45) / 0.55), lift = HALL_LIFT_BAY;
      parts.stands.forEach((c, i) => { const [x1, z1] = HALL_COLUMNS[i], [x0, z0] = HALL_COLUMNS_OUT[i]; c.position.x = lift.x + x0 + (x1 - x0) * ex; c.position.z = z0 + (z1 - z0) * ez; });
    }
let hallRolling = null;   // (the thing he is rolling now: not in his own way)
// One of them as a thing he rolls (js/oilchange.js oilRoll): its bar on the outer side, he behind it, facing the bay. Pushed to the machine's
// wheels, and drawn back out again. They ran there by themselves while he stood and watched (BUG-406)
const HALL_COLUMN_BAR = 0.95;
function hallColumnRoller(i) {
      const c = wnBuilt.hall.userData.parts.stands[i], s = Math.sign(HALL_COLUMNS[i][0]), grip = c.userData.grip, h = s * Math.PI / 2;
      return { g: grip, x: c.position.x, z: c.position.z, h, len: HALL_COLUMN_BAR, half: 0.6, gy: 1.1, free: true, column: i, put(p) { this.x = p.x; this.z = p.z; c.position.x = p.x; c.position.z = p.z; c.updateMatrixWorld(true); } };
    }
// Where column i goes: along the lane first, then in to the wheel; out the same way back
function hallColumnPts(i, wheels) {
      const L = HALL_LIFT_BAY.x, [x1, z1] = HALL_COLUMNS[i], [x0, z0] = HALL_COLUMNS_OUT[i], bend = Math.abs(z1 - z0) > 0.05 ? [{ x: L + x0, z: z1 }] : [];
      return wheels ? [...bend, { x: L + x1, z: z1 }] : [...bend, { x: L + x0, z: z0 }];
    }
// All four, those on his side first, round the machine to the others; pushed in, he goes back to where he stood. False: he was called away
async function hallColumnsPush(ctx, wheels) {
      const parts = wnBuilt.hall && wnBuilt.hall.userData.parts;
      if (!parts || !parts.stands) return false;
      const start = hallHere(ctx.site), west = start.x < HALL_LIFT_BAY.x, near = [...(west ? [0, 2] : [1, 3])].sort((a, b) => Math.abs(HALL_COLUMNS[a][1] - start.z) - Math.abs(HALL_COLUMNS[b][1] - start.z)), last = near[1];
      const order = [...near, ...(west ? [1, 3] : [0, 2]).sort((a, b) => Math.abs(HALL_COLUMNS[a][1] - HALL_COLUMNS[last][1]) - Math.abs(HALL_COLUMNS[b][1] - HALL_COLUMNS[last][1]))];
      let n = 0;
      for (const i of order) {
        const R = hallColumnRoller(i), pts = hallColumnPts(i, wheels), end = pts[pts.length - 1];
        if (Math.hypot(R.x - end.x, R.z - end.z) > 0.05) {
          const poses = []; let a = { x: R.x, z: R.z };
          for (const q of pts) { const m = Math.max(1, Math.ceil(Math.hypot(q.x - a.x, q.z - a.z) / 0.08)); for (let k = poses.length ? 1 : 0; k <= m; k++) poses.push({ x: a.x + (q.x - a.x) * k / m, z: a.z + (q.z - a.z) * k / m, h: R.h }); a = q; }
          const him = oilHimAt(R);
          await ctx.walk(him.x + Math.sign(HALL_COLUMNS[i][0]) * 0.3, him.z);
          if (!(await oilRoll(ctx, R, poses, wheels ? `Rolling column lift ${n + 1} of 4 to the wheels` : `Rolling column lift ${n + 1} of 4 back`, n ? null : wheels ? 'On their own casters, one at a time. A fork under every tyre, then all four paired to the console.' : 'The wheels are down. Each lift back to its place, one at a time.'))) return false;
        }
        n++; parts.rolled = wheels ? n / 4 : 1 - n / 4;
      }
      // (where he stood may be in the handle of a column that is at its wheel now: beside it then. He got through as long as the column still counted as
      // the thing in his hands, 40 s, js/solid.js; a truck he had to walk round for longer, and he gave the whole job up there)
      // (drawn back, one of them stands where he stood beside the machine: he goes on from here, BUG-556)
      const s = Math.sign(start.x - HALL_LIFT_BAY.x) || 1, by = HALL_COLUMNS.some(([x, z]) => Math.sign(x) === s && Math.hypot(start.x - HALL_LIFT_BAY.x - x, start.z - z) < HALL_COLUMN_BAR + 0.6);
      if (wheels) await ctx.walk(by ? HALL_LIFT_BAY.x + s * (Math.abs(HALL_COLUMNS[0][0]) + HALL_COLUMN_BAR + 0.6) : start.x, start.z);
      return indoorTrip.active;
    }
// (a job he broke off: he is on his way out, from where each of them stands)
async function hallColumnsClear() {
      const parts = wnBuilt.hall.userData.parts, from = parts.stands.map(c => ({ x: c.position.x, z: c.position.z }));
      await wnAnimate(1500, k => { parts.stands.forEach((c, i) => { const [x0, z0] = HALL_COLUMNS_OUT[i], e = k * k * (3 - 2 * k); c.position.x = from[i].x + (HALL_LIFT_BAY.x + x0 - from[i].x) * e; c.position.z = from[i].z + (z0 - from[i].z) * e; }); });
      hallColumnsRoll(0);
    }
// Are they (or some of them) at the wheels
function hallColumnsIn() { const u = wnBuilt.hall && wnBuilt.hall.userData.parts; return Boolean(u && u.rolled > 0); }
function hallFixedCircles() {
      const lift = HALL_LIFT_BAY, backZ = -GARAGE_HALL.d / 2 + 0.9;
      const S = wnBuilt.hall && wnBuilt.hall.userData.parts && wnBuilt.hall.userData.parts.stands, on = hallRolling && hallRolling.column;
      return [...HALL_COLUMNS_OUT.map(([dx, dz], i) => ({ x: (S ? S[i].position.x : lift.x + dx) + Math.sign(dx) * 0.45, z: S ? S[i].position.z : dz, r: 0.45 })).filter((c, i) => i !== on),
        { ...HALL_CONSOLE },
        ...oilCircles(), ...hallBenchCircles(),
        { x: 10, z: backZ - 0.2, r: 0.6 }, { x: 11, z: backZ - 0.2, r: 0.6 }];
    }

// For the indoor walk (js/basements.js): the hall's floor, its machines and the vehicle on the lift
function garageHallSite() {
      const g = wnBuilt.hall, G = GARAGE_HALL;
      if (!g) return null;
      const hx = G.w / 2, hz = G.d / 2, nodes = [], inX = GARAGE_HALL_BAYS[3].x;
      for (let x = -hx + 0.9; x <= hx - 0.8; x += 1.1) for (let z = -hz + 1; z <= hz - 0.9; z += 1.1) nodes.push({ x, z });
      return {
        key: 'garage-hall', name: 'Garage hall', group: g, w: G.w, d: G.d, floorY: HALL_FLOOR_Y,
        outside: { x: inX, z: hz + 1.6 },
        walkIn: [{ x: inX, z: hz + 0.6, y: 0 }, { x: inX, z: hz - 0.6, y: HALL_FLOOR_Y }],
        nodes,
        obstacles: () => [...garageHallMachineKeys().flatMap(hallMachineCircles), ...hallFixedCircles(), ...hallVehicleCircles(), ...hallLiftBeamCircles()],
        levels: () => 0, camDist: 13, cutFlat: 8
      };
    }
// The four-post lift up at his chest: the two beams its runways lie on go from post to post there, and he cannot pass between post and runway. (planned as a way, he
// walked up to the beam on his way to the helmet, had to turn round and went all about the lift)
function hallLiftBeamCircles() {
      const d = WORKSHOP_MACHINES.lift4, h = wnTrip.liftH || 0; if (wnTrip.lift !== 'lift4' || !d || !d.at || !d.posts || h < 0.35 || h > 1.65) return [];
      const X = Math.max(...d.posts.map(p => p.x)), Z = Math.max(...d.posts.map(p => p.z)), out = [];
      for (const z of [-Z, Z]) for (let i = 1; i < 8; i++) out.push({ x: d.at.x - X + 2 * X * i / 8, z: d.at.z + z, r: 0.3 });
      return out;
    }
// The vehicle in the bay, while it is low enough to be in his way
function hallVehicleCircles() {
      const v = wnTrip.vehicle, m = v && vehicleMeshes[v.id], s = v && wnTrip.size;
      if (!m || !s || (wnTrip.liftH || 0) > (oilJob ? 0.3 : 1.5)) return [];
      const r = Math.min(s.x, s.z) / 2 + 0.1, L = Math.max(s.x, s.z), n = Math.max(2, Math.ceil(L / r)), out = [];
      for (let i = 0; i < n; i++) out.push({ x: m.position.x - GARAGE_HALL.x, z: m.position.z - GARAGE_HALL.z - L / 2 + r + i * (L - 2 * r) / (n - 1), r });
      return out;
    }

async function hallWalkInside(site, from, to) {
      wayFloorAsk(site, to);
      const route = await wayPlan(() => (typeof wsRouteInside === 'function' ? wsRouteInside : routeInsideOrNull)(site, from, to), 'no clear route inside the garage hall');
      return tripWalk(wayToPlace(route.map(p => siteToWorld(site, p.x, p.z, HALL_FLOOR_Y))));
    }
function hallHere(site) { return { x: indoorTrip.pos.x - site.group.position.x, z: indoorTrip.pos.z - site.group.position.z }; }
function hallContext(site, def, model, stop) {
      return {
        site, def, model, stop, floor: 1,
        world: (lx, lz, ly = 0) => siteToWorld(site, lx, lz, HALL_FLOOR_Y + ly),
        say: (title, speech) => tripMood(title, speech), wait: ms => tripPause(ms), animate: (ms, fn) => wsAnimate(ms, fn),
        face: (lx, lz) => tripFace(siteToWorld(site, lx, lz, 0)),
        reach: h => { indoorTrip.pose = () => reachPose(h); }, work: () => { indoorTrip.pose = wsWorkPose; },
        idle: () => { indoorTrip.pose = null; indoorTrip.crouchTarget = 0; },
        walk: (lx, lz) => hallWalkInside(site, hallHere(site), { x: lx, z: lz })
      };
    }

// --- Which lift a vehicle goes on ---------------------------------------------------------------------
// 'lift2' the two-post (wheels free: tires, brakes, engine), 'lift4' the four-post (stands on its wheels: oil,
// hydraulics, battery, frame), 'columns' the 4 x 7.5 t column lifts for what is too big or too heavy for either.
const HALL_HEAVY_KINDS = new Set(['excavator', 'dozer', 'grader', 'mixer', 'paver', 'soilroller', 'tandemroller', 'combine', 'graintruck', 'wrecker']);
function garageLiftFor(v, service) {
      if (bikeStandTakes(v)) return 'stand';
      const s = vehicleSizeOf(v);
      // (a column lift takes a machine by its wheels: on tracks or drums it stays on the floor, whatever the job, BUG-186)
      if (OIL_FLOOR_KINDS.has(v.kind)) return 'floor';
      if (HALL_HEAVY_KINDS.has(v.kind) || (s && (Math.min(s.x, s.z) > 3.9 || Math.max(s.x, s.z) > 10))) return 'columns';
      return /^(tires|brakes|engine)$/.test(service) ? 'lift2' : 'lift4';
    }
// Where the vehicle stands for it (hall-local), and the bay's door it comes in by
function hallLiftSpot(lift) {
      if (lift === 'floor') return { x: GARAGE_HALL_BAYS[1].x, z: 1.2 };
      if (lift === 'stand') return bikeStandGround();
      const d = lift === 'columns' ? null : WORKSHOP_MACHINES[lift];
      return d && d.at ? { x: d.at.x, z: d.at.z + (lift === 'lift2' ? LIFT2.back : 0) } : { x: HALL_LIFT_BAY.x, z: 1.2 };
    }
// Whether a vehicle stands on the two-post lift's place
function hallLift2Near(x, z) { const s = hallLiftSpot('lift2'), p = hallToWorld(s.x, s.z); return Math.hypot(p.x - x, p.z - z) < 1; }
// How far the two-post lift's pads, down, are under the frame of the car over them (units), measured with it on the floor: up they went together, the pads 13 cm under it
const HALL_PAD = { x: 0.75, z: 1.0, top: 0.256, at: 0.15 };
function hallPadGap() {
      const mesh = wnTrip.vehicle && vehicleMeshes[wnTrip.vehicle.id]; if (!mesh) return 0; if (mesh.userData.padGap !== undefined) return mesh.userData.padGap;
      const F = WORKSHOP_PAD_Y + HALL_FLOOR_Y, y = mesh.position.y, R = new THREE.Raycaster(), p = mesh.position, was = y - F; let g = HALL_PAD.at; R.layers.enableAll(); mesh.updateMatrixWorld(true);
      const hit = R.set ? (R.set(new THREE.Vector3(p.x - HALL_PAD.x, F + was + 0.02, p.z + HALL_PAD.z), new THREE.Vector3(0, 1, 0)), R.intersectObject(mesh, true).find(h => h.object.userData.vglb && !h.object.keloShadow)) : null;
      if (hit) { const q = hit.point.y - F - was - HALL_PAD.top - 0.004; if (q > 0.02 && q < 0.6) g = q; } return (mesh.userData.padGap = g);
    }
// Raise the lift he uses (and the vehicle on it) to h over the floor
async function hallLiftTo(ctx, h, ms = 2500) {
      if (wnTrip.lift === 'stand') return bikeStandTo(h > 0);
      const v = wnTrip.vehicle, from = wnTrip.liftH || 0;
      if (wnTrip.lift === 'floor' || Math.abs(from - h) < 0.01) return;
      const m = wnTrip.lift === 'columns' ? null : hallMachineModel(wnTrip.lift);
      const parts = m ? m.userData.carriages || m.userData.runways : wnBuilt.hall.userData.parts.columns;
      const gap = wnTrip.lift === 'lift2' ? hallPadGap() : 0, up = y => (y > 0 ? y + gap : 0), a0 = up(from), a1 = up(h);   // (the pads come up to its frame first, and only then it goes up on them)
      await ctx.animate(ms, k => {
        const a = a0 + (a1 - a0) * k * k * (3 - 2 * k), y = Math.max(0, a - gap);
        (Array.isArray(parts) ? parts : [parts]).forEach(p => garageMove(p, 'y', (wnTrip.lift === 'lift4' ? Math.max(0, y - HALL_RUNWAY.up) : gap ? a : y) / (m && m.userData.unit || 1)));
        wnTrip.liftH = y;
        // (looked up each frame: the vehicles are drawn anew now and then, js/vehicles.js renderVehicles3D)
        const mesh = v && vehicleMeshes[v.id];
        if (mesh) hallHoldVehicle(mesh, y);
      });
      wnTrip.liftH = h;
    }
// (held where it is on the lift when something re-places the parked vehicles, renderVehicles3D)
// (y: its height over the floor; on the four-post its wheels stand on the runways also with the lift down)
function hallHoldVehicle(mesh, y) { if (wnTrip.lift === 'stand') return bikeStandHold(mesh); const up = wnTrip.lift === 'lift4' ? Math.max(HALL_RUNWAY.up, y) : y; mesh.position.y = WORKSHOP_PAD_Y + HALL_FLOOR_Y + up;
      // (the soft shadow under it stays on the floor: it went up with the truck, a dark sheet in the air through his head)
      const sh = mesh.userData.contactShadow; if (sh) { const u = sh.userData; if (u.floorY === undefined) u.floorY = sh.position.y; sh.position.y = u.floorY - up / (mesh.scale.y || 1); } }
if (typeof renderVehicles3D === 'function') {
  const hallBaseRenderVehicles = renderVehicles3D;
  renderVehicles3D = function () {
    hallBaseRenderVehicles();
    const v = wnTrip.active && wnTrip.lift && wnTrip.vehicle, mesh = v && vehicleMeshes[v.id];
    if (mesh && state.riding !== v.id) hallHoldVehicle(mesh, wnTrip.liftH || 0);
    for (const id in vehicleMeshes) { const m = vehicleMeshes[id], sh = m && m.userData.contactShadow; if (sh && sh.userData.floorY !== undefined && (m !== mesh || state.riding === v.id)) sh.position.y = sh.userData.floorY; }   // (off the lift again)
    if (mesh) hallVehicleParts(mesh);
  };
}

// --- The vehicle's own parts during a job --------------------------------------------------------------
// wnTrip.wheelOff: the wheel he took off (its node's name, not drawn while it is at the tire changer); wnTrip.hoodK: the
// hood 0 shut .. 1 open. Kept on the trip, so a vehicle drawn anew in mid job looks the same.
function hallVehicleParts(mesh) {
      mesh.traverse(o => { if (/^vglb:wheel_/.test(o.name)) o.visible = o.name !== wnTrip.wheelOff; });
      if (wnTrip.hoodK > 0) hallHood(mesh, wnTrip.hoodK);
    }
function hallWheelNear() {
      const mesh = wnTrip.vehicle && vehicleMeshes[wnTrip.vehicle.id], p = new THREE.Vector3();
      let best = null, bd = 2.2;
      if (mesh) mesh.traverse(o => { if (!/^vglb:wheel_/.test(o.name)) return; const d = new THREE.Box3().setFromObject(o).getCenter(p).setY(keloGroup.position.y).distanceTo(keloGroup.position); if (d < bd) { bd = d; best = o; } });
      return best;
    }
// A lug nut of the wheel before him: a little over its middle, on the rim's own metal as he sees it (world); null: no wheel near (the wrench hammered at the tire's tread)
// The wheel on his side that stands clearest of the column lifts, or null
function hallWheelFree() {
      const mesh = wnTrip.vehicle && vehicleMeshes[wnTrip.vehicle.id], S = wnBuilt.hall && wnBuilt.hall.userData.parts && wnBuilt.hall.userData.parts.stands, p = new THREE.Vector3(); let best = null, bd = 1.2; if (!mesh || !S) return null;
      const g = wnBuilt.hall.position, near = Math.sign(keloGroup.position.x - mesh.position.x);
      mesh.traverse(o => { if (!/^vglb:wheel_/.test(o.name)) return; new THREE.Box3().setFromObject(o).getCenter(p); if (Math.abs(p.x - mesh.position.x) > 0.3 && Math.sign(p.x - mesh.position.x) !== near) return; const d = Math.min(...S.map(q => Math.abs(q.position.z + g.z - p.z))); if (d > bd) { bd = d; best = o; } });
      return best;
    }
function hallLugPoint(w = hallWheelNear()) {
      if (!w) return null;
      const b = new THREE.Box3().setFromObject(w), c = b.getCenter(new THREE.Vector3()), k = keloGroup.position, thin = wnTrip.vehicle || b.max.x - b.min.x < b.max.z - b.min.z ? 'x' : 'z' /* (a vehicle in here stands along z; a truck's two wheels are one part with their axle, wider than high) */, s = Math.sign(k[thin] - c[thin]) || 1, from = c.clone(); from.y += 0.1; from[thin] = c[thin] + s * ((b.max[thin] - b.min[thin]) / 2 + 0.4);
      const d = new THREE.Vector3(); d[thin] = -s; const h = new THREE.Raycaster(from, d, 0, 2).intersectObject(w, true).find(q => q.object.visible); return h ? h.point.clone() : null;
    }
// The hood of a truck, opened: the body is one piece, so its flat hood gets a panel in the body's own paint, hinged at the
// windshield, and the dark engine bay it uncovers. Measured on the model (in the mesh's own space, its nose toward -x or +x)
function hallHoodSpec(mesh) {
      if (mesh.userData.hoodSpec !== undefined) return mesh.userData.hoodSpec;
      let paint = null, body = null;
      mesh.traverse(o => { if (!paint && o.isMesh && /^body_paint/.test(o.name)) { paint = o.material; body = o; } });
      if (!body) return null;   // (not loaded yet, or no body of one paint: no hood drawn open)
      mesh.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(), F = new THREE.Vector3(0, 0, -1), q = mesh.getWorldQuaternion(new THREE.Quaternion()).invert(), nose = F.applyQuaternion(q).x >= 0 ? 1 : -1;
      const top = x => { const o = mesh.localToWorld(new THREE.Vector3(x, 6, 0.3)); ray.set(o, new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(body, false)[0]; return h ? mesh.worldToLocal(h.point.clone()).y : null; };
      // (from the nose back: the flat stretch before the windshield; it slopes a little)
      let x0 = null, x1 = null, y0 = 0, y1 = 0;
      for (let d = 5; d > 0; d -= 0.05) {
        const h = top(nose * d), n = top(nose * (d - 0.05));
        if (h !== null && h > 1.2 && n !== null && Math.abs(n - h) < 0.02) { if (x0 === null) { x0 = d; y0 = h; } x1 = d - 0.05; y1 = n; } else if (x0 !== null) { if (x0 - x1 > 0.8) break; x0 = null; }
      }
      return (mesh.userData.hoodSpec = x0 !== null && x0 - x1 > 0.8 ? { nose, x0, x1, y0, y: y1, a: Math.atan2(y1 - y0, x0 - x1), w: 2.3, paint } : null);
    }
function hallHood(mesh, k) {
      const S = hallHoodSpec(mesh);
      if (!S) return;
      let h = mesh.userData.hood;
      if (!h) {
        const L = S.x0 - S.x1, g = new THREE.Group(), lid = new THREE.Group();
        const bay = mmBox(g, L, 0.004, S.w, 'black', S.nose * (S.x0 + S.x1) / 2, (S.y + S.y0) / 2 + 0.004, 0);
        bay.rotation.z = -S.nose * S.a;
        lid.position.set(S.nose * S.x1, S.y + 0.012, 0);
        const panel = mmBox(lid, L, 0.03, S.w, 'steel', S.nose * L / 2, 0, 0);
        panel.material = S.paint;
        g.add(lid); mesh.add(g);
        h = mesh.userData.hood = { g, lid, bay, nose: S.nose, a: S.a };
      }
      h.g.visible = k > 0.001;
      h.lid.rotation.z = h.nose * (1.15 * k - h.a);
    }
// On the engine bay, a hand's reach in from the fender he stands at
function hallHoodPoint(mesh) {
      const S = mesh && hallHoodSpec(mesh);
      if (!S) return null;
      const z = mesh.worldToLocal(keloGroup.position.clone()).z < 0 ? -1.05 : 1.05;
      return mesh.localToWorld(new THREE.Vector3(S.nose * (S.x1 + (S.x0 - S.x1) * 0.45), S.y + 0.06, z));
    }
async function hallHoodTo(ctx, k1) {
      const mesh = () => vehicleMeshes[wnTrip.vehicle.id], k0 = wnTrip.hoodK || 0;
      if (!mesh() || !hallHoodSpec(mesh()) || Math.abs(k1 - k0) < 0.01) return;
      const S = hallHoodSpec(mesh());
      // (by its side edge, half way along: up with it as far as his arms go)
      const edge = () => { const h = mesh().userData.hood, L = S.x0 - S.x1; const z = mesh().worldToLocal(keloGroup.position.clone()).z < 0 ? -1.12 : 1.12; if (!h) return mesh().localToWorld(new THREE.Vector3(S.nose * (S.x1 + L * 0.45), S.y, z)); h.lid.updateMatrixWorld(true); return h.lid.localToWorld(new THREE.Vector3(S.nose * L * 0.45, 0, z)); };
      await garageStep(ctx, Object.assign(() => { const p = edge(), top = indoorTrip.pos.y + KELO_SHOULDER.y + 0.3; if (p.y > top) p.y = top; p.side = true; return p; }, { still: true }), k1 ? 'Opening the hood' : 'Shutting the hood', 1600, k => { wnTrip.hoodK = Math.max(0.0011, k0 + (k1 - k0) * k * k * (3 - 2 * k)); hallHood(mesh(), wnTrip.hoodK); });
      wnTrip.hoodK = k1; hallHood(mesh(), k1);
    }

// --- His hands on the work ------------------------------------------------------------------------------
// One step of a job with both hands on a point (point() in the world, read every frame): he steps up to it, squats or
// leans to it, and his hands work round it. Without a point: the step as it is.
// What he works at the side of: how far out it comes at the height of his head (x) and before his knees (low), so that he squats to it and does not lean over it
// (js/oilchange.js oilRoom: his head was 13 cm in the excavator's track all through its brakes). From where he stands toward the lift's middle,
// from either side of it (s: 1 looking along +x, -1 along -x; x and low are s times the hall's own x: at the pickup's far side nothing was asked, his head was 12 cm in its fender)
let garageWall = null;
function garageWallAt(pos) {
      const v = garageTripVehicle(), m = v && vehicleMeshes[v.id], G = wnBuilt.hall && wnBuilt.hall.position; if (!m || !G || typeof oilRay !== 'function') return null;
      const s = pos.x <= m.position.x ? 1 : -1, side = (y0, y1) => { let x = Infinity; for (const a of [-0.4, 0, 0.4]) for (let y = y0; y < y1; y += 0.2) { const h = oilRay(m, new THREE.Vector3(pos.x - 0.3 * s, pos.y + y, pos.z + a), new THREE.Vector3(s, 0, 0), 3); if (h) x = Math.min(x, s * (h.point.x - G.x)); } return x; };
      // (and what stands out from it edge on, between two of those looks: the plate of the steps before a truck's tank, 13 cm in his head. Along the side, past his head)
      const edge = x => { for (const d of [0.4, 0.3, 0.2, 0.1]) for (const y of [1.3, 1.5, 1.75, 2]) if (oilRay(m, new THREE.Vector3(s * (x - d) + G.x, pos.y + y, pos.z - 0.45), new THREE.Vector3(0, 0, 1), 0.9)) return x - d - 0.05; return x; }, x0 = side(1.25, 2.7);
      return { s, z: pos.z - G.z, x: (x0 < Infinity ? edge(x0) : x0) - 0.12, low: side(0.3, 1.2) };   // (0.12: he looks down at his hands, that takes his forehead further forward than js/oilchange.js OIL_HEAD_FRONT has it)
    }
// The same whichever way he looks (the back of a track, an excavator's house over it): how far before him toward p something comes at the height of his head and before his knees
function garageAhead(p) {
      const v = garageTripVehicle(), m = v && vehicleMeshes[v.id], k = indoorTrip.pos; if (!m || !p || !k || typeof oilRay !== 'function') return null;
      const a = Math.atan2(p.x - k.x, p.z - k.z), d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), look = (y0, y1) => { let n = Infinity; for (const b of [-0.35, 0, 0.35]) for (let y = y0; y < y1; y += 0.2) { const h = oilRay(m, new THREE.Vector3(k.x + d.z * b, k.y + y, k.z - d.x * b), d, 3); if (h) n = Math.min(n, h.distance); } return n; };
      return { from: { x: k.x, z: k.z }, d, ahead: look(1.25, 2.7) - 0.06, low: look(0.3, 1.2) };
    }
async function garageStep(ctx, point, title, ms, anim = null, speech = null) {
      const p = typeof point === 'function' ? point() : null;
      if (!p || typeof wshHands !== 'function' || !indoorTrip.active) return machineStep(ctx, title, ms, anim, speech);
      if (!point.still) await garageStepTo(ctx, p);
      const G = ctx.site.group.position, pos = indoorTrip.pos;
      ctx.face(p.x - G.x, p.z - G.z);
      garageWall = p.side ? garageWallAt(pos) : point.ahead ? garageAhead(p) : null;
      // (what comes out over it at the height of his head, an excavator's house over its track: a little back from that)
      if (garageWall && !point.still && garageWall.x < Infinity) { const s = garageWall.s, x = s * (pos.x - G.x), room = garageWall.x - x; if (room < 0.68 && room > -0.4) { try { await ctx.walk(s * (garageWall.x - 0.68), pos.z - G.z); } catch (e) { /* (no room behind him) */ } ctx.face(p.x - G.x, p.z - G.z); } }
      const pose = () => { const q = point() || p; reachPose(q.y - pos.y, Math.hypot(q.x - pos.x, q.z - pos.z)); };
      const ran = keloClock(), l = new THREE.Vector3(), r = new THREE.Vector3();
      // (something low or well out in front: he bends to it first, then his hands go out; sent at once they stopped 25-33 cm
      // short while he was still going down, BUG-122)
      indoorTrip.pose = pose;
      if (indoorTrip.pos.y + KELO_SHOULDER.y * 0.55 > p.y || Math.hypot(p.x - pos.x, p.z - pos.z) > 0.7) await ctx.wait(600);
      const free = wshHands(() => {
        const q = point() || p, t = ran() / 1000, f = indoorTrip.rotY, sx = Math.cos(f) * 0.13, sz = -Math.sin(f) * 0.13;
        l.set(q.x - sx, q.y + 0.03 * Math.sin(t * 3), q.z - sz); r.set(q.x + sx, q.y + 0.04 * Math.sin(t * 4 + 1), q.z + sz);
        return { l, r };
      });
      try {
        await machineStep({ ...ctx, work: () => { indoorTrip.pose = pose; } }, title, ms, anim, speech);
      } finally { free(); garageWall = null; indoorTrip.pose = null; indoorTrip.crouchTarget = 0; }
    }
// The near face of a machine at a height over the floor (units)
function garageNear(model, h = 1.7) {
      const b = new THREE.Box3().setFromObject(model), k = keloGroup.position;
      return b.clampPoint(new THREE.Vector3(k.x, wnBuilt.hall.position.y + HALL_FLOOR_Y + h, k.z), new THREE.Vector3());
    }
// A tool off its cart, carried to the vehicle, used there, and hung back
const GARAGE_NUT_STEP = 0.9, GARAGE_FACE_STEP = 0.66;   // (what stands as high as his face: further off than what lies on a table. The wrench was 8 cm in it on its stand)
async function garageWithTool(ctx, node, stand, face, title, ms, speech) {
      const st = machineStand(ctx.def), k = hallHere(ctx.site);
      if (Math.hypot(k.x - st.x, k.z - st.z) > 0.6) await ctx.walk(st.x, st.z);
      ctx.face(ctx.def.at.x, ctx.def.at.z);
      const got = node && await garageTake(node, node, ctx, { fist: GARAGE_WRENCH, step: GARAGE_FACE_STEP }), hl = new THREE.Vector3(), hr = new THREE.Vector3();
      // (it is in his fist and goes where his hand goes: his hands are held on the work only, never on the tool itself, which
      // then chased them and floated 40 cm off)
      await ctx.walk(stand.x, stand.z);
      const p = hallLugPoint() || garageCarSide();
      if (p) { await garageStepTo(ctx, p, null, GARAGE_NUT_STEP); await garageStepBack(ctx, p, GARAGE_NUT_STEP); }   // (at 0.55 the wrench was between his chin and the wheel, 8 cm in his head)
      ctx.face(face.x, face.z);
      // (the tool's nose on the wheel: his right hand a tool's length short of it, the left behind it)
      const free = got && p ? wshHands(() => garageWrenchHands(p, hl, hr, performance.now() / 1000)) : null;
      await machineStep({ ...ctx, work: () => { indoorTrip.pose = null; } }, title, ms, null, speech);
      if (free) free();
      if (got) { await ctx.walk(st.x, st.z); ctx.face(ctx.def.at.x, ctx.def.at.z); await garageSetDown(node, ctx, { step: GARAGE_FACE_STEP }); }
      await ctx.walk(stand.x, stand.z);
      ctx.face(face.x, face.z);
    }

// --- The engine hoist, rolled to the truck ---------------------------------------------------------------
// Parked by the front wall between bays 3 and 4; pushed down the gap between them, turned, and on toward the nose from the
// side, its legs under the bumper and its hook over the engine bay. He holds its mast; it goes as far as he walks.
const HOIST_GAP = 1.82;
const HOIST_WAY = [{ x: 8.1, z: 10.2, ry: Math.PI }, { x: 8.1, z: 1, ry: Math.PI }, { x: 8.1, z: 1, ry: 1.159 }, { x: 11.34, z: 2.41, ry: 1.159 }];
const HOIST_BOOM = { down: 0, bay: 0.126, up: 0.95 };   // the boom's angle: level, the engine resting in its bay, over the fenders
let hallHoistAt = 0;
function hallHoistSet(x, z, ry) {
      const d = WORKSHOP_MACHINES.hoist, m = hallMachineModel('hoist');
      Object.assign(d.at, { x, z, ry });
      d.stand = { x: x - Math.sin(ry) * HOIST_GAP, z: z - Math.cos(ry) * HOIST_GAP };
      if (m) { m.position.x = x; m.position.z = z; m.rotation.y = ry; }
    }
function hallHoistHands(m, pump = 0) {
      const ran = keloClock();
      return wshHands(() => ({ l: wshWorld(m, -0.08, 1.75, -1.03), r: wshWorld(m, 0.08, 1.5 + pump * 0.12 * Math.sin(ran() / 1000 * 7), -1.03) }));
    }
async function hallHoistGo(ctx, to) {
      const d = WORKSHOP_MACHINES.hoist, m = hallMachineModel('hoist');
      if (!m || !indoorTrip.active) return false;
      if (Math.hypot(hallHere(ctx.site).x - d.stand.x, hallHere(ctx.site).z - d.stand.z) > 0.05) { await ctx.walk(d.stand.x, d.stand.z); await tripWalk([ctx.world(d.stand.x, d.stand.z)]); }
      ctx.face(d.at.x, d.at.z);
      let follow = null;
      const grips = hallHoistHands(m), kept = keloReach.fn;
      const fn = () => { if (follow) follow(); return kept(); };
      setKeloReach(fn, 30 * 60000, { held: true });
      const iv = setInterval(() => { if (follow) follow(); }, 16);
      indoorTrip.faceFn = () => Math.atan2(d.at.x + ctx.site.group.position.x - indoorTrip.pos.x, d.at.z + ctx.site.group.position.z - indoorTrip.pos.z);
      try {
        await ctx.wait(500);
        while (hallHoistAt !== to && indoorTrip.active) {
          const next = hallHoistAt + Math.sign(to - hallHoistAt), W = HOIST_WAY[next], pts = [];
          if (Math.hypot(W.x - d.at.x, W.z - d.at.z) > 0.02) {
            const ry = d.at.ry, fx = Math.sin(ry), fz = Math.cos(ry);
            indoorTrip.back = (W.x - d.at.x) * fx + (W.z - d.at.z) * fz < 0;
            follow = () => { const k = hallHere(ctx.site); hallHoistSet(k.x + fx * HOIST_GAP, k.z + fz * HOIST_GAP, ry); };
            pts.push({ x: W.x - fx * HOIST_GAP, z: W.z - fz * HOIST_GAP });
          } else {
            const c = { x: d.at.x, z: d.at.z }, r0 = d.at.ry, da = Math.atan2(Math.sin(W.ry - r0), Math.cos(W.ry - r0)), n = Math.ceil(Math.abs(da) / 0.1);
            indoorTrip.back = false;
            follow = () => { const k = hallHere(ctx.site); hallHoistSet(c.x, c.z, Math.atan2(c.x - k.x, c.z - k.z)); };
            for (let i = 1; i <= n; i++) { const f = r0 + da * i / n; pts.push({ x: c.x - Math.sin(f) * HOIST_GAP, z: c.z - Math.cos(f) * HOIST_GAP }); }
          }
          await tripWalk(pts.map(p => ctx.world(p.x, p.z)), 1.8);
          if (!indoorTrip.active) return false;
          follow(); follow = null;
          hallHoistSet(W.x, W.z, W.ry);
          hallHoistAt = next;
        }
      } finally { clearInterval(iv); clearKeloReach(fn); grips(); indoorTrip.faceFn = null; indoorTrip.back = false; }
      return true;
    }
// The boom pumped up, or let down on its valve, his hands at the jack
async function hallHoistBoom(ctx, a1, title, ms, speech = null) {
      const m = hallMachineModel('hoist'), u = m.userData, a0 = u.boomA || 0;
      const free = hallHoistHands(m, a1 > a0 ? 1 : 0);
      try {
        await machineStep({ ...ctx, work: () => { indoorTrip.pose = null; } }, title, ms, k => hallHoistPose(u, a0 + (a1 - a0) * k * k * (3 - 2 * k)), speech);
      } finally { free(); }
      hallHoistPose(u, a1);
    }
function hallHoistPose(u, a) { u.boomA = a; u.boom.rotation.x = -a; if (u.unit) u.hook.rotation.x = a; else u.hook.position.y = 1.6 * Math.sin(a); }

// --- The visit ----------------------------------------------------------------------------------------
// plan.vehicle: driven in, worked on, driven out and home. A machine left running (plan.leave) leaves the vehicle on
// its lowered lift; he walks back in for the rest of the job and drives it home then (v.hallStay: its home spot).
function hallJobVehicle(plan) {
      const j = typeof wsCycleRun !== 'undefined' && wsCycleRun && wsCycleRun.key === 'garage' ? wsCycleRun.job : null;
      const v = plan.vehicle || (j && j.vehicle);
      return v ? (state.vehicles || []).find(x => x.id === v.id) || null : null;
    }
async function runGarageHallVisit(plan) {
      buildGarageHall3D();
      hallMachinesBuild();
      oilStillOff();
      const site = garageHallSite(), v = hallJobVehicle(plan);
      if (!site || !keloGroup || typeof indoorTrip === 'undefined') return false;
      const service = v && wsCycleRun && wsCycleRun.job ? wsCycleRun.job.service : null;
      const lift = v ? garageLiftFor(v, service) : null, spot = lift && hallLiftSpot(lift);
      const bay = garageHallBays().find(b => b.key === (lift === 'columns' || lift === 'floor' ? 'g2' : lift === 'stand' ? 'g3' : 'g4'));
      const nm = v ? plainItem(v.name).toLowerCase() : '', stay = v && v.hallStay;
      const at = spot && hallToWorld(spot.x, spot.z), out = siteToWorld(site, site.outside.x, site.outside.z, 0);
      const home = v ? stay || { x: v.x, z: v.z, rotY: v.rotY || 0 } : null, results = [];
      let inHall = Boolean(stay), left = false, onFoot = false, way = null;
      if (lift === 'columns') hallColumnsRoll(stay ? 1 : 0);   // (a job gone on with: they are at its wheels)
      try {
        if (v && !stay) {
          const L = vehicleSizeOf(v);
          way = await hallDriveUp(v, bay, `Driving the ${nm} to the garage hall`);
          if (!way) return false;
          Object.assign(wnTrip, { active: true, vehicle: v, lift: null, liftH: 0, size: L });
          wnShowInsides(true);
          if (!(await wnBoard(v))) return false;
          inHall = true;
          if (lift === 'floor') await trackPoseGo(v, 'travel');   // (boom down under the door, bucket off the ground)
          state.moodTitle = `Driving the ${nm} ${lift === 'floor' ? 'into bay 2' : lift === 'stand' ? 'to the repair stand' : `onto the ${lift === 'lift2' ? 'two-post' : lift === 'lift4' ? 'four-post' : 'column'} lift`}`;
          // (something stands in its way that does not go: backed out again and taken home, no work is done on it out there)
          // (not first to the very spot it was to stop on: a hand's breadth beside that it turned round on its place, 1.9 rad, to drive there, and into the excavator)
          const on = [{ x: bay.x, z: way.at.z }, way.door, at].filter((q, i) => i || Math.hypot(q.x - state.botPos.x, q.z - state.botPos.z) > 1.5);
          if ((await wnDriveAlong(v, on, 7000, way.back)) === false) {
            const said = state.speechBubble;
            await wnDriveAlong(v, [{ x: bay.x, z: way.at.z }], 5000, !way.back);
            await wnPark(v);
            inHall = false;
            Object.assign(wnTrip, { active: false, vehicle: null });
            await driveVehicle(v, { x: home.x, z: home.z }, `Driving the ${nm} home`);
            state.speechBubble = said;
            return false;
          }
          state.botRotY = Math.PI;
          if (lift === 'floor') { state.moodTitle = v.kind === 'excavator' ? 'Bucket down on the floor' : 'Blade down on the floor'; await trackPoseGo(v, 'ground'); }
          await wnPark(v);
          v.hallStay = home;   // (saved with it: a game loaded again in mid job finds it on its lift, and he walks in to finish)
        } else {
          if (Math.hypot(state.botPos.x - out.x, state.botPos.z - out.z) > 14 && typeof travelTo === 'function') await travelTo({ x: out.x, z: out.z }, 'Heading to the garage hall');
          if (state.riding) { const rv = state.vehicles.find(x => x.id === state.riding); if (rv) await wnPark(rv); }
          state.targetPos = { x: out.x, z: out.z };
          await wnWaitWhileWalking(out);
          if (Math.hypot(state.botPos.x - out.x, state.botPos.z - out.z) > 3.5) return false;
          Object.assign(wnTrip, { active: true, vehicle: v, liftH: 0, size: v ? vehicleSizeOf(v) : null });
          wnShowInsides(true);
        }
        wnTrip.lift = lift;
        const p0 = { x: state.botPos.x, y: v && !stay ? WORKSHOP_PAD_Y + HALL_FLOOR_Y : getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z };
        Object.assign(indoorTrip, { active: true, site, pos: p0, rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0 });
        hallTrip.active = true; onFoot = true;
        if (!v || stay) await tripWalk([out, ...site.walkIn.map(p => siteToWorld(site, p.x, p.z, p.y))]);
        const n = Math.max(plan.stepCount || plan.stops.length, ...plan.stops.map(s => (Number.isFinite(s.origIdx) ? s.origIdx : 0) + 1));   // (a job gone on with has only its last stops)
        for (const stop of plan.stops) {
          if (plan.leave && plan.leave()) break;
          const def = WORKSHOP_MACHINES[stop.key], idx = Number.isFinite(stop.origIdx) ? stop.origIdx : plan.stops.indexOf(stop);
          workshopTrip.stop = { key: stop.key || null, i: idx, origIdx: stop.origIdx, n, t0: performance.now() };
          const stand = stop.stand || (def && def.at ? machineStand(def) : null);
          if (stand) {
            try { await hallWalkInside(site, hallHere(site), stand); }
            catch (e) { console.warn('garage hall walk', e.message); state.speechBubble = "Something is in the way and I can't get through to it."; results.push(false); break; }
          }
          const model = def && def.at ? hallMachineModel(def.key) : null;
          if (model) tripFace(siteToWorld(site, def.at.x, def.at.z, 0));
          const focusFn = typeof machineFocusFn === 'function' ? machineFocusFn(model) : null, reachFn = typeof setKeloReach === 'function' ? wsControlReach(model) : null;
          if (focusFn) setKeloFocus(focusFn);
          if (reachFn) setKeloReach(reachFn);
          try {
            results.push(await stop.act(hallContext(site, def, model, stop)));
            if (n > 1 && state.moodTitle && !/^\[Step \d+/.test(state.moodTitle)) state.moodTitle = `[Step ${idx + 1}/${n}] ${state.moodTitle}`.slice(0, 80);
          } catch (e) { console.warn('garage hall stop', e); results.push(false); }
          finally { if (focusFn) clearKeloFocus(focusFn); if (reachFn) clearKeloReach(reachFn); }
          indoorTrip.pose = null; indoorTrip.crouchTarget = 0;
          if (results[results.length - 1] === false) break;
        }
        left = Boolean(plan.leave && plan.leave());
        if (v && service && !left && results.length && results.every(r => r !== false)) { v.hallDone = service; garagePartsNew(v, service); if (typeof maintAfterService === 'function') maintAfterService(v, service); savePersistentBrainState(); }
        // (never left up in the air: down before he goes, whatever stopped the job)
        if (v && wnTrip.liftH > 0.01) await hallLiftTo({ animate: (ms, fn) => wsAnimate(ms, fn) }, 0, 2200);
        // A machine runs by itself: the vehicle stays on the lift, he walks out and comes back for it
        if (v && left) { v.hallStay = home; await hallWalkOut(site); }
        else if (v) {
          const b = boardingSpot(v), to = { x: b.x - GARAGE_HALL.x, z: b.z - GARAGE_HALL.z };
          await hallWalkInside(site, hallHere(site), to).catch(e => console.warn('garage hall to the cab', e.message));
        } else await hallWalkOut(site);
      } catch (e) { console.warn('garage hall visit', e); }
      finally {
        if (onFoot) {
          const hold = indoorTrip.resolve, p = indoorTrip.pos;
          Object.assign(indoorTrip, { path: null, resolve: null, active: false, site: null, pose: null, crouch: 0 });
          if (hold) hold();
          if (typeof clearKeloReach === 'function') clearKeloReach();
          state.basementDepth = 0;
          state.botPos = { x: p.x, z: p.z }; state.targetPos = { ...state.botPos };
          if (Number.isFinite(indoorTrip.rotY)) state.botRotY = indoorTrip.rotY;
        }
        hallTrip.active = false;
        workshopTrip.stop = null;
        if (v && inHall && !left) {
          // Back into the cab, out of the bay backwards, and home
          try {
            wnTrip.lift = null;
            if (hallColumnsIn()) await hallColumnsClear();   // (a job he broke off)
            if (state.riding === v.id || (await wnBoard(v)) || ((await keloWalkUpTo(v, 8000)) && (await wnBoard(v)))) {
              if (lift === 'floor') { if (service === 'hydraulics' && results.length && results.every(r => r !== false)) await trackBleed(v); await trackPoseGo(v, 'travel'); }
              const m = vehicleMeshes[v.id], L = m && vehicleSizeOf(v), len = L ? Math.max(L.x, L.z) : 0, G = GARAGE_HALL;
              // (out by the door it came in by; its nose is toward the back wall either way. After a reload: a long one, or one on tracks, by the back)
              const back = way ? way.back : Boolean(bay.back && (len > HALL_LONG || lift === 'floor'));
              state.moodTitle = back ? `Driving the ${nm} out through the back door` : `Reversing the ${nm} out of the bay`;
              await wnDriveAlong(v, back ? [{ x: bay.x, z: G.z - G.d / 2 - 1 }, { x: bay.x, z: G.z - G.d / 2 - HALL_BACK_GAP - len / 2 }] : [{ x: bay.x, z: G.z + G.d / 2 + 1 }, { x: bay.x, z: bay.front.z + Math.max(0, len / 2 - 4) }], 7000, !back);
              if (lift === 'floor') await trackPoseGo(v, 'work');
              else if (service === 'hydraulics' && results.length && results.every(r => r !== false)) await trackBleed(v);   // (on the yard: under the hall's roof its box has no room)
              if (!back) await hallTurnOut(v, home);
              await wnPark(v);
              delete v.hallStay;
            } else { v.hallStay = home; keloCantReach(v); }
          } catch (e) { console.warn('garage hall drive out', e); }
        }
        oilEnd(); trackEnd();
        wnTrip.implement = null;
        if (v && vehicleMeshes[v.id]) { wnTrip.wheelOff = null; hallVehicleParts(vehicleMeshes[v.id]); }
        Object.assign(wnTrip, { active: false, vehicle: null, trailer: null, lift: null, liftH: 0, size: null, hoodK: left ? wnTrip.hoodK : 0, wheelOff: null });
        wnShowInsides(false);
      }
      if (v && inHall && !left && !v.hallStay && Math.hypot(v.x - home.x, v.z - home.z) > 3) {
        try { await driveVehicle(v, { x: home.x, z: home.z }, `Driving the ${nm} home`); } catch (e) { console.warn(e); }
      }
      return results;
    }
// Backed out of the bay with his way right behind him, on the yard: he goes on backing round a quarter circle, so the nose
// points along the yard and he drives off forward (turning round between the doors and the fence gave up, 25 units from home)
const HALL_TURN_R = 7;
async function hallTurnOut(v, home) {
      const a = { ...state.botPos }, d = Math.hypot(home.x - a.x, home.z - a.z);
      if (!(home.z - a.z > Math.abs(home.x - a.x)) || d > 40 || d < 3) return false;
      const at = (t, q) => ({ x: a.x + t * HALL_TURN_R * (1 - Math.cos(q)), z: a.z + HALL_TURN_R * Math.sin(q) });
      const s = Math.sign(home.x - a.x) || 1, clear = t => !(typeof smFree === 'function' && smFree(v, [0.2, 0.4, 0.6, 0.8, 1].map(k => ({ ...at(t, k * Math.PI / 2), rotY: Math.PI / 2 + t * k * Math.PI / 2 }))));
      const t = [-s, s].find(clear);
      if (!t) return false;
      const gate = typeof smGate === 'function' ? smGate(v) : null, turn = k => {
        const q = Math.PI / 2 * k * k * (3 - 2 * k);
        state.botPos = at(t, q); state.targetPos = { ...state.botPos };
        state.botRotY = Math.PI + t * q;
      };
      if (gate) await wsDoorGatedAnimate(5000, turn, gate, () => !gate.over()); else await wnAnimate(5000, turn);
      return true;
    }
async function hallWalkOut(site) {
      const hub = site.walkIn[site.walkIn.length - 1], out = siteToWorld(site, site.outside.x, site.outside.z, 0);
      out.y = getIslandGroundHeight(out.x, out.z);
      await hallWalkInside(site, hallHere(site), { x: hub.x, z: hub.z });
      // (straight out, or past what stands before the door, on either side of it: the bicycle he came on stood there, and he waited a minute behind it)
      const by = (x, z, y = null) => { const p = siteToWorld(site, x, z, y || 0); if (y === null) p.y = getIslandGroundHeight(p.x, p.z); return p; }, [far, near] = site.walkIn;
      await wayTry([0, -1.7, 1.7], s => tripWalk(s ? [by(near.x + s, near.z, near.y), by(near.x + s, far.z, far.y), by(near.x + s * 1.3, site.outside.z + 0.8)] : [by(near.x, near.z, near.y), by(far.x, far.z, far.y), out]));
    }

// A vehicle left on its lift by an unfinished job is not taken for a drive (he finishes the job first)
if (typeof driveVehicle === 'function') {
  const hallBaseDrive = driveVehicle;
  driveVehicle = async function (v, ...a) {
      if (v && v.hallStay && !(wnTrip.active && wnTrip.vehicle === v)) {
        state.speechBubble = `The ${plainItem(v.name).toLowerCase()} is still in the garage hall. I'll finish the job on it first.`;
        return false;
      }
      return hallBaseDrive(v, ...a);
    };
}

// --- Old saves ----------------------------------------------------------------------------------------
// The garage was on Workshop floor 2: a vehicle saved inside the Workshop's shop comes out on the north yard in front
// of the hall, and a garage job under way goes on at the hall's machines (same step, same time done). A vehicle left
// on the lift whose job is gone is parked out on the yard too.
function garageMigrateSave() {
      const S = WORKSHOP_SITE, w = typeof workshopState === 'function' ? workshopState() : null, cycles = w && Array.isArray(w.cycles) ? w.cycles : [], jobs = w && w.going ? [w.going, ...cycles] : cycles;   // (jobs: with the one cut off before its long step)
      const taken = [];
      let moved = 0;
      const yard = v => {
        const slots = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ x: GARAGE_HALL.x + GARAGE_HALL_BAYS[3 - i % 4].x, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 9 + 10 * Math.floor(i / 4) }));
        const s = slots.find(p => !taken.includes(p) && !(state.vehicles || []).some(o => o !== v && Math.hypot(o.x - p.x, o.z - p.z) < 5)) || slots[0];
        const nu = { x: s.x, z: s.z, rotY: Math.PI / 2 };
        slots.forEach(p => { if (p === s) taken.push(p); });
        Object.assign(v, nu); moved++;
      };
      (state.vehicles || []).forEach(v => {
        if (!Number.isFinite(v.x) || !Number.isFinite(v.z)) return;
        const job = jobs.some(c => c.key === 'garage' && c.job && c.job.vehicle && c.job.vehicle.id === v.id);
        if (!job && v.engineOut) delete v.engineOut;
        // (a tracked machine left on the column lifts by an older build: its place is on the floor of bay 2)
        if (v.hallStay && job && OIL_FLOOR_KINDS.has(v.kind)) { const s = hallLiftSpot('floor'), p = hallToWorld(s.x, s.z); v.x = p.x; v.z = p.z; }
        // (left on the column lifts when they stood in bay 3: they are in bay 2 now, and so is it)
        const at3 = GARAGE_HALL.x + GARAGE_HALL_BAYS[2].x, at2 = hallToWorld(HALL_LIFT_BAY.x, 1.2);
        if (v.hallStay && job && Math.abs(v.x - at3) < 2 && Math.abs(v.z - GARAGE_HALL.z) < GARAGE_HALL.d / 2 && !(state.vehicles || []).some(o => o !== v && Math.hypot(o.x - at2.x, o.z - at2.z) < 5)) { v.x = at2.x; v.z = at2.z; }
        // (a bicycle left on a car's lift by an older build: it is by its stand now, and the job begins again there, js/bikestand.js)
        if (v.hallStay && job && bikeStandTakes(v)) bikeStandMigrate(v, jobs.filter(c => c.key === 'garage' && c.job && c.job.vehicle && c.job.vehicle.id === v.id));
        if (v.hallStay && !job) { delete v.hallStay; yard(v); }
        else if (Math.abs(v.x - S.x) < S.w / 2 && Math.abs(v.z - S.z) < S.d / 2) yard(v);
        // (left standing inside the hall by a visit a reload cut off: a job starts from the yard; v.hallWork keeps what was done)
        else if (!v.hallStay && Math.abs(v.x - GARAGE_HALL.x) < GARAGE_HALL.w / 2 && Math.abs(v.z - GARAGE_HALL.z) < GARAGE_HALL.d / 2) yard(v);
      });
      cycles.forEach(c => {
        if (c.key !== 'garage') return;
        c.floor = 1;
        const v = c.job && c.job.vehicle, svc = c.job && c.job.service;
        if (c.stopKey === 'migtig') c.stopKey = 'hallmig';
        else if (v && OIL_FLOOR_KINDS.has(v.kind) && /^(tirechanger|brakelathe)$/.test(c.stopKey)) c.stopKey = 'garage';
        else if (c.stopKey === 'lift2' && v && /^(oil|hydraulics|battery|body)$/.test(svc)) c.stopKey = 'lift4';
      });
      return moved;
    }
// (called once the save is loaded: js/main.js)

// Their Blender materials as the Workshop's finishes (js/machinemodels.js mmMat)
if (typeof WOOD_GLB_MATS !== 'undefined') Object.assign(WOOD_GLB_MATS, { shop_blue: 'blue', shop_red: 'red', shop_grey: 'grey', shop_dark: 'dark', shop_yellow: 'yellow', chrome: 'groundSteel', rubber: 'tire', screen: 'screen' });
// The models load with the page; footprints, posts and stands come from the loaded models
if (typeof window !== 'undefined' && typeof document !== 'undefined') garageHallMachineKeys().forEach(def => {
  if (!def.file) return;
  garageGlb(def.file).promise.then(scene => { if (scene) { hallDefFromModel(def, scene); hallModelLoaded(def.key); } });
});
function hallDefFromModel(def, scene) {
      def.size = garageGlbSize(scene);
      const st = scene.getObjectByName('mark_stand'), a = def.at.ry || 0, posts = [];
      if (st) { const x = st.position.x * WOOD_U, z = st.position.z * WOOD_U; def.stand = { x: def.at.x + x * Math.cos(a) + z * Math.sin(a), z: def.at.z - x * Math.sin(a) + z * Math.cos(a) }; }
      scene.traverse(o => {
        if (!/^post_\d/.test(o.name) || (o.parent && /^post_\d/.test(o.parent.name))) return;
        const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
        posts.push({ x: c.x * WOOD_U, z: c.z * WOOD_U, r: Math.max(s.x, s.z) / 2 * WOOD_U + 0.2 });
      });
      if (posts.length) def.posts = posts;
    }
