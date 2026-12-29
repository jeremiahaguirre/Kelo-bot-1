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
