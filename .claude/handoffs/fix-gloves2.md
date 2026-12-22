# fix/gloves2 (Gloves #4) - gloves for hot, sharp and wet jobs; hands on the part (BUG-154, BUG-155)
From fix/gloves + trial/thirtyfirst 8899aaa5 + origin/main. No PR, no AI attribution.

## How it works
- js/weldgloves.js bends any glove (g.W = its numbers); js/nitrilegloves.js the thin ones (box + bin, one pair a change); js/workgloves.js the ones worn again: `workGloves.heat`, `workGloves.cut`, each stand its own pair, drawn only if he owns it (supplies heatGloves, cutGloves, kevlarGloves, asked for by the Post Office).
- In a job: `gloveFor(ctx, 'heat'|'cut'|'nitrile', machineKey|null, why)`, `gloveDone(ctx, key)`, `gloveTray(ctx, {...})` = what he took out hot or sharp lies on the stand's tray while he takes the gloves off. Nearest station on the floor: `gloveStation`. All no-ops when he already wears them; never with something in his hands.
- WG_PACE 0.6: a change takes 5.6 to 6.9 s at the stand (was about 12 s).
- Stations: glovesHot1 (DED), glovesHotN (furnace), glovesHot3 (glass), glovesCut1 (plasma), glovesCutN (Haas VS-1), glovesN, glovesN2, glovesN3 (north 2), glovesG (garage hall). North rows need 0.5 units between machines (tests/north-rows.test.js).
- BUG-155: `wshStepIn` (right up to a deep machine), `wshPair` (his hands crossed at the glove-box ports: 36 cm), PolyJet part near the tray's front. The 140 cm was a leftover target, not used while he walks.
- Also fixed: a build's EDM and furnace cycles were collected as out of the printer (new part taken from 12 m away): `amStationCollect`. DED: he took the part off while it was still being deposited, nothing reached the Haas: plan.collect.

## Live (.claude/handoffs/fix-gloves2-probes: run.sh <out> <machine[:job json]>... ; a stepped clock, about 8 x real time)
- job.js: a whole job; @<stand key>: on and off only; PRE="window.SHOTS=1;window.SHEET=1;" the contact sheet (gloves-sheet.jpg)
- oldsave.cjs: half-done jobs from a build of main (SITE_OLD, SITE_NEW, JOBS)
- Set up in every run: print failures off, supplies on hand, heavy lifts by forklift and the garage's parts kit stubbed, 12 s a game hour.

Results (last runs): palms to the target when he takes or sets down: SLS 3 to 12 cm (was 35 to 38), PolyJet 2 to 6 (was 36), EDM 4 to 7, DED 4 to 11, plasma 2 to 7. Whole jobs true, 0 page errors: SLS, PolyJet, DMLS, EDM, DED, plasma, glass, garage oil (lift and pit), battery, brakes. Not run live: MJF, binder, tyres, engine, hydraulics, a big machine in the hall. EBM ran before the last changes.
Old save (main's build): EDM, DMLS in the EDM, DMLS in the furnace, plasma, glass, each half done, taken up again to its end (glass: on into the annealer), 0 page errors. A half-done garage job from an old save: not run (that save had no vehicle).
Seen, not mine: his hands go 20 to 60 cm in one 1/30 s frame at the start or end of a bent pick-up (js/garage.js garageBendTo setting and clearing indoorTrip.pose), bare-handed too; the printers' chamber doors never open, the cake comes out through the window.

## Not built: jobs that would need work gloves (read in the code, not run)
Firewood and tree felling (js/landscape.js); fencing, hay by hand, bales, planting (js/farm*.js); snow shovelling (js/snowwork.js); laying roads, foundations and concrete (js/groundwork.js, roadworks.js); quarry and blasting; building with sheet metal and glass panels (js/bom.js greenhouse, js/projects.js dome, lantern). They need a leather work glove and a peg outdoors (shed or toolbox); `garageGloveCtx` (js/workshopnorth.js) shows a glove change outside an indoor trip.
