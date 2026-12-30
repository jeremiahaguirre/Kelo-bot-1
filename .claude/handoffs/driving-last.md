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
## Traps
- `pgrep -f` finds its own shell. A cow in the pen is "ahead" of a vehicle that stops before the fence.
- The farm save (fresh-eyes3b/farm.json) has the pet; the prepared state has none.
## Next
Points 4, 6 and the farm cart's bay (7) of the job; BUG-712's planner: js/farmshunt.js farmToolRouteBy (341.4,-22) to (364.1,-139.6) with the baler finds no way.
