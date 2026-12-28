# Cab skins #1 (BUG-573), branch fix/cab-skins from trial/update4c 4dc1b2ed. NOT READY: 19 tests fail, all from this branch
Not live, no PR. Coordinator's three points: (1) what folds goes down and comes back smoothly, before the door / clear of the roof, shown in a strip; (2) he bends like a person (hips, knees, feet on tread, hands on rail): strips of the whole way in and out, Classic, Dragon (ember), Lightning Bot (spark) at dozer, paver, helicopter; (3) proved by played jobs, no trip more than 1 to 2 s slower.
## Found
- Seated he is nearly clean: Driving #63's skincab.cjs counted parts already hidden under the roof. Drawn parts only: 593 of 600 at most 1 cm (the report said 594). The fault is the climb: 384 of 600 over 3 cm (before.md, before.jpg).
- Getting out, `riding` is null at once, so everything folded stood up under the roof.
## Built
- js/skins.js: skinCabMesh (roof counts till he is down beside it), skinBow, skinClimbSize (three biggest heads x0.86 on the way, never under 0.8, an existing limit), skinRoofGo/skinRoofBack (too-high parts shrink and grow in 0.5 s instead of vanishing). The 0.5 s change was only seen to run without page errors: NO strip looked at yet.
- js/kelo-cab.js: KELO_BOW, per machine [u, ahead, aside, nod, hips lower], `big` for ember, spark, sunset_studio; keloCabKnees lowers his root, the feet stay on their treads by the old foot targets.
## Now (now.md, live, classic/nebula/ember/spark only; the other 26 NOT measured with these numbers)
- Classic: 5 cm or less everywhere but combine 11 and helicopter 11 (before: dozer 31, paver 34, tractor 27). Nebula, ember, spark still 5 to 15 at many cabs, helicopter 27 to 36.
- Times as before but: big tractor OUT +2.5 s (5.8 to 8.3), Dragon at the grader in +2.2 s, at dump truck and low-loader +2.4 s once each (not looked into).
- Dozer and tractor stalled 2 s and more when he bowed while his hand works the door; cured by DOOR_HAND in cab-bow-fit.cjs (he stays upright there). The big tractor's way out probably needs the same (`out`).
## NEXT, in this order
1. Tests (start commit 556 of 556, now 537; files: kelo-cab, cab-*, skin-*, vehicle-cab-takes, kelo-smooth-poses, guard-names). 13 in skin-cab and 1 in skin-hood: their rig calls skinUnderRoof alone and expects parts gone at once; they are now hidden by skinRoofGo (probably only the rig must call it too: not tried). 5 in kelo-cab are REAL limits: climbing pace dumptruck, excavator, graintruck (in at 9.5 and 7.1, out at 4.4 in the test output); graintruck "9.7 cm across" at step 3; dozer not read. So the bow moves him too fast or off the step: fit slower / without sinking on the ladder, do not loosen the tests.
2. Helicopter: bowing cannot cure it (u 0.81, roof glass): his hips' way from step to seat is too high; try a lower inside step in KELO_CAB_IN. Combine u 0.39.
3. Compact tractor, Wizard 19 cm seated: his beard in the steering wheel (all of it). Not cured; try SKIN_SEAT 'compact.glb' or the beard lying on his chest.
4. Seated leftovers: tractor ember 2.9, helicopter explorer 3.2, kitbot 1.8, ember 1.9, screening plant nebula 3.4.
5. All 30 at 20 cabs, strips, hands on rail during the climb (scripts/hands-check.cjs climb..., before and now), played jobs, a test (default + five worst), frame time within 2 %, test:affected, smoke, build:web, cabs.jpg. NONE of these done.
## Tools (paths in the .sh files name the old scratchpad: replace)
- scripts/cab-skins.cjs site out cab skins: live measure (HANDS, BODY, TRACE, PIC, AUTO); one cab a process, at most 4. No drawing unless pictures are asked for.
- scripts/cab-bow.cjs site out cab: captures a climb (30 MB each, NOT in git, make again: the build must have KELO_BOW EMPTY). scripts/cab-bow-fit.cjs: fits offline, about 3 min each. Read its numbers, not only that a file came out: one round here crashed and was counted as done.
- fix-cab-skins/: all.sh (all cabs), fit.sh, puttab.cjs (fits into KELO_BOW), stall.cjs (where he waits longer), tab.cjs, pics.sh, sheet.py.
