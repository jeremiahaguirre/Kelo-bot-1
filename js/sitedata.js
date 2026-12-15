// Kelo-bot-1 — js/sitedata.js
// Map 2026: the one place every site of the home map is laid out (loaded before js/agent.js).
// World units: 1.6 units = 1 m; north is -z; the lake is south (z above SITE.lake.shoreZ).
// The town, the Workshop campus and the north yard keep their coordinates from before, so their
// buildings, interiors and every spot inside them are unchanged; the land round them opens into a
// broad valley (foothills no steeper than about 1:6, mountains only at the map's edges), with the
// new sites (quarry, plants at real size, balloon field, farm site, helipad) and the roads between.
// Other files read their positions from here (MAP_LAYOUT, TOWN, RUNWAY_FIELD, the plants, the farm's
// candidate sites, the quarry, roads) and the vehicles session's planners can too.

const SITE = {
  version: 1,                          // the map's layout version (old saves migrate up to it, js/sitemigrate.js)
  unitsPerMetre: 1.6,
  // The playable valley (what the explore camera, the Map tab and flights cover) and the lands beyond
  valley: { minX: -360, maxX: 680, minZ: -1500, maxZ: 40 },
  far: { minX: -900, maxX: 1200, minZ: -2100, maxZ: 420 },
  // The lake along the south of the map (its shore is where it always was, south of the town)
  lake: { shoreZ: 7.5, bedZ: 9.2, waterY: -0.18 },
  // The ground: a gently rolling valley floor; foothills rise toward the west and north edges at
  // about 1:7 (never steeper than 1:6 inside the valley) and steepen into mountains past the edges
  terrain: {
    roll: 0.9,                         // the valley floor's broad swell (units)
    westFoot: -200,                    // the west foothills start here (x)
    northFoot: -260,                   // the north foothills start here (z), except where the runway field cuts its gap
    eastFoot: 660,                     // low hills past the farm (x)
    footGrade: 1 / 7,                  // the foothills' grade
    footDepth: 150,                    // how far in they stay foothills before the mountains
    mountainK: 0.09,                   // the mountains' extra rise past that (about 1:4, capped at 70 more)
    // Single hills: the one east of the runway's approach holds the tunnel portal (a plain hillside while
    // the LA expansion is off)
    hills: [{ x: 262, z: -1500, r: 150, h: 32 }, { x: -292, z: -296, r: 115, h: 24 }]   // (the second: the rocky knoll the quarry cuts into)
  },
  // Town (unchanged): the buildings and the streets between them; Kelo-1 doesn't build here
  town: { minX: -24.5, maxX: 19, minZ: -20.5, maxZ: 7.8 },
  // Where no vehicle drives or parks (Jeremiah, 2026-12-15): the town from West Road's end to the Post
  // Office, the shore to behind the north row. The vehicle yard (x 17.4 on), the Town bypass (its north
  // leg from x 14.2, its west leg from z -25.2) and the Post Office's crate pad lie outside it.
  // smallVehicles: whether bikes and e-scooters count as vehicles everywhere here. Jeremiah, 2026-12-15:
  // "bikes can use footpaths", so false: they may ride the town's footpaths (Main Street and the paths,
  // townFootpathAt in js/roads.js) and stay off everything else in town; every other vehicle stays out.
  townNoVehicles: { minX: -34, maxX: 14.1, minZ: -24, maxZ: 7.8, smallVehicles: false },
  // The Post Office's crate staging pad (Jeremiah, 2026-12-15; js/cratepad.js, the Blender model
  // tools/blender/buildings/po_crate_pad.py): beside the Post Office's east wall at the west end of the
  // vehicle yard's aisle, outside the town. Heavy deliveries the forklift handles are set down here in
  // crates; the forklift comes in along the yard's aisle (`aisle`: its north part, z -2.9 to 3.1, 6.0
  // units wide, no bays: yard option B, 2026-12-15) from a turning circle (`turn`: the loaded truck's
  // 2.66-unit sweep about its drive axle plus its 0.5 margin) east of the yard, on Workshop Road's start
  // and level with the aisle, north of the yard's south strip (its bays). x, z: the slab's middle; the pallet
  // spot is spotDx east of it, forks pointing west (ry: the forklift's heading, flFwd(ry) = -x).
  poCratePad: { x: 18.03, z: -1.2, spotDx: 0.08, ry: Math.PI,
    aisle: { minX: 19.31, maxX: 34.0, minZ: -2.9, maxZ: 3.1 }, turn: { x: 37.0, z: 0.1, r: 3.2 } },
  // The e-scooter's charging dock (js/escooter.js): just north of the vehicle yard, off its west bays.
  // (2026-12-15: it stood at 18.2, 3, inside the north-west bay, where a parked pickup covered it; before
  // that outside his house at -4.2, -10.8, in town.) The scooter stands across it (rotY: +x is its left),
  // the charging post on its yard side; old: the spots it had, an old save's scooter there comes here.
  scooterDock: { x: 21.4, z: 5.0, rotY: Math.PI / 2, postX: 21.4, postZ: 4.35, old: [[18.2, 3.0], [-4.2, -10.8]] },
  // Loading bays at each end of Main Street (2026-12-15; js/loadingbays.js, tools/blender/buildings/
  // loading_bay.py, trolley.py): no vehicle drives down the street, so goods for the shops are unloaded
  // at the edge of town and Kelo walks them in on a platform trolley. West: a 7 x 3.5 m lay-by on West
  // Road's south side just outside the town (x < -34), its trolley park at its town end. East: the
  // yard, where the Post Office's crate pad takes the heavy goods; the trolley parks behind the Post
  // Office beside Main Street's east end. shops: the places each end serves (the nearer end: the Museum's
  // door is at -23, -10.9). He unloads 2 units out from a shop's door (they all face +z), not in it.
  loadingBays: [
    // (turned to West Road's heading, which climbs 1.6 units in 26 going east; flush with its south edge;
    // the wind sock that stood here, at -36, -2.5, moved 6.4 units south to -37.5, 3.9)
    { id: 'west', name: 'West loading bay', x: -40.10, z: -1.22, ry: -0.0615, model: true, trolley: { x: -32.92, z: -0.78, ry: -0.0615 }, shops: ['cafe', 'museum'] },
    { id: 'east', name: 'Yard loading', x: 12.6, z: -4.1, ry: 0, model: false, trolley: { x: 12.6, z: -4.1, ry: 0 }, shops: ['cyber', 'post_office'] }
  ],
  layout: {
    house: { x: -9.5, z: -15.2 }, storehouse: { x: 9.6, z: -14.9 }, weld: { x: 50.7, z: -24.7 }, workBench: { x: 56.3, z: -23.3 },
    museum: { x: -23, z: -15.5 }, windSock: { x: -37.5, z: 3.9 }, stove: { x: -15.6, z: -12.6 }, campfire: { x: -33, z: -12.5 },
    garden: { x: -10.7, z: 1.6 }
  },
  // Workshop campus (unchanged): the Workshop, its hangar, the vehicle yard and the Disposal Pit
  campus: { minX: 17, maxX: 90, minZ: -28, maxZ: 8 },
  // North yard (unchanged): the big hangar and the garage hall, reached up the valley by Pass Road
  northYard: { minX: 4, maxX: 110, minZ: -152, maxZ: -98 },
  // The runway field: north-south from the north yard into a low gap in the foothills. 800 m long
  // (1,280 units), 150 m wide; the strip built on it is the field less a margin at each end (720 m).
  // The approach beyond its north end is kept clear of hills and trees.
  runway: { centerX: 10, minX: -110, maxX: 130, maxZ: -172, metres: { length: 800, width: 150 }, approach: 240 },
  // Helipad with 30 m (48 units) clear all round, east of the north yard (for the vehicles session)
  helipad: { x: 205, z: -182, r: 7.5, clear: 48 },
  // The concrete batch plant and the asphalt plant at real size, on one levelled site north-east of the
  // campus. Trucks run one way round it: in at the gate, over the weighbridge, along the queue lane,
  // under a load bay, out past the washout and back over the weighbridge (no reversing in the plant).
  plants: {
    minX: 128, maxX: 304, minZ: -124, maxZ: -12, y: 0.05,
    // Each plant's origin is its load point: the middle of the load lane under the mixer chute (batch)
    // or the hot silo's gate (asphalt). The load lane runs west to east at z -57.45; machines stand north of it.
    batch: { x: 172, z: -57.45 },
    asphalt: { x: 240, z: -57.45 },
    laneZ: -57.45,
    gate: { x: 132, z: -22 },
    office: { x: 138, z: -14 },
    weighbridge: { x: 196, z: -22, w: 4.8, l: 28.8 },   // 18 m x 3 m deck on the way out (loaded trucks are weighed)
    washout: { x: 276, z: -36 },
    // The one-way truck loop: in at the gate, north up the queue lane (west side), east along the load
    // lane under the batch plant and the asphalt plant, south down the east side, west along the exit
    // lane over the weighbridge and out. 7 m (11 units) lanes; 15 m (24 units) turning radius at the corners.
    loop: [[132, -22], [146, -22], [146, -57.45], [292, -57.45], [292, -22], [146, -22]],
    laneW: 11, turnR: 24
  },
  // The stone quarry in the north-west foothills: benches cut by his jobs (state.quarry), a haul road
  // at 8 % or less, the crusher and screens, stockpiles, a weighbridge and the site office
  quarry: {
    minX: -310, maxX: -150, minZ: -330, maxZ: -170,
    face: { x: -270, z: -290 },        // where the first face is opened
    floorY: 0.6,
    crusher: { x: -190, z: -205 }, screens: { x: -175, z: -192 }, office: { x: -160, z: -178 },
    weighbridge: { x: -170, z: -165 },
    stockpiles: [{ id: 'gravel', x: -215, z: -180 }, { id: 'aggregate', x: -235, z: -180 }, { id: 'fines', x: -255, z: -180 }]
  },
  // The gold vein he drills for: up the north-west foothills, just north of the quarry
  goldVein: { x: -240, z: -345 },
  // The balloon field: the open west meadow by the forest
  balloonField: { x: -100, z: -62, r: 30 },
  // The farm's candidate sites (each 200 m x 219 m, chosen and surveyed by him: js/farmland.js).
  // East of the plants, down to the lake shore; the second sits north of it on the east benchland.
  farmSites: [
    { id: 'east', name: 'the east meadows past the plants', minX: 320, maxX: 640, minZ: -356, maxZ: -6 },
    { id: 'west', name: 'the north-east benchland', minX: 320, maxX: 640, minZ: -740, maxZ: -390 }
  ],
  // Forests on the west and north hillsides (no building there; scatter fills them)
  forests: [
    { minX: -360, maxX: -215, minZ: -150, maxZ: 6 },
    { minX: -360, maxX: -160, minZ: -620, maxZ: -350 },
    { minX: 170, maxX: 330, minZ: -620, maxZ: -420 }
  ],
  // The Trade Counter (LA expansion only): just west of town on West Road, its door facing the road (south)
  tradeCounter: { x: -54, z: -24, w: 14, d: 10, door: { x: -54, z: -18.4 } },
  // Reserved for the LA expansion's railway (js/sitedata.js offLimits): always kept free of anything
  // he builds, plants, digs or parks, so turning the expansion on always fits. Rails, stations, the
  // tunnel portal and the level crossing exist only while the expansion is on.
  railCorridor: {
    w: 14,
    pts: [[116, -16], [116, -160], [150, -250], [152, -1400], [176, -1462]],
    portal: { x: 176, z: -1462, ry: 0.38 },
    platform: { x: 116, z: -128, len: 70 },  // the north station's platform, east of the north yard
    laStop: { x: 116, z: -55, len: 74 },     // Valley Station: the LA line's home stop, beside the campus. 74 u = 46 m
                                             // (z -92..-18) for the 45.3 m two-car train (js/latrain.js): its doors all on the
                                             // platform, East Road's crossing (z -12) clear, a gap to North Yard's (ends at -93)
    crossing: { x: 116, z: -12 }             // where it crosses the east road
  },
  // The road bridge over the railway just north of the north platform (Jeremiah, 2026-12-15: "go with the
  // bridge proposal at z -178"; js/railbridge.js, the Blender model tools/blender/buildings/rail_bridge.py).
  // LA expansion only, like the railway; it replaces Helipad Lane's level crossing at (116, -110). East-west
  // along z, a 6.5 m (10.4-unit) road between 0.5 m parapets (12 units over all); `top`: the road surface's
  // y on the deck (the deck 1.0 m = 1.6 units deep, its underside 6.2 m or more over the rail top: the
  // test measures it from the railway's profile). `deck`: the abutments' backs (x), where the ramps start;
  // the deck spans x 106..140 on two abutments and two piers (x 111.6, 134.0) clear of the rail corridor.
  // The ramps (retained fill between concrete walls, standing on the drawn ground) fall at 8 per cent or
  // less from `top` at the abutment to the ground at their foot: `pts` from the top end. West: along z -178
  // to x -70 (reached by the level Bridge Lane from the North Apron along z -158); east: on round to the
  // north-east (its foot near (265, -249)); the Helipad link runs back south to the helipad.
  railBridge: {
    z: -178, top: 13.6, deckDepth: 1.6, roadW: 10.4, w: 12.0, deck: { x0: 102, x1: 144 }, piers: [111.6, 134.0],
    model: { file: 'rail-bridge.glb', x: 123 }, maxGrade: 0.08, clearanceM: 6.2,
    ramps: {
      west: [[102, -178], [-70, -178]],
      east: [[144,-178], [147,-178], [150,-178], [152.8,-178.5], [155.4,-179.6], [157.7,-181.0], [159.8,-182.9], [161.5,-185.2], [162.7,-187.7], [163.4,-190.4], [164.1,-193.1], [164.8,-195.8], [165.5,-198.4], [166.2,-201.1], [167.0,-203.7], [167.7,-206.4], [168.4,-209.0], [169.1,-211.7], [170.1,-214.4], [171.4,-217.1], [173.0,-219.6], [174.8,-221.9], [176.8,-224.1], [179.1,-226.0], [181.4,-227.8], [184.0,-229.2], [186.7,-230.4], [189.5,-231.4], [192.4,-232.1], [195.3,-232.7], [198.2,-233.4], [201.1,-234.1], [204.1,-234.8], [207.0,-235.4], [209.9,-236.1], [212.8,-236.8], [215.8,-237.4], [218.7,-238.1], [221.6,-238.8], [224.5,-239.5], [227.4,-240.1], [230.4,-240.8], [233.3,-241.5], [236.2,-242.2], [239.1,-242.8], [242.1,-243.5], [245.0,-244.2], [247.9,-244.9], [250.8,-245.5], [253.8,-246.2], [256.7,-246.9], [259.6,-247.6], [262.5,-248.2], [265.4,-248.9]]
    }
  },
  // Flat pads the ground is levelled to (y), blending back to the natural slope over `blend`
  // (gentle banks or 1-2 m retaining walls where a site meets a slope)
  pads: [
    { id: 'plants', minX: 124, maxX: 308, minZ: -128, maxZ: -8, y: 0.05, blend: 24 },
    { id: 'balloon', minX: -132, maxX: -68, minZ: -94, maxZ: -30, y: 0.2, blend: 20 },
    { id: 'quarryYard', minX: -262, maxX: -150, minZ: -212, maxZ: -160, y: 0.6, blend: 22 },
    { id: 'helipad', minX: 180, maxX: 230, minZ: -207, maxZ: -157, y: 0.1, blend: 20 }
  ],
  // Roads he didn't build (the valley's own), at real widths (1.6 units a metre): two-lane roads 6.5 m
  // (10.4 units: two 3.25 m lanes, a rural two-lane road), single-lane roads 3.5 m (5.6), the quarry haul
  // road and Farm Road 5 m (8)
  roads: [
    { id: 'west_road', name: 'West Road', kind: 'paved', w: 7.2, through: true, pts: [[-34, -7.4], [-60, -9], [-84, -14]] },
    { id: 'quarry_road', name: 'Quarry Haul Road', kind: 'gravel', w: 8.0, through: true, pts: [[-84, -14], [-130, -40], [-150, -100], [-160, -150], [-170, -165]] },
    { id: 'balloon_lane', name: 'Balloon Field Lane', kind: 'gravel', w: 5.6, pts: [[-84, -14], [-90, -32]] },
    { id: 'east_road', name: 'East Road', kind: 'paved', w: 10.4, through: true, pts: [[65, 5.2], [92, 2], [112, -12], [132, -22]] },
    { id: 'farm_road', name: 'Farm Road', kind: 'gravel', w: 8.0, through: true, pts: [[298, -22], [312, -24]] },
    { id: 'plant_loop', name: 'Plant truck loop (one way)', kind: 'paved', w: 11, through: true, oneWay: true, pts: [[132, -22], [146, -22], [146, -57.45], [292, -57.45], [292, -22], [146, -22]] },
    { id: 'plant_exit', name: 'Plant exit to Farm Road', kind: 'paved', w: 10.4, through: true, pts: [[292, -22], [298, -22]] },
    // (laOff / laOnly: the road is there only with the LA expansion off / on, js/roads.js keloRoadActive.
    // With it on, Helipad Lane starts east of the rail corridor and the way to the helipad from the north
    // yard is over the rail bridge: Bridge Lane, the bridge and its ramps, and the Helipad link.)
    { id: 'helipad_lane', name: 'Helipad Lane', kind: 'paved', w: 10.4, laOff: true, pts: [[106, -106], [140, -120], [182, -170]] },
    { id: 'helipad_lane_east', name: 'Helipad Lane', kind: 'paved', w: 10.4, laOnly: true, pts: [[130, -115.88], [140, -120], [182, -170]] },
    { id: 'bridge_lane', name: 'Bridge Lane', kind: 'paved', w: 10.4, laOnly: true, pts: [[60, -150], [52, -158], [-78, -158], [-86, -163], [-86, -173], [-78, -178], [-70, -178]] },
    { id: 'rail_bridge', name: 'Rail bridge', kind: 'paved', w: 10.4, laOnly: true, elevated: true, pts: [[-70, -178], [102, -178], [144, -178]] },
    { id: 'rail_bridge_east', name: 'Rail bridge', kind: 'paved', w: 10.4, laOnly: true, elevated: true, pts: [[144,-178], [147,-178], [150,-178], [152.8,-178.5], [155.4,-179.6], [157.7,-181.0], [159.8,-182.9], [161.5,-185.2], [162.7,-187.7], [163.4,-190.4], [164.1,-193.1], [164.8,-195.8], [165.5,-198.4], [166.2,-201.1], [167.0,-203.7], [167.7,-206.4], [168.4,-209.0], [169.1,-211.7], [170.1,-214.4], [171.4,-217.1], [173.0,-219.6], [174.8,-221.9], [176.8,-224.1], [179.1,-226.0], [181.4,-227.8], [184.0,-229.2], [186.7,-230.4], [189.5,-231.4], [192.4,-232.1], [195.3,-232.7], [198.2,-233.4], [201.1,-234.1], [204.1,-234.8], [207.0,-235.4], [209.9,-236.1], [212.8,-236.8], [215.8,-237.4], [218.7,-238.1], [221.6,-238.8], [224.5,-239.5], [227.4,-240.1], [230.4,-240.8], [233.3,-241.5], [236.2,-242.2], [239.1,-242.8], [242.1,-243.5], [245.0,-244.2], [247.9,-244.9], [250.8,-245.5], [253.8,-246.2], [256.7,-246.9], [259.6,-247.6], [262.5,-248.2], [265.4,-248.9]] },
    { id: 'helipad_link', name: 'Helipad link', kind: 'paved', w: 10.4, laOnly: true, pts: [[265.4, -248.9], [272, -247], [278, -240], [276, -222], [262, -200], [240, -188], [213, -183]] }
  ]
};

// Is (x, z) inside a box like SITE.plants (pad grows it)?
function siteInBox(b, x, z, pad = 0) {
      return x > b.minX - pad && x < b.maxX + pad && z > b.minZ - pad && z < b.maxZ + pad;
    }

// Distance from (x, z) to a polyline of [x, z] points
function sitePolylineDistance(pts, x, z) {
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
        const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best) best = d;
      }
      return best;
    }

// Is (x, z) on the reserved rail corridor (pad widens it)? Nothing he builds, plants, digs or parks goes here.
function onRailCorridor(x, z, pad = 0) {
      const R = SITE.railCorridor;
      return sitePolylineDistance(R.pts, x, z) < R.w / 2 + pad;
    }

// Is (x, z) inside a site he may not build on (the plants' and quarry's working ground, the helipad's
// clear zone, the balloon field)?
function onReservedSite(x, z, pad = 0) {
      const H = SITE.helipad, B = SITE.balloonField;
      const T = SITE.tradeCounter;
      return siteInBox(SITE.plants, x, z, pad) || siteInBox(SITE.quarry, x, z, pad) || siteInBox({ minX: T.x - T.w / 2 - 3, maxX: T.x + T.w / 2 + 3, minZ: T.z - T.d / 2 - 3, maxZ: T.z + T.d / 2 + 5 }, x, z, pad)
        || Math.hypot(x - H.x, z - H.z) < H.clear + pad || Math.hypot(x - B.x, z - B.z) < B.r + pad;
    }

// The map in a few lines, for the AI's prompt
function siteMapForAI() {
      const R = SITE.runway, P = SITE.plants, Q = SITE.quarry, B = SITE.balloonField, H = SITE.helipad, V = SITE.valley;
      return `the valley runs x ${V.minX} to ${V.maxX}, z ${V.minZ} to ${SITE.lake.shoreZ} (north is -z; the lake is south of z ${SITE.lake.shoreZ}); `
        + `the town and the Workshop campus are by the lake (x -25 to 90); the north yard (garage hall, big hangar) is up the valley at z about -128; `
        + `north of z ${R.maxZ} the runway field (x ${R.minX} to ${R.maxX}) runs ${R.metres.length} m up a low gap in the foothills: nothing is built, planted, dug or parked there; `
        + `your concrete and asphalt plants are north-east at x ${P.minX} to ${P.maxX}, z ${P.minZ} to ${P.maxZ}; the stone quarry is in the north-west foothills at x ${Q.minX} to ${Q.maxX}, z ${Q.minZ} to ${Q.maxZ}; `
        + `the balloon field is the west meadow at (${B.x}, ${B.z}); the helipad is at (${H.x}, ${H.z}); foothills rise gently to the west and north, with forests on them; `
        + `a strip from (116, -16) north is reserved land: never build, plant or dig there`;
    }
