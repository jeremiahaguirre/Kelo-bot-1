Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/solid-world4 (Solid world #6, 2026-12-23), from trial/eightythird d9b69df0

Commits on top: fee8a10 (out of a heap), 5ad4635 (round his bicycle, the clip), 9272a7a (out of one part of a big machine). Affected tests passed: 2354 at 5ad4635, 452 for js/solid.js at 9272a7a. The count below was run again on 9272a7a. Full gates, frame time and an old save: NOT run.

A. Count with LA=1 (checker 410a7ab1e8), live main 58f2e90c against the trial: he 96.0 s in things / 0.4; vehicles 0.0 / 0.0 (these parts are walks). built3 0.3 / 0.4 and arms 0.0 / 0.8: he starts in the wall by the staff door. town3 and town4 do not exist. Shoreline "not reached": the place moved from (4.2, 10.2) to (4.2, 15.1), 1 m deep in the lake; he stops ankle-deep. The place wants moving (js/agent.js TOWN_LOCATIONS), not cured.
B. He was stuck for good in the heap (196,-68) and the bunker (134,-12); js/solid.js solidYardFrame lets go of what he stands in, solidTileWhat by the same rule as solidAround (solidModel). All five pockets: out and home, LA on and off.
C. Probe, one run each: from his house by train to LA and back over the platform. Bike, e-scooter, forklift over the crossing (92 to 129, -22) both ways. (134,-22) is INSIDE the plant's bunker wall: no goal for a test. play-check seed 5: over the railway 18 s, home 32 s, no page error. The farm gate: he opens, goes through, shuts, walks home; waitForArrival ends at each step of it, so a test must ask again.
   Cured on the way: beyond the planning grid (x over 88) he went 16 to 22 u round his own bicycle (js/scene.js findPath, fine search first).
D. fix-solid-world4/hand-bench-live-left-new-right.mp4, 7.7 s, half speed, looked at. Same walk, same clock: live an arm in a thing in 17 frames, new 0.
E. far-walls-rich.js (14 farm buildings, quarry stage 5, 7 creations, 19 vehicles): 13 squares, 43 u2, the known pockets and two new: (329,-68), between the gangs of the disc harrow, cured; (50,-26), a lane behind the welding stand: NOT cured, he stays there; live lists a box over it, so he does not walk in, but live walks out when put there.

Next
1. F, stairs: not the wall. shop23 2.9 s is his THIGH in the treads ahead on the flights floor 2 to 3 (44 degrees), north12 0.7 s a shin where a flight ends. Handrails are 0.38 to 0.39 off on both sides, he is in the middle. Cure in js/kelo-ik.js. Hands: 7.8 s of 15.0 in shop23 are along the front wall at the head of the stairs, he at (47.38,-0.01), wall face z 0.32: move that line (WS_STAIR_HEAD, js/workshopbuilding.js, ask its owner). north12: 4.4 s of hands is a parked e-scooter, not looked into.
2. Twirl, Marshmallow, Explorer on the way into the fold: not begun.
3. (50,-26) above.

Commands: fix-solid-world4/: tab.cjs (main and new side by side; expects ./A/<site>-<part>.json), clip.cjs, and plays for ../fix-solid-world3/probe.cjs <site> <play>: pockets.js, pockets-rich.js, rides.js, train.js, far-walls-rich.js, stair.js.
Traps: a vehicle put where another stands goes nowhere. The grid ends at x = 88: cells beyond it wrap round.
