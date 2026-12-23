// Kelo-bot-1 — js/liftpallets.js
// Pallets taken up to the Workshop's floors 2 and 3 (BUG-159). A pallet that stands in the hangar is picked up by the
// forklift, driven out and round to door 1, up on the freight elevator, and set down on the deck north of the platform
// through a sliding gate in the railing there. The truck's wheels stay on the platform (the deck carries 750 kg/m2, not
// a truck); only the forks and the pallet cross its edge. The pallet stays there, in the save (state.workshop.pallets,
// with its floor and lift: true), and the truck comes down empty and goes to its charger.
// Loaded after js/forklift.js and js/workshopbuilding.js.

// The middle of the pallet (local), and the truck's origin on the platform as it sets it down there
const LIFT_PALLET_SPOT = { x: WS_LIFT.x, z: -3.6 };
const LIFT_PALLET_TRUCK_Z = LIFT_PALLET_SPOT.z + FL_SIZE.load;
// What goes up, and where to: glass for the studio on floor 3, small parts for floor 2. An engine or lumber stays down.
const LIFT_PALLET_GOODS = [[/glass|cullet/i, 3], [/machine parts|electronic|circuit|component/i, 2]];
function liftPalletFloorFor(what) { const g = LIFT_PALLET_GOODS.find(([re]) => re.test(String(what || ''))); return g ? g[1] : 0; }
function liftPalletRecs(floor) { return ((state.workshop && state.workshop.pallets) || []).filter(r => r && r.lift && r.floor === floor); }
// Room on that floor: no pallet there yet and no machine on the spot
function liftPalletRoom(floor) {
      if (liftPalletRecs(floor).length) return false;
      const P = LIFT_PALLET_SPOT, hx = FL_SIZE.loadHalf.z, hz = FL_SIZE.loadHalf.x;
      return !workshopMachinesOn(floor).some(d => machineCircles(d).some(c => Math.abs(c.x - P.x) < hx + c.r && Math.abs(c.z - P.z) < hz + c.r));
    }
// The pallet drawn on the hangar's floor for a record, or null
function liftPalletStanding(r) {
      return forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.3) || null;
    }
// The newest pallet in the hangar that belongs upstairs and has room there: { rec, obj, floor } or null
function liftPalletNext() {
      for (const rec of (state.workshop && state.workshop.pallets) || []) {
        if (!rec || rec.floor || rec.big || !Number.isFinite(rec.x) || workshopAreaAt(rec.x, rec.z) !== 'hangar') continue;
        const floor = liftPalletFloorFor(rec.what), obj = floor ? liftPalletStanding(rec) : null;
        if (obj && liftPalletRoom(floor)) return { rec, obj, floor };
      }
      return null;
    }

// --- The gate in the railing north of the platform, floors 2 and 3: three leaves that slide east behind each other ----
const LIFT_NORTH_GATE = { x0: WS_LIFT.x - 1.2, x1: WS_LIFT.x + 1.2, z: WS_LIFT.z - WS_LIFT.d / 2 - 0.15, leaf: 0.8 };
const liftNorthGates = {};       // floor -> { leaves, k }
let liftNorthLeafGeo = null;
function liftNorthGateBuild(floor, y, mat) {
      const G = LIFT_NORTH_GATE, L = G.leaf;
      if (!liftNorthLeafGeo) {
        const parts = [[L, 0.05, 0.03, 0, 0.55], [L, 0.05, 0.03, 0, 1.1], [0.04, 1.1, 0.03, -L / 2 + 0.02, 0.55], [0.04, 1.1, 0.03, L / 2 - 0.02, 0.55]];
        const pos = [], nor = [], uv = [];
        parts.forEach(([w, h, d, x, yy]) => {
          const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, yy, 0);
          pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
        });
        liftNorthLeafGeo = new THREE.BufferGeometry();
        [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]].forEach(([k, a, n]) => liftNorthLeafGeo.setAttribute(k, new THREE.Float32BufferAttribute(a, n)));
      }
      const leaves = [0, 1, 2].map(i => {
        const m = new THREE.Mesh(liftNorthLeafGeo, mat);
        m.castShadow = true;
        m.userData.wsKeep = true;   // (they slide: never joined into the static parts)
        m.position.set(0, y, G.z - 0.05 - i * 0.04);
        wsGroup.add(m);
        return m;
      });
      liftNorthGates[floor] = { leaves, k: 0 };
      liftNorthGateAt(floor, 0);
    }
function liftNorthGateAt(floor, k) {
      const g = liftNorthGates[floor], G = LIFT_NORTH_GATE;
      if (!g) return;
      g.k = k;
      g.leaves.forEach((m, i) => { const shut = G.x0 + (i + 0.5) * G.leaf; m.position.x = shut + (G.x1 + G.leaf / 2 - shut) * k; });
    }
async function liftNorthGateSlide(floor, to) {
      const from = liftNorthGates[floor] ? liftNorthGates[floor].k : to;
      if (from === to) return;
      await wsAnimate(1200, k => liftNorthGateAt(floor, from + (to - from) * k * k * (3 - 2 * k)));
      liftNorthGateAt(floor, to);
    }

// An older save: up to six pallets set down on one and the same spot in the hangar, or in the parts' place in parking bay 1,
// without a place of their own. The newest gets the hangar's place, the others stand in a row along the big hangar's
// east wall: none lost, none on top of another. Once: from then on every pallet there has its place (store: true).
function flStoreMigrate() {
      const list = state.workshop && state.workshop.pallets;
      if (!Array.isArray(list)) return 0;
      const loose = list.filter(r => r && !r.floor && !r.store && !r.sheet && Number.isFinite(r.x) && PALLET_GOODS.includes(r.what) && workshopAreaAt(r.x, r.z) === 'hangar');
      if (!loose.length) return 0;
      const S = WORKSHOP_SITE, P = flHangarPlace(), H = NORTH_HANGAR;
      let taken = list.some(r => r && r.store && !r.big), row = list.filter(r => r && r.big).length;
      loose.forEach(r => {
        r.store = true;
        if (!taken) { taken = true; Object.assign(r, { x: S.x + P.x, z: S.z + P.z, ry: P.ry }); return; }
        Object.assign(r, { big: true, x: H.x + H.w / 2 - 1.6, z: H.z + H.d / 2 - 4 - 2.4 * row++, ry: 0 });
      });
      return loose.length;
    }

// --- Drawn again after a load ---------------------------------------------------------------------------
// The ones upstairs on their floor; and the ones the forklift left in the hangar, which were in the save but no longer
// drawn (the newest where two were set down on one spot).
function liftPalletsRestore() {
      if (!wsGroup || !wsFloor2 || !wsFloor3) return 0;
      let n = 0;
      const made = r => { const o = flPalletObj(r.what, 0, 0, 0, Number.isFinite(r.ry) ? r.ry : 0, r.crate); return o; };
      flStoreMigrate();
      [2, 3].forEach(f => liftPalletRecs(f).forEach(r => {
        const g = f === 3 ? wsFloor3 : wsFloor2;
        if (g.children.some(o => o.userData.liftPallet)) return;
        const o = made(r); o.userData.liftPallet = r;
        o.position.set(r.x - wsGroup.position.x, 0, r.z - wsGroup.position.z);
        g.add(o); n++;
      }));
      ((state.workshop && state.workshop.pallets) || []).forEach(r => {
        const at = r && Number.isFinite(r.x) && Number.isFinite(r.z) && !r.floor && !r.sheet && (r.store || PALLET_GOODS.includes(r.what)) ? (r.big ? 'big hangar' : workshopAreaAt(r.x, r.z)) : null;
        if (at !== 'hangar' && at !== 'big hangar') return;
        if (forkliftPlacedPallets.some(o => o && o.parent && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.5)) return;
        const o = made(r); o.position.set(r.x, wsGroup.position.y + WS_F1, r.z);
        forkliftPlacedPallets.push(o); n++;
      });
      return n;
    }
if (typeof buildWorkshop3D === 'function') {
  const baseBuildWorkshopPallets = buildWorkshop3D;
  buildWorkshop3D = function (...a) {
    const r = baseBuildWorkshopPallets(...a);
    try { liftPalletsRestore(); } catch (e) { console.warn('lift pallets', e); }
    return r;
  };
}
// He walks round one that stands upstairs
if (typeof wsObstacles === 'function') {
  const baseObstaclesPallets = wsObstacles;
  wsObstacles = function (floor) {
    const out = baseObstaclesPallets(floor);
    if (floor > 1) liftPalletRecs(floor).forEach(r => [-0.45, 0.45].forEach(dz => out.push({ x: r.x - WORKSHOP_SITE.x, z: r.z - WORKSHOP_SITE.z + dz, r: 0.8, contents: true, what: `the pallet of ${r.what}` })));
    return out;
  };
}

// --- The trip --------------------------------------------------------------------------------------------
// At the landing (js/workshopbuilding.js wsVehicleTour): the gate open, forward until the pallet is over its spot, down,
// back empty, the gate shut.
async function liftPalletSetDown(site, v, floor, pallet, what) {
      const mesh = vehicleMeshes[v.id], fg = floor === 3 ? wsFloor3 : wsFloor2, ry = Math.PI / 2, x = WS_LIFT.x;
      if (!mesh || !pallet || !pallet.parent || !liftPalletRoom(floor)) return false;
      const ms = Math.abs(WS_LIFT.z - LIFT_PALLET_TRUCK_Z) / (FL_SPEED * 0.6) * 1000;
      tripMood(`Floor ${floor}: the gate to the pallet place slides open`);
      await liftNorthGateSlide(floor, 1);
      tripMood(`Floor ${floor}: forks out over the deck, wheels stay on the platform`);
      await wsDriveAlong(site, v, [{ x, z: LIFT_PALLET_TRUCK_Z, ry }], ms);
      tripMood(`Setting the pallet of ${what} down on floor ${floor}`.slice(0, 80));
      const at = await flSetDown(v, pallet, fg.getWorldPosition(new THREE.Vector3()).y, fg);
      const rec = { what, x: at.x, z: at.z, ry: at.ry, at: Date.now(), floor, lift: true, ...flCrateMark({ crate: v.flCrateBox, name: state.workshop && state.workshop.crateOnForks }) };
      pallet.userData.liftPallet = rec;
      const list = state.workshop.pallets = state.workshop.pallets || [];
      list.unshift(rec);
      flPalletsTrim(list);
      v.flCrate = null; v.flCrateBox = false;
      savePersistentBrainState();
      await tripPause(400);
      await wsDriveAlong(site, v, [{ x, z: WS_LIFT.z, ry }], ms);
      await flMastTo(v, () => ({ h: FL_EMPTY_H, t: 0.03 }), 300);
      await liftNorthGateSlide(floor, 0);
      return true;
    }

// Down again, empty and backed out of door 1: round to the hangar's front door, in, and to its charger, him in the seat,
// every pose checked (js/forklift.js flRoadPoses, forkliftLeg). (Through door 4 and the wing there is no room for it to
// turn, the plasma table stands there.) False when that way is not clear: it stays in front of door 1.
async function liftPalletHome(site, v) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park;
      if (!mesh) return false;
      wsContentsCache.t = -1e9;
      const local = o => ({ x: o.x - S.x, z: o.z - S.z }), world = flWorldPrep(flWorldObstacles(v)), base = wsObstacles(1).filter(c => !c.lift);
      const here = { ...local(mesh.position), ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      const door = flSnap(local(workshopAssemblyBay(1).outside), Math.PI / 2), end = flSnap(local(C), flHeading(C.rotY) * Math.PI / 2), w = q => ({ x: S.x + flAxle(q).x, z: S.z + flAxle(q).z });
      tripMood('Forklift: round to the hangar door, empty');
      let road = flRoadPoses(v, start, w(start), w(door), flAxle(door), Math.PI / 2, q => forkliftWorldHit(q, world, false), world);
      // (the road planner knows it by its width only and may bend where it has no room to swing: then its own planner, square by square)
      if (road.fail) { const leg = await forkliftLeg(site, start, door, [], false, q => forkliftWorldHit(q, world, false)); if (!leg.fail) road = leg; else console.warn('forklift home from the lift, its own way:', leg.fail); }
      const at = road.fail ? null : flSnap(road.poses[road.poses.length - 1], Math.PI / 2);
      const leg = at ? await forkliftLeg(site, at, end, [], false, flSiteHit(base, world, false)) : { fail: road.fail };
      if (leg.fail) { console.warn('forklift home from the lift:', leg.fail); return false; }
      const drive = async poses => { const ok = await forkliftDrivePoses(v, poses, true) !== false; if (!ok) { v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y; } return ok; };
      if (!await drive([here, ...road.poses])) return false;
      tripMood('Forklift: in at the hangar door and back to its charger');
      if (!await drive([road.poses[road.poses.length - 1], ...leg.poses])) return false;
      await flMastTo(v, () => ({ h: 0, t: flLevelTilt(v) }), 300);
      v.plugged = true;
      forkliftChargerShow(v);
      return true;
    }

// The whole trip. True once the pallet stands upstairs; false (he says why) when it does not, the pallet then still on
// the hangar's floor, or on the forks for the next run to set down (v.flCrate, js/forklift.js forkliftFetchPoCrate).
async function liftPalletTrip(next = liftPalletNext()) {
      const v = theForklift();
      if (!v || !next || forkliftBusy) return false;
      const { rec, obj, floor } = next, what = rec.what, S = WORKSHOP_SITE;
      const say = (title, line) => { state.moodEmoji = '🏗️'; state.moodTitle = title.slice(0, 80); if (line) state.speechBubble = line; renderAllUI(); };
      state.isPracticing = true;
      try {
        const ok = await forkliftCarryBuildParts(null, { name: what }, async (site, vv) => {
          const plan = await forkliftPalletPickPlan(site, vv, { x: rec.x - S.x, z: rec.z - S.z }, { pallet: obj });
          if (!plan.fail) plan.legs.find(l => l.kind === 'lift').take = { floor: 1 };
          return plan;
        }, { what: `pallet of ${what}`, title: `Taking a pallet of ${what} up to floor ${floor}`.slice(0, 80), failSay: 'It stays where it is.' });
        const m = vehicleMeshes[v.id], onForks = () => Boolean(m && m.userData.load && obj.parent === m.userData.load);
        if (!ok || !onForks()) return false;
        const pi = forkliftPlacedPallets.indexOf(obj);
        if (pi >= 0) forkliftPlacedPallets.splice(pi, 1);
        v.flCrateBox = Boolean(rec.crate);
        if (rec.name) state.workshop.crateOnForks = rec.name;
        forkliftBusy = true;
        say(`Taking the pallet of ${what} up to floor ${floor} on the forklift`);
        let down = false;
        await goIntoWorkshop({ vehicle: v, vehicleTour: [floor], stops: [], atLanding: async (site, f) => { if (f === floor) down = await liftPalletSetDown(site, v, floor, obj, what); }, goHome: site => liftPalletHome(site, v) });
        v.charge = Math.max(0, forkliftCharge(v) - 15);
        // (its record in the hangar stood until now: a reload on the way finds it there. Not set down: it is on the forks)
        { const list = state.workshop.pallets || [], i = list.indexOf(rec); if (i >= 0) list.splice(i, 1); }
        if (!down) v.flCrate = what; else if (rec.name) delete state.workshop.crateOnForks;
        if (down) {
          say('Pallet delivered upstairs', `The pallet of ${what} stands on floor ${floor}, by the elevator. Battery at ${Math.round(v.charge)}%.`);
          if (typeof gainSkill === 'function') gainSkill('vehicle-forklift', 'Driving the forklift', 4);
        } else say('The pallet is still on the forks', `I couldn't set the pallet of ${what} down on floor ${floor}. It's still on the forks; I'll put it back in the hangar.`);
        savePersistentBrainState();
        renderAllUI();
        return down;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
      }
    }
