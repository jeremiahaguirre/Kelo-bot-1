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

## Open
- Other printers (SLS, DMLS, MJF, PolyJet, binder, DED, EBM, LOM): print still removed/re-added by stop; heavy
  build plates need the forklift. Not done.
- Re-run probes after the share fix and stand/layout changes; screenshots for Jeremiah at DSF 2.
