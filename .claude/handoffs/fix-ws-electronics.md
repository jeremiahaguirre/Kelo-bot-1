# fix/ws-electronics (WS electronics #1)

Branch from fix/workshop-work 3e263a70, merged 9a07dd9. Owns js/electronics.js, js/additive.js, their tests and models.
Jeremiah: "his hands are empty ... you should be able to see his progress". Small Kelo (arm 0.44 m), 1.6 u/m.

## Done
- Shared hands-on helpers in js/additive.js (`// --- His hands on the work`): wshGlb/wshToolFrom/wshBenchTool (Blender
  hand tools lying on a bench, part of it), wshUseTool (picked up, tip on the work, hand on its grip each frame
  via held setKeloReach, laid back exactly), wshHands, wshTake/wshPut (garageTake/garageSetDown), wshLetGo (plan
  cleanup), wshLeaving (an alone cycle started: keep the piece in the machine).
- Hand tools: tools/blender/workshop/bench_tools.py -> assets/models/workshop/{soldering-iron,flush-cutter,
  precision-driver,print-scraper}.glb (numpy for Blender: pip --target=<scratch>/bpylib --python-version 3.12
  "numpy<2.1", run with PYTHONPATH). LICENSES.md row added.
- js/electronics.js: ESD bench turned to face its stand (ry 0; he worked it from behind the pegboard), stands moved
  closer (esd -2.18, laser/encbench -3.72, mill -3.55). Blank/acrylic stacks on the bench. PCB line: blank carried to
  the mill, milled board carried to the paste in-feed, rides paste->pnp->reflow->AOI on conveyors (elRideOnto), taken
  at AOI out-feed, wave the same, onto the bench; laser: lid up/put/lid shut/kerf traced/lid up/part out; enclosure
  printed (filament loaded by hand), scraped off, carried; assembly: board in box, panel on, driver screws, iron
  rework, flash/test hands on it. Standalone pcbmill and laser plans fetch stock from the bench and lay the result on it.
  elCycleShow ticker: board shown on mill/placer during unattended cycles and after a reload.
- js/additive.js desktop printers (fdm, sla, dlp, msla): hands for levelling/filament/resin with the cover up; the print
  stays and grows while he is away (amCycleShow, also after reload); amOffThePlate (scraper / cover+platform),
  postStop carries the part into wash/cure and out, amBenchStop sets it on the printer bench (resin: flush cutters
  clip supports). plan.collect = amCollect / elCollect, plan.cleanup = wshLetGo.
- tests/electronics-work.test.js 4/4.

## Requests sent to the coordinator (#6's files)
1. js/machines.js wsCollectCycle: call plan.collect(ctx, title, rec) instead of the plain collect machineStep, and
   plan.cleanup in its finally. Until then: collect is generic; the next stop fetches the piece (elFetchBoard/amFetch).
2. js/kelo-ik.js keloApplyReach: share = 1 for any held reach (idle clips drop the weight to 0 for 1-2 s: tools float).
3. Plasma table lives in js/garage.js (not mine): asked who changes its act() (sheet in, cut, part out).

## Live (scratch harness = scripts/live-workshop-work.cjs + wait for collection + HOLD probes)
- pcbline end to end, 0 page errors (run 2). Reach gaps at full weight: design 11-17 cm (before stand move),
  filament 10 cm (left, before lowering), screws 13-14 cm, flashing 31 cm (before moving to the gadget).
  Carried piece to nearer hand: max 7.5-35 cm sampled ~1/s, includes the pick-up ease (not separated).

- FDM live (job fdm, CYCLE_MS=12000): printed, left running, collected (amFetch fallback: no collect hook yet), print
  carried and set on the printer bench; 0 page errors. Slicing probe at the old 0.85 stand: 19-36 cm short -> stand
  now 0.66 (0.26 off the edge; closer fails tests/workshop-access.test.js). Not re-probed since.

## Gates (head after 'Printer bench stand 0.26')
- Syntax loop clean, no duplicate top-level names, build:web ok, build:site ok, smoke: real models 104, 0 page errors,
  0 local 4xx. Old save (main build -> this build): wallet 321.5, belongings 2, plate kept, 0 page errors both.
- npm test: 1768 pass / 1 fail / 8 skipped on the commit before the stand fix (workshop-access: fdm, cure stands);
  after the fix workshop-access 2/2, electronics-work + workshop 23/23. Full npm test NOT re-run on the head.

## Next
1. Re-run full npm test on the head. Merge origin/fix/workshop-work (check for the kelo-ik share and machines.js
   collect hooks); then re-probe: scratch harness = scripts/live-workshop-work.cjs with the loop's break also waiting
   for `(workshopState().cycles||[]).length || workshopJobRunning`, a CARRY max line, and HOLD='a|b' probes that set
   window.__wsHold, sample keloReachTargets vs hands, then set __wsHold null for 2.5 s before the next pattern.
   `PORT=8964 CYCLE_MS=15000 MAX_MS=560000 HOLD='Designing|Laser cutting|Loading the filament|Scraping|Screwing|Flashing' node <scratch>/live-el.cjs pcbline <shots>`
2. Resin path (sla) live: cover up/fill, print left, collect, wash, cure, clip at the bench. Not run live yet.
3. Shots for Jeremiah at DSF 2 (bench assembly, laser kerf, print on the bed).

## Open
- Other printers (SLS, DMLS, MJF, PolyJet, binder, DED, EBM, LOM): print still removed/re-added by stop; heavy
  build plates need the forklift. Not done.
- Re-run probes after the share fix and stand/layout changes; screenshots for Jeremiah at DSF 2.
