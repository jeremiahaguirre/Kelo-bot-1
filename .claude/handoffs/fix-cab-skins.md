# Cab skins #4 (BUG-573), branch fix/cab-skins. Not live, no PR.
State of the checks: see the last lines ("Checks"). Results: `fix-cab-skins/now.json` (cab: skin: [head cm in, seated, out, s in, s out, limb cm in, seated, out]) and `tests/cab-skins.json`.
## What is in
- Every skin's own or shared way of bowing at 18 cabs: `KELO_BOW` in js/kelo-cab.js, `[u, ahead, aside, nod, knees, look]` (look: head turned aside, + to his left), `.big` for four skins, `.own[skin]` for pairs that needed their own.
- Helicopter: a real hinged door (js/cabdoors.js `KELO_DOORS`, `brisk`: the first part goes quicker).
- `KELO_DOOR_LOOK` / a door's own `look`: where he looks while he shuts the door from the ground.
- `tests/cab-skins.test.js` holds it. Change a table and it fails for that cab: measure again (`scripts/cab-skins.cjs`, LIMBS=1, all 30 skins), then `node scripts/cab-skins-keep.cjs <results> <live results> write`.
## Findings
- HE LOOKED AT THE CAMERA (js/kelo-ik.js, up to 0.48 rad when it is nearer than 12 u) while he got out. With the new follow camera (BUG-647, stands further off then) the glance stopped and at the grain truck hats went 14 cm into the door he was shutting. The earlier good numbers there were luck. Now he looks past the door on purpose and never at the lens while he climbs. Lesson: whatever hangs on the camera is not measured until it is made independent of it.
- One run is not a number: the same skin varies by several cm (solar_flare at the mixer 0 to 13.9 out). Search on the mean of three, confirm with three fresh ones.
- Search on the code that will be measured: merge first, then search.
- Cabs drawn in code before their file came: he held a wheel that was not there (js/vehicleglb.js vglbCabTakes).
- CAM= of scripts/cab-skins.cjs is in RADIANS (0 square to the door).
- Time: the helicopter takes 6.3 s in and 5.5 out, 3.5 and 2.3 on farm-join5 where it had no door; every other cab within 1 s on average.
## Tools (.claude/handoffs/fix-cab-skins/)
own.cjs: searches a bow for one skin at one cab (LIVE=<dir> limits; mean of three; `put <dir>` writes the winners). The other scripts there are of Cab skins #3; the paths in them name a scratchpad: replace.
## Played jobs (LA, seed 7, one at a time; Classic and Dragon)
Forklift, helicopter, pickup, oil change at the truck, field plough, grain truck, paver, paver on the low-loader, bulldozer: played to their end. Bulldozer as Dragon failed once on an earlier commit (the low-loader's drive to it ended false), good on the last code. Excavator: home false, the same on trial/update4c without this branch and with fix/whole-roads b1db8e020 joined in. Hands off the wheel for some frames: they are on the door (the watch of scripts/all-jobs.cjs says so now). He in the low-loader's frame: its wrong side, see .claude/tasks.md.
## Steps
KELO_STEP_BALL and the excavator's first step inside obey tests/step-ball.test.js and tests/climb-inside.test.js. A bow is searched with these fixed; not the other way round.
## Checks (code 758763cdb, joined with trial/update4c 0e15a8fb2)
- test:affected --base origin/trial/update4c: 184 of 184 files; tests/bundle-load and tests/guard-names 6 of 6. (tests/la-entry.test.js measures milliseconds: 59 ms once with browsers beside it, good alone.)
- smoke 0 page errors, build:site and build:web good. Live's saves (plain, in LA, farm whole and half, opened quarry, 30 skins): all load, nothing lost, 0 page errors.
- Frame time beside trial 3123fbb64 (code 99b6628b1, high): town -1.9 %, drive +0.1 %, seat1 -1.9 %, seat2 -1.4 %.
- Cab numbers: twelve cabs measured at 81b8fb8b7, six (dozer, tractor, combine, tandem roller, excavator, forklift) at 99b6628b1; later merges touch no cab file. Seven of the ten jobs were played at eff8adb58, before the last step values.
- Sheet: fix-cab-skins/cabs.jpg (before, now).
## Left, and why
27 of 1080 ways over 10 cm (node scripts/cab-skins-keep.cjs <results> <live>): wide hats and big heads (combine 8, dozer 5), Aurora's antlers (dump truck out 13.9, live 0; grain truck out 10.5, live 0), Dragon's snout (dump truck in 12.2, live 0; grader in 11.3), Nebula Violet (grader in 10.4, wrecker in 12.4). Big tractor on average 2 cm worse than live in, 1.3 out. Classic's head 5.4 at the combine; his limbs over 5 cm for a few frames at most cabs (worst 10.8, grain truck, shin). Helicopter 6.3 / 5.5 s, 3.5 / 2.3 without its real door.
