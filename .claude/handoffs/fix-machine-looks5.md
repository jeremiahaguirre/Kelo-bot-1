Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/machine-looks5 (Machine looks #9, 2026-12-23). Base: trial/eightythird fef730f. How it works: fix-machine-looks.md; tools: fix-machine-looks4.md.
Sheets 4 (routers), 5 (desktop printers) and 6 (waterjet, robot cell, paper printer, band saw, laser), as passed on by the coordinator: Jeremiah "Yes, they all look right" (the look, NOT yet going live).

## Done
- Part 1, 67ad4c2: waterjet, paper printer, robot cell and laser played whole; lids, foot switch (js/kelo-ik.js keloFootOn, js/additive.js wshFootOn), laser exhaust through the back wall (mlLaserDuct), J850 lid stays in his hand. 370 affected files, smoke, saves from main and trial 83 pass.
- c809bd1: hall light (js/garagehall.js hallLampFrame: the north building's lamp comes over, no light more; tools/blender/workshop/highbay.py) and plain stand-ins (js/machinelooks.js mlFarStand, mlFarTick). Floor 1's measuring view 910k -> 596k triangles on Low, 1185k -> 875k on High. 1161 affected tests and smoke pass; old save not loaded on it.
  Frame time against the trial, both orders: Low -5.2 / -1.3 %, High -4.3 / -1.0 % (ours faster). Hall at 22 h before / after: High 14.7 / 13.0 ms, Low 9.9 / 9.8 ms. CPU only, no graphics card.
- Part 2 (BUG-344, floor 1) 2e9980f: floor-plan.png built. js/additive.js DESK, DESK_ROW, wsReal (a machine drawn in metres stands x 1.6), tests/floor1-real-size.test.js.
  Hoods instead of lids on waterjet and paper printer, both on lower stands: at real size the lids were out of his reach (shoulder 1.04 m). Hood in hand all the way, 1 to 5 cm.
  Band saw has a job: dedSawOff takes the robot's part off its base plate (vice wheel 4 / 8 cm). The robot's job needs a band saw blade now.
  Half-done jobs saved on trial 83 load and finish: robot, paper printer, PolyJet with waterjet, SLA with wash and cure (NEW=<site> node scripts/live-job-reload.cjs <key> <old site>).
  Aisle 0.94 m between its lines, 1.72 m between what stands there; planned ways for a pallet truck (0.55, 0.68 m) and a 0.8 m pallet: found. Not driven live.

- Part 2 is READY at 2e9980f: 831 affected tests, smoke, plain save from main; seen at 22 h on Low (floor1-22h-low.jpg). Frame time against the trial, both orders: Low +0.9 / -3.9 %, High -7.9 / -5.2 % (minus: ours faster; the floor differs, so he walked up to 3.6 u apart in the two builds). Saw switch 16 cm median, 19 worst.

## Next
1. Then further sheets, worst first: glass studio (js/glassstudio.js), the older ones of floor 2, wood shop, hall. A sheet for Jeremiah after every five or six.

## For the electronics machine (floor 2, js/electronics.js: not touched)
- Laser cutter at real size: 1.10 x 0.75 m = 1.76 x 1.20 units; spot x 0.15, z -3.55 (now -4.3), stand about z -2.4: 1.10 m free behind to the reflow oven. Model: wsReal(...); take `laser` out of ML_FIT (js/machinelooks.js). Its exhaust (ML_DUCT) is in the machine's own units: with the model x 1.6 its numbers must be divided by 1.6, the wall distance too.
- PCB mill, enclosure printers and the line are drawn at the same reduced scale, by the code.

## Open, not verified
- The models themselves were not thinned (VS-3 44k, VS-1 41k, ShopSaber 32k). In the north building all of his floor is drawn in full.
- fcamFadeKin (js/followcam.js) copies the hidden stand-ins along when a machine fades: harmless in the runs, not measured.
- FDM: one run failed by the game's own dice; its collecting at real size not seen to the end.
- No phone, Windows or graphics card tried.
