# fix/ws-electronics (WS electronics #5)

Owns js/electronics.js, js/additive.js, the plasma act in js/garage.js. Not: kelo-ik, machines, forklift, animations,
workshopnorth site obstacles (Workshop work #9). 1.6 u/m.

## Done (#5)
- MJF parked turned in the station/printer gap (0.834 u; unit 1.155 x 0.704 u live): amStationSpot (turned spot by
  real footprints + jib plate, >= 3 cm, stage out front), amTurnUnit (by its handle, swept outline checked), amSlideUnit
  (push/pull sideways along its own x), unpack 0.08 in from the aisle end, amUnitHome pulls it out first. Unit moved in
  the hand pass each frame (timer lag put him inside its outline live). amUnitSize updates matrices first (stale before
  first draw gave 0.70 vs 0.77). Test am-big-printers 7/7 (north case: real layout, 4.1 cm sides, >= 4.1 cm all way).
- Live RUNS=2: both true, 0 errors, square, 4.1/4.1 and 4.1/4.3 cm, no overlap, Kelo >= 13.6 cm, dig hand 11.3 cm.
- Gates on the main merge: npm test 1808/0/8, build:site, build:web, smoke 104/0/0, old save 0 errors.

## Open
1. Hook for #9 (asked): northBuildingSite obstacles += amSiteExtras(wnJobTrip.floor); northFloorObstacles += amFloorExtras(floor).
2. Stale 'Brushing and sieving' hands-cycle record after each MJF job (js/machines.js, not ours).
3. Tow step up to 43 cm a frame at 6 fps (frame length; the tow walk speed is his walk).

## Probe
`ROOT=<site> W=200 H=134 CYCLE_MS=15000 ELMIN=3000 MAX_MS=2400000 RUNS=2 JOB_OPTS='{"forklift":true}' node
scripts/live-ws-electronics.cjs mjf` (restarts a 'waiting' job; PARK line per run; clip nearBy/movedBy/digHand).

---
# fix/ws-electronics (WS electronics #4 -> #5)

Owns js/electronics.js, js/additive.js, the plasma act in js/garage.js. Not: js/kelo-ik.js, js/machines.js,
js/forklift.js, js/projects.js, js/garage.js helpers (Workshop work #9). Small Kelo (arm 0.44 m), 1.6 u/m.

## Done (#4), all on fix/ws-electronics (last code 76bad29)
- TODO 1 pcbline live: 4 cycles -> 4 collects (one each, r running x3 then true), reflow step once, 0 page errors.
- TODO 2 SLA print -> wash -> cure: 3 collects, parts to the bench, true. DMLS -> wire EDM -> stress relief: 3
  collects, bench, logged true. 0 page errors each. His routines paused in the probe (below).
- TODO 4 hands: wshHands eases a new target from where his hands are (WSH_HAND_SPEED 1.2 u/s average, smoothstep):
  unit test 'his hands from one target to the next' (<5 cm a frame at 60 fps; old code 74 cm in one frame). Live max
  hand speed 1.54 m/s in his own frame (2.6 cm a frame at 60 fps). Live per-frame cm can't be read here (2-7 fps).
- TODO 3 MJF: amGroup(ctx) (north building coordinates: the unit and DED part were in wsGroup's before), amUnitSize
  (real footprint 1.15 x 0.7 u in the north building), amUnitRoute (routeInsideWith, room for it), track-following
  tow + chord rule + turning arc, push on its own planned way, amWalkLegs (straight legs, tripWalk), amWalkRound,
  amStationSpot (real footprints). Tests: am-big-printers 7/7 incl. the scaled north case. Live tow phase (a21b259):
  no machine/column overlap, his middle 15.9 cm off its sides.
- Gates: npm test (a21b259) 1802/0/8, affected (76bad29) 81 files, build:site, build:web, smoke 104/0/0, old save 0
  errors (balance + item kept).

## Open (next)
1. MJF parking at the processing station, north layout: neither end has room (gap to the printer 0.84 u, the unit
   1.16 u long; the far end hits the Taurus), so 76bad29 leaves it in the aisle in front of the station's end: NOT run
   live. Live on a21b259 it was pushed into the Taurus (23 cm) and he came inside its outline while pushing. Options:
   park it turned (its 0.7 side fits the 0.84 gap, push sideways on swivel casters), or ask Workshop work for the
   parked unit as a site obstacle (wsObstacles/northBuildingSite obstacles are theirs) so his later walks go round it.
2. amUnitHome (the trip back into the bay at the next build) is unit-tested only; run MJF twice live.
3. Pickup ease (piece 48-118 cm from his hands at a take) is kelo-handoff's, not ours.

## Probe: scripts/live-ws-electronics.cjs (copied from scratch; not wired into npm)
`ROOT=<site dir> W=200 H=134 PORT=8971 CYCLE_MS=15000 ELMIN=3000 MAX_MS=3600000 JOB_OPTS='{"forklift":true}' node
scripts/live-ws-electronics.cjs <job>`. Pauses runAutonomousLifeTick/runFamiliarRoutineTick/agendaLifeTick/goalsTick,
pickUpMail, the snow errands and every doWhenFree but ws-collect/ws-run/forklift; scales WS_CYCLES and
WS_STATION_CYCLES to CYCLE_MS; gives the forklift and its know-how. Logs collects, per-step hand speed, MJF unit
overlap with north floor-1 machines/columns and his middle to its outline. cmd-<job>.js next to it is evaluated
in the page (then deleted). Build another dir: KELO_SITE_DIR=<abs> npm run build:site. DMLS/MJF answer 'waiting'
until the forklift brings the powder: start them again (cmd file) once he is free.

---
# fix/ws-electronics (WS electronics #3 -> #4)

Owns js/electronics.js, js/additive.js, the plasma act in js/garage.js (plasmaCut and its PLASMA_* helpers). Not:
js/kelo-ik.js, js/machines.js, js/forklift.js, js/animations.js (Workshop work #8, fix/workshop-work). Small Kelo
(arm 0.44 m), 1.6 u/m. #2's notes are below the line.

## Done (#3)
- Holds: wshHands held (default) everywhere on the bench/printers, so machineWait/Check clips (reach 0) no longer
  pull his hands off. New Blender models tools/blender/workshop/design_station.py -> assets/models/workshop/
  laptop.glb (lid node, screen/keys/pad marks), isp-programmer.glb, isp-clip.glb (export needs numpy for Blender's
  Python 3.12: `pip download --python-version 3.12 --only-binary=:all: numpy`, unzip, PYTHONPATH=<dir>).
  elDesign (laptop pulled over, opened, typed on, screen fills layout then code, shut, pushed back), elFlash
  (plug onto the header, cable elIspCord), laser watched from the panel (steps to x 0.3), filament/scraping in
  front of the printer used, EL_SPOT.panel moved to z 0.158.
- Times (elGameMin, worldHoursMs): Kelo 20 game min (design 5, firmware 4, laser 4, filament 1, scrape 1, screw 2,
  flash 1, test 2; +1 rework). Machines paste 1, AOI 1, wave 2. WS_CYCLES.pcbline steps (alone): mill 45, placer
  10, reflow 8, enclosure print 120 (elEncPrint/elEncTakeOff, elCycleShow shows reflow and print after reload).
- DED: part (125 x 90 mm, ~8.5 kg) lifted off the positioner (he steps into the cell), clamped in the Haas vise as
  the cycle stock (stock put back after), machined, to the printer bench. Live result true, 0 page errors.
- MJF: unit towed on its casters to the processing station (amPushUnit tow/push, amUnitToStation, amUnitHome
  before the next build), unpacked there. Live result true, 0 page errors (forklift given: a fresh game owns none).
- Glove boxes: AM_PORTS (depowder, beadblast, mjfstation): hands at the ports (were 50-80 cm from the part).
- Tests: electronics-work 7/7, am-big-printers 5/5, workshop 19/19, plasma 2/2.
- Live pcbline holds: Designing 3.3-11 cm reachW 1, firmware 4.7-10.6 reachW 1.
- Asked coordinator: wsCollectCycle guard (stale doWhenFree rec collected twice; harness-triggered).

- Live holds (reach weight ~1): Designing 2.6-11, firmware 4.7-10.6, laser 3.6-15 (hands on the shut lid; the
  panel at 0.6 up is below his reach), filament 3.5-9.5, scraping 2.5-7.3, screwing 3.4-10.8, flashing 3.4-10.5,
  testing 3.1-13.3 cm. pcbline made and put away, 0 page errors. DED true, MJF true (forklift given), 0 errors.
- Gates: npm test 1783/0/8, build:site, build:web, smoke 104/0/0, old save from main (persistent profile, same
  port) 0 errors, wallet + marker item kept. Reported "ready for trial".

## Coordinator's asks before the trial (2026-12-21 19:43 UTC), status
- Merged origin/fix/workshop-work (f1fcbb5 stale-collect guard, 449f142 plan.before, sheets): done, GEMINI.md
  conflict kept both sides; tests stub garageStepTo/garageBendTo. electronics/am-big/workshop/plasma 33/33.
- TODO 1: re-run pcbline live on the merge: expect one collect per cycle and reflow once (harness NOCOLLECT=1).
- TODO 2: SLA cure collect and DMLS -> EDM collect seen to the end; his own errands got in the way: pause them in
  the probe (decideNextAction is already a no-op; the errands came from events: snow, gifts, places noticed).
- TODO 3: MJF tow on a path: amPushUnit walks a straight ctx.walk with the unit trailing; use findPath (js/scene.js)
  or the forklift route helpers for the unit, prove no clipping live (unit box vs machine circles each frame).
- TODO 4: hand travel briefly 74 cm: check per-frame hand step < ~5 cm (smooth, not a jump); fix if it jumps.
- Then full gates, "ready for trial <sha>" to @parent.

## Next (open gaps)
1. SLA live through the cure collect to the bench: not re-run by #3 (it still needs one live pass).
2. DMLS: printer collect live; the EDM station collect not seen in 40 min (he was away on his own errands).
3. Per-stop maxima include the hands' travel to a new target (up to 74 cm at the printer bench for a moment).
4. Pickup ease: the piece starts 48-118 cm from his hands at a take (kelo-handoff, not ours).
5. MJF tow: the unit follows him exactly; pathfinding does not know it, so it may clip a corner (not seen).

## Harness (scratch, lost with the container)
scripts/live-workshop-work.cjs copy + ROOT env, ELMIN (elGameMin override, ms per game min), HOLD regex (8
samples per held step, then released), JOB_OPTS {"forklift":true}, NOCOLLECT=1 (let the game collect), PRE/PRE_ONLY
(evaluate JS), CONSOLE regex. Build to another dir: KELO_SITE_DIR=<abs dir> npm run build:site.

---
# fix/ws-electronics (WS electronics #2 -> #3)

Owns js/electronics.js, js/additive.js, the plasma act in js/garage.js (plasmaCut and its PLASMA_* helpers, end of
the file), their tests and models. Not: js/kelo-ik.js, js/machines.js, js/forklift.js, js/animations.js (Workshop
work #7, fix/workshop-work). Small Kelo (arm 0.44 m), 1.6 u/m. #1's notes: git show 947d003:.claude/handoffs/fix-ws-electronics.md

## Done (#2)
- Merged origin/fix/workshop-work dd8c867 (plan.collect(ctx, title, rec) + cleanup once): 9f12cf4. Full npm test on
  it: 1770 pass / 0 fail / 8 skipped (218 s).
- Plasma (4f3fca4, bcf7ccc, 404e2ee): sheet 0.4x0.3 m 10-ga (~3.2 kg) off the stack on the table's +x end onto the
  slats (top 0.651), kerf strips grow behind the torch, bracket lifted out and laid across the middle, skeleton (frame
  with the hole) to the scrap pile on the floor by the -x end; gantry parks home at the stack end.
  tests/plasma-work.test.js 2/2. Live (DSF 2, 960x640): he does it all, 0 page errors, stands at stack/cut/console/
  middle (table x 0.45/-0.45/0.7/0, facing ~pi), cut reach gaps 9-12 cm (22 cm at the first sample), CARRY max
  41-49 cm piece-centre to nearer hand (includes the pick-up ease; not separated).
- Big printers (2e1c2fd): js/additive.js AM_OUT/amPiece/amBigCollect/amPieceLike/amOffPlate; collect hooks on SLS,
  DMLS, EBM, binder, MJF, PolyJet, LOM; postStop opts decake/offPlate/keep; amBenchStop sets the carried piece as
  itself. tests/am-big-printers.test.js 4/4.
- wshTake refuses while his hands hold something else (6f68ec4): live SLA he collected wash/cure holding the gift
  3D printer from the Post Office.
- SLA live (sla2.log): fill, print (a simulated "stuck to the tank film" once), left, collected, wash started and
  collected, cure started; harness crashed at ~840 s (page closed) before the cure collect: not fully proven.

- Gates on 9082393 (code 6f68ec4): syntax loop clean, no duplicate top-level names, npm test 1776 pass / 0 fail /
  8 skipped, build:site ok, build:web ok, smoke 104 real models / 0 page errors / 0 local 4xx.
- DMLS live: the job answered 'waiting' (js/machines.js wsLiftHeavySupplies: its powder/argon go by forklift first);
  the new collect path is unit-tested only, not live.

- Merged origin/fix/workshop-work d7b5268 (kelo-ik held share 1) at 7ecb9ab; job times d09fa0b (pcbmill 45, pcbline
  pick-and-place 10, laser 4, plasma 4 game min; comments name the JOB_TIMES keys). Affected tests 78 files pass.
- HOLD re-probe after the kelo-ik fix (pcbline live, 0 page errors; cm hand-to-target, 8 samples, reachW):
  Designing 14-39 (reachW 0.01: reach not applied), Laser cutting 38-43 (1.0: panel out of reach from the stand),
  Loading the filament 17-67 (0: not applied), Scraping 18-23 (1.0, held), Screwing 6.5-10.5 (1.0, good),
  Flashing 14-52 (0.14). Job ended 'running' (pcbline left the placer running; collect not seen in 900 s).

## Next
0. Fix the probes above: why reachW ~0 in Designing / Filament / Flashing while __wsHold holds the step (machineStep
   hold path in js/machines.js calls wrappedAnim only: check setKeloReach timing there), and move the laser panel
   target or his stand (laser 38 cm short at full weight); scraping 20 cm short.
1. Coordinator sends the kelo-ik held-reach sha: merge origin/fix/workshop-work, then HOLD probes (harness below).
2. Finish SLA live to the bench; DMLS live result (dmls.log, see report); then EBM/binder/MJF/PolyJet/LOM once each.
3. Ask #7 (machines.js): a collect visit (doWhenFree -> wsCollectCycle) starts while he carries a gift; wait for free hands.

## Open
- DED part to the Haas (cnc.js haasCycle makes its own stock); MJF build unit should be pushed to the processing
  station (now rolled out at the printer, parts carried); old DMLS plate in the EDM and an old SLS part in the bead
  blaster are replaced (removed) when the next one comes; amBenchStop pieces pile up on the printer bench (pre-existing).
- Job times: js/jobtimes.js not on main yet (keep its API names once it is).

## Harness
scripts/live-workshop-work.cjs + edits (scratch, lost with the container): ROOT absolute; loop break waits for
`(workshopState().cycles||[]).length || workshopJobRunning`; CARRY max per step; HOLD='a|b' (machineStep titles only)
sets window.__wsHold, 8 samples of reachGap while __wsHeld, then null for 2.5 s; STEPSHOT=1 renders a fixed camera at
the stop's model (0.9, 2.0, -2.0 local, looking at 0,0.6,0.45) on each new step; GAP sample ms; SETUP also scales
WS_CYCLES wash/cure/edm/furnace/depowder/beadblast to CYCLE_MS.
`PORT=8970 W=960 H=640 DSF=2 CYCLE_MS=15000 GAP=150 STEPSHOT=1 MAX_MS=900000 node live-el.cjs <job> <shots>`
Gift/visitor events still run with free will off: they take him away for minutes; give runs 15+ min.
