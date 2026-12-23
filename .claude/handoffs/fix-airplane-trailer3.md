Follow GEMINI.md section 3 and 4.5 owners. Older story, measures, commands: fix-airplane-trailer.md.
Branch fix/airplane-trailer3 (Airplane #10): fix/airplane-trailer2 d325f58 + trial/eightythird cca1291, then 5d8fd40, a9980ed, 54b44a8 (17a591b in there once; js/workshopnorth.js: the trial's garage hall, our backDoor); the tripBall cure (js/trips.js) is the trial's.

## New here
- scripts/solid-parts-airplane.cjs: parts planehaul-ws-a, -ws-b, -north-a, -north-b play the whole trip, both ways, in halves, 2 minutes each (`node scripts/solid-check.cjs planehaul`). scripts/solid-page.js: the airplane's own shape is taken anew when a wing goes off or on.
- First count: he 173.7 s in things, vehicles 0.9 (the first shape with its wings on, not real). Cured in js/planetrip.js and js/planehaul.js: the stool was carried a quarter turn wrong, through his thigh, and set down through his knees; slings at a stand from the airplane's side (he walked through the wing coming down); struts folded from behind them; round the pickup's nose to the other side (planeRoundRig), not over the tongue; past the engine with room; the rope in the hand on the winch's side.
- North: after pushing out he stood between the tail's halves and found no way (the trip ended there, the same every time on the checker's clock): planeFromTail steps back first.
- About one run in four on a busy machine: out of the pickup he was shut in and the trip ended at the ramp. The list of solid things still had the trailer where it stood a moment before (only what he rode was brought up to date). js/solid.js solidRideFrame, two lines, test in tests/solid.test.js: every tow gains. 8 of 8 runs good after it.
- The 0.18 to 0.35 m "touch" at the airplane, last thing of a trip: the stool he had put away, still in the list where he had carried it. planeMapAgain brings the list up to date first. 0 of 3 since.
- By reload in the middle of: wings off, trailer round, pushing out, hook on, winch up, straps, wings loading, backing in, wings unloading, winch down, pushing in: the game went on by itself to the end, 0 touches (haul.cjs RELOAD=, few to a run: the script notices late, the game does not wait for it). Not reloaded: road out, wings on.
- Old saves of main (oldplane.cjs), half built and ready: same parts, steps, place; 0 page errors.
- The way home after a flight: the propeller stands at any angle; with the blade to take on the far side he found no way over the deck and the trip stopped after the straps (seen once, repeated with the angle set). Cured in planeProp, test in tests/planetrip.test.js. Then played whole from the field: flight, wings off, home by trailer, wings on in the Workshop's bay (haul.cjs FROM=north TO=north STRIP=1 SET="t.ask='ws';").
- BUG-390 (Play check #5, he stops at (30, -23) pushing out): on dc29c75 he gets out, flies, and is back in the hangar at 400 s.
- Flight from the north field and back into the bay: played (haul.cjs STRIP=1), "flown true". From the Workshop with the trailer parked on the shore he does not fly and says why, as before.
- Final proofs on d97b535f (54b44a8 joined): whole suite 3770 of 3770; smoke 0 page errors; `solid-check planehaul,planefly,planebay`: he 0.8 s in things, vehicles 0, every step done; flight from the north field, then home by trailer, whole. build:web only before the joins.
- scripts/all-jobs-list.cjs: planeMove is a PART, played by solid-check's planehaul: started by the every-job check it was refused, he was still busy with the finished build.

- BUG-410: out by the bay's own door from bays 1, 3 and 4, back into the same bay, never in the air in a hall (parts planefly1, 3, 4). A save's site is the same on main and here (compared); no old save was flown from bays 3 and 4.
- Once, home again, a new trip north began by itself: assemblyWork's offer looked up where to only when carried out. Asks again now; test. Found by reading, not seen again in three runs.

## Open
- From bay 4 he does not use the field's strip: straight out before the door, off the ground 7.6 m on. As it was before for a bay without a strip.
- The 54 trips against cca1291. LA on: 39 of 54, the same as the trial. LA off: 43, the trial 44: the heavy wrecker's way home (v2b), held at Workshop North's corner (73.9, -112.9). With 5d8fd40 joined it gets home again (v2b: 2 of 3, as the trial). The other trips were not played again on 5d8fd40.
- His hand on the rack arms' pins 0.18 to 0.20 m, on the winch hook 0.15.
- Frame time, build before the 5d8fd40 join against cca1291 (scripts/perf-same.cjs, 2 copies, the mean of both starting orders; + is slower): High Workshop -1.4 %, north +0.2; Low Workshop +0.3, north 0.0 (one order alone: up to 2.7 either way).
- Frame time on the road with the rig: not against the trial (it has no such trip).
- Jeremiah on the sheet (through the coordinator, 2026-12-23): "Airplane looks right": the look only. Going live is his own later yes, after part 1.
