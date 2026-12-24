// Kelo-bot-1 — js/liftpallets.js
// Pallets taken up to the Workshop's floors 2 and 3 (BUG-159). A pallet that stands in the hangar is picked up by the
// forklift, driven out and round to door 1, up on the freight elevator, and set down on the deck north of the platform
// through a sliding gate in the railing there. The truck's wheels stay on the platform (the deck carries 750 kg/m2, not
// a truck); only the forks and the pallet cross its edge. The pallet stays there, in the save (state.workshop.pallets,
// with its floor and lift: true), and the truck comes down empty and goes to its charger.
// On floor 2 the board line's oven stands north of the platform and the 0.94 m in front of it is his way (BUG-177): there
// the pallet goes on a shelf over that way, 2.1 m up, on two posts in the railing's own line, so the way stays as wide.
// Loaded after js/forklift.js and js/workshopbuilding.js.

// The middle of the pallet (local), and the truck's origin on the platform as it sets it down there
const LIFT_PALLET_SPOT = { x: WS_LIFT.x, z: -3.6 };
// (floor 2's shelf: the pallet's middle, the top of its beams over the deck; its posts and arms at x0 and x1)
const LIFT_SHELF = { x: WS_LIFT.x, z: -3.12, y: 3.42, beam: 0.1, x0: WS_LIFT.x - 1.26, x1: WS_LIFT.x + 1.26, zPost: WS_LIFT.z - WS_LIFT.d / 2 - 0.2, zEnd: -4.0, kg: 500 };
function liftPalletSpot(floor) { return floor === 2 ? LIFT_SHELF : { ...LIFT_PALLET_SPOT, y: 0 }; }
// What goes up, and where to: glass for the studio on floor 3, small parts for floor 2. An engine or lumber stays down.
const LIFT_PALLET_GOODS = [[/glass|cullet/i, 3], [/machine parts|electronic|circuit|component/i, 2]];
function liftPalletFloorFor(what) { const g = LIFT_PALLET_GOODS.find(([re]) => re.test(String(what || ''))); return g ? g[1] : 0; }
function liftPalletRecs(floor) { return ((state.workshop && state.workshop.pallets) || []).filter(r => r && r.lift && r.floor === floor); }
// Room on that floor: no pallet there yet and no machine on the spot (nothing stands as high as floor 2's shelf)
function liftPalletRoom(floor, own = null) {   // (own: the record of the pallet that goes back to its place)
      if (liftPalletRecs(floor).some(q => q !== own)) return false;
      if (liftPalletSpot(floor).y) return true;
      const P = LIFT_PALLET_SPOT, hx = FL_SIZE.loadHalf.z, hz = FL_SIZE.loadHalf.x;
      return !workshopMachinesOn(floor).some(d => machineCircles(d).some(c => Math.abs(c.x - P.x) < hx + c.r && Math.abs(c.z - P.z) < hz + c.r));
    }
// The pallet drawn on the hangar's floor for a record, or null
function liftPalletStanding(r) {
      return forkliftPlacedPallets.find(o => o && o.parent === scene && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.3) || null;
    }
// The newest pallet in the hangar that belongs upstairs and has room there: { rec, obj, floor } or null
function liftPalletNext() {
      // (a load still on the forks goes first: an empty pallet to the hangar; anything else is forkliftFetchPoCrate's)
      const fl = theForklift();
      if (fl && fl.flCrate) return fl.flCrate === FL_EMPTY ? { empty: true, floor: 1 } : null;
      for (const rec of (state.workshop && state.workshop.pallets) || []) {
        if (!rec || rec.floor || rec.big || !Number.isFinite(rec.x) || workshopAreaAt(rec.x, rec.z) !== 'hangar') continue;
        const floor = liftPalletFloorFor(rec.what), obj = floor ? liftPalletStanding(rec) : null;
        if (obj && liftPalletRoom(floor)) return { rec, obj, floor };
      }
      const parts = liftPartsPallet();
      return parts ? { ...parts, floor: 2, parts: true } : null;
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

// Floor 2's shelf: two posts either side of the gate, an arm north from each, two beams across for the pallet's ends
function liftShelfBuild(y, mat) {
      const K = LIFT_SHELF, b = K.beam, len = K.zPost - K.zEnd;
      [K.x0, K.x1].forEach(x => {
        mmBox(wsGroup, 0.14, K.y + 0.5, 0.14, 'navy', x, y, K.zPost);
        mmBox(wsGroup, 0.3, 0.03, 0.3, 'navy', x, y, K.zPost);
        mmBox(wsGroup, 0.1, b, len, mat, x, y + K.y - b * 2, (K.zPost + K.zEnd) / 2);
        // (a tie from the post's head down to the arm's far end)
        const rise = 0.5 + b, run = len - 0.1, tie = mmBox(wsGroup, 0.04, 0.04, Math.hypot(rise, run), 'navy', x, y + K.y + 0.5 - rise / 2, K.zPost - run / 2, { centre: true });
        tie.rotation.x = -Math.atan2(rise, run);
      });
      [K.z + 0.62, K.z - 0.62].forEach(z => mmBox(wsGroup, K.x1 - K.x0, b, 0.1, mat, K.x, y + K.y - b, z));
      mmLabel(wsGroup, `MAX ${K.kg} KG`, 0.9, 0.12, K.x, y + K.y - b / 2, K.z + 0.62 + 0.056, { bg: '#facc15', fg: '#111827' });
    }

// --- The cartons ------------------------------------------------------------------------------------------
// A pallet of machine parts is eight cartons of component reels, 0.42 x 0.40 x 0.30 m and 9 kg each (est.), two layers of
// four; its record keeps how many are left. Two at a time stand on the parts shelving's fourth shelf, 1.38 m up (js/electronics.js), and each
// board he makes uses up half of one (state.workshop.partsStock).
const LIFT_CARTON = { n: 8, w: 0.42, d: 0.4, h: 0.3, shelf: 2, top: 1.375 };
let liftCartonGeo = null;
function liftCartonMesh() {
      const C = LIFT_CARTON;
      if (!liftCartonGeo) liftCartonGeo = new THREE.BoxGeometry(C.w - 0.008, C.h - 0.004, C.d - 0.008);
      const m = new THREE.Mesh(liftCartonGeo, surfaceMaterial('cardboard', 0xb08a5b));
      m.castShadow = true; m.receiveShadow = true;
      m.userData.sharedGeometry = true;
      return m;
    }
function liftCartonsLeft(r) { return r && Number.isFinite(r.left) ? Math.max(0, Math.min(LIFT_CARTON.n, Math.round(r.left))) : LIFT_CARTON.n; }
// (on the pallet's boards; i counts from the top layer down, the two on its -z side first in each: west, upstairs)
function liftCartonAt(i) { const C = LIFT_CARTON; return { x: (i % 2 ? 0.5 : -0.5) * C.w, y: 0.1525 + C.h * (i < 4 ? 1.5 : 0.5), z: (i % 4 < 2 ? -0.5 : 0.5) * C.d }; }
function liftCartonsOn(pallet, left = LIFT_CARTON.n) {
      const list = [];
      for (let i = LIFT_CARTON.n - left; i < LIFT_CARTON.n; i++) { const m = liftCartonMesh(), p = liftCartonAt(i); m.position.set(p.x, p.y, p.z); m.userData.liftCarton = i; pallet.add(m); list.push(m); }
      return list;
    }
function liftPalletCartons(pallet) { return pallet.children.filter(o => o.userData.liftCarton !== undefined).sort((a, b) => a.userData.liftCarton - b.userData.liftCarton); }
if (typeof palletModel === 'function') {
  const basePalletModelParts = palletModel;
  palletModel = function (what, opts = {}) {
    const g = basePalletModelParts(what, opts);
    if (/^machine parts$/i.test(String(what || '')) && !opts.sheet && g.children.length) {
      const goods = g.children[g.children.length - 1];   // (the one plain box it was drawn as)
      if (goods.isMesh) { g.remove(goods); if (goods.geometry) goods.geometry.dispose(); }
      liftCartonsOn(g);
    }
    return g;
  };
}
function liftPartsStock() { const n = state.workshop && state.workshop.partsStock; return Number.isFinite(n) ? Math.max(0, Math.min(LIFT_CARTON.shelf, n)) : 0; }
// The cartons on the parts shelving as his records have them. A used-up one goes only while floor 2 is not shown.
function liftShelfCartons() {
      const m = typeof wsModels !== 'undefined' && wsModels.elparts;
      if (!m || !m.isObject3D) return [];
      if (!m.userData.liftCartons) {
        m.userData.liftCartons = [-1, 1].map(s => { const c = liftCartonMesh(); c.scale.setScalar(WSH_U); c.position.set(s * 0.215 * WSH_U, (LIFT_CARTON.top + LIFT_CARTON.h / 2) * WSH_U, 0); c.userData.wsKeep = true; c.visible = false; m.add(c); return c; });
        m.userData.liftCartons.fresh = true;
      }
      const list = m.userData.liftCartons, n = Math.ceil(liftPartsStock());
      if (list.fresh || !wsFloor2 || !wsFloor2.visible) list.forEach((c, i) => { c.visible = i < n; });
      list.fresh = false;
      return list;
    }
function liftPartsUse() { if (state.workshop && liftPartsStock() > 0) state.workshop.partsStock = Math.max(0, liftPartsStock() - 0.5); }
if (typeof workshopShowFloor === 'function') {
  const baseShowFloorCartons = workshopShowFloor;
  workshopShowFloor = function (floor, on) { const r = baseShowFloorCartons.apply(this, arguments); if (floor === 2) liftShelfCartons(); return r; };
}
// The pallet on floor 2's shelf while the parts shelving has room for a carton: { rec, obj } or null
function liftPartsPallet() {
      const rec = liftPalletRecs(2)[0];
      if (!rec || rec.crate || !/^machine parts$/i.test(rec.what) || typeof wsFloor2 === 'undefined' || !wsFloor2 || Math.ceil(liftPartsStock()) >= LIFT_CARTON.shelf) return null;
      const obj = wsFloor2.children.find(o => o.userData.liftPallet === rec);
      return obj ? { rec, obj } : null;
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
      const made = r => {
        const o = flPalletObj(r.what, 0, 0, 0, Number.isFinite(r.ry) ? r.ry : 0, r.crate);
        if (Number.isFinite(r.left)) liftPalletCartons(o).slice(0, LIFT_CARTON.n - liftCartonsLeft(r)).forEach(c => o.remove(c));
        return o;
      };
      flStoreMigrate();
      [2, 3].forEach(f => liftPalletRecs(f).forEach(r => {
        const g = f === 3 ? wsFloor3 : wsFloor2;
        if (g.children.some(o => o.userData.liftPallet)) return;
        const o = made(r), P = liftPalletSpot(f); o.userData.liftPallet = r;
        // (one an older version left on floor 2's deck, where the oven stands now: on the shelf, before anything is drawn)
        if (P.y && !(Math.abs(r.y - P.y) < 0.01)) Object.assign(r, { x: WORKSHOP_SITE.x + P.x, z: WORKSHOP_SITE.z + P.z, y: P.y });
        o.position.set(r.x - wsGroup.position.x, r.y || 0, r.z - wsGroup.position.z);
        g.add(o); n++;
      }));
      ((state.workshop && state.workshop.pallets) || []).forEach(r => {
        const at = r && Number.isFinite(r.x) && Number.isFinite(r.z) && !r.floor && !r.sheet && (r.store || PALLET_GOODS.includes(r.what)) ? (r.big ? 'big hangar' : workshopAreaAt(r.x, r.z)) : null;
        if (at !== 'hangar' && at !== 'big hangar') return;
        if (forkliftPlacedPallets.some(o => o && o.parent && Math.hypot(o.position.x - r.x, o.position.z - r.z) < 0.5)) return;
        const o = made(r); o.position.set(r.x, wsGroup.position.y + WS_F1, r.z);
        forkliftPlacedPallets.push(o); n++;
      });
      liftShelfCartons();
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
// He walks round one that stands upstairs (and under floor 2's shelf)
if (typeof wsObstacles === 'function') {
  const baseObstaclesPallets = wsObstacles;
  wsObstacles = function (floor) {
    const out = baseObstaclesPallets(floor);
    if (floor > 1 && !liftPalletSpot(floor).y) liftPalletRecs(floor).forEach(r => [-0.45, 0.45].forEach(dz => out.push({ x: r.x - WORKSHOP_SITE.x, z: r.z - WORKSHOP_SITE.z + dz, r: 0.8, contents: true, what: `the pallet of ${r.what}` })));
    return out;
  };
}

// The pallet on the forks to where its foot is `y` over the world's zero, level (flMastTo keeps the truck's own lean out of it)
const LIFT_OVER = 0.12;        // (over the shelf's beams on the way in and out)
function liftForksTo(v, pallet, y) { return flMastTo(v, () => { const t = flLevelTilt(v); return { h: flMastForPoint(v, pallet, FL_ORIGIN, y, t), t }; }); }

// --- The trip --------------------------------------------------------------------------------------------
// At the landing (js/workshopbuilding.js wsVehicleTour): the gate open, forward until the pallet is over its spot, down,
// back empty, the gate shut. For floor 2's shelf the pallet goes up first, on the platform, and the gate stays shut: it
// passes over it. (own: the record it had, in the hangar or here)
async function liftPalletSetDown(site, v, floor, pallet, what, own = null) {
      const mesh = vehicleMeshes[v.id], fg = floor === 3 ? wsFloor3 : wsFloor2, ry = Math.PI / 2, x = WS_LIFT.x, P = liftPalletSpot(floor), truckZ = P.z + FL_SIZE.load;
      if (!mesh || !pallet || !pallet.parent || !liftPalletRoom(floor, own)) return false;
      const ms = Math.abs(WS_LIFT.z - truckZ) / (FL_SPEED * 0.6) * (P.y ? 1600 : 1000), y = fg.getWorldPosition(new THREE.Vector3()).y + P.y;
      if (P.y) {
        tripMood(`Floor ${floor}: the pallet of ${what} up to the height of the shelf`.slice(0, 80));
        await liftForksTo(v, pallet, y + LIFT_OVER);
        tripMood(`Floor ${floor}: over the railing to the shelf, wheels stay on the platform`);
      } else {
        tripMood(`Floor ${floor}: the gate to the pallet place slides open`);
        await liftNorthGateSlide(floor, 1);
        tripMood(`Floor ${floor}: forks out over the deck, wheels stay on the platform`);
      }
      await wsDriveAlong(site, v, [{ x, z: truckZ, ry }], ms);
      tripMood(`Setting the pallet of ${what} down on ${P.y ? 'the shelf on ' : ''}floor ${floor}`.slice(0, 80));
      const at = await flSetDown(v, pallet, y, fg);
      const rec = { what, x: at.x, z: at.z, ry: at.ry, at: Date.now(), floor, lift: true, ...(P.y ? { y: P.y } : {}), ...(own && Number.isFinite(own.left) ? { left: own.left } : {}),
        ...flCrateMark(own || { crate: v.flCrateBox, name: state.workshop && state.workshop.crateOnForks }) };
      pallet.userData.liftPallet = rec;
      const list = state.workshop.pallets = (state.workshop.pallets || []).filter(q => q !== own);
      list.unshift(rec);
      flPalletsTrim(list);
      v.flCrate = null; v.flCrateBox = false;
      savePersistentBrainState();
      await tripPause(400);
      await wsDriveAlong(site, v, [{ x, z: WS_LIFT.z, ry }], ms);
      await flMastTo(v, () => ({ h: FL_EMPTY_H, t: 0.03 }), 300);
      if (!P.y) await liftNorthGateSlide(floor, 0);
      return true;
    }

// Down again and backed out of door 1: round to the hangar's front door, in, and to its charger, him in the seat,
// every pose checked (js/forklift.js flRoadPoses, forkliftLeg). (Through door 4 and the wing there is no room for it to
// turn, the plasma table stands there.) With an empty pallet on the forks it goes by its place first (liftEmptyLegs).
// False when that way is not clear: it stays in front of door 1.
async function liftPalletHome(site, v) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, C = FORKLIFT_CHARGER.park, load = liftEmptyOn(v), on = Boolean(load);
      if (!mesh) return false;
      wsContentsCache.t = -1e9;
      const local = o => ({ x: o.x - S.x, z: o.z - S.z }), world = flWorldPrep(flWorldObstacles(v)), base = wsObstacles(1).filter(c => !c.lift);
      const here = { ...local(mesh.position), ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
      const door = flSnap(local(workshopAssemblyBay(1).outside), Math.PI / 2), end = flSnap(local(C), flHeading(C.rotY) * Math.PI / 2), w = q => ({ x: S.x + flAxle(q).x, z: S.z + flAxle(q).z });
      tripMood(on ? 'Forklift: round to the hangar door with the empty pallet' : 'Forklift: round to the hangar door, empty');
      let road = flRoadPoses(v, start, w(start), w(door), flAxle(door), Math.PI / 2, q => forkliftWorldHit(q, world, on), world);
      // (the road planner knows it by its width only and may bend where it has no room to swing: then its own planner, square by square)
      if (road.fail) { const leg = await forkliftLeg(site, start, door, [], on, q => forkliftWorldHit(q, world, on)); if (!leg.fail) road = leg; else console.warn('forklift home from the lift, its own way:', leg.fail); }
      const at = road.fail ? null : flSnap(road.poses[road.poses.length - 1], Math.PI / 2);
      const put = at && on ? await liftEmptyLegs(site, at, end, base, flSiteHit(base, world, true)) : null;
      const leg = !at ? { fail: road.fail } : put || await forkliftLeg(site, at, end, [], false, flSiteHit(base, world, false));
      if (leg.fail) { console.warn('forklift home from the lift:', leg.fail); return false; }
      // (stopped on the way: the truck stands where it is, the empty pallet still on its forks unless it is down already)
      const drive = async poses => { const ok = await forkliftDrivePoses(v, poses, true) !== false; if (!ok) { v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y; } return ok; };
      if (!await drive([here, ...road.poses])) return false;
      const last = road.poses[road.poses.length - 1];
      if (put) {
        tripMood(`Forklift: in at the hangar door, the empty pallet to ${put.place}`);
        if (!await drive([last, ...put.inn])) return false;
        tripMood(`Forklift: setting the empty pallet down in ${put.place}`);
        await flSetDown(v, load, wsGroup.position.y + WS_F1);
        liftEmptyStands(v, load, put);
        if (!await drive(put.out)) return false;
        await flMastTo(v, () => ({ h: FL_EMPTY_H, t: 0.03 }), 300);
        tripMood('Forklift: back to its charger');
        if (!await drive(put.home)) return false;
      } else {
        tripMood('Forklift: in at the hangar door and back to its charger');
        if (!await drive([last, ...leg.poses])) return false;
      }
      await flMastTo(v, () => ({ h: 0, t: flLevelTilt(v) }), 300);
      v.plugged = true;
      forkliftChargerShow(v);
      return true;
    }

// --- The empty pallet ---------------------------------------------------------------------------------------
// It joins the empty ones that are out (js/emptypallets.js): it stands in parking bay 1, where the next load goes on it or
// he takes it to the stack under the racking from; with that taken, in the hangar's place.
function liftEmptyOn(v) {
      const m = v && v.flCrate === FL_EMPTY && vehicleMeshes[v.id], L = m && m.userData.load;
      return L && L.children.length ? L.children[L.children.length - 1] : null;
    }
// From `at` with it on the forks: in to its place, back off it, and to `end`. { inn, out, home, spot, place, bay } or { fail }
async function liftEmptyLegs(site, at, end, base, loaded) {
      const T = flBayStage(), c = flLoadCircles(T, T.ry), spots = [];
      if (!flOwnInBay() && !base.some(o => c.some(q => Math.hypot(o.x - q.x, o.z - q.z) < o.r + q.r))) spots.push({ spot: T, bay: true, place: 'parking bay 1' });
      if (flHangarFree()) spots.push({ spot: flHangarPlace(), bay: false, place: 'the hangar' });
      let why = 'no free place for the empty pallet';
      for (const s of spots) {
        const drop = flPoseForLoad(s.spot, s.spot.ry), f = flFwd(drop.ry), pre = { x: drop.x - f.x * 2, z: drop.z - f.z * 2, ry: drop.ry };
        const to = await forkliftLeg(site, at, pre, [], true, loaded);
        if (to.fail) { why = `with the empty pallet to ${s.place}: ${to.fail}`; continue; }
        const out = forkliftBackOut(drop, 2.25, base, false), inn = forkliftBackOut(drop, 2, base, true);
        if (out.fail || inn.fail) { why = `in to ${s.place}: ${out.fail || inn.fail}`; continue; }
        const home = await forkliftLeg(site, flSnap(out.poses[out.poses.length - 1], drop.ry), end, [...base, ...flLoadCircles(s.spot, s.spot.ry)], false);
        if (home.fail) { why = `back to the charger: ${home.fail}`; continue; }
        return { ...s, inn: [...to.poses, ...inn.poses.slice().reverse()], out: out.poses, home: [out.poses[out.poses.length - 1], ...home.poses] };
      }
      return { fail: why };
    }
// Off the forks and standing there: one of the stack's own from now on, in the same place to the millimetre
function liftEmptyStands(v, load, put) {
      const p = load.getWorldPosition(new THREE.Vector3());
      const o = flOwnMake({ what: FL_EMPTY, x: p.x, y: p.y, z: p.z, ry: load.rotation.y });
      if (load.parent) load.parent.remove(load);
      flOwnStands(o, FL_EMPTY);
      if (put.bay) { o.userData.waitingAt = { x: put.spot.x, z: put.spot.z }; forkliftPartsPallet = o; }
      v.flCrate = null;
      savePersistentBrainState();
      return o;
    }
// One still on the forks from an earlier trip: from its charger (where it stands after a reload) or from in front of door 1
async function liftEmptyDown(v) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE;
      if (!mesh || !liftEmptyOn(v)) return false;
      if (workshopAreaAt(mesh.position.x, mesh.position.z)) {
        return forkliftCarryBuildParts(null, { name: 'empty pallet' }, async (site, vv) => {
          const load = liftEmptyOn(vv), here = { x: mesh.position.x - S.x, z: mesh.position.z - S.z, ry: mesh.rotation.y }, start = flSnap(here, flHeading(here.ry) * Math.PI / 2);
          wsContentsCache.t = -1e9;
          const base = flPrep(weldForkObstacles()), put = await liftEmptyLegs(site, start, start, base, q => forkliftPoseHit(q, base, true));
          if (put.fail) return put;
          return { start, here, stage: put.spot, from: 'the forks', drop: put.spot, place: 'his Workshop', pallet: load, about: `The empty pallet is still on the forks: to ${put.place} with it.`, legs: [
            { kind: 'drive', poses: [here, ...put.inn], loaded: true, say: `To ${put.place} with the empty pallet` },
            { kind: 'lower', what: FL_EMPTY, unrecorded: true, onDown: () => liftEmptyStands(vv, load, put), say: `Setting the empty pallet down in ${put.place}` },
            { kind: 'back', poses: put.out, loaded: false, say: 'Backing away from the pallet' },
            { kind: 'drive', poses: put.home, loaded: false, say: 'Back to the charger' }
          ],
          diaryText: (pl, tv) => `Dear Diary, I set the empty pallet down in ${put.place} with the forklift. Battery at ${Math.round(tv.charge)}%.`,
          doneSay: () => [`Forklift: the empty pallet is in ${put.place}`, `The empty pallet stands in ${put.place}.`] };
        }, { what: 'empty pallet', title: 'Taking the empty pallet off the forklift', failSay: 'It stays on the forks.' });
      }
      if (forkliftBusy || !(await keloWalkUpTo(v))) return false;
      forkliftBusy = true;
      try { await goIntoWorkshop({ vehicle: v, vehicleTour: [], stops: [], goHome: site => liftPalletHome(site, v) }); } finally { forkliftBusy = false; }
      return !v.flCrate;
    }

// The whole trip. True once the pallet stands upstairs; false (he says why) when it does not, the pallet then still on
// the hangar's floor, or on the forks for the next run to set down (v.flCrate, js/forklift.js forkliftFetchPoCrate).
async function liftPalletTrip(next = liftPalletNext()) {
      const v = theForklift();
      if (!v || !next || forkliftBusy) return false;
      if (next.parts) return liftPartsTrip(next);
      if (next.empty) {
        state.isPracticing = true;
        try { return await liftEmptyDown(v); } finally { state.isPracticing = false; }
      }
      const { rec, obj, floor } = next, what = rec.what, S = WORKSHOP_SITE;
      const say = (title, line) => { state.moodEmoji = '🏗️'; state.moodTitle = title.slice(0, 80); if (line) state.speechBubble = line; renderAllUI(); };
      state.isPracticing = true;
      try {
        // (its record stays in the hangar until it stands upstairs: after a reload on the way it is there again)
        const ok = await forkliftCarryBuildParts(null, { name: what }, (site, vv) => forkliftPalletPickPlan(site, vv, { x: rec.x - S.x, z: rec.z - S.z }, { pallet: obj }), { what: `pallet of ${what}`, title: `Taking a pallet of ${what} up to floor ${floor}`.slice(0, 80), failSay: 'It stays where it is.' });
        const m = vehicleMeshes[v.id], onForks = () => Boolean(m && m.userData.load && obj.parent === m.userData.load);
        if (!ok || !onForks()) return false;
        const pi = forkliftPlacedPallets.indexOf(obj);
        if (pi >= 0) forkliftPlacedPallets.splice(pi, 1);
        v.flCrateBox = Boolean(rec.crate);
        if (rec.name) state.workshop.crateOnForks = rec.name;
        forkliftBusy = true;
        say(`Taking the pallet of ${what} up to floor ${floor} on the forklift`);
        let down = false;
        await goIntoWorkshop({ vehicle: v, vehicleTour: [floor], stops: [], atLanding: async (site, f) => { if (f === floor) down = await liftPalletSetDown(site, v, floor, obj, what, rec); }, goHome: site => liftPalletHome(site, v) });
        v.charge = Math.max(0, forkliftCharge(v) - 15);
        // (its record in the hangar stood until now: a reload on the way finds it there. Not set down: it is on the forks)
        { const list = state.workshop.pallets || [], i = list.indexOf(rec); if (i >= 0) list.splice(i, 1); }
        if (!down) v.flCrate = what; else if (rec.name) delete state.workshop.crateOnForks;
        if (down) {
          say('Pallet delivered upstairs', `The pallet of ${what} stands on ${floor === 2 ? 'the shelf by the elevator on floor 2' : `floor ${floor}, by the elevator`}. Battery at ${Math.round(v.charge)}%.`);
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

// --- Parts off floor 2's shelf ------------------------------------------------------------------------------
// The shelf is 2.1 m up, so he takes nothing off it by hand: the forklift comes up empty, takes the pallet down to the
// platform in front of it, he gets off, carries cartons to the parts shelving until that is full, and the pallet goes back
// up on the shelf; the last time it goes down with the truck, empty.
const LIFT_PARTS_LOW = 0.5;    // (the pallet's height over the platform while he takes from it)
// Off the truck to a spot beside it, or from there back onto its seat, over 1.1 s
async function liftSeatMove(mesh, spot, on) {
      const p = indoorTrip.pos, a = { x: p.x, y: p.y, z: p.z }, r0 = indoorTrip.rotY;
      let b = spot;
      if (on) { wsSeatKelo(mesh); b = { x: p.x, y: p.y, z: p.z }; Object.assign(p, a); indoorTrip.rotY = r0; }
      const up = Math.max(a.y, b.y);
      indoorTrip.pose = on ? () => wsDrivePose() : null;
      indoorTrip.seated = on;   // (climbing on he is in the truck's own shape: held out of it, js/solid.js, he stayed beside it and was in the seat at once as the lift started, 0.71 m)
      await wsAnimate(1100, k => { const e = k * k * (3 - 2 * k), h = on ? Math.min(1, e * 1.6) : Math.max(0, (e - 0.375) * 1.6); p.x = a.x + (b.x - a.x) * e; p.z = a.z + (b.z - a.z) * e; p.y = a.y + (b.y - a.y) * h; });
      if (!on) indoorTrip.pose = null;
      return up;
    }
async function liftPartsTake(site, v, rec, obj) {
      const mesh = vehicleMeshes[v.id], S = WORKSHOP_SITE, P = LIFT_SHELF, ry = Math.PI / 2, floorY = wsFloorY(2);
      if (!mesh || !obj || obj.parent !== wsFloor2) return false;
      const deckY = wsFloor2.getWorldPosition(new THREE.Vector3()).y, V = new THREE.Vector3();
      const truckZ = P.z + FL_SIZE.load, ms = Math.abs(WS_LIFT.z - truckZ) / (FL_SPEED * 0.6) * 1600;
      tripMood('Floor 2: forks up to the pallet on the shelf', 'The parts shelving has room. I take the pallet down to where I can reach it.');
      await flMastTo(v, () => ({ h: flEntryH(v, obj), t: flLevelTilt(v) }));
      const level = flFollow(v, obj);
      try { await wsDriveAlong(site, v, [{ x: P.x, z: truckZ, ry }], ms); } finally { level(); }
      await flTake(v, obj);
      await liftForksTo(v, obj, deckY + P.y + LIFT_OVER);
      tripMood('Floor 2: back over the platform with the pallet, then down');
      await wsDriveAlong(site, v, [{ x: P.x, z: WS_LIFT.z, ry }], ms);
      await liftForksTo(v, obj, deckY + LIFT_PARTS_LOW);
      // off on the west side, along the truck
      const w = (x, z) => siteToWorld(site, x, z, floorY), lane = WS_LIFT.x - WS_LIFT.w / 2 + 0.52, gz = wsLiftGateZ(2);
      const def = WORKSHOP_MACHINES.elparts, shelf = liftShelfCartons(), stand = machineStand(def);
      const off = w(lane, indoorTrip.pos.z - S.z);
      tripMood('Floor 2: off the forklift, the parking brake on');
      await liftSeatMove(mesh, off, false);
      const step = async pts => { await tripWalk(pts.map(q => w(q.x, q.z))); };
      try {
        while (liftCartonsLeft(rec) > 0) {
          const free = shelf.findIndex((c, i) => i >= Math.ceil(liftPartsStock()));
          if (free < 0) break;
          const carton = liftPalletCartons(obj)[0];
          if (!carton) break;
          carton.getWorldPosition(V);
          const cx = V.x - S.x, cz = V.z - S.z, west = cx < P.x, pz = obj.getWorldPosition(new THREE.Vector3()).z - S.z;
          const half = FL_SIZE.loadHalf, sx = west ? P.x - half.z - 0.36 : P.x + half.z + 0.36, north = pz - half.x - 0.42;
          tripMood('Taking a carton of component reels off the pallet');
          const round = [{ x: lane, z: north }, { x: P.x + half.z + 0.6, z: north }];
          await step(west ? [{ x: lane, z: cz }, { x: sx, z: cz }] : [...round, { x: sx, z: cz }]);
          tripFace(V.clone());
          await tripPause(250);
          if (!(await garageTake(carton, carton))) break;
          await step([...(west ? [] : round.slice().reverse()), { x: lane, z: west ? cz : pz }, { x: lane, z: gz }, { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.6, z: gz }]);
          tripMood('Carrying the carton to the parts shelving');
          await wsWalkTo(site, { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.6, z: gz }, stand);
          tripFace(shelf[free].getWorldPosition(V).clone());
          await tripPause(250);
          await garageSetDown(shelf[free]);
          // (both in one save: it is on the shelving now and no longer on the pallet)
          obj.remove(carton);
          rec.left = liftCartonsLeft(rec) - 1;
          state.workshop.partsStock = free + 1;
          savePersistentBrainState();
          await wsWalkTo(site, stand, { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.6, z: gz });
          await step([{ x: lane, z: gz }]);
        }
      } finally { if (typeof wshLetGo === 'function') await wshLetGo(); }
      tripMood('Floor 2: back on the forklift');
      await step([{ x: lane, z: off.z - S.z }]);
      await liftSeatMove(mesh, null, true);
      if (!liftCartonsLeft(rec)) await flMastTo(v, () => ({ h: FL_CARRY_H, t: 0.08 }));
      return true;
    }
async function liftPartsTrip(next) {
      const v = theForklift(), { rec, obj } = next;
      if (!v || forkliftBusy) return false;
      const mesh = vehicleMeshes[v.id], had = liftCartonsLeft(rec);
      state.isPracticing = true;
      forkliftBusy = true;
      v.plugged = false;
      forkliftChargerShow(v);
      try {
        // (it stands in front of door 1 already, not at its charger: he walks up to it first)
        const door = siteToWorld(workshopSite(), WS_DOORS.vehicle.x, WORKSHOP_SITE.d / 2 + 4.2, 0);
        if (Math.hypot(v.x - door.x, v.z - door.z) <= 3 && !(await keloWalkUpTo(v))) return false;
        state.moodEmoji = '🏗️'; state.moodTitle = 'Fetching component reels off floor 2\'s high shelf with the forklift'; renderAllUI();
        await goIntoWorkshop({ vehicle: v, vehicleTour: [2], stops: [], goHome: site => liftPalletHome(site, v), atLanding: async (site, f) => {
          if (f !== 2 || !(await liftPartsTake(site, v, rec, obj))) return;
          if (liftCartonsLeft(rec) > 0) { await liftPalletSetDown(site, v, 2, obj, rec.what, rec); return; }
          state.workshop.pallets = (state.workshop.pallets || []).filter(q => q !== rec);
          v.flCrate = FL_EMPTY;
          savePersistentBrainState();
          tripMood('The pallet is empty: down with it');
        } });
        const n = had - liftCartonsLeft(rec);
        v.charge = Math.max(0, forkliftCharge(v) - 15);
        state.moodTitle = n ? 'Component reels on the parts shelving' : 'No parts fetched';
        state.speechBubble = n ? `${n === 1 ? 'A carton' : `${n} cartons`} of component reels moved to the parts shelving. ${liftCartonsLeft(rec) ? `${liftCartonsLeft(rec)} left on the pallet.` : 'That pallet is empty now.'}` : 'I couldn\'t get to the pallet on the shelf.';
        savePersistentBrainState();
        renderAllUI();
        return n > 0;
      } finally {
        forkliftBusy = false;
        state.isPracticing = false;
        if (mesh) mesh.updateMatrixWorld(true);
      }
    }
