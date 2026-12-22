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
      return dx > 0 || dz >= HALL_RAMP ? 0 : HALL_FLOOR_Y * (dz <= 0 ? 1 : 1 - dz / HALL_RAMP);
    }
if (typeof getIslandGroundHeight === 'function') {
  const hallBaseGround = getIslandGroundHeight;
  getIslandGroundHeight = function (x, z) { const rise = hallFloorRise(x, z), y = hallBaseGround(x, z); return rise > 0 ? Math.max(y, WORKSHOP_PAD_Y + rise) : y; };
}
function hallRampsDraw() {
      const g = wnBuilt.hall, G = GARAGE_HALL, a = Math.atan2(HALL_FLOOR_Y, HALL_RAMP);
      if (!g || g.userData.ramps) return;
      g.userData.ramps = mmGroup(g, 0, 0, 0);
      const ramp = (x, s) => { const r = mmBox(g.userData.ramps, G.door.w - 0.2, 0.02, HALL_RAMP / Math.cos(a), 'steel', x, 0, 0); r.position.set(x, HALL_FLOOR_Y / 2 - 0.01, s * (G.d / 2 + HALL_RAMP / 2)); r.rotation.x = s * a; };
      GARAGE_HALL_BAYS.forEach(b => { ramp(b.x, 1); if (b.back) ramp(b.x, -1); });
    }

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
function hallMachinesBuild() { hallRampsDraw(); garageHallMachineKeys().forEach(d => hallMachineModel(d.key)); }

// What stands in the hall, as walk circles (hall-local): the machines' own footprints. A lift is its posts, the
// floor between them is where the vehicle and he go.
function hallMachineCircles(def) {
      if (!def.posts) return machineCircles(def);
      const a = def.at.ry || 0;
      return def.posts.map(p => ({ x: def.at.x + p.x * Math.cos(a) + p.z * Math.sin(a), z: def.at.z - p.x * Math.sin(a) + p.z * Math.cos(a), r: p.r }));
    }
const HALL_COLUMNS = [[-2.3, -3.6], [2.3, -3.6], [-2.3, 3.6], [2.3, 3.6]];
function hallFixedCircles() {
      const lift = GARAGE_HALL_BAYS[2], pit = GARAGE_HALL_BAYS[1], backZ = -GARAGE_HALL.d / 2 + 0.9;
      return [...HALL_COLUMNS.map(([dx, dz]) => ({ x: lift.x + dx + Math.sign(dx) * 0.45, z: dz, r: 0.45 })),
        { x: pit.x, z: -5.3, r: 0.6 }, { x: pit.x + 2.4, z: 3.2, r: 0.45 }, { x: lift.x - 3.2, z: -5.2, r: 0.4 },
        ...[-5.5, -4, -2.5].map(x => ({ x, z: backZ, r: 0.6 })), ...HALL_CABINETS.map(c => ({ x: c[0], z: backZ, r: 0.55 })),
        { x: 10, z: backZ - 0.2, r: 0.6 }, { x: 11, z: backZ - 0.2, r: 0.6 }, { x: -14.3, z: 8.5, r: 0.45 }, { x: -14.3, z: 9.4, r: 0.45 }];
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
        obstacles: () => [...garageHallMachineKeys().flatMap(hallMachineCircles), ...hallFixedCircles(), ...hallVehicleCircles()],
        levels: () => 0, camDist: 13, cutFlat: 8
      };
    }
// The vehicle in the bay, while it is low enough to be in his way
function hallVehicleCircles() {
      const v = wnTrip.vehicle, m = v && vehicleMeshes[v.id], s = v && wnTrip.size;
      if (!m || !s || (wnTrip.liftH || 0) > 1.5) return [];
      const r = Math.min(s.x, s.z) / 2 + 0.1, L = Math.max(s.x, s.z), n = Math.max(2, Math.ceil(L / r)), out = [];
      for (let i = 0; i < n; i++) out.push({ x: m.position.x - GARAGE_HALL.x, z: m.position.z - GARAGE_HALL.z - L / 2 + r + i * (L - 2 * r) / (n - 1), r });
      return out;
    }

async function hallWalkInside(site, from, to) {
      const route = routeInsideOrNull(site, from, to);
      if (!route) throw new Error('no clear route inside the garage hall');
      return tripWalk(route.map(p => siteToWorld(site, p.x, p.z, HALL_FLOOR_Y)));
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
      const s = vehicleSizeOf(v);
      if (HALL_HEAVY_KINDS.has(v.kind) || (s && (Math.min(s.x, s.z) > 3.9 || Math.max(s.x, s.z) > 10))) return 'columns';
      return /^(tires|brakes|engine)$/.test(service) ? 'lift2' : 'lift4';
    }
// Where the vehicle stands for it (hall-local), and the bay's door it comes in by
function hallLiftSpot(lift) {
      const d = lift === 'columns' ? null : WORKSHOP_MACHINES[lift];
      return d && d.at ? { x: d.at.x, z: d.at.z } : { x: GARAGE_HALL_BAYS[2].x, z: 1.2 };
    }
// Raise the lift he uses (and the vehicle on it) to h over the floor
async function hallLiftTo(ctx, h, ms = 2500) {
      const v = wnTrip.vehicle, from = wnTrip.liftH || 0;
      if (Math.abs(from - h) < 0.01) return;
      const m = wnTrip.lift === 'columns' ? null : hallMachineModel(wnTrip.lift);
      const parts = m ? m.userData.carriages || m.userData.runways : wnBuilt.hall.userData.parts.columns;
      await ctx.animate(ms, k => {
        const y = from + (h - from) * k * k * (3 - 2 * k);
        (Array.isArray(parts) ? parts : [parts]).forEach(p => garageMove(p, 'y', y / (m && m.userData.unit || 1)));
        wnTrip.liftH = y;
        // (looked up each frame: the vehicles are drawn anew now and then, js/vehicles.js renderVehicles3D)
        const mesh = v && vehicleMeshes[v.id];
        if (mesh) hallHoldVehicle(mesh, y);
      });
      wnTrip.liftH = h;
    }
// (held where it is on the lift when something re-places the parked vehicles, renderVehicles3D)
function hallHoldVehicle(mesh, y) { mesh.position.y = WORKSHOP_PAD_Y + HALL_FLOOR_Y + y; }
if (typeof renderVehicles3D === 'function') {
  const hallBaseRenderVehicles = renderVehicles3D;
  renderVehicles3D = function () {
    hallBaseRenderVehicles();
    const v = wnTrip.active && wnTrip.lift && wnTrip.vehicle, mesh = v && vehicleMeshes[v.id];
    if (mesh && state.riding !== v.id) hallHoldVehicle(mesh, wnTrip.liftH || 0);
  };
}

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
      const site = garageHallSite(), v = hallJobVehicle(plan);
      if (!site || !keloGroup || typeof indoorTrip === 'undefined') return false;
      const service = v && wsCycleRun && wsCycleRun.job ? wsCycleRun.job.service : null;
      const lift = v ? garageLiftFor(v, service) : null, spot = lift && hallLiftSpot(lift);
      const bay = garageHallBays().find(b => b.key === (lift === 'columns' ? 'g3' : 'g4'));
      const nm = v ? plainItem(v.name).toLowerCase() : '', stay = v && v.hallStay;
      const at = spot && hallToWorld(spot.x, spot.z), out = siteToWorld(site, site.outside.x, site.outside.z, 0);
      const home = v ? stay || { x: v.x, z: v.z, rotY: v.rotY || 0 } : null, results = [];
      let inHall = Boolean(stay), left = false, onFoot = false;
      try {
        if (v && !stay) {
          const L = vehicleSizeOf(v), extra = L ? Math.max(0, Math.max(L.x, L.z) / 2 - 4) : 0, front = { x: bay.front.x, z: bay.front.z + extra };
          await driveVehicle(v, front, `Driving the ${nm} to the garage hall`);
          if (state.riding || Math.hypot(v.x - front.x, v.z - front.z) > 4) return false;
          Object.assign(wnTrip, { active: true, vehicle: v, lift: null, liftH: 0, size: L });
          wnShowInsides(true);
          if (!wnBoard(v)) return false;
          inHall = true;
          state.moodTitle = `Driving the ${nm} onto the ${lift === 'lift2' ? 'two-post' : lift === 'lift4' ? 'four-post' : 'column'} lift`;
          await wnDriveAlong(v, [{ x: bay.x, z: front.z }, { x: bay.x, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 1 }, at], 7000);
          state.botRotY = Math.PI;
          wnPark(v);
        } else {
          if (Math.hypot(state.botPos.x - out.x, state.botPos.z - out.z) > 14 && typeof travelTo === 'function') await travelTo({ x: out.x, z: out.z }, 'Heading to the garage hall');
          if (state.riding) { const rv = state.vehicles.find(x => x.id === state.riding); if (rv) wnPark(rv); }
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
        const n = plan.stepCount || plan.stops.length;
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
            if (state.riding === v.id || wnBoard(v) || ((await keloWalkUpTo(v, 8000)) && wnBoard(v))) {
              state.moodTitle = `Reversing the ${nm} out of the bay`;
              const m = vehicleMeshes[v.id], L = m && vehicleSizeOf(v), extra = L ? Math.max(0, Math.max(L.x, L.z) / 2 - 4) : 0;
              await wnDriveAlong(v, [{ x: bay.x, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 + 1 }, { x: bay.x, z: bay.front.z + extra }], 7000, true);
              wnPark(v);
              delete v.hallStay;
            } else { v.hallStay = home; keloCantReach(v); }
          } catch (e) { console.warn('garage hall drive out', e); }
        }
        Object.assign(wnTrip, { active: false, vehicle: null, trailer: null, lift: null, liftH: 0, size: null });
        wnShowInsides(false);
      }
      if (v && inHall && !left && !v.hallStay && Math.hypot(v.x - home.x, v.z - home.z) > 3) {
        try { await driveVehicle(v, { x: home.x, z: home.z }, `Driving the ${nm} home`); } catch (e) { console.warn(e); }
      }
      return results;
    }
async function hallWalkOut(site) {
      const hub = site.walkIn[site.walkIn.length - 1], out = siteToWorld(site, site.outside.x, site.outside.z, 0);
      out.y = getIslandGroundHeight(out.x, out.z);
      await hallWalkInside(site, hallHere(site), { x: hub.x, z: hub.z });
      await tripWalk([...site.walkIn.slice().reverse().map(p => siteToWorld(site, p.x, p.z, p.y)), out]);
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
      const S = WORKSHOP_SITE, w = typeof workshopState === 'function' ? workshopState() : null, cycles = w && Array.isArray(w.cycles) ? w.cycles : [];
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
        const job = cycles.some(c => c.key === 'garage' && c.job && c.job.vehicle && c.job.vehicle.id === v.id);
        if (v.hallStay && !job) { delete v.hallStay; yard(v); }
        else if (Math.abs(v.x - S.x) < S.w / 2 && Math.abs(v.z - S.z) < S.d / 2) yard(v);
      });
      cycles.forEach(c => {
        if (c.key !== 'garage') return;
        c.floor = 1;
        const v = c.job && c.job.vehicle, svc = c.job && c.job.service;
        if (c.stopKey === 'migtig') c.stopKey = 'hallmig';
        else if (c.stopKey === 'lift2' && v && /^(oil|hydraulics|battery|body)$/.test(svc)) c.stopKey = 'lift4';
      });
      return moved;
    }
try { garageMigrateSave(); } catch (e) { console.warn('garage save', e); }

// Their Blender materials as the Workshop's finishes (js/machinemodels.js mmMat)
if (typeof WOOD_GLB_MATS !== 'undefined') Object.assign(WOOD_GLB_MATS, { shop_blue: 'blue', shop_red: 'red', shop_grey: 'grey', shop_dark: 'dark', shop_yellow: 'yellow', chrome: 'chrome', rubber: 'tire', screen: 'screen' });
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
