Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/solid-world5 (Solid world #7, 2026-12-23), from trial/eightythird b5182812

In: BUG-318 and the shoreline place (f254bb2f), solidWithin (56bc3c6, js/solid.js), checker parts bridge1 to bridge4, bridgeoff, stairs, stairsnorth.
Affected tests: 4707 passed at f254bb2f, 680 for js/solid.js at 56bc3c6, 0 failed. NOT run: full gates, frame time, an old save.

A. js/railbridge.js railBridgeWay (called from findPath): a walk that starts up on the bridge, or ends on a ramp, is planned with every open span at the road's level (railBridgePlan); no way so: by a ramp's foot, chosen by one measure so that he does not turn to and fro. On foot, bike and e-scooter only. bridge1 to 4: 0 touches.
solidWithin: inside = an odd number of faces to all four sides and up. +x alone had him "in" the ramp's coping on 119 of 510 open spots.
B. On 0f9cb6ec or older trial heads: yard3, built3, sunsetThreads 0. Left: drive2 0.2 s (climbing out of the mixer he passes a bollard at (27.1,-9.9); a clear spot to step down at did not cure it, it is halfway along the climb); lawalk3 0.1 s (foot of the LA station bridge's stairs). (50,-26): out in 23 s after one failed try; not played with the farm and quarry built.
C. Stairs, NOT merged, stairs-ik-not-merged.patch (js/kelo-ik.js keloTreadShift: a foot lands with its heel behind the nosing and the shin off the next riser):
   three times up and down, before / with it: stairsnorth 0.4 / 0.1 s, stairs (Workshop) 0.8 / 1.0 s. Worse there, so not in. Slip of the planted foot and jumps: not measured (slip.js). Its affected tests: stopped after 181, 0 failed.
   Most of the Workshop's is not the treads but the head of the stairs: he turns at (46.2,-0.07), 0.39 from the front wall (face z 0.32), a thigh and his hands in it (hands about 2 s of the round). WS_STAIR_HEAD 7.02, js/workshopbuilding.js: rails end 6.65, glass 7.42. Ask its owner, or turn him later or shorten his step there.

Next: 1. the Workshop's stair head, then the patch again. 2. lawalk3. 3. day 0.9 and flight 0.6 (the parked airplane's wing). 4. Twirl, Marshmallow, Explorer into the fold: not begun.
Driving #33 puts a change into js/solid.js solidTileSteps (a dock's deck was a wall to his planner), agreed.

Tools (fix-solid-world5/, for ../fix-solid-world3/probe.cjs <site> <play>): q.js plans over the bridge; shp.js shoreline; lane.js (50,-26); yp.js, yg.js boarding in the north yard and by the garage hall; slip.js feet on stairs. stairs-trace.patch: the stairs part writes every frame with a leg in a step.
Traps: turning a vehicle by hand needs its mesh's rotation too. (123..127,-98) under the deck is platform and pier: no place to put him.
