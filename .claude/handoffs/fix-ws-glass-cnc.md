Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (origin/main and origin/fix/workshop-work merged in at 44e39b8). Owner: WS glass+CNC #6. Part A done; part B goes on
in its own branch fix/north-ceiling (from this head + fix/ws-electronics), with its own handoff.

Done (#6), measured in the real game at about 60 fps with DRAWING OFF (drawn, it runs at ~6 fps headless, so hand steps there mean nothing)
- Collect "returned false": the probe script, not the game. A cycle left alone is timed by startAt + durMs (js/machines.js wsCycleLeft); the
  script set doneMs. reach.cjs now sets startAt and lets wsCycleTick collect.
- Live to the very end on the PRO4896 (1405 s, 0 page errors): stock up to P/D R5, sheet onto the bed in plan.afterLift, slid across,
  cut left alone, collected by the game, chips vacuumed, part + skeleton onto the pallet, part down to parking bay 1 by the forklift.
- keloLeftArm is the -x arm: on the RIGHT of the way he faces. Every two-handed router hold had it the other way round (crossed arms, 17-27 cm
  short). glassstudio.js already had it right. js/forklift.js flSheetPush not checked (Workshop work's; its slide logged 67 cm late, 22 cm step).
- routerEasedReach (speed-capped), routerHandsOn (waits for his palms), routerLean (hips only; reachPose threw both arms out in one frame).
- CAM, homing, zeroing, dust collector and start at the pendant; bit fitted by hand at the collet; gantry parks at the far end (routerPark).
- Wand (95 cm) and sanding block hang on the frame from the start (routerTools). Slide-across also takes the sheet along to 2 cm off the datum.
- Holds now: all five routers <= 6 cm at contact, except the wand's second hand (<= 11 cm); steps <= 5.5 cm a frame.
- Glass: R.eased (a hand changing things travels at 1.5 m/s), settle before every walk.
- Old saves from main 154bf8a, both loaded and played to the end here, 0 page errors, wallet kept: glass bench half done (stop 5 -> 6), router cut half done.
- Glass holds now: <= 13.8 cm, steps <= 5 cm, but for the free-arm pop below and the last stop: reaching up to the open annealer lid after
  lifting the piece out, his hand is up to 20.6 cm behind for about half a second with one 15 cm step (js/kelo-ik.js taking over from the
  pick-up, weight 0.92; the lid waits for his palm). Open, for the owner of kelo-ik.js / kelo-handoff.js.
- tests/north-router-delivery.test.js took 5 min 52 s alone; split into three files that run side by side (tests/router-delivery-plan.js).
Not fixed, not ours (js/animations.js or motion.js): a FREE arm pops 13-27 cm in one frame when a walk starts or stops (also on other errands).
Haas holds were not re-measured: the machines are rebuilt at real size in part B.
Commands
- npm run build:site && node .claude/handoffs/fix-ws-glass-cnc-reach.cjs avid4896   (DRAW=1 to draw; SAVE=file keeps the save; about 25 min)
- node --test tests/cnc-router-work.test.js tests/cnc-router-real-size.test.js tests/glass-studio-work.test.js tests/north-rows*.test.js tests/north-router-delivery.test.js
