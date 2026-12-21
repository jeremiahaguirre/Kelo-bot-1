Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/ws-glass-cnc (from fix/workshop-work 3e263a70; origin/fix/workshop-work merged in at fbb11fd; origin/main not merged in).
Owner: WS glass+CNC #5 next. Files: js/glassstudio.js, js/cnc.js, cncRouterModel/haasVmcModel in js/machinemodels.js, their tests.
#4 head: see git log (dd96131 + this handoff). The coordinator's brief (2026-12-21, #4) items 1-5 are the order.

Done (#4)
- fbb11fd merged origin/fix/workshop-work (WS_CYCLES routers alone+collect, forkliftSheetToBed, collect waits for free hands, held-reach fix).
- 21d5be1, 9a5d5d9: router job (js/cnc.js routerPlan). plan.visit: forkliftSheetToBed(pd, bedTop, { what, onBed }) runs as its
  own trip BEFORE the job's trip (a trip can't start inside another: goIntoWorkshop queues on indoorQueue, a nested call deadlocks),
  then goIntoWorkshop with the stops (+ wsPalletAtEnd when wsHeavyMade, as machines.js does). onBed: the forklift's pallet load is
  replaced by the router's full 2440x1220 sheet with the same back edge (routerSheetFromForklift). Datum: sheet back edge flush with
  the bed's loading end (routerBed/routerSheetX; loading side = the P/D's side of the frame). Toolpath placed so the part's near end is
  5 cm in from the back edge (routerPartX) so he can reach it. Set-up: squareSheet pushes it in 15 cm strokes, a step between, hands on
  its back edge. Chips are made as each groove finishes (routerChipsAt). Unload: clamps off, vacuumBed (0.8 m wand hung on the frame
  end, attached to his right hand while walking, swept from 3 places each side, chips go as the nozzle passes), sanding, piecesOff
  (splitSheet: part + 4-strip skeleton; each lifted at the loading end and set on the pallet at the P/D, attached to it so it travels with
  the forklift). Weights (routerPieces, 18 mm, birch 700 / MDF 750 kg/m3): part <= 17.2 kg, skeleton <= 24.0 kg (sign panel 0.75x0.7
  of the path box so both stay under 25). New holds ease from his hands' positions (routerEasedReach, also the Haas job).
- dd96131 a hands-on router cut half done in a save from an older build shows the sheet/clamps/grooves so far after load.
- 74bf751 glass old save: main's glass plan had the jacks at stop 5 (glassbench); this plan has them at its resumable stop 6
  (glasstools). A main save's cycle (stopIdx 5) pointed at the wrong stop on this build. glassCyclesToPlan (js/glassstudio.js) moves a
  /^Shaping at the bench/ hands-on cycle onto the resumable stop when the plan is made (wsCollectCycle makes the plan before it reads
  the cycle). Test in tests/glass-studio-work.test.js (fails without it).
- Live (branch build, scratch router.cjs, free will paused, forklift given, he starts at the Workshop door): avid4896 end to end:
  plywood delivered to P/D R5, forklift loads the sheet onto the bed (sheetX 0.661), squared to 0.426 (datum), clamps, cut left alone,
  collect: chips 38 -> 0, wand back on its hook, sign 15 kg + skeleton 22 kg on the pallet, forklift brings it down, result true,
  made "An Avid-routed plywood sign", 0 page errors. Shots (DSF 1): scratch shots2/.
- Glass save/reload in one page (scratch glasssave.cjs): the half-done cycle is kept and resumed on BOTH main b92cf8d's build and this
  branch's build (so #3's "lost on main too" was not reproduced that way; #3's check copied localStorage across builds).
- Gates at dd96131 minus the last test: syntax ok; npm test 1804: 1796 pass / 0 fail / 8 skipped; build:site, build:web ok; smoke real
  models 104, page errors 0, local 4xx 0.

Open / next (in order)
1. Haas rescale: haascnc.com answers 403 with a Cloudflare bot challenge (cf-mitigated: challenge) to curl; a headless-browser fetch was
   refused by session policy. Needs the labelled VS-1/VS-3 values given by the coordinator/Jeremiah. Then haasVmcModel at 1.6, HAAS_U
   parts divided back, room in WS_WING, workshop-access test, cite values in the model script and the measuring test.
2. Glass gap spikes < 20 cm (tool rack 25-36, arrivals 25-44, lift-out 48): not started. Idea: ease each new hold from the hands' own
   positions (as routerEasedReach), set holds only after walkTo/turned; liftOut: hands onto the piece before setCarriedObject.
3. Router hand gaps live (worst per step, cm): vacuum sweep 83, skeleton 66, clamps 51 (and 44 off), squaring 26, part 0. "out" is only
   0.2-0.43 u, so the target is near him: look at the reach height/IK (bed top 1.41 u, shoulder 2.29 u) and the reachPose lean.
4. Cross-build glass old save live (scratch glasscross.cjs: main build saves at the jacks, every key copied into the branch build) was
   running at handoff; its phase A once failed to reach the cycle in 40 min (he wandered in snow). Router half-done old save from main
   not checked live (unit test only).
5. Not mine, seen live: the freight lift takes ~300 s per ride; forklift slide gaps 39-72 cm (js/forklift.js flSlideSheet, #8);
   palletModel's 'sheet' goods are a 1.08 x 0.84 m box (asked #8 for opts.sheet). Change requests sent to the coordinator.
Commands
- node --test tests/cnc-router-work.test.js tests/cnc-router-real-size.test.js tests/cnc-glass-job-times.test.js tests/cnc-haas-work.test.js tests/glass-studio-work.test.js
- Scratch (not committed, /tmp scratchpad live/): router.cjs <key> <shotsdir> (MAX_MS), glasssave.cjs (ROOT), glasscross.cjs (BR, SAVED).
