# Quarry shift #2 (2026-12-28), branch fix/quarry-shift2 from fix/quarry-shift + fix/whole-roads 8d6dcf7f. No PR
## Done, on the branch
- BUG-589 drilling: js/quarrydrill.js + tools/blender/vehicles/rockdrill.py (assets/models/vehicles/rockdrill.glb), sized after the AirROC T35 (5.75 x 2.48 x 2.43 m, 4.8 t, from a search summary); feed, steels, panel, engine est. Parked at QD_PARK (-152,-252); he walks it up by its two levers, 4 holes 7.3 m deep in 5 game min, and back. Holes: state.quarry.holes, gone with the blast. quarryCharge: one stick a hole, on his knees. Where it stands: state.quarry.drill; how long he has drilled: shiftWork.drill.
- BUG-590 way up: quarryBenchRoad (cut into the terrain, 25 % at most, level across), quarryFootWay (js/scene.js findPathNow asks). Pit's east edge no longer a 0.9 m step (js/quarry.js quarryDugAt).
- BUG-591: js/vehicles.js workFromSeat (= js/quarry.js quarryInSeat). In the seat now: excavator of the dirt haul; tipping at the Disposal Pit / dirt tip, lake, plants (tipBoxFromSeat), road works and runway (rwTipTruck), quarry.
- BUG-593: js/shotrock.js: heap at the face, bucket, tray, heap at the crusher. The truck backs up to the hopper (rotY PI at crusher.x - 13.6; can't it, nose first as before).
## Played (seed 7, High, face 4, no LA)
Drill row 277 s; charging to "All clear" 192 s; loading, haul, tipping, crusher started 228 s and 290 s; a dirt haul to the pit 185 s. Each part by itself, never one whole shift in one run. In the 228 s play the truck did NOT get backed up and tipped nose first; from a truck set beside the excavator it did.
## Not done
- One whole shift, twice in a row, with and without LA (qs.run). Old saves. A shift broken off and taken up again (reload in the middle of the drilling). Frame time against the base (limit 2 %). Snow. Faces other than 4 are only in tests/rock-drill.test.js.
- Step 3's list of other machines working with nobody in them: read in the code only (list below); audit.js (a frame hook that writes down every part that moves with nobody in the seat) was only run on the dirt haul and the loading. Run it over road:, farm:, plants, forklift, mega: jobs. The road works', lake's and plants' tipping is changed but not played.
- Step 5 shift.jpg. Step 6 BUG-592 (-280,-60). BUG-594: drvSize not looked at, no line for Driving #65 yet.
## Found, without a number
- microPose 'kneel' (js/blasting.js, road blasting) plays nothing: no clip has that name; keloDoing('kneelOver') does.
- The rock lies at the foot of the hopper: its rim is higher than the tailgate, and nothing lifts the rock in.
- After the blast the drawn ground at the face has striped walls (stretched picture) until the shift's end; the same on the base.
- A dark arch stands on the pit's middle terrace (about -243, 12, -255), an unnamed Group; not traced.
- The base for roads is in the truck without anything loading it (js/roadworks.js "Loading crushed base at the stockpile").
- The shot is blasted at the topmost face, the rock appears at the foot of the lowest bench (quarryMuckAt).
## Tools (fix-quarry-shift2/), copy into <scratch>/t after trial-update4/setup.sh
boot.cjs <site> <out> <script.js>: boots, prepares PREP (default quarry), runs the script (out, C, wait, shoot(name, eye, at, fov)). d2 drill, d3 charging and blast, k kneeling, load loading to crusher, tip the haul alone, haul dirt haul, audit.js, sheet.py. Blender needs apt python3-numpy.
Pictures: drill.jpg, rock-dig.jpg, tip.jpg.
## Tests
Affected tests against origin/fix/quarry-shift: one failure (tests/job-recovery.test.js, it blocked only the first of the two tries to the crusher), cured and run again by itself with the quarry, drill and blasting tests, all pass. Not run again as a whole. Smoke clean, build:site and build:web good.
