# BUG-265, the plan on paper (Solid LA #3, 2026-12-23). Nothing of it is built; it waits for Jeremiah's word
Measured on trial/seventyeighth, natural ground without a farm. 1.6 u = 1 m.
- Survey, main and trial alike: east level 2.9, 34,000 m3, refused (climb 0.35, limit 0.30); west level 54.7, 288,000 m3, 50 m of relief, taken.
- East: farmSurveySite counts the climb over the 8 u of the lane from level 0.05. But the farm's own bank (FARM_BLEND, 30 u) reaches past the lane's start and carries the climb: 2.85 u over 30 u, at its steepest about 1.5 x 2.85 / 30 = 0.14, 1 in 7 (worked out, not measured on a graded farm). So the sum is wrong, not the place: count lane + bank, the level may stay.
- farmLandAt grades the lane for z -142 to -90 only. East (z -24 to -22): lane on or off, the same ground; harmless there, the bank does it. West (z -170 to -395): never graded.
- West, today's line graded evenly: 265 u, 1 in 5, about 30 u above the ground before the farm's own bank begins. Not good.
- West, new line: 686 u (429 m), nowhere steeper than 1 in 8, at most 2.4 u of bank and 3.1 u of cut, 0.9 on average (west-lane-route.cjs, 6 u squares):
  182,-170 (0) / 158,-212 (2) / 188,-272 (3) / 212,-326 (6) / 230,-374 (9) / 260,-434 (14) / 278,-482 (18) / 290,-536 (24) / 284,-596 (32) / 290,-656 (39) / 296,-668 (47) / 314,-680 (54). The last stretch runs up the farm's bank and wants smoothing.
- It ends at the WEST fence about z -680, not at today's gate in the south-west corner: a new gate there, and a way from it to the yard on the east side. Between fence and fields the west headland is only 4 m wide: whether a track fits, or the fields give way (old saves!), is open.
Not checked: trees and things in the way (the probe found none in worldObstacles, but trees may be in another list; a forest is laid out at x 170 to 330, z -620 to -420, the lane goes through it); whether hauler (22 u), combine and forklift get round the bends with the planner; the helipad's clear zone and the LA-on approach (FARM_HAUL_WEST_LA ends at 182,-170); the look.
Repeat: node dbg.cjs <_site> west-lane.play.js west > plan.out; node west-lane-route.cjs plan.out 0.125
