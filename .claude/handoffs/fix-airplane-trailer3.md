Follow GEMINI.md section 3 and 4.5 owners. Older story, measures, commands: fix-airplane-trailer.md.
Branch fix/airplane-trailer3 (Airplane #10): fix/airplane-trailer2 d325f58 + trial/eightythird cca1291, no clashes; the tripBall cure (js/trips.js) is the trial's.

## New here
- scripts/solid-parts-airplane.cjs: parts planehaul-ws-a, -ws-b, -north-a, -north-b play the whole trip, both ways, in halves, 2 minutes each (`node scripts/solid-check.cjs planehaul`). scripts/solid-page.js: the airplane's own shape is taken anew when a wing goes off or on.
- First count: he 173.7 s in things, vehicles 0.9 (the first shape with its wings on, not real). Cured in js/planetrip.js and js/planehaul.js: the stool was carried a quarter turn wrong, through his thigh, and set down through his knees; slings at a stand from the airplane's side (he walked through the wing coming down); struts folded from behind them; round the pickup's nose to the other side (planeRoundRig), not over the tongue; past the engine with room; the rope in the hand on the winch's side.
- North: after pushing out he stood between the tail's halves and found no way (the trip ended there, the same every time on the checker's clock): planeFromTail steps back first.
- About one run in four on a busy machine: out of the pickup he was shut in and the trip ended at the ramp. The list of solid things still had the trailer where it stood a moment before (only what he rode was brought up to date). js/solid.js solidRideFrame, two lines, test in tests/solid.test.js: every tow gains. 8 of 8 runs good after it.
- The 0.18 to 0.35 m "touch" at the airplane, last thing of a trip: the stool he had put away, still in the list where he had carried it. planeMapAgain brings the list up to date first. 0 of 3 since.
- By reload in the middle of: wings off, trailer round, pushing out, hook on, winch up, straps, wings loading, backing in, wings unloading, winch down, pushing in: the game went on by itself to the end, 0 touches (haul.cjs RELOAD=, few to a run: the script notices late, the game does not wait for it). Not reloaded: road out, wings on.
- Old saves of main (oldplane.cjs), half built and ready: same parts, steps, place; 0 page errors.
- Flight from the north field and back into the bay: played (haul.cjs STRIP=1), "flown true". From the Workshop with the trailer parked on the shore he does not fly and says why, as before.
- Whole suite on 87abdb1's code: 3726 tests, 3725 passed; the one (scripts/all-jobs-list.cjs did not know planeHaul, planeMove, planeWingOff, planeWingFit) cured and passes. Smoke: 0 page errors.

## Open
- The 54 trips against cca1291. LA on: 39 of 54, the same as the trial. LA off: 43, the trial 44: the heavy wrecker's way home (v2b), every time after its two drives before it, held 3 cm too tight at Workshop North's corner (73.9, -112.9), which is the trial's too; from the same place alone 5 of 5 home. Driving's.
- His hand on the rack arms' pins 0.18 to 0.20 m, on the winch hook 0.15.
- Frame time on the road with the rig: not against the trial (it has no such trip).
