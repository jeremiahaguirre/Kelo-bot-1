# fix/solid-world11 (Solid world #13, 2026-12-24), from fix/solid-world10 3a09d1fc (base trial/eightyfourth)

All live runs: the checker's clock, before = 3a09d1fc, the same walk or job in both. Hydraulics, bed and pictures on High; the feet numbers on Low (one early run on High gave the same 15.4 cm before).

## Cured
- BUG-467, his head in the machine at the garage hydraulics (js/basements.js reachPose, js/oilchange.js oilHeadRoom, OIL_SIDE, S.wall). He leaned over the work on straight legs; now he bends his knees, stays upright and stands a little nearer. Seconds his head is in a thing during the whole job, real seconds (each frame once): tandem roller 158 -> 10.9, soil roller 156 -> 17.5, paver 61 -> 9.6, excavator 296 -> 40.6. What is left: moments of 1 to 6 s, at the work up to 12 cm (the O-ring, excavator's door), and the drums, climbing in and driving below. All four jobs end true (850, 857, 939, 867 game s; before 837, 866, 932, 858). Hands at the work on average 0 to 4 cm off it (js: show.js HANDS); the "most" there is the way to it.
  His body, all touches of the job but for climbing in and out (a crouch counts, the checker calls it "seated"): tandem roller 13.4 -> 9.3 s, soil roller 7.4 -> 5.9, paver 11.8 -> 2.7, excavator 3.6 -> 2.8. He goes down only as far as his knees have room (reachKneeCrouch): the first cut had a thigh 4 to 6 cm in the soil roller and the excavator for 15 s at the sight glass.
- BUG-468, the filter wrench in his chest: paver 7.9 cm, 4.7 s -> 0; tandem roller 4.4 cm, 2.5 s -> 3.3 cm, 0.1 s; soil roller 0 -> 3.4 cm, 0.1 s (new, a moment). Its handle goes out to his right.
- BUG-268, his feet (js/kelo-ik.js swing, js/animations.js, js/kelo-mocap.js). Four causes: the foot was held on its spot and then caught up with the step; off again before he had come to rest, two poses were added up (heel up 11 cm in one frame); 4 cm steps, four a second, from a turn into a walk; a corner's veer all in one frame. Most a foot goes over the ground in one frame of 1/60 s, real cm: walking round the Workshop 15.3 -> 9.3, stopping 15.1 -> 6.6; the biggest change from one frame to the next 21 -> 7.4 and 22 -> 6.2. A planted foot slips 0.0 cm, before and after. By speed (u/s) before -> after: 0.6 9.5 -> 5.1; 1 11.4 -> 7.3; 1.5 11.7 -> 7.9; 2 12.6 -> 9.8; 2.6 16.3 -> 12.4; 3.4 21 -> 16.1; 4.5 27.9 -> 20. arm-jumps.cjs: 28.3 -> 12.6 walking, 26.4 -> 10.5 stopping. At 1.8 u/s his body goes 1.9 cm a frame, so about 9 for the foot in the air is the step itself.

## BUG-281, the bed: nothing to cure
He lies on it: his body and head 4 to 9 cm down in the blanket and pillow, nothing under him free. Shins at most 2 cm in the mattress' edge, for half a second as he swings them up; 0 at the footboard. Picture bed.jpg.

## Frame time, old save
- High, town, he walks to and fro, 24 turns against each other (perf-two.cjs WALK=1): 16.6 / 16.9 ms, middle of the turns 0.0% apart, quicker in 13 of 24. js/solid.js 0.24 / 0.25 ms.
- (Measured before the last change, his knees' room: a few sums a frame at the hydraulics, 25 more rays once a job.)
- A save made on the old build loads on the new one: same wallet, vehicles, keys; 0 page errors.

## Tests
All affected tests from 3a09d1fc pass (115 files). One had to be changed, tests/oil-change.test.js (BUG-407): it asked for 0.54 u from him to what comes out over him, the room he needed as he leaned. Its limit is now 0.46, because he no longer leans. New: tests/feet-steady.test.js (fails without the cure), tests/oil-head-room.test.js. Checker parts stairs, shop1, shop1mix, shop23 on High (before the knees' room, which only counts at the hydraulics): 0 touches before and after, same way; arms in things 7.1 -> 8.6 s of 1856.
NOT run: the whole npm test, build:web, smoke, his feet outside or in LA (only Workshop floor 1; stairs only for touches), the lorries' hydraulics on their lift, skins with a bigger head.

## Open, found on the way
- His head in the oil drums' pump (75.5,-117.1) as he drops the old filters: 3 s, 18 cm, before and after. Head in the soil roller's cab glass 39 cm as he climbs in and drives (3 + 2 + 2 s): js/driving.js or js/vehicles.js, Driving's.
- Oil dolly's handle and waste drum brush his body 0.1 to 0.5 s, up to 12 cm, before and after.
- He looks at the camera while he works: his face in the pictures.

## Tools (fix-solid-world11/)
feet.cjs (his feet, by speed), head.js and show.js (hook for the hooked checker, fix-solid-world7/hooked.sh; parts in fix-solid-world10/parts.cjs), bed.cjs, shothook.js (pictures; needs a sc-hook.cjs that keeps renderer.render as window.__r and the draw calls). Pictures: feet.jpg, hydraulics-excavator.jpg (made brighter), bed.jpg: upper row before, lower row after, but for the bed.
