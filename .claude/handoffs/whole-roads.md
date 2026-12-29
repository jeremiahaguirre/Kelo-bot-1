# NEXT after Driving #75 (messages of the coordinator, read only after READY 7f00e8d2; NOTHING of this is begun)
1. BUG-700: practising with the mixer (seed 23, farm save, day 200) he drives into the concrete plant at (190.8,-82.9), between wall and bunkers, and stays ("Parking the concrete mixer truck at its bay", second 4660 to 5244).
   Live the same? What is in his way? The dump truck, tanker and loader out of the plant's yard too. His day: .claude/handoffs/fresh-eyes5b/finds.md on fix/fresh-eyes5.
2. farmland:lane does not end (from trial adfa68c81 on, and at c8ab47493 of this branch): "reaching the lane" 470 to 590 s, the grader before the shut farm gate at (313,-24); true in 1732 s at join #9. Join #12 (session_014qc4kLFKhs7ARKHfQQpifE) looks for the cause.
   NOT played by #75, on no code. Cause not known.
3. fix/cab-skins3 1804c3d69 and the newest trial are NOT merged here (only ad1ac1e1); after the join the closing checks once more.
4. Tractor with plough from the farm to (100,-22), turned back at (299,-21) on trial aa25147: here it gets there, twice (round:farm tractor with plough 291 s, round:tractor and plough 134 s, both 0.5 u off, last js). tow.cjs itself NOT played.
5. fix/smooth-play goes in after this branch and touches the searches under pathOffGridLeg; here drvWideLeg, drvWideSame and DRV_AHEAD_ASKS (24) changed too: look at both.

# Driving #75, branch fix/whole-roads2 (from fix/whole-roads d0fa90a0, fix/cab-skins3 merged). No PR, no AI lines
Plays: LA on, seed 7, graphics High (LEVEL=high: 212 boulders; the test default Low has 43). Tools new in fix-whole-roads/: one.sh, cmp.sh, xj.sh, px.sh, sh.py, mw.js, lane.js, lw.js, west.json, drain.json.
## 1. Fences and boulders
- `meadowSolids` (js/meadowlife.js): the pastures' sides as boxes with their gaps, boulders over 0.25 u as rounds. `drvMeadow` (js/driving.js) gives them to every way over open ground, with the FARM's fenced ground
  (`farmPenGrounds`, js/farmland.js): it was in no list, the way felt along the pasture's wire till its 12 looks were spent and was then taken "tight", straight through it. No way through rails to a place whose gate is too narrow: said so (before: straight through).
  The width is the vehicle's own half and 0.5 (js/scene.js, both calls of meadowFenceWay: `drvMeadowRoom`). Gates: east 3.2 u, west 6.4 u; nothing in the game drives to a place inside.
- Asked of the planner: 7 kinds, ways round and past both pastures and on to the quarry, High: none nearer than its half width to a rail, or to a stone that is not at the goal itself (mw.js).
## 2. Wide machines to West Road: CURED (live: none)
- 6.0 u between the Workshop and its north building (grader 5.6, wrecker 5.2, bulldozer 5.3, low-loader 6.1, and a hand): the only way on the grid. `drvAroundOutside`: with none on the grid, out by one road and in by another (Bridge Lane, round from the west).
  Played there and home (west.json): grader 106 / 89 s, wrecker 89 / 72, low-loader 117 / 73, bulldozer 106 / 547 (home on the low-loader): all true, touch 0.
## 3. Hay wagon: CURED
- Going home with a tool on, it goes to its own place first (`farmYardLeg`), then the tractor alone. Played: true, both at home, 500 s (live false). Also home now: disc, drill, sprayer, rake (they do not fit through the gate, that is said; before they stayed in the yard).
## 4. BUG-672 and BUG-693
- 672: a search stalled at (420,-110), the field road was marked shut, and he was let go of beside the pasture, a blind alley. Now: out of the yard only where the way on does not lead back in; the 4 u strip behind the pasture is no way (`farmPastureBack`).
- 693: the stones of farms cleared before there were heaps were drawn ON the ditch's line (z -351.6); now outside the north line (`farmOldPile`, z -361.4).
## 5. Found on the way and cured
- The combine's unloading spout swung out to its side whenever it drove, over the farm stand, the bins, the plant and the station's roof (live too): js/roadworks.js turned every `userData.auger`, meant for the paver's.
- `MAN_CORNER_LEN` 8 -> 7.8: the farm tractor is 7.87 u; the town's keep-out did not hold for it and it got stuck at the town's edge.
- A trip "to the meadow" with a motor ends on West Road (-58,-9) (`TRIP_MEADOW`, js/trips.js); (-34,-6) is the very edge of where no vehicle goes. Mixer 348 s (525), farm tractor 323.
- `drvAroundOutside` also from one side of the grid to the other (West Road home to the farm).
- Planning: detours are looked for in slices only; on the move the way it is on is kept (`drvAroundKept`, `drvWideSame` only). At the wheel at most 40 ms of planning in a frame (profiled); it was 1.1 s and 0.6 s on the way there.
- Since the boulders and the fence are solid the low-loader's first loading places were gone and it took one beside the rail bridge, 61 u from the site: the loaded rig could not turn out, and let the excavator down into the bridge's wall. Now: no haul under 70 u from a place the machine first crawls to (`LL_HAUL_LEAST`), never let down where its body has no room (`llStandsFree`, js/lowloader.js). fix/cab-skins3 alone has this fault.
## 6. Known, not cured
- The pickup left standing in Pass Road by a play: he waits a minute and takes the long way round, 223 to 296 s against 187 (before there was none and he drove it off). The rule of BUG-657; to drive his own vehicle off first would be quicker (js/drivekeep.js driveLongWay).
- The drill, disc, sprayer, tedder and rake do not fit through the farm's gate: "there false" is right, as on live.
- `farmBoard(excavator)` put beside the gate by a script: false the first time, true the second; on live true at once. Not looked into (boarding, Cab skins #6).
- The grain truck brushes a tree's leaves at (-42,-12), 0.8 s: leaves give way (js/solid.js).
- fix/cab-skins3 has gone on (1804c3d69, READY); here is ad1ac1e1 and its tests/climb-check.test.js. Its newer part holds BUG-696's unfinished work: the join takes it.
## 7. Closing (js as in the last code commit, High graphics, LA on, seed 7)
- 87 plays of the final set (rounds, drives, hauls, 8 refuellings, all farm rounds, trips to anywhere, hay chain of six, west.json, drain.json): 79 true. The other 8: drill, disc, sprayer (two entries each), tedder and rake, "there
  false": too wide for the farm's gate, he says so; the five of `round:farm` all home again. The excavator, bulldozer, paver, low-loader and the farm entries from the tiller on were played on the last js; the first ones (cars, bicycles, mixer, grader, nine farm rounds)
  one commit before it, only js/lowloader.js differs.
- Vehicles touch 0 but for: farm tools on the lane's ramp (Join #10); the cart 0.37 s in the farm's fence at (329,-88) where round:tractor and cart begins (d0fa90a0 0.67, live 1.2 s; not traced); the grain truck in a tree's leaves 0.8 s.
- farmland:drain whole: true, 5532 s, vehicles 0.07 s (a field's soil sheet; 8.6 before), no stones.
- Live beside it, played: big tractor round false there (1230 s; ours 386, true), low-loader round false (ours true, 436 s, its way home 339), combine round 406 (425), trips tractor 353 (323), big tractor 1273 (632), combine 409, 100 u short (577, all the way).
  NOT every entry was played beside live. Slower than 30 %: only the combine's trip, that now goes to the place.
- Affected tests (--base d0fa90a0) 640 files: one failed, tests/climb-check.test.js, stale on ad1ac1e1, taken from 1804c3d69, passes; 49 of 49 again after the last js commit. Full npm test NOT run. bundle-load, guard-names good; build:site, build:web good (web before the last js commit);
  smoke 172 real models, 0 page errors, 0 local 4xx; live's three saves open, nothing lost (dump truck, excavator, grader in update4c's bays, as before).
## Traps
- tj.cjs goes on from an old results.json: delete the folder first. A comment set into a line of code swallows its rest: node --check before the build.
- The checker measured the combine once with its spout out and kept that ("2 m through the farm stand"): now measured with the spout as it lies (scripts/solid-page.js).

# Driving #74, branch fix/whole-roads (Driving #73's and #72's notes below). No PR, no AI lines
## 1. Pulling a rig in beside the road: taken out
Coordinator's decision: driveRigPlaces never found a place in six plays, so it does not go into update 4. A trailer rig or low-loader waits on the road where it stands. Idea for later: it looked only 6 to 24 u ahead of the rig, where the block is; look at places BEHIND it too (reversing in, or where the road has room it has just passed). Code: git show 983a5c9:js/drivekeep.js. Cars and trucks without a trailer still pull in beside the road (driveAsidePlace).

## 2. The two places beside the loading, both cured
- round grader 191 s against live's 151: its bay is another one in update 4 (51.9,-161; live 67.7,-161 right at the street), one planned turn more each way and a longer walk; trial/update4c gives the same 191 s, 3.6 u off. The 3.3 u off: "near enough" (a quarter of its length) ended the drive while it still rolled in; home to a bay it now rolls on while that brings it nearer (js/vehicles.js waitForDriveArrival). Played: grader 0.8 u off, 191 s; wrecker 0.1 u off (3.3 before), 179 s.
- fuel:pickup false on live too: in a full yard the wrecker's OWN bay (-0.5,-161, 16.4 u long) has its nose on the gasoline pump's place. It now draws up alongside the pump (js/fueldepot.js fuelLinePlaces). Played: true, 102 s.
Tests: tests/home-to-the-bay.test.js. Tool: fix-whole-roads/tj.sh <out> <regex> <site..> with trace.js: one entry with every drive note.

## 3. The short plays (LA on, seed 7; entries x:.. in fix-whole-roads/x.json, X=x.json tj.sh)
- Fuel trailer behind the dump truck, the pass shut 1 min: waits on the road, on 2 s after it opens, excavator filled, trailer home: true, 373 s. Cured on the way: it pulled off the road into a place looked for without the trailer (drivePulls: nothing with a trailer, the bowser or a farm implement on goes aside).
- Low-loader with the excavator, all shut 20 min: waits where it was held, arrives 32 s after it opens, true, load on.
- Snowmobile, shut 2 min: said "no way there" and ended: the place he had had a way to (drvState.keepHad) was overwritten by the spot he is told to stand on. Any vehicle could have it. Cured (js/vehicles.js waitForDriveArrival goal0): waits, aside, on 2 s after it opens, true.

## 4. Planning time and frames (code 94eeaec, beside trial/update4c 08a795a6)
- Longest frame from planning, five drives, three past the grid's edge (entry q:plan, PROF=1 names what a slow frame did): 48 ms, before it 139, update4c 107. Not the new check of roads past the edge (it is in no slow frame) but an old search done in one frame when a vehicle under way looks again (drvWideLeg). Made cheaper, same answers: steep ground kept per tile (drvSteepRounds), a box touched by its real reach (js/scene.js segmentTouches); tests/plan-same-answers.test.js.
- Trap: the test clock (CLOCK) counts looks, not time: a search that stops itself by performance.now() seems to take 200 to 360 ms in one frame. q:plan lets it see the real time.
- Whole frames, scripts/perf-drive.cjs, each order once: driving High +0.3 / -1.6 %, Low +0.3 / -2.4 %; standing High +0.4 / +0.6 %, Low +0.3 / -3.9 %; the start +3.6 / -1.4 and +6.3 / -2.0 % (whichever is played second is quicker). Longest start frames alike (57 to 75 against 45 to 65 ms).
- Town, scripts/perf-two.cjs (free running): High +0.7 / -4.1 %; Low against what this branch stands on (69118e0ee) +4.1 / +1.1 %, that against itself +1.4 %. Nothing of ours runs in a frame in which he does not drive.

### 5. BUG-673: held by the parked truck till he gave up (cured, before READY)

- Cause (measured in the play): the planners' size of the excavator was taken once, with its arm held otherwise, and taken again only when the number of
  drawn parts changed. Planned nose 7.18 u ahead, its bucket really 8.77. So a turn was planned 1.6 u too short, the bucket stood 1 cm from the dump
  truck ("deep 0.04" is 4 of the 5 cm the last check keeps), and no plan saw anything there to get away from.
- Cure: `drvReach` (js/driving.js): when a part has moved (`vsBoxes` gives a new list) and nose or tail as drawn stand more than 0.1 u elsewhere, the
  planned length goes with them. Width and turning circle stay; with the house turned nothing changes.
- Play `b673.js` (behind 'garage:brakes KX308 excavator', --group 2, script of fix/every-job): held 0 times (before: over and over, given up), at the
  door in 65 s; the battery job 511 s (735 before). Test: `tests/vehicle-size-arm.test.js`.

### 6. The comparison beside live, and the mixer at the pump

- Alone beside live (72cd2bf4): the rounds of the KX308, low-loader, bulldozer and paver and fuel:KX308 true on ours, false on live; nothing false on ours
  among the 12 played, no vehicle touched.
- fuel:mixer 465 s (update4c 278): held by the fuel trailer it pressed on for the plain place 3 min before the line-up had its turn. `fuelToPump`
  (js/fueldepot.js): the plain way with `oneOf`, then the line-up at once; further than 40 u from the pump he keeps on. Played beside update4c, all 8 `fuel:` entries
  true: mixer 278 s (278), pickup 123 s (false there), the others within 15 s; no vehicle touched.
- `fix-whole-roads/oldsave3.cjs <live site> <this site>`: three saves of live opened here (written, not run yet).
- trip:mixer and farm truck to anywhere are slower (570/233, 589/246 s) because they get there: the mountain bike shuts the only road, he drives it out
  of the way; update4c and live stop 100 u short, "near enough". trip:pickup 292 s, update4c 291 s.
- Finds, on update4c too: a farm tool scrapes the farm lane it is drawn over at x 305 to 313, z -20 to -25 (cart 2 to 8 s, plough 2, square baler 3);
  round:farm compact with balewagon touches for about 300 s at (367.7,-36.8), not looked into.

### 7. The hay wagon in the sprayer (cured, before READY)

- round:farm compact with balewagon stood 270 s with its deck in the parked sprayer at (367.7,-36.8). Not on live, but there it never gets so far (260 u short).
- Cause (seen in the play): the follow camera had faded the deck to 8 % just as the wagon was measured; `vsMeasure` leaves out what is under 20 %, so the
  last check had three boxes, no deck, for good. It can happen to every vehicle and tool. Cure: `vsOwnMat` (js/vehiclesolid.js, also js/liftsolid.js): a
  part is judged by its own material, not the camera's faded copy. The checker (scripts/solid-page.js, solid-page-out.js) was blind the same way: `ownMat` there. Test `tests/faded-still-solid.test.js` (vehicle, trailer, tool, checker). Played: past the sprayer without being held.
- Still open, whole roads farm: with the wagon on it is then held by the big tractor before the machine shed at (339,-90.5) and does not get home.

### 8. Closing checks (game code 4fdb1080)

- Three saves of live (`oldsave3.cjs`: a new day, at the wheel, low-loader loaded and bulldozer dry): no page errors, nothing lost. On the first load the dump truck,
  excavator and grader stand in update4c's bays (the same there, not on live); opened a second time nothing stands elsewhere.
- Smoke: 168 real models, 0 page errors, 0 local 4xx. build:site and build:web good. Affected tests against trial/update4c: 493 of 493 files.
- Planning (q:plan): longest frame with planning in it 51 ms, about 39 of it planning; update4c 141 ms.
- 33 rounds, drives, hauls and 8 refuellings: all true, no vehicle touch, before the fade cure. Played once more on 4fdb1080 with the checker that sees faded parts: 41 of 41 true, vehicles touch 0.00 s (he himself 10.51 s over all 41, no live figure beside it).
  Times: the paver's round is 717 s out (a whole low-loader haul, as before), 94 s home. fuel:low-loader 169 s in a group of five, but alone 93.3 s (update4c 94.9 s).

## READY was adce3863 (joined by Join #10). After it:

### 9. BUG-685: the bicycle's bay in the trucks' lane (cured)

- The overflow places (yard full) keep off roads, but the ground behind the town, the big trucks' way from Pass Road to West Road, is no road. Three places shut it for
  every truck: (24.8,-29.8), (35.6,-29.8), (46.4,-29.8). Cure: `TOWN_BACK_WAY` / `onTownBackWay` (js/vehicles.js), nothing is parked on it. The bicycle's place is now (-4.1,-40.6).
- Old save: it stands there as it loads (no jump); `townBackWayClear` looks every 30 s and he drives it to its place when he is free. Played: home in 49 s, biggest step 0.35 u a tick.
- Asked of the planner in the game (`fix-whole-roads/overflow-ways.js`, played with `probe.sh`): the bicycle on each of the 23 places left, 8 big machines, 11 ways between the lay-by, Pass Road, West Road, the
  bypass, the shore, the garage hall, the Workshop and the far west: no way lost, none over 30 u longer. Other vehicles: tests/town-back-way.test.js (their real size against the lane).
- Affected tests (--base adce3863): 236 of 236 files. No vehicle touch in 5 plays.
- trip:mixer 525 s (570 before), farm truck 516 (589): the bicycle is no longer moved first, the rest is the way to the meadow itself.
- FIND, not cured: with nothing on it the grader, wrecker, low-loader and bulldozer have NO way along that lane to West Road (-38,-25) once the world has loaded (they have one in the
  first seconds, before the drawn things are in). What stands there was not looked for.
- Trap: ask the planner only when the world has settled (90 s of game time), the obstacles went from 1081 to 1288.

### 10. NEXT (coordinator's order): hay wagon home, BUG-672 with the fences, BUG-693. NONE of it begun in code

**Hay wagon home** (round:farm compact with balewagon, false on live too). Read from the trace of the play (build of 4fdb1080's cure): the way there is true. Home: gate, field road, then he
turns into the lane beside the machine shed for the compact's place at (339.2,-162), WITH the 9 m wagon on. At (339.1,-89.7) no turn is found (`rig-plan-none`, 16000 poses, goal of the
piece (331.8,-95.2)); he drives on all the same, is held by the big tractor (its bay: farm metres 17.8, 51.4, js/farm.js FARM_BAYS), backs off and turns about 40 times, gives up.
Idea, NOT tried: as a farmer does it, the wagon first to its own place before the shed (`farmUnhitch`, js/farm.js; place FARM2_IMPL_ROW/DM balewagon 27, 41.2 in js/farm2.js), then the
tractor home alone; in `returnVehicleHome` (js/vehicles.js) when a farm tool is on and there is no way home with it. It may cure others of the farm's 8 lost rounds (not checked). Real jobs
already unhitch by themselves (js/farm2year.js 356, 893): the round is the play that goes home with the wagon on. Moving the big tractor's bay was not looked at.
Trace: `tj.sh <out> '^round:farm compact with balewagon' <build>` with trace.js, about 5 min.

**Does driving know the pastures' fences and rocks?** READ in the code of 26721213b (fix/cab-skins3), NOT played, not merged:
- js/driving.js has no list of them, on either branch. Until they are solid nothing at the wheel knows them.
- On 26721213b the ways over open ground beyond the grid (`pathOffGridLeg`, `findPathNow`) go round the FENCES by `meadowFenceWay`, and driving uses `pathOffGridLeg` there. It keeps 2.2 u from
  the middle for everything driven; the widest rigs are 2.8 u to a side (mixer, grader), the combine 3.25: too little for them. Better: `drvRiding().half` and a hand.
- The ROCKS are in no planner there, only solid as drawn: the last check (js/vehiclesolid.js) would stop him before one.
- To do: merge fix/cab-skins3 on a throwaway tree and play the farm rounds near the pastures.

**BUG-693**: excavator through the stones at the drain. Not looked at. The farm cart on the ramp is Join #10's.

## After READY (coordinator, 2026-12-29), its own small commit: BUG-672, from Join #8
To the hay field's west edge (445.8,-244.4) the tractor with its implement goes north along x 380 and round the BACK of the pasture, through the gap between its fence (z -347) and the field stones (z -350), not by the field road: caught once at the corner post (383,-347), job failed; once 0.37 s in the stones at (387 to 396,-350). Runs: .claude/handoffs/trial-update4c/hay-runs.json on trial/update4c (3be3bb7ae). Wanted: the field road where there is one, never a gap narrower than machine plus implement plus a hand each side. First see whether this branch cures it: hay chain mow, ted, rake, round bales, square bales, two seeds.

# Driving #73, branch fix/whole-roads (Driving #72's notes below). No PR, no AI lines
trial/update4c (69118e0ee) is merged; bundle-load and guard-names 6 of 6. NOT READY: steps 4 and 5 of the job are open.
On the last code (983a5c9): affected tests (--base trial/update4c) 367 of 367 files; build:site and build:web good, smoke 168 real models, 0 page errors, 0 local 4xx
## 1. The long wait, played (LA on, seed 7, barrier by script)
Airplane's trailer: 20 min shut, on 4 s after it opens, true. Low-loader with the excavator: 2, 4 and 6.5 min, true; the 20 min one seen to minute 11 only. Hunger (trailer), thirst (low-loader): out, back in the seat after 150 s, on, true. No way at all: 20 asks, one drive, card "No way there with the ...".
(b) the rig beside the road after 30 s: NEVER happened in 6 plays, driveRigPlaces (js/drivekeep.js) found no place (it only looks ahead of the rig, where the block is); it waits on the road. Unseen, so unproven.
Cured: the loaded low-loader waits at once (backed off up to four times first, 130 s of searching each: js/vehicles.js roadShut, js/lowloader.js joined). Roads past the grid's edge (drvChainRoute, drvOutsideRoute) laid round what stands on them or known shut (js/driving.js drvChainOpen); 290 roads with nothing on them unchanged. A save in the wait has the vehicle where it waits (driveStandsHere); opened again he towed the airplane on by himself.
## 2. Not covered before
Covered already, read in the code: landfill, disposal pit, practice, trips on wheels. Fuel trailer: its own drives do not wait, each falls back on fuelDriveTo, which does; NOT played. Closed: tripDrive's legs off the road (driveWaitOpen) and the snowmobile in driveVehicle; unit tests only.
## 3. The lost ones, each alone, ours / live
- round:KX308 excavator: true 134 s / false. Its loading place was chosen on foot beside the rail bridge, where the rig is shut out (js/railbridge.js railBridgeForMotor).
- trip:dump truck: true 479 s / turned-back. His bike in its own place (25,-30) shuts the lane to the meadow; he takes it clear now (driveClearPlace).
- there on both: mixer 117/110 s, grader 102/82, e-scooter 47/42, mountain bike 50/50. bulldozer 87 s / false, its round true / false. drive:excavator 79 s / false.
- round wrecker true, 3.3 u off its bay / true, 3.9 u. round grader true 191/151 s, 3.3 u off / 0.4 u: not looked into.
- drive:paver there 725 s / false: a whole low-loader haul.
- OPEN fuel:pickup truck: false 313 s at (-9,-152) / false 46 s. Not traced.
(Played on: the round of the excavator, paver, fuel f7979f9; the dump truck's trip on the commit after it; the rest on ca381bd.)
## Next
fuel:pickup; then step 4 (30 entries beside live, smoke, both builds, three old saves, planning time, frames) and step 5 as in the job.
Tools (fix-whole-roads/): two.sh <out> <regex> entries alone on ours (B=) and live; show.py <out>; keep.tpl.js + mk.py + pj2.sh plays (DAY=200 PREP= for the list's own state, else quarry in winter); resume.cjs opens a save (SNAP) with his will on; chain.js roads with nothing on them.
Traps: a barrier needs obstacleVersion++ and must be put back when the game lays its obstacles anew (keepW in mk.py), else a way through it is found; its picture must not be in the drawn map (userData.vsVehicle).

# Driving #72, branch fix/whole-roads (Driving #70's notes: fix-whole-roads.md). No PR, no AI lines
Rule of BUG-657: js/drivekeep.js (its head says how), called from js/vehicles.js driveVehicleRun, js/rigplan.js rigTow, js/farm.js farmDrive (only on the road, not between the farm's buildings). oneOf: one of several places tried in turn.
Also for it: Pass Road shut is known from afar (drvPassRound, DRV_PASS_SHUT); roads past the grid are laid round what stands on them, or the next road over the edge (drvRoadClear, drvEdgeRoute); what is found stays while a question asks another (drvAskAhead).
Played (LA on, seed 7; keep.tpl.js + mk.py + pj2.sh in fix-whole-roads/; picture sheet keep-657.jpg): pickup, road shut and another open; everything shut and open after 2 min; from the start; his own grader in the only gap (he drives it off); the short way shut 30 s (waits 21 s) and for good (long way after 40 s); truck with the airplane's trailer shut 30 s and 2 min; low-loader with the excavator, all shut 2 min. Each ended true at the same place.
A wait ends after 15 game min (KEEP_MAX_MS): the drive is false then and the job itself waits and asks again.
BUG-653, 654, 659: cured, see the commits.
Tests: affected (--base 0a9988a60) 356 of 663 files: all pass but tests/guard-names.test.js (2, faceGear: the WIP commit fb4cae269 is in the trial, js/facegear.js not loaded; coordinator told) and tests/mount-after-climb-out.test.js (cured, 760c02e). Smoke 168 real models, 0 page errors, build:site and build:web good on 760c02e.
After 760c02e only the pass check looks at fewer obstacles (js/driving.js drvPassRound).
NEXT: 1) (stopped, see the end) 94 jobs beside 0a9988a60 (pf.sh shows the command; --only '^(round|drive|haul):|^trip:(bike|pickup|dump truck|scooter|mixer|grader|excavator|paver|tow truck|bulldozer|low-loader)|^farm2:haul', groups of five, about 2 h with two pages). A job false or over 30 % longer: play it alone on both. 2) three of live's old saves. 3) frame times: planning was NOT measured (no frame over 50 ms from it, whole frames at most 2 % more). 4) paver haul far after the last changes. 5) step 4 of the job: home 11 and farm 8 as whole roads, BUG-600, 605, 606: not begun.
Finds without a number: on the way north round the farm a road passes the ultralight airplane's wing (about (203,-173)): held once, 3 to 5 s, then round it. Farm truck stands slanting at the east gate as it stops there.
Traps: a barrier tagged parkedMachine is seen by the grid only, not by the ways past it nor by js/rigplan.js; use solid ones there, or real machines. Pictures in the play page need TAG=<name> (draws are off else).
## The long wait (Driving #72, coordinator's word: the small step is enough for update 4). Written, unit tests only, NOT PLAYED: Driving #73 plays it
js/drivekeep.js. a) While something that can go away shuts the road the drive never ends; he stays in the seat, card "Waiting for a clear way with the ...". The only end is after 15 min when one of his own machines shuts it that he can't drive off (broken down, or he has a trailer on: move is false in rigTow and farmDrive).
b) (TAKEN OUT by #74) After 30 s a trailer rig / low-loader is driven forwards to a pose all of it off the road (driveRigPlaces), only on the grid and only with room, else it stays. Least sure part: look at it first.
c) Fullness, hydration or health under 15 (and he knows the need, and is not in LA): out, eats / drinks / sleeps, back to the same vehicle and seat, the same drive goes on (driveSeeToHimself). His job's busy flags are off meanwhile. Broken or gone when he is back: false, the vehicle stays where it stood.
d) No way even with nothing parked: he says so; the same drive asked again within a minute with nothing moved is false at once, without getting in (driveNone).
A reload in the middle of the wait: not looked at.
Play: all shut 20 min with the trailer (kp-tr2 in mk.py with 1200000 for 120000), the low-loader (kp-le2), hunger in the wait (state.fullness = 10), then open.
e) What a caller does with false, read in the code (not every one of the 80):
- quarry: agendaWait 10 min, kept. Road works: 'unreachable', agendaWait 5 min, kept; grading and drains give the same to it. Ditches: go on by another way (earthBaseDrain).
- farm: farmRouteWait, 5 min, kept. Supplies: 30 min, kept, the next trip on foot. Grain sale: false, the delivery stays on F.deliveries.
- plants: dug rock stays in the truck, false. Hot asphalt: false, it cools and is wasted after 45 real min. Concrete for a pour: false, a place he chose himself is left for a day. Assembly footings: the pour is taken off the list, the part "waits".
- low-loader: the load stays chained on, "I'll finish the haul later". Forklift: gets off, false; a pallet carried is tried twice. Quarry machines: rig home, false.
- trips (js/trips.js tripStop): dropped, NOT kept, some say "turned back". Practice (js/skills.js): dropped. Landfill, disposal pit: false, dropped. Fuel depot: false; home again is tried by a second way.
- LA: no driveVehicle in js/la*.js; he goes there on foot and by train.
- Not covered by the rule: the fuel trailer's drives (opts.towArtic, opts.planned) and js/trips.js tripDrive.
Later, not for update 4: doing something else on foot meanwhile with js/findaway.js wayKeep. It asks for his way on foot, and begins the job from its start.
Comparison with 0a9988a60 STOPPED on the coordinator's word (join #8 plays the same entries): 33 of 188 plays finished, code of 760c02e, 0 entries on both builds. List at the end.
Known until the next trial is merged: 2 faceGear failures in tests/guard-names.test.js; run it and tests/bundle-load.test.js by hand. For part 4: the mixer's tour home from (210,-21) to (183,-59), .claude/handoffs/fresh-eyes/mixer-practice.js on fix/fresh-eyes.

## What the stopped comparison had (in groups of five on one page: a false may only be a taken parking place at (100,-22); none played again alone)
- 760c02e | drive:dump truck | there | 77.4 s | vehicles touch 0 s | alone False
- 760c02e | trip:bike | true | 143.8 s | vehicles touch 0 s | alone False
- 760c02e | drive:pickup truck | there | 53.4 s | vehicles touch 0 s | alone False
- 760c02e | drive:KX308 excavator | false | 106.7 s | vehicles touch 0 s | alone False
- 760c02e | drive:concrete mixer truck | false | 119.8 s | vehicles touch 0 s | alone False
- 760c02e | trip:pickup | true | 290.7 s | vehicles touch 0 s | alone False
- 760c02e | trip:excavator | cannot | 0 s | vehicles touch 0 s | alone False
- 760c02e | drive:motor grader with a 14 f | false | 86.2 s | vehicles touch 0 s | alone False
- 760c02e | trip:dump truck | turned-back | 86.9 s | vehicles touch 0 s | alone False
- 760c02e | trip:scooter | true | 54.9 s | vehicles touch 0 s | alone False
- 760c02e | drive:low-loader: a heavy-haul | there | 99.9 s | vehicles touch 0 s | alone False
- 760c02e | round:dump truck | true there true 11.8 u off 81 s, home true 0.5 u off 52 s | 132.9 s | vehicles touch 0 s | alone False
- 760c02e | haul:paver | true out true 3.4 u off, on the deck 0 s of 60; home true 0.4 u off, on the | 108.1 s | vehicles touch 0 s | alone False
- 760c02e | haul:paver far | true out true 10.8 u off, on the deck 0 s of 129; home true 0.0 u off, on t | 210.1 s | vehicles touch 0 s | alone False
- 760c02e | round:Stand-up electric scoote | true there true 10.0 u off 46 s, home true 0.0 u off 43 s | 89 s | vehicles touch 0 s | alone False
- 760c02e | round:pickup truck | true there true 0.5 u off 38 s, home true 0.5 u off 33 s | 71.2 s | vehicles touch 0 s | alone False
- 760c02e | round:KX308 excavator | false there true 0.5 u off 79 s, home false 124.2 u off 159 s | 238 s | vehicles touch 0 s | alone False
- 760c02e | drive:tracked asphalt paver wi | there | 730.3 s | vehicles touch 0 s | alone False
- 760c02e | drive:heavy wrecker tow truck | there | 77 s | vehicles touch 0 s | alone False
- 760c02e | round:concrete mixer truck | true there true 0.5 u off 116 s, home true 0.4 u off 91 s | 206.6 s | vehicles touch 0 s | alone False
- 760c02e | drive:mountain bike | there | 57.3 s | vehicles touch 0 s | alone False
- 760c02e | drive:Stand-up electric scoote | false | 191 s | vehicles touch 0 s | alone False
- 760c02e | round:motor grader with a 14 f | true there true 0.5 u off 102 s, home true 0.8 u off 89 s | 191.5 s | vehicles touch 0 s | alone False
- 760c02e | round:tracked asphalt paver wi | true there true 0.5 u off 123 s, home true 0.5 u off 66 s | 188.3 s | vehicles touch 0 s | alone False
- 760c02e | round:heavy wrecker tow truck | true there true 0.4 u off 106 s, home true 3.3 u off 73 s | 179.7 s | vehicles touch 0 s | alone False
- 760c02e | round:mountain bike | true there true 0.4 u off 50 s, home true 0.5 u off 38 s | 88.6 s | vehicles touch 0 s | alone False
- 760c02e | drive:bulldozer | false | 304.8 s | vehicles touch 0 s | alone False
- 760c02e | trip:bike to lake | cannot | 0 s | vehicles touch 0 s | alone False
- 760c02e | round:electric forklift | true there true 0.5 u off 51 s, home true 0.5 u off 36 s | 87 s | vehicles touch 0 s | alone False
- 760c02e | trip:bike to anywhere | true | 69 s | vehicles touch 0 s | alone False
- 760c02e | trip:pickup to lake | cannot | 0 s | vehicles touch 0 s | alone False
- 760c02e | trip:pickup to anywhere | PAGE page.evaluate: Target page, context or browser has been closed | 0 s | vehicles touch None s | alone False
- 760c02e | round:low-loader: a heavy-haul | PAGE page.evaluate: Target page, context or browser has been closed | 0 s | vehicles touch None s | alone False
