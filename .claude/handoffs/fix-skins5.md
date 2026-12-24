Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/skins5 (Skins #13, on fix/skins4 4ec8e8bf). main (part 1 live, c7fcce53) is merged in. Going live is Jeremiah's own yes.

## Changed
- Cabs: js/skins.js SKIN_SEAT [ahead, aside, turn, size] by vehicle file and skin, put on by skinSit (called in js/kelo-ik.js keloApplyReach before his hands). Worked out by FIT=1 node tests/skin-cab.js from the model files, for the vehicles of now AND of fix/vehicle-looks3 (VEHICLES=<dir>:<dir>). A vehicle model changed: tests/skin-cab.test.js says which head touches what; run FIT again.
- The drawn seat slides ahead with him in the pickup and the helicopter only (HEADS `seat`); without it the headrest looked free.
- Folded in a cab (R.cab): beard, ring, frill, petals, jaw, bubbles. Los Angeles: roof of the hired car (hats went up to 24 cm through it), headrests of the train.
- Machines and walls: skinLook at the end of the frame (js/animations.js), skinStandAway: chin up (heads with a snout), a step back (20 cm at most, while his hands reach), lean, at last a smaller head. The plain skin is never touched by it. 0.3 ms, eight times a second.
- Start: his old body's materials are let go after the first picture (skinLetGo: deleteProgram stood still 1 to 2 s), and he puts his own body on at once while nothing is shown.
- Grain truck: by the name it is ordered by it was a miniature beside a tarp (js/farmmodels.js, `whole`). Number: ask the coordinator.

## Measured (software GL, 4 cores)
- All 30 heads in 18 vehicles from the files, both sets: 0.35 cm at most. The old balloon is skipped: its basket is a solid block for every skin (fix/vehicle-looks3 has a hollow one).
- Built game, 8 hardest skins (classic spark ember obsidian_star nebula_violet lake_emerald sunset_studio kitbot) in helicopter, pickup, row-crop tractor, excavator, grader, forklift: 0 to 0.7 cm, the Black Hole 2 cm in the helicopter before its last number; hands within 1.6 cm of Classic's, feet 0, seat 1.7. The other vehicles in the game only before the cure.
- Woodshop, a real board, worn: drill press Dragon and Lightning Bot 1.4 cm at work; mitre saw 2 to 6 cm for 1 to 4 s (before 19 and 23 cm for 15 s), peaks as he arrives up to 10. Palms up to 22 cm off for a moment (Dragon); Classic's own there not measured.
- Los Angeles: hired car Dragon 1, Clockwork 3.6 as he gets in; train Black Hole 0, Lightning Bot up to 4.7 before its last number; Ferris wheel nobody.
- Start to the first picture, script work only, 6 starts each in turns, medians main / this, ms: Dragon High 5307 / 5427 (+2.3 %), Low 5458 / 5597 (+2.5 %); plain High 5157 / 5429 (+5.3 %), Low 5430 / 5647 (+4.0 %). Before the cure High 5350 / 7880.
- First 60 s with the Dragon, 3 starts each: mean frame High main 37.5 30.6 33.1, here 36.9 35.3 37.2; Low main 26.7 24.0 20.9, here 21.7 27.3 21.3. No frame without a body, dressed at the first picture (scripts/skin-body.cjs).
- Full gates on d5bb7aa0: 4124 pass, 0 fail, 1 skipped (old balloon); site, web, smoke 161 models, 0 page errors. After it only this file and scripts/skin-body.cjs.

## Open
- One standstill of 3 to 5 s about 2 s after the first picture: main 3 of 6 starts (all Low), here 4 of 6 (2 High, 2 Low). On High main had none in 3: not shown to be chance. Cause not found; needs a number.
- Lathe, band saw, planer, microscope, oven, welding table: the same rule works there, NOT measured (scripts/skin-bench.cjs <site> <out> <machine>, WORN=<skin>).
- Start of the plain skin 4 to 5 % over main (0.2 s), single starts scatter 1 s.
- With drawing on, the probe's starts take 20 to 33 s here on main too: only script work was compared.

## Tools
scripts/skin-cabs.cjs (FIT, PICS, AT), scripts/skin-bench.cjs (MILL=drillpress,mitresaw WORN=ember; kuber, wheel, train), tests/skin-cab.js.
