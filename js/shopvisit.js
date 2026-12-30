// Kelo-bot-1 — js/shopvisit.js
// Loaded after explore.js and eyecam.js. Visiting the Workshop yourself: click the Workshop (or its
// pin, "Workshop: see every machine" in Places or the World tab), pick a machine in the list of them all, or the hangar, the north wing, a floor,
// a floor of the north building or one of the north yard's halls, then walk round it at Kelo-1's eye height: WASD / arrow keys and a mouse drag on a desktop,
// the joystick and a finger drag on a phone. The stairs, the freight elevator and the north building's
// 20 t freight lift take you between floors; the roof and the floors above you are hidden while you are inside so the room is lit.
// Looking at a machine (or clicking / tapping it) shows its status card, read live from the machine
// framework (js/machines.js and the machine files): what it is, what it is doing, what is loaded,
// what it last made. Kelo-1 carries on with his life meanwhile: nothing here changes his state.
// The camera mode is state.cameraMode = 'visit' (js/explore.js hands the frame to shopVisitFrame).
// The list of every machine, the search, and the spot each one is looked at from: js/visitlist.js.
// What belongs to the Workshop alone (its areas, floors, walls, machines, roofs) is in one place description, SV_PLACES.workshop;
// a second place to walk through is a second description (docs/VISIT-PLACES.md).

const SV_EYE = 1.55;            // eye height above the floor (Kelo-1's head)
const SV_R = 0.25;              // the visitor's half-width against walls and machines
const SV_WALK = 2.3, SV_RUN = 4.4;
const SV_FOV = 68;
// The north building's floors are 11 to 14 in a visit (its floor n is SV_NB + n), so a floor number
// says which building you are in as well as which storey: the Workshop's 1 to 3 (the hangar, the wing
// and the north yard's halls are on 1), the north building's 11 to 14.
const SV_NB = 10;
// The buildings you can visit, each with the area a "go there" button takes you to
const SV_BLDS = {
  shop: { name: 'Workshop', short: 'Workshop', icon: '🏭', entry: 'f1' },
  north: { name: 'North building', short: 'North bldg', icon: '🏗️', entry: 'n1' },
  hall: { name: 'Garage hall', short: 'Garage hall', icon: '🔧', entry: 'hall' },
  hangar2: { name: 'Big hangar', short: 'Big hangar', icon: '🛩️', entry: 'hangar2' }
};
// (the notes here are only the fallback: the chooser reads what is really in each area from the
// registries each time it opens, svAreaNote)
const SV_AREAS = [
  { key: 'hangar', bld: 'shop', icon: '✈️', name: 'Hangar & Assembly', short: 'Hangar', floor: 1, note: 'build bays, parking, bridge crane' },
  { key: 'wing', bld: 'shop', icon: '🛠️', name: 'North wing', short: 'Wing', floor: 1, note: 'welding, plasma table, racking, forklift charger' },
  { key: 'f1', bld: 'shop', icon: '1', name: 'Floor 1 (printing and finishing)', short: 'Floor 1', floor: 1, note: '3D printers, post-processing, waterjet, weld bay' },
  { key: 'f2', bld: 'shop', icon: '2', name: 'Floor 2 (electronics)', short: 'Floor 2', floor: 2, note: 'PCB line, laser' },
  { key: 'f3', bld: 'shop', icon: '3', name: 'Floor 3 (glass)', short: 'Floor 3', floor: 3, note: 'glass blowing studio' },
  { key: 'n1', bld: 'north', icon: '1', name: 'North building, floor 1 (large CNC mills)', short: 'Floor 1', floor: SV_NB + 1, note: 'Haas GM-2-5AX and VS-1, the VS-3 in its bay at the back, freight lift' },
  { key: 'n2', bld: 'north', icon: '2', name: 'North building, floor 2 (industrial 3D printing)', short: 'Floor 2', floor: SV_NB + 2, note: 'metal and powder printers, PolyJet, bead blaster, wire EDM, furnace' },
  { key: 'n3', bld: 'north', icon: '3', name: 'North building, floor 3 (woodshop)', short: 'Floor 3', floor: SV_NB + 3, note: 'woodworking machines with dust collection, bench, spray booth, the AltMill CNC router' },
  { key: 'n4', bld: 'north', icon: '4', name: 'North building, floor 4 (CNC routers)', short: 'Floor 4', floor: SV_NB + 4, note: 'CNC routers, dust collector, freight lift' },
  { key: 'hall', bld: 'hall', icon: '🔧', name: 'Garage hall (north yard)', short: 'Garage hall', floor: 1, note: 'car garage: two-post, four-post and column lifts, a plain bay, tire and brake machines, drive-through and wash bay' },
  { key: 'hangar2', bld: 'hangar2', icon: '🛩️', name: 'Big hangar (north yard)', short: 'Big hangar', floor: 1, note: '2 build bays, 3 parking bays, bridge crane' }
];
const SV_KIND = { printer: '3D printing', post: 'Post-processing', cnc: 'CNC', electronics: 'Electronics', garage: 'Garage', glass: 'Glass studio', wood: 'Woodshop' };
const SV_STATE_LABEL = { run: 'Running', injob: 'In a job', needs: 'Needs supplies', worn: 'Worn', idle: 'Idle', off: 'Off', away: 'Not here yet' };

// A place one can walk through. workshop is the one there is; docs/VISIT-PLACES.md says what each field is for.
const SV_PLACES = {
  workshop: {
    key: 'workshop', name: 'Workshop', title: 'See every machine', icon: '🏭', thing: 'machine', things: 'machines',
    sub: 'Tap a machine to go and look at it, or walk round a floor yourself. Kelo-1 carries on with his day.',
    blds: SV_BLDS, areas: SV_AREAS, entry: 'f1',
    ready: () => { if (typeof wsGroup === 'undefined') return false; if (!wsGroup && typeof buildWorkshop3D === 'function') buildWorkshop3D(); return Boolean(wsGroup); },
    geo: () => svWorkshopGeo(),
    floorY: f => WORKSHOP_PAD_Y + (f > SV_NB ? NORTH_BUILDING.floors[f - SV_NB - 1] : wsFloorY(f)),
    floorsOf: bld => bld === 'north' ? NORTH_BUILDING.floors.map((y, i) => SV_NB + 1 + i) : bld === 'shop' ? [1, 2, 3] : [],
    floorKey: f => f > SV_NB ? 'n' + (f - SV_NB) : 'f' + f,
    liftName: f => f > SV_NB ? '20 t freight lift' : 'Freight elevator',
    areaAt: (x, z, y) => svWorkshopAreaAt(x, z, y),
    areaNote: a => svWorkshopNote(a),
    targets: () => svWorkshopTargets(),
    boxes: (list, all) => svWorkshopBoxes(list, all),
    blocks: f => svWorkshopBlocks(f),
    sky: t => t.key === 'haasvs3' ? svGeo().areas.northBay : t.flat ? svGeo().areas[t.area] || null : null,   // (the mill's bay is hardly bigger than the mill; a build bay on a phone)
    cutaway: f => svWorkshopCutaway(f),
    uncut: () => svWorkshopUncut(),
    ensureFloor: f => svWorkshopEnsureFloor(f),
    ensureArea: key => svWorkshopEnsureArea(key),
    built: key => svWorkshopBuilt(key),
    enter: () => { if (typeof wsShowFloor1 === 'function' && typeof wsFloor1Wanted !== 'undefined' && !wsFloor1Wanted) wsShowFloor1(true); if (typeof wsUpdateLighting === 'function') wsUpdateLighting(); },
    frame: () => { if (typeof wsBuildQueued === 'function' && typeof wsQueue !== 'undefined' && wsQueue.length) wsBuildQueued(3); },
    leave: () => svWorkshopLeave()
  }
};
function svPlace() { return SV_PLACES[shopVisit.place] || SV_PLACES.workshop; }
// Another place: its own walls, things and buttons (never while one is in the first)
function svUsePlace(key) {
      if (!SV_PLACES[key] || shopVisit.on || key === shopVisit.place) return;
      shopVisit.place = key;
      shopVisit.geo = shopVisit.targets = shopVisit.roofs = null;
      if (typeof svPlaceDom === 'function') svPlaceDom();
    }

const shopVisit = {
  place: 'workshop', up: 0, sx: 0, sy: 0, back: false, fade: null, entering: false, stopKey: '', cardFull: false,
  on: false, floor: 1, x: 0, z: 0, yaw: 0, pitch: 0.12, zoom: 1,
  saved: null, prevMode: 'follow', entered: null, trans: null, stairCool: false,
  geo: null, roofs: null, targets: null, dyn: [], dynN: 0,
  looked: null, pinned: null, lastScan: 0, lastUi: 0, lastList: 0, lastDyn: 0, lastLook: 0,
  shift: false, bob: 0, phase: 0, liftShown: false, listOpen: false, filter: '', chip: 'all', builtUpper: {}, cardKey: '', area: ''
};
const _svV = new THREE.Vector3(), _svT = new THREE.Vector3(), _svDir = new THREE.Vector3(), _svHit = new THREE.Vector3();
const _svRay = new THREE.Ray();
for (let i = 0; i < 24; i++) shopVisit.dyn.push({ x: 0, z: 0, r: 0 });

function shopVisitActive() { return shopVisit.on; }

// --- Where you can walk -------------------------------------------------------------------------
// World rectangles per floor (the union is walkable; the visitor's square must stay inside it),
// circles round the machines, the stair and elevator zones, and where each area starts.
function svGeo() { return shopVisit.geo || (shopVisit.geo = svPlace().geo()); }
function svWorkshopGeo() {
      if (typeof wsGroup === 'undefined' || !wsGroup || typeof wsWingBounds !== 'function') return null;
      const S = WORKSHOP_SITE, H = WORKSHOP_HANGAR, b = wsWingBounds(), sd = WS_WING.doors.shop, hd = WS_WING.doors.hangar;
      const L = (x0, x1, z0, z1) => ({ x0: S.x + x0, x1: S.x + x1, z0: S.z + z0, z1: S.z + z1 });
      const lx0 = WS_LIFT.x - WS_LIFT.w / 2 - 0.1, lz0 = WS_LIFT.z - WS_LIFT.d / 2 - 0.1, ix = WS_IN.x, iz = WS_IN.z;
      const areas = {
        shop: L(-ix, ix, -iz, iz),
        wing: L(b.x0 + 0.2, b.x1 - 0.2, b.z0 + 0.2, b.z1 - 0.2),
        hangar: { x0: H.x - H.w / 2 + 0.3, x1: H.x + H.w / 2 - 0.3, z0: H.z - H.d / 2 + 0.3, z1: H.z + H.d / 2 - 0.3 }
      };
      // The north yard's garage hall and big hangar (js/workshopnorth.js), each its own walkable floor
      const inner = B => ({ x0: B.x - B.w / 2 + 0.3, x1: B.x + B.w / 2 - 0.3, z0: B.z - B.d / 2 + 0.3, z1: B.z + B.d / 2 - 0.3 });
      if (typeof GARAGE_HALL !== 'undefined') { areas.hall = inner(GARAGE_HALL); areas.hangar2 = inner(NORTH_HANGAR); }
      const rects = {
        1: [areas.shop, areas.wing, areas.hangar,
          L(sd.x - sd.w / 2 + 0.15, sd.x + sd.w / 2 - 0.15, b.z1 - 0.9, -iz + 0.9),                       // door 4, shop to wing
          { x0: areas.hangar.x1 - 0.9, x1: areas.wing.x0 + 0.9, z0: S.z + hd.z - hd.w / 2 + 0.2, z1: S.z + hd.z + hd.w / 2 - 0.2 }], // door 5, hangar to wing
        2: [L(-3.95, lx0, -iz, iz), L(lx0 - 0.6, ix, -iz, lz0), L(-7.75, -3.6, 6.55, iz), L(-7.75, -6.15, 3.0, iz)],
        3: [L(-ix, -6.0, -iz, 2.35), L(-6.15, lx0, -iz, iz), L(lx0 - 0.6, ix, -iz, lz0), L(-7.75, -6.0, 6.55, iz), L(-6.95, -6.0, 3.0, iz)]
      };
      const P = (lx, lz, yaw) => ({ x: S.x + lx, z: S.z + lz, yaw });
      // Walking into a flight of stairs takes you up or down it
      const zones = [
        { floor: 1, to: 2, r: L(-7.75, -6.95, 3.3, 6.6), arrive: P(-5.3, 6.95, Math.PI / 2) },
        { floor: 2, to: 1, r: L(-6.95, -6.15, 3.3, 6.6), arrive: P(-6.0, 6.9, Math.PI / 2) },
        { floor: 2, to: 3, r: L(-7.75, -6.95, 3.3, 6.6), arrive: P(-5.5, 6.9, Math.PI / 2) },
        { floor: 3, to: 2, r: L(-6.95, -6.15, 3.3, 6.6), arrive: P(-5.3, 6.95, Math.PI / 2) }
      ];
      // Stepping onto the freight elevator (its landing gate) offers a ride
      const lift = { 1: L(3.9, 7.7, 4.4, 6.1), 2: L(2.85, 3.75, ...WS_LIFT_GAP[2]), 3: L(2.85, 3.75, ...WS_LIFT_GAP[3]) };
      const liftSpot = f => f > SV_NB && geoN ? geoN.liftSpot : P(lx0 - 0.65, wsLiftGateZ(f), Math.PI);
      const toW = c => ({ x: S.x + c.x, z: S.z + c.z, r: c.r });
      // (the same obstacles his own indoor routes use: every machine in WORKSHOP_MACHINES, the
      // elevator's open edges, the deck columns; vehicles and Kelo-1 are added each frame instead)
      const obst = f => (typeof wsObstacles === 'function' ? wsObstacles(f) : workshopMachinesOn(f).flatMap(d => machineCircles(d)))
        .filter(c => f === 1 || c.r < 1.4);
      // (his routes keep the open edge over the high bay and the floor-3 stairwell fenced all along; you cross
      // them where the walkway bridge meets floor 2's deck and where the stair's top landing meets floor 3's:
      // the rectangles keep you on the bridge and the landing)
      const cross = { 2: L(-4.95, -3.85, 6.2, iz + 1), 3: L(-6.65, -5.65, 6.0, iz + 1) };
      const circles = { 1: obst(1).concat(svStationCircles()).map(toW) };
      [2, 3].forEach(f => { circles[f] = obst(f).map(toW).filter(c => !svIn(cross[f], c.x, c.z)); });
      // (the north halls' lifts, benches, cabinets and carts: their own world obstacles)
      if (areas.hall) { rects[1].push(areas.hall, areas.hangar2); worldObstacles.filter(o => o.north && !o.northBuilding && o.r && o.hw === undefined).forEach(o => circles[1].push({ x: o.x, z: o.z, r: o.r })); }
      // The north building's four floors (js/workshopnorth.js): each its own floor, SV_NB + n
      const geoN = svGeoNorth();
      if (geoN) {
        areas.north = geoN.area;
        areas.northBay = geoN.bayRects[0];
        for (let n = 1; n <= geoN.floors; n++) { rects[SV_NB + n] = n === 1 ? [...geoN.rects, ...geoN.bayRects] : geoN.rects; circles[SV_NB + n] = geoN.circles(n); lift[SV_NB + n] = geoN.lift; }
        zones.push(...geoN.zones);
      }
      const starts = {
        // (just inside the hall's drive-through door looking up its bays; the big hangar from its back wall toward the door)
        ...(areas.hall ? { hall: { floor: 1, x: GARAGE_HALL.x - 8, z: GARAGE_HALL.z + GARAGE_HALL.d / 2 - 1.5, yaw: Math.PI * 0.76 }, hangar2: { floor: 1, x: NORTH_HANGAR.x, z: NORTH_HANGAR.z + NORTH_HANGAR.d / 2 - 2, yaw: Math.PI } } : {}),
        hangar: { floor: 1, x: H.x + 5.5, z: H.z + 0.5, yaw: -Math.PI / 2 },
        wing: { floor: 1, ...P(-6.0, WS_WING.aisleZ, Math.PI / 2) },
        f1: { floor: 1, ...P(WS_DOORS.person.x, 6.4, Math.PI) },
        f2: { floor: 2, ...P(-3.3, 6.8, Math.PI - 0.45) },
        // (floor 3 from in front of the spray booth and drying rack, clear of both, down the room)
        f3: { floor: 3, ...P(-1.5, 5.8, Math.PI) },
        ...(geoN ? geoN.starts : {})
      };
      // Boxes round the buildings, for a click from outside
      const shopBox = new THREE.Box3(new THREE.Vector3(S.x - S.w / 2, WORKSHOP_PAD_Y, S.z + b.z0), new THREE.Vector3(S.x + S.w / 2, WORKSHOP_PAD_Y + WS_EAVE + 1.4, S.z + S.d / 2));
      const hangarBox = new THREE.Box3(new THREE.Vector3(H.x - H.w / 2, WORKSHOP_PAD_Y, H.z - H.d / 2), new THREE.Vector3(H.x + H.w / 2, WORKSHOP_PAD_Y + H.h + 1.2, H.z + H.d / 2));
      return { areas, rects, zones, lift, liftSpot, circles, starts, clickBoxes: [shopBox, hangarBox] };
    }

// The north building (NORTH_BUILDING, local x east, z south): the same open floor on every storey, inside
// the walls, less the lift shaft (against the north wall, its car open to the east behind a landing gate)
// and the stair (against the west wall, its floor landing open to the east). Walking onto the foot of the
// stair's up flight (the landing's west half) takes you up a floor, onto the top of the down flight (its
// east half) down one, arriving at the next floor's landing as Kelo-1 does (northStairPath). The machines,
// the columns under the decks (floors 1 to 3) and the stair's sides are in the way.
function svGeoNorth() {
      if (typeof NORTH_BUILDING === 'undefined' || typeof northStairGeom !== 'function') return null;
      const B = NORTH_BUILDING, X = B.x, Z = B.z, hx = B.w / 2, hz = B.d / 2, L = B.lift, G = northStairGeom(), m = 0.2;
      const N = (x0, x1, z0, z1) => ({ x0: X + x0, x1: X + x1, z0: Z + z0, z1: Z + z1 });
      const lx1 = L.x + L.w / 2, lz0 = L.z - L.d / 2, lz1 = L.z + L.d / 2, floors = B.floors.length;
      const rects = [
        N(lx1 + 0.25, hx - m, -hz + m, hz - m),            // east of the lift shaft, the whole length
        N(-hx + m, hx - m, lz1 + 0.25, G.z0),               // between the shaft and the stair
        N(G.x1, hx - m, G.z0, G.landZ),                     // beside the stair's flights
        N(-hx + m, hx - m, G.landZ, hz - m)                 // the stair's floor landing and everything south of it
      ];
      if (lz0 - 0.25 > -hz + m + 0.5) rects.push(N(-hx + m, hx - m, -hz + m, lz0 - 0.25));
      // (floor 1 goes on through the back wall's door into the VS-3's bay)
      const Y = B.bay, BD = B.doors.bay;
      const bayRects = [N(Y.x0 + m, Y.x1 - m, Y.z0 + m, Y.z1 - m), N(BD.x - BD.w / 2 + 0.15, BD.x + BD.w / 2 - 0.15, Y.z1 - 0.9, Y.z1 + 0.9)];
      const toW = c => ({ x: X + c.x, z: Z + c.z, r: c.r });
      const shaft = [];
      for (let x = -hx; x <= lx1 + 0.1; x += 0.4) shaft.push({ x, z: lz0 - 0.1, r: 0.2 }, { x, z: lz1 + 0.1, r: 0.2 });
      for (let z = lz0; z <= lz1 + 1e-6; z += 0.4) shaft.push({ x: lx1 + 0.1, z, r: 0.2 });     // (the landing gate: you ride, you don't walk in)
      const circles = n => [
        ...northMachinesOn(n).flatMap(d => machineCircles(d)),
        ...(n < floors ? northBuildingColumns().map(([x, z]) => ({ x, z, r: 0.32 })) : []),
        ...shaft, ...northStairCircles()
      ].map(toW);
      const door = (yaw) => ({ x: X + G.door.x, z: Z + G.door.z, yaw });
      const zones = [];
      for (let n = 1; n <= floors; n++) {
        const up = N(G.x0, G.x0 + G.fw, G.landZ, G.landZ + 0.75), down = N(G.x1 - G.fw, G.x1, G.landZ, G.landZ + 0.75);
        if (n < floors) zones.push({ floor: SV_NB + n, to: SV_NB + n + 1, r: up, arrive: door(Math.PI / 2) });
        if (n > 1) zones.push({ floor: SV_NB + n, to: SV_NB + n - 1, r: down, arrive: door(Math.PI / 2) });
      }
      // the lift's landing (in front of its gate); the spot a ride ends on, facing into the floor
      const lift = N(lx1 + 0.1, lx1 + 2.4, lz0 + 0.4, lz1 - 0.4);
      const liftSpot = { x: X + lx1 + 1.3, z: Z + L.z, yaw: Math.PI / 2 };
      const main = B.aisles[0];
      const starts = {};
      // floor 1 from just inside the south door, toward the mills west of the main aisle; the others from the lift landing
      starts.n1 = { floor: SV_NB + 1, x: X + main.x, z: Z + hz - 2.2, yaw: -Math.PI * 5 / 6 };
      for (let n = 2; n <= floors; n++) starts['n' + n] = { floor: SV_NB + n, ...liftSpot };
      // (floors 2 and 4: between the rows on the main aisle, looking down it past the machines)
      [2, 4].forEach(n => { if (floors >= n) starts['n' + n] = { floor: SV_NB + n, x: X + main.x, z: Z + lz1 + 2.5, yaw: 0 }; });
      // (floor 3, the woodshop: on the main aisle 4 units south of the AltMill, at the west row's north end, facing it)
      const am = typeof WORKSHOP_MACHINES !== 'undefined' && WORKSHOP_MACHINES.altmill && WORKSHOP_MACHINES.altmill.floor === 3 && WORKSHOP_MACHINES.altmill.at;
      if (floors >= 3 && am) starts.n3 = { floor: SV_NB + 3, x: X + main.x, z: Z + am.z + 4, yaw: Math.atan2(am.x - main.x, -4) };
      return { area: N(-hx, hx, -hz, hz), bayArea: N(Y.x0, Y.x1, Y.z0, Y.z1), rects, bayRects, circles, zones, lift, liftSpot, starts, floors };
    }

// The weld bay's screens and the work bench on floor 1 (stations are not machines)
function svStationCircles() {
      const out = [];
      ['weld', 'bench'].forEach(k => {
        const st = WORKSHOP_STATIONS[k];
        if (!st || st.floor !== 1 || !st.local) return;
        const r = Math.min(st.size.w, st.size.d) / 2 + 0.1, n = Math.max(1, Math.ceil(st.size.w / (2 * r)));
        for (let i = 0; i < n; i++) out.push({ x: n === 1 ? st.local.x : st.local.x - st.size.w / 2 + r + i * (st.size.w - 2 * r) / (n - 1), z: st.local.z, r });
      });
      return out;
    }

function svIn(r, x, z) { return x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1; }

function svPtIn(x, z, rects) {
      for (let i = 0; i < rects.length; i++) if (svIn(rects[i], x, z)) return true;
      return false;
    }

// The visitor's square (and its middle) inside the floor's walkable rectangles
function svInRects(x, z, floor) {
      const rs = shopVisit.geo.rects[floor];
      return svPtIn(x, z, rs) && svPtIn(x - SV_R, z - SV_R, rs) && svPtIn(x + SV_R, z - SV_R, rs) && svPtIn(x - SV_R, z + SV_R, rs) && svPtIn(x + SV_R, z + SV_R, rs);
    }

function svFloorY(floor) { return svPlace().floorY(floor); }

// The visit floor at a height (and, given x and z, in the north building when it is there)
function svFloorOfY(y, x, z) {
      const h = y - WORKSHOP_PAD_Y;
      if (Number.isFinite(x) && svInNorth(x, z)) {
        const F = NORTH_BUILDING.floors;
        let n = 1;
        for (let i = 1; i < F.length; i++) if (h > F[i] - 1.5) n = i + 1;
        return SV_NB + n;
      }
      return h < 3 ? 1 : h < 10 ? 2 : 3;
    }

function svInNorth(x, z) {
      if (typeof NORTH_BUILDING === 'undefined') return false;
      const B = NORTH_BUILDING;
      const lx = x - B.x, lz = z - B.z, Y = B.bay;   // (the VS-3's bay behind it is part of its floor 1)
      return (Math.abs(lx) < B.w / 2 && Math.abs(lz) < B.d / 2) || Boolean(Y && lx > Y.x0 && lx < Y.x1 && lz > Y.z0 && lz <= Y.z1);
    }

// The area key of a floor when nothing better is known ('f2', 'n4')
function svFloorKey(floor) { return svPlace().floorKey(floor); }

// A machine's building frame: the north building's machines are placed in its own (NORTH_BUILDING)
function svMachineSite(def) { return def && def.building === 'hall' ? GARAGE_HALL : def && def.building === 'north' ? NORTH_BUILDING : WORKSHOP_SITE; }
function svMachineFloor(def) { return def.building === 'north' ? SV_NB + (def.floor || 1) : def.floor || 1; }
function svMachineModel(def) {
      const m = def.building === 'hall' ? (typeof hallModels !== 'undefined' ? hallModels[def.key] : null) : def.building === 'north' ? (typeof wnModels !== 'undefined' ? wnModels[def.key] : null) : (typeof wsModels !== 'undefined' ? wsModels[def.key] : null);
      return m && m.parent ? m : null;
    }

// Moving things to walk round: Kelo-1 himself and the vehicles on this floor (no allocations)
function svFillDynamic(floor) {
      const d = shopVisit.dyn;
      let n = 0;
      const fy = svFloorY(floor);
      if (keloGroup && Math.abs(keloGroup.position.y - fy) < 1.6 && svPtIn(keloGroup.position.x, keloGroup.position.z, shopVisit.geo.rects[floor])) { d[n].x = keloGroup.position.x; d[n].z = keloGroup.position.z; d[n].r = 0.45; n++; }
      const vs = state.vehicles || [];
      for (let i = 0; i < vs.length && n < d.length; i++) {
        const v = vs[i], m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
        const x = m ? m.position.x : v.x, z = m ? m.position.z : v.z, y = m ? m.position.y : WORKSHOP_PAD_Y;
        // (only what stands on your floor, inside: a car parked outside the wall is not in your way)
        if (!Number.isFinite(x) || Math.abs(y - fy) > 1.6 || Math.abs(x - shopVisit.x) > 40 || Math.abs(z - shopVisit.z) > 40 || !svPtIn(x, z, shopVisit.geo.rects[floor])) continue;
        d[n].x = x; d[n].z = z; d[n].r = /fork ?lift/i.test(v.name) ? 0.95 : v.kind === 'bike' ? 0.6 : 1.3;
        n++;
      }
      shopVisit.dynN = n;
    }

function svBlocked(x, z, floor) {
      const cs = shopVisit.geo.circles[floor];
      for (let i = 0; i < cs.length; i++) { const c = cs[i], dx = x - c.x, dz = z - c.z, m = c.r + SV_R * 0.6; if (dx * dx + dz * dz < m * m) return c; }
      for (let i = 0; i < shopVisit.dynN; i++) { const c = shopVisit.dyn[i], dx = x - c.x, dz = z - c.z, m = c.r + SV_R * 0.6; if (dx * dx + dz * dz < m * m) return c; }
      return null;
    }

function svFree(x, z, floor) { return svInRects(x, z, floor) && !svBlocked(x, z, floor); }

// The nearest free spot to (x, z) on a floor, looking outward in rings
function svFindFree(x, z, floor, maxR = 3.5) {
      if (svFree(x, z, floor)) return { x, z };
      for (let r = 0.4; r <= maxR; r += 0.4) {
        for (let k = 0; k < 16; k++) {
          const a = k / 16 * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
          if (svFree(px, pz, floor)) return { x: px, z: pz };
        }
      }
      return null;
    }

// One step: slide along walls (each axis on its own), then out of anything round in the way
function svMove(dx, dz) {
      const v = shopVisit, f = v.floor, ox = v.x, oz = v.z;
      if (svInRects(v.x + dx, v.z, f)) v.x += dx;
      if (svInRects(v.x, v.z + dz, f)) v.z += dz;
      for (let pass = 0; pass < 2; pass++) {
        const c = svBlocked(v.x, v.z, f);
        if (!c) break;
        const ex = v.x - c.x, ez = v.z - c.z, d = Math.hypot(ex, ez) || 0.001, m = c.r + SV_R * 0.6 + 0.001;
        const px = c.x + ex / d * m, pz = c.z + ez / d * m;
        if (svInRects(px, pz, f)) { v.x = px; v.z = pz; } else { v.x = ox; v.z = oz; break; }
      }
    }

// Which area a world point is in: { key, floor, label } or null (outside)
function svAreaAt(x, z, y) { return svPlace().areaAt(x, z, y); }
function svWorkshopAreaAt(x, z, y) {
      const g = svGeo();
      if (!g) return null;
      const floor = svFloorOfY(y, x, z);
      let key = null;
      if (floor > SV_NB) key = svFloorKey(floor);
      else if (floor === 1 && svIn(g.areas.hangar, x, z)) key = 'hangar';
      else if (floor === 1 && g.areas.hall && svIn(g.areas.hall, x, z)) key = 'hall';
      else if (floor === 1 && g.areas.hangar2 && svIn(g.areas.hangar2, x, z)) key = 'hangar2';
      else if (floor === 1 && svIn(g.areas.wing, x, z)) key = 'wing';
      else if (svIn(g.areas.shop, x, z)) key = 'f' + floor;
      if (!key) return null;
      const a = SV_AREAS.find(ar => ar.key === key);
      if (!a) return null;
      let label = a.key[0] !== 'f' ? a.name : a.short;
      if (key[0] === 'f') {
        // name the corner by the nearest machine's kind (Floor 2: Garage)
        let best = null, bd = 16;
        workshopMachinesOn(floor).forEach(d => {
          const dd = (WORKSHOP_SITE.x + d.at.x - x) ** 2 + (WORKSHOP_SITE.z + d.at.z - z) ** 2;
          if (dd < bd && SV_KIND[d.kind]) { bd = dd; best = d; }
        });
        if (best) label += ` (${SV_KIND[best.kind]})`;
      }
      return { key, floor, label };
    }

// --- Things you can look at -------------------------------------------------------------------------
// Every machine with a place, the freight elevator, the forklift, vehicles and builds in the hangar.
// Each has a box (world) to aim at; machines use their built model's box when there is one.
function svTargets() {
      if (shopVisit.targets) return shopVisit.targets;
      shopVisit.targets = svPlace().targets();
      svUpdateBoxes(true);
      return shopVisit.targets;
    }
function svWorkshopTargets() {
      const out = [];
      Object.values(WORKSHOP_MACHINES).forEach(def => {
        if (!def.at || (def.building && !/^(north|hall)$/.test(def.building))) return;
        const area = svMachineArea(def), floor = svMachineFloor(def);
        out.push({ key: def.key, type: 'machine', def, floor, area, name: def.name, icon: def.emoji || svKindIcon(def.kind), box: new THREE.Box3(), model: undefined });
      });
      out.push({ key: 'elevator', type: 'elevator', floor: 0, area: 'shop', listArea: 'f1', name: 'Freight elevator', icon: '🛗', box: new THREE.Box3() });
      if (typeof NORTH_BUILDING !== 'undefined') out.push({ key: 'nlift', type: 'nlift', floor: 0, area: 'north', listArea: 'n1', front: Math.PI / 2, name: 'Freight lift (20 t)', icon: '🛗', box: new THREE.Box3() });
      out.push({ key: 'forklift', type: 'forklift', floor: 1, area: 'wing', name: 'Forklift', icon: '🏗️', box: new THREE.Box3() });
      if (typeof svWorkshopStations === 'function') out.push(...svWorkshopStations());
      return out;
    }

// Which area a machine stands in (its key in SV_AREAS)
function svMachineArea(def) {
      if (def.building === 'hall') return 'hall';
      if (def.building === 'north') return 'n' + (def.floor || 1);
      const S = WORKSHOP_SITE, a = svGeo() && svAreaAt(S.x + def.at.x, S.z + def.at.z, svFloorY(def.floor || 1) + 0.2);
      return a ? a.key : (def.floor || 1) === 1 ? (def.at.z < -S.d / 2 ? 'wing' : 'f1') : 'f' + def.floor;
    }

// What is in an area, for the chooser, read from the registries (WORKSHOP_MACHINES, WORKSHOP_STATIONS,
// WORKSHOP_HANGAR_BAYS, WS_WING.spots), so new machines, bays and halls show without changes here
function svAreaNote(a) { return svPlace().areaNote(a); }
function svWorkshopNote(a) {
      const S = WORKSHOP_SITE, bits = [];
      const add = b => { if (b && !bits.includes(b)) bits.push(b); };
      const areaOf = (lx, lz, floor) => {
        const g = svGeo(), r = g && svAreaAt(S.x + lx, S.z + lz, svFloorY(floor) + 0.2);
        return r ? r.key : floor === 1 ? (lz < -S.d / 2 ? 'wing' : 'f1') : 'f' + floor;
      };
      Object.values(WORKSHOP_MACHINES).forEach(d => {
        if (!d.at || (d.building && !/^(north|hall)$/.test(d.building))) return;
        if ((d.building ? svMachineArea(d) : areaOf(d.at.x, d.at.z, d.floor)) === a.key) add(svKindLabel(d));
      });
      Object.values(WORKSHOP_STATIONS).forEach(st => {
        if (!st.local || st.world || !/bay|bench/i.test(st.label || '')) return;
        if (areaOf(st.local.x, st.local.z, st.floor || 1) === a.key && !/lift bay|assembly/i.test(st.label)) add(st.label.toLowerCase());
      });
      if (a.key === 'hangar' && typeof WORKSHOP_HANGAR_BAYS !== 'undefined') {
        const n = k => WORKSHOP_HANGAR_BAYS.filter(b => b.kind === k).length;
        if (n('build')) add(`${n('build')} build bay${n('build') > 1 ? 's' : ''}`);
        if (n('parking')) add('parking');
        add('bridge crane');
      }
      // (an empty storey of the north building: what you can do there is take the stair or the lift)
      if (a.bld === 'north' && !bits.length) { add('empty storey'); add('stair'); add('20 t freight lift'); }
      if (a.key === 'hall' && typeof GARAGE_HALL_BAYS !== 'undefined') {
        const kind = { through: 'drive-through bay', bay: 'garage bay', lift: 'heavy lift', wash: 'wash bay' };
        GARAGE_HALL_BAYS.forEach(bay => add(kind[bay.kind] || bay.kind));
      }
      if (a.key === 'hangar2' && typeof NORTH_HANGAR_BAYS !== 'undefined') {
        const n = k => NORTH_HANGAR_BAYS.filter(bay => bay.kind === k).length;
        if (n('build')) add(`${n('build')} build bay${n('build') > 1 ? 's' : ''}`);
        if (n('parking')) add(`${n('parking')} parking bay${n('parking') > 1 ? 's' : ''}`);
        add('bridge crane');
      }
      if (a.key === 'wing' && WS_WING.spots) {
        if (WS_WING.spots.rack || WS_WING.spots.barRack) add('racking');
        if (WS_WING.spots.charger) add('forklift charger');
      }
      return bits.length ? bits.join(', ') : a.note;
    }

// A machine's kind for the notes; the north building's CNC machines are routers (floor 4) and the
// gantry mill (floor 1), named as such
function svKindLabel(d) {
      if (d.key === 'plasma') return 'plasma table';
      if (d.building === 'north' && d.kind === 'cnc') return d.mill ? 'CNC mills' : 'CNC routers';
      return SV_KIND[d.kind] || d.kind;
    }

function svCap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function svKindIcon(kind) {
      return { printer: '🖨️', post: '🧽', cnc: '🛠️', electronics: '🔌', garage: '🚗', glass: '🔥', wood: '🪵' }[kind] || '⚙️';
    }

function svSetBox(box, cx, y0, cz, hx, h, hz) {
      box.min.set(cx - hx, y0, cz - hz);
      box.max.set(cx + hx, y0 + h, cz + hz);
    }

// Boxes for the machines (when their models change) and the things that move. A second or so apart.
function svUpdateBoxes(all = false) { if (shopVisit.targets) svPlace().boxes(shopVisit.targets, all); }
function svWorkshopBoxes(list, all) {
      const S = WORKSHOP_SITE;
      for (const t of list) {
        if (t.fixed) continue;
        if (t.type === 'machine') {
          const live = svMachineModel(t.def);
          if (!all && live === t.model) continue;
          t.model = live;
          if (live) { live.updateMatrixWorld(true); t.box.setFromObject(live); if (!t.box.isEmpty()) continue; }
          const d = t.def, sz = d.size || { w: 1, h: 1.2, d: 1 }, a = d.at.ry || 0, MS = svMachineSite(d);
          const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
          svSetBox(t.box, MS.x + d.at.x, svFloorY(t.floor), MS.z + d.at.z, c * sz.w / 2 + s * sz.d / 2, sz.h || 1.2, s * sz.w / 2 + c * sz.d / 2);
        } else if (t.type === 'nlift') {
          // (the north building's car, or its landing gate on your floor while the car is on another)
          const B = NORTH_BUILDING, car = northLiftCar(), y = svNorthLiftY();
          let by = WORKSHOP_PAD_Y + y;
          if (shopVisit.on && shopVisit.floor > SV_NB && Math.abs(by - svFloorY(shopVisit.floor)) > 0.2) by = svFloorY(shopVisit.floor);
          svSetBox(t.box, B.x + car.cx, by - 0.15, B.z + B.lift.z, car.w / 2, car.h, car.d / 2);
        } else if (t.type === 'elevator') {
          // (the car, or its shaft and landing gate on your floor while the car is on another)
          let y = svFloorY(1) + (typeof workshopTrip !== 'undefined' ? workshopTrip.liftY || 0 : 0);
          if (shopVisit.on && svFloorOfY(y + 0.2) !== shopVisit.floor) y = svFloorY(shopVisit.floor);
          svSetBox(t.box, S.x + WS_LIFT.x, y - 0.15, S.z + WS_LIFT.z, WS_LIFT.w / 2, 1.25, WS_LIFT.d / 2);
        } else if (t.type === 'forklift') {
          const v = typeof theForklift === 'function' ? theForklift() : null;
          const m = v && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
          const C = typeof FORKLIFT_CHARGER !== 'undefined' ? FORKLIFT_CHARGER : { x: S.x - 7.5, z: S.z - 8.4 };
          const x = m ? m.position.x : v ? v.x : C.x, z = m ? m.position.z : v ? v.z : C.z, y = m ? m.position.y : svFloorY(1);
          svSetBox(t.box, x, y - 0.1, z, v ? 1.1 : 0.5, v ? 2.3 : 1.6, v ? 1.1 : 0.5);
          t.floor = svFloorOfY(y, x, z);
          const a = svAreaAt(x, z, y);
          t.area = a ? a.key : 'outside';
          t.name = v ? plainItemSv(v.name) : 'Forklift charger';
        } else if (t.type === 'station' && t.measure) t.measure(t, all);
      }
      svUpdateParked();
    }

function plainItemSv(name) {
      const s = String(name || '').replace(/^(an?|the|some|my)\s+/i, '');
      return s.charAt(0).toUpperCase() + s.slice(1);
    }

// Vehicles parked inside and builds in the hangar's bays (a few at most), kept by id
function svUpdateParked() {
      const list = shopVisit.targets, keep = new Set();
      const add = (key, make) => {
        keep.add(key);
        let t = list.find(o => o.key === key);
        if (!t) { t = { key, box: new THREE.Box3(), ...make() }; list.push(t); }
        return t;
      };
      (state.vehicles || []).forEach(v => {
        if (/fork ?lift/i.test(v.name)) return;
        const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
        const x = m ? m.position.x : v.x, z = m ? m.position.z : v.z, y = m ? m.position.y : WORKSHOP_PAD_Y;
        if (!Number.isFinite(x)) return;
        const a = svAreaAt(x, z, y);
        if (!a) return;
        const t = add('veh-' + v.id, () => ({ type: 'vehicle', vehicle: v, icon: '🚙' }));
        t.vehicle = v; t.floor = a.floor; t.area = a.key; t.name = plainItemSv(v.name);
        svSetBox(t.box, x, y - 0.1, z, 1.3, 2.2, 1.3);
      });
      (state.buildProjects || []).forEach(p => {
        if (!p || !p.site || !p.site.inWorkshop || p.status === 'finished') return;
        const t = add('build-' + p.id, () => ({ type: 'build', project: p, icon: '🛩️', floor: 1, area: 'hangar' }));
        t.project = p;
        t.name = (p.bom && p.bom.name) || 'A build';
        const m = typeof assemblyMeshes !== 'undefined' ? assemblyMeshes[p.id] : null;
        if (m && m.parent) { m.updateMatrixWorld(true); t.box.setFromObject(m); }
        if (!m || t.box.isEmpty()) svSetBox(t.box, p.site.x, WORKSHOP_PAD_Y, p.site.z, (p.site.w || 3) / 2, 1.5, (p.site.d || 3) / 2);
        const a = svAreaAt(p.site.x, p.site.z, WORKSHOP_PAD_Y + 0.2);
        if (a) t.area = a.key;
      });
      for (let i = list.length - 1; i >= 0; i--) if ((list[i].type === 'vehicle' || list[i].type === 'build') && !keep.has(list[i].key)) list.splice(i, 1);
    }

// Which target a ray meets first (on the visitor's floor), within maxDist. Small things win over
// the big bench or bay they stand in when both are hit at about the same distance.
function svPick(ray, maxDist = 9) {
      const list = svTargets();
      let best = null, bestD = Infinity, bestVol = Infinity;
      for (const t of list) {
        if (t.floor && t.floor !== shopVisit.floor) continue;
        if (!ray.intersectBox(t.box, _svHit)) continue;
        const d = _svHit.distanceTo(ray.origin);
        if (d > maxDist) continue;
        const s = t.box.max.x - t.box.min.x, u = t.box.max.z - t.box.min.z, vol = s * u * (t.box.max.y - t.box.min.y);
        if (d < bestD - 0.6 || (d < bestD + 0.6 && vol < bestVol)) { best = t; bestD = Math.min(d, bestD); bestVol = vol; }
      }
      return best;
    }

// --- Status, read from the machine framework -----------------------------------------------------------
// A station that belongs to a bigger job (the tire changer to the garage, the reflow oven to the PCB
// line) gets its supplies, jobs and log from that job's definition.
function svJobDef(def) {
      const p = def.learnAs && WORKSHOP_MACHINES[def.learnAs];
      return p && p !== def && (p.plan || p.needs || p.needsFor) ? p : def;
    }

function svAgo(at) {
      if (!Number.isFinite(at)) return '';
      const m = Math.round((Date.now() - at) / 60000);
      if (m < 1) return 'just now';
      if (m < 60) return `${m} min ago`;
      const h = Math.round(m / 60);
      return h < 36 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
    }

// The supplies a machine takes and what he has of each: [{ label, have, awaited, note, kind }]
function svSupplies(job) {
      if (typeof jobNeeds !== 'function') return [];
      return jobNeeds(job).map(k => {
        const s = WORKSHOP_SUPPLIES[k];
        const have = typeof supplyOwned === 'function' ? supplyOwned(k) : null;
        let note = '';
        if (have === 'filament' && typeof totalFilament === 'function') {
          const spools = typeof printerState === 'function' ? printerState().spools.filter(sp => sp.grams > 0).length : 0;
          note = `${Math.round(totalFilament())} g on ${spools} spool${spools === 1 ? '' : 's'}`;
        } else if (have && typeof supplyNote === 'function') note = supplyNote(have);
        const label = have && have !== 'filament' ? plainItemSv(have) : plainItemSv(s ? s.ask : k);
        return { key: k, label, have: Boolean(have), awaited: !have && typeof supplyAwaited === 'function' && supplyAwaited(k), note, kind: s ? s.kind : '' };
      });
    }

// Everything the card shows for a machine
function svMachineInfo(def) {
      const job = svJobDef(def);
      const known = typeof machineKnown === 'function' && machineKnown(def.key);
      const run = typeof workshopJobRunning !== 'undefined' ? workshopJobRunning : null;
      const trip = typeof workshopTrip !== 'undefined' ? workshopTrip : {};
      const stop = trip.active ? trip.stop : null;
      // he is working at it: the trip's stop names it, or (stops that only name a spot) he stands at it
      // during its job
      let here = Boolean(stop && stop.key === def.key);
      // (in the north building his trip is wnJobTrip, on its own floors)
      const nb = def.building === 'north', nt = typeof wnJobTrip !== 'undefined' ? wnJobTrip : {};
      const onFloor = nb ? nt.active && nt.floor === (def.floor || 1) : trip.active && trip.floor === def.floor;
      if (!here && onFloor && run && run.key === job.key && def.at && typeof indoorTrip !== 'undefined' && indoorTrip.pos) {
        const MS = svMachineSite(def), sd = machineStand(def), kx = indoorTrip.pos.x - MS.x, kz = indoorTrip.pos.z - MS.z;
        here = Math.hypot(kx - sd.x, kz - sd.z) < 1.3 || Math.hypot(kx - def.at.x, kz - def.at.z) < Math.max(def.size ? Math.max(def.size.w, def.size.d) / 2 : 0.6, 0.6) + 0.9;
      }
      const supplies = svSupplies(job);
      const missing = supplies.filter(s => !s.have);
      const worn = supplies.filter(s => s.have && s.kind === 'tooling' && /^([01]) of \d+ left/.test(s.note));
      let st = 'idle', text = 'Idle: ready for a job';
      let progress = null, jobTitle = '';
      if (here || (run && run.key === def.key)) {
        st = 'run';
        jobTitle = (run && run.title) || state.moodTitle || '';
        text = here ? `Running: ${state.moodTitle || 'working'}` : 'Running a job (Kelo-1 is at another station of it)';
        if (stop && stop.n) {
          const a = trip.anim, frac = a && a.t0 >= stop.t0 ? Math.min(1, (performance.now() - a.t0) / a.ms) : 0;
          progress = stop.key === def.key || stop.i > 0 ? Math.min(0.99, (stop.i + frac) / stop.n) : Math.min(0.99, frac / stop.n);
        } else progress = 0.02;
      } else if (run && run.key === job.key && job !== def) {
        st = 'injob'; jobTitle = run.title || ''; text = 'Part of the job running now';
      } else if (svAway(def)) {
        st = 'away'; text = 'Not here yet: Kelo-1 still has to bring it in';
      } else if (!known) {
        st = 'off'; text = "Off: Kelo-1 hasn't learned this machine yet";
      } else if (missing.length) {
        st = 'needs'; text = `Needs supplies: ${missing.map(s => s.label).slice(0, 3).join(', ')}${missing.length > 3 ? ` and ${missing.length - 3} more` : ''}`;
      } else if (worn.length) {
        st = 'worn'; text = `Worn: ${worn.map(s => `${s.label} (${s.note})`).join(', ')}`;
      }
      const log = typeof workshopState === 'function' ? workshopState().log : [];
      const last = log.find(l => l.key === def.key || l.key === job.key) || null;
      const lvl = typeof machineLevel === 'function' ? Math.max(machineLevel(def.key), machineLevel(job.key)) : 0;
      let condition = worn.length ? `Tooling worn: ${worn.map(s => s.label).join(', ')}` : '';
      if (def.kind === 'garage' && typeof garageServiceDue === 'function') {
        const due = garageServiceDue();
        if (due) condition = (condition ? condition + '. ' : '') + `Waiting work: ${due.why}`;
      }
      return { st, text, progress, jobTitle, supplies, last, lvl, known, condition, job };
    }

function svInfoFor(t) {
      if (t.type === 'machine') return svMachineInfo(t.def);
      if (t.type === 'elevator') return svLiftInfo();
      if (t.type === 'nlift') return svNorthLiftInfo();
      if (t.type === 'forklift') return svForkliftInfo();
      if (t.type === 'vehicle') return svVehicleInfo(t.vehicle);
      if (t.type === 'build') return svBuildInfo(t.project);
      return { st: '', text: '' };   // (a bench, a bay, a room: it has no state of its own)
    }

function svLiftInfo() {
      const trip = typeof workshopTrip !== 'undefined' ? workshopTrip : { liftY: 0 };
      const y = trip.liftY || 0, heights = [0, WS_F2 - WS_F1, WS_F3 - WS_F1];
      const i = heights.findIndex(h => Math.abs(h - y) < 0.08);
      const at = i >= 0 ? `At floor ${i + 1}` : `Moving, between floor ${y < heights[1] ? 1 : 2} and ${y < heights[1] ? 2 : 3}`;
      let riders = '';
      if (trip.active && typeof indoorTrip !== 'undefined' && indoorTrip.pos && typeof wsOnLift === 'function') {
        const onIt = wsOnLift({ x: indoorTrip.pos.x - WORKSHOP_SITE.x, z: indoorTrip.pos.z - WORKSHOP_SITE.z });
        if (onIt) riders = trip.vehicle ? `Kelo-1 and the ${plainItemSv(trip.vehicle.name).toLowerCase()} are on it` : 'Kelo-1 is riding it';
      }
      return { st: i >= 0 ? 'idle' : 'run', text: `${at}${riders ? `. ${riders}` : ''}`, facts: [['Platform', '4.0 x 9.3 m, 4,500 kg'], ['Floors', '1, 2 and 3']] };
    }

// The north building's freight lift car: its floor's height (local, above the pad)
function svNorthLiftY() {
      const g = typeof wnBuilt !== 'undefined' ? wnBuilt.north : null, cab = g && g.userData.liftCab;
      return cab ? cab.position.y : NORTH_BUILDING.floors[((typeof wnJobTrip !== 'undefined' && wnJobTrip.liftFloor) || 1) - 1];
    }

function svNorthLiftInfo() {
      const B = NORTH_BUILDING, L = B.lift, F = B.floors, y = svNorthLiftY(), car = northLiftCar();
      const i = F.findIndex(h => Math.abs(h - y) < 0.08);
      let at = `At floor ${i + 1}`;
      if (i < 0) { let k = 0; while (k < F.length - 2 && y > F[k + 1]) k++; at = `Moving, between floor ${k + 1} and ${k + 2}`; }
      const m = v => (v / 1.6).toFixed(2).replace(/\.?0+$/, '');
      return { st: i >= 0 ? 'idle' : 'run', text: at, facts: [['Car', `${m(car.d)} x ${m(car.w)} m, ${L.kg.toLocaleString('en-US')} kg`], ['Speed', `${L.mps} m/s`], ['Floors', `1 to ${F.length}`]] };
    }

function svForkliftInfo() {
      const v = typeof theForklift === 'function' ? theForklift() : null;
      if (!v) return { st: 'off', text: "No forklift yet. He asks for one once he's done a few Workshop jobs.", facts: [['Charger', 'In the north wing']] };
      const charge = Math.round(typeof forkliftCharge === 'function' ? forkliftCharge(v) : v.charge || 0);
      const busy = typeof forkliftBusy !== 'undefined' && forkliftBusy;
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      const x = m ? m.position.x : v.x, z = m ? m.position.z : v.z, y = m ? m.position.y : WORKSHOP_PAD_Y;
      const a = svAreaAt(x, z, y);
      const where = a ? a.label : 'outside the Workshop';
      const st = busy ? 'run' : charge < 15 && !v.plugged ? 'needs' : 'idle';
      const text = busy ? `Running: ${state.moodTitle || 'moving a pallet'}` : v.plugged ? 'Charging on its charger' : charge < 15 ? 'Battery low: needs charging' : 'Parked';
      const pallets = (state.workshop && state.workshop.pallets) || [];
      return { st, text, battery: charge, facts: [['Battery', `${charge}%${v.plugged ? ' (charging)' : ''}`], ['Where', where], ['Last pallet', pallets[0] ? `${pallets[0].what}, ${svAgo(pallets[0].at)}` : 'none yet']] };
    }

function svVehicleInfo(v) {
      const driving = state.riding === v.id || (typeof workshopTrip !== 'undefined' && workshopTrip.vehicle === v);
      const cond = typeof vehicleCondition === 'function' && typeof garageVehicles === 'function' && garageVehicles().includes(v) ? vehicleCondition(v) : null;
      const m = typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
      const x = m ? m.position.x : v.x, z = m ? m.position.z : v.z;
      const bay = typeof workshopHangarBays === 'function' ? workshopHangarBays().find(b => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) : null;
      const facts = [['Parked in', bay ? plainItemSv(bay.label.toLowerCase()) : (svAreaAt(x, z, m ? m.position.y : 0) || {}).label || 'the Workshop']];
      if (Number.isFinite(v.fuel)) facts.push(['Fuel', `${Math.round(v.fuel)}%`]);
      if (cond !== null) facts.push(['Condition', `${cond}%`]);
      return { st: driving ? 'run' : cond !== null && cond < 40 ? 'worn' : 'idle', text: driving ? 'Kelo-1 is driving it' : cond !== null && cond < 40 ? 'Due a service in the garage' : 'Parked', facts };
    }

function svBuildInfo(p) {
      const pct = typeof bomPercentBuilt === 'function' && p.bom ? bomPercentBuilt(p.bom) : null;
      const facts = [['Status', p.status || 'building'], ['Bay', plainItemSv(String((p.site && (p.site.label || p.site.key)) || 'hangar').toLowerCase())]];
      if (pct !== null) facts.push(['Built', `${pct}%`]);
      return { st: p.status === 'complete' ? 'idle' : 'run', text: p.status === 'gathering' ? 'Gathering parts' : p.status === 'testing' ? 'Being tested' : p.status === 'complete' ? 'Complete' : 'Being built', progress: pct !== null ? pct / 100 : null, facts };
    }

// --- The status card --------------------------------------------------------------------------------
function svCardHtml(t, pinned) {
      const info = svInfoFor(t);
      const e = s => escapeHtml(String(s == null ? '' : s));
      const title = svName(t), purpose = svPurpose(t);
      let model = '';
      if (t.type === 'machine') {
        const d = t.def;
        model = d.name.toLowerCase() !== title.toLowerCase() ? d.name : SV_KIND[d.kind] || '';
      } else if (t.type === 'elevator') model = 'Platform lift, floors 1-2-3';
      else if (t.type === 'nlift') model = `Freight lift, floors 1-${NORTH_BUILDING.floors.length}`;
      else if (t.type === 'forklift') model = 'Electric workshop forklift';
      else if (t.type === 'vehicle') model = 'Parked in the Workshop';
      else if (t.type === 'build') model = 'Build in the hangar';
      const pct = info.progress !== null && info.progress !== undefined ? Math.round(info.progress * 100) : null;
      const rows = [];
      if (t.type === 'machine') {
        if (info.supplies.length) {
          rows.push(`<div class="sv-sect">Supplies and materials</div><ul class="sv-supplies">${info.supplies.map(s => `<li class="${s.have ? 'sv-have' : s.awaited ? 'sv-wait' : 'sv-miss'}"><span class="sv-dot" aria-hidden="true"></span><span class="sv-sup-name">${e(s.label)}</span><span class="sv-sup-note">${e(s.have ? s.note || 'loaded' : s.awaited ? 'on its way' : 'missing')}</span></li>`).join('')}</ul>`);
        } else rows.push('<div class="sv-sect">Supplies and materials</div><div class="sv-muted">Takes nothing of its own</div>');
        const facts = [['Last job', info.last ? `${info.last.what}, ${info.last.ok ? 'finished' : 'failed'} ${svAgo(info.last.at)}` : 'none yet'], ['His skill', info.known ? `Level ${info.lvl}` : 'not learned']];
        if (info.condition) facts.push(['Condition', info.condition]);
        info.facts = facts;
      }
      if (info.facts) rows.push(`<dl class="sv-facts">${info.facts.map(([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`).join('')}</dl>`);
      if (t.type === 'machine' && pinned && t.def) {
        const k = e(t.def.key);
        const acts = !info.known
          ? `<button type="button" data-sv-act="learn" data-sv-key="${k}" class="sv-btn sv-btn-on">📘 Learn ${e(title)}</button>`
          : `<button type="button" data-sv-act="run" data-sv-key="${k}" class="sv-btn sv-btn-on">⚙️ Send Kelo Here</button><button type="button" data-sv-act="queue" data-sv-key="${k}" class="sv-btn">➕ Queue Job</button>`;
        rows.push(`<div class="flex flex-wrap gap-1.5 pt-2 mt-1 border-t border-slate-700/60">${acts}</div>`);
      }
      return `
        <div class="sv-head">
          <div class="min-w-0"><div class="sv-title">${e(t.icon)} ${e(title)}</div>${model ? `<div class="sv-model">${e(model)}</div>` : ''}</div>
          ${pinned ? '<button type="button" data-sv="card-close" class="explore-x" aria-label="Close the status card">✕</button>' : '<span class="sv-hint">tap for more</span>'}
        </div>
        ${purpose ? `<div class="sv-for">${e(purpose)}</div>` : ''}
        ${info.st ? `<div class="sv-state sv-st-${info.st}"><span class="sv-pill">${e(SV_STATE_LABEL[info.st] || '')}</span><span>${e(info.text)}</span></div>` : ''}
        ${info.jobTitle ? `<div class="sv-job">Job: ${e(info.jobTitle)}</div>` : ''}
        ${pct !== null ? `<div class="sv-bar-out" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><div class="sv-bar-in" style="width:${pct}%"></div></div><div class="sv-pct">${pct}%</div>` : ''}
        ${info.battery !== undefined ? `<div class="sv-bar-out" role="progressbar" aria-label="Battery" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${info.battery}"><div class="sv-bar-in sv-bar-batt" style="width:${info.battery}%"></div></div>` : ''}
        ${rows.length ? `${pinned ? `<button type="button" data-sv="more" class="sv-btn sv-more" aria-expanded="${shopVisit.cardFull}">${shopVisit.cardFull ? 'Less' : 'Details'}</button>` : ''}<div class="sv-rows">${rows.join('')}</div>` : ''}
        ${pinned ? svStepHtml(t) : ''}`;
    }

function svPhone() { return window.matchMedia('(max-width: 639px), (max-height: 499px)').matches; }

// Pin (or unpin) the full card. On a phone the card and the machines list share the screen, so the
// list steps aside while a card is open and comes back when it closes.
function svPin(t) {
      const was = shopVisit.pinned;
      shopVisit.pinned = t || null;
      if (!t) { shopVisit.stopKey = ''; document.body.classList.remove('sv-at-stop'); }
      if (svPhone()) {
        if (t && !was && shopVisit.listOpen) { shopVisit.listBehind = true; svToggleList(false); }
        else if (!t && was && shopVisit.listBehind) { shopVisit.listBehind = false; svToggleList(true); }
      }
      if (!t) shopVisit.listBehind = false;
      svRenderCard();
    }

function svRenderCard() {
      const el = document.getElementById('svCard');
      if (!el) return;
      const t = shopVisit.pinned || shopVisit.looked;
      if (!t || !shopVisit.on) { el.classList.add('hidden'); shopVisit.cardKey = ''; return; }
      const html = svCardHtml(t, Boolean(shopVisit.pinned));
      // (written anew under one's finger, the button one was on keeps the focus: Next, Next, Next)
      const f = document.activeElement, on = f && el.contains(f) ? f.getAttribute('data-sv') || f.getAttribute('data-sv-act') : '', top = shopVisit.cardKey === t.key ? el.scrollTop : 0;
      if (typeof perfSetHtml === 'function') perfSetHtml(el, html); else el.innerHTML = html;
      if (on && !el.contains(document.activeElement)) el.querySelector(`[data-sv="${on}"], [data-sv-act="${on}"]`)?.focus({ preventScroll: true });
      if (el.scrollTop !== top) el.scrollTop = top;
      el.classList.remove('hidden');
      el.classList.toggle('sv-card-pinned', Boolean(shopVisit.pinned));
      el.classList.toggle('sv-card-full', Boolean(shopVisit.pinned) && shopVisit.cardFull);
      shopVisit.cardKey = t.key;
    }

// --- The machines list (the visitor's area) -----------------------------------------------------------
function svAreaKeyHere() {
      const a = svAreaAt(shopVisit.x, shopVisit.z, svFloorY(shopVisit.floor) + 0.2);
      return a ? a.key : svFloorKey(shopVisit.floor);
    }

// The panel in the visit: all of the place's things (js/visitlist.js svCatFill), the floor one is on marked
function svRenderList() {
      const box = document.getElementById('svListItems');
      if (!box || !shopVisit.listOpen) return;
      svCatFill(box);
      const here = svAreaKeyHere();
      box.querySelectorAll('.sv-cat-area').forEach(a => a.classList.toggle('sv-cat-here', a.getAttribute('data-sv-in') === here));
    }

function svToggleList(open) {
      const el = document.getElementById('svList');
      if (!el) return;
      shopVisit.listOpen = open === undefined ? !shopVisit.listOpen : open;
      el.classList.toggle('hidden', !shopVisit.listOpen);
      document.querySelector('[data-sv="list"]')?.setAttribute('aria-expanded', String(shopVisit.listOpen));
      // (on a phone the card steps aside for the list, and is there again when that closes with nothing picked)
      if (!shopVisit.listOpen) { const t = shopVisit.cardBehind; shopVisit.cardBehind = null; if (t && shopVisit.on && !shopVisit.pinned && shopVisit.stopKey === t.key) { shopVisit.pinned = t; svRenderCard(); } }
      if (shopVisit.listOpen) {
        if (svPhone() && shopVisit.pinned) { shopVisit.cardBehind = shopVisit.pinned; shopVisit.pinned = null; shopVisit.listBehind = false; svRenderCard(); }
        svRenderList();
        const box = document.getElementById('svListItems');
        if (!shopVisit.filter && box) svCatTo(box, shopVisit.pinned ? `[data-sv-go="${shopVisit.pinned.key}"]` : `[data-sv-in="${svAreaKeyHere()}"]`);
      }
    }

// --- Moving between places (svTravel, svFade, svGoToTarget: js/visitlist.js) --------------------------
function svSetFloor(f) {
      shopVisit.floor = f;
      svEnsureFloorBuilt(f);
      if (shopVisit.targets) svUpdateBoxes(false);
      svApplyCutaway();
      svUpdateFloorButtons();
    }

function svGoArea(key) {
      const g = svGeo();
      if (!g || !g.starts[key]) return;
      if (!shopVisit.on) return shopVisitStart(key);
      svLeaveStop();
      if (svPhone() && shopVisit.listOpen) svToggleList(false);
      svTravel(g.starts[key]);
    }

// One walks on from a thing one was taken to: its card closes, the eye comes down and the lens back as one goes
function svLeaveStop(card = true) {
      const v = shopVisit;
      v.stopKey = '';
      document.body.classList.remove('sv-at-stop');
      if (card && v.pinned) svPin(null);
    }

// "Go to floor N": to the freight elevator's landing on that floor
function svGoFloor(f) {
      const g = svGeo();
      if (!g || !shopVisit.on) return;
      // (standing at the lift one rides it; from elsewhere the picture goes dark, not up through the floors)
      const at = g.liftSpot(shopVisit.floor), rides = f !== shopVisit.floor && Math.hypot(at.x - shopVisit.x, at.z - shopVisit.z) < 3;
      svLeaveStop();
      svTravel({ floor: f, ...g.liftSpot(f) }, rides ? 2200 : undefined, rides);
    }

// Find Kelo-1: next to him if he is in the Workshop, otherwise back outside to follow him
function svFindKelo() {
      if (!keloGroup) return;
      const p = keloGroup.position, a = svAreaAt(p.x, p.z, p.y + 0.3);
      if (!a) {
        shopVisitExit(false);
        if (typeof exploreFlyToKelo === 'function') exploreFlyToKelo();
        return;
      }
      svFillDynamic(a.floor);
      shopVisit.dynN = 0;   // (he is not in his own way)
      let spot = null;
      const a0 = Math.atan2(shopVisit.x - p.x, shopVisit.z - p.z);
      for (const r of [2.0, 2.6, 1.5, 3.2]) {
        for (let k = 0; k < 16 && !spot; k++) {
          const ang = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
          const x = p.x + Math.sin(ang) * r, z = p.z + Math.cos(ang) * r;
          if (svFree(x, z, a.floor)) spot = { x, z };
        }
        if (spot) break;
      }
      if (!spot) spot = svFindFree(p.x, p.z, a.floor, 5);
      svLeaveStop();
      if (spot) svTravel({ floor: a.floor, x: spot.x, z: spot.z, yaw: Math.atan2(p.x - spot.x, p.z - spot.z), pitch: 0.18 });
    }

// --- Hiding the roof and the floors above ----------------------------------------------------------
function svUnder(o, root) {
      for (let p = o; p; p = p.parent) if (p === root) return true;
      return false;
    }

function svRoofs() {
      if (shopVisit.roofs) return shopVisit.roofs;
      const decks = new Set([...(wsDeckMeshes || []), ...(wsDeck3Meshes || [])]);
      const hangar = typeof wsHangar !== 'undefined' ? wsHangar : null;
      shopVisit.roofs = (typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []).filter(m => !decks.has(m) && (svUnder(m, wsGroup) || (hangar && svUnder(m, hangar)) || (typeof wnBuilt !== 'undefined' && [wnBuilt.hall, wnBuilt.hangar, wnBuilt.north].some(b => b && svUnder(m, b)))));
      return shopVisit.roofs;
    }

// Every frame while visiting (a few meshes): his trips set the decks too, so this keeps the view right
// (not before the picture is dark on the way in: from outside the roof would be seen to go)
function svApplyCutaway() { if (!shopVisit.entering) svPlace().cutaway(shopVisit.floor); }
function svWorkshopCutaway(f) {
      const roofs = svRoofs();
      for (let i = 0; i < roofs.length; i++) roofs[i].visible = false;
      // In the north building: its decks above you see-through, the machines up there hidden, its light on
      // your floor; the Workshop's decks as his own trip (or nobody) left them
      if (f > SV_NB) {
        if (shopVisit.cutBld !== 'north') { shopVisit.cutBld = 'north'; svWorkshopDecksAsLeft(); }
        svNorthCutaway(f - SV_NB);
        return;
      }
      if (shopVisit.cutBld === 'north') { shopVisit.cutBld = ''; svNorthCutaway(0); }
      // (js/workshopbuilding.js wsSetDecksFor: the decks above hidden, and wsViewCull leaves out the
      // machines under the deck you stand on; called again only when his trip changed them)
      const d2 = wsDeckMeshes[0], d3 = wsDeck3Meshes[0];
      if (typeof wsViewFloor === 'undefined' || wsViewFloor !== f || (d2 && (d2.visible !== f >= 2 || (f >= 2 && d2.material.opacity !== 1)))
        || (d3 && d3.visible !== f >= 3) || (wsFloor2 && wsFloor2.visible !== f >= 2) || (wsFloor3 && wsFloor3.visible !== f >= 3)) wsSetDecksFor(f);
    }

function svWorkshopUncut() {
      svRoofs().forEach(m => { m.visible = true; });
      if (wsFloor2) wsFloor2.visible = true;
      if (wsFloor3) wsFloor3.visible = true;
      svWorkshopDecksAsLeft();
      if (shopVisit.cutBld === 'north') svNorthCutaway(0);
      shopVisit.cutBld = '';
    }

function svWorkshopDecksAsLeft() {
      if (typeof workshopTrip !== 'undefined' && workshopTrip.active) wsSetDecksFor(workshopTrip.floor);
      else if (typeof wsSetDeck === 'function') wsSetDeck(null);
    }

// The north building for a visitor on its floor n (0: back as his trip, or nobody, has it). Cheap enough
// to run every frame (a few materials and the machines' visibility), so his own trip can't undo it.
function svNorthCutaway(n) {
      if (typeof wnBuilt === 'undefined' || !wnBuilt.north) return;
      const trip = typeof wnJobTrip !== 'undefined' && wnJobTrip.active ? wnJobTrip.floor : 0, B = NORTH_BUILDING;
      wnSetDecksFor(n || trip || null);
      for (const k in wnModels) {
        const m = wnModels[k], d = WORKSHOP_MACHINES[k];
        if (m && d) m.visible = !n || (d.floor || 1) <= n;
      }
      if (n) wnLampAt(n, wnLampSpot(shopVisit.x - B.x, shopVisit.z - B.z, n));
      else wnLampAt(trip || null, null);
    }

// Floors 2 and 3 are only built while someone is up there (js/workshopbuilding.js). His trip may take
// them down when he leaves, so this builds them again while the visitor is on that floor.
function svEnsureFloorBuilt(f) { if (svPlace().ensureFloor) svPlace().ensureFloor(f); }
// Is what stands in an area there to be seen (the dark on the way waits for it, a second and a half at most)
function svWorkshopBuilt(key) {
      const a = SV_AREAS.find(ar => ar.key === key), f = a ? a.floor : 1;
      if (f > 1 && f <= SV_NB && typeof wsUpperBuilt !== 'undefined' && !wsUpperBuilt[f]) return false;
      return !svTargets().some(t => t.type === 'machine' && !t.fixed && t.area === key && !svMachineModel(t.def) && !svAway(t.def));
    }
// The garage hall's machines were only made for his first job there: a visitor before that saw a bare hall
function svWorkshopEnsureArea(key) {
      if (key !== 'hall' || typeof hallMachinesBuild !== 'function' || svWorkshopBuilt('hall')) return;
      if (typeof hallTrip !== 'undefined' && hallTrip.active) return;
      hallMachinesBuild();
      if (shopVisit.targets) svUpdateBoxes(true);
    }
// A machine that is still to come (floor 2's board line in a new game: js/electronicsmove.js)
function svAway(def) { return typeof linePlaced === 'function' && !linePlaced(def.key); }
// Take down the upper floors this visit built, unless he is in there on a trip (his trip does it)
function svWorkshopLeave() {
      const v = shopVisit;
      if (!(typeof workshopTrip !== 'undefined' && workshopTrip.active)) [2, 3].forEach(f => { if (v.builtUpper[f] && wsUpperBuilt[f]) workshopShowFloor(f, false); });
      v.builtUpper = {};
    }
function svWorkshopEnsureFloor(f) {
      if (f > SV_NB) { if (typeof wnBuilt !== 'undefined' && !wnBuilt.north && typeof buildNorthBuilding3D === 'function') { buildNorthBuilding3D(); shopVisit.targets && svUpdateBoxes(true); } return; }
      if (f < 2 || typeof wsUpperBuilt === 'undefined') return;
      // (on the way up in the glide there is time: one machine a frame; all of floor 2 in one frame took 86 ms)
      const v = shopVisit;
      if (!wsUpperBuilt[f] && v.trans && typeof wsBuildUpperAhead === 'function') {
        if (v.buildingFloor === f) return;
        v.buildingFloor = f;
        wsBuildUpperAhead(f).then(() => {
          if (v.buildingFloor === f) v.buildingFloor = 0;
          if (wsUpperBuilt[f]) return;
          workshopShowFloor(f, true);   // (all there: this only says so)
          if (v.on && v.floor === f) { v.builtUpper[f] = true; if (v.targets) svUpdateBoxes(true); }
          else if (!workshopTrip.active) workshopShowFloor(f, false);
        });
        return;
      }
      if (!wsUpperBuilt[f]) { workshopShowFloor(f, true); shopVisit.builtUpper[f] = true; shopVisit.targets && svUpdateBoxes(true); }
    }

// --- Entering and leaving ---------------------------------------------------------------------------
function shopVisitStart(areaKey = svPlace().entry, goKey = '') {
      if (!svPlace().ready()) return;
      // (read the registries afresh each visit: machines, stations and halls added since show up)
      if (!shopVisit.on) { shopVisit.geo = shopVisit.targets = shopVisit.roofs = null; }
      const g = svGeo();
      if (!g || !camera || !controls) return;
      svCloseChooser();
      const s = g.starts[areaKey] || g.starts[svPlace().entry];
      if (shopVisit.on) { if (goKey) svGoToTarget(svTargets().find(t => t.key === goKey)); else { svLeaveStop(); svTravel(s); } return; }
      if (typeof exploreHideSpotMenu === 'function') exploreHideSpotMenu();
      if (typeof exploreTogglePlaces === 'function') exploreTogglePlaces(false);
      if (typeof exploreCam !== 'undefined') exploreCam.fly = null;
      // Through his eyes first hands its camera back (it would undo these settings a frame later)
      if (typeof eyeCam !== 'undefined' && eyeCam.on && typeof eyeCamLeave === 'function') eyeCamLeave();
      const v = shopVisit;
      v.prevMode = ['follow', 'explore', 'eyes'].includes(state.cameraMode) ? state.cameraMode : 'follow';
      v.saved = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, near: camera.near, maxPolar: controls.maxPolarAngle, minDist: controls.minDistance };
      controls.maxPolarAngle = Math.PI;
      controls.minDistance = 0.1;
      camera.near = 0.05;
      v.on = true;
      v.trans = v.fade = null;
      v.zoom = 1;
      v.up = v.sx = v.sy = 0;
      v.back = false;
      v.stopKey = '';
      v.cardFull = false;
      v.pinned = v.looked = null;
      v.builtUpper = {};
      v.entering = true;   // (still the picture from outside, until it is dark)
      v.x = s.x; v.z = s.z; v.yaw = s.yaw; v.pitch = 0.12;
      v.entered = keloClock();
      v.stairCool = true;
      state.cameraMode = 'visit';
      svSetFloor(s.floor);
      const free = svFindFree(v.x, v.z, v.floor, 3);
      if (free) { v.x = free.x; v.z = free.z; }
      // Full detail for the whole building while you're in it (js/perf.js keeps it on: shopVisitActive)
      if (svPlace().enter) svPlace().enter();
      svTargets();
      svUpdateBoxes(true);
      document.body.classList.add('shopvisit-on');
      document.getElementById('svHud')?.classList.remove('hidden');
      document.getElementById('svCross')?.classList.remove('hidden');
      svUpdateFloorButtons();
      svUpdateHud(true);
      if (typeof exploreFitToPanel === 'function') setTimeout(exploreFitToPanel, 30);
      if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
      const t = goKey ? svTargets().find(o => o.key === goKey) : null;
      if (t) svGoToTarget(t);
      else svFade(() => {});
    }

// restore: true puts the camera back where it was (Exit / Esc); false when another mode took over
function svLeave(restore) {
      const v = shopVisit;
      if (!v.on) return;
      v.on = false;
      v.trans = v.fade = null;
      v.stopKey = '';
      document.body.classList.remove('sv-at-stop');
      document.getElementById('svFade')?.classList.remove('sv-dark');
      if (!v.entering) svPlace().uncut();
      v.entering = false;
      svPlace().leave();
      svLightNow();
      const s = v.saved;
      svShift(0, 0);
      if (s) {
        camera.fov = s.fov; camera.near = s.near; camera.updateProjectionMatrix();
        controls.maxPolarAngle = s.maxPolar; controls.minDistance = s.minDist;
        if (restore) { camera.position.copy(s.pos); controls.target.copy(s.target); }
      }
      if (typeof exploreCam !== 'undefined') exploreCam.driving = false;
      document.body.classList.remove('shopvisit-on', 'sv-stats-on');
      document.querySelector('#svHud [data-sv="stats"]')?.setAttribute('aria-pressed', 'false');
      if (typeof exploreFitToPanel === 'function') setTimeout(exploreFitToPanel, 30);
      ['svHud', 'svCard', 'svList', 'svCross'].forEach(id => document.getElementById(id)?.classList.add('hidden'));
      v.listOpen = false;
      v.listBehind = false;
      v.cardBehind = null;
      v.pinned = v.looked = null;
      if (typeof wsSetHover === 'function') wsSetHover(null);
    }

function shopVisitExit(restore = true) {
      if (!shopVisit.on) return;
      const prev = shopVisit.prevMode || 'follow';
      svLeave(restore);
      state.cameraMode = prev === 'eyes' ? 'eyes' : prev;
      if (prev === 'explore' && typeof exploreSyncFromCamera === 'function') exploreSyncFromCamera();
      if (typeof exploreUpdateUI === 'function') exploreUpdateUI();
    }

// --- The frame ------------------------------------------------------------------------------------
function shopVisitFrame(dt) {
      const v = shopVisit;
      if (state.cameraMode !== 'visit') { if (v.on) svLeave(false); return false; }
      if (!v.on) { state.cameraMode = 'follow'; return false; }
      if (!camera || !controls || !v.geo) return false;
      const now = performance.now();
      svFillDynamic(v.floor);

      let moving = 0;
      if (v.fade) svFadeStep();
      if (v.entering) return true;   // (outside still: the camera stays where it was till it is dark)
      if (v.trans) {
        const T = v.trans, u = Math.min(1, T.ran() / T.ms), e = exploreEase(u);
        svAlong(T, e);
        v.yaw = T.yaw0 + (T.yaw1 - T.yaw0) * e;
        v.pitch = T.p0 + (T.p1 - T.p0) * e;
        v.up = T.up0 + (T.up1 - T.up0) * e;
        v.zoom = T.zm0 + (T.zm1 - T.zm0) * e;
        v.sx = T.sx0 + (T.sx1 - T.sx0) * e;
        v.sy = T.sy0 + (T.sy1 - T.sy0) * e;
        v.eyeBase = T.y0 + (T.y1 - T.y0) * e;
        if (u >= 1) { v.trans = null; v.stairCool = true; }
      } else if (v.fade) {
        v.eyeBase = svFloorY(v.floor);
      } else {
        v.eyeBase = svFloorY(v.floor);
        const k = typeof exploreCam !== 'undefined' ? exploreCam.keys : {}, h = typeof exploreCam !== 'undefined' ? exploreCam.held : {}, s = typeof exploreCam !== 'undefined' ? exploreCam.stick : { x: 0, y: 0 };
        let fwd = (k.KeyW || k.ArrowUp || h.up ? 1 : 0) - (k.KeyS || k.ArrowDown || h.down ? 1 : 0) - s.y;
        let side = (k.KeyD || h.right ? 1 : 0) - (k.KeyA || h.left ? 1 : 0) + s.x;
        const turn = (k.ArrowLeft || k.KeyQ || h.turnLeft ? 1 : 0) - (k.ArrowRight || k.KeyE || h.turnRight ? 1 : 0);
        const tilt = (k.KeyF || h.tiltDown ? 1 : 0) - (k.KeyR || h.tiltUp ? 1 : 0);
        const zoom = (k.Equal || k.NumpadAdd || h.zoomIn ? 1 : 0) - (k.Minus || k.NumpadSubtract || h.zoomOut ? 1 : 0);
        if (turn) v.yaw += turn * 1.9 * dt;
        if (tilt) v.pitch = Math.max(-1.25, Math.min(1.3, v.pitch + tilt * 1.1 * dt));
        if (zoom) shopVisitZoom(Math.exp(-zoom * 0.8 * dt));
        const len = Math.hypot(fwd, side);
        if (len > 1) { fwd /= len; side /= len; }
        if (len > 0.01) {
          const sp = (v.shift ? SV_RUN : SV_WALK) * dt, sy = Math.sin(v.yaw), cy = Math.cos(v.yaw);
          const ox = v.x, oz = v.z;
          if (v.stopKey || v.up || v.back || v.sx || v.sy) {
            if (v.stopKey) v.back = true;
            svLeaveStop(false);
            // (from a spot off the floor one may walk on: back onto it first)
            const on = svFree(ox, oz, v.floor) ? null : svFindFree(ox, oz, v.floor, 6);
            if (on) { svTravel({ floor: v.floor, x: on.x, z: on.z, yaw: v.yaw, pitch: v.pitch }, 500, true); return true; }
            svComeDown(dt);
          }
          // (in steps of at most 0.2 units: on a slow frame one big step would be refused at a wall it overshoots)
          const mx = (sy * fwd - cy * side) * sp, mz = (cy * fwd + sy * side) * sp, ns = Math.min(30, Math.ceil(Math.hypot(mx, mz) / 0.2));
          for (let i = 0; i < ns; i++) svMove(mx / ns, mz / ns);
          moving = Math.hypot(v.x - ox, v.z - oz) / Math.max(dt, 1e-3);
        }
        svCheckZones();
      }
      // a slight step bob while walking
      v.phase += moving * dt * 2.4;
      v.bob += ((moving > 0.2 ? Math.sin(v.phase) * 0.022 : 0) - v.bob) * Math.min(1, dt * 10);

      const yaw = v.yaw, pitch = v.pitch;
      const pos = _svV.set(v.x, v.eyeBase + SV_EYE + v.up + v.bob, v.z);
      _svDir.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const target = _svT.copy(pos).addScaledVector(_svDir, 2.5);
      const fov = Math.max(30, Math.min(105, (camera.aspect < 0.8 ? 84 : SV_FOV) * v.zoom));
      camera.position.copy(pos);
      controls.target.copy(target);
      if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      svShift(v.sx, v.sy);

      svApplyCutaway();
      if (svPlace().frame) svPlace().frame();
      // what you're looking at, a few times a second
      if (now - v.lastScan > 120) {
        v.lastScan = now;
        _svRay.origin.copy(pos);
        _svRay.direction.copy(_svDir);
        const t = svPick(_svRay, 8);
        if (t !== v.looked) { v.looked = t; if (!v.pinned) svRenderCard(); }
        document.getElementById('svCross')?.classList.toggle('sv-cross-on', Boolean(t));
      }
      if (now - v.lastDyn > 1200) { v.lastDyn = now; svEnsureFloorBuilt(v.floor); svUpdateBoxes(false); }
      if (now - v.lastUi > 500) { v.lastUi = now; svUpdateHud(false); if (v.pinned || v.looked) svRenderCard(); }
      if (v.listOpen && now - v.lastList > 2000) { v.lastList = now; svRenderList(); }
      return true;
    }

// Walking off from a machine one was taken to: the eye down to his height again, the lens back as it was
function svComeDown(dt) {
      const v = shopVisit;
      const k = Math.exp(-dt * 3);
      v.up = v.up < 0.01 ? 0 : v.up * k;
      v.sx = Math.abs(v.sx) < 0.004 ? 0 : v.sx * k;
      v.sy = Math.abs(v.sy) < 0.004 ? 0 : v.sy * k;
      if (v.back) { v.zoom += (1 - v.zoom) * Math.min(1, dt * 2.5); if (Math.abs(v.zoom - 1) < 0.01) { v.zoom = 1; v.back = false; } }
    }

// Stairs (walk into a flight and you go up or down it) and the freight elevator's landing
function svCheckZones() {
      const v = shopVisit, g = v.geo;
      let inStairs = null;
      for (const z of g.zones) if (z.floor === v.floor && svIn(z.r, v.x, v.z)) { inStairs = z; break; }
      if (!inStairs) v.stairCool = false;
      else if (!v.stairCool) {
        v.stairCool = true;
        svTravel({ floor: inStairs.to, x: inStairs.arrive.x, z: inStairs.arrive.z, yaw: inStairs.arrive.yaw, pitch: inStairs.to > v.floor ? -0.05 : 0.25 }, 1500, true);
      }
      const onLift = Boolean(g.lift[v.floor]) && svIn(g.lift[v.floor], v.x, v.z);
      if (onLift !== v.liftShown) {
        v.liftShown = onLift;
        if (onLift) svRenderLift();
        document.getElementById('svLift')?.classList.toggle('hidden', !onLift);
      }
    }

// The lift panel for the lift you are standing at: the Workshop's freight elevator (floors 1 to 3) or the
// north building's 20 t freight lift (its floors 1 to 4)
function svRenderLift() {
      const el = document.getElementById('svLift');
      if (!el) return;
      const name = svPlace().liftName(shopVisit.floor);
      el.setAttribute('aria-label', name);
      el.innerHTML = `<span>🛗 ${name}: ride to</span>` + svPlace().floorsOf(svBldHere())
        .map((f, i) => `<button type="button" data-sv-floor="${f}" class="sv-btn${f === shopVisit.floor ? ' sv-on' : ''}" aria-label="Ride to floor ${i + 1}">${i + 1}</button>`).join('');
    }

// Which building you are in (SV_BLDS key)
function svBldHere() {
      const a = svPlace().areas.find(ar => ar.key === svAreaKeyHere());
      return a ? a.bld : Object.keys(svPlace().blds)[0];
    }

// Look round (pixels dragged) and zoom (factor > 1 zooms out)
function shopVisitLook(dx, dy) {
      const v = shopVisit;
      if (!v.on || v.trans || v.fade) return;
      const k = v.zoom;
      v.yaw -= dx * 0.005 * k;
      v.pitch = Math.max(-1.25, Math.min(1.3, v.pitch + dy * 0.004 * k));
    }

function shopVisitZoom(factor) {
      shopVisit.zoom = Math.max(0.55, Math.min(1.25, shopVisit.zoom * factor));
    }

// Keys while visiting (js/explore.js asks first; true = handled). WASD and arrows go on to it.
function shopVisitKey(e) {
      if (!shopVisit.on) return false;
      if (e.code === 'Escape') {
        if (shopVisit.pinned) { svPin(null); return true; }
        if (shopVisit.listOpen) { svToggleList(false); return true; }
        shopVisitExit(true);
        return true;
      }
      if (e.code === 'KeyK' || e.code === 'Home') { svFindKelo(); return true; }
      if (/^Digit[1-4]$/.test(e.code)) {
        // (the floors of the building you are in: the Workshop's 1 to 3, the north building's 1 to 4)
        const f = svPlace().floorsOf(svBldHere())[+e.code.slice(-1) - 1];
        if (f) svGoFloor(f);
        return true;
      }
      if (e.code === 'KeyM') { svToggleList(); if (shopVisit.listOpen) { e.preventDefault(); document.getElementById('svFilter')?.focus({ preventScroll: true }); } return true; }
      if (e.code === 'KeyN' || e.code === 'KeyB') { if (!e.repeat) svStep(e.code === 'KeyN' ? 1 : -1); return true; }
      if ((e.code === 'Enter' || e.code === 'KeyI') && shopVisit.looked && e.target === document.body) { svPin(shopVisit.looked); return true; }
      return false;
    }

// Clicks on the 3D view (js/scene.js asks first). Inside: pick a machine (and swallow every other
// click, so nobody is sent anywhere). Outside: a click on the Workshop or the hangar offers a visit.
function shopVisitClick(raycaster, e) {
      if (shopVisit.on) {
        if (!shopVisit.fade) svPin(svPick(raycaster.ray, 25));
        return true;
      }
      const g = svGeo();
      if (!g || !raycaster) return false;
      let d = Infinity;
      for (const b of g.clickBoxes || []) if (raycaster.ray.intersectBox(b, _svHit)) d = Math.min(d, _svHit.distanceTo(raycaster.ray.origin));
      if (!Number.isFinite(d)) return false;
      if (keloGroup) {
        const hk = raycaster.intersectObjects(keloGroup.children, true);
        if (hk.length && hk[0].distance < d + 0.5) return false;
      }
      // (the Museum stands before it from the town: a poster on its wall opened the Workshop's visit)
      if (typeof museumGroup !== 'undefined' && museumGroup) { const m = raycaster.intersectObject(museumGroup, true); if (m.length && m[0].distance < d) return false; }
      shopVisitOpenChooser(e ? e.clientX : undefined, e ? e.clientY : undefined);
      return true;
    }

// --- The chooser and the HUD -------------------------------------------------------------------------
function shopVisitOpenChooser(x, y, place = 'workshop') {
      const el = document.getElementById('svChooser');
      if (!el) return;
      svUsePlace(place);
      if (typeof exploreHideSpotMenu === 'function') exploreHideSpotMenu();
      if (!svPlace().ready()) return;
      if (!shopVisit.on) shopVisit.targets = null;   // (what stands there now, not at the last visit)
      const field = el.querySelector('.sv-filter'), box = el.querySelector('.sv-cat');
      shopVisit.filter = '';
      if (field) field.value = '';
      svCatFill(box);
      // (on a phone the stats card is at the top, above this panel: the list starts under it and scrolls)
      const vw0 = window.innerWidth, card = vw0 <= 640 ? document.getElementById('worldClockText')?.closest('.pointer-events-auto') : null;
      const cr = card && card.getBoundingClientRect(), top0 = cr && cr.height ? cr.bottom + 6 : 8;
      el.style.maxHeight = `${Math.max(240, window.innerHeight - top0 - 8)}px`;
      el.classList.remove('hidden');
      const vw = window.innerWidth, vh = window.innerHeight, r = el.getBoundingClientRect();
      if (Number.isFinite(x) && Number.isFinite(y) && vw > 640) {
        el.style.left = `${Math.max(8, Math.min(vw - r.width - 8, x + 12))}px`;
        el.style.top = `${Math.max(8, Math.min(vh - r.height - 8, y - 20))}px`;
      } else {
        el.style.left = `${Math.max(8, (vw - r.width) / 2)}px`;
        el.style.top = `${Math.max(top0, (vh - r.height) / 2)}px`;
      }
      shopVisit.chooserReturn = document.activeElement;
      if (box) box.scrollTop = 0;
      // (a keyboard starts in the search; on a touch screen that would bring its keyboard up over the list)
      (window.matchMedia('(pointer: coarse)').matches ? el.querySelector('[data-sv="chooser-close"]') : field)?.focus({ preventScroll: true });
    }

function svCloseChooser() {
      const el = document.getElementById('svChooser');
      if (!el || el.classList.contains('hidden')) return;
      el.classList.add('hidden');
      const back = shopVisit.chooserReturn;
      shopVisit.chooserReturn = null;
      if (back && back.focus && !shopVisit.on && document.body.contains(back)) back.focus({ preventScroll: true });
    }

function svUpdateFloorButtons() {
      const here = shopVisit.on ? svAreaKeyHere() : '';
      // (the areas of the building you are in, and a button to each other building)
      const bld = shopVisit.on ? svBldHere() : Object.keys(svPlace().blds)[0];
      document.querySelectorAll('#svHud [data-sv-area]').forEach(b => {
        const of = b.getAttribute('data-sv-bld-of'), other = b.getAttribute('data-sv-bld');
        const show = of ? of === bld && svPlace().areas.filter(a => a.bld === of).length > 1 : other !== bld;
        b.classList.toggle('hidden', !show);
        const on = show && Boolean(of) && b.getAttribute('data-sv-area') === here;
        b.classList.toggle('sv-on', on);
        b.setAttribute('aria-current', on ? 'true' : 'false');
      });
      if (shopVisit.liftShown) svRenderLift();
      if (shopVisit.on) document.querySelector('#svHud [data-sv="exit"]')?.setAttribute('title', `Leave the ${svPlace().name} (Esc)`);
      const a = svPlace().areas.find(ar => ar.key === here);
      const name = document.getElementById('svAreaName');
      if (name && a) name.textContent = a.name;
    }

// Where he is and what he's doing, and the area name
function svUpdateHud() {
      const area = svAreaKeyHere();
      if (area !== shopVisit.area) { shopVisit.area = area; if (svPlace().ensureArea) svPlace().ensureArea(area); svUpdateFloorButtons(); if (shopVisit.listOpen) svRenderList(); }
      const el = document.getElementById('svKeloText');
      if (!el || !keloGroup) return;
      const p = keloGroup.position, a = svAreaAt(p.x, p.z, p.y + 0.3);
      const doing = state.isSleeping ? 'Sleeping' : plainItemSv(state.moodTitle || 'Busy');
      const sc = typeof stripCoords === 'function' ? stripCoords : x => x;   // (no raw map coordinates)
      const txt = sc(a ? `Kelo-1 is in ${a.label}: ${doing}` : `Kelo-1 is at ${typeof currentPlaceLabel === 'function' ? currentPlaceLabel() : 'the valley'}: ${doing}`);
      if (el.textContent !== txt) el.textContent = txt;
      const btn = document.querySelector('#svHud [data-sv="find"]');
      if (btn) {
        const label = a ? 'Find Kelo-1' : 'Leave and follow him';
        if (btn.textContent !== label) btn.textContent = label;
      }
    }

// The words and buttons that belong to the place (svUsePlace)
function svPlaceDom() {
      const e = s => escapeHtml(s), P = svPlace(), $ = q => document.querySelector(q), say = (q, t) => { const el = $(q); if (el) el.textContent = t; };
      if (!$('#svHud')) return;
      say('#svChooserTitle', `${P.icon} ${P.title}`);
      say('#svChooser [data-sv-sub]', P.sub);
      say('#svListTitle', `All ${P.things}`);
      say('#svHud [data-sv-things]', svCap(P.things));
      $('#svHud').setAttribute('aria-label', `${P.name} visit`);
      document.querySelectorAll('#svChooser .sv-filter, #svFilter').forEach(f => { f.placeholder = `Search all ${P.things}`; f.setAttribute('aria-label', `Search all ${P.things} by name or what they are for`); f.value = ''; });
      $('#svChooser .sv-chips').innerHTML = Object.entries(P.blds).map(([k, b]) => `<button type="button" data-sv-jump="${e(k)}" class="sv-chip">${e(b.icon)} ${e(b.name)}</button>`).join('');
      $('#svHud .sv-areas').innerHTML = P.areas.map(a => `<button type="button" data-sv-area="${e(a.key)}" data-sv-bld-of="${e(a.bld)}" class="sv-area-btn" title="${e(a.name)}" aria-label="Go to ${e(a.name)}">${/^\d$/.test(a.icon) ? e(a.icon) : `<span aria-hidden="true">${e(a.icon)}</span><span class="sv-area-txt">${e(a.short)}</span>`}</button>`).join('')
        + Object.entries(P.blds).map(([k, b]) => `<button type="button" data-sv-area="${e(b.entry)}" data-sv-bld="${e(k)}" class="sv-area-btn sv-bld-btn" title="${e(b.name)}" aria-label="Go to the ${e(b.name.toLowerCase())}"><span aria-hidden="true">${e(b.icon)}</span><span class="sv-area-txt">${e(b.short)}</span></button>`).join('');
    }

function svBuildDom() {
      const host = document.getElementById('dioramaViewport');
      if (!host || document.getElementById('svHud')) return;
      const e = s => escapeHtml(s);
      const wrap = document.createElement('div');
      wrap.innerHTML = `
        <div id="svChooser" class="hidden sv-panel" role="dialog" aria-labelledby="svChooserTitle">
          <div class="sv-head">
            <div class="sv-title" id="svChooserTitle"></div>
            <button type="button" data-sv="chooser-close" class="explore-x" aria-label="Close">✕</button>
          </div>
          <p class="sv-sub" data-sv-sub></p>
          <input type="search" class="sv-filter" autocomplete="off" enterkeyhint="go" />
          <div class="sv-chips" role="group" aria-label="Go to a building in the list"></div>
          <div class="sr-only" role="status" data-sv-count></div>
          <div class="sv-cat" tabindex="-1"></div>
        </div>
        <div id="svHud" class="hidden" role="region">
          <div class="sv-bar">
            <div class="sv-where" id="svAreaName" aria-live="polite">Floor 1</div>
            <div class="sv-areas" role="group" aria-label="Go to">
            </div>
            <button type="button" data-sv="stats" class="sv-btn sv-stats-btn" aria-pressed="false" aria-label="Show his stats panel" title="His stats">📊</button>
            <button type="button" data-sv="list" class="sv-btn" aria-expanded="false" aria-controls="svList" title="The list of everything here (M)">☰ <span data-sv-things></span></button>
            <button type="button" data-sv="exit" class="sv-btn sv-exit">✕<span class="sv-area-txt"> Exit</span></button>
          </div>
          <div class="sv-kelo" role="status" aria-live="polite">
            <span aria-hidden="true">🤖</span><span id="svKeloText" class="sv-kelo-text"></span>
            <button type="button" data-sv="find" class="sv-btn sv-find">Find Kelo-1</button>
          </div>
          <div id="svLift" class="hidden sv-lift" role="group" aria-label="Freight elevator"></div>
          <div class="sv-help">WASD / arrows walk · drag to look · Shift runs · M list · N next · Esc leaves</div>
        </div>
        <div id="svList" class="hidden sv-panel" role="region" aria-labelledby="svListTitle">
          <div class="sv-head">
            <div class="sv-title" id="svListTitle"></div>
            <button type="button" data-sv="list-close" class="explore-x" aria-label="Close the list">✕</button>
          </div>
          <input id="svFilter" type="search" class="sv-filter" autocomplete="off" enterkeyhint="go" />
          <div class="sv-chips" role="group" aria-label="Show">
            ${[['all', 'All'], ['run', 'Running'], ['needs', 'Needs'], ['idle', 'Idle'], ['off', 'Off']].map(([k, l]) => `<button type="button" data-sv-chip="${k}" class="sv-chip${k === 'all' ? ' sv-on' : ''}" aria-pressed="${k === 'all'}">${l}</button>`).join('')}
          </div>
          <div class="sr-only" role="status" data-sv-count></div>
          <div id="svListItems" class="sv-cat" tabindex="-1"></div>
        </div>
        <div id="svCard" class="hidden sv-panel" role="region" aria-live="polite" aria-label="Status"></div>
        <div id="svCross" class="hidden" aria-hidden="true"></div>
        <div id="svFade" aria-hidden="true"></div>`;
      while (wrap.firstElementChild) host.appendChild(wrap.firstElementChild);
      svPlaceDom();
      // (the stats card at the top steps aside on a phone while you visit; 📊 brings it back)
      document.getElementById('worldClockText')?.closest('.pointer-events-auto')?.classList.add('sv-stats-card');

      host.addEventListener('click', ev => {
        // a tap on the small look-at card opens it in full
        if (!shopVisit.pinned && shopVisit.looked && ev.target.closest && ev.target.closest('#svCard')) return svPin(shopVisit.looked);
        const svActBtn = ev.target.closest && ev.target.closest('button[data-sv-act]');
        if (svActBtn && host.contains(svActBtn)) {
          const act = svActBtn.getAttribute('data-sv-act'), key = svActBtn.getAttribute('data-sv-key');
          const def = typeof WORKSHOP_MACHINES !== 'undefined' ? WORKSHOP_MACHINES[key] : null;
          const nm = def ? (def.short || def.name) : key;
          if (act === 'learn' && typeof doWhenFree === 'function' && typeof researchMachine === 'function') {
            doWhenFree(() => netAtOnce(() => researchMachine(key, 'Shop Visit')), { key: 'research-machine:' + key });
            if (typeof showToast === 'function') showToast(`📘 Kelo-1 will learn ${nm} when free`);
          } else if (act === 'run' && typeof doWhenFree === 'function' && typeof runMachineJob === 'function') {
            doWhenFree(() => runMachineJob(key, {}, 'Shop Visit'), { key: 'ws-run:' + key });
            if (typeof showToast === 'function') showToast(`⚙️ Kelo-1 will run ${nm} when free`);
          } else if (act === 'queue' && typeof workshopQueueJob === 'function') {
            workshopQueueJob(key, {});
            if (typeof showToast === 'function') showToast(`➕ Queued ${nm}`);
          }
          svRenderCard();
          return;
        }
        const t = ev.target.closest && ev.target.closest('[data-sv], [data-sv-area], [data-sv-floor], [data-sv-chip], [data-sv-jump], [data-sv-go]');
        if (!t || !host.contains(t)) return;
        const act = t.getAttribute('data-sv');
        if (t.hasAttribute('data-sv-area')) return t.closest('#svChooser') ? shopVisitStart(t.getAttribute('data-sv-area')) : svGoArea(t.getAttribute('data-sv-area'));
        if (t.hasAttribute('data-sv-floor')) return svGoFloor(+t.getAttribute('data-sv-floor'));
        if (t.hasAttribute('data-sv-go')) return svGoToTarget(svTargets().find(o => o.key === t.getAttribute('data-sv-go')));
        if (t.hasAttribute('data-sv-jump')) { const b = svBoxOf(t), f = t.closest('.sv-panel').querySelector('.sv-filter'); if (shopVisit.filter) { f.value = ''; svSearch('', b); } return svCatTo(b, `[data-sv-sec="${t.getAttribute('data-sv-jump')}"]`); }
        if (t.hasAttribute('data-sv-chip')) {
          shopVisit.chip = t.getAttribute('data-sv-chip');
          document.querySelectorAll('#svList [data-sv-chip]').forEach(c => { const on = c === t; c.classList.toggle('sv-on', on); c.setAttribute('aria-pressed', String(on)); });
          return svRenderList();
        }
        if (act === 'chooser-close') return svCloseChooser();
        if (act === 'exit') return shopVisitExit(true);
        if (act === 'find') return svFindKelo();
        if (act === 'list') return svToggleList();
        if (act === 'list-close') return svToggleList(false);
        if (act === 'card-close') return svPin(null);
        if (act === 'next' || act === 'back') return svStep(act === 'next' ? 1 : -1);
        if (act === 'more') { shopVisit.cardFull = !shopVisit.cardFull; svRenderCard(); return svReaim(); }
        if (act === 'stats') {
          const on = document.body.classList.toggle('sv-stats-on');
          t.setAttribute('aria-pressed', String(on));
          if (typeof exploreFitToPanel === 'function') setTimeout(exploreFitToPanel, 30);
          return;
        }
      });
      host.addEventListener('input', ev => { if (ev.target.matches && ev.target.matches('.sv-filter')) svSearch(ev.target.value, svBoxOf(ev.target)); });
      host.addEventListener('keydown', svListKey);
      let turned = 0;
      window.addEventListener('resize', () => { clearTimeout(turned); turned = setTimeout(svReaim, 350); });
      // Esc closes the chooser (and the list, when typing in its filter)
      document.addEventListener('keydown', ev => {
        if (ev.code !== 'Escape') return;
        // A dialog over the chooser (settings, code) closes first
        if (document.querySelector('#aiConfigModal:not(.hidden), #codeViewerModal:not(.hidden), #exploreHelp:not(.hidden)')) return;
        const ch = document.getElementById('svChooser');
        if (ch && !ch.classList.contains('hidden')) { svCloseChooser(); ev.stopPropagation(); return; }
        if (ev.target && ev.target.id === 'svFilter') { svToggleList(false); document.querySelector('#svHud [data-sv="list"]')?.focus(); }
      }, true);
      // a click anywhere else closes the chooser
      document.addEventListener('pointerdown', ev => {
        const ch = document.getElementById('svChooser');
        if (ch && !ch.classList.contains('hidden') && !ch.contains(ev.target) && ev.target !== renderer.domElement) svCloseChooser();
      }, true);
      // Shift to run
      const shift = ev => { if (ev.key === 'Shift') shopVisit.shift = ev.type === 'keydown'; };
      window.addEventListener('keydown', shift, true);
      window.addEventListener('keyup', shift, true);
      window.addEventListener('blur', () => { shopVisit.shift = false; });
      // The Workshop's pin offers a visit instead of sending him there
      document.getElementById('poiLabelsContainer')?.addEventListener('click', ev => {
        const pin = typeof poiDomElements !== 'undefined' ? poiDomElements.workshop : null;
        if (!pin || !pin.contains(ev.target)) return;
        ev.stopPropagation();
        shopVisitOpenChooser(ev.clientX, ev.clientY);
      }, true);
    }

window.addEventListener('DOMContentLoaded', () => {
  try { svBuildDom(); } catch (e) { console.warn('shop visit', e); }
});
