# fix/solid-world10 (Solid world #12, 2026-12-23), from trial/eightyfourth 45d19cf

All runs: High, checker's clock, the part's own seed, before = the trial's own build.

## Cured
- BUG-443, stairs of the Workshop. scripts/solid-check.cjs does not measure his head; hook head.js does (his head with its ears as one capsule, a little too big). In things: 17.1 -> 1.7 s, deepest 15.4 -> 4.7 cm; north stairs 0.0 after (before not measured). Three causes: the stroll clip leans back and 6 degrees to one side, now his back is the walk's on a flight and 4 s after it (js/kelo-mocap.js flightW); the crane's rail over the landing is 0.25 u shorter (js/workshopbuilding.js C10). His body: 0 touches in stairs, shop23, up23a, up23b before; shop23 0 after.
- BUG-431, hydraulics in the garage hall (js/oilchange.js oilSpec, js/trackservice.js hydCheck): he works where the least of the machine is over him, stands 0.6 clear of it, and the sight glass is where the side comes out. His body in the machine: tandem roller 36.5 -> 0 s, soil roller 6.3 -> 0, paver 13.7 -> 0, excavator 0 before and after. All four jobs end true, 837 to 932 game s (before 841 to 939; soil 860, excavator 842 -> 858).

## Ticks (already cured on the trial, measured on it unchanged)
- BUG-280: Workshop floor 1, a hand in or at a thing in 15 of 4370 frames (arm-gap.cjs), at the hot and cut glove racks. The checker's arms number on floors 2 and 3: 6.5 s before, 2.4 s with this branch.
- town1: 0 touches, 20 steps done. boattrip: 0 touches, all 3 steps done.

## Not done, not proven
- BUG-268, his feet: STILL THERE. arm-jumps.cjs: 28.3 cm a frame walking, 26.4 stopping. Not worked on.
- BUG-281, the bed: not judged. seat-jumps.cjs: he arrives, hips at most 3.1 cm a frame. How high he hovers and his shins at the edge were NOT measured (js/kelo-clips.js has the cure of fix/solid-world2).
- Frame time not measured (no triangle, light or ray a frame added; oilSpec casts more rays once a job).

## Found, no numbers yet
- At the hydraulics his HEAD is in the machine for minutes: tandem roller 420 s (before 1171), soil roller 491 (576), paver 72 (394), excavator 983 (948, so slightly more), up to 21 cm, in the soil roller's cab glass 36 cm. Seconds are added up per part of the machine, so more than real time.
- The filter wrench goes into his own chest: paver 4.7 s, 7.9 cm (before 3.8 s, 5.9 cm), tandem roller 2.5 s, 4.4 cm (not among the eight longest before).
- Short brushes, 0.1 to 0.5 s, up to 12.5 cm: the waste drum (75.7,-116.7) and the oil dolly's handle, before and after.

## Tools (.claude/handoffs/fix-solid-world10/)
head.js is a HOOK for the hooked checker (fix-solid-world7/hooked.sh), parts.cjs its MYPARTS (hydroller, hydsoil, hydpaver, hydexc), show.js prints the result. LEVEL=high is new in scripts/solid-check.cjs, so its version number changed; the measure did not.

## Tests
Affected: 1135 of 1135 (125 files). New tests/stairs-back.test.js fails without the cure. NOT run: whole npm test, build:web, smoke, an old save.
