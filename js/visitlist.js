// Kelo-bot-1 — js/visitlist.js
// Loaded after js/shopvisit.js. The list of everything one can look at in a place one walks through (the Workshop; more places:
// docs/VISIT-PLACES.md), by building and floor, with a search over all of it: in the chooser and, the same one, in the visit (M).
// A tap goes there from anywhere and stops where the whole thing is seen from its front, with nothing before it: svStopFor works
// that spot out from the boxes of what stands on the floor, and the part of the picture no panel lies over. Back and Next go to
// the neighbours. Nothing here changes Kelo-1's state.

// --- What each thing is called and what it is for -------------------------------------------------
// One plain name each, no two the same, and one short line. A machine missing here (a new one) goes by its own names.
const SV_ABOUT = {
  // Workshop, floor 1
  fdm: ['Prusa plastic printer', 'Prints plastic parts from a spool, layer by layer'],
  sla: ['Formlabs resin printer', 'Prints smooth, fine parts from liquid resin with a laser'],
  dlp: ['Anycubic resin printer', 'Prints small resin parts with a projector, a whole layer at once'],
  msla: ['Elegoo resin printer', 'Prints small resin parts through a screen of light'],
  lom: ['Paper printer', 'Builds parts from glued and cut sheets of paper'],
  ded: ['Metal-adding robot arm', 'Welds metal on, bead by bead, to build or mend a part'],
  wash: ['Resin wash station', 'Rinses fresh resin prints clean in alcohol'],
  cure: ['Resin curing station', 'Hardens washed resin prints with UV light'],
  printbench: ['Desktop printer bench', 'The bench the small printers stand on'],
  bandsaw: ['Metal bandsaw', 'Saws metal prints off their plate and cuts bar'],
  waterjet: ['Water-jet cleaning booth', 'Washes the support off prints with a jet of water'],
  gearDed: ['Welding helmet by the robot arm', 'Hangs ready for work at the robot arm'],
  gloves1: ['Glove box by the resin printers', 'Thin gloves for work with resin, and a bin'],
  glovesHot1: ['Heat gloves by the robot arm', 'Thick gloves for parts still hot'],
  // Workshop, north wing
  plasma: ['Plasma cutting table', 'Cuts shapes out of steel plate with a plasma torch'],
  migtig: ['Welding studio', 'Table and MIG/TIG welder for joining metal'],
  glovesCut1: ['Cut gloves by the plasma table', 'Gloves for sharp edges'],
  // Workshop, floor 2
  paste: ['Solder paste printer', 'Spreads solder paste on bare circuit boards'],
  pnp: ['Part placing machine', 'Puts the tiny parts on circuit boards (pick and place)'],
  reflow: ['Reflow oven', 'Melts the solder so the parts hold on the board'],
  aoi: ['Board inspection camera', 'Checks finished circuit boards for faults'],
  wave: ['Selective solder machine', 'Solders the parts with legs through the board'],
  pcbmill: ['Circuit board mill', 'Mills a circuit board out of copper sheet'],
  laser: ['Laser cutter', 'Cuts and marks thin sheet with a laser'],
  esd: ['Electronics bench', 'Bench for building electronics, safe from static'],
  scopebench: ['Microscope bench', 'Soldering tiny parts by hand under a microscope'],
  testbench: ['Test bench', 'Tests finished electronics before they go out'],
  encbench: ['Case printer bench', 'Two small printers that make the cases for electronics'],
  elparts: ['Electronics parts shelves', 'Reels, chips and connectors, sorted'],
  gloves2: ['Glove box on the electronics floor', 'Thin gloves for clean work, and a bin'],
  // Workshop, floor 3
  glassfurnace: ['Glass furnace', 'Keeps a pot of glass melted, day and night'],
  gloryhole: ['Reheating furnace', 'Heats the piece on the pipe again while he shapes it (glory hole)'],
  pipewarmer: ['Pipe warmer', 'Warms the blowpipes before they go into the glass'],
  marver: ['Marver table', 'Steel table to roll and shape hot glass on'],
  glassbench: ["Glassblower's bench", 'Where he sits and shapes the turning glass'],
  glasstools: ['Glass tools', 'Jacks, shears, tweezers, paddles and blocks'],
  annealer: ['Glass cooling oven', 'Cools finished glass slowly so it does not crack (annealer)'],
  fumehood: ['Fume hood over the furnaces', 'Draws heat and fumes out of the room'],
  glassbins: ['Colored glass bins', 'Broken glass, grains and color rods to melt in'],
  glasssafety: ['Fire extinguisher and gas meter', 'Safety gear of the glass studio'],
  glovesHot3: ['Heat gloves in the glass studio', 'Thick gloves for hot glass'],
  // North building, floor 1
  haasvs1: ['Haas VS-1 mill', 'Mills big metal parts, up to a few metres long'],
  haasvs3: ['Haas VS-3 mill', 'The biggest mill, in its own bay at the back'],
  taurus: ['Haas gantry mill', 'Mills large plates from five sides (GM-2-5AX)'],
  glovesCutN: ['Cut gloves by the mills', 'Gloves for sharp chips and edges'],
  // North building, floor 2
  dmls: ['EOS metal printer', 'Melts metal powder with a laser into solid parts'],
  ebm: ['Arcam metal printer', 'Melts metal powder with an electron beam'],
  binder: ['Binder jet printer', 'Glues metal powder into shape, for the furnace to harden'],
  mjf: ['HP powder printer', 'Prints many strong nylon parts at once (Jet Fusion)'],
  mjfstation: ['HP powder station', 'Cools and unpacks the HP prints and saves the powder'],
  sls: ['EOS nylon printer', 'Melts nylon powder with a laser, no supports needed'],
  polyjet: ['Full-color printer', 'Jets colored resin, hard and soft in one part (PolyJet)'],
  depowder: ['Powder removal station', 'Blows and brushes loose powder off prints'],
  beadblast: ['Bead blaster', 'Blasts prints with glass beads for an even finish'],
  furnace: ['Hardening furnace', 'Bakes metal parts until they are dense and strong'],
  edm: ['Wire cutter', 'Cuts hard metal with a thin wire and sparks (wire EDM)'],
  glovesHotN: ['Heat gloves by the hardening furnace', 'Thick gloves for hot parts'],
  glovesN: ['Glove box by the nylon printer', 'Thin gloves for work with powder, and a bin'],
  glovesN2: ['Glove box by the full-color printer', 'Thin gloves for work with resin, and a bin'],
  glovesN3: ['Glove box by the wire cutter', 'Thin gloves for clean work, and a bin'],
  // North building, floor 3
  altmill: ['AltMill CNC router', 'Cuts shapes out of whole sheets of wood by itself'],
  tablesaw: ['Table saw', 'Rips boards and sheets to width'],
  mitresaw: ['Mitre saw', 'Cuts boards to length, square or at an angle'],
  woodbandsaw: ['Wood bandsaw', 'Cuts curves and thick wood'],
  jointer: ['Jointer', 'Makes one face and edge of a board flat'],
  planer: ['Thickness planer', 'Planes boards to an even thickness'],
  routertable: ['Router table', 'Cuts grooves and shaped edges'],
  drillpress: ['Wood drill press', 'Drills straight holes'],
  sanders: ['Edge sander', 'Sands edges smooth with a moving belt'],
  woodlathe: ['Wood lathe', 'Turns bowls and round parts'],
  woodbench: ['Woodworking bench', 'Bench with vises for hand work and joints'],
  assemblytable: ['Assembly table', 'Low table to glue furniture together on'],
  clamprack: ['Clamp rack', 'Clamps in every length'],
  dryingrack: ['Drying rack', 'Painted and oiled parts dry here'],
  spraybooth: ['Spray booth', 'For paint and varnish, with its own fan'],
  lumberrack: ['Lumber rack', 'Boards waiting to be used'],
  wooddust: ['Woodshop dust collector', 'Sucks the dust from every wood machine'],
  gearLathe: ['Face shield by the wood lathe', 'Hangs ready for turning'],
  // North building, floor 4
  avid4896: ['Avid 4 x 8 ft router', 'Cuts sheets of wood, plastic and aluminum'],
  avid60120: ['Avid 5 x 10 ft router', 'The same for larger sheets'],
  shopsaber: ['ShopSaber router', 'Heavy router for long runs of sheet'],
  laguna: ['Laguna router', 'Router that changes its own tools'],
  dust: ['Router dust collector', 'Sucks up the chips of the four routers'],
  // Garage hall
  lift2: ['Two-post lift', 'Lifts a car by its frame so the wheels hang free'],
  lift4: ['Four-post lift', 'Lifts a car or truck on its wheels'],
  tirechanger: ['Tire changer', 'Takes tires off rims and puts new ones on'],
  balancer: ['Wheel balancer', 'Spins a wheel to find where it is heavy'],
  brakelathe: ['Brake lathe', 'Turns worn brake discs flat again'],
  press: ['20 t shop press', 'Presses bearings in and out'],
  partswasher: ['Parts washer', 'Washes oily parts in a closed cabinet'],
  hoist: ['Engine hoist', 'Lifts an engine out of a car'],
  compressor: ['Air compressor', 'Makes the air for the air tools'],
  airtools: ['Air tools', 'Impact wrench, air jack and sandblaster'],
  hallmig: ['Garage welder', 'MIG welder on a cart for repairs'],
  bikestand: ['Bicycle repair stand', 'Holds a bicycle up to work on it'],
  gearHall: ['Welding helmet in the garage', 'Hangs ready by the garage welder'],
  glovesG: ['Glove box by the car lifts', 'Thin gloves for oily work, and a bin'],
  glovesG2: ['Glove box by the garage doors', 'Thin gloves for oily work, and a bin'],
  glovesWeldG: ['Welding gloves by the garage shelves', 'Leather gloves for the garage welder'],
  // Lifts and the forklift
  elevator: ['Freight elevator', 'Carries people, machines and vehicles to floors 1, 2 and 3'],
  nlift: ['20 t freight lift', 'Carries machines and pallets to all four floors'],
  forklift: ['Forklift', 'Electric truck for pallets and machines']
};
const SV_SMALL = /^(gloves|gear|glasssafety)/;   // (gloves, helmets: at the end of their floor)

const SV_ANY = /^(gloves|gear|hoist|airtools|bikestand|assemblytable)/;   // (seen as well from the side or behind)

function svAbout(t) { return SV_ABOUT[t.key] || (t.type === 'forklift' ? SV_ABOUT.forklift : null); }
// The one name a thing goes by in the list, on its card and to a screen reader
function svName(t) {
      const a = t.type === 'forklift' || t.type === 'vehicle' || t.type === 'build' ? null : svAbout(t);
      return a ? a[0] : t.type === 'machine' && t.def.short ? plainItemSv(t.def.short) : t.name;
    }
function svPurpose(t) {
      const a = svAbout(t);
      if (a) return a[1];
      if (t.about) return t.about;
      if (t.type === 'vehicle') return 'One of his vehicles, parked here';
      if (t.type === 'build') return 'Something he is building';
      return t.def ? SV_KIND[t.def.kind] || '' : '';
    }

// --- The Workshop's stations: what stands there and is no machine of WORKSHOP_MACHINES ----------------
// { key, area, name, about, box } and, where one looks at it from, front (the angle its front faces: 0 is +z); measure(t, all) for
// what moves. flat: a marked-out place, one may stand in it and look over it. over: hangs above, never in the way.
function svWorkshopStations() {
      const out = [], S = WORKSHOP_SITE, H = WORKSHOP_HANGAR, G = GARAGE_HALL, N = NORTH_HANGAR, B = NORTH_BUILDING, W = WS_WING.spots, PI = Math.PI;
      const add = (key, area, name, about, x, z, w, d, h, front, more = {}) => {
        const floor = SV_AREAS.find(a => a.key === area).floor, box = new THREE.Box3();
        svSetBox(box, x, svFloorY(floor) + (more.y || 0), z, w / 2, h, d / 2);
        out.push({ key: 'st-' + key, type: 'station', area, floor, name, about, icon: more.icon || '🧰', box, front, ...more });
      };
      const named = (root, name) => (t, all) => { const o = all && scene ? scene.getObjectByName(name) : null; if (o) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) t.box.copy(b); } };
      const wl = WORKSHOP_STATIONS.weld.local, bl = WORKSHOP_STATIONS.bench.local, al = WORKSHOP_STATIONS.smallAssembly.local;
      // (the welding studio is the MIG/TIG welder's place: its card is the machine's)
      if (WORKSHOP_MACHINES.migtig) {
        add('weld', 'wing', '', '', S.x + wl.x, S.z + wl.z - 0.4, 3.7, 2.5, 2.7, 0, { icon: '🔥' });
        Object.assign(out[out.length - 1], { key: 'migtig', type: 'machine', def: WORKSHOP_MACHINES.migtig, name: WORKSHOP_MACHINES.migtig.name, fixed: true });
      }
      if (typeof WELD_CRANE !== 'undefined') add('weldcrane', 'wing', 'Welding crane', 'Small crane that lifts up to 500 kg onto the welding table', S.x + wl.x + WELD_CRANE.x, S.z + wl.z + WELD_CRANE.z, 1.4, 1.4, 5, 0, { icon: '🏗️', thin: true });
      add('bench', 'wing', 'Work bench', 'For sawing, drilling and putting wooden things together', S.x + bl.x, S.z + bl.z, 2.3, 1.0, 1.9, 0, { icon: '🛠️' });
      add('steelbench', 'wing', 'Steel bench', 'Drill press, saws, tube notcher and vise for metal', S.x + bl.x + 2.83, S.z + bl.z, 3.3, 1.0, 2.6, 0, { icon: '🔩' });
      add('rack', 'wing', 'Pallet rack', 'Pallets of material, stacked by the forklift', S.x + W.rack.x, S.z + W.rack.z, W.rack.w, 2.2, 4.4, 0, { icon: '📦' });
      add('barrack', 'wing', 'Bar and sheet rack', 'Metal bars and sheets, ready to cut', S.x + W.barRack.x, S.z + W.barRack.z, W.barRack.w, 0.9, 2.7, 0, { icon: '📦' });
      add('charger', 'wing', 'Forklift charger', 'Where the forklift charges its battery', S.x + W.charger.x, S.z + W.charger.z, 0.7, 0.7, 1.7, W.charger.ry, { icon: '🔌', when: () => typeof theForklift === 'function' && Boolean(theForklift()) });
      add('small', 'f1', 'Small parts bay', 'Sawhorses and a cart for builds too small for the hangar', S.x + al.x + 0.7, S.z + al.z - 1.4, 1.65, 1.4, 1.0, undefined, { icon: '🧩' });
      add('trolley', 'f1', 'Red tool cabinet', 'Hand tools for the printers and the robot arm', S.x - 1.8, S.z + 2.2, 1.1, 0.75, 1.6, 0, { icon: '🧰' });
      add('movers', 'f1', 'Machine moving kit', 'Pallet truck, tug, skates and jack for rolling heavy machines', S.x - 6.8, S.z - 4.25, 1.9, 4.6, 2, PI / 2, { icon: '🛞', open: true });
      add('crane10', 'f1', '10 t bridge crane', 'Runs along the roof of the high bay', S.x - 5.9, S.z - 6, 3.4, 1.2, 2.8, undefined, { icon: '🏗️', y: 9.4, over: true, measure: named(null, 'crane10t') });
      const bay = (key, area, name, about, x, z, w, d) => add(key, area, name, about, x, z, w, d, 0.6, undefined, { icon: '✈️', flat: true });
      WORKSHOP_HANGAR_BAYS.filter(b => b.kind === 'build').forEach((b, i) => bay(b.key, 'hangar', `Build bay ${i + 1}`, i ? 'For smaller builds' : 'For aircraft, up to a 10 m span', H.x + b.x, H.z + b.z, b.w, b.d));
      add('crane20', 'hangar', '20 t hangar crane', 'Runs under the roof over the build bays', H.x, H.z, 1.5, 16.4, 1.8, undefined, { icon: '🏗️', y: 8, over: true, measure: named(null, 'crane20tHangar') });
      // Garage hall (hall-local)
      const hall = (key, name, about, x, z, w, d, h, front, more) => add(key, 'hall', name, about, G.x + x, G.z + z, w, d, h, front, more);
      hall('columns', 'Column lifts', 'Four rolling lifts, 7.5 t each, for trucks and tractors', HALL_LIFT_BAY.x, 0, 7, 8.4, 4.7, 0, { icon: '🚚', open: true });
      hall('console', 'Column lift controls', 'Raises and lowers the four columns together', HALL_CONSOLE.x, HALL_CONSOLE.z, 0.6, 0.45, 1.4, 0, { icon: '🎛️' });
      hall('washbay', 'Wash bay washer', 'Pressure washer for the drive-through wash bay', GARAGE_HALL_BAYS[0].x - 3, -3.5, 1, 1.3, 1.8, PI / 2, { icon: '🚿' });
      hall('hallbench', 'Garage bench', 'Bench with a vise and a tool board', HALL_BENCH.x, HALL_BENCH.z, 1.0, 3.3, 2.9, HALL_BENCH.ry, { icon: '🛠️' });
      hall('cabinets', 'Tool cabinets', 'Rolling drawers full of wrenches and sockets', HALL_CABINETS[1][0], HALL_CABINETS[1][1], 0.65, 1.05, 1.3, HALL_CABINETS[1][2], { icon: '🧰' });
      hall('partsshelf', 'Garage parts shelf', 'Filters, fluids and spare parts', 10.5, -G.d / 2 + 0.7, 3, 0.7, 3.3, 0, { icon: '📦' });
      hall('tyres', 'Tire rack', 'Spare tires', -14.8, 2.05, 1.5, 2.1, 1.4, 0, { icon: '🛞' });
      if (typeof OIL_HOME !== 'undefined') hall('oil', 'Oil drums and pump cart', 'Fresh oil, filters and the pump cart for oil changes', -14.95, 8.0, 1.2, 3.4, 1.9, PI / 2, { icon: '🛢️' });
      // Big hangar
      northHangarBays('build').forEach((b, i) => bay(b.key, 'hangar2', `Build bay ${i + 3}`, 'For a full-size aircraft or boat', b.x, b.z, b.w, b.d));
      add('crane20n', 'hangar2', '20 t bridge crane', 'Runs under the roof over both build bays', N.x + 8, N.z, 1.6, 31, 4.3, undefined, { icon: '🏗️', y: 7.5, over: true, measure: named(null, 'crane20tNorth') });
      if (typeof NORTH_JIB !== 'undefined') add('jib', 'n1', '3.2 t jib crane', 'Swings heavy blanks onto the mills', B.x + NORTH_JIB.x, B.z + NORTH_JIB.z + 3.5, 1.5, 8.7, 6.4, PI / 2, { icon: '🏗️', thin: true, measure: named(null, 'north_jib') });
      return out;
    }

// What else blocks the view on a floor: columns, stairs, the lift's shaft (world boxes)
function svWorkshopBlocks(f) {
      const y = svFloorY(f), out = [], S = WORKSHOP_SITE;
      const add = (x0, x1, z0, z1, h) => out.push(new THREE.Box3(new THREE.Vector3(x0, y, z0), new THREE.Vector3(x1, y + h, z1)));
      if (f > SV_NB) {
        const B = NORTH_BUILDING, L = B.lift, G = northStairGeom(), n = f - SV_NB;
        if (n < B.floors.length) northBuildingColumns().forEach(([x, z]) => add(B.x + x - 0.25, B.x + x + 0.25, B.z + z - 0.25, B.z + z + 0.25, 6));
        // (its shaft: not in the way of the lift itself)
        add(B.x - B.w / 2, B.x + L.x + L.w / 2 + 0.1, B.z + L.z - L.d / 2 - 0.1, B.z + L.z + L.d / 2 + 0.1, 6);
        out[out.length - 1].of = 'nlift';
        add(B.x + G.x0, B.x + G.x1, B.z + G.z0, B.z + G.landZ, 6);
        if (n === 1 && typeof NORTH_JIB !== 'undefined') { add(B.x + NORTH_JIB.x - 0.6, B.x + NORTH_JIB.x + 0.6, B.z + NORTH_JIB.z - 0.6, B.z + NORTH_JIB.z + 0.6, 6.4); out[out.length - 1].of = 'st-jib'; }
        if (n === 1) add(B.x - B.w / 2, B.x + B.w / 2, B.z + B.bay.z1 - 0.2, B.z + B.bay.z1 + 0.2, 7);   // (the wall to the VS-3's bay, its door is mostly shut)
        return out;
      }
      if (f < 3) for (let z = -WS_IN.z + 1.45; z < WS_IN.z - 0.4; z += 3.5) add(S.x - 3.95, S.x - 3.65, S.z + z - 0.15, S.z + z + 0.15, 5);
      if (f === 1 && typeof WELD_CRANE !== 'undefined') { const w = WORKSHOP_STATIONS.weld.local, x = S.x + w.x + WELD_CRANE.x, z = S.z + w.z + WELD_CRANE.z; add(x - 0.35, x + 0.35, z - 0.35, z + 0.35, 5); out[out.length - 1].of = 'st-weldcrane'; }
      add(S.x - 7.8, S.x - 6.1, S.z + 2.4, S.z + 6.5, 4);
      // (the lift's masts, and its deck edge)
      [WS_LIFT.z - WS_LIFT.d / 2, 6.3].forEach(z => add(S.x + WS_LIFT.x - WS_LIFT.w / 2 - 0.2, S.x + WS_LIFT.x - WS_LIFT.w / 2 + 0.2, S.z + z - 0.2, S.z + z + 0.2, 6));
      return out;
    }

// --- The list ------------------------------------------------------------------------------------------
function svListArea(t) { return t.listArea || t.area; }
function svInList(t) {
      if (t.type === 'forklift' && !(typeof theForklift === 'function' && theForklift())) return false;   // (he has none yet)
      if (t.when && !t.when()) return false;
      return svPlace().areas.some(a => a.key === svListArea(t));
    }
// Everything, by building and floor: [{ bld, areas: [{ area, items }] }]. On a floor in the order one would walk past, from
// where one comes in, the small things after the machines: Back and Next go the same way.
function svCatalogue() {
      const P = svPlace(), g = svGeo(), all = svTargets().filter(svInList);
      return Object.entries(P.blds).map(([bld, b]) => ({
        bld, name: b.name, icon: b.icon,
        areas: P.areas.filter(a => a.bld === bld).map(area => ({ area, items: svWalkOrder(all.filter(t => svListArea(t) === area.key), g && g.starts[area.key]) }))
      }));
    }
function svWalkOrder(list, from) {
      const out = [], mid = t => t.box.isEmpty() ? { x: 0, z: 0 } : { x: (t.box.min.x + t.box.max.x) / 2, z: (t.box.min.z + t.box.max.z) / 2 };
      const rank = t => t.type === 'station' ? 1 : SV_SMALL.test(t.key) ? 2 : t.type === 'machine' || t.type === 'room' ? 0 : 1;
      let at = from || { x: 0, z: 0 };
      for (const r of [0, 1, 2]) {
        const left = list.filter(t => rank(t) === r);
        while (left.length) {
          let bi = 0, bd = Infinity;
          left.forEach((t, i) => { const m = mid(t), d = Math.hypot(m.x - at.x, m.z - at.z); if (d < bd) { bd = d; bi = i; } });
          const t = left.splice(bi, 1)[0]; at = mid(t); out.push(t);
        }
      }
      return out;
    }
function svFlat() { return svCatalogue().flatMap(b => b.areas.flatMap(a => a.items)); }

// The state shown beside a name: only for what has one (a machine, a lift, a vehicle, a build)
function svStateOf(t) { try { return svInfoFor(t).st || ''; } catch (e) { return ''; } }
function svPlain(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[^a-z0-9+ ]+/g, ' '); }
function svSearchText(t, b, a) {
      const d = t.def || {};
      return svPlain([svName(t), svPurpose(t), t.name, d.short, d.name, d.key, SV_KIND[d.kind], b.name, a.name].join(' '));
    }
function svCatHtml() {
      const e = s => escapeHtml(String(s == null ? '' : s)), P = svPlace();
      return svCatalogue().map(b => `
        <section class="sv-cat-bld" data-sv-sec="${e(b.bld)}" aria-label="${e(b.name)}">
          <h3 class="sv-choice-group">${e(b.icon)} ${e(b.name)}</h3>
          ${b.areas.map(({ area: a, items }) => `
          <div class="sv-cat-area" data-sv-in="${e(a.key)}">
            <div class="sv-cat-floor"><h4>${e(svCap(a.name.replace(b.name + ', ', '').replace(/ \\(north yard\\)$/, '')))}</h4><button type="button" data-sv-area="${e(a.key)}" class="sv-chip sv-walk" aria-label="Walk round ${e(a.name)}">🚶 Walk round</button></div>
            <ul class="sv-cat-items">${items.map(t => { const p = svPurpose(t), st = svStateOf(t); return `<li data-sv-text="${e(svSearchText(t, b, a))}"><button type="button" data-sv-go="${e(t.key)}" class="sv-item"><span class="sv-item-icon" aria-hidden="true">${e(t.icon)}</span><span class="sv-item-words"><span class="sv-item-name">${e(svName(t))}</span><span class="sv-item-for">${e(p)}</span></span><span class="sv-pill sv-st-${e(st)}${st ? '' : ' hidden'}" data-sv-pill>${e(SV_STATE_LABEL[st] || '')}</span></button></li>`; }).join('')}</ul>
          </div>`).join('')}
        </section>`).join('') + `<p class="sv-muted p-2 hidden" data-sv-none>No ${e(P.thing)} goes by that name.</p>`;
    }
// The list goes into both panels; it is written anew only when something came or went (never under one's finger or focus)
function svCatKeys() { return svPlace().key + '|' + svFlat().map(t => t.key + ':' + svName(t)).join(); }
function svCatFill(box) {
      if (!box) return;
      const keys = svCatKeys();
      if (box.__svKeys !== keys) {
        const top = box.scrollTop, a = document.activeElement, on = a && box.contains(a) ? a.getAttribute('data-sv-go') : '';
        box.innerHTML = svCatHtml();
        box.__svKeys = keys;
        box.scrollTop = top;
        if (on) [...box.querySelectorAll('[data-sv-go]')].find(b => b.getAttribute('data-sv-go') === on)?.focus({ preventScroll: true });
      }
      svCatStates(box);
      svCatFilter(box);
    }
// The states, a word at a time
function svCatStates(box) {
      const by = new Map(svTargets().map(t => [t.key, t]));
      box.querySelectorAll('[data-sv-go]').forEach(b => {
        const t = by.get(b.getAttribute('data-sv-go')), p = b.querySelector('[data-sv-pill]');
        if (!t || !p) return;
        const st = svStateOf(t), on = shopVisit.on && shopVisit.pinned === t;
        if (b.__svSt !== st) { b.__svSt = st; p.className = `sv-pill sv-st-${st}${st ? '' : ' hidden'}`; p.textContent = SV_STATE_LABEL[st] || ''; }
        if (b.__svOn !== on) { b.__svOn = on; b.classList.toggle('sv-item-on', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
      });
    }
// Every word typed must be in a thing's name, what it is for, its floor or its building
function svCatFilter(box) {
      const words = svPlain(shopVisit.filter).split(' ').filter(Boolean), chip = shopVisit.on ? shopVisit.chip : 'all';
      let n = 0;
      box.querySelectorAll('li[data-sv-text]').forEach(li => {
        const st = li.firstElementChild.__svSt, show = words.every(w => li.getAttribute('data-sv-text').includes(w)) && (chip === 'all' || st === chip || (chip === 'run' && st === 'injob'));
        li.classList.toggle('hidden', !show);
        if (show) n++;
      });
      const some = s => Boolean(s.querySelector('li[data-sv-text]:not(.hidden)')), all = !words.length && chip === 'all';
      box.querySelectorAll('.sv-cat-area, .sv-cat-bld').forEach(s => s.classList.toggle('hidden', !all && !some(s)));
      box.querySelector('[data-sv-none]')?.classList.toggle('hidden', n > 0);
      const say = box.parentElement && box.parentElement.querySelector('[data-sv-count]'), T = svPlace(), txt = all ? `${n} to look at` : `${n} found`;
      if (say && say.textContent !== txt) say.textContent = txt;
      return n;
    }
function svBoxOf(el) { return el && el.closest('.sv-panel')?.querySelector('.sv-cat'); }
// To a building, or a floor, in the list
function svCatTo(box, sel) {
      const s = box && box.querySelector(sel);
      if (s) box.scrollTop += s.getBoundingClientRect().top - box.getBoundingClientRect().top - 2;
    }
function svSearch(value, box) {
      shopVisit.filter = value || '';
      if (!box) return;
      svCatFilter(box);
      box.scrollTop = 0;
    }
// Arrow keys go through the list from the search field and in it; Enter in the field takes the first one found
function svListKey(ev) {
      const panel = ev.target.closest && ev.target.closest('#svChooser, #svList'), box = panel && panel.querySelector('.sv-cat');
      if (!box || !/^(ArrowDown|ArrowUp|Enter)$/.test(ev.key)) return;
      const field = ev.target.matches('.sv-filter');
      if (!field && !ev.target.matches('[data-sv-go]')) return;
      if (ev.key === 'Enter' && !field) return;   // (the button's own click)
      const rows = [...box.querySelectorAll('li:not(.hidden) > [data-sv-go]')], i = rows.indexOf(ev.target);
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.key === 'Enter') { if (svPlain(shopVisit.filter).trim() && rows[0]) rows[0].click(); return; }
      const to = ev.key === 'ArrowDown' ? rows[i + 1] : i > 0 ? rows[i - 1] : field ? null : panel.querySelector('.sv-filter');
      if (to) { to.focus({ preventScroll: true }); if (box.contains(to)) to.scrollIntoView({ block: 'nearest' }); }
    }

// --- Where to look at a thing from -------------------------------------------------------------------
// The part of the picture no panel lies over, in the camera's own measure (-1 to 1 each way)
function svFreeView() {
      const c = typeof renderer !== 'undefined' && renderer && renderer.domElement, r = c && c.getBoundingClientRect ? c.getBoundingClientRect() : null;
      if (!r || !r.width || !r.height) return { x0: -0.9, x1: 0.9, y0: -0.9, y1: 0.9 };
      let l = r.left + 8, t = r.top + 8, R = r.right - 8, b = r.bottom - 8;
      const at = id => { const el = document.getElementById(id); if (!el || el.classList.contains('hidden')) return null; const q = el.getBoundingClientRect(); return q.width && q.height ? q : null; };
      const hud = at('svHud'), card = at('svCard'), list = at('svList'), pad = at('explorePad'), wide = q => q.width > r.width * 0.55;
      if (hud) t = Math.max(t, hud.bottom + 6);
      if (card) { if (wide(card)) b = Math.min(b, card.top - 6); else l = Math.max(l, card.right + 8); }
      if (list && !wide(list)) R = Math.min(R, list.left - 8);
      if (pad) R = Math.min(R, pad.left - 8);
      if (R - l < 60 || b - t < 60) return { x0: -0.9, x1: 0.9, y0: -0.9, y1: 0.9 };
      return { x0: (l - r.left) / r.width * 2 - 1, x1: (R - r.left) / r.width * 2 - 1, y0: 1 - (b - r.top) / r.height * 2, y1: 1 - (t - r.top) / r.height * 2 };
    }
function svBaseFov() { return camera && camera.aspect < 0.8 ? 84 : SV_FOV; }

// Where the eight corners of box b fall in the picture, from (x, y, z) looking by yaw and pitch with the lens's half-heights
// th (across) and tv (up); null when part of it is beside or behind the eye
const _svFit = { x0: 0, x1: 0, y0: 0, y1: 0 };
function svProject(b, x, y, z, yaw, pitch, th, tv) {
      const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), o = _svFit;
      o.x0 = o.y0 = Infinity; o.x1 = o.y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        const dx = (i & 1 ? b.max.x : b.min.x) - x, dy = (i & 2 ? b.max.y : b.min.y) - y, dz = (i & 4 ? b.max.z : b.min.z) - z;
        const zc = dx * sy * cp - dy * sp + dz * cy * cp;
        if (zc < 0.12) return null;
        const px = (-dx * cy + dz * sy) / zc / th, py = (dx * sy * sp + dy * cp + dz * cy * sp) / zc / tv;
        if (px < o.x0) o.x0 = px; if (px > o.x1) o.x1 = px; if (py < o.y0) o.y0 = py; if (py > o.y1) o.y1 = py;
      }
      return o;
    }
// Turn and zoom so the box fills the free part of the picture from there: { yaw, pitch, zoom, sx, sy, fits, over } or null. The eye
// looks straight at it and the picture is shifted to the free part (sx, sy: svShift), so it does not lean as it would off the middle.
const SV_LENS = [36, 90];   // degrees, up and down: the narrowest and the widest
function svAim(b, x, y, z, W, widest = SV_LENS[1]) {
      const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, asp = (camera && camera.aspect) || 1.6;
      const lo = Math.tan(SV_LENS[0] * Math.PI / 360), hi = Math.tan(widest * Math.PI / 360), w = (W.x1 - W.x0) * 0.94, h = (W.y1 - W.y0) * 0.94;
      let yaw = Math.atan2(cx - x, cz - z), pitch = Math.max(-1, Math.min(1, Math.atan2(y - cy, Math.hypot(cx - x, cz - z)))), p = null;
      for (let i = 0; i < 4; i++) {   // (th and tv 1: the plain slopes)
        p = svProject(b, x, y, z, yaw, pitch, 1, 1);
        if (!p) return null;
        if (i === 3) break;
        yaw -= Math.atan((p.x0 + p.x1) / 2);
        pitch = Math.max(-1, Math.min(1, pitch - Math.atan((p.y0 + p.y1) / 2)));
      }
      const need = Math.max((p.x1 - p.x0) / w / asp, (p.y1 - p.y0) / h), tv = Math.max(lo, Math.min(hi, need)), fov = Math.atan(tv) * 360 / Math.PI;
      return { yaw, pitch, zoom: fov / svBaseFov(), fov, sx: (W.x0 + W.x1) / 2 - (p.x0 + p.x1) / 2 / tv / asp, sy: (W.y0 + W.y1) / 2 - (p.y0 + p.y1) / 2 / tv, fits: need <= hi * 1.001, over: need / tv };
    }
// The picture shifted by a part of its half width and height (0, 0: as ever)
function svShift(sx, sy) {
      if (!sx && !sy) { if (camera.view && camera.view.enabled) camera.clearViewOffset(); return; }
      const a = camera.aspect, w = camera.view, ox = -sx * a / 2, oy = sy / 2;
      if (!w || !w.enabled || Math.abs(w.offsetX - ox) > 1e-5 || Math.abs(w.offsetY - oy) > 1e-5 || Math.abs(w.fullWidth - a) > 1e-5) camera.setViewOffset(a, 1, ox, oy, a, 1);
    }

// The boxes in the way of a thing on its floor: every other thing there, the floor's own columns and shafts, Kelo-1
function svBlocksFor(t, floor) {
      const out = [], B = t.box, inside = (o, i) => (i.min.x + i.max.x) / 2 > o.min.x - 0.05 && (i.min.x + i.max.x) / 2 < o.max.x + 0.05 && (i.min.z + i.max.z) / 2 > o.min.z - 0.05 && (i.min.z + i.max.z) / 2 < o.max.z + 0.05;
      for (const o of svTargets()) {
        if (o === t || o.box.isEmpty() || o.flat || o.over || (o.open && o.key !== 'st-columns') || o.thin || (o.floor && o.floor !== floor)) continue;
        if (o.type === 'machine' && svAway(o.def)) continue;
        if (o.key === 'st-columns') { HALL_COLUMNS_OUT.forEach(([dx, dz]) => { const p = hallToWorld(HALL_LIFT_BAY.x + dx + Math.sign(dx) * 0.45, dz); out.push(new THREE.Box3(new THREE.Vector3(p.x - 0.5, o.box.min.y, p.z - 0.55), new THREE.Vector3(p.x + 0.5, o.box.max.y, p.z + 0.55))); }); continue; }
        // (a car lift: its posts, one sees between them)
        if (o.def && o.def.posts) { hallMachineCircles(o.def).forEach(c => { const p = hallToWorld(c.x, c.z); out.push(new THREE.Box3(new THREE.Vector3(p.x - c.r, o.box.min.y, p.z - c.r), new THREE.Vector3(p.x + c.r, o.box.max.y, p.z + c.r))); }); continue; }
        if (inside(o.box, B) || (t.flat && inside(B, o.box))) continue;   // (the bench it stands on; what stands in the bay)
        // (the lift in the Workshop is a platform with gates: one sees over it, and over its shaft an eye may hang)
        if (o.type === 'elevator') { const g = o.box.clone(); g.max.y += 0.35; g.gate = true; out.push(g); continue; }
        out.push(o.box);
      }
      if (svPlace().blocks) out.push(...svPlace().blocks(floor).filter(b => b.of !== t.key && !(b.max.x > B.min.x && b.min.x < B.max.x && b.max.z > B.min.z && b.min.z < B.max.z)));   // (not the column a stand is up against)
      if (typeof keloGroup !== 'undefined' && keloGroup && Math.abs(keloGroup.position.y - svFloorY(floor)) < 1.6) { const p = keloGroup.position; out.push(new THREE.Box3(new THREE.Vector3(p.x - 0.4, p.y, p.z - 0.4), new THREE.Vector3(p.x + 0.4, p.y + 1.9, p.z + 0.4))); }
      return out;
    }
// Does the line from the eye to a point go through box b (before it gets there)
function svCuts(b, x, y, z, dx, dy, dz) {
      let t0 = 0, t1 = 0.985;
      for (let k = 0; k < 3; k++) {
        const o = k === 0 ? x : k === 1 ? y : z, d = k === 0 ? dx : k === 1 ? dy : dz, lo = k === 0 ? b.min.x : k === 1 ? b.min.y : b.min.z, hi = k === 0 ? b.max.x : k === 1 ? b.max.y : b.max.z;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return false; continue; }
        let a = (lo - o) / d, c = (hi - o) / d;
        if (a > c) { const q = a; a = c; c = q; }
        if (a > t0) t0 = a;
        if (c < t1) t1 = c;
        if (t0 > t1) return false;
      }
      return true;
    }
// How much of a box is seen from a spot, 0 to 1 (27 points in it, none hidden: 1)
function svSeen(b, blocks, x, y, z) {
      let n = 0;
      for (let i = 0; i < 27; i++) {
        const fx = 0.06 + (i % 3) * 0.44, fy = 0.06 + (Math.floor(i / 3) % 3) * 0.44, fz = 0.06 + Math.floor(i / 9) * 0.44;
        const dx = b.min.x + (b.max.x - b.min.x) * fx - x, dy = b.min.y + (b.max.y - b.min.y) * fy - y, dz = b.min.z + (b.max.z - b.min.z) * fz - z;
        let free = true;
        for (let k = 0; k < blocks.length && free; k++) if (svCuts(blocks[k], x, y, z, dx, dy, dz)) free = false;
        if (free) n++;
      }
      return n / 27;
    }

const SV_TURNS = [0, 0.26, -0.26, 0.52, -0.52, 0.79, -0.79, 1.05, -1.05, 1.31, -1.31];
const SV_ROUND = Array.from({ length: 16 }, (_, k) => (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8);
const SV_GAPS = [0.7, 1.1, 1.6, 2.2, 3, 4, 5.2, 6.6, 8.4, 10.5, 13, 16];
const SV_UPS = [0, 0.5, 1.1, 1.8, 2.6, 3.4, 4.6];
const SV_SKY = [7, 9, 12, 16, 20, 25, 31];   // where the roof is off and the room too small for a thing: from above the walls
const SV_ALL = [...SV_TURNS, 1.57, -1.57, 1.96, -1.96, 2.36, -2.36, 2.75, -2.75, Math.PI];
// The spot to look at t from: { floor, x, z, up (the eye over his own height), yaw, pitch, zoom, seen, fits }. From straight before
// it, or as near to that as nothing stands in the way; as close as all of it fits; the eye no higher than it has to be.
function svStopFor(t) {
      if (t.stop) return { floor: t.floor, up: 0, zoom: 1, pitch: 0.1, ...(typeof t.stop === 'function' ? t.stop() : t.stop) };
      const floor = svFloorFor(t), b = t.box, W = svFreeView(), y0 = svFloorY(floor) + SV_EYE;
      if (!svGeo() || b.isEmpty()) return null;
      svFillDynamic(floor);
      const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2;
      let front = t.front;
      if (t.type === 'machine' && !t.fixed) { const MS = svMachineSite(t.def), st = machineStand(t.def), ry = t.def.at.ry || 0, a = Math.atan2(MS.x + st.x - cx, MS.z + st.z - cz); front = Math.cos(a - ry) > 0.5 ? ry : a; }
      const area = svListArea(t), blocks = svBlocksFor(t, floor), known = Number.isFinite(front), small = SV_ANY.test(t.key), turns = known ? small ? SV_ALL : SV_TURNS : SV_ROUND;
      const sky = svPlace().sky ? svPlace().sky(t) : null;
      const tall = Boolean(camera) && camera.aspect < 0.8;   // (a phone upright sees half as far across as up: its lens may be wider)
      let best = null, bs = Infinity;
      for (const da of turns) {
        const a = (known ? front : Math.atan2(shopVisit.x - cx, shopVisit.z - cz) || 0) + da, sx = Math.sin(a), sz = Math.cos(a);
        const edge = Math.min(Math.abs(sx) > 1e-6 ? hx / Math.abs(sx) : Infinity, Math.abs(sz) > 1e-6 ? hz / Math.abs(sz) : Infinity), turn = known ? (Math.max(0, Math.abs(da) - 0.27) * 1.3 + Math.abs(da) * 0.12) * (small ? 0.4 : 1) : 0;
        for (const gap of SV_GAPS) {
          let x = cx + sx * (edge + gap), z = cz + sz * (edge + gap);
          // (in a room hardly bigger than the thing: as far into its corner as one gets)
          if (sky) { x = Math.max(sky.x0 + 0.35, Math.min(sky.x1 - 0.35, x)); z = Math.max(sky.z0 + 0.35, Math.min(sky.z1 - 0.35, z)); }
          if (turn + gap * 0.05 >= bs) break;
          // (off the floor one may walk on, over the lift's shaft or a bench, only if nowhere else will do)
          const off = !svFree(x, z, floor), far = gap * 0.05 + (off ? 0.4 : 0);
          if (off && blocks.some(q => !q.gate && x > q.min.x - 0.25 && x < q.max.x + 0.25 && z > q.min.z - 0.25 && z < q.max.z + 0.25)) continue;
          const here = svAreaAt(x, z, svFloorY(floor) + 0.2);
          if (!here || here.key !== area) continue;
          for (const up of sky && svIn(sky, x, z) ? [...SV_UPS, 5.8, ...SV_SKY] : t.flat ? [...SV_UPS, 5.8] : SV_UPS) {
            if (t.over && up) break;
            const soft = turn + far + (up < 7 ? up * 0.18 + Math.max(0, up - 1.8) * 0.25 : 2.3 + up * 0.02);   // (over the walls one looks through the roof's beams)
            if (soft >= bs) break;
            const m = svAim(b, x, y0 + up, z, W, (sky && up < 7) || t.over || t.flat ? (tall ? 104 : 94) : tall ? 104 : undefined);
            if (!m) continue;
            const seen = svSeen(b, blocks, x, y0 + up, z);
            const score = soft + (1 - seen) * 9 + (m.fits ? 0 : 1.5 + (m.over - 1) * 8) + Math.max(0, m.fov - (tall ? 80 : 50)) * 0.02 + Math.abs(m.pitch) * 0.7;
            if (score < bs) { bs = score; best = { floor, x, z, up, yaw: m.yaw, pitch: m.pitch, zoom: m.zoom, sx: m.sx, sy: m.sy, seen, fits: m.fits, off }; }
          }
        }
      }
      if (best) return best;
      const f = svFindFree(cx, cz, floor, 8);
      const m = f && svAim(b, f.x, y0, f.z, W);
      return f ? { floor, x: f.x, z: f.z, up: 0, yaw: m ? m.yaw : Math.atan2(cx - f.x, cz - f.z), pitch: m ? m.pitch : 0.1, zoom: m ? m.zoom : 1, sx: m ? m.sx : 0, sy: m ? m.sy : 0, seen: 0, fits: false } : null;
    }
// The floor a thing is looked at on (a lift: the one you are on in its building, else its first)
function svFloorFor(t) {
      if (t.floor) return t.floor;
      const a = svPlace().areas.find(ar => ar.key === svListArea(t));
      return shopVisit.on && a && svBldHere() === a.bld ? shopVisit.floor : a ? a.floor : 1;
    }

// The way on foot from one spot of a floor to another round what stands there: [{ x, z }...] or null (another room or building)
function svWalkPath(x0, z0, x1, z1, floor) {
      const st = 0.4, key = (i, j) => i + ',' + j, ok = (i, j) => svFree(x0 + i * st, z0 + j * st, floor);
      const gi = Math.round((x1 - x0) / st), gj = Math.round((z1 - z0) / st), clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2); for (let k = 1; k < n; k++) if (!svFree(ax + (bx - ax) * k / n, az + (bz - az) * k / n, floor)) return false; return true; };
      if (clear(x0, z0, x1, z1)) return [{ x: x0, z: z0 }, { x: x1, z: z1 }];
      if (Math.hypot(gi, gj) * st > SV_FAR) return null;
      const open = [{ i: 0, j: 0, g: 0, f: 0 }], cost = new Map([['0,0', 0]]), from = new Map(), h = (i, j) => Math.hypot(gi - i, gj - j);
      let end = null;
      for (let n = 0; open.length && n < 6000; n++) {
        let k = 0;
        for (let q = 1; q < open.length; q++) if (open[q].f < open[k].f) k = q;
        const c = open.splice(k, 1)[0];
        if (c.g > cost.get(key(c.i, c.j))) continue;
        if (Math.abs(c.i - gi) <= 1 && Math.abs(c.j - gj) <= 1) { end = c; break; }
        for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
          if (!di && !dj) continue;
          const i = c.i + di, j = c.j + dj, g = c.g + Math.hypot(di, dj), id = key(i, j);
          if (g >= (cost.has(id) ? cost.get(id) : Infinity) || !ok(i, j)) continue;
          cost.set(id, g); from.set(id, c); open.push({ i, j, g, f: g + h(i, j) });
        }
      }
      if (!end) return null;
      const pts = [{ x: x1, z: z1 }];
      for (let c = end; c; c = from.get(key(c.i, c.j))) pts.push({ x: x0 + c.i * st, z: z0 + c.j * st });
      pts.reverse();
      const out = [pts[0]];
      for (let i = 0; i < pts.length - 1;) { let j = pts.length - 1; while (j > i + 1 && !clear(pts[i].x, pts[i].z, pts[j].x, pts[j].z)) j--; out.push(pts[j]); i = j; }
      return out;
    }
const SV_FAR = 30;   // units: further than this is no walk, the picture goes dark and is there

// To a thing from anywhere: along the floor on this one, by a short dark to another floor or building; its card opens
function svGoToTarget(t) {
      if (!t) return;
      const v = shopVisit;
      if (!v.on) return shopVisitStart(svListArea(t), t.key);
      const floor = svFloorFor(t), first = svPhone() && v.listOpen;
      v.stopKey = t.key;
      document.body.classList.add('sv-at-stop');
      svPin(t);
      if (first) svToggleList(false);
      if (floor === v.floor && !v.fade && svBuilt(svListArea(t)) && svListArea(t) === svAreaKeyHere()) {
        const s = svStopFor(t);
        if (s) svTravel(s);
      } else svFade(() => { svSetFloor(floor); if (svPlace().ensureArea) svPlace().ensureArea(svListArea(t)); svUpdateBoxes(true); const s = svStopFor(t); if (s) svPut(s); }, t);
    }
// The window turned or was resized, the card grew: the same thing framed anew
function svReaim() {
      const v = shopVisit, t = v.on && v.stopKey && !v.fade && !v.trans ? svTargets().find(o => o.key === v.stopKey) : null;
      const s = t && svStopFor(t);
      if (s && s.floor === v.floor) svTravel(s, 450);
    }
// One on or back in the list, from the thing whose card is open (or the first of the floor one is on)
function svStep(d) {
      if (!shopVisit.on || shopVisit.fade) return;
      const all = svFlat(), at = shopVisit.pinned ? all.indexOf(shopVisit.pinned) : -1;
      if (!all.length) return;
      if (at < 0) return svGoToTarget(all.find(t => svListArea(t) === svAreaKeyHere()) || all[0]);
      svGoToTarget(all[(at + d + all.length) % all.length]);
    }
function svStepHtml(t) {
      const all = svFlat(), i = all.indexOf(t);
      if (i < 0) return '';
      const e = s => escapeHtml(s), n = all.length, b = all[(i - 1 + n) % n], x = all[(i + 1) % n];
      return `<div class="sv-steps"><button type="button" data-sv="back" class="sv-btn" aria-label="Back to ${e(svName(b))}">‹ Back</button><span class="sv-steps-n" aria-hidden="true">${i + 1} of ${n}</span><button type="button" data-sv="next" class="sv-btn" aria-label="Next: ${e(svName(x))}">Next ›</button></div>`;
    }

// --- Going there ------------------------------------------------------------------------------------
// The picture dark for a moment, `then` in the dark, light again once the floor stands (a second and a half at most)
function svFade(then, aim = null) {
      const v = shopVisit;
      v.trans = null;
      if (v.fade && v.fade.step === 0) { v.fade.then = then; v.fade.aim = aim; return; }
      v.fade = { step: 0, ran: keloClock(), then, aim };
      document.getElementById('svFade')?.classList.add('sv-dark');
    }
function svFadeStep() {
      const v = shopVisit, F = v.fade;
      if (F.step === 0) {
        if (F.ran() < 230) return;
        if (v.entering) { v.entering = false; svLightNow(); }
        F.step = 1; F.ran = keloClock();
        F.then();
      } else if (F.ran() > 140 && (svBuilt(F.aim ? svListArea(F.aim) : svAreaKeyHere()) || F.ran() > 1500)) {
        // (what was built meanwhile has its true size now: look again)
        if (F.aim) { svUpdateBoxes(true); const s = svStopFor(F.aim); if (s && s.floor === v.floor) svPut(s); }
        v.fade = null;
        document.getElementById('svFade')?.classList.remove('sv-dark');
      }
    }
function svBuilt(area) { return !svPlace().built || svPlace().built(area); }
// There at once (only in the dark)
function svPut(s) {
      const v = shopVisit;
      if (s.floor !== v.floor) svSetFloor(s.floor);
      const p = s.off ? s : svFindFree(s.x, s.z, s.floor, 3) || s;
      v.trans = null;
      v.x = p.x; v.z = p.z; v.yaw = s.yaw ?? v.yaw; v.pitch = s.pitch ?? 0.12; v.up = s.up || 0; v.zoom = s.zoom || 1; v.sx = s.sx || 0; v.sy = s.sy || 0;
      v.stairCool = true;
    }
// To a spot: along the floor round what stands there, or by the dark when it is on another floor, in another building or far off.
// glide: straight there, for the stairs and a ride on the lift
function svTravel(to, ms, glide = false) {
      const v = shopVisit;
      if (!svGeo()) return;
      const p = svFindFree(to.x, to.z, to.floor, 3) || to, from = svFree(v.x, v.z, v.floor) ? null : svFindFree(v.x, v.z, v.floor, 6);
      let pts = glide ? [{ x: v.x, z: v.z }, { x: p.x, z: p.z }] : to.floor === v.floor ? svWalkPath(from ? from.x : v.x, from ? from.z : v.z, p.x, p.z, v.floor) : null;
      const there = to.off ? to : { ...to, x: p.x, z: p.z };
      // (high over a wall, or down from there, is no walk either)
      if (!pts || v.fade || (!glide && Math.max(to.up || 0, v.up) >= 5)) return svFade(() => svPut(there));
      if (from && !glide) pts.unshift({ x: v.x, z: v.z });
      if (to.off) pts.push({ x: to.x, z: to.z });
      const fromY = svFloorY(v.floor), toY = svFloorY(to.floor);
      let len = 0;
      for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); pts[i].at = len; }
      pts[0].at = 0;
      let dy = (to.yaw ?? v.yaw) - v.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const still = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      if (still && !glide) return svFade(() => svPut(there));
      const turn = Math.abs(dy) * 900;
      v.trans = { ran: keloClock(), ms: ms || Math.min(4200, 700 + Math.max((len + Math.abs(toY - fromY)) * 115, turn)), pts, len, y0: fromY, y1: toY, yaw0: v.yaw, yaw1: v.yaw + dy, p0: v.pitch, p1: to.pitch ?? 0.12, up0: v.up, up1: to.up || 0, zm0: v.zoom, zm1: to.zoom || 1, sx0: v.sx, sx1: to.sx || 0, sy0: v.sy, sy1: to.sy || 0 };
      if (to.floor !== v.floor) svSetFloor(to.floor);
    }
// Along the way, u from 0 to 1
function svAlong(T, u) {
      const d = T.len * u, P = T.pts;
      let i = 1;
      while (i < P.length - 1 && P[i].at < d) i++;
      const a = P[i - 1], b = P[i], k = b.at > a.at ? Math.min(1, (d - a.at) / (b.at - a.at)) : 1;
      shopVisit.x = a.x + (b.x - a.x) * k;
      shopVisit.z = a.z + (b.z - a.z) * k;
    }

// --- Light to look by ---------------------------------------------------------------------------------
// By day the halls had next to no light of their own: a visitor stood before black machines. While one looks round, the light that comes from
// everywhere is stronger; no lamp more, so nothing costs more to draw. Outside of a visit it is as it was.
const SV_LIGHT = 2;
(function svHookSky() {
      if (typeof applySkyForHour !== 'function') return;
      const orig = applySkyForHour;
      applySkyForHour = function () {
        orig.apply(this, arguments);
        if (shopVisit.on && !shopVisit.entering && typeof hemiLight !== 'undefined' && hemiLight) hemiLight.intensity += SV_LIGHT;
      };
    })();
function svLightNow() { try { if (typeof applyTimeOfDay === 'function') applyTimeOfDay(); } catch (e) { console.warn('visit light', e); } }
