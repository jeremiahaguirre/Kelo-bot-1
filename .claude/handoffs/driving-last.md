# Driving #76, branch fix/driving-last (from fix/whole-roads2, trial/update4c 5d8a4a8 merged). No PR, no AI lines
Tools: driving-last/ (set S in run.sh, res.py and the paths first; tj.cjs is all-jobs with `--save <json>`: opens a save and leaves out the prepared state). `run.sh <out> <regex> <site> [x.json]`, `res.py <out>`; the mk*.js write the x.json plays.
## Cured
1. BUG-700. The practice goal was up on the rail bridge. From beside no LA road he got the way of a man on foot, blind to the truck's width and to what is only drawn, between the plant's bins. js/driving.js drvChainRoute: over open ground to a road at one of the bridge's feet, for its width (`foot`), or "no way"; down from it the same (`down`); a truck over 8 u goes on the way it faces up there (`DRV_BRIDGE_BACK`). js/skills.js: practice ends at its own bay (it crept 2 to 5 u each time). tests/bridge-foot-truck.test.js.
2. The grader stood on the bridge's deck held by the abutment 13 u below (live too): js/vehiclesolid.js vsInDrawn, over the open spans only the true shapes count.
3. BUG-710. js/vehiclesolid.js vsLivingNear (pet, robot friend, cows, hens, LA's people) in the last check and in the look ahead; vsAskAside; js/companions.js companionInWay: up from rest and aside. tests/living-in-the-way.test.js. A cow or hen before a driven vehicle: code only, not played. He drives nothing in LA (read, not played); LA's scripted traffic was not looked at.
4. js/farmhaul.js: the hauler waits for no cow past where it stops (behind the pen's fence); its cattle stand on the tilted floor.
5. Own machine that makes the way 1.5 times and 120 u longer: driven off at once (js/drivekeep.js keepShift). Unit tests only: in the play with the pickup in Pass Road both builds simply drove round it.
## Nothing to cure
- Tractor with plough (345,-22) to (100,-22): true 104 s (live 107). drive:tracked asphalt paver: there, 115 s.
- BUG-697: the touches in ship and sell a calf are the cow aboard against her own trailer on the ramp, 0.07 to 0.2 s, still there.
## Closing before the last merge (e6f56c6): all 64 round/drive/fuel, seed 7, High: 56 true, vehicles 0.00 s; the 8 others: drill, disc, sprayer, tedder, rake, too wide for the farm's gate. Played four to a page nine more fail, alone all true.
## Closing on the merged code (2e843da, js the same at READY)
- Affected tests 287 of 287 files, bundle-load and guard-names 6 of 6, both builds, smoke 174 models, 0 page errors, 0 local 4xx. Full npm test NOT run. The 64 round/drive/fuel entries were NOT played again after the merge.
- Bridge (mixer to three places, from the wedged place, grader), six dog plays, four cattle jobs: all true, driven vehicles 0.00 s; the livestock hauler 0.24 s (its own cow).
- 58 trips: 30 true; the 28 others give the same answer on live (24 refused at once, excavator twice and scooter to the mountain turned back, snowmobile to the lake waits for gear: "waiting-for-gear"). Touch 0 but the grain truck 2.1 s in a tree's leaf cards (-43,-11), live 0; leaves give way by the game's rule.
- That trip is slower than live: 371 s against 246 (live's own way was not compared). Rounds, drives and fuel were not played beside live here; Driving #75 did some.
- Three saves of live: 0 page errors, nothing lost, opened again the same; dump truck, excavator, grader in update 4's bays.
- Planning (q:plan, High): route search at most 36 ms in the slow frames profiled; one frame of 55 ms had 43 ms in the driving step, not in the search, not looked into.
## Traps
- `pgrep -f` finds its own shell. A cow in the pen is "ahead" of a vehicle that stops before the fence.
- The farm save (fresh-eyes3b/farm.json) has the pet; the prepared state has none.
## Next (for Driving #77; nothing of it begun in code)
- a650eed is trial/update4c deda77c merged on top of READY A (b05f916): NOTHING was tested or played on it.
0. FIRST (coordinator, 2026-12-30, before BUG-712; READY A b05f916 went to join #14):
   a) trip:farm truck to anywhere: ours 371 s (362 alone), live 246 s. Lay live's way beside ours (where, metres, standing, turning). If ours is the lawful one by road and live's goes over grass or through something it stays, said with numbers. And a way that keeps clear of the tree: 2.1 s in the leaf cards at (-43,-11) (scatTree, one of those near (-41.3,-1.1) or (-46.6,3.0); vsRecsOver finds nothing there, so neither the planner nor the last check sees them); live 0. Not by cutting the tree.
   b) a cow and a hen before a vehicle he drives: one play each (like mkdog.js).
   c) q:plan, truck to (72,-60) at 215.1 s: a frame of 55 ms, 43 in keloLocomote and none in nextPathDirection: what it is, if quickly found, else noted.
   The play with the pickup in Pass Road is good as it is.
1. BUG-712's planner: js/farmshunt.js farmToolRouteBy from (341.4,-22) to (364.1,-139.6) with the round baler finds no way (32000 places looked at, dead end at (334,-134), told by join #13), though he drives that way out. Only read so far; `farmToolRoute.why` says where it stopped.
2. Point 4 of the job, from .claude/handoffs/fresh-eyes5b/finds.md: tow truck to and fro and out, in, out (seed 23, 5798 to 5882); 38 s in the excavator that stands in its place (7718); grader "home", down, up, 85 m elsewhere (8870); grain truck turning in the ripe crop (7248); airplane in the air 2 s after it stood (6550).
3. Point 6: farmBoard(excavator) false the first time beside the gate. Point 7: farm cart in the fence at (329,-88), 0.37 s (0.00 in this branch's 64 plays); the cow aboard against her own trailer.
4. A play for the own machine that makes the way long (keepShift), and for a cow or hen before a driven vehicle.
