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
- Start: see the coordinator's message and below.

## Open
- Lathe, band saw, planer, microscope, oven, welding table: the same rule works there, NOT measured (scripts/skin-bench.cjs <site> <out> <machine>, WORN=<skin>).
- Start of the plain skin 4 to 5 % over main (0.2 s), single starts scatter 1 s.
- With drawing on, the probe's starts take 20 to 33 s here on main too: only script work was compared.

## Tools
scripts/skin-cabs.cjs (FIT, PICS, AT), scripts/skin-bench.cjs (MILL=drillpress,mitresaw WORN=ember; kuber, wheel, train), tests/skin-cab.js.
