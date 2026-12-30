# Pacific Motors (BUG-723), branch fix/la-motors: handoff of LA dealership #3, 2026-12-30
Sheet 1 (`docs/la-motors/sheet-1.jpg`, 18 pictures) sent to the coordinator with a07be8c88; Jeremiah has not answered yet. Points 1 to 8 of the order are done; what ran and what did not stands under "Checked".

## What is there now
- **Models** (`tools/blender/la-motors`, one table of sizes in plan.py): building.py: helpers for the dressed walls: bloom, pot (kind 0 fig, 1 bird of paradise), clock, quench, cylhose, tools, view (kinds 0 to 5), price, board, warn, rtu, vent, duct, crate; fit(S) is what hangs in the workshop. Parts of building.glb: Shell, Roof, WorkRoof, Show, Rooms, Work, Parts, SlideL, SlideR, RestDoor. site.glb: Lines, Site, Fence, Lamp, Shrub, ShrubFar (each shrub file holds a magenta closed shape: only its shadow, laMotorsShade).
- **Packing**: Motors.export leaves out faces that lie on the floor and runs `pack.mjs` (colours as 3 bytes sRGB, marked asset.extras.srgb8; laMotorsColours makes them linear). building.glb 4.0 MB, site.glb 1.0 MB, with the cars 7.55 MB in all (the base has none of them).
- **Kerbs**: site.py apron(): concrete over the pavement with a lip to the gutter, at Studio Way and Station Street, z 25.2 to 31.9. No drive meets Ocean Avenue.
- **Lamps**: the lot's lamps and pools have a list of their own (D.nights) and follow the dark only; the town's list also comes on a third under cloud.
- **His visit** (js/lamotors.js laMotorsLounge, laMotorsSit, LA_MOTORS_SUV): six visits in ten he asks at the desk, reads the price stand, opens the SUV's door, gets in, shuts it, hands on the wheel, out, shuts it. New clips carSeat, carPull (js/kelo-clips.js), time la.dealer.car. **setKeloReach: r is the arm at his own LEFT.**
- **Speed**: laMotorsSees (which rooms a window shows from where the lens is), laMotorsBehind (cars behind the building), laMotorsShaded (inside the sun's shadow box), four tiers of cars (LA_LOT_NEAR 14, MID 34), near things painted first (renderOrder -5 to -1: this was the greatest gain).

## Tools
- `scripts/la-motors-look.cjs _site <level> <out> <hour> -`: stays open; lines: views, `hour`, `size w h`, `eval <js>`.
- `scripts/la-motors-visit.cjs --site _site --out <dir> --what sit|rest|buy [--stop s] [--shots 0]`: his visit on a clock of its own, every frame: steps, turns, hand to grip, head under the lining.
- `scripts/la-motors-perf.cjs <A> <B> <level> [turns]` (VIEWS=...), `scripts/la-motors-parts-perf.cjs <site> <level> <view>`.

## Checked (READY for the join, not live: only on Jeremiah's yes)
- Speed against d54389262 (software GL, 480 x 270, eight views in turns, nothing beside; last numbers of each): Low 0.81 to 1.03 (oceanWest 1.03, lotNorth 1.01), Medium 0.75 to 1.03 (oceanWest 1.03, lotNorth 1.02), High 0.80 to 1.01. Most views were timed before the last shadow changes, which only draw less, and before the showroom cars' finer lists; after both: Medium ocean 0.92, showroom 0.90, stationSt 0.92; High lotNorth 1.00 (before the finer lists).
- Visit, every frame: no step over 10 cm, no page error; hands on the wheel 8 cm (palm to rim's line), outer door 4 to 6 cm, inner pull 1 to 5 cm while the door is near, **about 22 to 35 cm short while it stands wide open**; antenna at most 1.4 cm over the lining for a moment while he closes or opens the door, below it at rest.
- Solid checker (same scripts as fix/live-count): lado-shop-motors and lado-motors-lounge 0 touches of his body (a forearm at the coffee worktop 0.6 s, 4.7 cm; at the SUV's door 0.33 s).
- Live's saves (main b55ce9f9), at home and in LA: load, 0 page errors. Smoke 0 errors. Both builds. Affected tests against d54389262: 106 files, all pass but hands-cards.test.js, which fails at the base too (four visitlist.js cards, not ours).
- Seen: Low, Medium by day; Medium at 20:00. Not seen: High pictures, mobile, the pickup's arrival at home after buying (it is bought and in his bag).
- Look: Jeremiah wants better textures and realism (said of the penthouse); the coordinator holds sheet 1 back. Polish nothing until LA penthouse #6's method is approved, then the same here.

---
# Handoff of LA dealership #2 (its open points 2 to 6 are done), 2026-12-30
The order (coordinator, after sheet 1; Jeremiah has NOT seen sheet 1): six points first, then sheet 1 anew, then his visit, timing, gates. **Point 1 (the cars) is built and in the game; points 2 to 6 and all after them are NOT begun.** Not READY.

## Done: point 1, the cars
- `tools/blender/la-motors/cars.py` (one table K for six kinds, sizes of their class; est. looks, no maker's badge): `show-suv|sedan|coupe|pickup.glb` (hollow: seats with bolsters and head rests, rear bench, dash with screens and vents, wheel, pedals, console, belts, lining, door cards; 375 to 411 KB each) and `lot-a.glb`, `lot-b.glb` (sedan, suv, hatch; coupe, pickup, van: about 6,200 triangles each near, plainer lists to about 800; 462 and 468 KB). Build: `apt-get install -y python3-numpy`; `PYTHONPATH=/usr/lib/python3/dist-packages PYTHONDONTWRITEBYTECODE=1 blender -b -P tools/blender/la-motors/cars.py -- show-suv lot-a ...` (15 to 60 s each, two at once; `DRAFT=1` skips the budget step). A picture: `look_car.py`.
- `cars.json` (written by the build): for each showroom car seat [x, y, z], wheel's middle, its tilt and radius, floor, back's lean, lining, in metres in the car's frame. **For point 7.**
- js/lamotors.js: LA_MOTORS_CARS (sizes), laShowCar(kind, colour), laCarRows(spots, group, y) (each kind paint + rest, nearer than LA_LOT_NEAR 30 u in a list of its own; D.parked.sort in laMotorsTick), LA_LOT_MIX. Showroom: suv blue, sedan silver, coupe red (his favourite), pickup navy; forecourt a yellow coupe; bays 1, 3, 4, 5 suv, sedan, coupe, sedan. laParkedRest and the zones went. The carrier's four are still laCarModel sedans.
- Only the SUV has a driver's door of its own (left, `g.userData.door`, hinge at its origin, opens with rotation.y; which sign: not tried). So he should sit in the SUV (blue, by Ocean Avenue, faces the street side: look which way its left lies free, 90 cm).
- Seen in the game, Balanced, 13:30, 0 page errors: `docs/la-motors/cars-first-look.jpg` (showroom, lot at eye height, forecourt). The pickup (show and lot) was made 7 cm shorter after that picture. tests/pacific-motors.test.js 14 of 14 (new: size of every kind against its file).
- Not seen: the SUV and sedan close up in the game, the interiors close up, the workshop's cars on their lifts (do the arms meet them?), night, Low, High. Nothing timed. No other tests, no smoke run.

## Open, in this order
2. **Bare walls**: building.py rooms(), work(), parts(): helpers that are there: S.plate (sign), S.frame (picture with a paint function), S.text, S.box, S.hose, S.screen; wall lines are in plan.py. List: brand wall behind the reception, framed pictures, price stands beside the cars (keep the ways 90 cm: test), finance board, TV (one stands by the corner sofas), clock, tyre and tool boards, safety signs, hose reels, extinguishers, shelf labels, floor markings. The test NOTHING FLOATS checks it all.
3. **Plants**: S.pot -> Room.plant (tools/blender/studio/set_rooms.py:57) are flat straps; site.py 'Shrub' is leafy near (it looked right on the lot at eye height), 'ShrubFar' is the green ball, swapped at LA_MOTORS_SEEN.shrub 48 u: a leafier far shape.
4. **Roof**: laBuildMotors calls laPolRooftopUnits twice (the brown boxes): leave those calls out and model grey units, vents, ducts, a parapet cap in building.py roofs().
5. **Lamps by day**: P.lamps push into W.poolSpots (js/lacity.js draws the pools): see why they shine by day (or only while the hour eases: start a game by day). Night showroom floor near white: LA_MOTORS_LAMPS.k 0.34, tile colour 0xdedfe0.
6. **Kerb**: dropped kerbs and aprons at Studio Way, Station Street, Ocean Avenue: not looked at whether it can be done in the plot's own file.
Then sheet 1 anew + one car close up + the lot at eye height, sha to the coordinator. Then 7 the visit (sitting in the SUV with it), 8 frame times against d54389262 and **loading size: the cars add 2.5 MB to the +5 MB, laParkedCars' sedan still loads for others**; building.glb (3.9 MB) and site.glb (1.2 MB) are not packed as the vehicles are: tools/blender/studio/shrink.mjs and the vehicles' pack() are the places to look; 9 Low, old saves, affected tests, builds, smoke, solid checker (mark 917c48a7ba).

---
# Pacific Motors as drawn (BUG-723), branch fix/la-motors: handoff of LA dealership #1, 2026-12-30
Plan with all sizes: `.claude/plans/la-motors.md`. Base: d54389262 (update 4, tested). Sheet 1: `docs/la-motors/sheet-1.jpg` (his drawings beside the game). NOT READY: only points 1 to 4 of the order are done.

## Done, seen in the game or tested
- Size: the lot has its drawn 91.4 m depth (js/lacity.js LA_LOTS), width 78.5 m; building 36.9 x 23.4 m after A-102's 75'-0"; two double rows instead of three. 91 vehicles in bays, 4 in the showroom, 4 in the workshop, 4 on the carrier, 1 on the forecourt = 104.
- `tools/blender/la-motors/` plan.py (the plan, writes plan.json), building.py, site.py -> `assets/models/la-motors/` building.glb (3.8 MB, 116 k faces), site.glb (1.2 MB, 29 k). Build: `apt-get install -y python3-numpy`, then `PYTHONPATH=/usr/lib/python3/dist-packages PYTHONDONTWRITEBYTECODE=1 blender -b -P tools/blender/la-motors/building.py`.
- js/lamotors.js: LA_MOTORS (same numbers as plan.py, tested), laBuildMotors, laCarRows (parked cars: 2 draws for each of 6 parts of the lot, own colour a copy, far shapes), laMotorsLamps (the rooms' lamplight in the materials, inside the building only), laMotorsTick (files put in unseen, doors, what is drawn from how near: LA_MOTORS_SEEN), laMotorsLounge (coffee, sofa, hands washed behind the restroom's door).
- Changed by choice: the turning plate went (not drawn); the pickup stands in the showroom's park-side corner; the street door is between car 2 and the lounge; visitor parking lies east of the building (C-102). js/nextgen-world.js: the convertible stands on the forecourt.
- Tests: tests/pacific-motors.test.js 13 of 13 (plan, sizes, heights, bays, ways 90 cm, NOTHING FLOATS on the models' own faces); the LA tests, building-models and explore tests ran: 543 passed, 1 failed (old source text of the desks; its measuring moved to the model, then 34 of 34 in those two files).

## Open, in this order
1. **Jeremiah's word on sheet 1** (the coordinator asks him).
2. **His visit played live**, not seen yet, only its ways checked against the model: in through the sliding doors, looking at bike and pickup, buying at the greeting desk, coffee (cup at the spout, [24.68, 0.96, 6.28] m), sofa (seat 0.44, middle 24.58, 4.2), cup back, restroom door (it should swing in; turn and side unseen), basin. The way in the restroom and to the coffee is not in the test's list of ways. "Sitting in a showroom car": the old code never did it (he sat in a lounge chair); ask or build.
3. **Frame times** against d54389262 at Ocean Avenue, the lot, the showroom, Low, Balanced, High, both orders, nothing beside (scripts/perf-two-builds.cjs or perf-ab.cjs). NOTHING measured yet. If dearer: Rooms from less far (LA_MOTORS_SEEN), fewer zones, plainer parts racks, the fence's pickets.
4. **Looks still to check**: by day the lamps' pools showed faintly on the lot in one picture right after the hour was switched from 20 to 13.5 (probably the easing; look at a game started by day); Low level (only Balanced and High seen); the service entrance, forecourt, staff parking and wash bay at 20:00; the convertible on the forecourt; the follow view inside; mobile.
5. The driveways meet Studio Way and Station Street over an unbroken kerb and pavement: a dropped kerb is LA's roads (fix/la-surfaces3), tell the coordinator.
6. Old saves, `npm run test:affected`, `npm run smoke`, solid checker (mark 917c48a7ba) with his ways through the building, `.claude/tasks.md` and GEMINI.md: not run, not touched.

## Tool
`scripts/la-motors-look.cjs _site <fast|balanced|high> <out> <hour> <views|->`: pictures in the lot's frame (units); with `-` it stays open and takes lines of views, `hour 20` switches the time. A game takes about a minute to build here, a picture 8 to 12 s: keep one open.
