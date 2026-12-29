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
  // shoreZ is the old straight shore; ask siteShoreZ(x) (js/siteterrain.js) where the water starts.
  lake: { shoreZ: 7.5, bedZ: 9.2, waterY: -0.18 },
  // The land pushed out into the lake (Jeremiah, 2026-12-22, PLANE-1: "push the shore out south of the workshop to allow
  // for the space to do this and other things", then his red line on the picture from above): one long gentle curve from
  // beside the town dock to the far side of the Workshop's road. `line`: where the water starts, [x, z]; west and east of
  // it the shore is where it was. `y` the level of the ground, `minZ` where the new land starts, `bay` its small bays.
  southShore: { west: -6, east: 125, y: 0.05, minZ: 6, maxZ: 33, bay: 0.3,
    line: [[-6, 7.5], [4, 11.6], [13, 16.4], [22, 21.4], [31, 25], [42, 27.4], [55, 29.8], [66, 31], [76, 30.5], [86, 27.8], [96, 23.6], [106, 17.8], [115, 12.2], [125, 7.5]] },
  // The ground: a gently rolling valley floor; foothills rise toward the west and north edges at
  // about 1:7 (never steeper than 1:6 inside the valley) and steepen into mountains past the edges
  terrain: {
    roll: 0.9,                         // the valley floor's broad swell (units)
    westFoot: -200,                    // the west foothills start here (x)
    northFoot: -260,                   // the north foothills start here (z), except where the runway field cuts its gap
    meadowFoot: { minX: 235, maxX: 665, ease: 80, back: 118, over: 300 },   // where they start further back, behind the farm (js/siteterrain.js siteMeadowFoot)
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
  // 2.97-unit sweep about its drive axle plus its 0.5 margin) east of the yard, on Workshop Road's start
  // and level with the aisle, north of the yard's south strip (its bays). x, z: the slab's middle; the pallet
  // spot is spotDx east of it, forks pointing west (ry: the forklift's heading, flFwd(ry) = -x).
  poCratePad: { x: 18.03, z: -1.2, spotDx: 0.08, ry: Math.PI,
    aisle: { minX: 19.31, maxX: 34.0, minZ: -2.9, maxZ: 3.1 }, turn: { x: 37.3, z: 0.1, r: 3.47 } },
  // The e-scooter's charging dock (js/escooter.js): just north of the vehicle yard, off its west bays.
  // (2026-12-15: it stood at 18.2, 3, inside the north-west bay, where a parked pickup covered it; before
  // that outside his house at -4.2, -10.8, in town.) The scooter stands across it (rotY: +x is its left),
  // the charging post on its yard side; old: the spots it had, an old save's scooter there comes here.
  scooterDock: { x: 21.4, z: 5.15, rotY: Math.PI / 2, postX: 21.4, postZ: 4.15, old: [[21.4, 5.0], [18.2, 3.0], [-4.2, -10.8]] },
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
  // Beside that trolley's park, its back to the Post Office's wall: the shelf the supply tote lives on (js/loadingbays.js, BUG-240)
  toteShelf: { x: 8.9, z: -3.9, ry: Math.PI },
  layout: {
    house: { x: -9.5, z: -15.2 }, storehouse: { x: 9.6, z: -14.9 }, weld: { x: 50.7, z: -24.7 }, workBench: { x: 56.3, z: -24.2 },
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
    weighbridge: { x: -170, z: -170 },   // (in a level bed of its own: js/quarry.js quarryScaleBed)
    stockpiles: [{ id: 'gravel', x: -215, z: -180 }, { id: 'aggregate', x: -235, z: -180 }, { id: 'fines', x: -255, z: -180 }]
  },
  // The gold vein he drills for: up the north-west foothills, just north of the quarry
  goldVein: { x: -240, z: -345 },
  // Where he looks out over the valley: up the north slopes between the quarry and the runway field, the yards below him.
  // roadEnd: where wheels stop for it (BUG-356), on the Quarry Haul Road near its end; he walks up from there. (Not Helipad
  // Lane, about as near on the other side: that road is gone with the LA expansion on.)
  overlook: { x: -136, z: -304, roadEnd: { x: -159, z: -145 } },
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
  // he builds, plants, digs or parks, so turning the expansion on always fits. Rails, stations and the
  // tunnel portal exist only while the expansion is on.
  railCorridor: {
    w: 14,
    pts: [[116, -16], [116, -160], [150, -250], [152, -1400], [176, -1462]],
    portal: { x: 176, z: -1462, ry: 0.38 },
    platform: { x: 116, z: -135, len: 56 },  // the north station's platform, east of the north yard (z -163..-107; the train
                                             // passes it without stopping; its south end gave way to Valley Station's, 2026-12-15)
    laStop: { x: 116, z: -68, len: 74 },     // Valley Station: the LA line's home stop, beside the campus. 74 u = 46 m
                                             // (z -105..-31) for the 45.3 m two-car train (js/latrain.js): its doors all on the
                                             // platform, a gap to North Yard's (ends at -107). Jeremiah, 2026-12-15: "the train
                                             // station should stop before the road to the plant": its stairs come down north
                                             // of East Road (their foot 1.5 m or more from its edge), not on it
    end: { x: 116, z: -26, stop: -28.8 }     // the track ends here, north of the East Road and its verge, at a buffer stop (its beam's face
                                             // at `stop`, 0.4 m behind the standing train's back; no train ever comes further south)
  },
  // The road bridge over the railway and the stations (Jeremiah, 2026-12-15: site A, "the bridge pass over pass
  // road"; js/railbridge.js, the Blender models tools/blender/buildings/rail_bridge.py and pass_road_span.py).
  // LA expansion only, like the railway; it replaces Helipad Lane's level crossing at (116, -110). East-west
  // along z -94, over the rail and the north end of Valley Station's platform (North Yard's starts north of it; no pier,
  // abutment or ramp on them), a 6.5 m (10.4-unit) road between 0.5 m parapets (12 units over all); `top`:
  // the road surface's y on the deck (the deck 1.0 m = 1.6 units deep, its underside 6.2 m or more over the
  // rail top: the test measures it from the railway's profile). `deck`: the abutments' backs (x), where the
  // ramps start; the deck spans x 99.2..133.2 on two abutments and two piers (x 104.8, 127.2) clear of the
  // rail corridor and the platforms. The ramps (retained fill between concrete walls, standing on the drawn
  // ground) fall at 8 per cent or less from `top` at the abutment to the ground at their foot: `pts` from the
  // top end. West: straight along z -94 to x -73, over Pass Road on an open span (`spans`: the abutments'
  // backs x0..x1 and the opening between their faces, o0..o1; Pass Road runs under it at full width, 5.0 m
  // or more under the span); Bridge Lane takes the foot round to Yard Street. East: a 40 m bend on round to
  // the north-east (its foot near (282, -165)); the Helipad link runs back to the helipad. Nothing of it
  // on the runway field or its taxiway, the plants' truck loop and exit, the helipad's pad or clear zone.
  // Trucks of every size (Jeremiah, 2026-12-15; tests/bridge-trucks.test.js): the low-loader with a dozer,
  // the dump truck and the mixer keep 0.5 m or more inside the road through every bend, so Bridge Lane and the
  // Helipad link are 8 m wide and widened to 10 m on their bends (17.5 m and 15 m radius at the centre line).
  railBridge: {
    z: -94, top: 13.6, deckDepth: 1.6, roadW: 10.4, w: 12.0, deck: { x0: 95.2, x1: 137.2 }, piers: [104.8, 127.2],
    abutT: 4.0, model: { file: 'rail-bridge.glb', x: 116.2 }, maxGrade: 0.08, clearanceM: 6.2,
    spans: [{ id: 'pass_road', ramp: 'west', x0: 53.2, x1: 70.8, o0: 54.8, o1: 69.2, model: { file: 'pass-road-span.glb', x: 62 }, road: 'pass_road', clearanceM: 5.0 }],
    ramps: {
      west: [[95.2, -94], [-73, -94]],
      east: [[137.2, -94], [185, -94], [189.19, -94.14], [193.35, -94.55], [197.49, -95.23], [201.56, -96.18], [205.57, -97.4], [209.49, -98.87], [213.31, -100.6], [217, -102.57], [220.56, -104.79], [223.96, -107.23], [227.2, -109.88], [230.25, -112.75], [282.11, -164.6]]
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
    // (it ends at the foot of the weighbridge: under the deck and on, its cut-off end lay beside the far edge as a dark corner)
    { id: 'quarry_road', name: 'Quarry Haul Road', kind: 'gravel', w: 8.0, through: true, pts: [[-84, -14], [-130, -40], [-150, -100], [-160, -150], [-164.5, -156.8]] },
    { id: 'balloon_lane', name: 'Balloon Field Lane', kind: 'gravel', w: 5.6, pts: [[-84, -14], [-90, -32]] },
    { id: 'east_road', name: 'East Road', kind: 'paved', w: 10.4, through: true, pts: [[65, 5.2], [92, 2], [112, -12], [132, -22]] },
    { id: 'farm_road', name: 'Farm Road', kind: 'gravel', w: 8.0, through: true, pts: [[298, -22], [312, -24]] },
    { id: 'plant_loop', name: 'Plant truck loop (one way)', kind: 'paved', w: 11, through: true, oneWay: true, pts: [[132, -22], [146, -22], [146, -57.45], [292, -57.45], [292, -22], [146, -22]] },
    { id: 'plant_exit', name: 'Plant exit to Farm Road', kind: 'paved', w: 10.4, through: true, pts: [[292, -22], [298, -22]] },
    // (laOff / laOnly: the road is there only with the LA expansion off / on, js/roads.js keloRoadActive.
    // With it on, Helipad Lane is gone (Jeremiah, 2026-12-15: "when the LA expansion is active, remove the
    // original road to the helipad"): the only way to the helipad is Bridge Lane, the bridge and its ramps,
    // and the Helipad link.)
    { id: 'helipad_lane', name: 'Helipad Lane', kind: 'paved', w: 10.4, laOff: true, pts: [[106, -106], [140, -120], [182, -170]] },
    { id: 'bridge_lane', name: 'Bridge Lane', kind: 'paved', w: 12.8, laOnly: true, pts: [[4, -106], [-18, -106], [-20.92, -106.07], [-23.83, -106.27], [-26.74, -106.6], [-29.62, -107.06], [-32.48, -107.66], [-35.31, -108.38], [-38.1, -109.24], [-40.85, -110.22], [-43.56, -111.32], [-46.21, -112.55], [-48.8, -113.9], [-51.33, -115.36], [-53.78, -116.94], [-56.17, -118.63], [-58.47, -120.42], [-60.69, -122.32], [-62.82, -124.32], [-64.86, -126.41], [-78.5, -141.07], [-80.66, -143.15], [-83.02, -144.99], [-85.57, -146.57], [-88.28, -147.86], [-91.1, -148.86], [-94.02, -149.55], [-96.99, -149.93], [-99.99, -149.98], [-102.98, -149.72], [-105.92, -149.13], [-108.78, -148.24], [-111.53, -147.04], [-114.13, -145.56], [-116.56, -143.81], [-118.79, -141.8], [-120.8, -139.57], [-122.55, -137.14], [-124.04, -134.54], [-125.23, -131.79], [-126.13, -128.93], [-126.71, -125.99], [-126.98, -123], [-126.93, -120.01], [-126.56, -117.03], [-125.87, -114.12], [-124.87, -111.29], [-123.58, -108.58], [-122, -106.03], [-120.16, -103.67], [-118.08, -101.51], [-115.78, -99.59], [-113.29, -97.92], [-110.63, -96.53], [-107.84, -95.43], [-104.95, -94.64], [-101.99, -94.16], [-99, -94], [-73, -94]] },
    // (its first stretch, from Yard Street's west end, 6.5 m like Yard Street: the big hangar's south wall is 0.3 m past that)
    { id: 'bridge_lane_join', name: 'Bridge Lane', kind: 'paved', w: 10.4, laOnly: true, pts: [[12, -106], [-4, -106]] },
    { id: 'bridge_lane_bend', name: 'Bridge Lane', kind: 'paved', w: 16, laOnly: true, pts: [[-78.5, -141.07], [-80.66, -143.15], [-83.02, -144.99], [-85.57, -146.57], [-88.28, -147.86], [-91.1, -148.86], [-94.02, -149.55], [-96.99, -149.93], [-99.99, -149.98], [-102.98, -149.72], [-105.92, -149.13], [-108.78, -148.24], [-111.53, -147.04], [-114.13, -145.56], [-116.56, -143.81], [-118.79, -141.8], [-120.8, -139.57], [-122.55, -137.14], [-124.04, -134.54], [-125.23, -131.79], [-126.13, -128.93], [-126.71, -125.99], [-126.98, -123], [-126.93, -120.01], [-126.56, -117.03], [-125.87, -114.12], [-124.87, -111.29], [-123.58, -108.58], [-122, -106.03], [-120.16, -103.67], [-118.08, -101.51], [-115.78, -99.59], [-113.29, -97.92], [-110.63, -96.53], [-107.84, -95.43], [-104.95, -94.64], [-101.99, -94.16], [-99, -94], [-73, -94]] },
    { id: 'rail_bridge', name: 'Rail bridge', kind: 'paved', w: 10.4, laOnly: true, elevated: true, pts: [[-73, -94], [95.2, -94], [137.2, -94]] },
    { id: 'rail_bridge_east', name: 'Rail bridge', kind: 'paved', w: 10.4, laOnly: true, elevated: true, pts: [[137.2, -94], [185, -94], [189.19, -94.14], [193.35, -94.55], [197.49, -95.23], [201.56, -96.18], [205.57, -97.4], [209.49, -98.87], [213.31, -100.6], [217, -102.57], [220.56, -104.79], [223.96, -107.23], [227.2, -109.88], [230.25, -112.75], [282.11, -164.6]] },
    { id: 'helipad_link', name: 'Helipad link', kind: 'paved', w: 12.8, laOnly: true, pts: [[282.11, -164.6], [284.05, -166.79], [285.71, -169.2], [287.06, -171.79], [288.08, -174.53], [288.77, -177.38], [289.1, -180.28], [289.08, -183.21], [288.71, -186.11], [287.98, -188.94], [286.91, -191.67], [285.52, -194.24], [283.83, -196.63], [281.86, -198.79], [279.64, -200.69], [277.21, -202.32], [274.59, -203.63], [271.84, -204.62], [268.99, -205.26], [266.08, -205.55], [263.15, -205.49], [260.26, -205.07], [257.43, -204.3], [254.73, -203.19], [213, -183]] },
    { id: 'helipad_link_bend', name: 'Helipad link', kind: 'paved', w: 16, laOnly: true, pts: [[282.11, -164.6], [284.05, -166.79], [285.71, -169.2], [287.06, -171.79], [288.08, -174.53], [288.77, -177.38], [289.1, -180.28], [289.08, -183.21], [288.71, -186.11], [287.98, -188.94], [286.91, -191.67], [285.52, -194.24], [283.83, -196.63], [281.86, -198.79], [279.64, -200.69], [277.21, -202.32], [274.59, -203.63], [271.84, -204.62], [268.99, -205.26], [266.08, -205.55], [263.15, -205.49], [260.26, -205.07], [257.43, -204.3], [254.73, -203.19]] }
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

// (used by every file that cuts a speech bubble to length: js/voice.js reads bubbles aloud)
// Cuts a line to at most n characters at the end of a sentence, or else between words with an ellipsis,
// never in the middle of a word (bubbles are read aloud as they are shown)
function clipSaid(text, n) {
  const s = String(text ?? '');
  if (s.length <= n) return s;
  const cut = s.slice(0, n);
  let end = -1;
  for (let i = cut.length - 1; i >= n * 0.5; i--) {
    if ('.!?'.includes(cut[i]) && (i === cut.length - 1 || cut[i + 1] === ' ')) { end = i + 1; break; }
  }
  if (end > 0) return cut.slice(0, end);
  const sp = cut.lastIndexOf(' ', n - 1);
  return (sp > n * 0.3 ? cut.slice(0, sp) : cut.slice(0, n - 1)).replace(/[\s,;:\-]+$/, '') + '\u2026';
}

// 0 to 1 smoothly as t goes 0 to 1
function siteSmooth(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

// Where the lake starts at x: the old shore line, and the long curve of the land pushed out (SITE.southShore.line, smooth
// through its points and never past them), its edge in small bays. (js/look.js siteShoreGlsl: the points joined straight)
function siteShoreZ(x) {
      const S = SITE.southShore, P = S.line, n = P.length;
      if (!(x > S.west && x < S.east)) return SITE.lake.shoreZ;
      if (!S.slope) {
        const d = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0]));
        S.slope = P.map((p, i) => (i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])));
      }
      let i = 0; while (x > P[i + 1][0]) i++;
      const w = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / w, u = 1 - t, m = S.slope;
      const z = P[i][1] * (1 + 2 * t) * u * u + P[i + 1][1] * (3 - 2 * t) * t * t + w * (m[i] * t * u * u - m[i + 1] * t * t * u);
      const k = S.bay * siteSmooth((x - S.west) / 14) * (1 - siteSmooth((x - S.east + 14) / 14));
      return z + k * (1.3 * Math.sin(x * 0.23 + 0.8) + 0.5 * Math.sin(x * 0.61 + 2.1) + 0.12 * Math.sin(x * 1.7));
    }
// A place on the beach or in the water of the old shore, as far from the water's edge as it was: z moved out with the shore at x
function siteLakeZ(x, z) { return z + siteShoreZ(x) - SITE.lake.shoreZ; }
// The wildflowers west of the cafe: clumps round a middle (js/scene.js plants them) and where he crouches to look (js/readydeeds.js), one place after the other
const FLOWER_PATCH = { x: -27.4, z: 3.3,
  clumps: [[0, 0], [-0.45, 0.35], [0.4, 0.45], [-0.35, -0.5], [0.5, -0.35], [-0.75, -0.05], [0.05, 0.8], [0.85, 0.1], [0.05, -0.85], [-0.8, 0.7], [0.8, -0.8], [-0.7, -0.75]],
  stands: [{ x: -28.8, z: 3.3 }, { x: -27.9, z: 4.7 }, { x: -28.2, z: 2 }] };
