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
