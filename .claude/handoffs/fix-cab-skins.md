# Cab skins #2 (BUG-573), branch fix/cab-skins. NOT READY, not live, no PR. Next: Cab skins #3
Tests run on the last code: kelo-cab 178/178, skin-cab 21/21, skin-hood + guard-names + cab-doors + smooth-poses 44/44. No limit loosened. test:affected, smoke, build:web NOT run; build:site runs.
## Done
1. Climbing (step 1 of the brief): the jumps came from KELO_BOW lowering his hips in one frame. js/kelo-cab.js keloCabKnees now moves them at KELO_KNEE_PACE 0.6 u/s, never lower on the ground. The dozer's third step cured by later, smaller sinks. The other 14 tests: their rig now also calls skinRoofGo/skinRoofBack and is stricter (parts keep their size, no jump over 0.08 a frame).
2. Hats and horns: js/skins.js SKIN_FOLDS [lies back, slides down, pushed flat, forward, inward], half a second each way, full size; what fits stands up whole (R.stays). Only parts without a line there (flame, light, arcs) shrink. SKIN_SEAT got new lines for helicopter, tractor, ultralight (his head there up to 12 % smaller for Aurora).
   Own fault found and cured: Classic's aerial sank a little every frame (50 units under him); test in skin-hood.
3. Bow fitted anew for 17 machines with the full-size hats; Aurora now counts as a big head (KELO_BOW_BIG).
4. Wizard's beard gathered on his chest when seated (P.beard scale): NOT looked at, NOT measured at the compact tractor.
## Live, strips a (strip-dozer.jpg, strip-paver.jpg, strip-graintruck.jpg; all three looked at), cm in / out, seconds in / out
- dozer: Classic 6.7 / 0, 7.8 / 6.7 s; Dragon 4.5 / 6, 7.8 / 9.2 s; Lightning Bot 11.5 / 6.5, 7.8 / 9.2 s
- paver: Classic 0.6 / 0, 5.6 / 4.1 s; Dragon 8.3 / 5.1 (jaw in the steering wheel); Lightning Bot 11 / 8 (same wheel)
- grain truck: Classic 0 / 2.3, 5.2 / 4.6 s; Dragon 1.6 / 16.1; Lightning Bot 5.6 / 9.7 (both in the white door on the way out)
- Seated 0 in all nine. In the pictures feet are on the steps and hats lie down; the small pictures do not show his hands on the rail well: not proven.
- The first picture of every strip is black (0.3 s: the probe's first drawing): take a later one.
## NEXT
1. Dragon and Lightning Bot stand about 2.5 s longer on the dozer's step on the way out (13.1 to 14.7 s in the strip): probably waiting for the door, as DOOR_HAND cured on the way in. Same at the big tractor's way out.
2. Grain truck, way out: the big heads in the open door (16 cm). The offline fit said 2, so its captures (Classic's door) differ from theirs: look with TRACE=1.
3. Helicopter NOT cured: offline 13 to 17 cm for many skins, in and out. A step onto the seat's edge (KELO_CAB_IN) was tried and was no better, taken out. Earlier "out" numbers were worthless: the probe let it take off; now held down.
4. Offline still over 5: combine (spark 8.7 to 9.7, okanagan 8.7), tractor4wd (ember 10.2, spark 8.3, okanagan 8.2), tractor (okanagan 6.3), mixer out (nebula_violet 8.8), grader in (okanagan 6.3), dozer out (okanagan 8.5).
5. LEGS AND ARMS (coordinator, from Farm join #5): his legs go 3 to 7 cm into dozer, grader and dump truck climbing in and out; Driving #65 counts 0.26 s of touches with the dump truck in the garage hall. Measure legs and arms too (cab-skins.cjs BODY=1 leaves both out), cure these three, probably KELO_STEP_BALL (dozer and dump truck have no line). That moves his way: capture and fit these machines again after it. The 180 hp tractor is cured on fix/farm-join5 59e27469: do not cure it twice, but fit its bow again once joined.
6. Then steps 4 to 7 of the brief: all 30 at all cabs, times (at most 1 s longer than live), ten played jobs beside live, the new test, frame time, test:affected with --base, smoke, both builds, cabs.jpg.
## Tools (fix-cab-skins/; the paths in them name the old scratchpad: replace)
- cap.sh cabs: captures with Classic only (1 to 2 min for four), from a build with KELO_BOW EMPTY. hulls.cjs dir: every skin's head offline into them. fit.sh tag cabs (about 3 min a job, two jobs a cab). put.py tag cabs: into KELO_BOW (puttab.cjs drops crusher and screenplant: do not use). check.sh cabs: what the numbers in the code leave (Aurora's figure under "rest" does not count, it is a big head).
- strip.sh site tag "cabs" "skins": 12 pictures of the whole way. kc.sh: kelo-cab with paces. all.sh, tab.cjs, stall.cjs as before.
