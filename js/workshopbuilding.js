// Kelo-bot-1 — js/workshopbuilding.js
// Loaded after machinemodels.js. His Workshop: a big two-storey steel building to the right (east)
// of the helipad. Steel cladding, three roll-up doors, clerestory windows, high-bay lights,
// painted floor lines and signs. Inside:
//   - Floor 1, the fabrication shop: every kind of 3D printer, the CNC routers, two Haas mills, the
//     a double-height bay (its gantry mill is in the north building now), his work bench, a weld bay and a
//     hangar/assembly bay with its own big door.
//   - Floor 2, reached by a FREIGHT ELEVATOR (a platform lift a truck fits on): the electronics line and
//     (the car garage is in the north yard's hall, js/garagehall.js). Floor 2's machines are built only while he is up there.
// The machines themselves come from js/additive.js, js/cnc.js, js/electronics.js and js/garage.js
// (registerWorkshopMachine); what he does with them is js/machines.js. Floor 1's machines are
// built in full only while the camera is near (js/perf.js); far away they are plain boxes.
// He walks in through the front door (the indoor-trip walk from js/basements.js), and with the
// roofs on "cutaway" you can watch him at work.

// Centre and footprint (world units). Other buildings (the concrete plant) place themselves by it.
// It stands north of the concrete and asphalt plant's pad (js/plants.js, z 0.7 to 7.2), cut into the
// foot of the eastern cliff, with its vehicle lane running down the east side of the plant to the shore.
const WORKSHOP_SITE = { x: 53.5, z: -7.1, w: 16, d: 15 };
const WORKSHOP_PAD_Y = 0.05;            // the levelled ground it stands on (level with the plant's pad)
// The north wing (Workshop-local coordinates, x across, z towards the front): a single-storey CNC
// hall behind the main building, level with the hangar's back wall. The Haas mills, the pallet racking
// and the forklift charger are in it, and an east-west forklift aisle runs its length. That aisle is
// also the drive-through: hangar door -> hangar lane -> wing (door from the hangar) -> through the
// shop's back wall -> the floor-1 east aisle over the freight elevator -> out of door 1 onto the lane.
// (7b, once the map grows: the wing can lengthen west or grow a storey; its contents are listed in
// WS_WING.spots and the machine defs, not baked into the walls.)
const WS_WING = {
  x: 0, z: -13.55, w: 16, d: 12.1, h: 5.6,
  aisleZ: -10.9, aisleW: 4.2,                                  // the forklift aisle / drive-through lane
  // Door 4 (layout step 4, real sizes): 4.2 m (6.72 units) wide, with a clear 3.5 m (5.6-unit) turning box
  // each side of it (wsDoor4Boxes); its centre moved west so its east edge is the shop's east wall, and the
  // drive-through still runs straight on the freight elevator's line (x 5.85), inside the opening
  doors: { shop: { x: 4.49, w: 6.72, h: 4.9, turn: 5.6 }, hangar: { z: -10.9, w: 4.4, h: 4.9 } },
  spots: {
    rack: { x: -4.55, z: -14.7, w: 4.6 },                      // pallet racking (0.47 m east of where it was: the forklift needs that to turn in to its west pallet)
    // The charger is on the shop's back wall; the truck parks in the aisle's widest stretch, forks toward
    // door 5, where it has room to turn on the spot (a 1.6 m truck in a 2.6 m aisle: js/forklift.js)
    charger: { x: -0.85, z: -7.78, ry: -Math.PI / 2, park: { x: -2.675, z: -10.75, rotY: Math.PI } },
    barRack: { x: 6.75, z: -14.6, w: 1.8 }                       // cantilever rack for bar stock and sheet
  }
};
// The land the Workshop adds and levels: its pad (cut into the cliff behind) and the vehicle lane
// along the east edge down to a gravel beach. Other land (the plant's pad) joins it along z 0.6.
const WORKSHOP_LAND = {
  pad: { minX: WORKSHOP_SITE.x - WORKSHOP_SITE.w / 2 - 1.2, maxX: WORKSHOP_SITE.x + WORKSHOP_SITE.w / 2 + 1.2, minZ: WORKSHOP_SITE.z + WS_WING.z - WS_WING.d / 2 - 1.0, maxZ: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 0.3 },
  lane: { minX: WORKSHOP_SITE.x + 5.85 - 2.6, maxX: WORKSHOP_SITE.x + WORKSHOP_SITE.w / 2 + 1.0, minZ: WORKSHOP_SITE.z, maxZ: 9.0 },
  // The hangar's pad (js/workshopbuilding.js, buildWorkshopHangar3D); 24 x 17 since layout 1 (real sizes)
  hangar: { minX: 20.6, maxX: 45.6, minZ: -25.9, maxZ: -6.9 },
  // The apron in front of its big door: a raised, drained concrete slab (before it the ground dipped under
  // the lake's level just outside the door), and the forklift road behind the hangar and the wing, from
  // the hangar's rear door east to the haul road
  apron: { minX: 23.4, maxX: 42.8, minZ: -8.0, maxZ: 0.0 },
  road: { minX: 20.6, maxX: 63.5, minZ: -33.6, maxZ: -25.9 },
  // Layout step 2: the north building's plot (the building, a skirt round it, and on the east side up to the
  // pass, where its dock door opens onto the haul road)
  north: { minX: 23.4, maxX: 51.5, minZ: -74.4, maxZ: -33.0 },
  // (and the plot of its one-storey bay at the back, NORTH_BUILDING.bay: a further cut into the range)
  northBay: { minX: 30.4, maxX: 51.5, minZ: -90.4, maxZ: -74.0 },
  // Task 7b, the north land (js/workshopnorth.js): a haul road up the east side of the Workshop from the
  // plant's pad, the pass cut through the range behind it, and the north yard over the crest where the
  // garage hall and the big hangar stand at the south end of the runway field. Each has its own cut
  // slope (blend) so the pass's sides are rock cuts and the yard eases into the hills.
  eastRoad: { minX: 62.6, maxX: 68.4, minZ: -26, maxZ: -8, blend: 3 },
  pass: { minX: 51, maxX: 73, minZ: -101, maxZ: -23.6, blend: 20, blendS: 8 },
  yard: { minX: 0, maxX: 118, minZ: -173, maxZ: -100, blend: 16 },
  y: WORKSHOP_PAD_Y, blend: 3.2, blendNorth: 9, shore: 1.4
};
// Every piece of the Workshop's levelled land (the north land only once the field exists)
const WORKSHOP_LAND_RECTS = [WORKSHOP_LAND.pad, WORKSHOP_LAND.lane, WORKSHOP_LAND.hangar, WORKSHOP_LAND.apron, WORKSHOP_LAND.road, WORKSHOP_LAND.north, WORKSHOP_LAND.northBay, WORKSHOP_LAND.eastRoad, WORKSHOP_LAND.pass, WORKSHOP_LAND.yard];
// The hangar and assembly high bay: a single big bay beside the Workshop (west, north of the
// helipad) for his biggest projects and vehicles: an ultralight with a 10 m span (16 units), a
// pickup with its trailer, the dump truck, the mixer truck. A wide, tall roll-up door faces the
// helipad so a finished plane rolls straight out onto it; a bridge crane spans the whole bay.
// Layout 1 (real sizes, 2026-12-08): 24 x 17 (was 21 x 14). The front door and the east wall (door 5) stay
// where they were; the back wall moved 3 north and the west wall 3 west, so bay 1 holds the 6.6 x 9.9 m
// ultralight with real clearance and a 3.6 m forklift lane runs beside it from the rear door to the big door.
// The big door spans 22.8 of the 24 (a 14.25 m stacking door, 0.375 m of wall each side) so both the plane in
// bay 1 and the forklift in the lane come straight out onto the apron.
const WORKSHOP_HANGAR = { x: 33.1, z: -16.5, w: 24, d: 17, h: 10.5, door: { w: 22.8, h: 8.0 }, craneY: 9.2, rearDoor: { x: 8.8, w: 6.7, h: 4.9 } };
// What is marked out on the hangar floor (hangar-local x, z; w across x, d along z). Build bays take
// the assembly builds, parking bays take vehicles, the lane is the drive-through and forklift lane
// to the north wing (its door is in the hangar's east wall). 7b can widen the hangar and add bays here.
const WORKSHOP_HANGAR_BAYS = [
  // (bay 1: 10.6 x 7.9 m, the ultralight's 9.87 m span with 0.37 m a side and its 5.99 m with 0.96 m fore and aft)
  { key: 'build1', kind: 'build', label: 'BUILD BAY 1  •  AIRCRAFT, 10 M SPAN', x: -2.7, z: -1.85, w: 17, d: 12.7 },
  { key: 'build2', kind: 'build', label: 'BUILD BAY 2', x: -7.6, z: 6.5, w: 7.0, d: 3.6 },
  { key: 'park1', kind: 'parking', label: 'PARKING 1', x: 0.9, z: 6.5, w: 8.8, d: 3.6, ry: 0 },
  // (the lane: 5.8 wide, the 3.5 m forklift aisle with its margin, from the rear door to the big door)
  { key: 'lane', kind: 'lane', label: 'DRIVE-THROUGH  •  FORKLIFT', x: 8.8, z: 0.05, w: 5.8, d: 16.5 }
];
// Layout step 2 (real sizes, 2026-12-08): the north building, across the forklift road from the hangar.
// 16.6 x 25 m (26.5 x 40 units), three storeys: floor 1 additive (zone A) and the CNC routers (zone B),
// floor 2 electronics (D; the garage (E) is in the north yard's garage hall), floor 3 glass (F); wood is on the north building's floor 3. Not built by Kelo: it is
// part of the world. Local coordinates: x east, z south (the south wall faces the road). Its south door is
// straight across the road from the hangar's rear door, so the forklift crosses without turning; its dock
// door on the east side opens onto the pass and the haul road; the freight lift (a 2.5 x 5.0 m cab) is in
// the north-west corner. Aisles are 3.5 m (5.6 units) clear; every P/D point is a 1.2 x 1.0 m pallet spot
// at an aisle edge, approached square to the aisle.
const NORTH_BUILDING = {
  // (Jeremiah, 2026-12-15, "Adding storeys": floor 4 on top, 4.0 m floor to floor like floor 3, for the
  // CNC routers (zone B) and the machines moved up to free the GM-2-5AX's spot; walls 20 -> 26.4 units)
  x: 37.25, z: -53.6, w: 26.5, d: 40, h: 26.4, rise: 1.4,
  floors: [0.12, 7.2, 13.6, 20.0],                             // floor tops above the pad (3.5 m+ clear on floor 1)
  doors: {
    south: { x: 4.65, w: 6.7, h: 4.9 },                         // (world x 41.9: the hangar's rear door's line)
    // On the east wall (world z -45). 4.4 x 4.0 m (7.0 x 6.4 units) so the Haas GM-2-5AX (3.48 m at its shipping
    // size, about 3.6 m on its skates) is rolled in here; under floor 2's deck (its underside at 6.9)
    dock: { z: 8.6, w: 7.0, h: 6.4 },
    // Through the back wall into the VS-3's bay, on the main aisle's line (a roll door)
    bay: { x: 4.65, w: 5.6, h: 4.9 }
  },
  // The one-storey bay at the back for the Haas VS-3 (Jeremiah, 2026-12-21: "Bay for VS-3 only"): against the back
  // wall (local z -20 to -35.6, x -5.65 to the building's east wall line), 8.2 to the eaves, 7.55 (4.72 m) clear under
  // its roof beams. dock: its own roll door on the east side, where the machine is brought in. mill: the VS-3's middle
  // (3.5 in front of it, 1.2 or more behind and at each end).
  bay: { x0: -5.65, x1: 13.25, z0: -35.6, z1: -20, h: 8.2, rise: 0.8, dock: { z: -27.5, w: 8.0, h: 6.0 }, mill: { x: 3.8, z: -28.925, ry: 0 } },
  // The freight lift's shaft (the cab open to the east). Rated 20,000 kg (Jeremiah, 2026-12-15: "The lift should
  // take 20tons"): a heavy goods lift of the Lödige OLYMPUS class (lodige.com: loads to 20,000 kg, 0.15-0.6 m/s,
  // cabin widths 2-8 m, forklift access; its car sizes are not published, so these are ours). The car (the
  // platform inside the shaft) is 3.75 m deep from its east opening (6.0 units): the 2 t forklift is 2.01 m to its
  // fork face plus a 1.2 m pallet, so it drives straight in with the pallet and Kelo; 4.5 m wide (7.2 units)
  // along the opening, 3.0 m clear under the car's roof (mps: its speed, 0.4 m/s). Guide rails on the north
  // and south walls; the drive (an assumption: a traction machine on top of the shaft, its counterweight
  // between the car and the west wall) is not from a Lödige sheet. The shaft keeps 0.3 units clear of the
  // floor-4 routers' row (which starts at the lift aisle's south edge) and of the stair.
  lift: { x: -9.5, z: -15.9, w: 6.6, d: 7.4, kg: 20000, mps: 0.4, carH: 2.5, cw: 0.5 },
  // Decks for floors 2 to 4: an assumed design to EN 1991-1-1 forklift class FL3 (net weight to 44 kN, a 25 kN
  // hoisting load, static axle load Qk 63 kN; from a secondary copy of Tables 6.5-6.6, not the standard)
  deck: { flClass: 'FL3', axleKN: 63, assumed: true },
  // The stair (floors 1 to 4) against the west wall, south of the lift shaft: a switchback of two 1.1 m
  // (1.76-unit) flights a storey on risers of about 0.222 m (2 x 9 for the 4.0 m storeys, 2 x 10 for floor 1's
  // 4.43 m) and treads of 0.28 m, a 1.1 m floor landing (the south end, open to the east) and a half landing at
  // the north end: 3.7 x 7.6 units (js/workshopnorth.js northStairGeom)
  stair: { x: -11.3, z: -6.4, w: 3.7, d: 7.6 },
  // floor 1's aisles: the main aisle from the south door to the north wall, a cross aisle to the dock and
  // one to the lift landing (which ends at the lift, so its T with the main aisle is the turnaround)
  aisles: [
    { key: 'main', x: 4.65, z: 0, w: 5.6, d: 39.2 },
    { key: 'dock', x: 10.33, z: 8.6, w: 5.75, d: 5.6 },
    { key: 'lift', x: -2.075, z: -15, w: 8.25, d: 5.6 }
  ],
  dockApron: { minX: 50.5, maxX: 56.5, minZ: -50.0, maxZ: -40.0 },          // world: concrete from the dock door onto the pass
  zones: { A: { label: 'A  LARGE CNC MILLS', x: 0.6, z: -4.0, w: 6.0, d: 22.4 }, C: { label: 'C  VS-3 BAY', x: -2.6, z: -21.8, w: 6.0, d: 3.5 } }
};
// The P/D points of floor 1 (local): pallet spots along the aisle edges, each with the side it is
// approached from (ry: the truck's heading as it comes in, forks first)
function northBuildingPD() {
      const B = NORTH_BUILDING, main = B.aisles[0], out = [];
      const west = main.x - main.w / 2, east = main.x + main.w / 2, half = 0.8;
      // one in front of each machine in a row (js/workshopnorth.js NORTH_ROWS), on its floor: A1... the mills on floor 1
      // (the VS-3's just inside its bay, at the end of the main aisle), P1... and E1... the printers' west and east rows
      // on floor 2, W1... floor 3, R1... the routers on floor 4
      const rows = typeof WORKSHOP_MACHINES === 'undefined' ? [] : Object.values(WORKSHOP_MACHINES)
        .filter(d => d.building === 'north' && d.side && !d.noPD && d.at).sort((a, b) => (a.floor - b.floor) || (b.at.z - a.at.z));
      const n = {};
      rows.forEach(d => {
        const pre = d.floor === 1 ? 'A' : d.side === 'east' ? 'E' : ['P', 'W', 'R'][d.floor - 2];
        n[pre] = (n[pre] || 0) + 1;
        if (d.side === 'bay') out.push({ key: pre + n[pre], zone: d.zone, floor: 1, x: main.x, z: -B.d / 2 - 0.96 - 0.15, ry: Math.PI / 2, machine: d.key });
        else out.push({ key: pre + n[pre], zone: d.zone, floor: d.floor || 1, x: d.side === 'west' ? west - half - 0.15 : east + half + 0.15, z: d.at.z + (d.pdOff || 0), ry: d.side === 'west' ? Math.PI : 0, machine: d.key });
      });
      // the dock (just inside its door) and the lift's landing (on the cab's floor)
      out.push({ key: 'dock', zone: 'dock', floor: 1, x: B.w / 2 - 2.2, z: B.doors.dock.z + 1.8, ry: 0 });
      out.push({ key: 'lift', zone: 'lift', floor: 1, x: B.lift.x, z: B.lift.z, ry: Math.PI });
      return out;
    }
// Is a world point inside the north building: under its floors, or in the one-storey bay at its back?
function inNorthBuilding(x, z, pad = 0) {
      const B = NORTH_BUILDING, Y = B.bay, lx = x - B.x, lz = z - B.z;
      return (Math.abs(lx) < B.w / 2 - pad && Math.abs(lz) < B.d / 2 - pad) || (lx > Y.x0 + pad && lx < Y.x1 - pad && lz > Y.z0 + pad && lz <= Y.z1 + pad);
    }
function northBuildingToWorld(lx, lz) { return { x: NORTH_BUILDING.x + lx, z: NORTH_BUILDING.z + lz }; }

const WS_F1 = 0.12;                      // floor 1 top, above the pad
const WS_F2 = 5.4;                       // floor 2 deck top
const WS_F3 = 13.0;                      // floor 3 deck top (glass studio)
const WS_EAVE = 19.4;

function wsFloorY(floor) {
      return floor === 3 ? WS_F3 : floor === 2 ? WS_F2 : WS_F1;
    }
const WS_IN = { x: WORKSHOP_SITE.w / 2 - 0.15, z: WORKSHOP_SITE.d / 2 - 0.15 };
// The freight elevator platform (local coordinates): a truck drives straight in through the east door
const WS_LIFT = { x: 5.85, z: 2.65, w: 4.0, d: 9.3 };
const WS_LIFT_GATE = 5.3;                // where he steps on and off the platform on floor 1 (z: the middle of its gate)
// The landing gates' openings (z from, to) and where he walks through each. Floor 2's is 2.7 units = 1.69 m, for a machine up
// to 1.5 m wide on a pallet truck, north of the column at z 6 and the lift's south mast (z 6.14 to 6.46) that stood in the
// old one. Floor 1's is 1 m, between the desktop printers' bench and the mast (the support-removal waterjet stood there:
// now by the south wall); floor 3's is 0.81 m, between the wood bench and the mast.
const WS_LIFT_GAP = { 1: [4.5, 6.1], 2: [3.1, 5.8], 3: [4.8, 6.1] };
const WS_LIFT_SIGN = 3.2;                // the signs over the gates, their middle: he (2.9) and what he brings pass under them
function wsLiftGateZ(floor) { const g = WS_LIFT_GAP[floor] || WS_LIFT_GAP[1]; return (g[0] + g[1]) / 2; }
const WS_DOORS = {
  vehicle: { x: 5.85, w: 4.15, h: 4.9 },
  hangar: { x: -5.95, w: 3.6, h: 4.9 },
  // Staff door: 1.5 x 3.4 units = 0.94 x 2.13 m, a standard 36 x 84 in. (0.91 x 2.13 m) commercial door
  person: { x: 0.3, w: 1.5, h: 3.4 }
};
const WORKSHOP_MACHINES = {};            // key -> machine definition (registerWorkshopMachine)

// Where the welding, bench work and big assemblies happen. Other systems (js/welding.js,
// js/workbench.js, the assembly builds) can move into these: each has a world position (x, y, z),
// the way the work faces (rotY) and where he stands (stand).
const WORKSHOP_STATIONS = {
  // foot: what really stands on the floor there, as boxes [x0, x1, z0, z1] from the station's centre,
  // measured off the built models (js/weldstudio.js: the table, the welder on its cart, the stock rack,
  // spare cylinders and offcut bin on the left, the extractor's wall post; js/workbench.js: the bench and
  // the steel one beside it; the weld bay's west screen is in the rack's box). wsObstacles covers each box with circles, so no route clips a corner of them.
  weld: { local: { x: -2.8, z: -17.6 }, floor: 1, rotY: 0, size: { w: 3.4, d: 2.2 }, label: 'Welding Studio',
    foot: [[-1.2, 1.2, -0.7, 0.7], [0.86, 1.96, 0, 0.85], [1.34, 1.96, -0.79, 0], [-2.0, -1.25, -2.1, 0.85], [-1.69, -1.11, -2.02, -1.74], [-0.49, -0.11, -2.06, -0.5], [2.66, 3.54, -1.66, -0.86],   // (the last: his hood on its hook, js/weldhood.js)
      [3.52, 4.48, -0.13, 0.19], [3.52, 4.48, 0.19, 0.51], [3.52, 4.48, 0.51, 0.83]] },   // (the last three: the crane pillar's base plate, js/weldcrane.js WELD_CRANE, in strips so its circles hug it)
  bench: { local: { x: 2.8, z: -18.5 }, floor: 1, rotY: 0, size: { w: 3.2, d: 1.8 }, label: 'Work Bench',
    foot: [[-1.1, 1.15, -0.46, 0.46], [1.22, 4.45, -0.45, 0.45]] },   // (the bench; the steel one with the drill press, saws, notcher and vise: js/benchtools.js, js/metalbench.js)
  assembly: { local: { x: -5.9, z: 4.6 }, floor: 1, rotY: 0, size: { w: 17, d: 12.7 }, label: 'Hangar build bay 1', world: { x: 33.1 - 2.7, z: -16.5 - 1.85 } },
  assembly2: { local: { x: -5.9, z: 4.6 }, floor: 1, rotY: 0, size: { w: 7.0, d: 3.6 }, label: 'Hangar build bay 2', world: { x: 33.1 - 7.6, z: -16.5 + 6.5 } },
  smallAssembly: { local: { x: -5.9, z: 4.6 }, floor: 1, rotY: 0, size: { w: 3.4, d: 4.6 }, label: 'Small-parts assembly bay', past: true,
    foot: [[-0.5, 0.5, -2.05, -0.75], [0.95, 1.55, -2.0, -1.6]] },   // (its two sawhorses, as one, and the parts cart: no way knew of them, and he walked up to one on his way to the stairs until he touched it)
  electronics: { local: { x: 2.86, z: -1.0 }, floor: 2, rotY: -Math.PI / 2, size: { w: 2.4, d: 1.2 }, label: 'Electronics bench' },
};

// --- Levelling the ground ------------------------------------------------------------------------------
// getAnalyticalGroundHeight (js/scene.js) asks this for every point: inside the footprint and its
// apron the ground is flat at WORKSHOP_PAD_Y, and it blends back to the natural slope around it
// (cutting into the foot of the eastern cliff behind it).
// Is (x, z) on the level part itself (inside the pad, the lane or the north land)? There the hillside's own height
// does not count, so js/scene.js getAnalyticalGroundHeight does not work it out (the forklift's planner asks millions
// of times)
function workshopLevelAt(x, z) {
      const n = z > -5 ? Math.min(4, WORKSHOP_LAND_RECTS.length) : WORKSHOP_LAND_RECTS.length;
      for (let i = 0; i < n; i++) { const r = WORKSHOP_LAND_RECTS[i]; if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return true; }
      return false;
    }

// The height of the Workshop's land at (x, z) given the natural ground there (base). Inside the pad
// or the lane it is flat; round the pad it blends back to the slope (a long cut slope into the cliff
// to the north); off the end of the lane it shelves down to the lake bed as a beach.
// (a point further from every piece than its slope reaches keeps its own ground: asked 300,000 times before the first picture,
// mostly far away. The box round all of them with the widest slope says so at once)
let workshopLandReach = null;
function workshopLandAt(x, z, base) {
      const L = WORKSHOP_LAND;
      let B = workshopLandReach;
      if (!B || B.n !== WORKSHOP_LAND_RECTS.length) {
        const R = WORKSHOP_LAND_RECTS, m = Math.max(1.2, L.blend, L.blendNorth, L.shore, ...R.map(r => Math.max(r.blend || 0, r.blendS || 0))), H = WORKSHOP_HANGAR, N = typeof NORTH_BUILDING !== 'undefined' ? NORTH_BUILDING.dockApron : null, all = [...R, L.apron, L.road, { minX: H.x - H.door.w / 2 - 1, maxX: H.x + H.door.w / 2 + 1, minZ: H.z, maxZ: H.z + H.d / 2 }, ...(N ? [N] : [])];
        B = workshopLandReach = { n: R.length, minX: Math.min(...all.map(r => r.minX)) - m, maxX: Math.max(...all.map(r => r.maxX)) + m, minZ: Math.min(...all.map(r => r.minZ)) - m, maxZ: Math.max(...all.map(r => r.maxZ)) + m };
      }
      if (x < B.minX || x > B.maxX || z < B.minZ || z > B.maxZ) return base;
      // (under the apron, its threshold and the forklift road the ground comes up to just under the slab's
      // top, so Kelo, his vehicles and the plane stand on the slab, not 0.05-0.12 below it)
      const slab = workshopSlabTopAt(x, z);
      if (slab !== null) return slab - 0.03;
      let k = 1;
      // (the north land and its slopes are all north of z -5: skip it for the valley's points)
      const nR = z > -5 ? 4 : WORKSHOP_LAND_RECTS.length;   // (the pass's mouth eases over 8 units, so z > -15.6 is never touched)
      if (workshopLevelAt(x, z)) return L.y;
      for (let i = 0; i < nR && i < WORKSHOP_LAND_RECTS.length; i++) {
        const r = WORKSHOP_LAND_RECTS[i], dx = Math.max(0, r.minX - x, x - r.maxX), dzN = Math.max(0, r.minZ - z), dzS = Math.max(0, z - r.maxZ);
        const blend = dzS > 0 && r.blendS ? r.blendS : r.blend || (dzN > 0 ? L.blendNorth : dzS > 0 && r === L.lane ? L.shore : L.blend);
        if (dx >= blend || dzN >= blend || dzS >= blend) continue;
        const out = Math.hypot(dx, dzN, dzS);
        const t = Math.min(1, out / blend);
        k = Math.min(k, t * t * (3 - 2 * t));
      }
      return k >= 1 ? base : L.y + (base - L.y) * k;
    }

// (the name scene.js asks for)
function workshopPadAt(x, z, base) {
      return workshopLandAt(x, z, base);
    }

// The top of the hangar's apron, its threshold and the forklift road (layout 1) at a world point, or null
// off them: these slabs sit above the levelled ground (buildWorkshopHangar3D), so anything driven on them
// stands on their top, not on the ground. Threshold and apron 0.12 above the pad at the door, the apron
// falling 1.5% to its drain; the road 0.05 above it.
function workshopSlabTopAt(x, z) {
      const H = WORKSHOP_HANGAR, L = WORKSHOP_LAND, front = H.z + H.d / 2, back = H.z - H.d / 2;
      const A = L.apron, R = L.road;
      if (Math.abs(x - H.x) < H.door.w / 2 + 1 && z >= front && z <= front + 1.2) return L.y + 0.12;
      if (A && x > A.minX && x < A.maxX && z > front + 1.2 && z < A.maxZ) return L.y + 0.12 - (z - front - 1.2) * 0.015;
      if (R && x > R.minX && x < R.maxX && z > R.minZ && z < back) return L.y + 0.05;
      // (and the north building's dock apron, layout step 2)
      const DA = typeof NORTH_BUILDING !== 'undefined' ? NORTH_BUILDING.dockApron : null;
      if (DA && x > DA.minX && x < DA.maxX && z > DA.minZ && z < DA.maxZ) return L.y + 0.05;
      return null;
    }

function inWorkshopSite(x, z, pad = 0) {
      return WORKSHOP_LAND_RECTS.some(r => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad);
    }

// A point in the building's own coordinates (x across, z towards the front doors), as a world point
function workshopToWorld(lx, lz, floor = 1) {
      const s = WORKSHOP_SITE;
      return { x: s.x + lx, z: s.z + lz, y: WORKSHOP_PAD_Y + wsFloorY(floor) };
    }

function workshopStation(key) {
      const st = WORKSHOP_STATIONS[key];
      if (!st) return null;
      if (st.world) {
        const y = WORKSHOP_PAD_Y + 0.12;
        return { key, label: st.label, x: st.world.x, y, z: st.world.z, rotY: st.rotY, floor: 1, size: st.size, stand: { x: st.world.x, y, z: st.world.z + st.size.d / 2 + 0.8 } };
      }
      const w = workshopToWorld(st.local.x, st.local.z, st.floor);
      return { key, label: st.label, x: w.x, y: w.y, z: w.z, rotY: st.rotY, floor: st.floor, size: st.size,
        stand: workshopToWorld(st.local.x, st.local.z - (st.size.d / 2 + 0.55), st.floor) };
    }

// Where he stands to work at a station, in the Workshop's own (local) frame: what goIntoWorkshop stops
// and wsWalkTo take (workshopStation(key).stand is the same spot in world coordinates)
function workshopStationStandLocal(key) {
      const st = WORKSHOP_STATIONS[key];
      if (!st || st.world || !st.local) return null;
      // (the welding table and the bench are worked from their front, the +z side towards the aisle: their
      // backs are against the wing's back wall)
      if (key === 'bench' && typeof WORK_BENCH !== 'undefined') return { x: WORK_BENCH.x - WORKSHOP_SITE.x, z: WORK_BENCH.z - WORKSHOP_SITE.z };
      return { x: st.local.x, z: st.local.z + (st.size.d / 2 + 0.55) };
    }

// A station's footprint boxes (WORKSHOP_STATIONS[key].foot) as circles on the Workshop's grid, every
// corner inside one: each box is cut into near-square cells along its length, one circle round each cell
function wsStationCircles(key) {
      const st = WORKSHOP_STATIONS[key], out = [];
      if (!st || !st.local) return out;
      (st.foot || [[-st.size.w / 2, st.size.w / 2, -st.size.d / 2, st.size.d / 2]]).forEach(([x0, x1, z0, z1]) => {
        const w = x1 - x0, d = z1 - z0, alongX = w >= d, long = Math.max(w, d), short = Math.min(w, d);
        const n = Math.max(1, Math.ceil(long / short)), cell = long / n, r = Math.hypot(cell / 2, short / 2);
        for (let i = 0; i < n; i++) {
          const c = -long / 2 + cell * (i + 0.5);
          out.push({ x: st.local.x + (x0 + x1) / 2 + (alongX ? c : 0), z: st.local.z + (z0 + z1) / 2 + (alongX ? 0 : c), r, station: key });
        }
        // (and a small one on each corner: a walk that ends right up to the thing trims the big circles back to that spot,
        // and a line past them then cut the welder cart's corner, once the Haas VS-1 no longer stood in that line)
        // (none where he only walks past: st.past)
        if (!st.past) [x0, x1].forEach(x => [z0, z1].forEach(z => out.push({ x: st.local.x + x, z: st.local.z + z, r: 0.1, station: key })));
      });
      return out;
    }

// A pin and a place on the map, and his name for it (added before the scene builds its labels)
if (typeof TOWN_LOCATIONS !== 'undefined' && !TOWN_LOCATIONS.workshop) {
  TOWN_LOCATIONS.workshop = {
    id: 'workshop', name: 'Workshop', building: "Kelo-1's Workshop", icon: '🏭',
    x: WORKSHOP_SITE.x + WS_DOORS.person.x, z: WORKSHOP_SITE.z + WORKSHOP_SITE.d / 2 + 1.2, showPin: true,
    pinColor: 'from-slate-500/90 to-sky-700/90'
  };
}

function registerWorkshopMachine(def) {
      if (!def || !def.key) return null;
      WORKSHOP_MACHINES[def.key] = { floor: 1, ...def };
      return WORKSHOP_MACHINES[def.key];
    }

function workshopMachinesOn(floor) {
      // (a machine in another building, js/workshopnorth.js, is not on the Workshop's floors)
      return Object.values(WORKSHOP_MACHINES).filter(m => m.floor === floor && m.at && !m.building);
    }

// Where he stands to work a machine (local), in front of it unless the machine says otherwise
function machineStand(def) {
      if (def.stand) return def.stand;
      const a = def.at.ry || 0, d = (def.size ? def.size.d : 1) / 2 + (def.standOff === undefined ? 0.6 : def.standOff);
      return { x: def.at.x + Math.sin(a) * d, z: def.at.z + Math.cos(a) * d };
    }

// Circles he walks around inside (long machines get a row of them)
function machineCircles(def) {
      const a = def.at.ry || 0, own = (def.leads || []).map(q => ({ x: def.at.x + q.x * Math.cos(a) + q.z * Math.sin(a), z: def.at.z - q.x * Math.sin(a) + q.z * Math.cos(a), r: q.r }));   // (what stands on the floor beside it)
      return [...machineBodyCircles(def), ...own];
    }
function machineBodyCircles(def) {
      const sz = def.size || { w: 1, d: 1 };
      const a = def.at.ry || 0;
      const long = Math.max(sz.w, sz.d), short = Math.min(sz.w, sz.d);
      // (a big one, over 4 units deep: a ring of small circles round its edge, the same 0.25 out from it. A row of
      // circles as wide as it is deep left its corners open, all four of a nearly square one like the Haas VS-1)
      if (short > 4 || def.ring) {   // (ring: a smaller nearly square one the forklift comes close to)
        const fine = def.ring ? 0.5 : 1.2, nx = Math.ceil(sz.w / fine), nz = Math.ceil(sz.d / fine), cx = sz.w / nx, cz = sz.d / nz, ring = [];
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          if (i && j && i < nx - 1 && j < nz - 1) continue;
          const lx = -sz.w / 2 + cx * (i + 0.5), lz = -sz.d / 2 + cz * (j + 0.5);
          ring.push({ x: def.at.x + lx * Math.cos(a) + lz * Math.sin(a), z: def.at.z - lx * Math.sin(a) + lz * Math.cos(a), r: Math.hypot(cx, cz) / 2 });
        }
        return ring;
      }
      // (close enough together that a long thin thing, a clamp rack or a bench, has no gaps to walk through)
      const n = long - short < 1e-6 ? 1 : Math.max(2, Math.ceil((long - short) / Math.max(0.3, short / 2 + 0.25)) + 1);
      const alongX = sz.w >= sz.d;
      const out = [];
      for (let i = 0; i < n; i++) {
        const off = n === 1 ? 0 : -long / 2 + short / 2 + i * (long - short) / (n - 1);
        const lx = alongX ? off : 0, lz = alongX ? 0 : off;
        out.push({ x: def.at.x + lx * Math.cos(a) + lz * Math.sin(a), z: def.at.z - lx * Math.sin(a) + lz * Math.cos(a), r: short / 2 + 0.25 });
      }
      return out;
    }

// --- Materials ------------------------------------------------------------------------------------------
let wsGroup = null;            // the whole building (at the pad, centred)
let wsFloor1 = null;           // floor 1 machines (full models while near)
// The stair tower's two flights and where they start and end. (It stood 0.3 further forward: at its head there was 0.77 between
// the rails' ends and the front glass, and he turned with a thigh and his hands in the wall)
const WS_STAIR_X1 = -7.35, WS_STAIR_X2 = -6.55, WS_STAIR_Z0 = 6.6, WS_STAIR_Z1 = 2.7;
const WS_STAIR_TURN = 2.32;   // his line across the landing half way (1.9 to 2.7)
const WS_STAIR_RAIL = 0.4;    // (so much short of the floor the rails end where he comes past them)
const WS_STAIR_HEAD = 6.8;    // his line along the head of the stairs, midway between the rails' ends (6.2) and the front glass (7.42)
let wsFloor2 = null;           // floor 2 machines (only during a trip upstairs)
let wsStandIns = null;
let wsDeckMeshes = [];
let wsDeck3Meshes = [];
let wsFloor3 = null;           // floor 3 machines (only during a trip up there)
let wsFrontFade = [];          // the front wall panels that fade so the camera can see in during a trip
let wsLift = null;             // the freight elevator platform group
let wsLights = [];
let wsWindowGlass = [];
const wsModels = {};           // machine key -> its built model

function wsRibTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 8;
      const ctx = c.getContext('2d');
      // Trapezoid ribs every 32 px: a bright crown, a shaded flank and the flat pan between
      for (let x = 0; x < 128; x++) {
        const p = x % 32;
        const v = p < 6 ? 210 : p < 9 ? 250 : p < 15 ? 232 : p < 18 ? 180 : 222;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, 0, 1, 8);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 4;
      return tex;
    }

function wsSlatTexture() {
      const c = document.createElement('canvas');
      c.width = 8;
      c.height = 64;
      const ctx = c.getContext('2d');
      for (let y = 0; y < 64; y++) {
        const p = y % 16;
        const v = p < 2 ? 150 : p < 4 ? 245 : 225 - p * 2;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, 8, 1);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

function wsConcreteTexture() {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d6d6d2';
      ctx.fillRect(0, 0, 128, 128);
      let seed = 7;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let i = 0; i < 260; i++) {
        const g = 190 + Math.floor(rnd() * 50);
        ctx.fillStyle = `rgba(${g},${g},${g - 4},0.35)`;
        ctx.beginPath();
        ctx.arc(rnd() * 128, rnd() * 128, 1 + rnd() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Saw-cut control joints
      ctx.strokeStyle = 'rgba(90,90,90,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0.5); ctx.lineTo(128, 0.5); ctx.moveTo(0.5, 0); ctx.lineTo(0.5, 128);
      ctx.stroke();
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

// Real-size texture coordinates on a box (u along its face, v up), tile units per texture repeat
function wsUV(geo, tile) {
      if (typeof worldScaleUVs === 'function') return worldScaleUVs(geo, tile);
      return geo;
    }

// The panels' boxes as one shape, a little thinner than they are (so their own faces are not in their shade)
function mergeDeckShade(list) {
      const pos = [], idx = [];
      list.forEach(m => {
        const p = m.geometry.attributes.position, i = m.geometry.index, n = pos.length / 3;
        m.geometry.computeBoundingBox();
        const top = m.geometry.boundingBox.max.y;
        for (let k = 0; k < p.count; k++) pos.push(p.getX(k) + m.position.x, (p.getY(k) >= top - 1e-4 ? p.getY(k) - 0.08 : p.getY(k)) + m.position.y, p.getZ(k) + m.position.z);
        for (let k = 0; k < i.count; k++) idx.push(n + i.getX(k));
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      return g;
    }

function wsPanel(parent, w, h, d, mat, x, y, z, tile = 2.4) {
      const geo = wsUV(new THREE.BoxGeometry(w, h, d), tile);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y + h / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    }

// A wall along x (front/back) or z (sides) from a to b, with openings [{ c, w, h, y0 }]
function wsWallWithOpenings(parent, axis, fixed, a, b, h, thick, mat, openings, tile, list) {
      // Openings may overlap along the wall (a door under a long window band): the wall is cut into strips
      // at every opening edge, and each strip is solid only where no opening covers it, so a window's
      // below-sill panel never closes a door under it
      if (typeof sightWall === 'function') sightWall(parent, axis, fixed, a, b, h, openings, mat);
      const cuts = [a, b];
      openings.forEach(o => { cuts.push(Math.max(a, Math.min(b, o.c - o.w / 2)), Math.max(a, Math.min(b, o.c + o.w / 2))); });
      const xs = [...new Set(cuts)].sort((p, q) => p - q);
      const segs = [];
      for (let i = 0; i < xs.length - 1; i++) {
        const s0 = xs[i], s1 = xs[i + 1], mid = (s0 + s1) / 2;
        const holes = openings.filter(o => mid > o.c - o.w / 2 && mid < o.c + o.w / 2)
          .map(o => [o.y0 || 0, (o.y0 || 0) + o.h]).sort((p, q) => p[0] - q[0]);
        let y = 0;
        holes.forEach(([h0, h1]) => { if (h0 > y) segs.push([s0, s1, y, Math.min(h0, h)]); y = Math.max(y, h1); });
        if (y < h) segs.push([s0, s1, y, h]);
      }
      segs.forEach(([s0, s1, y0, y1]) => {
        if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
        const len = s1 - s0, mid = (s0 + s1) / 2;
        const m = axis === 'x'
          ? wsPanel(parent, len, y1 - y0, thick, mat, mid, y0, fixed, tile)
          : wsPanel(parent, thick, y1 - y0, len, mat, fixed, y0, mid, tile);
        if (list) list.push(m);
      });
    }

// --- Exterior finish shared by the Workshop and the hangar ------------------------------------------
// The town buildings' level of detail (js/materials.js kit) on a steel shed: cladding panel joints on
// the column lines, a drip flashing over the plinth, box gutters on both eaves with downspouts that
// stand on splash blocks, rake trims up the gable ends and wall-pack lamps that light after dusk.
// All static and opaque, so they are joined per material with the rest of the building.
// o: { W, D, eave (wall top), rise (roof rise), trim,
//      walls: [{ side: 'back'|'front'|'west'|'east', a, b (range along the wall), y0, flash, skip: [[a, b]] }],
//      gutter: [x0, x1], spouts: [[x, z, nx, nz]] (on the wall face, nx/nz pointing out),
//      rakes: [-1, 1], lamps: [[side, along, y]] }
let wsOutdoorLamp = null;
function wsExteriorDetail(g, o) {
      const hx = o.W / 2, hz = o.D / 2, trim = o.trim, gut = typeof bldKit === 'function' ? bldKit().gutter : mmMat('steel');
      const face = { back: [0, -1], front: [0, 1], west: [-1, 0], east: [1, 0] };
      const at = (side, u, off = 0.1) => { const [nx, nz] = face[side]; return nx ? [nx * (hx + off), u] : [u, nz * (hz + off)]; };
      // Panel joints up the column lines (a cover strip every fifth of the wall), and a drip flashing
      (o.walls || []).forEach(w => {
        const len = w.side === 'back' || w.side === 'front' ? o.W : o.D, half = len / 2, along = w.side === 'back' || w.side === 'front';
        const free = u => u > w.a && u < w.b && !(w.skip || []).some(([p, q]) => u > p - 0.25 && u < q + 0.25);
        const h = o.eave - w.y0 - 0.1;
        for (let u = -half + len / 5; u < half - 0.5; u += len / 5) {
          if (!free(u)) continue;
          const [x, z] = at(w.side, u);
          mmBox(g, along ? 0.12 : 0.05, h, along ? 0.05 : 0.12, trim, x, w.y0 + 0.05, z);
        }
        if (!w.flash) return;
        // the flashing runs between the skipped spans (doors)
        let spans = [[Math.max(-half - 0.12, w.a), Math.min(half + 0.12, w.b)]];
        (w.skip || []).forEach(([p, q]) => { spans = spans.flatMap(([s0, s1]) => (p >= s1 || q <= s0) ? [[s0, s1]] : [[s0, p - 0.15], [q + 0.15, s1]]); });
        spans.forEach(([s0, s1]) => {
          if (s1 - s0 < 0.2) return;
          const [x, z] = at(w.side, (s0 + s1) / 2);
          mmBox(g, along ? s1 - s0 : 0.08, 0.06, along ? 0.08 : s1 - s0, trim, x, w.y0, z);
        });
      });
      // Box gutters along both eaves
      const [g0, g1] = o.gutter || [-hx - 0.4, hx + 0.4], gz = hz + 0.62;
      [-1, 1].forEach(sz => mmBox(g, g1 - g0, 0.18, 0.2, gut, (g0 + g1) / 2, o.eave - 0.2, sz * gz));
      // Downspouts: the pipe down the wall, a gooseneck out to the gutter, the shoe and a splash block
      (o.spouts || []).forEach(([x, z, nx, nz]) => {
        const px = x + nx * 0.17, pz = z + nz * 0.17, sz = Math.sign(z) || 1;
        mmBox(g, 0.13, o.eave - 0.75, 0.13, gut, px, 0.2, pz);
        mmRod(g, [px, o.eave - 0.58, pz], [Math.max(g0 + 0.1, Math.min(g1 - 0.1, px)), o.eave - 0.18, sz * gz], 0.065, gut);
        mmBox(g, 0.13 + Math.abs(nx) * 0.2, 0.13, 0.13 + Math.abs(nz) * 0.2, gut, px + nx * 0.1, 0.1, pz + nz * 0.1);
        mmBox(g, nx ? 0.6 : 0.34, 0.06, nz ? 0.6 : 0.34, 'concrete', px + nx * 0.45, -0.02, pz + nz * 0.45);
        [1.2, o.eave * 0.5, o.eave - 1.0].forEach(y => mmBox(g, 0.16, 0.05, 0.16, gut, px - nx * 0.06, y, pz - nz * 0.06));
      });
      // Rake trims up the gable ends
      const pitch = Math.atan2(o.rise, hz + 0.5), rl = Math.hypot(hz + 0.5, o.rise);
      (o.rakes || [-1, 1]).forEach(sx => [-1, 1].forEach(sz => mmBox(g, 0.08, 0.24, rl, trim, sx * (hx + 0.42), o.eave + o.rise / 2 - 0.02, sz * (hz + 0.5) / 2, { centre: true, rx: sz * pitch })));
      // Wall-pack lamps (one shared glowing lens material, lit after dusk by wsUpdateLighting)
      if (!wsOutdoorLamp) {
        wsOutdoorLamp = mmGlow('window');
        wsOutdoorLamp.emissive.setHex(0xfff4d6);
        wsLights.push({ mesh: { material: wsOutdoorLamp }, outdoor: true });
      }
      (o.lamps || []).forEach(([side, u, y]) => {
        const [nx, nz] = face[side], [x, z] = at(side, u, 0.24);
        const K = typeof bldKit === 'function' ? bldKit() : null;
        mmBox(g, nx ? 0.25 : 0.4, 0.22, nx ? 0.4 : 0.25, K ? K.darkMetal : 'dark', x, y, z);
        mmBox(g, nx ? 0.18 : 0.32, 0.03, nx ? 0.32 : 0.18, K ? K.bulb : wsOutdoorLamp, x + nx * 0.02, y - 0.02, z + nz * 0.02);
      });
    }

// --- The building ---------------------------------------------------------------------------------------
function buildWorkshop3D() {
      if (wsGroup || typeof scene === 'undefined' || !scene) return;
      const S = WORKSHOP_SITE, W = S.w, D = S.d, hx = W / 2, hz = D / 2;
      wsGroup = new THREE.Group();
      wsGroup.position.set(S.x, WORKSHOP_PAD_Y, S.z);
      wsGroup.userData.isWorkshop = true;

      const rib = wsRibTexture();
      const cladding = new THREE.MeshStandardMaterial({ color: 0xd3d8de, roughness: 0.5, metalness: 0.22, map: rib, bumpMap: rib, bumpScale: 0.03 });
      const cladDark = new THREE.MeshStandardMaterial({ color: 0x3b4a5e, roughness: 0.5, metalness: 0.25, map: rib, bumpMap: rib, bumpScale: 0.03 });
      // The front wall shares the look but fades on its own during a trip
      const cladFront = cladding.clone();
      const cladFrontDark = cladDark.clone();
      [cladFront, cladFrontDark].forEach(m => { m.transparent = true; m.opacity = 1; });
      const trim = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.5, metalness: 0.4 });
      const plinth = new THREE.MeshStandardMaterial({ color: 0x8f8f8a, roughness: 0.92 });
      const floorMat = floorMaterial('shopfloor', { own: true, at: [S.x - W / 2, S.z - D / 2], fit: [W, D] });
      const slat = wsSlatTexture();
      const doorMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.45, map: slat, bumpMap: slat, bumpScale: 0.02 });
      // Weathering (M15): a splash band of road dirt up the foot of the walls and doors, worn edges, a
      // little mottling, and scuffs on the floors (js/heavykit.js hvGrime, heights from the ground)
      if (typeof hvGrime === 'function') {
        [cladding, cladDark, cladFront, cladFrontDark].forEach(m => hvGrime(m, { world: true, top: 1.5, dirt: 0.42, wear: 0.25, mottle: 0.12, scale: 0.35 }));
        hvGrime(plinth, { world: true, top: 1.0, dirt: 0.5, wear: 0.4, mottle: 0.2, scale: 0.35 });
        hvGrime(doorMat, { world: true, top: 1.2, dirt: 0.45, wear: 0.35, mottle: 0.1, scale: 0.35 });
      }
      const steel = mmMat('steel'), yellow = mmMat('yellow');
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x9cc7e6, roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.38, emissive: 0xffd9a0, emissiveIntensity: 0 });
      wsWindowGlass.push(glassMat);
      // Real-size textures: one rib every 0.3 units, slats 0.3 apart
      rib.repeat.set(1, 1);

      // Slab and the apron in front of the doors
      const slab = wsPanel(wsGroup, W + 0.6, 0.38, D + 0.6, plinth, 0, -0.3, 0, 3);
      slab.castShadow = false;
      const floor1 = wsPanel(wsGroup, W - 0.2, 0.04, D - 0.2, floorMat, 0, WS_F1 - 0.04, 0, 3.2);
      floor1.castShadow = false;
      const apron = wsPanel(wsGroup, W + 2.4, 0.06, 1.0, floorMat, 0, -0.04, hz + 0.6, 3.2);
      apron.castShadow = false;
      // The paved vehicle lane from door 1 down the east side to the beach (WORKSHOP_LAND.lane)
      const ln = WORKSHOP_LAND.lane, laneZ1 = ln.maxZ - 0.9 - S.z, laneZ0 = hz + 1.1;
      const asphalt = floorMaterial('asphalt');
      // (east of x 58.6: the plant's pad, js/plants.js, ends there)
      const lx0 = Math.max(ln.minX, 58.6), lx1 = ln.maxX - 0.3;
      const lanePave = wsPanel(wsGroup, lx1 - lx0, 0.04, laneZ1 - laneZ0, asphalt, (lx0 + lx1) / 2 - S.x, -0.03, (laneZ0 + laneZ1) / 2, 3.2);
      lanePave.castShadow = false;
      for (let z = laneZ0 + 1.0; z < laneZ1 - 0.6; z += 2.2) mmBox(wsGroup, 0.12, 0.006, 1.1, 'yellow', (lx0 + lx1) / 2 - S.x, 0.012, z);

      // Walls: a concrete plinth course, then steel cladding up to the eaves, with a dark band
      // and the clerestory glazing high up on the long walls
      const wallT = 0.16;
      const doorOpen = Object.values(WS_DOORS).map(d => ({ c: d.x, w: d.w, h: d.h }));
      // Front (south): doors, windows on floor 2
      const frontWin = [{ c: -1.9, w: 3.2, h: 1.4, y0: 7.2 }, { c: 1.9, w: 2.6, h: 1.4, y0: 7.2 }, { c: -1.9, w: 3.2, h: 1.4, y0: 14.8 }, { c: 1.9, w: 2.6, h: 1.4, y0: 14.8 }];
      wsWallWithOpenings(wsGroup, 'x', hz, -hx, hx, 0.9, wallT + 0.04, plinth, doorOpen.map(o => ({ ...o, h: 0.9 })), 2.4, wsFrontFade);
      const frontGroup = mmGroup(wsGroup, 0, 0.9, 0);
      wsWallWithOpenings(frontGroup, 'x', hz, -hx, hx, WS_EAVE - 0.9 - 2.0, wallT, cladFront,
        [...doorOpen.map(o => ({ ...o, h: o.h - 0.9 })), ...frontWin.map(o => ({ ...o, y0: o.y0 - 0.9 }))], 0.32 * 4, wsFrontFade);
      const frontBand = mmGroup(wsGroup, 0, WS_EAVE - 2.0, 0);
      wsWallWithOpenings(frontBand, 'x', hz, -hx, hx, 2.0, wallT, cladFrontDark, [{ c: 0, w: W - 1.2, h: 1.1, y0: 0.45 }], 1.28, wsFrontFade);
      // Back (north)
      // (door 4 through to the north wing, on the line of door 1 and the freight elevator)
      const backDoor = WS_WING.doors.shop;
      // (the floor-1 window band ends 0.5 units short of door 4: it ran over the door's opening, its glass and
      // mullions 3.1 to 4.4 units up in a 4.9-unit door)
      const wsBackWin = { x0: -6.0, x1: backDoor.x - backDoor.w / 2 - 0.5 };
      wsBackWin.c = (wsBackWin.x0 + wsBackWin.x1) / 2; wsBackWin.w = wsBackWin.x1 - wsBackWin.x0;
      wsWallWithOpenings(wsGroup, 'x', -hz, -hx, hx, 0.9, wallT + 0.04, plinth, [{ c: backDoor.x, w: backDoor.w, h: 0.9 }], 2.4);
      const backGroup = mmGroup(wsGroup, 0, 0.9, 0);
      wsWallWithOpenings(backGroup, 'x', -hz, -hx, hx, WS_EAVE - 2.9, wallT, cladding, [{ c: backDoor.x, w: backDoor.w, h: backDoor.h - 0.9 }, { c: wsBackWin.c, w: wsBackWin.w, h: 1.3, y0: 2.2 }, { c: 0, w: W - 1.4, h: 1.3, y0: 7.0 }, { c: 0, w: W - 1.4, h: 1.3, y0: 13.9 }], 1.28);
      const backBand = mmGroup(wsGroup, 0, WS_EAVE - 2.0, 0);
      wsWallWithOpenings(backBand, 'x', -hz, -hx, hx, 2.0, wallT, cladDark, [{ c: 0, w: W - 1.2, h: 1.1, y0: 0.45 }], 1.28);
      // Sides: the west wall has a loading door facing the helipad, both have strip windows
      wsWallWithOpenings(wsGroup, 'z', -hx, -hz, hz, 0.9, wallT + 0.04, plinth, [{ c: 0.5, w: 3.0, h: 0.9 }], 2.4);
      const westGroup = mmGroup(wsGroup, 0, 0.9, 0);
      wsWallWithOpenings(westGroup, 'z', -hx, -hz, hz, WS_EAVE - 2.9, wallT, cladding, [{ c: 0.5, w: 3.0, h: 2.8 }, { c: -4.5, w: 4.0, h: 1.2, y0: 1.4 }, { c: 0, w: D - 2, h: 1.3, y0: 7.0 }, { c: 0, w: D - 2, h: 1.3, y0: 13.9 }], 1.28);
      wsWallWithOpenings(mmGroup(wsGroup, 0, WS_EAVE - 2.0, 0), 'z', -hx, -hz, hz, 2.0, wallT, cladDark, [], 1.28);
      wsWallWithOpenings(wsGroup, 'z', hx, -hz, hz, 0.9, wallT + 0.04, plinth, [], 2.4);
      wsWallWithOpenings(mmGroup(wsGroup, 0, 0.9, 0), 'z', hx, -hz, hz, WS_EAVE - 2.9, wallT, cladding, [{ c: -4.6, w: 4.4, h: 1.2, y0: 1.4 }, { c: 0, w: D - 2, h: 1.3, y0: 7.0 }, { c: 0, w: D - 2, h: 1.3, y0: 13.9 }], 1.28);
      wsWallWithOpenings(mmGroup(wsGroup, 0, WS_EAVE - 2.0, 0), 'z', hx, -hz, hz, 2.0, wallT, cladDark, [], 1.28);

      // Glazing in all the window openings (one pane each, with mullions)
      const glaze = (axis, fixed, c, w, y0, h) => {
        const pane = axis === 'x' ? mmBox(wsGroup, w, h, 0.04, glassMat, c, y0, fixed) : mmBox(wsGroup, 0.04, h, w, glassMat, fixed, y0, c);
        const n = Math.max(1, Math.round(w / 1.2));
        for (let i = 0; i <= n; i++) {
          const o = -w / 2 + i * w / n;
          if (axis === 'x') mmBox(wsGroup, 0.06, h, 0.08, trim, c + o, y0, fixed);
          else mmBox(wsGroup, 0.08, h, 0.06, trim, fixed, y0, c + o);
        }
        if (axis === 'x') { mmBox(wsGroup, w, 0.06, 0.1, trim, c, y0, fixed); mmBox(wsGroup, w, 0.06, 0.1, trim, c, y0 + h - 0.06, fixed); }
        else { mmBox(wsGroup, 0.1, 0.06, w, trim, fixed, y0, c); mmBox(wsGroup, 0.1, 0.06, w, trim, fixed, y0 + h - 0.06, c); }
        return pane;
      };
      frontWin.forEach(o => wsFrontFade.push(glaze('x', hz, o.c, o.w, o.y0, o.h)));
      wsFrontFade.push(glaze('x', hz, 0, W - 1.2, WS_EAVE - 2.0 + 0.45, 1.1));
      glaze('x', -hz, 0, W - 1.2, WS_EAVE - 2.0 + 0.45, 1.1);
      glaze('x', -hz, wsBackWin.c, wsBackWin.w, 3.1, 1.3);
      glaze('x', -hz, 0, W - 1.4, 7.9, 1.3);
      glaze('x', -hz, 0, W - 1.4, 14.8, 1.3);
      glaze('z', -hx, 0, D - 2, 14.8, 1.3);
      glaze('z', hx, 0, D - 2, 14.8, 1.3);
      glaze('z', -hx, -4.5, 4.0, 2.3, 1.2);
      glaze('z', -hx, 0, D - 2, 7.9, 1.3);
      glaze('z', hx, -4.6, 4.4, 2.3, 1.2);
      glaze('z', hx, 0, D - 2, 7.9, 1.3);

      // Roll-up doors: the slatted curtain hung from the coil box (closed to the floor; it rolls up on the motion
      // sensor over it, wsDoorAdd), the guide rails, and yellow bollards outside. The front doors have their own
      // materials so they fade with the front wall while he is inside (wsSetFrontFade).
      const doors = {};
      const doorFront = doorMat.clone(), manTrim = trim.clone(), manGlass = glassMat.clone();
      Object.entries(WS_DOORS).forEach(([k, d]) => {
        const g = mmGroup(wsGroup, d.x, 0, hz + 0.02);
        if (k === 'person') {
          // A steel man-door in its frame (closed; he opens it at the handle and it closes behind him)
          mmBox(g, d.w + 0.2, 0.1, 0.22, trim, 0, d.h, 0);
          [-1, 1].forEach(s => mmBox(g, 0.1, d.h, 0.22, trim, s * (d.w / 2 + 0.05), 0, 0));
          const { leaf, levers } = wsManDoorLeaf(g, d.w, d.h, 1, manTrim, manGlass);
          leaf.position.z = 0.08;
          leaf.traverse(o => { if (o.isMesh && (o.material === manTrim || o.material === manGlass)) wsFrontFade.push(o); });
          doors[k] = leaf;
          wsDoorAdd({ name: 'Workshop staff door', kind: 'man', host: wsGroup, part: leaf, levers, along: 'x', c: d.x, p: hz + 0.02, out: 1, w: d.w, h: d.h });
          mmLabel(g, 'STAFF ENTRANCE', 1.2, 0.18, 0, d.h + 0.25, 0.09, { bg: '#1e3a5f', fg: '#fff' });
          // A steel canopy over it on two tie rods
          mmBox(g, d.w + 0.7, 0.1, 1.1, trim, 0, d.h + 0.55, 0.6);
          mmBox(g, d.w + 0.7, 0.14, 0.05, trim, 0, d.h + 0.5, 1.15);
          [-1, 1].forEach(sx => mmRod(g, [sx * (d.w / 2 + 0.2), d.h + 1.45, 0.05], [sx * (d.w / 2 + 0.2), d.h + 0.65, 1.1], 0.02, 'steel'));
          return;
        }
        const curtain = wsRollCurtain(g, doorFront, d.w, d.h, 0, 0.05, 'x');
        wsFrontFade.push(curtain);
        mmBox(g, d.w + 0.4, 0.6, 0.5, trim, 0, d.h, -0.15);
        [-1, 1].forEach(s => {
          mmBox(g, 0.12, d.h, 0.18, steel, s * (d.w / 2 + 0.06), 0, 0);
          mmBox(g, 0.14, 1.5, 0.2, mmMat('hazard'), s * (d.w / 2 + 0.06), 0, 0.02);
          mmBox(g, 0.22, 0.012, 0.9, mmMat('hazard'), s * (d.w / 2 + 0.22), 0.01, 0.55);
          mmCyl(g, 0.12, 1.0, yellow, s * (d.w / 2 + 0.45), 0.5, 1.0);
          mmCyl(g, 0.13, 0.06, mmMat('dark'), s * (d.w / 2 + 0.45), 0.86, 1.0);
        });
        mmLabel(g, k === 'vehicle' ? 'DOOR 1  FREIGHT ELEVATOR' : 'DOOR 3  HANGAR', 2.2, 0.2, 0, d.h + 0.3, 0.11, { bg: '#facc15', fg: '#111827' });
        // the motion sensors: on the coil box's face outside and inside, clear of the sign
        const lenses = [1, -1].map(side => wsDoorSensor(g, d.w / 2 - 0.45, d.h + 0.05, side > 0 ? 0.1 : -0.4, 'x', side));
        doors[k] = curtain;
        wsDoorAdd({ name: k === 'vehicle' ? 'Workshop door 1' : 'Workshop door 3', kind: 'roll', host: wsGroup, part: curtain, lenses, along: 'x', c: d.x, p: hz + 0.02, out: 1, w: d.w, h: d.h, top: d.h });
      });
      // The loading door on the west side (door 2: 3.0 wide, 3.7 high, under its coil box)
      const west = mmGroup(wsGroup, -hx - 0.02, 0, 0.5);
      mmBox(west, 0.5, 0.5, 3.4, trim, 0.15, 3.7, 0);
      const wcurt = wsRollCurtain(west, doorMat, 3.0, 3.7, -0.03, 0, 'z');
      mmLabel(west, 'DOOR 2  DELIVERIES', 2.0, 0.2, -0.1, 3.95, 0, { bg: '#facc15', fg: '#111827', ry: -Math.PI / 2 });
      const wLenses = [-1, 1].map(side => wsDoorSensor(west, side < 0 ? -0.1 : 0.4, 3.75, 1.3, 'z', side));
      doors.west = wcurt;
      wsDoorAdd({ name: 'Workshop door 2', kind: 'roll', host: wsGroup, part: wcurt, lenses: wLenses, along: 'z', c: 0.5, p: -hx, out: -1, w: 3.0, h: 3.7, top: 3.7 });
      wsGroup.userData.doors = doors;

      // Big sign on the front, a wall-pack light over each door, downspouts at the corners
      const sign = makeSignMesh("KELO-1'S WORKSHOP", { bg: '#1e3a5f', fg: '#f8fafc', width: 7.2, height: 0.95, own: true });
      sign.position.set(0, WS_EAVE - 2.6, hz + 0.1);
      wsGroup.add(sign);
      wsFrontFade.push(sign);
      const sub = makeSignMesh('FABRICATION  •  ELECTRONICS  •  WOOD AND GLASS', { width: 6.2, height: 0.42, own: true });
      sub.position.set(0, WS_EAVE - 3.35, hz + 0.1);
      wsGroup.add(sub);
      wsFrontFade.push(sub);
      const packMat = mmGlow('window');
      packMat.emissive.setHex(0xfff4d6);
      const wsK = typeof bldKit === 'function' ? bldKit() : null;
      [-5.95, 0.3, 5.85].forEach(x => {
        const lamp = mmBox(wsGroup, 0.4, 0.22, 0.25, wsK ? wsK.darkMetal : mmMat('dark'), x, 5.6, hz + 0.18);
        const lens = mmBox(wsGroup, 0.32, 0.03, 0.18, wsK ? wsK.bulb : packMat, x, 5.58, hz + 0.2);
        if (x === 0.3 && !wsK) wsLights.push({ mesh: lens, outdoor: true });
        wsFrontFade.push(lamp, lens);
      });
      // Dusk-lit industrial sconces flanking the staff entrance
      [-0.75, 1.35].forEach(x => {
        const sc = mmBox(wsGroup, 0.1, 0.22, 0.14, wsK ? wsK.darkMetal : mmMat('dark'), x, 2.35, hz + 0.1);
        const sb = mmBox(wsGroup, 0.14, 0.14, 0.14, wsK ? wsK.bulb : packMat, x, 2.22, hz + 0.16);
        wsFrontFade.push(sc, sb);
      });
      // Exterior galvanized fume/dust exhaust duct on the east wall
      const ductMat = wsK ? wsK.gutter : steel;
      const strapMat = wsK ? wsK.darkMetal : trim;
      mmBox(wsGroup, 0.65, 1.1, 0.85, strapMat, hx + 0.35, 1.6, -1.8);
      mmBox(wsGroup, 0.36, WS_EAVE - 2.7, 0.36, ductMat, hx + 0.25, 2.7, -1.8);
      [4.5, 8.5, 12.5, 16.5].forEach(y => mmBox(wsGroup, 0.42, 0.08, 0.44, strapMat, hx + 0.23, y, -1.8));
      const exhaustPuffs = mmGroup(wsGroup, hx + 0.25, WS_EAVE - 0.1, -1.8);
      const puffBalls = [0, 1, 2].map(i => {
        const m = steamPuff(0.18 + i * 0.05, 0xdde3ea);
        m.userData.phase = i / 3;
        exhaustPuffs.add(m);
        return m;
      });
      wsGroup.userData.exhaustPuffs = puffBalls;
      [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]].forEach(([x, z]) => mmBox(wsGroup, 0.14, WS_EAVE, 0.14, trim, x + Math.sign(x) * 0.1, 0, z + Math.sign(z) * 0.1));

      // (the front fades during a trip, the north wing covers the back below 5.8 and the hangar the
      // west wall north of z -0.9, so those parts stay plain)
      wsExteriorDetail(wsGroup, { W, D, eave: WS_EAVE, rise: 1.1, trim,
        walls: [{ side: 'east', a: -hz, b: hz, y0: 0.9, flash: true }, { side: 'west', a: -0.9, b: hz, y0: 0.9, flash: true, skip: [[-1.0, 2.0]] },
          { side: 'back', a: -hx, b: hx, y0: 5.8 }],
        spouts: [[hx, hz - 0.45, 1, 0], [-hx, hz - 0.45, -1, 0], [hx, -hz + 0.45, 1, 0]],
        lamps: [['east', -4.6, 5.4], ['east', 4.5, 5.4], ['west', 0.5, 5.4]] });
      // Roof: a low-pitch gable along x with standing seams and a ridge vent, see-through with
      // the "Roofs: Cutaway" switch (and during a trip)
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.55, metalness: 0.5, transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95, side: THREE.DoubleSide });
      const pitch = Math.atan2(1.1, hz);
      [-1, 1].forEach(s => {
        const len = Math.hypot(hz + 0.5, 1.1);
        const roof = new THREE.Mesh(wsUV(new THREE.BoxGeometry(W + 0.8, 0.08, len), 1.0), roofMat);
        roof.position.set(0, WS_EAVE + 0.55, s * (hz + 0.5) / 2);
        roof.rotation.x = s * pitch;
        roof.castShadow = true;
        wsGroup.add(roof);
        if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(roof);
      });
      const ridge = mmBox(wsGroup, W * 0.8, 0.25, 0.5, roofMat, 0, WS_EAVE + 1.1, 0);
      if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(ridge);
      // Roof exhaust turbine vents (hidden cleanly with cutawayRoofMeshes)
      const roofSpinners = [];
      const ventGroups = [];
      [-4.2, 4.2].forEach(vx => {
        const vGroup = mmGroup(wsGroup, vx, WS_EAVE + 0.82, -2.2);
        ventGroups.push(vGroup);
        mmBox(vGroup, 0.72, 0.35, 0.72, ductMat, 0, 0, 0);
        const turb = mmCyl(vGroup, 0.32, 0.38, ductMat, 0, 0.52, 0);
        mmCyl(vGroup, 0.42, 0.1, strapMat, 0, 0.74, 0);
        roofSpinners.push(turb);
        if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(vGroup);
      });
      wsFrameHook(exhaustPuffs, () => {
        const busy = (typeof state !== 'undefined' && state.isBuilding) || (typeof workshopJobRunning !== 'undefined' && Boolean(workshopJobRunning));
        const now = performance.now() * 0.001;
        const spin = busy ? 7.5 : 1.4;
        roofSpinners.forEach(t => { t.rotation.y = now * spin; });
        puffBalls.forEach(p => {
          if (!busy) { p.material.opacity = 0; p.visible = false; return; }
          p.visible = true;
          const u = (now * 0.45 + p.userData.phase) % 1;
          p.position.set(Math.sin(u * 6 + p.userData.phase * 5) * 0.18, u * 2.1, Math.cos(u * 5) * 0.12);
          steamPuffAt(p, 0.8 + u * 1.7, 0.5 * steamFade(u));
        });
      });
      if (typeof dressBuilding === 'function') dressBuilding(wsGroup, [[roofMat, 'metalroof', 1.2], [plinth, 'stone', 2]]);

      // Structure inside: steel columns along the walls and roof trusses. No column stands in a door opening or
      // within 0.1 m (0.16 units) of its sides (Jeremiah, 2026-12-16: "fix the pillars going through entrances in
      // the workshops"): one that would is left out, a column stands at each side of the door instead (unless that
      // side is the corner, where the end wall carries it) and a header beam spans the opening above the door.
      const colHalf = 0.11, colClear = 0.16;
      const wallDoors = { [hz]: Object.values(WS_DOORS), [-hz]: [WS_WING.doors.shop] };
      [-hz, hz].forEach(zw => {
        const z = zw > 0 ? zw - 0.2 : zw + 0.2;
        const spans = wallDoors[zw].map(d => [d.x - d.w / 2 - colClear - colHalf - 0.02, d.x + d.w / 2 + colClear + colHalf + 0.02, d]);
        const xs = [], moved = new Set();
        for (let x = -hx + 0.3; x <= hx - 0.2; x += W / 5) {
          const sp = spans.find(([a, b]) => x > a && x < b);
          if (sp) moved.add(sp); else xs.push(x);
        }
        spans.filter(sp => moved.has(sp)).forEach(([a, b, d]) => {
          [a, b].forEach(x => { if (Math.abs(x) < hx - 0.35 && !xs.some(c => Math.abs(c - x) < 0.5)) xs.push(x); });
          // the header: from column to column (or the corner) over the opening, just above the door's head
          const x0 = Math.max(a, -hx + 0.2), x1 = Math.min(b, hx - 0.2);
          mmBox(wsGroup, x1 - x0, 0.36, 0.22, mmMat('navy'), (x0 + x1) / 2, d.h + 0.05, z);
        });
        xs.forEach(x => mmBox(wsGroup, 0.22, WS_EAVE - 0.1, 0.22, mmMat('navy'), x, 0, z));
      });
      for (let x = -hx + 0.3; x <= hx - 0.2; x += W / 5) mmBox(wsGroup, 0.14, 0.5, D - 0.4, mmMat('navy'), x, WS_EAVE - 0.6, 0);
      // A 10 t bridge crane over the high bay. The bay is 4 units (2.5 m) wide and runs the
      // length of the building, so the runways run along z (hung from the floor-3 deck) and the bridge spans x.
      // Their north ends stop short of the stair landings (z 2.2 on): no head room under a crane there, and his head comes to 2.0 as he turns (BUG-443).
      const C10 = { rw: [-7.45, -4.35], z0: -7.1, z1: 1.8, y: WS_F3 - 1.6, railH: 0.25 };
      const c10x = (C10.rw[0] + C10.rw[1]) / 2, c10half = (C10.rw[1] - C10.rw[0]) / 2, c10top = C10.y + C10.railH;
      C10.rw.forEach(x => {
        mmBox(wsGroup, 0.25, C10.railH, C10.z1 - C10.z0, yellow, x, C10.y, (C10.z0 + C10.z1) / 2);
        // end stops, and the hangers up to the deck
        [C10.z0 + 0.06, C10.z1 - 0.06].forEach(z => mmBox(wsGroup, 0.27, 0.2, 0.12, mmMat('red'), x, c10top, z));
        for (let z = C10.z0 + 0.3; z < C10.z1; z += 2.8) mmBox(wsGroup, 0.12, WS_F3 - 0.3 - c10top, 0.12, mmMat('navy'), x, c10top, z);
      });
      const crane = mmGroup(wsGroup, c10x, c10top, 0);
      crane.name = 'crane10t';
      [-1, 1].forEach(s => {
        mmBox(crane, 0.3, 0.32, 1.0, yellow, s * c10half, 0, 0);                          // end trucks on the rails
        mmBox(crane, 2 * c10half + 0.3, 0.4, 0.2, yellow, 0, 0.1, s * 0.32);             // the two girders
      });
      const craneBeaconMat = mmMat('lampAmber').clone();
      mmCyl(crane, 0.06, 0.12, craneBeaconMat, c10half - 0.3, 0.56, 0.32);
      const trolley10 = mmGroup(crane, 0, 0.5, 0);
      mmBox(trolley10, 0.6, 0.26, 0.9, mmMat('dark'), 0, 0, 0);
      const rope10 = mmCyl(trolley10, 0.012, 1, steel, 0, -0.5, 0);
      const hook10 = mmGroup(trolley10, 0, -2, 0);
      mmBox(hook10, 0.26, 0.28, 0.16, yellow, 0, -0.28, 0);
      mmBox(hook10, 0.05, 0.1, 0.05, steel, 0, -0.38, 0);
      mmLabel(crane, '10 T', 0.5, 0.2, 0, 0.2, 0.43, { bg: '#facc15', fg: '#111827' });
      // the remote's holder on the deck column at z 4.6 (facing the bay); he stands just west of it
      const rem10 = wsCraneHolder(wsGroup, -3.93, WS_F1 + 1.75, 4.6, -Math.PI / 2, '10T');
      wsCraneRig({ id: '10T', name: '10 t crane', parent: wsGroup, bridge: crane, trolley: trolley10, rope: rope10, block: hook10, blockH: 0.38, run: 'z',
        lim: { b: [C10.z0 + 0.6, C10.z1 - 0.6], t: [-(c10half - 0.15 - 0.35), c10half - 0.15 - 0.35], d: [0.6, (c10top + 0.5) - WS_F1 - 0.38 - 0.15] },
        park: { b: C10.z0 + 0.6, t: 0, d: 2.2 }, runways: C10.rw.map(c => ({ c, a0: C10.z0, a1: C10.z1 })), clearY: WS_F1 + 4.6 + 0.4,
        beacon: craneBeaconMat, remote: { ...rem10, stand: { x: -4.6, z: 4.6 } } });
      wsGroup.userData.crane = crane;
      // The red tool roll cabinet and the swarf bin on floor 1 (BUG-120: the cabinet's box hung 0.4 over its casters and the
      // bin 0.3 over the floor): real-size models (tools/blender/workshop/floor_kit.py), standing on it
      wsFloorKit(wsGroup, 'roll-cabinet.glb', -1.8, 2.2, 0, p => {
        mmBox(p, 1.02, 1.34, 0.7, 'red', 0, 0.26, 0);
        [[-0.42, -0.26], [0.42, -0.26], [-0.42, 0.26], [0.42, 0.26]].forEach(([wx, wz]) => mmCyl(p, 0.1, 0.05, 'rubber', wx, 0.1, wz, { axis: 'x' }));
        [-0.42, 0.42].forEach(wx => mmBox(p, 0.06, 0.12, 0.56, 'steel', wx, 0.15, 0));
      });
      wsFloorKit(wsGroup, 'swarf-bin.glb', 2.6, -4.6, 0, p => mmBox(p, 0.58, 0.62, 0.58, 'steel', 0, 0, 0));

      // Floor 2 deck: a steel-framed concrete deck over the main shop (not the high bay, not the lift)
      const deckMat = floorMaterial('shopfloor', { own: true, at: [S.x - W / 2, S.z - D / 2], fit: [W, D], wear: 0.35, stains: 0.35, extra: { transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95 } });
      const deckX0 = -3.95, liftX0 = WS_LIFT.x - WS_LIFT.w / 2 - 0.1, liftZ0 = WS_LIFT.z - WS_LIFT.d / 2 - 0.1;
      const deckA = wsPanel(wsGroup, liftX0 - deckX0, 0.3, D - 0.3, deckMat, (deckX0 + liftX0) / 2, WS_F2 - 0.3, 0, 3.2);
      const deckB = wsPanel(wsGroup, WS_IN.x - liftX0, 0.3, liftZ0 + WS_IN.z, deckMat, (liftX0 + WS_IN.x) / 2, WS_F2 - 0.3, (liftZ0 - WS_IN.z) / 2, 3.2);
      wsDeckMeshes = [deckA, deckB];
      wsDeckMeshes.forEach(m => { m.castShadow = false; if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(m); });
      // Its beams and the columns holding it up
      mmBox(wsGroup, 0.3, 0.45, D - 0.3, mmMat('navy'), deckX0 + 0.15, WS_F2 - 0.75, 0);
      for (let z = -hz + 1.6; z < hz - 0.5; z += 3.5) mmBox(wsGroup, 0.22, WS_F2 - 0.4, 0.22, mmMat('navy'), deckX0 + 0.15, WS_F1, z);
      // Floor beams across under the main deck, 200 mm deep, from the edge beam to the lift side, and the deck's rating on a
      // sign at the landing: 7.5 kN/m2 (est., the usual figure for a light-industry floor; a 1,700 kg placer on its
      // 1.5 x 1.81 m is 6.1)
      for (let z = -hz + 1.6; z < hz - 0.5; z += 1.75) mmBox(wsGroup, liftX0 - deckX0 - 0.3, 0.32, 0.16, mmMat('navy'), (deckX0 + liftX0) / 2 + 0.15, WS_F2 - 0.62, z);
      mmBox(wsGroup, 0.2, 0.32, hz - 0.3 - liftZ0, mmMat('navy'), liftX0 - 0.1, WS_F2 - 0.62, (hz - 0.3 + liftZ0) / 2);   // (along the shaft, between its masts)
      mmLabel(wsGroup, 'FLOOR LOAD  750 KG/M²', 1.6, 0.3, liftX0 - 0.255, WS_F2 + WS_LIFT_SIGN, wsLiftGateZ(2), { bg: '#facc15', fg: '#111827', ry: -Math.PI / 2 });
      // (the deck's corner by the freight elevator: two posts stood here, at z -6 and -2, inside door 4's shop-side
      // turning box, 0.9 m in front of the door and in no obstacle list. Now a beam under the deck's edge carries it
      // from door 4's header (bottom at its head, 4.95) to the freight elevator's north mast)
      { const z0 = -hz + 0.31, z1 = WS_LIFT.z - (WS_LIFT.d / 2 - 0.2) - 0.16; const y0 = WS_WING.doors.shop.h + 0.05; mmBox(wsGroup, 0.22, WS_F2 - y0, z1 - z0, mmMat('navy'), liftX0 - 0.1, y0, (z0 + z1) / 2); }
      // Safety railings along the open edges of the deck
      const rail = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
        [0.55, 1.1].forEach(y => mmBox(wsGroup, 0.05, 0.05, len, yellow, (x0 + x1) / 2, WS_F2 + y, (z0 + z1) / 2, { ry }));
        const n = Math.max(1, Math.round(len / 1.4));
        for (let i = 0; i <= n; i++) mmBox(wsGroup, 0.05, 1.12, 0.05, yellow, x0 + (x1 - x0) * i / n, WS_F2, z0 + (z1 - z0) * i / n);
        mmBox(wsGroup, 0.02, 0.12, len, yellow, (x0 + x1) / 2, WS_F2, (z0 + z1) / 2, { ry });
      };
      rail(deckX0 + 0.05, -hz + 0.3, deckX0 + 0.05, 6.2);   // (open where the walkway from the stairs comes on: it ran across it to the front wall)
      // (open over the pallet place north of the platform: a sliding gate, js/liftpallets.js)
      const NG = LIFT_NORTH_GATE;
      rail(liftX0, liftZ0 - 0.05, NG.x0, liftZ0 - 0.05);
      rail(NG.x1, liftZ0 - 0.05, WS_IN.x, liftZ0 - 0.05);
      rail(liftX0 - 0.05, liftZ0, liftX0 - 0.05, WS_LIFT_GAP[2][0]);
      rail(liftX0 - 0.05, WS_LIFT_GAP[2][1], liftX0 - 0.05, WS_IN.z - 0.1);

      // Floor 3 deck over everything but the lift shaft and the stairwell in the north-west corner
      const deck3Mat = deckMat.clone();
      const stairX1 = -6.15, stairZ0 = 2.35;
      const d3a = wsPanel(wsGroup, stairX1 + WS_IN.x, 0.3, stairZ0 + WS_IN.z, deck3Mat, (-WS_IN.x + stairX1) / 2, WS_F3 - 0.3, (stairZ0 - WS_IN.z) / 2, 3.2);
      const d3b = wsPanel(wsGroup, liftX0 - stairX1, 0.3, D - 0.3, deck3Mat, (stairX1 + liftX0) / 2, WS_F3 - 0.3, 0, 3.2);
      const d3c = wsPanel(wsGroup, WS_IN.x - liftX0, 0.3, liftZ0 + WS_IN.z, deck3Mat, (liftX0 + WS_IN.x) / 2, WS_F3 - 0.3, (liftZ0 - WS_IN.z) / 2, 3.2);
      wsDeck3Meshes = [d3a, d3b, d3c];
      wsDeck3Meshes.forEach(m => { m.castShadow = false; if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(m); });
      // The decks' shade is a thing of its own, never seen: the decks over him are hidden while he works below, and with them went their
      // shadow. The sun came in at the high windows of floor 3 and down on the machines of floor 1
      {
        const shade = new THREE.Mesh(mergeDeckShade([...wsDeckMeshes, ...wsDeck3Meshes]), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
        shade.name = 'deck shade'; shade.castShadow = true; Object.assign(shade.userData, { castLocked: true, solidPass: 'only a shadow' });
        [...wsDeckMeshes, ...wsDeck3Meshes].forEach(m => { m.userData.castLocked = true; });
        wsGroup.add(shade);
        wsGroup.userData.deckShade = shade;
      }
      mmBox(wsGroup, D - 0.3, 0.5, 0.3, mmMat('navy'), 0, WS_F3 - 0.8, 0, { ry: Math.PI / 2 });
      [-6.0, -2.0, 2.0, 6.0].forEach(z => [-3.95, liftX0 - 0.1].forEach(x => mmBox(wsGroup, 0.22, WS_F3 - WS_F2 - 0.4, 0.22, mmMat('navy'), x, WS_F2, z)));
      const rail3 = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0);
        [0.55, 1.1].forEach(y => mmBox(wsGroup, 0.05, 0.05, len, yellow, (x0 + x1) / 2, WS_F3 + y, (z0 + z1) / 2, { ry }));
        const n = Math.max(1, Math.round(len / 1.4));
        for (let i = 0; i <= n; i++) mmBox(wsGroup, 0.05, 1.12, 0.05, yellow, x0 + (x1 - x0) * i / n, WS_F3, z0 + (z1 - z0) * i / n);
      };
      rail3(liftX0, liftZ0 - 0.05, NG.x0, liftZ0 - 0.05);
      rail3(NG.x1, liftZ0 - 0.05, WS_IN.x, liftZ0 - 0.05);
      liftNorthGateBuild(2, WS_F2, yellow);
      liftShelfBuild(WS_F2, yellow);
      liftNorthGateBuild(3, WS_F3, yellow);
      rail3(liftX0 - 0.05, liftZ0, liftX0 - 0.05, WS_LIFT_GAP[3][0]);
      rail3(liftX0 - 0.05, WS_LIFT_GAP[3][1], liftX0 - 0.05, WS_IN.z - 0.1);
      rail3(stairX1 + 0.05, stairZ0, stairX1 + 0.05, 6.2);   // (open at the head of the stairs: it ran on to the wall, across his way off them)
      // The stair tower: switchback steel flights from floor 1 to 2 and 2 to 3, a walkway bridge to the floor-2 deck
      const flight = (x, z0, z1, y0, y1) => {
        const n = Math.round((y1 - y0) / 0.2), dz = (z1 - z0) / n, dy = (y1 - y0) / n;
        for (let i = 0; i < n; i++) mmBox(wsGroup, 0.75, 0.04, Math.abs(dz) + 0.02, 'steel', x, y0 + dy * (i + 1) - 0.04, z0 + dz * (i + 0.5));
        const len = Math.hypot(z1 - z0, y1 - y0), ang = Math.atan2(y1 - y0, z1 - z0);
        [-0.4, 0.4].forEach(ox => {
          const st = mmBox(wsGroup, 0.05, 0.22, len, yellow, x + ox, (y0 + y1) / 2, (z0 + z1) / 2, { centre: true });
          st.rotation.x = -ang;
          // (the rails end a little short at the floors where he comes past them, from one flight to the other or off the stairs)
          const cut = x > -6.95 || ox > 0 ? WS_STAIR_RAIL : 0, zs = z0 > z1 ? -1 : 1, atFloor = z0 > z1 ? z0 : z1, k = cut / Math.abs(z1 - z0);
          const hr = mmBox(wsGroup, 0.04, 0.04, len * (1 - k), yellow, x + ox, (y0 + y1) / 2 + 1.0 + (atFloor === z0 ? 1 : -1) * (y1 - y0) * k / 2, (z0 + z1) / 2 + (atFloor === z0 ? zs : -zs) * cut / 2, { centre: true });
          hr.rotation.x = -ang;
        });
      };
      const sx1 = WS_STAIR_X1, sx2 = WS_STAIR_X2, sz0 = WS_STAIR_Z0, sz1 = WS_STAIR_Z1;
      [[WS_F1, WS_F2], [WS_F2, WS_F3]].forEach(([ya, yb]) => {
        const mid = (ya + yb) / 2;
        flight(sx1, sz0, sz1, ya, mid);
        mmBox(wsGroup, 1.6, 0.08, 0.8, 'steel', (sx1 + sx2) / 2, mid - 0.08, sz1 - 0.4);
        flight(sx2, sz1, sz0, mid, yb);
        mmBox(wsGroup, 1.6, 0.08, 0.8, 'steel', (sx1 + sx2) / 2, yb - 0.08, sz0 + 0.4);
      });
      mmBox(wsGroup, -3.95 - sx2 + 0.4, 0.08, 1.2, 'steel', (sx2 - 0.4 - 3.95) / 2, WS_F2 - 0.08, 7.05);
      // (the inner rail ends where the deck begins: beyond it stands a column, and he comes off the walkway between the two)
      { const a = sx2 + 0.45, b = -4.75; mmBox(wsGroup, b - a, 0.05, 0.05, yellow, (a + b) / 2, WS_F2 + 1.0, sz0 - 0.15); }
      mmLabel(wsGroup, 'STAIRS  1 • 2 • 3', 1.2, 0.25, (sx1 + sx2) / 2, 2.6, 7.51, { bg: '#facc15', fg: '#111827', ry: Math.PI });
      // Landings: a folding gate, call buttons and a floor number at the platform's door on every floor
      const wsLiftLandings = [];
      [WS_F1, WS_F2, WS_F3].forEach((y, i) => {
        const gx = liftX0 - 0.2;
        const call = mmGroup(wsGroup, gx - 0.25, y, WS_LIFT_GAP[i + 1][1] + 0.5);
        mmBox(call, 0.06, 1.3, 0.06, mmMat('dark'), 0, 0, 0);
        mmBox(call, 0.1, 0.32, 0.22, yellow, 0, 1.25, 0);
        const greenLampMat = mmMat('lampGreen').clone();
        const amberLampMat = mmMat('lampAmber').clone();
        mmCyl(call, 0.035, 0.03, greenLampMat, -0.06, 1.47, 0, { axis: 'x' });
        mmCyl(call, 0.035, 0.03, amberLampMat, -0.06, 1.35, 0, { axis: 'x' });
        mmLabel(call, String(i + 1), 0.22, 0.22, -0.06, 1.69, 0, { bg: '#111827', fg: '#facc15', ry: -Math.PI / 2 });
        // a big floor sign over the landing gate, facing the landing
        mmLabel(wsGroup, `FLOOR ${i + 1}  •  FREIGHT ELEVATOR`, 1.6, 0.34, gx - 0.055, y + WS_LIFT_SIGN + 0.35, wsLiftGateZ(i + 1), { bg: '#facc15', fg: '#111827', ry: -Math.PI / 2 });
        // the landing gate: folds open on the floor where the lift is parked, slides shut when away
        const [g0, g1] = WS_LIFT_GAP[i + 1], gate = mmGroup(wsGroup, gx + 0.1, y, g0 - 0.1);
        // (wsKeep: kept out of the joined static parts: its leaves were joined shut, and he walked through them)
        // (narrow leaves, seven on floor 2: folded they stand in 0.5 at the opening's north side, against the railing. One
        // draw for all of a gate's: wsLiftGateAt puts each in its place)
        const leaves = Array.from({ length: Math.round((g1 - g0) / 0.385) }, (_, k) => new THREE.Vector3(0, 0.95, -0.35 + k * 0.05));
        const leafMat = i === 0 ? mmMat('steel') : yellow, one = mmBox(gate, 0.03, 1.9, 0.38, leafMat, 0, 0, 0);
        gate.remove(one);
        const leafMesh = new THREE.InstancedMesh(one.geometry, one.material, leaves.length);
        leafMesh.scale.copy(one.scale); leafMesh.castShadow = one.castShadow; leafMesh.receiveShadow = one.receiveShadow; leafMesh.frustumCulled = false; leafMesh.userData.wsKeep = true;
        gate.add(leafMesh);
        // (they run in a track in the floor: the bar they hung from, 1.22 m up, went through his head and through every machine)
        mmBox(gate, 0.05, 0.012, g1 - g0 + 0.2, 'steel', 0, 0, (g1 - g0 + 0.2) / 2);
        wsLiftLandings.push({ floor: i + 1, gate, leaves, leafMesh, greenLampMat, amberLampMat });
      });
      wsGroup.userData.liftLandings = wsLiftLandings;
      // The freight elevator: four tall yellow masts, a diamond-plate platform with hazard edges,
      // a hydraulic ram under it, gates and the call box
      const L = WS_LIFT;
      // (the south pair stands 1 unit back from door 1's wall: 0.2 in, they stood in the door's opening, whose
      // sides are only 0.075 units outside the platform's)
      // (the cross beams 2.8 m over floor 3: at 1.6 m the forklift's mast, 2.6 m, went through the north one)
      const LH = 4.5;
      const mastZ = sz => L.z + (sz > 0 ? L.d / 2 - 1.0 : -(L.d / 2 - 0.2));
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
        mmBox(wsGroup, 0.32, WS_F3 + LH, 0.32, yellow, L.x + sx * (L.w / 2 + 0.16), WS_F1, mastZ(sz));
        mmBox(wsGroup, 0.08, WS_F3 + LH - 0.1, 0.1, steel, L.x + sx * (L.w / 2 - 0.02), WS_F1, mastZ(sz));
      });
      [-1, 1].forEach(sz => mmBox(wsGroup, L.w + 0.64, 0.4, 0.4, yellow, L.x, WS_F3 + LH, mastZ(sz)));
      // (over floor 3's gate; it faced the front wall, 20 cm from it, where nobody can stand)
      mmLabel(wsGroup, 'FREIGHT ELEVATOR  4,500 KG  •  FLOORS 1-2-3', 3.2, 0.3, liftX0 - 0.255, WS_F3 + WS_LIFT_SIGN, wsLiftGateZ(3), { bg: '#facc15', fg: '#111827', ry: -Math.PI / 2 });
      wsLift = mmGroup(wsGroup, L.x, WS_F1, L.z);
      const plate = new THREE.Mesh(wsUV(new THREE.BoxGeometry(L.w, 0.14, L.d), 0.8), new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.35, metalness: 0.85, map: wsConcreteTexture() }));
      plate.position.y = -0.07;
      wsLift.add(plate);
      [-1, 1].forEach(s => {
        for (let i = 0; i < 12; i++) mmBox(wsLift, 0.12, 0.02, L.d / 12 * 0.5, i % 2 ? 'stripe' : 'hazard', s * (L.w / 2 - 0.07), 0, -L.d / 2 + (i + 0.5) * L.d / 12);
        // (its west side is open at the landing gates: he walked through the mesh there)
        (s > 0 ? [[-L.d / 2, L.d / 2]] : [[-L.d / 2, WS_LIFT_GAP[2][0] - L.z], [WS_LIFT_GAP[1][1] - L.z, L.d / 2]]).forEach(([a, b]) => {
          mmBox(wsLift, 0.05, 1.0, b - a, 'fence', s * (L.w / 2 - 0.03), 0.02, (a + b) / 2);
          mmBox(wsLift, 0.06, 0.06, b - a, yellow, s * (L.w / 2 - 0.03), 1.0, (a + b) / 2);
        });
      });
      // The floor selector on the platform (1, 2, 3)
      const sel = mmGroup(wsLift, -L.w / 2 + 0.15, 0, L.d / 2 - 1.0);
      mmBox(sel, 0.06, 1.2, 0.06, mmMat('dark'), 0, 0, 0);
      mmBox(sel, 0.12, 0.45, 0.22, yellow, 0, 1.15, 0);
      ['lampGreen', 'lampAmber', 'lampRed'].forEach((c, i) => mmCyl(sel, 0.03, 0.03, c, 0.07, 1.48 - i * 0.12, 0, { axis: 'x' }));
      // The ram (stretches as the platform rises)
      const ram = mmCyl(wsGroup, 0.2, 1, mmMat('chrome'), L.x, WS_F1 / 2, L.z);
      wsGroup.userData.ram = ram;
      const callBox = mmGroup(wsGroup, L.x - L.w / 2 - 0.45, WS_F1, L.z + L.d / 2 - 0.4);
      mmBox(callBox, 0.06, 1.2, 0.06, mmMat('dark'), 0, 0, 0);
      mmBox(callBox, 0.25, 0.35, 0.12, yellow, 0, 1.2, 0);
      mmCyl(callBox, 0.04, 0.03, 'lampGreen', 0, 1.45, 0.06, { axis: 'z' });
      mmCyl(callBox, 0.04, 0.03, 'lampRed', 0, 1.32, 0.06, { axis: 'z' });
      wsUpdateLift(0);

      // Floor markings: yellow aisle lines, hatched no-go zones, the bays' outlines
      const line = (x, z, w, d, mat = yellow) => { const m = mmBox(wsGroup, w, 0.008, d, mat, x, WS_F1 + 0.004, z); m.receiveShadow = true; return m; };
      [-0.45, 1.05].forEach(x => line(x, 0, 0.08, D - 1.0));
      line(-3.95, 0, 0.08, D - 1.0);
      const hb = WORKSHOP_STATIONS.smallAssembly;
      [[0, -hb.size.d / 2], [0, hb.size.d / 2]].forEach(([dx, dz]) => line(hb.local.x + dx, hb.local.z + dz, hb.size.w, 0.08));
      [[-hb.size.w / 2, 0], [hb.size.w / 2, 0]].forEach(([dx]) => line(hb.local.x + dx, hb.local.z, 0.08, hb.size.d));
      for (let i = 0; i < 7; i++) line(L.x, L.z + L.d / 2 + 0.25, L.w, 0.08, i % 2 ? mmMat('hazard') : yellow).position.z = L.z + L.d / 2 + 0.06 + i * 0.03;
      floorWords(wsGroup, 'ASSEMBLY BAY', 2.0, 0.4, hb.local.x, WS_F1, hb.local.z + 1.6);
      floorWords(wsGroup, 'KEEP CLEAR', 1.6, 0.35, L.x, WS_F1, L.z + L.d / 2 + 0.55, { fg: '#b91c1c' });
      // The east aisle from door 4 (the wing) down to the freight elevator: the drive-through and forklift way
      const sdw = { x: WS_LIFT.x, w: 4.15 }, aisleZ1 = L.z - L.d / 2;
      [-1, 1].forEach(sx => line(sdw.x + sx * (sdw.w / 2 - 0.05), (-hz + aisleZ1) / 2, 0.08, aisleZ1 + hz));
      floorWords(wsGroup, 'DRIVE-THROUGH', 1.8, 0.35, sdw.x, WS_F1, -hz + 1.4);
      // Area signs hanging inside
      const hang = (text, x, y, z, ry = 0, style = SIGN_STYLE.section) => { const s = makeSignMesh(text, { ...style, width: 2.6, height: 0.42 }); s.position.set(x, y, z); s.rotation.y = ry; wsGroup.add(s); return s; };
      hang('HIGH BAY', -5.9, 7.4, -hz + 0.25);
      hang('3D PRINTING', -2.1, 4.4, 1.6);   // (under the deck's beams, on rods from the deck)
      hang('CNC MACHINING', 2.5, 4.4, -3.1);
      hang('PPE REQUIRED BEYOND THIS POINT', 0.3, 3.6, hz - 0.108, Math.PI, SIGN_STYLE.safety);
      hang('ELECTRONICS', -0.6, WS_F2 + 3.4, -1.6);

      // Lights: LED high-bay fixtures under the roof and under the deck (they glow), plus two real
      // point lights that are only bright while the camera is near
      const lensMat = mmGlow('window');
      lensMat.emissive.setHex(0xf1f5ff);
      // Each LED high-bay hangs right under a roof truss: a thin housing and a lens that face down, so
      // from above (roof cut away) there is nothing loose to see, only the truss
      const fixGeo = new THREE.PlaneGeometry(1, 1);
      fixGeo.rotateX(Math.PI / 2); // facing down
      const housingMat = new THREE.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.6, metalness: 0.4 });
      const fixture = (x, y, z) => {
        const housing = new THREE.Mesh(fixGeo, housingMat);
        housing.scale.set(0.7, 1, 0.45);
        housing.position.set(x, y, z);
        const lens = new THREE.Mesh(fixGeo, lensMat);
        lens.scale.set(0.6, 1, 0.36);
        lens.position.set(x, y - 0.03, z);
        wsGroup.add(housing, lens);
        if (!wsLights.some(l => l.mesh.material === lensMat)) wsLights.push({ mesh: lens });
      };
      for (let x = -hx + 0.3; x <= hx - 0.2; x += W / 5) [-4.5, 0, 4.5].forEach(z => fixture(x, WS_EAVE - 0.63, z));
      // Floor 2, electronics: light panels under the deck above (the same lens, so they go on and off with the high-bays), and
      // the power: a cable tray along the south wall and the lift side, with a conduit down to each bench and machine there
      [-2.4, 2.0].forEach(x => [-5.4, -1.9, 1.6, 5.1].forEach(z => { fixture(x, WS_F3 - 0.86, z); [-0.3, 0.3].forEach(dx => mmBox(wsGroup, 0.02, 0.56, 0.02, 'steel', x + dx, WS_F3 - 0.86, z)); }));
      { const ty = WS_F2 + 3.9, tx = 3.42, tz = 7.22, tray = (w, d, x, z) => { mmBox(wsGroup, w, 0.02, d, 'steel', x, ty, z); (w > d ? [[w, 0.02, 0, d / 2], [w, 0.02, 0, -d / 2]] : [[0.02, d, w / 2, 0], [0.02, d, -w / 2, 0]]).forEach(([tw, td, ox, oz]) => mmBox(wsGroup, tw, 0.1, td, 'steel', x + ox, ty, z + oz)); };
        tray(6.3, 0.16, 0.35, tz); tray(0.16, 9.4, tx, 2.44);
        mmBox(wsGroup, 6.2, 0.05, 0.08, 'dark', 0.35, ty + 0.02, tz); mmBox(wsGroup, 0.08, 0.05, 9.3, 'dark', tx, ty + 0.02, 2.44);
        [[-1.9, tz + 0.09, 1.0], [0, tz + 0.09, 1.55], [3.5, -1.0, 1.55], [3.5, 1.7, 1.55]].forEach(([x, z, y]) => { mmBox(wsGroup, 0.05, ty - WS_F2 - y, 0.05, 'steel', x, WS_F2 + y, z); mmBox(wsGroup, 0.1, 0.16, 0.08, 'lightGrey', x, WS_F2 + y - 0.08, z); }); }
      // Real light from the high-bays: one point light over the shop floor, one over the north wing and one
      // over the hangar, like his house's room lamp (js/house.js). They stay in the scene and are only
      // turned up and down (wsUpdateLighting), so switching them never recompiles a material; three
      // more lights is the cost of lit interiors.
      const lampCfg = KELO_LIGHTING.lamps, hl = wsHangarLocal(), wbx = wsWingBounds();
      const bay = (cfg, x, y, z) => { const p = new THREE.PointLight(0xf1f5ff, 0, cfg.distance, cfg.decay); p.position.set(x, y, z); p.userData.full = cfg.intensity; wsGroup.add(p); return p; };
      wsGroup.userData.lamps = [
        bay(lampCfg.workshopBay, 0, wsBayLampY(WS_F1), 0),
        bay(lampCfg.workshopBay, (wbx.x0 + wbx.x1) / 2, WS_F1 + 4.4, (wbx.z0 + wbx.z1) / 2),
        bay(lampCfg.hangarBay, (hl.x0 + hl.x1) / 2, WS_F1 + 8.6, (hl.z0 + hl.z1) / 2)
      ];

      // The work stations other systems can move into
      buildWorkshopStations();
      // The north wing: the CNC hall with the forklift aisle and the drive-through
      buildWorkshopWing3D({ cladding, cladDark, plinth, floorMat, doorMat, trim, glassMat, roofMat, lensMat });

      wsMergeStatic(wsGroup, new Set([...wsFrontFade, ...wsDeckMeshes, ...wsDeck3Meshes, ...(typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : [])]),
        [wsLift, crane, rem10.holder, wsGroup.userData.deckShade, ...ventGroups, exhaustPuffs, ...Object.values(doors), ...Object.values(WORKSHOP_STATIONS).map(st => st.group).filter(Boolean), wsGroup.userData.ram]);
      wsFloor1 = mmGroup(wsGroup, 0, WS_F1, 0);
      wsFloor2 = mmGroup(wsGroup, 0, WS_F2, 0);
      wsFloor3 = mmGroup(wsGroup, 0, WS_F3, 0);
      scene.add(wsGroup);
      wsUpdateLift(0);
      wsClearSceneryInside();
      // Paths go round it: one solid box over the footprint (trips inside walk on their own); a walk
      // "to the Workshop" ends at the person door out front
      addObstacle(obstacleBox(S.x, S.z, hx, hz, { workshop: true, building: 'workshop', door: { x: S.x + WS_DOORS.person.x, z: S.z + hz + 1.2 } }));
      wsBuildStandIns();
      if (typeof perfWatchBuilding === 'function') {
        perfWatchBuilding({
          key: 'workshop', radius: 11,
          center: () => wsGroup.position.clone().setY(WORKSHOP_PAD_Y + 3),
          forced: () => Boolean(workshopTrip.active) || (typeof shopVisitActive === 'function' && shopVisitActive()),
          show: near => wsShowFloor1(near),
          tick: near => { if (near) { if (wsQueue.length && perfMayBuild()) wsBuildQueued(1); wsViewCull(); } }
        });
      } else wsShowFloor1(true);
      wsInitHover();
      try { buildWorkshopHangar3D(); } catch (e) { console.warn('hangar', e); }
      wsUpdateLighting();
      if (typeof perfEvery === 'function') perfEvery(4000, wsUpdateLighting); else setInterval(wsUpdateLighting, 4000);
    }

// Fewer draw calls: the building's many fixed little parts (trim, mullions, railings, columns...) are
// baked into one mesh per material. Anything that moves or fades is left alone.
// Animated parts of the buildings (cranes, beacons, roof turbines, exhaust puffs), run from the one frame
// loop (keloEveryFrame): onBeforeRender is never called on a THREE.Group. A hook runs only while its object
// is in the scene and shown, and is dropped once its object has been removed.
const wsFrameHooks = [];
let wsFrameHooked = false;
function wsFrameHook(obj, fn) {
      wsFrameHooks.push({ obj, fn });
      if (!wsFrameHooked && typeof keloEveryFrame === 'function') { wsFrameHooked = true; keloEveryFrame(wsFrameTick); }
    }
function wsFrameTick() {
      for (let i = wsFrameHooks.length - 1; i >= 0; i--) {
        const h = wsFrameHooks[i];
        let o = h.obj, shown = true;
        while (o && o.parent) { if (!o.visible) { shown = false; break; } o = o.parent; }
        if (!o || !o.isScene) { if (!h.obj.parent) wsFrameHooks.splice(i, 1); continue; }
        if (shown) h.fn();
      }
    }

// --- Bridge cranes: they move only when Kelo works them with the radio remote ------------------------
// The overhead cranes (the 10 t over the high bay, the hangar's 20 t, the big hangar's 20 t) share one rig:
//   - the bridge travels ALONG its two runway rails (axis `run` of the building: 'x' or 'z'),
//   - the trolley travels along the bridge (the other axis),
//   - the hook block hangs `drop` below the trolley on its rope (the rope is drawn at that length).
// Every travel is held to its end stops (`lim`), set where the crane is built from its runways, the inner
// walls and what stands under it, so nothing leaves its rails or passes a wall (tests/workshop-cranes.test.js).
// Nothing moves a crane on a timer or because other work is going on: only wsCraneMove() while Kelo holds
// its radio remote (wsCraneTakeRemote ... wsCraneReturnRemote), and it stays where he parks it.
// Speeds of a two-speed electric overhead travelling crane, fast step: bridge 40 m/min, trolley 20 m/min,
// hoist 8 m/min (units a second, 1.6 units a metre).
const WS_CRANE_SPEED = { b: 40 / 60 * 1.6, t: 20 / 60 * 1.6, d: 8 / 60 * 1.6 };
const wsCraneRigs = {};
// o: { id, name, parent, bridge, trolley, rope, block, blockH, run, lim: { b, t, d } ([min, max] each),
//      park: { b, t, d }, runways: [{ c, a0, a1 }] (centre across the run, ends along it), clearY (local y the
//      loads clear while travelling), beacon (material), remote: { holder, parked, stand: { x, z } } }
function wsCraneRig(o) {
      const rig = Object.assign({ operator: null, load: null }, o);
      rig.pose = { ...o.park };
      wsCraneApply(rig);
      o.bridge.userData.rig = rig;
      wsCraneRigs[o.id] = rig;
      if (typeof craneSwayAdd === 'function') craneSwayAdd(rig, { u: 1, drop: p => p.d, hook: () => rig.block, line: () => rig.rope,
        at: rig.run === 'x' ? (p, out) => { out[0] = p.b; out[1] = p.t; } : (p, out) => { out[0] = p.t; out[1] = p.b; } });
      // the beacon flashes only while he is working it (nothing else moves here)
      if (o.beacon) wsFrameHook(o.bridge, () => { o.beacon.emissiveIntensity = rig.operator ? 1.0 + 0.9 * Math.sin(performance.now() * 0.009) : 0.05; });
      return rig;
    }
function wsCraneClamp(rig, p) {
      const L = rig.lim, c = (v, r) => Math.min(r[1], Math.max(r[0], Number.isFinite(v) ? v : (r[0] + r[1]) / 2));
      return { b: c(p.b, L.b), t: c(p.t, L.t), d: c(p.d, L.d) };
    }
function wsCraneSpan(rig) { return rig.run === 'x' ? 'z' : 'x'; }
function wsCraneApply(rig) {
      const p = rig.pose = wsCraneClamp(rig, rig.pose);
      rig.bridge.position[rig.run] = p.b;
      rig.trolley.position[wsCraneSpan(rig)] = p.t;
      rig.rope.scale.y = Math.max(0.01, p.d);
      rig.rope.position.y = -p.d / 2;
      rig.block.position.y = -p.d;
    }
// The pose that puts the bottom of the hook block `gap` above the world point p (straight over it)
function wsCranePoseAt(rig, p, gap = 0) {
      rig.parent.updateMatrixWorld(true);
      const L = rig.parent.worldToLocal(new THREE.Vector3(p.x, p.y, p.z));
      const trolleyY = rig.bridge.position.y + rig.trolley.position.y;
      return { b: L[rig.run], t: L[wsCraneSpan(rig)] - rig.bridge.position[wsCraneSpan(rig)], d: trolleyY - L.y - rig.blockH - gap };
    }
// The drop at which a load hanging `below` the block bottom clears everything under the crane
function wsCraneSafeDrop(rig, below = 0) {
      const trolleyY = rig.bridge.position.y + rig.trolley.position.y;
      return Math.max(rig.lim.d[0], Math.min(rig.lim.d[1], trolleyY - rig.clearY - rig.blockH - below));
    }
// Travel to `to` ({ b, t, d }, any of them), each motion at its own speed, held to the end stops.
// Refused (false, nothing moves) unless he has the remote in his hands.
async function wsCraneMove(rig, to, title = null, ctx = null) {
      if (!rig || !rig.operator) return false;
      const from = { ...rig.pose }, end = wsCraneClamp(rig, { ...from, ...to });
      const secs = Math.max(...['b', 't', 'd'].map(a => Math.abs(end[a] - from[a]) / WS_CRANE_SPEED[a]));
      if (title && ctx && ctx.say) ctx.say(title);
      if (secs > 0.01) {
        await wsAnimate(secs * 1000, (k) => {
          const s = k * secs;
          ['b', 't', 'd'].forEach(a => { const dv = end[a] - from[a]; rig.pose[a] = from[a] + Math.sign(dv) * Math.min(Math.abs(dv), WS_CRANE_SPEED[a] * s); });
          wsCraneApply(rig);
        });
      }
      // (a visit cut short stops the crane where it was: it does not jump to the end)
      const there = ['b', 't', 'd'].every(a => Math.abs(rig.pose[a] - end[a]) < 1e-6);
      if (there) { rig.pose = end; wsCraneApply(rig); }
      return there;
    }
// The radio remote (a belly-box transmitter: about 25 x 12 x 15 cm, an emergency-stop knob and an aerial).
// Its own geometry, so putting it down and tidying it away never frees the shared box of the machine models.
function wsCraneRemoteMesh() {
      const g = new THREE.Group();
      g.name = 'craneRemote';
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.19, 0.24), new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.55 }));
      body.position.y = 0.095;
      const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.05, 12), new THREE.MeshStandardMaterial({ color: 0xd61f1f, roughness: 0.4 }));
      stop.position.set(0.11, 0.215, 0);
      const keys = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.16), new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.7 }));
      keys.position.set(-0.07, 0.2, 0);
      const aerial = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      aerial.position.set(-0.17, 0.26, -0.09);
      g.add(body, stop, keys, aerial);
      g.scale.set(1.001, 1.001, 1.001);   // (already life size: setCarriedObject leaves it as it is)
      return g;
    }
// The holder on a wall or column the remote is parked in: a back plate and a cradle, 1.1 m up. `face` is the
// direction (local angle about y) the holder faces; the parked remote sits in the cradle.
function wsCraneHolder(parent, x, y, z, face, id) {
      const h = mmGroup(parent, x, y, z);
      h.rotation.y = face;
      h.name = `craneRemoteHolder:${id}`;
      h.userData.craneRemoteHolder = id;   // (kept out of the static merges: the remote comes and goes)
      mmBox(h, 0.5, 0.56, 0.04, mmMat('dark'), 0, -0.12, -0.02);
      mmBox(h, 0.46, 0.04, 0.3, mmMat('dark'), 0, -0.04, 0.15);
      mmBox(h, 0.46, 0.08, 0.03, mmMat('yellow'), 0, -0.04, 0.29);
      mmLabel(h, `CRANE ${id}`, 0.42, 0.1, 0, 0.37, 0.012, { bg: '#facc15', fg: '#111827' });
      const parked = wsCraneRemoteMesh();
      parked.name = `craneRemoteParked:${id}`;
      parked.position.set(0, 0, 0.14);
      h.add(parked);
      return { holder: h, parked };
    }
// He takes the remote out of its holder (he is standing at it)
async function wsCraneTakeRemote(rig) {
      const R = rig.remote;
      if (!R || rig.operator) return Boolean(rig.operator);
      if (typeof carriedObject !== 'undefined' && carriedObject && typeof setCarriedObject === 'function') setCarriedObject(null);
      const inHand = wsCraneRemoteMesh();
      inHand.name = `craneRemoteInHand:${rig.id}`;
      inHand.userData.vsVehicle = true;   // (he carries it: never on the map of what stands in a vehicle's way, js/vehiclesolid.js. Worn while he fitted a wing it stayed on it for ten seconds after he had gone)
      if (typeof setCarriedObject === 'function') setCarriedObject(inHand, 0, { from: R.parked });
      R.parked.visible = false;
      R.inHand = inHand;
      if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      rig.operator = 'kelo';
      return true;
    }
// ...and puts it back in the holder: the crane is parked and stays where it is
async function wsCraneReturnRemote(rig) {
      const R = rig.remote;
      rig.operator = null;
      if (!R) return;
      const done = () => { R.parked.visible = true; };
      if (R.inHand && typeof setCarriedObject === 'function' && typeof carriedObject !== 'undefined' && carriedObject === R.inHand) {
        R.parked.updateMatrixWorld(true);
        const at = R.parked.getWorldPosition(new THREE.Vector3());
        setCarriedObject(null, 0, { to: { x: at.x, y: at.y, z: at.z }, placed: o => { if (typeof keloHandoffDispose === 'function') keloHandoffDispose(o); done(); } });
        if (typeof keloHandoffSettled === 'function') await keloHandoffSettled();
      }
      R.inHand = null;
      done();
    }
// A whole lift with a crane during a job (ctx: the stop's context, js/workshopbuilding.js wsContext):
// he walks to the remote and takes it, the hook goes up clear, over the load, down to it, the load is hooked
// on and lifted clear, carried over the drop point, set down there (onLanded), the hook goes back up and the
// crane travels to its park position; he walks back, returns the remote, and goes back to `back`.
// lift: { load (Object3D, its origin at its bottom), loadH, sling, to (world point for the load's bottom), onLanded(load) }
async function wsCraneLift(ctx, rig, lift) {
      const R = rig.remote, sling = lift.sling || 0.45, below = lift.loadH + sling;
      const back = { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z };
      let ok = false;
      try {
        if (ctx.idle) ctx.idle();
        if (R && ctx.walk) await ctx.walk(R.stand.x, R.stand.z);
        if (R && ctx.face) { R.holder.updateMatrixWorld(true); const h = R.holder.getWorldPosition(new THREE.Vector3()); tripFace({ x: h.x, z: h.z }); }
        ctx.say && ctx.say(`Taking the ${rig.name} remote`, 'Remote out of the holder. Key on, horn, and the crane is mine.');
        await wsCraneTakeRemote(rig);
        const load = lift.load;
        load.updateMatrixWorld(true);
        const lp = load.getWorldPosition(new THREE.Vector3());
        if (ctx.face) tripFace({ x: lp.x, z: lp.z });
        const over = wsCranePoseAt(rig, lp, below);
        // hook up clear, over the load, down to it
        await wsCraneMove(rig, { d: Math.min(rig.pose.d, wsCraneSafeDrop(rig, 0)) }, `Hook up on the ${rig.name}`, ctx);
        await wsCraneMove(rig, { b: over.b, t: over.t }, `${rig.name}: over the load`, ctx);
        await wsCraneMove(rig, { d: over.d }, `${rig.name}: hook down to the load`, ctx);
        if (Math.abs(rig.pose.d - over.d) > 0.05) return false;
        rig.block.attach(load);
        rig.load = load;
        await wsCraneMove(rig, { d: wsCraneSafeDrop(rig, below) }, `${rig.name}: lifting it clear`, ctx);
        const to = wsCranePoseAt(rig, lift.to, below);
        if (ctx.face) tripFace({ x: lift.to.x, z: lift.to.z });
        await wsCraneMove(rig, { b: to.b, t: to.t }, `${rig.name}: carrying it over`, ctx);
        await wsCraneMove(rig, { d: to.d }, `${rig.name}: setting it down`, ctx);
        if (Math.abs(rig.pose.d - to.d) > 0.05) return false;
        rig.load = null;
        if (lift.onLanded) lift.onLanded(load);
        await wsCraneMove(rig, { d: rig.park.d }, `${rig.name}: hook up`, ctx);
        await wsCraneMove(rig, { b: rig.park.b, t: rig.park.t }, `Parking the ${rig.name}`, ctx);
        ok = true;
      } finally {
        if (rig.operator && R && ctx.walk) { try { await ctx.walk(R.stand.x, R.stand.z); } catch (e) { console.warn('crane remote', e.message); } }
        if (rig.operator && ctx.say) ctx.say(`Remote back in its holder`, 'Crane parked, remote back in the holder.');
        await wsCraneReturnRemote(rig);
        if (ctx.walk) { try { await ctx.walk(back.x, back.z); } catch (e) { console.warn('crane walk back', e.message); } }
      }
      return ok;
    }

// (least: how many pieces of one material are worth joining)
function wsMergeStatic(root, keep, keepTrees, least = 3) {
      signsMount(root);   // (its signs hang on what is there: js/signs.js)
      root.updateMatrixWorld(true);
      const skip = new Set();
      keepTrees.forEach(t => { if (t) t.traverse(o => skip.add(o)); });
      const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
      const byMat = new Map();
      root.traverse(o => {
        if (!o.isMesh || skip.has(o) || keep.has(o) || o.userData.wsKeep || o.material.transparent) return;
        const g = o.geometry;
        if (!g.attributes.normal || !g.attributes.uv) return;
        if (!byMat.has(o.material)) byMat.set(o.material, []);
        byMat.get(o.material).push(o);
      });
      const m4 = new THREE.Matrix4();
      byMat.forEach((list, mat) => {
        if (list.length < least) return;
        const pos = [], nor = [], uv = [], joined = L => { const all = new Float32Array(L.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of L) { all.set(a, at); at += a.length; } return all; };
        list.forEach(o => {
          const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
          m4.multiplyMatrices(inv, o.matrixWorld);
          g.applyMatrix4(m4);
          pos.push(g.attributes.position.array);
          nor.push(g.attributes.normal.array);
          uv.push(g.attributes.uv.array);
          g.dispose();
          o.parent.remove(o);
        });
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(joined(pos), 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(joined(nor), 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(joined(uv), 2));
        const merged = new THREE.Mesh(geo, mat);
        merged.castShadow = list.some(o => o.castShadow);
        merged.receiveShadow = true;
        root.add(merged);
      });
    }

// Trees, flowers and rocks that the valley scenery put inside the footprint are cleared away
function wsClearSceneryInside() {
      const s = WORKSHOP_SITE;
      const inside = (x, z) => inWorkshopSite(x, z, 0.8);
      if (typeof valleyTrees !== 'undefined') {
        for (let i = valleyTrees.length - 1; i >= 0; i--) {
          const t = valleyTrees[i];
          if (!inside(t.x, t.z)) continue;
          if (t.group && t.group.parent) t.group.parent.remove(t.group);
          worldObstacles = worldObstacles.filter(o => o !== t.obstacle);
          valleyTrees.splice(i, 1);
        }
      }
      scene.children.slice().forEach(o => {
        if (o === wsGroup || o.isLight || o.isCamera || !o.position || o.userData.isWorkshop) return;
        if (o === terrainSwapGroup || o === keloGroup) return;
        // (his own things that stand here when a save is read: the trolley at the front door, the tote, goods and tools on wheels)
        if (typeof chunkDynamic !== 'undefined' && chunkDynamic.has(o)) return;
        const p = o.position;
        if (!inside(p.x, p.z) || Math.abs(p.y - getAnalyticalGroundHeight(p.x, p.z)) > 1.5) return;
        const box = new THREE.Box3().setFromObject(o);
        if (box.isEmpty() || box.max.x - box.min.x > 6 || box.max.z - box.min.z > 6) return;
        scene.remove(o);
      });
      worldObstacles = worldObstacles.filter(o => o.workshop || o.trolley || o.heavy || o.pushTool || !inside(o.x, o.z) || o.r > 6);
    }

// A weld bay (screens, a steel welding table) and his work bench on floor 1; the assembly bay is
// the marked-out floor in the high bay. Each keeps a group other systems can fill (userData.station).
function buildWorkshopStations() {
      // The weld bay and the bench bay are marked out and screened, but empty: his welding rig
      // (js/welding.js at WELD_STUDIO) and his work bench (js/workbench.js at WORK_BENCH) are the
      // real ones, so nothing is duplicated here. workshopStation('weld' | 'bench') gives the spot
      // to move them to (set WELD_STUDIO / WORK_BENCH x and z to it before they build).
      const weld = WORKSHOP_STATIONS.weld, bench = WORKSHOP_STATIONS.bench;
      const wg = mmGroup(wsGroup, weld.local.x, WS_F1, weld.local.z);
      const curtain = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
      // (the studio's back is the wing's back wall; one screen on its west side, outside the stock rack and
      // the spare cylinders, from the wall to the front of the table: js/weldstudio.js builds those to x -1.82)
      mmBox(wg, 0.02, 2.1, 2.8, curtain, -1.98, 0.1, -0.55);
      mmBox(wg, 0.04, 2.2, 0.04, 'steel', -1.98, 0, 0.85);
      mmBox(wg, 0.04, 0.04, 2.8, 'steel', -1.98, 2.2, -0.55);
      mmLabel(wg, 'WELDING STUDIO', 1.2, 0.22, 0.6, 2.45, -1.9, SIGN_STYLE.section);
      wg.userData.station = 'weld';
      WORKSHOP_STATIONS.weld.group = wg;
      const bg = mmGroup(wsGroup, bench.local.x, WS_F1, bench.local.z);
      [[0, -0.85, 3.3, 0.06], [0, 0.85, 3.3, 0.06], [-1.65, 0, 0.06, 1.76], [1.65, 0, 0.06, 1.76]].forEach(([x, z, w, d]) => mmBox(bg, w, 0.006, d, 'stripe', x, 0, z));
      mmLabel(bg, 'WORK BENCH', 1.1, 0.25, 0, 2.9, -0.993, SIGN_STYLE.section);
      bg.userData.station = 'bench';
      WORKSHOP_STATIONS.bench.group = bg;
      const ab = WORKSHOP_STATIONS.assembly;
      const ag = mmGroup(wsGroup, ab.local.x, WS_F1, ab.local.z);
      // Two sawhorses and a parts cart wait in the bay, at its back: the way from the door to the stairs goes over its front half
      [-1.9, -0.9].forEach(z => {
        mmBox(ag, 1.0, 0.06, 0.12, 'wood', 0, 0.7, z);
        [-0.4, 0.4].forEach(x => mmBox(ag, 0.05, 0.7, 0.3, 'wood', x, 0, z));
      });
      const cart = mmGroup(ag, 1.25, 0, -1.8);
      mmBox(cart, 0.6, 0.04, 0.4, 'red', 0, 0.3, 0);
      mmBox(cart, 0.6, 0.04, 0.4, 'red', 0, 0.8, 0);
      [-0.28, 0.28].forEach(x => mmBox(cart, 0.03, 0.85, 0.03, 'red', x, 0, 0.18));
      ag.userData.station = 'assembly';
      WORKSHOP_STATIONS.assembly.group = ag;
    }

// --- The north wing: CNC hall, forklift aisle, drive-through ------------------------------------------
// Built into wsGroup (Workshop-local coordinates) behind the shop's back wall, from WS_WING.
function wsWingBounds() {
      const Wg = WS_WING;
      return { x0: Wg.x - Wg.w / 2, x1: Wg.x + Wg.w / 2, z0: Wg.z - Wg.d / 2, z1: Wg.z + Wg.d / 2 };
    }

// Door 4's clear width on the drive-through's line (the freight elevator's, x 5.85): the opening is wider
// than that but not centred on it
// The longest vehicle that can take the drive-through's turn into door 5: it has to be straight when its nose
// reaches the door, and the hangar lane's west edge is only this far from the wing's wall (6.2 units; the
// forklift is 4.9 long, the pickup 7.5). A longer one drives through the garage hall's straight bay instead
// (Jeremiah, 2026-12-20: "Garage hall instead"; js/workshopnorth.js garageHallVisit, job.through)
function wsDriveThroughMaxLen() {
      const S = WORKSHOP_SITE, H = WORKSHOP_HANGAR, lane = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'lane');
      return (WS_WING.x - WS_WING.w / 2) - (H.x + lane.x - lane.w / 2 - S.x) - 0.3;
    }

// Whether this vehicle takes the Workshop's drive-through: its drawn size (not its headlight cone or ground
// shadow, wsDoorBodyBox) against wsFitsOne
function wsDriveThroughFits(v) {
      const m = typeof vehicleMeshes !== 'undefined' && v ? vehicleMeshes[v.id] : null;
      if (!m) return true;
      const b = wsDoorBodyBox(m), sc = m.scale || { x: 1, y: 1, z: 1 };
      return wsFitsOne({ x: (b.x1 - b.x0) * sc.x, y: b.top * sc.y, z: (b.z1 - b.z0) * sc.z }).driveThrough;
    }

function wsDoor4OnLane() {
      const sd = WS_WING.doors.shop;
      return 2 * Math.max(0, Math.min(WS_LIFT.x - (sd.x - sd.w / 2), sd.x + sd.w / 2 - WS_LIFT.x));
    }

// Door 4's two turning boxes (local, floor 1): 5.6 x 5.6 units, centred on the door, one in the wing and
// one in the shop, kept clear so the loaded forklift can turn at the door
function wsDoor4Boxes() {
      const sd = WS_WING.doors.shop, t = sd.turn, z = -WORKSHOP_SITE.d / 2;
      return [
        { key: 'wing', x0: sd.x - t / 2, x1: sd.x + t / 2, z0: z - t, z1: z },
        { key: 'shop', x0: sd.x - t / 2, x1: sd.x + t / 2, z0: z, z1: z + t }
      ];
    }

function buildWorkshopWing3D(m) {
      const Wg = WS_WING, b = wsWingBounds(), t = 0.16;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2;
      const yellow = mmMat('yellow'), navy = mmMat('navy');
      // Slab and floor (the floor stops short of the shared wall so the two slabs never fight)
      wsPanel(wsGroup, Wg.w + 0.6, 0.38, Wg.d + 0.3, m.plinth, cx, -0.3, cz - 0.15, 3).castShadow = false;
      wsPanel(wsGroup, Wg.w - 0.2, 0.04, Wg.d - 0.25, m.floorMat, cx, WS_F1 - 0.04, cz - 0.05, 3.2).castShadow = false;
      // Walls: north (back) with a strip of windows, east solid with one window, west with the door
      // from the hangar. Plinth course first, cladding above, a dark band at the top.
      const hd = Wg.doors.hangar;
      const wall = (axis, fixed, a0, a1, openings) => {
        wsWallWithOpenings(wsGroup, axis, fixed, a0, a1, 0.9, t + 0.04, m.plinth, openings.filter(o => !o.y0).map(o => ({ ...o, h: 0.9 })), 2.4);
        const g = mmGroup(wsGroup, 0, 0.9, 0);
        wsWallWithOpenings(g, axis, fixed, a0, a1, Wg.h - 0.9 - 0.9, t, m.cladding, openings.map(o => ({ ...o, h: o.y0 ? o.h : o.h - 0.9, y0: o.y0 ? o.y0 - 0.9 : 0 })), 1.28);
        wsWallWithOpenings(mmGroup(wsGroup, 0, Wg.h - 0.9, 0), axis, fixed, a0, a1, 0.9, t, m.cladDark, [], 1.28);
      };
      wall('x', b.z0, b.x0, b.x1, [{ c: cx, w: Wg.w - 2.4, h: 1.0, y0: 3.4 }]);
      wall('z', b.x1, b.z0, b.z1, [{ c: cz, w: 3.0, h: 1.0, y0: 3.4 }]);
      wall('z', b.x0, b.z0, b.z1, [{ c: hd.z, w: hd.w, h: hd.h }]);
      mmBox(wsGroup, Wg.w - 2.4, 1.0, 0.04, m.glassMat, cx, 3.4, b.z0);
      mmBox(wsGroup, 0.04, 1.0, 3.0, m.glassMat, b.x1, 3.4, cz);
      // The short link to the hangar's east wall: jambs, a header and a floor plate over the gap
      const H = WORKSHOP_HANGAR, gapX0 = H.x + H.w / 2 - WORKSHOP_SITE.x;
      const linkW = b.x0 - gapX0;
      if (linkW > 0.02) {
        [-1, 1].forEach(s => wsPanel(wsGroup, linkW + 0.1, hd.h + 0.5, 0.3, m.trim, (gapX0 + b.x0) / 2, 0, hd.z + s * (hd.w / 2 + 0.15)));
        wsPanel(wsGroup, linkW + 0.1, 0.5, hd.w + 0.6, m.trim, (gapX0 + b.x0) / 2, hd.h, hd.z);
        wsPanel(wsGroup, linkW + 0.2, 0.05, hd.w, m.floorMat, (gapX0 + b.x0) / 2, WS_F1 - 0.05, hd.z, 3.2).castShadow = false;
      }
      // Roll-up doors (closed until a sensor sees something coming, wsDoorAdd): door 5 from the hangar, door 4
      // through to the shop
      const rollUp = (g, w, h, along, name, c, p, out) => {
        mmBox(g, along === 'x' ? w + 0.4 : 0.5, 0.55, along === 'x' ? 0.5 : w + 0.4, m.trim, 0, h, 0);
        const cur = wsRollCurtain(g, m.doorMat, w, h, 0, 0, along);
        [-1, 1].forEach(s => mmBox(g, along === 'x' ? 0.12 : 0.18, h, along === 'x' ? 0.18 : 0.12, 'steel', along === 'x' ? s * (w / 2 + 0.06) : 0, 0, along === 'x' ? 0 : s * (w / 2 + 0.06)));
        const lenses = [1, -1].map(side => along === 'x' ? wsDoorSensor(g, w / 2 - 0.45, h + 0.05, side * 0.25, 'x', side) : wsDoorSensor(g, side * 0.25, h + 0.05, -(w / 2 - 0.45), 'z', side));
        wsDoorAdd({ name, kind: 'roll', host: wsGroup, part: cur, lenses, along, c, p, out, w, h, top: h });
      };
      const dHangar = mmGroup(wsGroup, b.x0 + 0.02, 0, hd.z);
      rollUp(dHangar, hd.w, hd.h, 'z', 'Workshop door 5', hd.z, b.x0 + 0.02, -1);
      mmLabel(dHangar, 'DOOR 5  HANGAR', 1.8, 0.2, 0.3, hd.h + 0.62, 0, { bg: '#facc15', fg: '#111827', ry: Math.PI / 2 });
      const sd = Wg.doors.shop;
      const dShop = mmGroup(wsGroup, sd.x, 0, b.z1 - 0.02);
      rollUp(dShop, sd.w, sd.h, 'x', 'Workshop door 4', sd.x, b.z1 - 0.02, 1);
      mmLabel(dShop, 'DOOR 4  DRIVE-THROUGH', 2.2, 0.2, 0, sd.h + 0.62, -0.3, { bg: '#facc15', fg: '#111827', ry: Math.PI });
      // Roof: a low mono-pitch falling to the north, see-through with the cutaway switch
      const rise = 0.5, len = Math.hypot(Wg.d + 0.6, rise);
      const roof = new THREE.Mesh(wsUV(new THREE.BoxGeometry(Wg.w + 0.6, 0.08, len), 1.0), m.roofMat);
      roof.position.set(cx, Wg.h + rise / 2, cz - 0.1);
      roof.rotation.x = -Math.atan2(rise, Wg.d);
      roof.castShadow = true;
      wsGroup.add(roof);
      if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(roof);
      // Columns and beams, LED fixtures facing down under the beams
      const fixGeo = new THREE.PlaneGeometry(1, 1);
      fixGeo.rotateX(Math.PI / 2);
      for (let x = b.x0 + 0.3; x <= b.x1 - 0.2; x += Wg.w / 4) {
        mmBox(wsGroup, 0.22, Wg.h - 0.1, 0.22, navy, x, 0, b.z0 + 0.2);
        mmBox(wsGroup, 0.14, 0.4, Wg.d - 0.3, navy, x, Wg.h - 0.45, cz);
        [cz - 1.8, cz + 1.8].forEach(z => {
          const l = new THREE.Mesh(fixGeo, m.lensMat);
          l.scale.set(0.6, 1, 0.36);
          l.position.set(x + Wg.w / 8, Wg.h - 0.5, z);
          wsGroup.add(l);
          [-0.24, 0.24].forEach(dx => mmCyl(wsGroup, 0.008, 0.45, 'steel', x + Wg.w / 8 + dx, Wg.h - 0.275, z));   // (hung from the roof)
        });
      }
      // Floor markings: the forklift aisle (also the drive-through) and its turn to door 4
      const line = (x, z, w, d, mat = yellow) => mmBox(wsGroup, w, 0.008, d, mat, x, WS_F1 + 0.004, z);
      const az = Wg.aisleZ, aw = Wg.aisleW;
      const nEnd = sd.x + sd.w / 2, sEnd = sd.x - sd.w / 2;
      line((b.x0 + nEnd) / 2, az - aw / 2, nEnd - b.x0, 0.1);
      line((b.x0 + sEnd) / 2, az + aw / 2, sEnd - b.x0, 0.1);
      line(sd.x + sd.w / 2, (az - aw / 2 + b.z1) / 2, 0.1, b.z1 - (az - aw / 2));
      line(sd.x - sd.w / 2, (az + aw / 2 + b.z1) / 2, 0.1, b.z1 - (az + aw / 2));
      for (let x = b.x0 + 1.4; x < sd.x - 2; x += 2.4) line(x, az, 1.0, 0.12, mmMat('white'));
      const lab = (text, x, z, w = 2.6, ry = 0) => { return floorWords(wsGroup, text, w, 0.42, x, WS_F1, z, { turn: ry }); };
      lab('FORKLIFT AISLE  •  DRIVE-THROUGH', -2.6, az + 1.2, 3.6);
      // Door 4's turning boxes (white outlines), one each side of the door
      wsDoor4Boxes().forEach(bx => {
        const cx = (bx.x0 + bx.x1) / 2, cz = (bx.z0 + bx.z1) / 2, w = bx.x1 - bx.x0, d = bx.z1 - bx.z0;
        line(cx, bx.z0 + 0.05, w, 0.08, mmMat('white')); line(cx, bx.z1 - 0.05, w, 0.08, mmMat('white'));
        line(bx.x0 + 0.05, cz, 0.08, d, mmMat('white')); line(bx.x1 - 0.05, cz, 0.08, d, mmMat('white'));
        lab('TURNING BOX', cx, bx.key === 'wing' ? bx.z0 + 0.8 : bx.z1 - 0.8, 1.8);
      });
      // Signs
      const hang = (text, x, y, z, ry = 0) => { const s = makeSignMesh(text, { width: 2.8, height: 0.42 }); s.position.set(x, y, z); s.rotation.y = ry; wsGroup.add(s); return s; };
      hang('WELDING  •  PLASMA CUTTING', 1.8, Wg.h - 1.3, b.z0 + 0.3);
      hang('FORKLIFTS  •  WATCH THE AISLE', -4.0, Wg.h - 1.3, b.z1 - 0.1, Math.PI);
      // The cantilever rack for bar stock and sheet (static; the pallet racking and the charger are js/forklift.js)
      const br = Wg.spots.barRack, rg = mmGroup(wsGroup, br.x, WS_F1, br.z);
      [-br.w / 2 + 0.1, br.w / 2 - 0.1].forEach(x => {
        mmBox(rg, 0.12, 2.6, 0.12, 'blue', x, 0, -0.35);
        mmBox(rg, 0.3, 0.1, 0.6, 'blue', x, 0, -0.15);
        [0.6, 1.3, 2.0].forEach(y => mmBox(rg, 0.08, 0.06, 0.75, 'blue', x, y, 0.05));
      });
      [0.68, 1.38].forEach((y, i) => { for (let k = 0; k < 5; k++) mmCyl(rg, 0.035, br.w, i ? 'steel' : 'chrome', 0, y + 0.015, -0.15 + k * 0.08, { axis: 'x' }); });
      mmBox(rg, br.w - 0.1, 0.03, 0.6, 'steel', 0, 2.08, 0.05);
      mmLabel(rg, 'BAR STOCK  •  6061 / 1018', 1.4, 0.18, 0, 2.35, 0.1, { bg: '#1e3a5f', fg: '#fff' });
      [-0.6, 0.6].forEach(x => mmBox(rg, 0.03, 0.3, 0.02, 'steel', x, 2.1, 0.085));   // (its two posts, on the top shelf)
      // Outside: the wing's walls keep paths off it (the doors stay open)
      const S = WORKSHOP_SITE;
      const X0 = S.x + b.x0, X1 = S.x + b.x1, Z0 = S.z + b.z0, Z1 = S.z + b.z1, ws = { workshop: true };
      addObstacle(obstacleWall(X0, Z0, X1, Z0, 0.6, [], ws), obstacleWall(X1, Z0, X1, Z1, 0.6, [], ws),
        obstacleWall(X0, Z0, X0, Z1, 0.6, [[hd.z - b.z0 - hd.w / 2 - 0.2, hd.z - b.z0 + hd.w / 2 + 0.2]], ws),
        obstacleWall(X0, Z1, X1, Z1, 0.6, [[sd.x - b.x0 - sd.w / 2 - 0.2, sd.x - b.x0 + sd.w / 2 + 0.2]], ws));
    }

// --- The hangar and assembly high bay ----------------------------------------------------------------
let wsHangar = null;
// The hangar's apron slab and its edge beam, into the hangar's group g (local: x across, z out of the big door),
// both registered as walk surfaces (Kelo's feet on their tops). { apron, beam }
function wsBuildApron(g, floorMat, plinth) {
      const A = WORKSHOP_LAND.apron, H = WORKSHOP_HANGAR, hz = H.d / 2;
      const aw = A.maxX - A.minX, ad = A.maxZ - (H.z + hz) - 1.2, ax = (A.minX + A.maxX) / 2 - H.x, az0 = hz + 1.2;
      const fall = ad * 0.015;
      const apron = new THREE.Mesh(wsUV(new THREE.BoxGeometry(aw, 0.25, ad), 3.2), floorMat);
      apron.rotation.x = Math.atan2(fall, ad);
      apron.position.set(ax, 0.12 - 0.125 - fall / 2, az0 + ad / 2);
      apron.receiveShadow = true;
      g.add(apron);
      mmBox(g, aw, 0.03, 0.25, 'dark', ax, 0.1 - fall + 0.005, az0 + ad - 0.35);       // drain channel grate
      const beam = mmBox(g, aw, 0.3, 0.3, plinth, ax, 0.1 - fall - 0.2, az0 + ad + 0.1);   // edge beam
      // (both are walked on: his feet on the slab's falling top and on the beam's, not on the ground under them;
      // the beam is a scaled unit box, so its top is local 0.5)
      if (typeof addWalkSurface === 'function') { addWalkSurface(apron, aw, ad, 0.125); addWalkSurface(beam, 1, 1, 0.5); }
      return { apron, beam };
    }

function buildWorkshopHangar3D() {
      if (wsHangar || !scene) return;
      const H = WORKSHOP_HANGAR, hx = H.w / 2, hz = H.d / 2;
      const g = wsHangar = new THREE.Group();
      g.position.set(H.x, WORKSHOP_PAD_Y, H.z);
      g.userData.isWorkshop = true;
      const rib = wsRibTexture();
      const clad = new THREE.MeshStandardMaterial({ color: 0xd3d8de, roughness: 0.5, metalness: 0.22, map: rib, bumpMap: rib, bumpScale: 0.03 });
      const band = new THREE.MeshStandardMaterial({ color: 0x3b4a5e, roughness: 0.5, metalness: 0.25, map: rib, bumpMap: rib, bumpScale: 0.03 });
      const plinth = new THREE.MeshStandardMaterial({ color: 0x8f8f8a, roughness: 0.92 });
      const floorMat = floorMaterial('shopfloor', { own: true, at: [H.x - H.w / 2, H.z - H.d / 2], fit: [H.w, H.d] });
      const slat = wsSlatTexture();
      const doorMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.45, map: slat, bumpMap: slat, bumpScale: 0.02 });
      // Weathered like the Workshop (M15)
      if (typeof hvGrime === 'function') {
        [clad, band].forEach(m => hvGrime(m, { world: true, top: 1.5, dirt: 0.42, wear: 0.25, mottle: 0.12, scale: 0.35 }));
        hvGrime(plinth, { world: true, top: 1.0, dirt: 0.5, wear: 0.4, mottle: 0.2, scale: 0.35 });
        hvGrime(doorMat, { world: true, top: 1.2, dirt: 0.45, wear: 0.35, mottle: 0.1, scale: 0.35 });
      }
      const yellow = mmMat('yellow'), navy = mmMat('navy');
      wsPanel(g, H.w + 0.6, 0.38, H.d + 0.6, plinth, 0, -0.3, 0, 3).castShadow = false;
      const hfloor = wsPanel(g, H.w - 0.2, 0.04, H.d - 0.2, floorMat, 0, 0.08, 0, 3.2);
      hfloor.castShadow = false;
      // (the threshold, level with the hangar floor's top at 0.12)
      wsPanel(g, H.door.w + 2, 0.06, 1.2, floorMat, 0, 0.06, hz + 0.6, 3.2).castShadow = false;
      // The apron (layout 1): a 150 mm concrete slab on a gravel base over raised fill, its top level with the
      // hangar floor at the door and falling 1.5% to a drain channel at the lake edge, a low edge beam beyond
      // (it stays above the levelled ground, at 0, all the way out: 0.12 at the door, 0.02 at the drain)
      if (WORKSHOP_LAND.apron) wsBuildApron(g, floorMat, plinth);
      // The forklift road behind the hangar and the wing (layout 1), concrete, with its centre line
      const R = WORKSHOP_LAND.road;
      if (R) {
        // (up to the hangar's back wall, so the rear door opens straight onto it; its top level with the
        // apron's, just above the levelled ground, so the ground never shows through)
        const rw = R.maxX - R.minX, z1 = H.z - hz, rd = z1 - R.minZ, cz = (R.minZ + R.maxZ) / 2 - 0.3 - H.z;
        wsPanel(g, rw, 0.06, rd, floorMat, (R.minX + R.maxX) / 2 - H.x, -0.01, (R.minZ + z1) / 2 - H.z, 3.2).castShadow = false;
        mmBox(g, rw - 1, 0.008, 0.12, yellow, (R.minX + R.maxX) / 2 - H.x, 0.052, cz);
        if (H.rearDoor && typeof hangarSill === 'function') hangarSill(g, floorMat, H.rearDoor.x, -hz, -1, H.rearDoor.w, 0.05);
      }
      const t = 0.16;
      // Front: the big door; back and sides: windows high up; a dark band under the eaves
      wsWallWithOpenings(g, 'x', hz, -hx, hx, H.h - 1.5, t, clad, [{ c: 0, w: H.door.w, h: H.door.h }], 1.28);
      // (back: the rear roll-up door onto the forklift road, on the lane's line, under the window strip)
      wsWallWithOpenings(g, 'x', -hz, -hx, hx, H.h - 1.5, t, clad, [{ c: 0, w: H.w - 3, h: 1.4, y0: 6.6 }, ...(H.rearDoor ? [{ c: H.rearDoor.x, w: H.rearDoor.w, h: H.rearDoor.h }] : [])], 1.28);
      // (the east wall has door 5 through to the Workshop's north wing, on the line of its aisle)
      const wingDoorZ = WORKSHOP_SITE.z + WS_WING.doors.hangar.z - H.z, wingDoor = { c: wingDoorZ, w: WS_WING.doors.hangar.w, h: WS_WING.doors.hangar.h };
      [-hx, hx].forEach(x => wsWallWithOpenings(g, 'z', x, -hz, hz, H.h - 1.5, t, clad, [{ c: 0, w: H.d - 3, h: 1.4, y0: 6.6 }, ...(x > 0 ? [wingDoor] : [])], 1.28));
      const top = mmGroup(g, 0, H.h - 1.5, 0);
      wsWallWithOpenings(top, 'x', hz, -hx, hx, 1.5, t, band, [], 1.28);
      wsWallWithOpenings(top, 'x', -hz, -hx, hx, 1.5, t, band, [], 1.28);
      [-hx, hx].forEach(x => wsWallWithOpenings(top, 'z', x, -hz, hz, 1.5, t, band, [], 1.28));
      const glass = new THREE.MeshStandardMaterial({ color: 0x9cc7e6, roughness: 0.16, metalness: 0.3, transparent: true, opacity: 0.38, emissive: 0xffd28c, emissiveIntensity: 0 });
      wsWindowGlass.push(glass);
      mmBox(g, H.w - 3, 1.4, 0.04, glass, 0, 6.6, -hz);
      [-hx, hx].forEach(x => mmBox(g, 0.04, 1.4, H.d - 3, glass, x, 6.6, 0));
      // The door: header, guide rails, the curtain (closed until its sensor sees something coming, wsDoorAdd) and
      // yellow bollards. The outside doors have their own materials: see-through while he is in the hangar and
      // the camera looks in from their side (wsDoorFadeCheck).
      const room = [-hx, hx, -hz, hz];
      mmBox(g, H.door.w + 0.8, 0.9, 0.6, navy, 0, H.door.h, hz - 0.1);
      const bigMat = doorMat.clone();
      const curtain = wsRollCurtain(g, bigMat, H.door.w, H.door.h, 0, hz + 0.05, 'x');
      [-1, 1].forEach(s => {
        mmBox(g, 0.16, H.door.h, 0.2, 'steel', s * (H.door.w / 2 + 0.08), 0, hz);
        mmBox(g, 0.18, 1.8, 0.22, mmMat('hazard'), s * (H.door.w / 2 + 0.08), 0, hz + 0.02);
        mmCyl(g, 0.13, 1.0, yellow, s * (H.door.w / 2 + 0.6), 0.5, hz + 0.9);
      });
      const bigLenses = [1, -1].map(side => wsDoorSensor(g, H.door.w / 2 - 1.0, H.door.h + 0.05, side > 0 ? hz + 0.2 : hz - 0.4, 'x', side));
      wsDoorAdd({ name: 'Hangar big door', kind: 'roll', host: g, part: curtain, lenses: bigLenses, along: 'x', c: 0, p: hz, out: 1, w: H.door.w, h: H.door.h, top: H.door.h, reach: 14, fade: [bigMat], room });
      // The rear door (layout 1), onto the forklift road: coil box, the curtain, guide rails with hazard bands,
      // bollards outside and its sign
      if (H.rearDoor) {
        const R = H.rearDoor;
        mmBox(g, R.w + 0.6, 0.7, 0.55, navy, R.x, R.h, -hz + 0.1);
        const rearMat = doorMat.clone();
        const rc = wsRollCurtain(g, rearMat, R.w, R.h, R.x, -hz - 0.05, 'x');
        [-1, 1].forEach(s => {
          mmBox(g, 0.14, R.h, 0.2, 'steel', R.x + s * (R.w / 2 + 0.07), 0, -hz);
          mmBox(g, 0.16, 1.5, 0.22, mmMat('hazard'), R.x + s * (R.w / 2 + 0.07), 0, -hz - 0.02);
          mmCyl(g, 0.12, 1.0, yellow, R.x + s * (R.w / 2 + 0.5), 0.5, -hz - 0.9);
        });
        mmLabel(g, 'REAR DOOR  FORKLIFT ROAD', 2.4, 0.22, R.x, R.h + 0.5, -hz - 0.12, { bg: '#facc15', fg: '#111827', ry: Math.PI });
        const rearLenses = [-1, 1].map(side => wsDoorSensor(g, R.x + R.w / 2 - 0.45, R.h + 0.05, side < 0 ? -hz - 0.175 : -hz + 0.375, 'x', side));
        wsDoorAdd({ name: 'Hangar rear door', kind: 'roll', host: g, part: rc, lenses: rearLenses, along: 'x', c: R.x, p: -hz, out: -1, w: R.w, h: R.h, top: R.h, fade: [rearMat], room });
      }
      const sign = makeSignMesh('HANGAR & ASSEMBLY', { bg: '#1e3a5f', fg: '#f8fafc', width: 6.4, height: 0.8 });
      sign.position.set(0, H.h - 0.75, hz + 0.1);
      g.add(sign);
      // Outside: panel joints, flashing, gutters, downspouts, a rake trim and lamps (the east wall
      // stands against the Workshop and its north wing, so it stays plain)
      wsExteriorDetail(g, { W: H.w, D: H.d, eave: H.h, rise: 1.0, trim: navy,
        walls: [{ side: 'west', a: -hz, b: hz, y0: 0.35, flash: true }, { side: 'back', a: -hx, b: hx, y0: 0.35, flash: true, ...(H.rearDoor ? { skip: [[H.rearDoor.x - H.rearDoor.w / 2, H.rearDoor.x + H.rearDoor.w / 2]] } : {}) },
          { side: 'front', a: -hx, b: hx, y0: 0.35, flash: true, skip: [[-H.door.w / 2, H.door.w / 2]] }],
        gutter: [-hx - 0.4, hx + 0.2], rakes: [-1],
        spouts: [[-hx, hz - 0.45, -1, 0], [-hx + 0.45, -hz, 0, -1], [H.rearDoor ? H.rearDoor.x - H.rearDoor.w / 2 - 0.6 : hx - 0.45, -hz, 0, -1]],   // (not down the rear door's opening)
        lamps: [['west', -3, 5], ['west', 3, 5], ['back', -5, 5], ['back', 5, 5]] });
      // Roof (see-through with the cutaway switch), trusses, the bridge crane
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x8b98a6, roughness: 0.55, metalness: 0.5, transparent: true, opacity: state.roofCutaway ? 0.18 : 0.95, side: THREE.DoubleSide });
      const pitch = Math.atan2(1.0, hz);
      [-1, 1].forEach(s => {
        const roof = new THREE.Mesh(wsUV(new THREE.BoxGeometry(H.w + 0.8, 0.08, Math.hypot(hz + 0.5, 1.0)), 1.0), roofMat);
        roof.position.set(0, H.h + 0.5, s * (hz + 0.5) / 2);
        roof.rotation.x = s * pitch;
        g.add(roof);
        if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(roof);
      });
      const hK = typeof bldKit === 'function' ? bldKit() : null;
      [-5.5, 5.5].forEach(vx => {
        const hv = mmGroup(g, vx, H.h + 0.72, -1.6);
        mmBox(hv, 0.76, 0.35, 0.76, hK ? hK.gutter : mmMat('steel'), 0, 0, 0);
        mmCyl(hv, 0.34, 0.36, hK ? hK.gutter : mmMat('steel'), 0, 0.52, 0);
        mmCyl(hv, 0.44, 0.1, hK ? hK.darkMetal : navy, 0, 0.72, 0);
        if (typeof cutawayRoofMeshes !== 'undefined') cutawayRoofMeshes.push(hv);
      });
      for (let x = -hx + 0.3; x <= hx - 0.2; x += H.w / 6) {
        // (none in the big door, nor in the rear door or within 0.1 m of its sides: a column stands at each side
        // of the rear door instead, below)
        const inRear = H.rearDoor && Math.abs(x - H.rearDoor.x) < H.rearDoor.w / 2 + 0.16 + 0.12;
        [-hz + 0.2, hz - 0.2].forEach(z => { if (z < 0 ? !inRear : Math.abs(x) > H.door.w / 2 + 0.2) mmBox(g, 0.24, H.h - 0.1, 0.24, navy, x, 0, z); });
        mmBox(g, 0.16, 0.5, H.d - 0.4, navy, x, H.h - 0.55, 0);
      }
      if (H.rearDoor) {
        const R = H.rearDoor, a = R.x - R.w / 2 - 0.16 - 0.14, b = R.x + R.w / 2 + 0.16 + 0.14;
        [a, b].forEach(x => { if (Math.abs(x) < hx - 0.35) mmBox(g, 0.24, H.h - 0.1, 0.24, navy, x, 0, -hz + 0.2); });
        const x0 = Math.max(a, -hx + 0.2), x1 = Math.min(b, hx - 0.2);
        mmBox(g, x1 - x0, 0.36, 0.24, navy, (x0 + x1) / 2, R.h + 0.05, -hz + 0.2);
      }
      // The 20 t bridge crane: runways along x on both long walls, the bridge (two girders, an end truck on
      // each rail) spans z and travels along x, an underhung crab between the girders. The girders stay below
      // the trusses (bottom H.h - 0.55) and the lights, which hang just under the trusses.
      const C20 = { rz: hz - 0.5, x0: -(H.w - 0.6) / 2, x1: (H.w - 0.6) / 2, y: H.craneY, railH: 0.3 }, c20top = C20.y + C20.railH;
      [-C20.rz, C20.rz].forEach(z => {
        mmBox(g, C20.x1 - C20.x0, C20.railH, 0.3, yellow, 0, C20.y, z);
        [C20.x0 + 0.06, C20.x1 - 0.06].forEach(x => mmBox(g, 0.12, 0.22, 0.32, mmMat('red'), x, c20top, z));
      });
      const crane = mmGroup(g, 0, c20top, 0);
      crane.name = 'crane20tHangar';
      [-1, 1].forEach(s => {
        mmBox(crane, 0.4, 0.4, 2 * C20.rz, yellow, s * 0.4, 0, 0);
        mmBox(crane, 1.4, 0.3, 0.3, yellow, 0, 0, s * C20.rz);
      });
      const hBeaconMat = mmMat('lampAmber').clone();
      mmCyl(crane, 0.08, 0.12, hBeaconMat, 0.4, -0.07, C20.rz - 0.6);   // (hung under the girder: clear of the trusses)
      const trolley = mmGroup(crane, 0, 0, 0);
      mmBox(trolley, 0.36, 0.38, 0.9, mmMat('dark'), 0, 0.02, 0);
      const rope = mmCyl(trolley, 0.012, 1, 'steel', 0, -0.5, 0);
      const hook = mmGroup(trolley, 0, -3, 0);
      mmBox(hook, 0.3, 0.3, 0.15, yellow, 0, -0.3, 0);
      mmBox(hook, 0.06, 0.1, 0.06, 'steel', 0, -0.4, 0);
      mmLabel(crane, '20 T', 0.6, 0.3, 0.62, 0.05, 0, { bg: '#facc15', fg: '#111827', ry: Math.PI / 2 });
      // its remote's holder on the west wall, half way along
      const rem20 = wsCraneHolder(g, -hx + 0.25, 1.75, 0, Math.PI / 2, '20T');
      wsCraneRig({ id: 'hangar20T', name: '20 t crane', parent: g, bridge: crane, trolley, rope, block: hook, blockH: 0.4, run: 'x',
        lim: { b: [C20.x0 + 0.8, C20.x1 - 0.8], t: [-(C20.rz - 0.15 - 0.5), C20.rz - 0.15 - 0.5], d: [0.6, c20top - 0.12 - 0.4 - 0.15] },
        park: { b: 0, t: 0, d: 1.0 }, runways: [-C20.rz, C20.rz].map(c => ({ c, a0: C20.x0, a1: C20.x1 })), clearY: H.craneY - 0.5,
        beacon: hBeaconMat, remote: { ...rem20, stand: { x: -hx + 1.0, z: 0 } } });
      g.userData.crane = crane;
      g.userData.hook = hook;
      // Lights under the trusses, facing down
      const fixGeo = new THREE.PlaneGeometry(1, 1);
      fixGeo.rotateX(Math.PI / 2);
      const lens = mmGlow('window');
      lens.emissive.setHex(0xf1f5ff);
      lens.emissiveIntensity = 1.2;
      for (let x = -hx + 0.3; x <= hx - 0.2; x += H.w / 6) [-3.5, 3.5].forEach(z => { const m = new THREE.Mesh(fixGeo, lens); m.scale.set(0.6, 1, 0.36); m.position.set(x, H.h - 0.57, z); g.add(m); });
      wsLights.push({ mesh: g.children[g.children.length - 1] });
      // Floor markings from WORKSHOP_HANGAR_BAYS: build bays in yellow, parking in white, the lane hatched
      const line = (x, z, w, d, mat = yellow) => mmBox(g, w, 0.008, d, mat, x, 0.125, z);
      const flat = (text, w, x, z, fg = '#a16207', rz = 0) => { return floorWords(g, text, w, w * 0.11, x, 0.12, z, { fg, turn: rz }); };
      WORKSHOP_HANGAR_BAYS.forEach(bay => {
        const mat = bay.kind === 'build' ? yellow : bay.kind === 'parking' ? mmMat('white') : mmMat('hazard');
        line(bay.x, bay.z - bay.d / 2, bay.w, 0.1, mat); line(bay.x, bay.z + bay.d / 2, bay.w, 0.1, mat);
        line(bay.x - bay.w / 2, bay.z, 0.1, bay.d, mat); line(bay.x + bay.w / 2, bay.z, 0.1, bay.d, mat);
        if (bay.kind === 'lane') for (let k = 0; k < 5; k++) line(bay.x, bay.z - bay.d / 2 + 0.7 + k * (bay.d - 1.4) / 4, bay.w - 0.6, 0.12, mmMat('hazard'));
        const lw = Math.min(bay.w - 0.6, bay.kind === 'build' && bay.w > 10 ? 5.0 : 2.6);
        if (bay.w >= bay.d || bay.kind === 'build') flat(bay.label, lw, bay.x, bay.z + bay.d / 2 - 0.55);
        else flat(bay.label, Math.min(bay.d - 0.6, 3.6), bay.x + bay.w / 2 - 0.6, bay.z, '#a16207', Math.PI / 2);
      });
      // A painted footprint of a high-wing ultralight (the Kitfox's 9.75 m span, 5.99 m long) in build bay 1, nose to the door
      const b1 = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'build1');
      const span = 15.6, chord = 2.16, fus = 9.58, nose = b1.z + b1.d / 2 - 0.25, wingZ = nose - 2.4;
      [[b1.x, wingZ - chord / 2, span, 0.08], [b1.x, wingZ + chord / 2, span, 0.08]].forEach(([x, z, w, d]) => line(x, z, w, d, mmMat('white')));
      [-span / 2, span / 2].forEach(x => line(b1.x + x, wingZ, 0.08, chord, mmMat('white')));
      [-0.5, 0.5].forEach(x => line(b1.x + x, nose - fus / 2, 0.08, fus, mmMat('white')));
      line(b1.x, nose - fus, 4.2, 0.08, mmMat('white'));
      line(b1.x, nose - fus + 1.1, 4.2, 0.08, mmMat('white'));
      [-2.1, 2.1].forEach(x => line(b1.x + x, nose - fus + 0.55, 0.08, 1.1, mmMat('white')));
      // Wing span gauge marks (every metre, 1.6 units) along the back of the bay
      for (let i = -5; i <= 5; i++) line(b1.x + i * 1.6, b1.z - b1.d / 2 + 0.35, 0.05, i % 5 ? 0.4 : 0.7);
      flat('KEEP CLEAR  •  CRANE OVERHEAD', 3.4, -2.0, hz - 0.5, '#b91c1c');
      // A parts cart and two trestles in build bay 1, a pair of sawhorses in build bay 2
      const [cartAt, tr1, tr2, saw1, saw2] = wsHangarThings();
      const cart = mmGroup(g, cartAt.x, 0.1, cartAt.z);
      mmBox(cart, 0.9, 0.05, 0.6, 'red', 0, 0.35, 0);
      mmBox(cart, 0.9, 0.05, 0.6, 'red', 0, 0.9, 0);
      [-0.42, 0.42].forEach(x => mmBox(cart, 0.04, 0.95, 0.04, 'red', x, 0, 0.27));
      [tr1, tr2].forEach(t => { mmBox(g, 1.2, 0.08, 0.3, 'wood', t.x, 0.95, t.z); [-0.5, 0.5].forEach(dx => mmBox(g, 0.06, 0.95, 0.4, 'wood', t.x + dx, 0.1, t.z)); });
      [saw1, saw2].forEach(t => { mmBox(g, 0.12, 0.06, 1.0, 'wood', t.x, 0.8, t.z); [-0.4, 0.4].forEach(dz => mmBox(g, 0.3, 0.75, 0.05, 'wood', t.x, 0.1, t.z + dz)); });
      // (solid for him from outside too: his way to the airplane's tail goes round them)
      addObstacle(wsHangarThings().map(t => obstacleBox(H.x + t.x, H.z + t.z, t.w / 2, t.d / 2, { workshop: true })));
      if (typeof dressBuilding === 'function') dressBuilding(g, [[roofMat, 'metalroof', 1.2], [plinth, 'stone', 2]]);
      // Its many small fixed parts (trusses, markings, trims, carts) join per material now, the way the
      // Workshop's do (mergeStaticMeshes below leaves the shared-geometry parts alone)
      wsMergeStatic(g, new Set(typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []), [crane, rem20.holder]);
      scene.add(g);
      // Its static walls, trusses, markings and carts draw as one mesh per material (js/perf.js); the
      // crane and hook (userData), the see-through roof and the light fixtures stay separate
      if (typeof mergeStaticMeshesSoon === 'function') mergeStaticMeshesSoon(g, () => [...(typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes : []), ...wsLights.map(l => l && (l.mesh || l)).filter(Boolean)]);
      // Walls are solid; the inside and the door are open to walk and drive through
      // (thin wall boxes, js/scene.js obstacleWall; the door gaps stay open)
      const ws = { workshop: true };
      addObstacle(obstacleWall(H.x - hx, H.z - hz, H.x + hx, H.z - hz, 0.6, H.rearDoor ? [[hx + H.rearDoor.x - H.rearDoor.w / 2 - 0.2, hx + H.rearDoor.x + H.rearDoor.w / 2 + 0.2]] : [], ws),
        obstacleWall(H.x - hx, H.z - hz, H.x - hx, H.z + hz, 0.6, [], ws),
        obstacleWall(H.x + hx, H.z - hz, H.x + hx, H.z + hz, 0.6, [[wingDoorZ + hz - wingDoor.w / 2 - 0.2, wingDoorZ + hz + wingDoor.w / 2 + 0.2]], ws),
        obstacleWall(H.x - hx, H.z + hz, H.x + hx, H.z + hz, 0.6, [[hx - H.door.w / 2 - 0.3, hx + H.door.w / 2 + 0.3]], ws));
      // Trees that grew where it now stands are gone
      if (typeof valleyTrees !== 'undefined') {
        for (let i = valleyTrees.length - 1; i >= 0; i--) {
          const tr = valleyTrees[i];
          if (Math.abs(tr.x - H.x) > hx + 1.5 || Math.abs(tr.z - H.z) > hz + 1.5) continue;
          if (tr.group && tr.group.parent) tr.group.parent.remove(tr.group);
          worldObstacles = worldObstacles.filter(o => o !== tr.obstacle);
          valleyTrees.splice(i, 1);
        }
      }
    }

// What stands loose in its build bays (hangar-local middle, w along x, d along z): bay 1's parts cart and two trestles, bay
// 2's pair of sawhorses. All of it outside what the airplane's wheels, struts (4.7 out) and tail pass over on the way out of
// bay 1; the wings go over it. Solid for him indoors and for the forklift (js/forklift.js flHangarThings, BUG-215)
function wsHangarThings() {
      const b1 = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'build1'), b2 = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'build2');
      return [{ x: b1.x + b1.w / 2 - 1.0, z: b1.z - b1.d / 2 + 1.2, w: 0.9, d: 0.6, what: 'the parts cart' },
        ...[-5.5, 5.5].map(x => ({ x: b1.x + x, z: b1.z - 1.5, w: 1.2, d: 0.4, what: 'a trestle' })), ...[-2.0, -0.2].map(x => ({ x: b2.x + x, z: b2.z - 0.2, w: 0.3, d: 1.0, what: 'a sawhorse' }))];
    }
// The hangar's bays as world rectangles: { key, kind, label, x, y, z (centre on the floor), w, d, rotY }
function workshopHangarBays(kind) {
      const H = WORKSHOP_HANGAR;
      return WORKSHOP_HANGAR_BAYS.filter(b => !kind || b.kind === kind).map(b => ({
        key: b.key, kind: b.kind, label: b.label, x: H.x + b.x, y: WORKSHOP_PAD_Y + 0.12, z: H.z + b.z, w: b.w, d: b.d, rotY: b.ry || 0, lane: Boolean(b.lane)
      }));
    }

// The hangar's assembly bay, for the assembly builds (the ultralight and other big projects):
// { x, y, z } its centre on the floor, { w, d } the marked bay (w across x), the crane's hook height,
// and the door it rolls out through (centre, width, height, facing +z onto the helipad).
// workshopAssemblyBay(2) is the second, smaller build bay.
// Is (x, z) within `pad` of one of the Workshop's buildings (the shop, its north wing, Workshop North, the hangar, the
// north yard's garage hall and big hangar)? From the layout constants alone, so it answers at load time,
// before any of them is built (the parking overflow runs then)
function workshopBuildingAt(x, z, pad = 0) {
      const S = WORKSHOP_SITE;
      const rects = [
        { x: S.x, z: S.z, w: S.w, d: S.d },
        { x: S.x + WS_WING.x, z: S.z + WS_WING.z, w: WS_WING.w, d: WS_WING.d },
        NORTH_BUILDING,   // (it was not on this list: with the yard full, the farm's compact tractor was parked inside it, out of his reach)
        WORKSHOP_HANGAR
      ];
      if (typeof GARAGE_HALL !== 'undefined') rects.push(GARAGE_HALL);
      if (typeof NORTH_HANGAR !== 'undefined') rects.push(NORTH_HANGAR);
      return rects.some(r => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad);
    }

function workshopAssemblyBay(n = 1) {
      const H = WORKSHOP_HANGAR, bay = workshopHangarBays('build')[n - 1] || workshopHangarBays('build')[0];
      return {
        key: bay.key, x: bay.x, y: bay.y, z: bay.z, w: bay.w, d: bay.d, rotY: 0,
        craneHookY: WORKSHOP_PAD_Y + H.craneY - 3.0,
        door: { x: H.x, z: H.z + H.d / 2, w: H.door.w, h: H.door.h, facing: 'south' },
        outside: { x: H.x, z: H.z + H.d / 2 + 2.5 }
      };
    }

function workshopAssemblyBays() {
      return workshopHangarBays('build').map((_, i) => workshopAssemblyBay(i + 1));
    }

// Where vehicles park inside (world): the hangar's parking bays, then the wing's aisle
function workshopParkingSpots() {
      const S = WORKSHOP_SITE;
      return [...workshopHangarBays('parking'),
        { key: 'wing', kind: 'parking', label: 'Wing aisle (drive-through)', x: S.x + (WS_WING.x - WS_WING.w / 2 + WS_WING.doors.shop.x + WS_WING.doors.shop.w / 2) / 2, y: WORKSHOP_PAD_Y + 0.12, z: S.z + WS_WING.aisleZ, w: WS_WING.doors.shop.x + WS_WING.doors.shop.w / 2 - (WS_WING.x - WS_WING.w / 2), d: WS_WING.aisleW, rotY: 0, lane: true }];
    }

// Does something of this size (units, {x, y, z}) fit: through which doors, on the freight elevator, in
// which bays. Given a list of sizes (or { name, size } items) it also packs them: each item gets a bay
// of its own (biggest first, build bays for builds, parking for vehicles) and the answer says where
// each one goes and what is left over. workshopFits([plane, pickupAndTrailer, dumpTruck]).
function wsFitsOne(size) {
      const L = Math.max(size.x, size.z), W = Math.min(size.x, size.z), Hh = size.y;
      const inBay = b => L < Math.max(b.w, b.d) + 0.01 && W < Math.min(b.w, b.d) + 0.01;
      const bays = {};
      WORKSHOP_HANGAR_BAYS.forEach(b => { bays[b.key] = inBay(b) && Hh < WORKSHOP_HANGAR.craneY - 0.5; });
      const wingLen = WS_WING.doors.shop.x + WS_WING.doors.shop.w / 2 - (WS_WING.x - WS_WING.w / 2);
      return {
        hangarDoor: W < WORKSHOP_HANGAR.door.w - 0.6 && Hh < WORKSHOP_HANGAR.door.h - 0.3,
        hangarBay: bays.build1,
        bays,
        door1: W < WS_DOORS.vehicle.w - 0.3 && Hh < WS_DOORS.vehicle.h - 0.2,
        wingDoor: W < WS_WING.doors.hangar.w - 0.3 && Hh < WS_WING.doors.hangar.h - 0.2,
        wingAisle: L < wingLen && W < WS_WING.aisleW - 0.2 && Hh < WS_WING.h - 0.6,
        driveThrough: L < wsDriveThroughMaxLen() && W < Math.min(WS_WING.doors.hangar.w, wsDoor4OnLane(), WS_DOORS.vehicle.w, WS_LIFT.w + 0.2) - 0.3 && Hh < Math.min(WS_WING.doors.hangar.h, WS_WING.doors.shop.h, WS_DOORS.vehicle.h, WS_F2 - 0.3) - 0.2,
        freightElevator: L < WS_LIFT.d - 0.2 && W < WS_LIFT.w - 0.1 && Hh < WS_F2 - 0.3 - WS_F1
      };
    }

function workshopFits(sizeOrList) {
      if (!Array.isArray(sizeOrList)) return wsFitsOne(sizeOrList);
      const items = sizeOrList.map((it, i) => {
        const size = it && it.size ? it.size : it;
        return { name: (it && it.name) || `item ${i + 1}`, size, build: Boolean(it && it.build), area: size.x * size.z, fits: wsFitsOne(size) };
      });
      const free = WORKSHOP_HANGAR_BAYS.filter(b => b.kind !== 'lane').map(b => ({ ...b }));
      free.push({ key: 'wing', kind: 'parking', w: WS_WING.doors.shop.x + WS_WING.doors.shop.w / 2 - (WS_WING.x - WS_WING.w / 2), d: WS_WING.aisleW });
      const placements = [], left = [];
      items.slice().sort((a, b) => b.area - a.area).forEach(it => {
        const ok = b => (it.fits.bays[b.key] !== undefined ? it.fits.bays[b.key] : it.fits.wingAisle) && (it.fits.hangarDoor || (b.key === 'wing' && it.fits.door1));
        const order = it.build ? ['build', 'parking'] : ['parking', 'build'];
        let bay = null;
        for (const kind of order) { bay = free.find(b => b.kind === kind && ok(b)); if (bay) break; }
        if (bay) { free.splice(free.indexOf(bay), 1); placements.push({ name: it.name, bay: bay.key }); } else left.push(it.name);
      });
      return { fits: left.length === 0, placements, left, each: items.map(it => ({ name: it.name, ...it.fits })) };
    }

// --- Floor 1 machines: built in full only while the camera is near ------------------------------------
let wsQueue = [];
let wsFloor1Wanted = false;

function wsBuildStandIns() {
      const spots = workshopMachinesOn(1).map(def => {
        const sz = def.size || { w: 1, h: 1, d: 1 };
        return { x: def.at.x, y: WS_F1, z: def.at.z, w: sz.w, h: sz.h || 1.2, d: sz.d, rotY: def.at.ry || 0, color: def.color || 0x9aa3ad };
      });
      if (wsStandIns) disposePerfStandIns(wsStandIns);
      wsStandIns = typeof perfStandIns === 'function' ? perfStandIns(spots) : null;
      if (wsStandIns) wsGroup.add(wsStandIns);
    }

function wsShowFloor1(near) {
      wsFloor1Wanted = near;
      if (near) {
        wsQueue = workshopMachinesOn(1).filter(def => !wsModels[def.key]).map(def => def.key);
        if (workshopTrip.active) wsBuildQueued(Infinity);
      } else {
        wsQueue = [];
        workshopMachinesOn(1).forEach(def => wsDropModel(def.key));
        if (wsStandIns) wsStandIns.visible = true;
      }
    }

function wsBuildQueued(n) {
      let made = 0;
      while (wsQueue.length && made < n) {
        const key = wsQueue.shift();
        if (!wsModels[key]) { wsBuildModel(WORKSHOP_MACHINES[key]); made++; }
      }
      if (!wsQueue.length && wsStandIns && wsFloor1Wanted) wsStandIns.visible = false;
    }

// Floor 1 made ready as he stands at the door, one machine a frame (all of them in the frame he went in held the game up
// for about 50 ms, and then their new shaders came on top)
async function wsBuildFloor1Ahead() {
      if (!wsFloor1Wanted) wsShowFloor1(true);
      while (wsFloor1Wanted && wsQueue.length) {
        wsBuildQueued(1);
        await tripPause(16);
      }
      // (the front turns see-through as he goes in: its shaders are ready by then)
      if (typeof shaderWarmSeeThrough === 'function') await shaderWarmSeeThrough(wsFrontFade);
    }

// A loose thing standing on floor 1: its model from assets/models/workshop/ (metres, origin on the floor), the drawn
// stand-in until it is in or if it fails to load
function wsFloorKit(parent, file, x, z, ry, drawn) {
      const g = mmGroup(parent, x, WS_F1, z);
      g.rotation.y = ry;
      g.userData.floorKit = file;
      const stand = mmGroup(g);
      drawn(stand);
      const rec = typeof woodGlb === 'function' ? woodGlb(file) : null;
      const put = scene => {
        if (!scene) return;
        const m = woodGlbClone(scene);
        m.scale.setScalar(1.6);
        m.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        g.remove(stand);
        g.add(m);
        if (typeof machineMergeStatic === 'function') machineMergeStatic(g);
      };
      if (rec) { if (rec.scene) put(rec.scene); else rec.promise.then(put); }
      return g;
    }

function wsBuildModel(def) {
      if (!def || !def.model || wsModels[def.key]) return wsModels[def.key] || null;
      let m;
      try { m = def.model(); } catch (e) { console.warn('workshop model', def.key, e); return null; }
      m.traverse(o => { if (o.isMesh) o.receiveShadow = true; });   // (in the shade of the roof and walls, as mmFinish has it: the electronics benches do not come by it)
      if (typeof machineMergeStatic === 'function') { try { machineMergeStatic(m); } catch (e) { console.warn('machine merge', def.key, e); } }
      m.position.set(def.at.x, 0, def.at.z);
      m.rotation.y = def.at.ry || 0;
      m.userData.machineKey = def.key;
      (def.floor === 3 ? wsFloor3 : def.floor === 2 ? wsFloor2 : wsFloor1).add(m);
      wsModels[def.key] = m;
      if (typeof machineLook === 'function') { try { machineLook(m, def.key, def); } catch (e) { console.warn('machine look', def.key, e); } }   // (js/machinelooks.js)
      wsNoteModelView(m, def.floor);
      if (typeof def.onBuilt === 'function') def.onBuilt(m);
      return m;
    }

function wsDropModel(key) {
      const m = wsModels[key];
      if (!m) return;
      if (m.parent) m.parent.remove(m);
      if (typeof disposeTree === 'function') disposeTree(m);
      delete wsModels[key];
      wsModelView.delete(m);
    }

// --- Drawing only what can be seen -----------------------------------------------------------------
// Each machine's small parts (js/machinemodels.js mmFineTier) are left out once the camera is too
// far away to see them, and a machine under an opaque deck the camera looks down on is not drawn at
// all (it goes on layer 1, which the camera doesn't render). Floors above the one being viewed are
// hidden in wsSetDecksFor. Nothing here moves a part or changes what a job can reach.
const wsModelView = new Map();   // model -> { box (world), floor, fine: [[mesh, tier]], near: [bool, bool], hidden }
const WS_FINE_DIST = [8, 12.5];  // how far away each size class of small part still shows (Balanced)
let wsViewFloor = null, wsViewCullAt = 0, wsDeckRects = null;
function wsNoteModelView(m, floor) {
      m.updateWorldMatrix(true, true);
      const fine = [];
      if (typeof mmFineTier !== 'undefined') m.traverse(o => { const t = mmFineTier.get(o); if (t) fine.push([o, t]); });
      wsModelView.set(m, { box: new THREE.Box3().setFromObject(m), floor, fine, near: [true, true], hidden: false });
      wsViewCullAt = 0;
    }

function wsSetModelLayer(m, hide) {
      m.traverse(o => { if (hide || (typeof mlOther === 'function' && mlOther(o, m))) o.layers.set(1); else o.layers.set(0); });   // (js/machinelooks.js: its look or its plain stand-in)
    }

// The decks as world rectangles at their top surface (the building is never turned)
function wsDeckRectList() {
      if (wsDeckRects) return wsDeckRects;
      wsDeckRects = [...wsDeckMeshes.map(d => [d, 2]), ...wsDeck3Meshes.map(d => [d, 3])].map(([d, floor]) => {
        d.updateWorldMatrix(true, false);
        const b = new THREE.Box3().setFromObject(d);
        return { mesh: d, floor, x0: b.min.x + 0.02, x1: b.max.x - 0.02, z0: b.min.z + 0.02, z1: b.max.z - 0.02, y: b.max.y };
      });
      return wsDeckRects;
    }

// Hidden behind a deck: every corner of the machine's box, seen from the camera, is behind the same
// solid deck rectangle (the camera above it, the machine below it)
function wsBehindDeck(box, cam, rects) {
      for (const r of rects) {
        if (cam.y <= r.y + 0.05 || box.max.y >= r.y - 0.3) continue;
        let all = true;
        for (let i = 0; i < 8 && all; i++) {
          const x = i & 1 ? box.max.x : box.min.x, y = i & 2 ? box.max.y : box.min.y, z = i & 4 ? box.max.z : box.min.z;
          const t = (cam.y - r.y) / (cam.y - y), px = cam.x + (x - cam.x) * t, pz = cam.z + (z - cam.z) * t;
          all = px > r.x0 && px < r.x1 && pz > r.z0 && pz < r.z1;
        }
        if (all) return true;
      }
      return false;
    }

function wsViewCull() {
      const now = performance.now();
      if (!wsGroup || !camera || !wsModelView.size || now - wsViewCullAt < 150) return;
      wsViewCullAt = now;
      const q = typeof graphics === 'function' ? graphics() : null;
      const k = q && q.label === 'High' ? 1.4 : q && q.label === 'Fast' ? 0.6 : 1;
      const cam = camera.position;
      const rects = wsViewFloor >= 2 ? wsDeckRectList().filter(r => r.mesh.visible && r.mesh.material.opacity >= 0.97 && r.floor <= wsViewFloor) : [];
      wsModelView.forEach((v, m) => {
        const d = Math.max(0, v.box.distanceToPoint(cam));
        const n0 = d < WS_FINE_DIST[0] * k, n1 = d < WS_FINE_DIST[1] * k;
        if (n0 !== v.near[0] || n1 !== v.near[1]) {
          v.near = [n0, n1];
          v.fine.forEach(([o, t]) => { o.visible = t === 1 ? n0 : n1; });
        }
        const hide = v.floor < (wsViewFloor || 0) && rects.length > 0 && wsBehindDeck(v.box, cam, rects);
        // (re-applied while hidden: a job may have added a part to it since)
        if (hide || v.hidden) wsSetModelLayer(m, hide);
        v.hidden = hide;
      });
    }

// The model of a machine, built now if it isn't (during a trip, or a visitor's request)
function workshopModel(key) {
      const def = WORKSHOP_MACHINES[key];
      if (def && def.building === 'hall') return typeof hallMachineModel === 'function' ? hallMachineModel(key) : null;
      if (def && def.building) return typeof northMachineModel === 'function' ? northMachineModel(key) : null;
      if (!def || !wsGroup) return null;
      return wsModels[key] || wsBuildModel(def);
    }

// Floors 2 and 3: built when he goes up, taken down when he comes back
const wsUpperBuilt = { 2: false, 3: false };
function workshopShowFloor(floor, on) {
      if (!wsGroup || !wsUpperBuilt.hasOwnProperty(floor)) return;
      if (on && !wsUpperBuilt[floor]) {
        workshopMachinesOn(floor).forEach(def => wsBuildModel(def));
        wsUpperBuilt[floor] = true;
      } else if (!on && wsUpperBuilt[floor]) {
        workshopMachinesOn(floor).forEach(def => wsDropModel(def.key));
        wsUpperBuilt[floor] = false;
      }
    }

// The same floor made ready over the frames before it is needed, one machine a frame (floor 2 in one frame: 89 ms). Nothing
// shows yet: the floor itself comes into view with wsSetDecksFor.
async function wsBuildUpperAhead(floor) {
      if (!wsUpperBuilt.hasOwnProperty(floor) || wsUpperBuilt[floor]) return;
      for (const def of workshopMachinesOn(floor)) {
        if (wsModels[def.key]) continue;
        wsBuildModel(def);
        await tripPause(16);
      }
    }

function workshopShowUpstairs(on) {
      workshopShowFloor(2, on);
      if (!on) workshopShowFloor(3, false);
    }

// --- Lights and day/night -------------------------------------------------------------------------------
function wsUpdateLighting() {
      if (!wsGroup) return;
      const night = typeof worldNow === 'function' ? worldNow().isNight || worldNow().hour < 7 || worldNow().hour > 19 : false;
      const duskDark = typeof skyDarkness === 'function' ? skyDarkness() : (night ? 1 : 0);
      const near = camera && camera.position.distanceTo(wsGroup.position) < 45;
      const on = near || night || workshopTrip.active;
      wsLights.forEach(l => { l.mesh.material.emissiveIntensity = l.outdoor ? (night ? 1.6 : 0.1 + 1.4 * duskDark) : (on ? 1.4 : 0.2); });
      // (the bay lights: on with the high-bays, a little softer with the roofs cut away, as at his house)
      (wsGroup.userData.lamps || []).forEach(p => { p.userData.on = on ? p.userData.full * (state.roofCutaway ? 0.68 : 1) : 0; p.intensity = p.userData.on * (p.userData.k === undefined ? 1 : p.userData.k); });
      wsGlassLit = 0.78 * duskDark;
      wsGlassFrame();
    }
// The hall's lamp hangs over the floor he is on: a lamp here shines through a deck, so floor 1's lit the glass studio's annealer from below
// (BUG-324). It rides with him on lift and stairs, as high over him as it hangs over floor 1; nobody upstairs: over floor 1
const WS_BAY_LAMP = 4.6;
function wsBayLampY(y) { return WS_F1 + WS_BAY_LAMP + Math.max(0, Math.min(WS_F3, y) - WS_F1); }
function wsBayLampFrame() {
      const lamp = wsGroup && wsGroup.userData.lamps && wsGroup.userData.lamps[0];
      if (!lamp) return;
      const up = workshopTrip.active && keloGroup && Boolean(workshopAreaAt(keloGroup.position.x, keloGroup.position.z)), to = wsBayLampY(up ? keloGroup.position.y - WORKSHOP_PAD_Y : WS_F1);
      if (Math.abs(lamp.position.y - to) > 0.01) lamp.position.y = to;
      // (the wing's lamp shines through its wall and up onto floor 2: down to a fifth by the time he is up there, out of sight of the wing)
      const wing = wsGroup.userData.lamps[1], k = 1 - 0.8 * Math.max(0, Math.min(1, (to - wsBayLampY(WS_F1)) / (WS_F2 - WS_F1)));
      if (wing && wing.userData.k !== k) { wing.userData.k = k; if (wing.userData.on !== undefined) wing.intensity = wing.userData.on * k; }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wsBayLampFrame);
// Lit windows are for whoever stands outside in the dark: from in here a pane at night is dark, it shone like a lamp
let wsGlassLit = 0, wsGlassSeen = 1;
function wsGlassFrame() {
      if (!wsGroup || !camera) return;
      const p = camera.position, inside = wsGlassLit > 0 && p.y < WORKSHOP_PAD_Y + WS_EAVE && Boolean(workshopAreaAt(p.x, p.z));
      wsGlassSeen = Math.max(0.04, Math.min(1, wsGlassSeen + (inside ? -0.08 : 0.08)));
      const to = wsGlassLit * wsGlassSeen;
      wsWindowGlass.forEach(m => { if (m.emissiveIntensity !== to) m.emissiveIntensity = to; });
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wsGlassFrame);

// The platform at height y above floor 1's top (0 = down, WS_F2 - WS_F1 = up)
function wsUpdateLift(y) {
      if (!wsLift) return;
      wsLift.position.y = WS_F1 + y;
      const ram = wsGroup.userData.ram;
      if (ram) { ram.scale.y = Math.max(0.05, y + WS_F1); ram.position.y = (y + WS_F1) / 2 - 0.05; ram.visible = y > 0.05; }
      const landings = wsGroup && wsGroup.userData && wsGroup.userData.liftLandings;
      if (landings && landings.length) {
        const curFloor = Math.abs(y) < 0.18 ? 1
          : Math.abs(y - (WS_F2 - WS_F1)) < 0.18 ? 2
          : Math.abs(y - (WS_F3 - WS_F1)) < 0.18 ? 3 : 0;
        landings.forEach(l => {
          const open = l.floor === curFloor;
          l.open = open ? 1 : 0;
          if (l.k === undefined) { l.k = l.open; wsLiftGateAt(l); }   // (just built: as it stands; from then on it slides, wsLiftGateFrame)
          if (l.greenLampMat) l.greenLampMat.emissiveIntensity = open ? 1.8 : 0.08;
          if (l.amberLampMat) l.amberLampMat.emissiveIntensity = open ? 0.08 : (curFloor === 0 ? 1.8 : 0.7);
        });
      }
    }

// A landing gate's leaves, k 0 shut to 1 folded, and their slide: 0.9 s, by a motor as the platform comes and goes
const _wsLeafM = new THREE.Matrix4();
function wsLiftGateAt(l) {
      const e = l.k * l.k * (3 - 2 * l.k);
      l.leaves.forEach((leaf, i) => {
        leaf.z = (0.27 + i * 0.385) * (1 - e) + (-0.35 + i * 0.05) * e;
        l.leafMesh.setMatrixAt(i, _wsLeafM.makeTranslation(leaf.x / l.leafMesh.scale.x, leaf.y / l.leafMesh.scale.y, leaf.z / l.leafMesh.scale.z));
      });
      l.leafMesh.instanceMatrix.needsUpdate = true;
    }
let wsLiftGateT = 0;
function wsLiftGateFrame() {
      const now = performance.now(), dt = Math.min(0.1, (now - wsLiftGateT) / 1000); wsLiftGateT = now;
      wsLiftHomeFrame(now);
      const L = wsGroup && wsGroup.userData && wsGroup.userData.liftLandings; if (!L) return;
      for (const l of L) if (l.k !== undefined && l.k !== l.open) { l.k = l.open > l.k ? Math.min(1, l.k + dt / 0.9) : Math.max(0, l.k - dt / 0.9); wsLiftGateAt(l); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wsLiftGateFrame);
// Left upstairs with nobody on it (he took the stairs down, or his visit was cut short): the platform goes back down to
// floor 1 by itself, as fast as with him on it, so a truck finds it there. It was put there at once.
let wsLiftHome = null;
function wsLiftGoHome() {
      const y = workshopTrip.liftY;
      if (!(y > 0.02)) { workshopTrip.liftY = 0; wsUpdateLift(0); return; }
      if (wsModels.hoist) wsModels.hoist.visible = false;
      if (!wsLiftHome) wsLiftHome = { from: y, t: 0, ms: Math.max(1000, y / 0.9 * 1250), last: performance.now() };
    }
function wsLiftHomeFrame(now) {
      const h = wsLiftHome; if (!h) return;
      h.t += Math.min(100, now - h.last); h.last = now;
      const k = Math.min(1, h.t / h.ms);
      workshopTrip.liftY = h.from * (1 - tripRideEase(k)); wsUpdateLift(workshopTrip.liftY);
      if (k >= 1) wsLiftHome = null;
    }
// The platform is on another floor: he presses the call button on its post by the gate and waits for it there
async function wsCallLift(site, cur) {
      const f = workshopTrip.floor;
      if (Math.abs(workshopTrip.liftY - (wsFloorY(f) - WS_F1)) < 0.02) return cur;
      const x = WS_LIFT.x - WS_LIFT.w / 2 - 0.55, z = WS_LIFT_GAP[f][1] + 0.5, at = { x: x - 0.2, z: z - 0.65 };   // (a little west of the button: straight before it his thigh went into the mast and a deck column as he turned)
      await wsWalkTo(site, cur, at);
      tripFace(siteToWorld(site, x, z, 0));
      tripMood('Calling the freight elevator', "It's on another floor. I'll press the button.");
      await tripPause(300);
      const button = siteToWorld(site, x - 0.05, z - 0.11, wsFloorY(f) + 1.41), hand = new THREE.Vector3(button.x, button.y, button.z), press = () => ({ l: null, r: hand });
      if (typeof setKeloReach === 'function') setKeloReach(press, 20000);
      await tripPause(900);
      if (typeof clearKeloReach === 'function') clearKeloReach(press);
      await wsRideLift(f);
      await tripPause(1000);   // (the landing gate slides open)
      return at;
    }

// --- Hover names --------------------------------------------------------------------------------------
let wsHoverTag = null, wsHovered = null;
function wsInitHover() {
      if (!renderer || !renderer.domElement) return;
      const ray = new THREE.Raycaster();
      const handle = (e) => {
        if (!wsGroup || camera.position.distanceTo(wsGroup.position) > 60) { wsSetHover(null); return; }
        const rect = renderer.domElement.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
        const targets = [wsFloor1, wsFloor2, wsFloor3].filter(f => f && f.visible).flatMap(f => f.children).filter(o => o.visible);
        const hits = ray.intersectObjects(targets, true);
        let o = hits.length ? hits[0].object : null;
        while (o && !(o.userData && o.userData.machineKey)) o = o.parent;
        wsSetHover(o);
      };
      renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') handle(e); });
      renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') handle(e); });
    }

function wsSetHover(obj) {
      if (obj === wsHovered) return;
      wsHovered = obj;
      if (wsHoverTag) {
        scene.remove(wsHoverTag);
        wsHoverTag.material.map.dispose();
        wsHoverTag.material.dispose();
        wsHoverTag = null;
      }
      if (!obj) return;
      const def = WORKSHOP_MACHINES[obj.userData.machineKey];
      if (!def) return;
      const learned = typeof machineKnown === 'function' && machineKnown(def.key);
      wsHoverTag = makeSignMesh(`${def.name}${learned ? '  ✓' : ''}`.slice(0, 40), { bg: '#0f172a', fg: learned ? '#86efac' : '#fde68a', width: 2.8, height: 0.32, loose: true });
      const box = new THREE.Box3().setFromObject(obj);
      wsHoverTag.position.set((box.min.x + box.max.x) / 2, box.max.y + 0.4, (box.min.z + box.max.z) / 2);
      wsHoverTag.quaternion.copy(camera.quaternion);
      wsHoverTag.renderOrder = 10;
      wsHoverTag.material.depthTest = false;
      scene.add(wsHoverTag);
    }

// --- Going inside -------------------------------------------------------------------------------------
// The site description the indoor-trip walk (js/basements.js) uses: routes go round the machines
// on whichever floor he is on.
const workshopTrip = { active: false, floor: 1, vehicle: null, liftY: 0 };

function workshopSite() {
      if (!wsGroup) return null;
      const nodes = [];
      for (let x = -WS_IN.x + 0.6; x <= WS_IN.x - 0.5; x += 0.9) for (let z = -WS_IN.z + 0.6; z <= WS_IN.z - 0.5; z += 0.9) nodes.push({ x, z });
      // the north wing (floor 1 only: upstairs these are off the deck and never reachable), and the
      // way through door 4
      const wb = wsWingBounds();
      for (let x = wb.x0 + 0.6; x <= wb.x1 - 0.5; x += 0.9) for (let z = wb.z0 + 0.6; z <= wb.z1 - 0.5; z += 0.9) nodes.push({ x, z, wing: true });
      [-1, 0, 1].forEach(k => nodes.push({ x: WS_WING.doors.shop.x + k * 1.2, z: wb.z1, wing: true }));
      // the hangar (floor 1, through door 5 in the wing's west wall; a coarser grid, it is open floor)
      // and the way through door 5
      const hl = wsHangarLocal(), hd = WS_WING.doors.hangar;
      for (let x = hl.x0 + 0.9; x <= hl.x1 - 0.6; x += 1.5) for (let z = hl.z0 + 0.9; z <= hl.z1 - 0.6; z += 1.5) nodes.push({ x, z, wing: true, hangar: true });
      [-0.8, 0, 0.8].forEach(k => [hl.x1 - 0.7, (hl.x1 + wb.x0) / 2, wb.x0 + 0.7].forEach(x => nodes.push({ x, z: hd.z + k, wing: true })));
      // (off the stairs' landing on floor 2, past the column to the open deck)
      [[-3.3, 5.9], [-3, 5.2], [-2.6, 4.6]].forEach(([x, z]) => nodes.push({ x, z }));
      return {
        key: 'workshop', name: 'Workshop', group: wsGroup, w: WORKSHOP_SITE.w, d: WORKSHOP_SITE.d, floorY: WS_F1,
        hatch: { x: WS_LIFT.x, z: WS_LIFT.z }, entryAngle: Math.PI / 2,
        // (his stand point outside the staff door: clear of its leaf's swing, 1.46 from the hinge, so the door never
        // swings onto him there, and within WS_DOOR.manStand, so it stays open while he stands at it)
        outside: { x: WS_DOORS.person.x, z: WORKSHOP_SITE.d / 2 + 1.85 },
        walkIn: [{ x: WS_DOORS.person.x, z: WORKSHOP_SITE.d / 2 + 0.6, y: 0 }, { x: WS_DOORS.person.x, z: WORKSHOP_SITE.d / 2 - 0.4, y: WS_F1 }, { x: WS_DOORS.person.x, z: WORKSHOP_SITE.d / 2 - 1.2, y: WS_F1 }],
        get nodes() { return workshopTrip.floor === 1 ? nodes : nodes.filter(n => !n.wing); },
        obstacles: () => wsObstacles(workshopTrip.floor),
        levels: () => 0, camDist: 15, cutFlat: 8
      };
    }

// The hangar on the Workshop's own grid (x, z from the Workshop's centre). Its east wall stands
// against the north wing's west wall (and the shop's), with door 5 through to the wing's aisle.
function wsHangarLocal() {
      const S = WORKSHOP_SITE, H = WORKSHOP_HANGAR;
      return { x0: H.x - H.w / 2 - S.x, x1: H.x + H.w / 2 - S.x, z0: H.z - H.d / 2 - S.z, z1: H.z + H.d / 2 - S.z, doorX: H.x - S.x, doorW: H.door.w };
    }

// Which part of the Workshop's ground floor a world point is in: 'shop', 'wing', 'hangar', or null
function workshopAreaAt(x, z) {
      const S = WORKSHOP_SITE, lx = x - S.x, lz = z - S.z, b = wsWingBounds(), h = wsHangarLocal();
      if (Math.abs(lx) < WS_IN.x && Math.abs(lz) < WS_IN.z) return 'shop';
      if (lx > b.x0 + 0.15 && lx < b.x1 - 0.15 && lz > b.z0 + 0.15 && lz < b.z1 - 0.15) return 'wing';
      if (lx > h.x0 + 0.3 && lx < h.x1 - 0.3 && lz > h.z0 + 0.3 && lz < h.z1 - 0.3) return 'hangar';
      return null;
    }

// What stands on the floor of the hangar and the wing (parked vehicles, the forklift, the builds in
// the bays), as circles on the Workshop's grid: each thing's footprint box covered by a row of
// overlapping circles. (Recounted at most every 1.5 s; the vehicle he is driving is left out.)
const wsContentsCache = { t: -1e9, out: [] };
// The box round what is solid of a thing: its visible meshes, not a headlight's beam cone or a see-through
// glow (the parked scooter's hidden 4.5-unit beam made its box 2.9 x 4.8 units, across the forklift's aisle)
const _wsSolidTmp = typeof THREE !== 'undefined' && THREE.Box3 ? new THREE.Box3() : null;
function wsSolidBox(obj) {
      if (!obj || typeof THREE === 'undefined' || !THREE.Box3) return null;
      const box = new THREE.Box3();
      try {
        obj.updateMatrixWorld(true);
        obj.traverseVisible(o => {
          if (!o.isMesh || !o.geometry) return;
          const m = Array.isArray(o.material) ? o.material[0] : o.material;
          if (m && m.transparent && (m.opacity < 0.6 || m.depthWrite === false || m.blending === THREE.AdditiveBlending)) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
          box.union(_wsSolidTmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        });
      } catch (e) { return null; }
      return box.isEmpty() ? null : box;
    }
function wsFloorContents() {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (now - wsContentsCache.t < 1500) return wsContentsCache.out;
      const out = [], S = WORKSHOP_SITE;
      const add = (obj, what = 'something parked') => {
        if (!obj || typeof THREE === 'undefined' || !THREE.Box3) return;
        const box = wsSolidBox(obj);
        if (!box || !box.min || !Number.isFinite(box.min.x) || !Number.isFinite(box.max.x)) return;
        const x0 = box.min.x - S.x, x1 = box.max.x - S.x, z0 = box.min.z - S.z, z1 = box.max.z - S.z;
        const w = x1 - x0, d = z1 - z0;
        if (!(w > 0.05 && d > 0.05) || w > 40 || d > 40) return;
        const r = Math.min(w, d) / 2, L = Math.max(w, d), n = Math.max(1, Math.ceil((L - 2 * r) / r) + 1);
        for (let i = 0; i < n; i++) {
          const t = n === 1 ? 0.5 : i / (n - 1);
          const x = w >= d ? x0 + r + t * (w - 2 * r) : (x0 + x1) / 2;
          const z = w >= d ? (z0 + z1) / 2 : z0 + r + t * (d - 2 * r);
          out.push({ x, z, r: r * 1.15, contents: true, what });
        }
      };
      const inHere = (x, z) => { const a = workshopAreaAt(x, z); return a === 'hangar' || a === 'wing'; };
      if (typeof vehicleMeshes !== 'undefined') (state.vehicles || []).forEach(v => {
        if (workshopTrip.vehicle && workshopTrip.vehicle.id === v.id) return;
        if (Number.isFinite(v.x) && inHere(v.x, v.z)) add(vehicleMeshes[v.id], `the parked ${String(v.name).replace(/^(an?|the)\s+/i, '').toLowerCase()}`);
      });
      if (typeof assemblyMeshes !== 'undefined') Object.values(assemblyMeshes).forEach(m => { if (m && m.position && inHere(m.position.x, m.position.z)) add(m, 'a build'); });
      wsContentsCache.t = now;
      wsContentsCache.out = out;
      return out;
    }

// The ways out on floor 1: the staff door at the front of the shop, and the hangar's big door onto
// the helipad (several spots along it, whichever are clear of what is parked there). Each is
// { name, hub (local, where the route inside ends), out (world points beyond it) }.
function wsExits(site) {
      const S = WORKSHOP_SITE, h = wsHangarLocal(), y = WS_F1;
      const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
      outside.y = getIslandGroundHeight(outside.x, outside.z);
      const hub = site.walkIn[site.walkIn.length - 1];
      const exits = [{ name: 'the staff door', hub: { x: hub.x, z: hub.z }, out: [...site.walkIn.slice().reverse().map(p => siteToWorld(site, p.x, p.z, p.y)), outside] }];
      const busy = wsObstacles(1);
      for (let dx = -h.doorW / 2 + 1.2; dx <= h.doorW / 2 - 1.2 + 1e-6; dx += 1.8) {
        const x = h.doorX + dx, inside = { x, z: h.z1 - 0.7 };
        if (busy.some(c => Math.hypot(c.x - x, c.z - inside.z) < c.r + 0.5) || busy.some(c => Math.hypot(c.x - x, c.z - (h.z1 + 1.2)) < c.r + 0.5)) continue;
        const o1 = { x: S.x + x, z: S.z + h.z1 + 0.6 }, o2 = { x: S.x + x, z: S.z + h.z1 + 2.6 };
        o1.y = getIslandGroundHeight(o1.x, o1.z); o2.y = getIslandGroundHeight(o2.x, o2.z);
        exits.push({ name: 'the hangar door', hub: inside, out: [siteToWorld(site, x, h.z1 - 0.1, y), o1, o2] });
      }
      return exits;
    }

// The nearest few doors as the crow flies are routed; the shortest clear route wins. One search a frame (all of them at once
// took 154 ms), and a door further off in a straight line than the best way found so far is not searched: it cannot be shorter.
async function wsShortestWayOut(site, here, exits, len) {
      const crow = e => Math.hypot(e.hub.x - here.x, e.hub.z - here.z), k = siteScale(site) || 1;
      const near = exits.slice().sort((p, q) => crow(p) - crow(q)).slice(0, 4);
      let best = null;
      for (const e of near) {
        if (best && crow(e) >= best.n) break;
        // (the same rooms to spare as routeInsideOrNull, most first)
        for (const [room, bare] of [false, true].flatMap(q => (site.bodyRoom || INDOOR_BODY_ROOM.map(r => r / k)).map(r => [r, q]))) {
          await tripPause(16);
          const route = await routeInsideOverFrames(routeInsideWith(site, here, e.hub, room, true, bare));
          if (!route) continue;
          const n = len(here, route);
          if (!best || n < best.n) best = { e, route, n };
          break;
        }
      }
      return best;
    }

// Walk out from wherever he is inside, by the nearest door with a clear way to it. No clear way to
// any of them: he says so and stays where he is (never walks through a wall or a machine). Returns
// the world point outside he ended at, or null.
// In by the staff door; that shut, back out, round the building and in by the hangar door (js/findaway.js)
async function wsWalkIn(site, outside) {
      const hub = site.walkIn[site.walkIn.length - 1], out = { ...outside, y: getIslandGroundHeight(outside.x, outside.z) };
      const doors = wsExits(site).filter(e => e.name === 'the hangar door'), pick = doors.filter((e, i) => i === Math.floor(doors.length / 2) || i === 0);
      return wayTry([null, ...pick], async e => {
        if (!e) { await tripWalk([out, ...site.walkIn.map(p => siteToWorld(site, p.x, p.z, p.y))]); return { x: hub.x, z: hub.z }; }
        const to = e.out[e.out.length - 1], part = currentPathPartial, way = findPath({ x: out.x, z: out.z }, { x: to.x, z: to.z }), shut = currentPathPartial;
        currentPathPartial = part; if (shut) throw waySolidError('no way round to the hangar door');
        const round = [out, ...way.map(p => ({ x: p.x, y: getIslandGroundHeight(p.x, p.z), z: p.z }))];
        try { await tripWalk([...round, ...e.out.slice().reverse(), siteToWorld(site, e.hub.x, e.hub.z, wsFloorY(1))]); }
        catch (x) {   // (shut too: round again to the first)
          if (!x || !x.solid) throw x;
          let k = 0, d = Infinity; round.forEach((p, i) => { const q = Math.hypot(p.x - indoorTrip.pos.x, p.z - indoorTrip.pos.z); if (q < d) { d = q; k = i; } });
          await tripWalk(round.slice(0, k + 1).reverse()); throw x;
        }
        return { x: e.hub.x, z: e.hub.z };
      });
    }
async function wsWalkOut(site, cur) {
      if (workshopTrip.floor !== 1) cur = await wsChangeFloor(site, cur, 1);
      const S = WORKSHOP_SITE;
      const here = indoorTrip.pos ? { x: indoorTrip.pos.x - S.x, z: indoorTrip.pos.z - S.z } : cur;
      const len = (a, r) => r.reduce((n, p, i) => n + Math.hypot(p.x - (i ? r[i - 1] : a).x, p.z - (i ? r[i - 1] : a).z), 0);
      // (a door that is shut before him: out by another, and all shut: he looks again, js/findaway.js)
      const shut = new Set(), at = () => (indoorTrip.pos ? { x: indoorTrip.pos.x - S.x, z: indoorTrip.pos.z - S.z } : here);
      let best = null; const H = { title: '', card: '' };
      for (const t0 = performance.now(); ;) {
        const doors = wsExits(site).filter(e => !shut.has(e.name));
        best = doors.length ? await wsShortestWayOut(site, at(), doors, len) : null;
        const late = performance.now() - t0 > WAY.LONG_MS;
        if (!best && late) { wayCardOff(H); break; }
        if (!best) { wayCard(H, 'wait', null, site); shut.clear(); await tripPause(WAY.AGAIN_MS); continue; }
        const e = best.e, y = wsFloorY(1); wayCardOff(H); workshopTrip.exitBy = e.name; wayOther++;
        try { await tripWalk([...best.route.map(p => siteToWorld(site, p.x, p.z, y)), ...e.out]); const end = e.out[e.out.length - 1]; return { x: end.x, z: end.z }; }
        catch (x) { if (!x || !x.solid) throw x; shut.add(e.name); if (late) { best = null; break; } }
        finally { wayOther--; }
      }
      if (!best) {
        state.speechBubble = "I can't find a clear way out of the Workshop right now. Something is in the way, so I'll stay put until it's moved.";
        state.moodTitle = 'Waiting inside the Workshop: no clear way out';
        console.warn('workshop: no clear way out');
        if (typeof renderAllUI === 'function') renderAllUI();
        return null;
      }
      return null;
    }

function wsObstacles(floor) {
      const out = [];
      workshopMachinesOn(floor).forEach(def => out.push(...machineCircles(def)));
      // The freight elevator's open west side and north end (masts, rails, the shaft when the platform
      // is on another floor): he steps on and off only through the landing gate, never along its edge
      const lx0 = WS_LIFT.x - WS_LIFT.w / 2, lz0 = WS_LIFT.z - WS_LIFT.d / 2, lz1 = WS_LIFT.z + WS_LIFT.d / 2;
      const gap = WS_LIFT_GAP[floor] || WS_LIFT_GAP[1];
      for (let z = lz0; z <= lz1 + 1e-6; z += 0.4) if (z < gap[0] || z > gap[1]) out.push({ x: lx0, z, r: 0.12, lift: true });
      for (let x = lx0 + 0.4; x <= WS_LIFT.x + WS_LIFT.w / 2 + 1e-6; x += 0.4) out.push({ x, z: lz0, r: 0.12, lift: true });
      if (floor === 1) {
        // The deck columns, the high bay's edge, the stations
        for (let z = -WS_IN.z + 1.45; z < WS_IN.z - 0.4; z += 3.5) out.push({ x: -3.8, z, r: 0.35 });
        ['weld', 'bench', 'smallAssembly'].forEach(k => out.push(...wsStationCircles(k)));
        // The stairs' lowest flight, as far as its underside is lower than he is tall: his way led him in under it, and there he stood
        for (let z = WS_STAIR_Z0 - 0.6; z > WS_STAIR_Z1 && (WS_STAIR_Z0 - z) / (WS_STAIR_Z0 - WS_STAIR_Z1) * (WS_F2 - WS_F1) / 2 < 1.9; z -= 0.5) out.push({ x: WS_STAIR_X1, z, r: 0.4, stair: true });
        // The back wall between the shop and the wing, open at door 4
        const sd = WS_WING.doors.shop;
        for (let x = -WS_IN.x; x <= WS_IN.x; x += 0.5) if (Math.abs(x - sd.x) > sd.w / 2 - 0.2) out.push({ x, z: -WORKSHOP_SITE.d / 2, r: 0.32, wall4: true });
        // The hangar's east wall against the wing and the shop, open only at door 5
        const hl = wsHangarLocal(), wb = wsWingBounds(), hd = WS_WING.doors.hangar, wx = (hl.x1 + wb.x0) / 2;
        for (let z = wb.z0; z <= WORKSHOP_SITE.d / 2 + 1e-6; z += 0.4) if (Math.abs(z - hd.z) > hd.w / 2 - 0.2) out.push({ x: wx, z, r: 0.32 });
        // The wing's pallet racking, its bar-stock rack and the forklift charger (built by js/forklift.js
        // and buildWorkshopWing3D; their footprints, not only the outdoor path boxes)
        const sp = WS_WING.spots;
        [-1.6, 0, 1.6].forEach(dx => out.push({ x: sp.rack.x + dx * sp.rack.w / 4.6, z: sp.rack.z, r: 0.8 }));
        [-0.45, 0.45].forEach(dx => out.push({ x: sp.barRack.x + dx * sp.barRack.w / 1.8, z: sp.barRack.z, r: 0.5 }));
        out.push({ x: sp.charger.x, z: sp.charger.z, r: 0.4 });
        out.push(...wsFloorContents());
      } else {
        // The open edge over the high bay (floor 2; the floor-3 deck covers it) and stairwell cutout (floor 3)
        if (floor === 2) for (let z = -WS_IN.z; z <= WS_IN.z; z += 0.8) out.push({ x: -4.4, z, r: 0.5 });
        if (floor === 3) {
          for (let z = 2.35; z <= WS_IN.z; z += 0.6) out.push({ x: -6.15, z, r: 0.45 });
          for (let x = -WS_IN.x; x <= -6.15; x += 0.6) out.push({ x, z: 2.35, r: 0.45 });
        }
        if (workshopTrip.vehicle) {
          const v = workshopTrip.vehicleAt;
          if (v) for (let k = -3; k <= 3; k++) out.push({ x: v.x, z: v.z + k * 1.2, r: 1.5 });
        }
      }
      return out;
    }

// routeInsideOrNull over frames: a few ms of one, and a frame between its searches (one for each amount of room to spare: 92 ms when the first three fail)
async function wsRouteInside(site, a, b) {
      if (typeof wayOnFloor === 'function' && !wayOnFloor(site, b)) return null;
      const k = siteScale(site) || 1, rooms = site.bodyRoom || INDOOR_BODY_ROOM.map(r => r / k);
      for (let i = 0; i < rooms.length * 2; i++) {   // (the second round: js/basements.js routeInsideOrNull)
        if (i) await tripPause(16);
        const route = await routeInsideOverFrames(routeInsideWith(site, a, b, rooms[i % rooms.length], true, i >= rooms.length));
        if (route) return route;
      }
      return null;
    }

// Walk inside to a local point on the floor he is on
async function wsWalkTo(site, from, to) {
      const y = wsFloorY(workshopTrip.floor);
      // (no clear way, something parked in the aisle: planned again until there is one, never through it, js/findaway.js)
      wayFloorAsk(site, to);
      const route = await wayPlan(() => wsRouteInside(site, from, to), 'no clear route inside the Workshop');
      return tripWalk(wayToPlace(route.map(p => siteToWorld(site, p.x, p.z, y))));
    }

function wsOnLift(p) {
      return Math.abs(p.x - WS_LIFT.x) < WS_LIFT.w / 2 && Math.abs(p.z - WS_LIFT.z) < WS_LIFT.d / 2;
    }

// Ride the freight elevator between floors. Whatever stands on the platform (him, a vehicle) rides with
// it: riders(y) puts them on the platform top y in the same frame the platform moves (tripRide, js/basements.js),
// eased in and out. The decks change as he passes them (the one above stays see-through until his
// feet are past it, so he never vanishes under a deck that turned solid before he got there).
async function wsRideLift(toFloor, riders = []) {
      wsLiftHome = null;
      const from = workshopTrip.liftY, to = wsFloorY(toFloor) - WS_F1;
      const ms = Math.max(1000, Math.abs(to - from) / 0.9 * 1000 * 1.25);
      const base = wsGroup.position.y;
      let held = false;
      // (window.__wsHold = 'elevator' stops the ride half way, for a screenshot; see js/machines.js)
      const holdIf = t => {
        const want = Boolean(window.__wsHold && /elevator/i.test(window.__wsHold) && workshopTrip.active);
        if (!held && want && t > 0.5) { held = true; window.__wsHeld = 'freight elevator'; }
        if (held && !want && window.__wsHeld === 'freight elevator') window.__wsHeld = null;
        return held && want;
      };
      await tripRide(ms, e => {
        const y = from + (to - from) * e;
        workshopTrip.liftY = y;
        wsUpdateLift(y);
        riders.forEach(r => r(base + WS_F1 + y));
        const top = WS_F1 + y + 0.05, f = top >= WS_F3 ? 3 : top >= WS_F2 ? 2 : 1;
        if (f !== wsViewFloor) wsSetDecksFor(f);
      }, holdIf);
      workshopTrip.liftY = to;
      wsUpdateLift(to);
    }

// Animate something over ms: fn(k 0..1, seconds since start). Keeps going when the tab is hidden.
function wsAnimate(ms, fn, gate) {
      // (a drive: it waits at a shut door, wsDoorDriveGate)
      if (gate) return wsDoorGatedAnimate(ms, fn, gate, () => workshopTrip.active || wsOtherBuildingTrip(), (t0, m) => { workshopTrip.anim = { t0, ms: m }; });
      return new Promise(resolve => {
        // (by js/scene.js keloClock: a slow frame counts for a tenth of a second at most, so nothing jumps after a stall, BUG-171)
        const ran = keloClock();
        let done = false;
        const step = () => {
          if (done) return;
          const t = ran(), k = Math.min(1, t / ms);
          workshopTrip.anim = { t0: performance.now() - t, ms };   // (how far through the step, for the visitor's status card)
          try { fn(k, t / 1000); } catch (e) { console.warn(e); }
          if (k >= 1 || !(workshopTrip.active || wsOtherBuildingTrip())) { done = true; resolve(); return; }
          if (document.hidden) setTimeout(step, 50); else requestAnimationFrame(step);
        };
        step();
      });
    }

// The visit itself. plan: { title, floor, vehicle, stops: [{ key | station, floor, stand, act(ctx) }] }
// One indoor trip at a time (shared queue with the Storehouse and Museum trips).
function wsSetOpacity(obj, op) {
      if (!obj) return;
      const setMat = m => { if (m && 'opacity' in m) m.opacity = op; };
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(setMat);
        else setMat(obj.material);
      } else if (typeof obj.traverse === 'function') {
        obj.traverse(c => {
          if (!c.material) return;
          if (Array.isArray(c.material)) c.material.forEach(setMat);
          else setMat(c.material);
        });
      }
    }

// Walk to a world spot inside the Workshop (the hangar's build bays, the welding table, the bench)
// the indoor way: in by the staff door (or from where he stands, if he is already inside), round the
// machines, through doors 4 and 5, never through a wall. He stays there when it is in the wing or the
// hangar. True when he got there.
async function workshopWalkTo(pos, title = 'Walking through the Workshop') {
      if (!workshopAreaAt(pos.x, pos.z)) return false;
      if (typeof wsGroup === 'undefined' || !wsGroup) buildWorkshop3D();
      const stand = { x: pos.x - WORKSHOP_SITE.x, z: pos.z - WORKSHOP_SITE.z };
      const res = await goIntoWorkshop({ title, endInside: true, stops: [{ stand, floor: 1, act: async () => true }] });
      return Array.isArray(res) && res[0] === true && Math.hypot(state.botPos.x - pos.x, state.botPos.z - pos.z) < 0.6;
    }

// He is inside (in the wing or the hangar after a build session): walk out by the nearest clear door
async function workshopWalkOut(title = 'Heading out of the Workshop') {
      if (!workshopAreaAt(state.botPos.x, state.botPos.z)) return true;
      await goIntoWorkshop({ title, stops: [] });
      return !workshopAreaAt(state.botPos.x, state.botPos.z);
    }

// (left inside with no clear way out: he tries again every minute while he is free)
if (typeof perfEvery === 'function') perfEvery(60000, () => {
  if (!workshopTrip.stuckInside || workshopTrip.active || (typeof indoorTrip !== 'undefined' && indoorTrip.active)) return;
  if (state.isBusy || state.isSleeping || state.isBuilding || state.isPracticing) return;
  workshopWalkOut('Trying the way out of the Workshop again').catch(e => console.warn('workshop walk out', e));
});

// (a machine job in an animation step in the north building, js/workshopnorth.js, or the garage hall, js/garagehall.js)
function wsOtherBuildingTrip() {
      return (typeof wnJobTrip !== 'undefined' && wnJobTrip.active) || (typeof hallTrip !== 'undefined' && hallTrip.active);
    }

// A job whose stops are partly in another building (js/workshopnorth.js, building: 'north') walks each
// run of them in its own building in turn, in one go
function goIntoWorkshop(plan) {
      const segs = typeof wsStopSegments === 'function' ? wsStopSegments(plan.stops) : null;
      const across = Boolean(segs && segs.some(sg => sg.building));
      const run = (typeof indoorQueue !== 'undefined' ? indoorQueue : Promise.resolve()).then(() => (across ? runVisitsAcross(plan, segs) : runWorkshopVisit(plan)));
      if (typeof indoorQueue !== 'undefined') indoorQueue = run.catch(() => {});
      return run;
    }

// Where the work light hangs: between the machine and him, over the tallest bench (3.2) and well over his head. Over the machine's middle
// it hung in the benches' frames, and at the wall it burnt a white spot into it
const WS_TASK_LAMP = { y: 3.6, on: 5, cut: 2.8 };
// (def: a tall one, the glass furnace, has its flue up there: the light hangs behind him then)
function wsTaskLampSpot(at, stand, def) {
      if (!stand) return at;
      const k = def && def.size && def.size.h > 3.3 ? 1.8 : 0.5;
      const x = at.x + (stand.x - at.x) * k, z = at.z + (stand.z - at.z) * k, in1 = (v, h) => (Math.abs(v) < h ? Math.max(1.2 - h, Math.min(h - 1.2, v)) : v);   // (1.2 off the shop's walls; the wing is beyond them)
      return { x: in1(x, WS_IN.x), z: in1(z, WS_IN.z) };
    }

async function runWorkshopVisit(plan) {
      if (!wsGroup) buildWorkshop3D();
      const site = workshopSite();
      if (!site || !keloGroup || typeof indoorTrip === 'undefined') return false;
      const outside = siteToWorld(site, site.outside.x, site.outside.z, 0);
      outside.y = getIslandGroundHeight(outside.x, outside.z);
      const veh = plan.vehicle || null;
      // (a vehicle too long for the drive-through's turn into door 5, the pickup: straight through the garage
      // hall's drive-through bay instead)
      if (veh && plan.driveThrough && !wsDriveThroughFits(veh) && typeof garageHallVisit === 'function' && typeof garageHallBays === 'function') {
        const bay = garageHallBays().find(b => b.back);
        if (bay) return garageHallVisit(veh, null, bay, { through: true, trailer: Boolean(plan.driveThrough.trailer) });
      }
      const vehHome = veh ? { x: veh.x, z: veh.z, rotY: veh.rotY || 0 } : null;
      // (already inside, in the wing or the hangar, after a walk that ended there: he starts from where he stands)
      const startArea = !veh ? workshopAreaAt(state.botPos.x, state.botPos.z) : null;
      if (startArea) {
        // (nothing to walk to outside)
      } else if (veh && typeof driveVehicle === 'function') {
        // He drives it round to the vehicle door first
        const H = WORKSHOP_HANGAR, lane = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'lane');
        const door = plan.driveThrough ? { x: H.x + lane.x, z: H.z + H.d / 2 + 3.0 } : siteToWorld(site, WS_DOORS.vehicle.x, WORKSHOP_SITE.d / 2 + 4.2, 0);
        if (Math.hypot(veh.x - door.x, veh.z - door.z) > 3) await driveVehicle(veh, { x: door.x, z: door.z }, `Driving the ${String(veh.name).replace(/^(an?|the)\s+/i, '')} to the Workshop`);
        // (he climbed out by the driver's door; he gets straight back in to back it inside)
        if (state.riding || Math.hypot(veh.x - door.x, veh.z - door.z) > 3) return false;
      } else {
        const far = Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z);
        if (far > 14 && typeof travelTo === 'function') {
          await travelTo({ x: outside.x, z: outside.z }, 'Heading to the Workshop', { door: true });
        } else {
          state.targetPos = { x: outside.x, z: outside.z };
          await waitForArrival(Math.min(150000, 15000 + far * 1500));
        }
        if (state.riding) {
          const rv = (state.vehicles || []).find(v => v.id === state.riding);
          if (rv) {
            rv.x = Math.round(state.botPos.x * 10) / 10;
            rv.z = Math.round(state.botPos.z * 10) / 10;
            rv.rotY = state.botRotY - Math.PI / 2;
          }
          state.riding = null;
          state.ridingSpeed = 1;
          state.ridingMode = null;
          if (typeof renderVehicles3D === 'function') renderVehicles3D();
        }
        // (a ride that stopped short, a scooter parked a little way off: he walks the rest of the way)
        const left = Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z);
        if (left > 3.5 && left < 80) {
          state.targetPos = { x: outside.x, z: outside.z };
          await waitForArrival(Math.min(150000, 15000 + left * 1500));
        }
        if (Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z) <= 3.5 && typeof snowGearOffFirst === 'function') await snowGearOffFirst();
        if (Math.hypot(state.botPos.x - outside.x, state.botPos.z - outside.z) > 3.5) return false;
      }
      const roofs = typeof cutawayRoofMeshes !== 'undefined' ? cutawayRoofMeshes.filter(r => r.parent === wsGroup && !wsDeckMeshes.includes(r) && !wsDeck3Meshes.includes(r)) : [];
      await wsBuildFloor1Ahead();
      const results = [];
      let cur = null, leftAt = null, tried = false;
      try {
        Object.assign(indoorTrip, {
          active: true, site, pos: { x: state.botPos.x, y: getIslandGroundHeight(state.botPos.x, state.botPos.z), z: state.botPos.z },
          rotY: state.botRotY, path: null, pose: null, crouch: 0, crouchTarget: 0, lastT: null, cutLevel: 0
        });
        Object.assign(workshopTrip, { active: true, floor: 1, vehicle: veh, vehicleAt: null, vehicleHome: vehHome });
        if (!veh) wsUpdateLift(workshopTrip.liftY); else { wsLiftGoHome(); while (wsLiftHome) { await tripPause(50); wsLiftHomeFrame(performance.now()); } }   // (a truck waits until the platform is down)
        roofs.forEach(r => wsSetOpacity(r, 0.1));
        wsSetFrontFade(0.12);
        wsSetDecksFor(1);
        wsShowFloor1(true);
        wsBuildQueued(Infinity);
        wsUpdateLighting();
        if (veh && plan.driveThrough) {
          await wsDriveThrough(site, veh, plan.driveThrough === true ? {} : plan.driveThrough);
          cur = null;
        } else if (veh && plan.vehicleTour) {
          await wsVehicleTour(site, veh, plan.vehicleTour, plan.atLanding, plan.goHome);
          cur = null;
        } else if (startArea) {
          cur = { x: state.botPos.x - WORKSHOP_SITE.x, z: state.botPos.z - WORKSHOP_SITE.z };
        } else {
          cur = await wsWalkIn(site, outside);
        }
        const taskLight = new THREE.PointLight(0xffe8c2, 0, 7, 1.8);
        wsGroup.add(taskLight);
        for (const stop of plan.stops || []) {
          // (a machine left running by itself: the stops after it wait for the collection, js/machines.js)
          if (plan.leave && plan.leave()) break;
          const floor = stop.floor || 1;
          workshopTrip.stop = { key: stop.key || null, i: plan.stops.indexOf(stop), origIdx: stop.origIdx, n: plan.stops.length, t0: performance.now() };
          // (on his way with what the stop before made: the card does not go on naming that stop's work)
          if (workshopTrip.stop.i > 0 && typeof wshHolding === 'function' && wshHolding() && !/^(\[Step [^\]]*\] )?(Carrying|Taking it to) /.test(state.moodTitle || '')) tripMood('Taking it to the next station');
          if (floor !== workshopTrip.floor && !veh) cur = await wsChangeFloor(site, cur, floor);
          const def = stop.key ? WORKSHOP_MACHINES[stop.key] : null;
          const stand = stop.stand || (def ? machineStand(def) : null);
          if (stand) {
            // (no clear way to this machine: the stop fails and the visit ends; he has said why)
            try { await wsWalkTo(site, cur, stand); } catch (e) { console.warn('workshop walk', e.message); results.push(false); break; }
            cur = stand;
          }
          const spotPos = def && def.at ? def.at : stand;
          if (spotPos) {
            // (at the welding table it is the lamp in the fume hood over the table, not one right over his head: there it burned a white spot into the top of his hood, brighter than the arc)
            const weld = floor === 1 && Math.hypot(spotPos.x - WORKSHOP_STATIONS.weld.local.x, spotPos.z - WORKSHOP_STATIONS.weld.local.z) < 1.7 && typeof WELD_STUDIO !== 'undefined' && typeof weldStudio !== 'undefined' && weldStudio, q = weld ? { x: WELD_STUDIO.x - WORKSHOP_SITE.x - 0.3, z: WELD_STUDIO.z - WORKSHOP_SITE.z - 0.1 } : wsTaskLampSpot(spotPos, stand, def);
            taskLight.position.set(q.x, wsFloorY(floor) + (weld ? 3.3 : WS_TASK_LAMP.y), q.z);
            taskLight.intensity = weld ? (state.roofCutaway ? 1.8 : 3.2) * 2.6 : state.roofCutaway ? WS_TASK_LAMP.cut : WS_TASK_LAMP.on;
          }
          const model = def ? workshopModel(def.key) : null;
          if (model) tripFace(siteToWorld(site, def.at.x, def.at.z, 0));
          const ctx = wsContext(site, def, model, stop);
          const focusFn = typeof machineFocusFn === 'function' ? machineFocusFn(model) : null;
          if (focusFn) setKeloFocus(focusFn);
          // his hands on the machine's controls while he works it (js/kelo-ik.js)
          const reachFn = typeof setKeloReach === 'function' ? wsControlReach(model) : null;
          if (reachFn) setKeloReach(reachFn);
          try {
            const res = await stop.act(ctx);
            // (one run of a job across two buildings counts its steps in the whole job)
            const n = plan.stepCount || (plan.stops || []).length, idx = plan.stepCount && Number.isFinite(stop.origIdx) ? stop.origIdx : plan.stops.indexOf(stop);
            if (n > 1 && state.moodTitle && !/^\[Step \d+/.test(state.moodTitle)) {
              state.moodTitle = `[Step ${idx + 1}/${n}] ${state.moodTitle}`.slice(0, 80);
            }
            results.push(res);
          } catch (e) { console.warn('workshop stop', e); results.push(false); }
          finally { taskLight.intensity = 0; if (focusFn) clearKeloFocus(focusFn); if (reachFn) clearKeloReach(reachFn); }
          indoorTrip.pose = null;
          indoorTrip.crouchTarget = 0;
          if (results[results.length - 1] === false) break; // a failed step ends the job (no washing a print that never came off)
        }
        if (taskLight.parent) taskLight.parent.remove(taskLight);
        workshopTrip.stop = null;
        if (veh && (plan.vehicleTour || plan.driveThrough)) {
          // (the tour drove back out already)
        } else if (plan.endInside && workshopTrip.floor === 1 && /^(wing|hangar)$/.test(workshopAreaAt(WORKSHOP_SITE.x + cur.x, WORKSHOP_SITE.z + cur.z) || '')) {
          // (a walk to a spot in the wing or the hangar: he stays there, the build work goes on where he stands)
          leftAt = { x: indoorTrip.pos.x, z: indoorTrip.pos.z };
        } else {
          tried = true;
          leftAt = await wsWalkOut(site, cur);
        }
        return results;
      } catch (e) {
        console.warn('workshop visit', e);
        return results;
      } finally {
        // Something went wrong part way (a walk that failed, a stop that threw): he still walks out by a
        // clear way if there is one. If there is none he stays where he is; he is never put outside.
        if (!veh && !leftAt && !tried && indoorTrip.active && indoorTrip.pos) {
          try { leftAt = await wsWalkOut(site, cur || { x: indoorTrip.pos.x - WORKSHOP_SITE.x, z: indoorTrip.pos.z - WORKSHOP_SITE.z }); } catch (e) { console.warn('workshop walk out', e); }
        }
        indoorTrip.path = null;
        const hold = indoorTrip.resolve;
        indoorTrip.resolve = null;
        if (hold) hold();
        indoorTrip.active = false;
        indoorTrip.site = null;
        if (typeof clearKeloReach === 'function') clearKeloReach();
        indoorTrip.pose = null;
        indoorTrip.crouch = 0;
        state.basementDepth = 0;
        if (veh && workshopTrip.vehicleOut) state.botPos = { ...workshopTrip.vehicleOut };
        else if (veh) state.botPos = { x: outside.x, z: outside.z };
        else if (leftAt) state.botPos = { ...leftAt };
        else if (indoorTrip.pos) state.botPos = { x: indoorTrip.pos.x, z: indoorTrip.pos.z };   // (where he really is)
        if (!veh && Number.isFinite(indoorTrip.rotY)) state.botRotY = indoorTrip.rotY;
        workshopTrip.stuckInside = !veh && !leftAt && Boolean(workshopAreaAt(state.botPos.x, state.botPos.z));
        state.targetPos = { ...state.botPos };
        wsUnhitchTrailer();
        Object.assign(workshopTrip, { active: false, floor: 1, vehicle: null, vehicleAt: null, vehicleOut: null, vehicleHome: null, vehPose: null, stop: null, anim: null });
        wsLiftGoHome();
        if (typeof shopVisitActive === 'function' && shopVisitActive()) {
          const vf = typeof shopVisit !== 'undefined' ? shopVisit.floor : null;
          [2, 3].forEach(f => { if (f !== vf) workshopShowFloor(f, false); });
        } else {
          workshopShowUpstairs(false);
        }
        wsSetFrontFade(1);
        wsSetDeck(null);
        roofs.forEach(r => wsSetOpacity(r, state.roofCutaway ? 0.18 : 0.95));
        if (veh && typeof renderVehicles3D === 'function') renderVehicles3D();
      }
    }

// (following him over his shoulder it is solid again once the lens is in there with him: wsFrontFrame)
let wsFrontAsked = 1, wsFrontKept = false;
function wsSetFrontFade(opacity) { wsFrontAsked = opacity; wsFrontKept = false; wsFrontApply(opacity); }
function wsFrontFrame() {
      if (wsFrontAsked >= 1 || typeof fcamLensInRoom !== 'function') return;
      const s = WORKSHOP_SITE, hw = s.w / 2 - 0.3, hd = s.d / 2 - 0.3;
      const kept = fcamLensInRoom(s.x - hw, s.x + hw, s.z - hd, s.z + hd, WORKSHOP_PAD_Y + WS_EAVE, wsFrontKept);
      if (kept !== wsFrontKept) { wsFrontKept = kept; wsFrontApply(kept ? 1 : wsFrontAsked); }
    }
if (typeof keloEveryFrame === 'function') keloEveryFrame(wsFrontFrame);
function wsFrontApply(opacity) {
      wsFrontFade.forEach(m => {
        const mat = m.material;
        if (!mat) return;
        if (!mat.userData.wsBase) mat.userData.wsBase = { transparent: mat.transparent, opacity: mat.opacity, depthWrite: mat.depthWrite };
        if (opacity >= 1) Object.assign(mat, mat.userData.wsBase);
        else { mat.transparent = true; mat.opacity = opacity; mat.depthWrite = false; }
        mat.needsUpdate = true;
      });
    }

// The deck: see-through while he works downstairs (so you can watch), solid while he is up there
function wsSetDeck(opacity) {
      wsDeckMeshes.forEach(m => {
        m.material.opacity = opacity === null ? (state.roofCutaway ? 0.18 : 0.95) : opacity;
        m.visible = opacity === null || opacity > 0.12; // (hidden outright while he works downstairs)
      });
      if (opacity === null) {
        wsDeck3Meshes.forEach(m => { m.material.opacity = state.roofCutaway ? 0.18 : 0.95; m.visible = true; });
        wsViewFloor = null;
        if (wsFloor2) wsFloor2.visible = true;
        if (wsFloor3) wsFloor3.visible = true;
        wsViewCullAt = 0;
      }
    }


function wsStairEntry(floor) {
      if (floor === 2) return { x: -3.43, z: 6.75 };
      if (floor === 3) return { x: -5.4, z: WS_STAIR_HEAD };
      return { x: WS_STAIR_X1, z: WS_STAIR_HEAD };
    }

// Local { x, z, y, floor } waypoints up or down the switchback steel stair tower between floors 1, 2, and 3
function wsStairWaypoints(fromFloor, toFloor) {
      const pts = [];
      if (fromFloor === toFloor) return pts;
      const h = 0.1;   // (half a tread: he climbs along the line through the treads' middles)
      const push = (x, z, y, floor) => pts.push({ x, z, y, floor });
      if (toFloor > fromFloor) {
        for (let f = fromFloor; f < toFloor; f++) {
          const ya = wsFloorY(f), yb = wsFloorY(f + 1), mid = (ya + yb) / 2;
          if (f === 2) {
            push(-4.35, 6.8, ya, 2);
            push(WS_STAIR_X2, WS_STAIR_HEAD, ya, 2);
          }
          push(WS_STAIR_X1, WS_STAIR_Z0 + h, ya, f);
          push(WS_STAIR_X1, WS_STAIR_Z1 + h, mid, f);
          push(WS_STAIR_X1, WS_STAIR_TURN, mid, f);   // (across the landing clear of the rails' ends)
          push(WS_STAIR_X2, WS_STAIR_TURN, mid, f);
          push(WS_STAIR_X2, WS_STAIR_Z1 - h, mid, f);
          push(WS_STAIR_X2, WS_STAIR_Z0 - h, yb, f + 1);
          push(WS_STAIR_X2, WS_STAIR_HEAD, yb, f + 1);
          if (f + 1 === 2) {
            push(-4.35, 6.8, yb, 2);
            push(-3.43, 6.75, yb, 2);
          } else if (f + 1 === 3) {
            push(-5.4, WS_STAIR_HEAD, yb, 3);
          }
        }
      } else {
        for (let f = fromFloor; f > toFloor; f--) {
          const yb = wsFloorY(f), ya = wsFloorY(f - 1), mid = (ya + yb) / 2;
          if (f === 2) {
            push(-4.35, 6.8, yb, 2);
            push(WS_STAIR_X2, WS_STAIR_HEAD, yb, 2);
          } else if (f === 3) {
            push(WS_STAIR_X2, WS_STAIR_HEAD, yb, 3);
          }
          push(WS_STAIR_X2, WS_STAIR_Z0 - h, yb, f);
          push(WS_STAIR_X2, WS_STAIR_Z1 - h, mid, f);
          push(WS_STAIR_X2, WS_STAIR_TURN, mid, f);
          push(WS_STAIR_X1, WS_STAIR_TURN, mid, f);
          push(WS_STAIR_X1, WS_STAIR_Z1 + h, mid, f);
          push(WS_STAIR_X1, WS_STAIR_Z0 + h, ya, f - 1);
          push(WS_STAIR_X1, WS_STAIR_HEAD, ya, f - 1);
          if (f - 1 === 2) {
            push(WS_STAIR_X2, WS_STAIR_HEAD, ya, 2);
            push(-4.35, 6.8, ya, 2);
            push(-3.43, 6.75, ya, 2);
          }
        }
      }
      return pts;
    }

function wsChooseFloorRoute(cur, fromFloor, toFloor) {
      if (fromFloor === toFloor) return 'lift';
      const s = wsStairEntry(fromFloor);
      const l = { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.5, z: wsLiftGateZ(fromFloor) };
      const px = cur && typeof cur.x === 'number' ? cur.x : 0;
      const pz = cur && typeof cur.z === 'number' ? cur.z : 0;
      const dStairs = Math.hypot(px - s.x, pz - s.z);
      const dLift = Math.hypot(px - l.x, pz - l.z);
      return dStairs <= dLift + 2.0 ? 'stairs' : 'lift';
    }

// Walk onto the platform and ride it, OR walk up/down the switchback steel stairs
let wayFloorTry = false;
async function wsChangeFloor(site, cur, floor, via = null) {
      const from = workshopTrip.floor;
      if (from === floor) return cur;
      const route = via || wsChooseFloorRoute(cur, from, floor);
      if (!wayFloorTry) {   // (the one shut, the other: js/findaway.js)
        wayFloorTry = true;
        try { return await wayTry(route === 'stairs' ? ['stairs', 'lift'] : ['lift', 'stairs'], w => wsChangeFloor(site, indoorTrip.pos ? { x: indoorTrip.pos.x - WORKSHOP_SITE.x, z: indoorTrip.pos.z - WORKSHOP_SITE.z } : cur, floor, w)); } finally { wayFloorTry = false; }
      }
      if (route === 'stairs') {
        const entry = wsStairEntry(from);
        await wsWalkTo(site, cur, entry);
        wsLiftGoHome();
        if (floor > 1) await wsBuildUpperAhead(floor);
        if (floor > 1) workshopShowFloor(floor, true);
        tripMood(`Taking the stairs to floor ${floor}`, floor > from ? `Taking the steps up to floor ${floor}!` : `Heading down the steps to floor ${floor}.`);
        const pts = wsStairWaypoints(from, floor);
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          if (p.floor !== workshopTrip.floor) {
            workshopTrip.floor = p.floor;
            if (p.floor > 1) await wsBuildUpperAhead(p.floor);
            if (p.floor > 1) workshopShowFloor(p.floor, true);
            if (typeof wsSetDecksFor === 'function') wsSetDecksFor(p.floor);
          }
          // (as far as this floor's points go in one walk: he sees the turn, and the next flight, coming)
          const on = [p];
          while (i + 1 < pts.length && pts[i + 1].floor === p.floor) on.push(pts[++i]);
          try { await tripWalk(on.map(q => siteToWorld(site, q.x, q.z, q.y))); }
          catch (e) {   // (shut half way: down the flight again to where he came from, and by the other way)
            if (!e || !e.solid) throw e;
            const y = indoorTrip.pos.y, back = pts.slice(0, i + 1).filter(q => floor > from ? siteToWorld(site, q.x, q.z, q.y).y < y - 0.02 : siteToWorld(site, q.x, q.z, q.y).y > y + 0.02).reverse();
            await tripWalk([...back.map(q => siteToWorld(site, q.x, q.z, q.y)), siteToWorld(site, entry.x, entry.z, wsFloorY(from))]);
            workshopTrip.floor = from; if (typeof wsSetDecksFor === 'function') wsSetDecksFor(from);
            throw e;
          }
        }
        workshopTrip.floor = floor;
        if (typeof wsSetDecksFor === 'function') wsSetDecksFor(floor);
        const vf = typeof shopVisitActive === 'function' && shopVisitActive() && typeof shopVisit !== 'undefined' ? shopVisit.floor : null;
        [2, 3].forEach(f => { if (f !== floor && f !== vf) workshopShowFloor(f, false); });
        return wsStairEntry(floor);
      }
      cur = await wsCallLift(site, cur);
      const onLift = { x: WS_LIFT.x, z: wsLiftGateZ(from) };
      await wsWalkTo(site, cur, { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.5, z: onLift.z });
      await tripWalk([siteToWorld(site, onLift.x, onLift.z, wsFloorY(from))]);
      tripFace(siteToWorld(site, onLift.x, onLift.z + 2, 0));
      if (floor > 1) await wsBuildUpperAhead(floor);
      if (floor > 1) workshopShowFloor(floor, true);
      tripMood(`Taking the freight elevator to floor ${floor}`, floor > from ? `Up to floor ${floor}!` : null);
      await tripPause(400);
      // (the engine hoist parks over the shaft on floor 2: it's only there while the platform is up there)
      if (wsModels.hoist) wsModels.hoist.visible = false;
      await wsRideLift(floor, [y => { if (indoorTrip.pos) indoorTrip.pos.y = y; }]);
      workshopTrip.floor = floor;
      if (floor === 2 && wsModels.hoist) wsModels.hoist.visible = true;
      await tripPause(1000);   // (the landing gate slides open)
      const off = { x: WS_LIFT.x - WS_LIFT.w / 2 - 0.6, z: wsLiftGateZ(floor) };
      await tripWalk([siteToWorld(site, onLift.x, off.z, wsFloorY(floor)), siteToWorld(site, off.x, off.z, wsFloorY(floor))]);
      const vf = typeof shopVisitActive === 'function' && shopVisitActive() && typeof shopVisit !== 'undefined' ? shopVisit.floor : null;
      [2, 3].forEach(f => { if (f !== floor && f !== vf) workshopShowFloor(f, false); });
      return off;
    }

// Which decks show: the floor he is on and those below; the ones above him are hidden so you can see in
function wsSetDecksFor(floor) {
      wsSetDeck(floor >= 2 ? 1 : 0.1);
      wsDeck3Meshes.forEach(m => { m.material.opacity = 1; m.visible = floor >= 3; });
      // The machines on the floors above have no deck under them now: they aren't shown either
      wsViewFloor = floor;
      if (wsFloor2) wsFloor2.visible = floor >= 2;
      if (wsFloor3) wsFloor3.visible = floor >= 3;
      wsViewCullAt = 0;
    }

// Him in the driver's seat of a vehicle he is moving inside (not the outdoor riding code)
function wsSeatKelo(mesh) {
      const seat = mesh.userData.seat || { x: 0, y: 1, z: 0 };
      const a = mesh.rotation.y;
      const drop = keloSitPose(typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3, 1.3);
      indoorTrip.pos.x = mesh.position.x + Math.cos(a) * seat.x + Math.sin(a) * seat.z;
      indoorTrip.pos.z = mesh.position.z - Math.sin(a) * seat.x + Math.cos(a) * seat.z;
      indoorTrip.pos.y = mesh.position.y + seat.y - drop;
      indoorTrip.rotY = a + Math.PI / 2;
    }

function wsDrivePose() {
      keloSitPose(typeof KELO_SIT_OFFSET === 'number' ? KELO_SIT_OFFSET : 0.3, 1.3);
      // climbing in, hands on the wheel, glancing about, climbing out (js/kelo-clips.js)
      // (in here nobody told his hands where the wheel and the levers are: they hung in the air before him, BUG-760. The controls are moved first, then his hands go to them)
      const v = typeof workshopTrip !== 'undefined' && workshopTrip.vehicle, m = v && vehicleMeshes[v.id], C = m && typeof keloCabOf === 'function' ? keloCabOf(m) : null;
      if (!C || C.stand || !(C.hand.l || C.hand.r) || typeof vehicleRideStateFor !== 'function') { keloAction('drive'); return; }
      const rs = vehicleRideStateFor(m), now = performance.now(); if (wsDriving.m !== m || now > wsDriving.at) { wsDriving.m = m; wsDriving.at = rs.insideAt = now; cabControlsFrame(v, m, rs, Math.min(0.05, keloAnim.dt || 1 / 60), true); }   // (once a frame, by his own step of time)
      keloAction('drive', { wheel: keloSteeringWheelOf(m), gripL: C.hand.l, gripR: C.hand.r });
    }
const wsDriving = { m: null, at: 0 };
// He drives a vehicle indoors just now: his hands are on its wheel and levers (js/kelo-ik.js keloApplyReach)
function wsDrivesNow() { return Boolean(wsDriving.m) && performance.now() - wsDriving.at < 200; }

// Move the vehicle along local points [{x, z, ry}] (on the floor he's on), with him driving
async function wsDriveAlong(site, v, pts, ms) {
      const mesh = vehicleMeshes[v.id];
      if (!mesh) return;
      const p0 = { x: mesh.position.x - wsGroup.position.x, z: mesh.position.z - wsGroup.position.z, ry: mesh.rotation.y };
      const all = [p0, ...pts.map(p => ({ ...p }))];
      // each heading the short way round from the one before
      for (let i = 1; i < all.length; i++) {
        let d = all[i].ry - all[i - 1].ry;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        all[i].ry = all[i - 1].ry + d;
      }
      indoorTrip.pose = () => wsDrivePose();
      const route = wsDoorRouteSet(mesh, all.map(p => ({ x: wsGroup.position.x + p.x, z: wsGroup.position.z + p.z })));
      await wsDoorDriveWait(route);
      await wsAnimate(ms, k => {
        const f = k * (all.length - 1), i = Math.min(all.length - 2, Math.floor(f)), u = f - i;
        const e = all.length === 2 ? u * u * (3 - 2 * u) : u;
        const a = all[i], b = all[i + 1];
        mesh.position.x = wsGroup.position.x + a.x + (b.x - a.x) * e;
        mesh.position.z = wsGroup.position.z + a.z + (b.z - a.z) * e;
        mesh.position.y = wsGroup.position.y + WS_F1 + workshopTrip.liftY;
        mesh.rotation.y = a.ry + (b.ry - a.ry) * e;
        workshopTrip.vehicleAt = { x: mesh.position.x - wsGroup.position.x, z: mesh.position.z - wsGroup.position.z };
        wsHoldVehicle(mesh);
        wsSeatKelo(mesh);
        wsTowTrailer(mesh);
      }, wsDoorDriveGate(mesh)).finally(() => wsDoorRouteEnd(route));
    }

// A trailer on the hitch follows the truck: its axle is dragged towards the ball, so it swings
// wide through the turns the way a real one does
function wsTowTrailer(truck) {
      const tr = workshopTrip.trailer;
      if (!tr || !tr.mesh) return;
      const ry = truck.rotation.y, fx = Math.cos(ry), fz = -Math.sin(ry);
      const hitch = { x: truck.position.x - fx * tr.hitchBack, z: truck.position.z - fz * tr.hitchBack };
      if (!tr.axle) tr.axle = { x: hitch.x - fx * tr.len, z: hitch.z - fz * tr.len };
      const dx = hitch.x - tr.axle.x, dz = hitch.z - tr.axle.z, d = Math.hypot(dx, dz) || 1;
      tr.axle = { x: hitch.x - dx / d * tr.len, z: hitch.z - dz / d * tr.len };
      const heading = Math.atan2(-(hitch.z - tr.axle.z), hitch.x - tr.axle.x);
      tr.mesh.rotation.y = heading + (tr.flip ? Math.PI : 0);
      tr.mesh.position.set((hitch.x + tr.axle.x) / 2 - Math.cos(heading) * tr.centreBack, truck.position.y, (hitch.z + tr.axle.z) / 2 + Math.sin(heading) * tr.centreBack);
    }

// Hitch a trailer model on behind the vehicle for a drive (the game has no hitched trailers of its own)
function wsHitchTrailer(v, name = 'A utility trailer') {
      const truck = vehicleMeshes[v.id];
      if (!truck || typeof buildItemModel3D !== 'function') return null;
      const m = buildItemModel3D(name, { label: false });
      if (m.userData.mini) m.userData.mini.scale.setScalar(1);
      m.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(m), size = new THREE.Vector3();
      box.getSize(size);
      const tb = new THREE.Box3().setFromObject(truck), ts = new THREE.Vector3();
      tb.getSize(ts);
      const truckLen = Math.max(ts.x, ts.z);
      m.userData.isWorkshop = true;
      m.userData.vsVehicle = true;   // (it goes with the truck: nothing that stands in the truck's way)
      scene.add(m);
      workshopTrip.trailer = { mesh: m, hitchBack: truckLen / 2 + 0.2, len: size.x, centreBack: 0, axle: null, flip: false, size: { x: size.x, y: size.y, z: size.z } };
      wsTowTrailer(truck);
      return workshopTrip.trailer;
    }

function wsUnhitchTrailer() {
      const tr = workshopTrip.trailer;
      if (tr && tr.mesh && tr.mesh.parent) tr.mesh.parent.remove(tr.mesh);
      workshopTrip.trailer = null;
    }

// The drive-through: in at the hangar door, up the hangar's lane, through door 5 into the north
// wing, along the forklift aisle, through door 4 into the shop, down the east aisle over the car
// elevator and out of door 1 onto the lane. (With { trailer: true } the pickup tows its trailer.)
// window.__wsHold = 'drive' holds at each named point for a picture.
async function wsDriveThrough(site, v, opts = {}) {
      const mesh = vehicleMeshes[v.id];
      if (!mesh) return;
      const S = WORKSHOP_SITE, H = WORKSHOP_HANGAR;
      const lane = WORKSHOP_HANGAR_BAYS.find(b => b.key === 'lane');
      const lx = H.x + lane.x - S.x, doorZ = H.z + H.d / 2 - S.z;
      // (the drive-through's line through door 4: the freight elevator's, x 5.85)
      const az = WS_WING.aisleZ, wx0 = WS_WING.x - WS_WING.w / 2, sd = { ...WS_WING.doors.shop, x: WS_LIFT.x };
      const N = Math.PI / 2, E = 0, Sth = -Math.PI / 2;
      const nm = String(v.name).replace(/^(an?|the)\s+/i, '');
      if (opts.trailer) wsHitchTrailer(v);
      const hold = async name => {
        if (window.__wsHold && /drive/i.test(window.__wsHold)) {
          window.__wsHeld = `drive ${name}`;
          const t0 = Date.now();
          while (window.__wsHold && /drive/i.test(window.__wsHold) && window.__wsHeld === `drive ${name}` && Date.now() - t0 < 600000) await tripPause(50);
          window.__wsHeld = null;
        }
      };
      // (the turn into door 4 cuts 0.9 short of the elevator's line: from 0.6 the forklift's fork tips caught the
      // door's east jamb, measured on its drawn model in 2026-12-16's walk-through of every door)
      const legs = [
        { mood: `Drive-through: the ${nm} in at the hangar door`, say: 'Big door up. Nice and slow past the build bays.', ms: 5000, name: 'hangar',
          pts: [{ x: lx, z: doorZ + 1.0, ry: N }, { x: lx, z: az + 2.6, ry: N }] },
        { mood: `Drive-through: turning the ${nm} into the north wing`, say: 'Door 5. Swing wide so the trailer clears.', ms: 3500, name: 'wing',
          pts: [{ x: lx + 0.5, z: az + 0.6, ry: N * 0.5 }, { x: wx0 + 1.5, z: az, ry: E }] },
        { mood: `Drive-through: the ${nm} along the CNC hall aisle`, say: 'Forklift aisle. Haas mills on the left.', ms: 6000, name: 'aisle',
          pts: [{ x: sd.x - 2.6, z: az, ry: E }] },
        { mood: `Drive-through: the ${nm} through door 4 into the shop`, say: 'Into the shop and over the freight elevator.', ms: 6500, name: 'shop',
          pts: [{ x: sd.x - 0.9, z: az + 1.2, ry: -N * 0.5 }, { x: sd.x, z: -S.d / 2 + 1.5, ry: Sth }, { x: sd.x, z: WS_LIFT.z, ry: Sth }] },
        { mood: `Drive-through: the ${nm} out of door 1`, say: 'Out onto the lane. Straight through, no reversing.', ms: 5500, name: 'out',
          pts: [{ x: WS_DOORS.vehicle.x, z: S.d / 2 + 1.5, ry: Sth }, { x: WS_DOORS.vehicle.x, z: S.d / 2 + 4.2, ry: Sth }] }
      ];
      wsUpdateLift(0);
      for (const leg of legs) {
        tripMood(leg.mood, leg.say);
        await wsDriveAlong(site, v, leg.pts, leg.ms);
        await hold(leg.name);
      }
      wsUnhitchTrailer();
      const end = legs[legs.length - 1].pts.slice(-1)[0];
      v.x = S.x + end.x; v.z = S.z + end.z; v.rotY = end.ry;
      workshopTrip.vehicleHome = { x: v.x, z: v.z, rotY: v.rotY };
      const out = typeof boardingSpot === 'function' ? boardingSpot(v) : { x: v.x - 2, z: v.z };
      workshopTrip.vehicleOut = out;
      indoorTrip.pose = null;
      indoorTrip.pos = { x: out.x, y: getIslandGroundHeight(out.x, out.z), z: out.z };
      if (typeof gainSkill === 'function') gainSkill('ws-drivethrough', 'Driving through the Workshop', 1);
    }

// While a vehicle is inside, its pose is kept here: if anything re-places the parked vehicles
// (renderVehicles3D), it is put straight back where it is in the Workshop
function wsHoldVehicle(mesh) {
      workshopTrip.vehPose = { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, ry: mesh.rotation.y };
    }

if (typeof renderVehicles3D === 'function') {
  const baseRenderVehicles3D = renderVehicles3D;
  renderVehicles3D = function () {
    baseRenderVehicles3D();
    const v = workshopTrip.active && workshopTrip.vehicle, p = workshopTrip.vehPose;
    const mesh = v && typeof vehicleMeshes !== 'undefined' && vehicleMeshes[v.id];
    if (mesh && p) { mesh.position.set(p.x, p.y, p.z); mesh.rotation.y = p.ry; }
  };
}

// A ride with a vehicle aboard between any floors (e.g. [3, 2, 1]): on at floor 1, stop at each
// landing, and off again at floor 1. (window.__wsHold = 'landing' holds each stop for a picture.)
// (atLanding(site, floor): what is done there, the truck on the platform. goHome(site): down again and backed out of
// door 1, it drives on to where it stays, him in the seat)
async function wsVehicleTour(site, v, floors, atLanding = null, goHome = null) {
      const mesh = vehicleMeshes[v.id];
      if (!mesh) return;
      const nm = String(v.name).replace(/^(an?|the)\s+/i, '');
      const ry = Math.PI / 2;
      // (no floors: he only gets in, in front of door 1, and drives it home: js/liftpallets.js liftEmptyDown)
      if (floors.length) tripMood(`Driving the ${nm} onto the freight elevator`);
      await wsDriveAlong(site, v, [{ x: WS_DOORS.vehicle.x, z: WORKSHOP_SITE.d / 2 + 4.2, ry }], 2000);
      if (floors.length) await wsDriveAlong(site, v, [{ x: WS_DOORS.vehicle.x, z: WORKSHOP_SITE.d / 2 + 1.5, ry }, { x: WS_LIFT.x, z: WS_LIFT.z, ry }], 3800);
      for (const f of floors) {
        if (f > 1) await wsBuildUpperAhead(f);
        if (f > 1) workshopShowFloor(f, true);
        tripMood(`Freight elevator: riding to floor ${f} with the ${nm}`);
        await wsRideLift(f, [y => { mesh.position.y = y; wsHoldVehicle(mesh); wsSeatKelo(mesh); }]);
        workshopTrip.floor = f;
        tripMood(`Freight elevator: at the floor ${f} landing`, `Floor ${f}. Doors open.`);
        if (window.__wsHold && /landing/i.test(window.__wsHold)) {
          window.__wsHeld = `landing ${f}`;
          const t0 = Date.now();
          while (window.__wsHold && /landing/i.test(window.__wsHold) && window.__wsHeld === `landing ${f}` && Date.now() - t0 < 600000) await tripPause(50);
          window.__wsHeld = null;
        } else await tripPause(atLanding ? 1000 : 2500);
        if (atLanding) await atLanding(site, f);
        const vf = typeof shopVisitActive === 'function' && shopVisitActive() && typeof shopVisit !== 'undefined' ? shopVisit.floor : null;
        [2, 3].forEach(k => { if (k !== f && k !== vf) workshopShowFloor(k, false); });
      }
      if (workshopTrip.floor !== 1) await wsRideLift(1, [y => { mesh.position.y = y; wsHoldVehicle(mesh); wsSeatKelo(mesh); }]);
      workshopTrip.floor = 1;
      wsSetDecksFor(1);
      const lane = { x: WS_DOORS.vehicle.x, z: WORKSHOP_SITE.d / 2 + 4.2 };
      if (floors.length) await wsDriveAlong(site, v, [{ x: lane.x, z: WORKSHOP_SITE.d / 2 + 1.0, ry }, { x: lane.x, z: lane.z, ry }], 3800);
      if (goHome) await goHome(site);
      // (it stays where he drove it to: it was put back at once where he had fetched it)
      v.x = mesh.position.x; v.z = mesh.position.z; v.rotY = mesh.rotation.y;
      const out = typeof boardingSpot === 'function' ? boardingSpot(v) : { x: v.x - 2, z: v.z };
      workshopTrip.vehicleOut = out;
      indoorTrip.pose = null;
      indoorTrip.pos = { x: out.x, y: workshopAreaAt(out.x, out.z) ? wsGroup.position.y + WS_F1 : getIslandGroundHeight(out.x, out.z), z: out.z };
    }

// What a machine's act(ctx) gets: its model, the world point of the machine, ways to pose and wait
function wsContext(site, def, model, stop) {
      const floorY = wsFloorY(workshopTrip.floor);
      return {
        site, def, model, stop,
        world: (lx, lz, ly = 0) => siteToWorld(site, lx, lz, floorY + ly),
        say: (title, speech) => tripMood(title, speech),
        wait: ms => tripPause(ms),
        animate: (ms, fn) => wsAnimate(ms, fn),
        face: (lx, lz) => tripFace(siteToWorld(site, lx, lz, 0)),
        // Hands on the controls (or reaching to a height above the floor)
        reach: h => { indoorTrip.pose = () => reachPose(h); },
        work: () => { indoorTrip.pose = wsWorkPose; },
        idle: () => { indoorTrip.pose = null; indoorTrip.crouchTarget = 0; },
        walk: async (lx, lz) => {
          const cur = { x: indoorTrip.pos.x - wsGroup.position.x, z: indoorTrip.pos.z - wsGroup.position.z };
          await wsWalkTo(site, cur, { x: lx, z: lz });
        },
        floor: workshopTrip.floor
      };
    }

// Where his hands go on a machine while he works it (wsWorkPose): the face of its box nearest his
// chest, at working height, the two hands side by side and pressing in turn. Only while the work pose
// is on (not while he reaches up, walks round it or waits).
function wsControlReach(model) {
      if (!model) return null;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      if (box.isEmpty()) return null;
      const l = new THREE.Vector3(), r = new THREE.Vector3();
      return () => {
        if (!indoorTrip.active || !indoorTrip.pos || indoorTrip.pose !== wsWorkPose) return null;
        const p = indoorTrip.pos, f = indoorTrip.rotY, fx = Math.sin(f), fz = Math.cos(f);
        const y = Math.max(box.min.y + 0.15, Math.min(box.max.y - 0.05, p.y + 1.15));
        if (y < p.y + 0.6 || y > p.y + 1.75) return null;
        const cx = Math.max(box.min.x, Math.min(box.max.x, p.x + fx * 0.3)), cz = Math.max(box.min.z, Math.min(box.max.z, p.z + fz * 0.3));
        if (Math.hypot(cx - p.x, cz - p.z) > 1.1) return null;   // out of reach from where he stands
        const t = keloAnim.lastT || 0, side = 0.13;
        const tapL = 0.03 * Math.max(0, Math.sin(t * 6)), tapR = 0.03 * Math.max(0, -Math.sin(t * 6));
        l.set(cx - fz * side + fx * tapL, y, cz + fx * side + fz * tapL);
        r.set(cx + fz * side + fx * tapR, y, cz - fx * side + fz * tapR);
        return { l, r };
      };
    }

// Busy hands at a control panel or bench
function wsWorkPose(t) {
      // press the controls, step back and check, wait with arms folded (js/kelo-clips.js); his hands
      // go to the controls by wsControlReach while the clip has them there
      keloAction('machine');
    }

function workshopSummaryForAI() {
      const lift = (state.vehicles || []).find(v => /forklift/i.test(v.name || v.type || ''));
      const liftNote = lift ? `; your electric forklift is at ${Math.round(typeof forkliftCharge === 'function' ? forkliftCharge(lift) : 80)}% charge` : '; no forklift yet';
      return 'a big Workshop east of your helipad. '
        + 'Floor 1: 3D printers of every type, CNC routers and mills, welding and a work bench. '
        + 'North wing: the CNC hall with the Haas mills and pallet racking. '
        + 'Hangar & Assembly: two build bays and vehicle parking with a bridge crane. '
        + 'Floor 2 (freight elevator or stairs): the electronics line. '
        + 'Floor 3: a glass blowing studio. '
        + 'North building, floor 3: the woodshop and the AltMill router'
        + liftNote;
    }

// Saved inside the Workshop, the north building or the garage hall, by an older save or while he worked in the wing or the
// hangar: he starts at the staff door, or his next walk outdoors would put him out through the wall in one frame. (The big
// hangar has no trip of its own: he walks in and out of it as outdoors.) Something parked at the door: he starts beside it
function workshopDoorsOutside() {
      const S = WORKSHOP_SITE, front = (B, x) => ({ x: B.x + x, z: B.z + B.d / 2 + 1.6 }), box = B => p => Math.abs(p.x - B.x) < B.w / 2 && Math.abs(p.z - B.z) < B.d / 2;
      return [
        { inside: p => Boolean(workshopAreaAt(p.x, p.z)), out: { x: S.x + WS_DOORS.person.x, z: S.z + S.d / 2 + 1.85 } },
        { inside: box(NORTH_BUILDING), out: front(NORTH_BUILDING, NORTH_BUILDING.doors.south.x) },
        ...(typeof GARAGE_HALL !== 'undefined' ? [{ inside: box(GARAGE_HALL), out: front(GARAGE_HALL, GARAGE_HALL_BAYS[3].x) }] : [])
      ];
    }
function workshopDoorSpotFree(p) {
      if (typeof obstacleClearAt === 'function' && !obstacleClearAt(p.x, p.z, KELO_RADIUS + 0.05)) return false;
      const B = new THREE.Box3();
      return !(state.vehicles || []).some(v => {
        const m = Math.hypot(v.x - p.x, v.z - p.z) < 14 && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[v.id] : null;
        if (!m) return Math.hypot(v.x - p.x, v.z - p.z) < 1.5;
        m.updateMatrixWorld(true); B.setFromObject(m);
        return p.x > B.min.x - 0.6 && p.x < B.max.x + 0.6 && p.z > B.min.z - 0.6 && p.z < B.max.z + 0.6;
      });
    }
function workshopAfterLoad() {
      const p = state.botPos;
      if (!p || state.riding) return false;
      const doors = workshopDoorsOutside(), at = doors.find(d => d.inside(p) || Math.hypot(d.out.x - p.x, d.out.z - p.z) < 0.1);
      if (!at) return false;
      let out = at.out;
      // (rings round the door's spot, never back inside)
      for (let r = 0.8; !workshopDoorSpotFree(out) && r <= 16; r += 0.8) for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2, q = { x: at.out.x + Math.sin(a) * r, z: at.out.z + Math.cos(a) * r };
        if (!doors.some(d => d.inside(q)) && workshopDoorSpotFree(q)) { out = q; break; }
      }
      if (out === at.out && !at.inside(p)) return false;   // (he stands there already)
      state.botPos = { x: out.x, z: out.z };
      state.targetPos = { x: out.x, z: out.z };
      if (typeof getIslandGroundHeight === 'function') state.botAltitudeY = getIslandGroundHeight(out.x, out.z);
      return true;
    }

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => { try { workshopAfterLoad(); } catch (e) { console.warn('workshop after load', e); } }, 0);
  // After the scene, the scenery and the vehicles are built
  const run = () => { try { buildWorkshop3D(); } catch (e) { console.warn('workshop build', e); } };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 500 });
  else setTimeout(run, 80);
});

// --- Doors that open and close -------------------------------------------------------------------------
// Jeremiah: "make sure the garage door, hanger doors, and regular doors open and close" and "The Bay doors and
// garage doors open via sensor". Every roll-up door of the Workshop, its wing, the hangar and the north
// buildings hangs closed to the floor and opens on the motion sensor over it (a small box above the coil box
// on each side, its lens green while it sees something): Kelo, on foot or riding, or any vehicle (the forklift
// too) moving toward the door within its reach, or anything standing in the doorway (the safety beam: a door
// never comes down on what is under it). It closes WS_DOOR.hold ms after the last thing it saw. A man-door
// opens when Kelo comes to its handle (the lever turns, his hands go to it when he is standing) and closes
// behind him. Doors are not saved: every door is closed when the game starts, and opens for whatever comes.
// Speeds: a high-speed roll-up door at 2 m/s (3.2 units/s; such doors run 1.5-2.5 m/s), a man-door 1.0 s to
// swing open to 86 degrees. While Kelo is inside the hangar, its outside doors on the camera's side are see-through, like the
// Workshop's front wall (wsSetFrontFade) and the north buildings' walls (wnFade), so a shut door never hides him.
// The safety beam sees what is within WS_DOOR.beam of the door's line (a vehicle by its drawn footprint, so one
// parked nose-out in front of a door lets it close); something that has stood still for WS_DOOR.moved is in the
// doorway only when it reaches WS_DOOR.beamStill of the line (the leaf hangs 0.075 at most from it): a vehicle or
// Kelo stopped in front of a door, clear of its leaf, no longer holds it open (2026-12-21: before, anything still
// within 0.5 held a door open for good). A walk or a drive also opens the roll-up doors on the next
// stretch of its route as it sets off (wsDoorLookAhead), and Kelo stops short of a door still rolling up, as a
// drive waits to set off, until it is high enough (at most WS_DOOR.waitMax): a door that starts next to him
// can't be up in time otherwise (found by walking him and the vehicles through every door, 2026-12-16).
const WS_DOOR_LIST = [];
const WS_DOOR = { roll: 3.2, swingS: 1.0, swing: 1.5, hold: 3000, senseMs: 100, moved: 1500, beam: 0.5, beamStill: 0.15, manOut: 3.4, manIn: 2.0, manStand: 1.9, aheadWalk: 5, leadWalk: 1.9, aheadDrive: 9, waitWalk: 1.0, waitDrive: 6, waitMax: 4000, keloTop: 3.3, headroom: 0.15 };
const WS_DOOR_LENS = { off: null, on: null };
const _wsdA = new THREE.Vector3(), _wsdB = new THREE.Vector3(), _wsdC = new THREE.Vector3();
const wsDoorClock = { last: 0, scanAt: 0, hooked: false, wayAt: -1e9 };   // (wayAt: when he last had a way of his own to walk)

function wsDoorLensMats() {
      if (!WS_DOOR_LENS.off) {
        WS_DOOR_LENS.off = new THREE.MeshStandardMaterial({ color: 0x3f0d0d, emissive: 0xdc2626, emissiveIntensity: 0.35, roughness: 0.3 });
        WS_DOOR_LENS.on = new THREE.MeshStandardMaterial({ color: 0x0d3f1a, emissive: 0x22c55e, emissiveIntensity: 1.6, roughness: 0.3 });
      }
      return WS_DOOR_LENS;
    }

// The slatted curtain of a roll-up door, hung from its coil box at (x, top, z) of parent, w wide along 'x' or 'z'.
// Its top stays put and its bottom edge moves (wsDoorDrop), the slats redrawn at their real size, not stretched.
function wsRollCurtain(parent, mat, w, top, x, z, along) {
      const geo = new THREE.BoxGeometry(along === 'x' ? w : 0.05, 1, along === 'x' ? 0.05 : w);
      geo.translate(0, -0.5, 0);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, top, z);
      m.castShadow = true;
      m.receiveShadow = true;
      const p = geo.attributes.position, low = [];
      for (let i = 0; i < p.count; i++) if (p.getY(i) < -0.5) low.push(i);
      m.userData.wsLow = low;
      m.userData.wsKeep = true;
      wsDoorDrop(m, top - 0.02);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();   // (at its closed size: never culled while it hangs to the floor)
      parent.add(m);
      return m;
    }

function wsDoorDrop(m, drop) {
      const p = m.geometry.attributes.position, low = m.userData.wsLow;
      for (let i = 0; i < low.length; i++) p.setY(low[i], -drop);
      p.needsUpdate = true;
      m.geometry.userData.worldUVs = null;
      wsUV(m.geometry, 1.2);
      m.userData.wsDrop = drop;
    }

// The motion sensor over a door: a dark box with its lens, on a face of the coil box at (x, y, z) of parent, facing
// +1 or -1 across the wall. Returns the lens (its material shows what the sensor sees).
function wsDoorSensor(parent, x, y, z, along, side) {
      const L = wsDoorLensMats(), n = side * 0.08, f = side * 0.17;
      const box = mmBox(parent, along === 'x' ? 0.34 : 0.16, 0.16, along === 'x' ? 0.16 : 0.34, 'dark', along === 'x' ? x : x + n, y, along === 'x' ? z + n : z);
      const lens = mmBox(parent, along === 'x' ? 0.18 : 0.03, 0.07, along === 'x' ? 0.03 : 0.18, L.off, along === 'x' ? x : x + f, y + 0.045, along === 'x' ? z + f : z);
      box.userData.wsKeep = true;
      lens.userData.wsKeep = true;
      return lens;
    }

// A steel man-door in a wall along x, hinged at its -x jamb, opening outward (out: +1 when outside is +z).
// Returns its leaf (closed at rotation 0) and its two levers. The leaf's materials are its own (they fade with
// the wall it is in).
function wsManDoorLeaf(parent, w, h, out, trimMat, glassMat) {
      const leaf = mmGroup(parent, -w / 2, 0, 0.0);
      mmBox(leaf, w * 0.95, h - 0.05, 0.06, trimMat, w / 2, 0, 0);
      mmBox(leaf, w * 0.4, 0.8, 0.07, glassMat, w / 2, 1.7, 0);
      const levers = [-1, 1].map(s => {
        // a lever handle 1.0 m (1.6 units) up, 0.12 units in from the latch edge, on each face
        const piv = mmGroup(leaf, w * 0.95 - 0.12, 1.6, s * 0.06);
        mmBox(piv, 0.06, 0.06, 0.06, 'steel', 0, -0.03, 0);
        mmBox(piv, 0.2, 0.035, 0.035, 'steel', -0.1, -0.0175, s * 0.04);
        return piv;
      });
      leaf.traverse(o => { o.userData.wsKeep = true; });
      leaf.userData.wsOut = out;
      return { leaf, levers };
    }

// Register a door. o: { name, kind: 'roll' | 'man', host (the group its numbers are in), part (the curtain mesh
// or the man-door leaf), levers, along ('x' or 'z': the wall's direction), c (the door's centre along the wall),
// p (the wall's line across), out (+1/-1: the outside's side of p), w, h, top (curtain top), show (how much of
// the curtain hangs below the coil box when open), reach (how far out the sensor sees), lenses, fade (materials
// to make see-through), room ([x0, x1, z0, z1] in host terms: the building the fade is for) }
function wsDoorAdd(o) {
      const d = Object.assign({ open: 0, want: 0, seenAt: -1e9, lit: false, faded: false, show: 0.08, reach: 7, lenses: [], fade: [], levers: [] }, o);
      if (d.kind === 'roll') d.travel = Math.max(0.1, (d.top - 0.02) - d.show);
      WS_DOOR_LIST.push(d);
      if (d.part && d.part.userData) d.part.userData.solidDoor = true;   // (js/solid.js: shut it stops him, his way is planned through it)
      if (d.kind === 'roll' && d.part && d.part.userData) d.part.userData.opensForVehicles = true;   // (js/vehiclesolid.js: it waits for it as the curtain hangs at that moment, it is no wall)
      if (!wsDoorClock.hooked && typeof keloEveryFrame === 'function') {
        wsDoorClock.hooked = true;
        keloEveryFrame(now => wsDoorTick(now));
      }
      return d;
    }

function wsDoorFind(name) {
      for (let i = 0; i < WS_DOOR_LIST.length; i++) if (WS_DOOR_LIST[i].name === name) return WS_DOOR_LIST[i];
      return null;
    }

// How far up the curtain's bottom edge is (host units above the door's sill)
function wsDoorClearHeight(d) {
      return d.kind === 'roll' ? d.top - (d.part.userData.wsDrop || 0) : (d.open > 0.95 ? d.h : 0);
    }

// (while the sensors look, every body at every door, no building moves: each one's way from the world to itself is worked out once a
// round. It was done for every pair, several hundred times, a quarter of a millisecond of every frame)
const wsDoorRound = { on: false, n: 0, hosts: new WeakMap() };
// Where something is relative to a door: its host-frame position into o (along: from the door's centre along
// the wall; across: from the wall's line, positive outside; y: above the sill)
function wsDoorLocal(d, world, o) {
      _wsdC.copy(world);
      if (wsDoorRound.on) {
        let H = wsDoorRound.hosts.get(d.host);
        if (!H) wsDoorRound.hosts.set(d.host, H = { inv: new THREE.Matrix4(), n: -1 });
        if (H.n !== wsDoorRound.n) { H.n = wsDoorRound.n; d.host.updateWorldMatrix(true, false); H.inv.copy(d.host.matrixWorld).invert(); }
        _wsdC.applyMatrix4(H.inv);
      } else d.host.worldToLocal(_wsdC);
      const a = d.along === 'x' ? _wsdC.x : _wsdC.z, n = d.along === 'x' ? _wsdC.z : _wsdC.x;
      o.along = a - d.c;
      o.across = (n - d.p) * d.out;
      o.y = _wsdC.y - (d.y0 || 0);
      o.lx = _wsdC.x; o.lz = _wsdC.z;
      return o;
    }

// A vehicle's footprint for the sensor, in its own frame: its drawn parts only (not its ground shadow or its
// headlight cone, which reach well past it, nor anything hidden), measured once
function wsDoorBodyBox(m) {
      if (!m.userData.wsDoorBox) {
        m.updateWorldMatrix(true, true);
        const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), b = new THREE.Box3(), part = new THREE.Box3(), mx = new THREE.Matrix4();
        m.traverse(c => {
          if (!c.isMesh || !c.geometry || c === m.userData.contactShadow || c === m.userData.headBeam) return;
          for (let q = c; q && q !== m; q = q.parent) if (q.visible === false) return;
          const mat = Array.isArray(c.material) ? c.material[0] : c.material;
          if (mat && mat.transparent && mat.opacity < 0.05) return;
          if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
          b.union(part.copy(c.geometry.boundingBox).applyMatrix4(mx.multiplyMatrices(inv, c.matrixWorld)));
        });
        const ok = Number.isFinite(b.min.x);
        m.userData.wsDoorBox = ok ? { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, half: Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), top: b.max.y }
          : { x0: -1, x1: 1, z0: -1, z1: 1, half: 1, top: 2 };
      }
      return m.userData.wsDoorBox;
    }

// --- The door's collider ---------------------------------------------------------------------------------
// A closed or partly open door blocks its opening: its leaf (the roll-up curtain, or the man-door's leaf where it
// has swung to) is solid, measured from the leaf's drawn parts, from the sill up to the door's top. The opening is
// free only once the door is fully open (d.open 1), and the leaf blocks again as soon as it starts to close (the
// safety beam keeps it from closing while anything is in the doorway, wsDoorBeamSees). Routes are planned as
// before, through the openings (the doors open for whatever comes); the movers stop at a shut leaf and wait for
// it to open: Kelo's walks (wsDoorWalkBlocked, wsDoorKeloStepBlocked) and the drives (wsAnimate's door gate).
// Something already against a leaf may always move away from it (never stuck in a door).
const WS_DOOR_KELO_R = 0.4;   // Kelo's half-width for the doors, as the sensors take him
const _wsdColV = new THREE.Vector3();
const _wsdFootQ = [{ x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }];
// The leaf's box in its own frame (its drawn meshes, measured once)
function wsDoorLeafLocal(d) {
      if (d.colLocal) return d.colLocal;
      const part = d.part, b = new THREE.Box3(), q = new THREE.Box3(), inv = new THREE.Matrix4(), mx = new THREE.Matrix4();
      part.updateWorldMatrix(true, true);
      inv.copy(part.matrixWorld).invert();
      part.traverse(c => {
        if (!c.isMesh || !c.geometry) return;
        if (!c.geometry.boundingBox) c.geometry.computeBoundingBox();
        b.union(q.copy(c.geometry.boundingBox).applyMatrix4(mx.multiplyMatrices(inv, c.matrixWorld)));
      });
      d.colLocal = b.isEmpty() ? null : b;
      return d.colLocal;
    }
// The shut leaf's collider: { q: its four corners on the ground (world x/z), y0, y1 }, or null once fully open
function wsDoorCollider(d) {
      if (!(d.open < 1)) return null;
      if (d.col && d.colAt === d.open) return d.col;
      const L = wsDoorLeafLocal(d);
      if (!L) return null;
      d.part.updateWorldMatrix(true, false);
      const ym = (L.min.y + L.max.y) / 2, q = [];
      for (let i = 0; i < 4; i++) {
        _wsdColV.set(i === 1 || i === 2 ? L.max.x : L.min.x, ym, i >= 2 ? L.max.z : L.min.z).applyMatrix4(d.part.matrixWorld);
        q.push({ x: _wsdColV.x, z: _wsdColV.z });
      }
      _wsdColV.set(0, d.y0 || 0, 0);
      d.host.localToWorld(_wsdColV);
      const sill = _wsdColV.y;
      d.col = { q, y0: sill - 0.3, y1: sill + Math.max(d.h, d.top || 0) };
      // A man-door swings out: on its outside, Kelo keeps out of its leaf's arc (hinge to latch edge) until it is
      // fully open, so it never swings onto him
      if (d.kind === 'man') {
        _wsdColV.set(0, 0, 0).applyMatrix4(d.part.matrixWorld);
        d.col.hinge = { x: _wsdColV.x, z: _wsdColV.z };
        d.col.reach = Math.max(L.max.x, -L.min.x);
      }
      d.colAt = d.open;
      return d.col;
    }
// Separating-axis test of two convex quads (corners in order)
function wsDoorQuadsMeet(a, b) {
      for (const P of [a, b]) for (let i = 0; i < 4; i++) {
        const p = P[i], n = P[(i + 1) % 4], ax = -(n.z - p.z), az = n.x - p.x;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (let j = 0; j < 4; j++) {
          const s = a[j].x * ax + a[j].z * az, t = b[j].x * ax + b[j].z * az;
          if (s < a0) a0 = s; if (s > a1) a1 = s;
          if (t < b0) b0 = t; if (t > b1) b1 = t;
        }
        if (a1 <= b0 || b1 <= a0) return false;
      }
      return true;
    }
// Distance from (x, z) to a convex quad (0 inside it)
function wsDoorQuadDist(q, x, z) {
      let inside = true, best = Infinity, sgn = 0;
      for (let i = 0; i < 4; i++) {
        const a = q[i], b = q[(i + 1) % 4], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz;
        const cr = vx * (z - a.z) - vz * (x - a.x);
        if (cr !== 0) { const s = cr > 0 ? 1 : -1; if (!sgn) sgn = s; else if (s !== sgn) inside = false; }
        const u = L2 > 1e-12 ? Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2)) : 0;
        best = Math.min(best, Math.hypot(x - a.x - vx * u, z - a.z - vz * u));
      }
      return inside ? 0 : best;
    }
// The shut door whose leaf a body would touch: Kelo as a circle (x, z, r, standing at y, h tall), or a vehicle by its
// drawn footprint (foot: four corners). Asks that door to open (whatever pushes against it is in its doorway).
function wsDoorHit(x, y, z, r, h, foot) {
      if (!WS_DOOR_LIST.length || !wsDoorClock.hooked) return null;
      for (let i = 0; i < WS_DOOR_LIST.length; i++) {
        const d = WS_DOOR_LIST[i], c = wsDoorCollider(d);
        if (!c || y > c.y1 || y + h < c.y0) continue;
        let hit = foot ? wsDoorQuadsMeet(foot, c.q) : wsDoorQuadDist(c.q, x, z) < r;
        if (!hit && !foot && c.hinge && Math.hypot(x - c.hinge.x, z - c.hinge.z) < c.reach + r) {
          _wsdColV.set(x, y, z);
          hit = wsDoorLocal(d, _wsdColV, _wsdQ).across > -r;
        }
        if (hit) {
          d.seenAt = Math.max(d.seenAt, performance.now());
          if (d.kind === 'man' && !foot) d.byKelo = true;
          return d;
        }
      }
      return null;
    }
// A vehicle's footprint, moved by (dx, dz) from where its mesh stands now, against the shut doors
function wsDoorHitVehicle(m, dx = 0, dz = 0) {
      if (!m || !WS_DOOR_LIST.length) return null;
      const box = wsDoorBodyBox(m);
      m.updateWorldMatrix(true, false);
      for (let i = 0; i < 4; i++) {
        _wsdColV.set(i === 1 || i === 2 ? box.x1 : box.x0, 0, i >= 2 ? box.z1 : box.z0);
        m.localToWorld(_wsdColV);
        _wsdFootQ[i].x = _wsdColV.x + dx; _wsdFootQ[i].z = _wsdColV.z + dz;
      }
      m.getWorldPosition(_wsdColV);
      return wsDoorHit(0, _wsdColV.y, 0, 0, box.top * (m.scale ? m.scale.y : 1), _wsdFootQ);
    }
// Kelo walking (indoorTrip): would the next move along his path take him into a shut leaf? Sampled every 0.2 so a
// long frame can't carry him through one. (Already against a leaf, he may step away from it.)
function wsDoorWalkBlocked(trip, move) {
      if (!WS_DOOR_LIST.length || !trip.path || !trip.path.length || !trip.pos || !(move > 0)) return false;
      const p = trip.pos, y = p.y || 0, H = WS_DOOR.keloTop;
      if (wsDoorHit(p.x, y, p.z, WS_DOOR_KELO_R, H)) return false;
      let ax = p.x, az = p.z, ay = y, left = Math.min(move, 6);
      for (let j = 0; j < trip.path.length && left > 0; j++) {
        const b = trip.path[j], seg = Math.hypot(b.x - ax, b.z - az);
        if (seg < 1e-6) continue;
        const go = Math.min(seg, left), n = Math.max(1, Math.ceil(go / 0.2));
        for (let s = 1; s <= n; s++) {
          const u = go * s / n / seg;
          if (wsDoorHit(ax + (b.x - ax) * u, ay + ((b.y ?? ay) - ay) * u, az + (b.z - az) * u, WS_DOOR_KELO_R, H)) return true;
        }
        left -= go;
        ax = b.x; az = b.z; ay = b.y ?? ay;
      }
      return false;
    }
// Kelo's own step (the walk outside, js/scene.js keloWalkStep), from (fx, fz) to where he is now: true when it ran
// into a shut leaf (the step is then taken back). Riding, the vehicle's footprint is what meets the door.
function wsDoorKeloStepBlocked(fx, fz) {
      if (!WS_DOOR_LIST.length || !wsDoorClock.hooked) return false;
      const p = state.botPos, y = typeof state.botAltitudeY === 'number' ? state.botAltitudeY : 0;
      const m = state.riding && typeof vehicleMeshes !== 'undefined' ? vehicleMeshes[state.riding] : null;
      if (m && m.parent) {
        // (the mesh still stands where the last frame put it, about at the step's start)
        const bx = p.x - fx, bz = p.z - fz;
        m.getWorldPosition(_wsdColV);
        const ox = fx - _wsdColV.x, oz = fz - _wsdColV.z;
        if (wsDoorHitVehicle(m, ox, oz)) return false;
        return !!wsDoorHitVehicle(m, ox + bx, oz + bz);
      }
      if (wsDoorHit(fx, y, fz, WS_DOOR_KELO_R, WS_DOOR.keloTop)) return false;
      const L = Math.hypot(p.x - fx, p.z - fz), n = Math.max(1, Math.ceil(L / 0.2));
      for (let s = 1; s <= n; s++) if (wsDoorHit(fx + (p.x - fx) * s / n, y, fz + (p.z - fz) * s / n, WS_DOOR_KELO_R, WS_DOOR.keloTop)) return true;
      return false;
    }
// A drive's door gate for wsAnimate: before each slice of the drive, whether the vehicle already touches a shut
// leaf (then it may move on, away from it); after the slice's pose, whether it newly runs into one (the pose is then
// taken back and the drive waits for the door). atBot: the vehicle follows Kelo's position (state.botPos), set on it
// later in the frame (js/vehicles.js updateVehicles), as wnDriveAlong drives it.
function wsDoorDriveGate(mesh, atBot) {
      if (!mesh) return null;
      const off = () => {
        if (!atBot) return [0, 0];
        mesh.getWorldPosition(_wsdColV);
        return [state.botPos.x - _wsdColV.x, state.botPos.z - _wsdColV.z];
      };
      let was = false;
      return {
        before() { const o = off(); was = !!wsDoorHitVehicle(mesh, o[0], o[1]); },
        blocked() { if (was) return false; const o = off(); return !!wsDoorHitVehicle(mesh, o[0], o[1]); }
      };
    }
// Run fn(k 0..1, seconds) over ms with a door gate: the drive goes on in slices of at most 50 ms (a long frame can't
// carry it through a door), and while the next slice would run into a shut leaf it stands where it is (its time
// waits) until the door has opened. alive(): false ends it early. onAnim(t0, ms): its progress, for status cards.
function wsDoorGatedAnimate(ms, fn, gate, alive, onAnim) {
      return new Promise(resolve => {
        const ran = keloClock();
        let el = 0, kPrev = 0, last = 0, done = false;
        const step = () => {
          if (done) return;
          const now = performance.now(), run = ran();   // (a slow frame counts for a tenth of a second: js/scene.js keloClock)
          let dt = Math.max(0, run - last);
          last = run;
          if (!(ms > 0)) dt = 1;
          let moved = false;
          while (!moved || dt > 0) {
            const s = Math.min(dt, 50), k = ms > 0 ? Math.min(1, (el + s) / ms) : 1;
            gate.before();
            try { fn(k, (el + s) / 1000); } catch (e) { console.warn(e); }
            if (k > kPrev && gate.blocked()) {
              try { fn(kPrev, el / 1000); } catch (e) { console.warn(e); }
              break;
            }
            el += s; kPrev = k; dt -= s; moved = true;
            if (k >= 1) break;
          }
          if (onAnim) onAnim(now - el, ms);
          if (kPrev >= 1 || (alive && !alive()) || (gate.over && gate.over())) { done = true; resolve(); return; }
          if (document.hidden) setTimeout(step, 50); else requestAnimationFrame(step);
        };
        step();
      });
    }
// The safety beam, looked at now (not at the last scan): is Kelo or any vehicle in this door's doorway?
function wsDoorBeamSees(d) {
      const now = performance.now();
      const inBeam = (obj, r, box) => {
        if (!obj || obj.visible === false || !obj.parent) return false;
        obj.updateWorldMatrix(true, false);
        obj.getWorldPosition(_wsdA);
        const s = obj.userData.wsDoorP;
        const beam = s && now - s.movedAt >= WS_DOOR.moved && Math.hypot(_wsdA.x - s.x, _wsdA.z - s.z) <= 0.02 ? WS_DOOR.beamStill : WS_DOOR.beam;
        const h = wsDoorLocal(d, _wsdA, _wsdQ);
        if (h.y < -1.5 || h.y > Math.min(d.h, 4.0)) return false;
        if (d.kind === 'man') return Math.abs(h.along) < d.w / 2 + 0.8 && Math.abs(h.across) < WS_DOOR.manStand;
        let aMin = h.along - r, aMax = h.along + r, gap = Math.max(0, Math.abs(h.across) - r);
        if (box) { const f = wsDoorFoot(d, obj, box, _wsdFoot); aMin = f.aMin; aMax = f.aMax; gap = f.gap; }
        return aMax > -d.w / 2 && aMin < d.w / 2 && gap < beam;
      };
      if (typeof keloGroup !== 'undefined' && inBeam(keloGroup, WS_DOOR_KELO_R, null)) return true;
      if (d.kind === 'man' || typeof vehicleMeshes === 'undefined') return false;
      for (const id in vehicleMeshes) { const m = vehicleMeshes[id]; if (m && inBeam(m, 0, wsDoorBodyBox(m))) return true; }
      return false;
    }

const _wsdHere = { along: 0, across: 0, y: 0, lx: 0, lz: 0 }, _wsdThen = { along: 0, across: 0, y: 0, lx: 0, lz: 0 }, _wsdQ = { along: 0, across: 0, y: 0, lx: 0, lz: 0 };
const _wsdD = new THREE.Vector3();
const _wsdFoot = { aMin: 0, aMax: 0, gap: 0 };
// Where a vehicle's footprint stands against a door: how far along the opening it reaches, and the gap between
// it and the door's line (0 when it is across it)
function wsDoorFoot(d, m, box, o) {
      let aMin = Infinity, aMax = -Infinity, cMin = Infinity, cMax = -Infinity;
      for (let q = 0; q < 4; q++) {
        _wsdD.set(q & 1 ? box.x1 : box.x0, 0, q & 2 ? box.z1 : box.z0);
        m.localToWorld(_wsdD);
        const h = wsDoorLocal(d, _wsdD, _wsdQ);
        if (h.along < aMin) aMin = h.along;
        if (h.along > aMax) aMax = h.along;
        if (h.across < cMin) cMin = h.across;
        if (h.across > cMax) cMax = h.across;
      }
      o.aMin = aMin; o.aMax = aMax;
      o.gap = cMin > 0 ? cMin : cMax < 0 ? -cMax : 0;
      return o;
    }

// Does he only walk past that man-door outside, on his way to somewhere else? (it swung open into his way and he stood before the leaf
// for a second and a half; it opens for him when his walk ends at it or inside)
const _wsdGo = new THREE.Vector3(), _wsdGoal = {};
function wsDoorPassedBy(d) {
      if ((typeof indoorTrip !== 'undefined' && indoorTrip.active) || typeof keloSim === 'undefined' || !keloSim.walking || !state.targetPos) return false;
      const to = p => { wsDoorLocal(d, _wsdGo.set(p.x, _wsdA.y, p.z), _wsdGoal); return _wsdGoal.across < 0 && _wsdGoal.across > -40 && Math.abs(_wsdGoal.along) < 40 || Math.abs(_wsdGoal.along) < d.w / 2 + 2 && Math.abs(_wsdGoal.across) < WS_DOOR.manOut + 0.6; };
      return !to(state.targetPos) && !(typeof walkGoalFor === 'function' && to(walkGoalFor(state.targetPos)));
    }

// The way he walks now, indoors or out, or null when it is not known (a script moves him, or he pushes a tool along a way of its own)
function wsDoorWayOf() {
      if (typeof indoorTrip !== 'undefined' && indoorTrip.active) return indoorTrip.path && indoorTrip.path.length ? indoorTrip.path : null;
      if (typeof keloSim === 'undefined' || !keloSim.walking || typeof currentPath === 'undefined' || !currentPath.length || state.riding) return null;
      return typeof pushRouteHeld === 'function' && pushRouteHeld() ? null : currentPath;
    }
// What one body does to the sensors: Kelo (r his half-width), or a vehicle (box its footprint)
function wsDoorSee(obj, r, kelo, now, box) {
      if (!obj || obj.visible === false) return;
      obj.getWorldPosition(_wsdA);
      let s = obj.userData.wsDoorP;
      if (!s) s = obj.userData.wsDoorP = { x: _wsdA.x, y: _wsdA.y, z: _wsdA.z, px: _wsdA.x, py: _wsdA.y, pz: _wsdA.z, movedAt: -1e9 };
      if (Math.hypot(_wsdA.x - s.x, _wsdA.z - s.z) > 0.02) {
        s.px = s.x; s.py = s.y; s.pz = s.z;
        s.movedAt = now;
      }
      s.x = _wsdA.x; s.y = _wsdA.y; s.z = _wsdA.z;
      const moving = now - s.movedAt < WS_DOOR.moved;
      _wsdB.set(s.px, s.py, s.pz);
      for (let i = 0; i < WS_DOOR_LIST.length; i++) {
        const d = WS_DOOR_LIST[i];
        if (d.kind === 'man' && !kelo) continue;
        const h = wsDoorLocal(d, _wsdA, _wsdHere);
        if (h.y < -1.5 || h.y > Math.min(d.h, 4.0)) continue;
        if (d.kind === 'man') {
          // He comes to the handle. A man-door opens outward (as exit doors do), so from outside it opens while he
          // is still WS_DOOR.manOut away, clear of the leaf's swing (1.5 units), and from inside WS_DOOR.manIn away;
          // it stays open while he stands within WS_DOOR.manStand of it (his spot at the door included)
          if (Math.abs(h.along) > d.w / 2 + 0.8 || h.across > WS_DOOR.manOut || h.across < -WS_DOOR.manIn) continue;
          if (h.across > 0 && wsDoorPassedBy(d)) continue;
          const t = wsDoorLocal(d, _wsdB, _wsdThen);
          if (Math.abs(h.across) < WS_DOOR.manStand || (moving && Math.abs(h.across) < Math.abs(t.across))) { d.seenAt = now; d.byKelo = true; }
          continue;
        }
        // (in a seat it is the vehicle that is seen)
        if (kelo && state.riding && vehicleMeshes[state.riding]) continue;
        // (a vehicle by its footprint's corners, so its nose counts and a parked one beside the doorway doesn't)
        let aMin = h.along - r, aMax = h.along + r, gap = Math.max(0, Math.abs(h.across) - r);
        if (box) { const f = wsDoorFoot(d, obj, box, _wsdFoot); aMin = f.aMin; aMax = f.aMax; gap = f.gap; }
        if (aMax > -d.w / 2 && aMin < d.w / 2 && gap < (moving ? WS_DOOR.beam : WS_DOOR.beamStill)) { d.seenAt = now; continue; }   // in the doorway
        if (kelo && !moving) d.from = undefined;
        if (!moving || aMax < -(d.w / 2 + 1.5) || aMin > d.w / 2 + 1.5 || gap > d.reach) continue;
        const t = wsDoorLocal(d, _wsdB, _wsdThen);
        if (kelo) {
          // On foot it opens only for a way that goes through it: the one he walks (wsDoorLookAhead), or, moved by a script or behind a
          // tool he pushes, the line he is on. (Seen from up to 14 u off, the garage hall's doors went up and down all the while he
          // worked in there, BUG-422)
          const off = Math.abs(h.across), by = Math.abs(t.across) - off;
          // (a move of its own, not the end of a walk nor a step to and fro at his work: more than a unit nearer than where it began)
          if (now - wsDoorClock.wayAt < WS_DOOR.moved || d.from === undefined || off > d.from) d.from = off;
          if (by > 1e-4 && d.from - off > 1.2 && gap < Math.max(WS_DOOR.aheadWalk, WS_DOOR.leadWalk * d.travel) && Math.abs(h.along + (h.along - t.along) * off / by) < d.w / 2 + r) d.seenAt = now;
          continue;
        }
        if (Math.abs(h.across) < Math.abs(t.across) || gap < 2.5) d.seenAt = now;   // coming toward it, or close
      }
    }

// The way ahead. A walk or a drive that sets off close to a door would meet it still rolling up (the sensors see
// him only once he is moving, and a 6-unit door takes two seconds), so the roll-up doors on the next stretch of
// his route open as he sets off, the way a driver presses the remote: WS_DOOR.aheadWalk on foot, WS_DOOR.aheadDrive
// past a vehicle's nose. A drive says where it is going (wsDoorRouteSet); a walk is indoorTrip.path
let wsDoorRoute = null;
function wsDoorRouteSet(mesh, pts) {
      wsDoorRoute = mesh && pts && pts.length ? { mesh, pts, i: 0 } : null;
      return wsDoorRoute;
    }
function wsDoorRouteEnd(route) {
      if (wsDoorRoute === route) wsDoorRoute = null;
    }
// Opens the roll-up doors that the route pts (from i0, starting at x, z) crosses within len; with need, the first
// of them whose opening isn't yet that high above where it is now (null when all are)
// (lead: a door further along than lead times its height, and than WS_DOOR.aheadWalk, waits: he is not near enough to it yet)
function wsDoorAhead(x, y, z, pts, i0, len, r, now, need, lead = 0) {
      let ax = x, az = z, left = len, low = null;
      for (let j = i0; j < pts.length && left > 0; j++) {
        const bx = pts[j].x, bz = pts[j].z, seg = Math.hypot(bx - ax, bz - az);
        if (seg < 1e-6) continue;
        const u = Math.min(1, left / seg), ex = ax + (bx - ax) * u, ez = az + (bz - az) * u;
        for (let k = 0; k < WS_DOOR_LIST.length; k++) {
          const d = WS_DOOR_LIST[k];
          if (d.kind === 'man') continue;
          _wsdD.set(ax, y, az);
          const h = wsDoorLocal(d, _wsdD, _wsdHere);
          if (h.y < -1.5 || h.y > Math.min(d.h, 4.0)) continue;
          _wsdD.set(ex, y, ez);
          const t = wsDoorLocal(d, _wsdD, _wsdThen);
          if (h.across === t.across || (h.across > 0) === (t.across > 0)) continue;
          const along = h.along + (t.along - h.along) * (h.across / (h.across - t.across));
          if (Math.abs(along) >= d.w / 2 + r) continue;
          if (lead && len - left + Math.min(seg, left) * (h.across / (h.across - t.across)) > Math.max(WS_DOOR.aheadWalk, lead * d.travel)) continue;
          d.seenAt = now;
          // (the opening is free only once the door is fully open: its collider, wsDoorCollider)
          if (need && !low && d.open < 1) low = d;
        }
        left -= seg;
        ax = bx; az = bz;
      }
      return low;
    }

// He stops short of a roll-up door that is still on its way up, and walks on when it is high enough for him
// (WS_DOOR.keloTop: him at his tallest, with room over his head), waiting at most WS_DOOR.waitMax. From
// updateIndoorTrip, every frame he walks
function wsDoorWalkWait(trip) {
      if (!WS_DOOR_LIST.length || !trip.path || !trip.path.length || !trip.pos) { trip.doorWait = 0; return false; }
      const now = performance.now(), p = trip.pos;
      const low = wsDoorAhead(p.x, p.y || 0, p.z, trip.path, 0, WS_DOOR.waitWalk, 0.4, now, WS_DOOR.keloTop);
      if (!low) { trip.doorWait = 0; return false; }
      if (!trip.doorWait) trip.doorWait = now;
      return now - trip.doorWait < WS_DOOR.waitMax;
    }

// A drive waits to set off until the roll-up doors on its first stretch (WS_DOOR.waitDrive past its nose) are
// high enough for it, at most WS_DOOR.waitMax: one that starts by a door would otherwise drive into it rolling up
async function wsDoorDriveWait(route) {
      if (!route || !WS_DOOR_LIST.length) return;
      const m = route.mesh, box = wsDoorBodyBox(m), t0 = performance.now();
      const top = box.top * (m.scale ? m.scale.y : 1) + WS_DOOR.headroom;
      for (let n = 0; n < 600; n++) {
        m.getWorldPosition(_wsdA);
        const now = performance.now();
        if (!wsDoorAhead(_wsdA.x, _wsdA.y, _wsdA.z, route.pts, 1, box.half + WS_DOOR.waitDrive, Math.min(3, box.half), now, top)) return;
        if (now - t0 > WS_DOOR.waitMax) return;
        await new Promise(r => (typeof document !== 'undefined' && document.hidden ? setTimeout(r, 50) : requestAnimationFrame(r)));
      }
    }

function wsDoorLookAhead(k, now) {
      // (a tall door takes longer to go up: it is asked from further off, so that he need not stand and wait for it)
      const way = k && wsDoorWayOf(), at = way && (way === indoorTrip.path ? indoorTrip.pos : k.position);
      if (at) wsDoorAhead(at.x, at.y || 0, at.z, way, 0, 16, 0.4, now, 0, WS_DOOR.leadWalk);
      // (a walk that ends right before a door is one that goes through it: into the building from the spot outside, out of it from the spot in
      // front of its middle inside. The way through begins only there, and he stood and waited for the door)
      if (at) { const inside = way === indoorTrip.path, to = inside ? way[way.length - 1] : state.targetPos;
        for (const d of WS_DOOR_LIST) {
          if (d.kind === 'man') continue;
          const g = wsDoorLocal(d, _wsdD.set(to.x, at.y || 0, to.z), _wsdHere), a = Math.abs(g.across);
          if (g.y > -1.5 && g.y < 4 && (inside ? g.across < 0 && a < 1.9 && Math.abs(g.along) < 0.6 : g.across > 0 && a < 3.2 && Math.abs(g.along) < d.w / 2)
            && Math.hypot(at.x - to.x, at.z - to.z) + a < Math.max(WS_DOOR.aheadWalk, WS_DOOR.leadWalk * d.travel)) d.seenAt = now;
        } }
      const R = wsDoorRoute;
      if (!R || !R.mesh.parent) return;
      R.mesh.getWorldPosition(_wsdA);
      // (the leg it is on now: the nearest of the next few)
      let best = Infinity, bi = R.i;
      for (let j = R.i; j < Math.min(R.pts.length - 1, R.i + 4); j++) {
        const a = R.pts[j], b = R.pts[j + 1], vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz;
        const u = L2 > 1e-9 ? Math.max(0, Math.min(1, ((_wsdA.x - a.x) * vx + (_wsdA.z - a.z) * vz) / L2)) : 0;
        const dd = Math.hypot(_wsdA.x - a.x - vx * u, _wsdA.z - a.z - vz * u);
        if (dd < best - 1e-6) { best = dd; bi = j; }
      }
      R.i = bi;
      const box = wsDoorBodyBox(R.mesh);
      wsDoorAhead(_wsdA.x, _wsdA.y, _wsdA.z, R.pts, Math.min(R.pts.length - 1, bi + 1), box.half + WS_DOOR.aheadDrive, Math.min(3, box.half), now);
    }

// Once a frame (keloEveryFrame): the sensors look every WS_DOOR.senseMs, the doors move every frame
function wsDoorTick(now) {
      if (!WS_DOOR_LIST.length) return;
      const dt = wsDoorClock.last ? Math.min(0.1, Math.max(0, (now - wsDoorClock.last) / 1000)) : 0;
      wsDoorClock.last = now;
      if (now - wsDoorClock.scanAt >= WS_DOOR.senseMs || now < wsDoorClock.scanAt) {
        wsDoorClock.scanAt = now;
        const k = typeof keloGroup !== 'undefined' ? keloGroup : null;
        wsDoorRound.on = true; wsDoorRound.n++;
        try {
        if (k && (wsDoorWayOf() || now < wsDoorClock.wayAt)) wsDoorClock.wayAt = now;
        if (k) wsDoorSee(k, 0.4, true, now, null);
        if (typeof vehicleMeshes !== 'undefined') for (const id in vehicleMeshes) {
          const m = vehicleMeshes[id];
          if (m && m.parent) { m.updateWorldMatrix(true, false); wsDoorSee(m, 0, false, now, wsDoorBodyBox(m)); }
        }
        wsDoorLookAhead(k, now);
        } finally { wsDoorRound.on = false; }
        for (let i = 0; i < WS_DOOR_LIST.length; i++) {
          const d = WS_DOOR_LIST[i];
          if (d.seenAt > now) d.seenAt = now;   // (a clock set back never holds a door open until it catches up)
          d.want = now - d.seenAt < WS_DOOR.hold ? 1 : 0;
          const lit = now - d.seenAt < WS_DOOR.senseMs * 2.5;
          if (lit !== d.lit) {
            d.lit = lit;
            const L = wsDoorLensMats();
            for (let j = 0; j < d.lenses.length; j++) d.lenses[j].material = lit ? L.on : L.off;
          }
          wsDoorFadeCheck(d, k);
        }
      }
      for (let i = 0; i < WS_DOOR_LIST.length; i++) wsDoorMove(WS_DOOR_LIST[i], dt);
    }

function wsDoorMove(d, dt) {
      if (d.open === d.want) return;
      // (the safety beam, looked at as it would come down: never onto Kelo or a vehicle in the doorway)
      if (d.want < d.open && wsDoorBeamSees(d)) { d.seenAt = performance.now(); d.want = 1; }
      if (d.open === d.want) return;
      const rate = d.kind === 'roll' ? WS_DOOR.roll / d.travel : 1 / WS_DOOR.swingS;
      d.open = d.want > d.open ? Math.min(1, d.open + rate * dt) : Math.max(0, d.open - rate * dt);
      wsDoorPose(d);
    }

function wsDoorPose(d) {
      if (d.kind === 'roll') {
        wsDoorDrop(d.part, (d.top - 0.02) - d.travel * d.open);
        return;
      }
      // a man-door: the lever turns down first, then the leaf swings out (eased), the lever back up once open
      const e = d.open * d.open * (3 - 2 * d.open);
      d.part.rotation.y = -WS_DOOR.swing * (d.part.userData.wsOut || 1) * e;
      const lever = d.want ? (d.open < 0.35 ? -0.7 : -0.7 * Math.max(0, 1 - (d.open - 0.35) / 0.3)) : 0;
      for (let j = 0; j < d.levers.length; j++) d.levers[j].rotation.z = lever;
      // his hands go to the handle while he opens it (only while he is standing: js/kelo-ik.js leaves the
      // walking pose alone)
      if (d.byKelo && d.want && d.open < 0.6 && typeof setKeloReach === 'function' && typeof keloReach !== 'undefined' && !keloReach.fn) {
        const lv = d.levers[0];
        if (!d.reachFn) { const at = new THREE.Vector3(); d.reachFn = () => (lv ? lv.getWorldPosition(at) : null); }
        setKeloReach(d.reachFn, 1200);
      }
      if ((!d.want || d.open >= 0.6) && d.reachFn && typeof clearKeloReach === 'function') clearKeloReach(d.reachFn);
      if (!d.want && d.open <= 0) d.byKelo = false;
    }

// See-through while Kelo is inside the building (d.room) and the camera looks at the door from outside
function wsDoorFadeCheck(d, k) {
      if (!d.room || !d.fade.length) return;
      let want = false;
      if (k && typeof camera !== 'undefined' && camera) {
        k.getWorldPosition(_wsdA);
        const h = wsDoorLocal(d, _wsdA, _wsdHere);
        const R = d.room;
        if (h.lx > R[0] && h.lx < R[1] && h.lz > R[2] && h.lz < R[3] && h.y > -1.5 && h.y < d.h + 6) {
          camera.getWorldPosition(_wsdA);
          want = wsDoorLocal(d, _wsdA, _wsdThen).across > 0.3;
        }
      }
      if (want === d.faded) return;
      d.faded = want;
      for (let j = 0; j < d.fade.length; j++) {
        const mat = d.fade[j];
        mat.transparent = want;
        mat.opacity = want ? 0.14 : 1;
        mat.depthWrite = !want;
        mat.needsUpdate = true;
      }
    }
