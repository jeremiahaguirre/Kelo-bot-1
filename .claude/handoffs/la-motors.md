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
