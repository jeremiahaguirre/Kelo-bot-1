Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/solid-world2 (Solid world #4). trial/eightythird merged in. READY for the update: d5568863 (affected 406 files). After it, in commits of their own: BUG-280, 281, the matrixfast trap.
Orders of the coordinator (2026-12-23): report only READY, a blocker, a break of the live game or a handoff, 5 lines; affected tests only (the full gates are the coordinator's); repeat nobody's measurement.

Done, measured
- Broom (BUG-256's easing began twice as he stops): long-tools 24 of 24, broom 31.6 cm of 32.5: thin, bring it to 30 if BUG-268 allows.
- LA long frames: longest solidFrame in what he does in LA 202 to 449 ms before, 36 ms now. la1, la2: no frame over 8 ms.
- BUG-259: he gets onto every seat (SOLID_SEATS in js/solid.js); scripts/seat-held.cjs: 8 seats held off before, 0 now. The bed: he stands 1.5 u up from its foot.
- matrixfast: what looks after its own matrix only when that is another; numbers in rows; updateMatrix from outside is forgotten again. scripts/matrix-check.cjs: every shown thing in every frame, 0 wrong.
- BUG-278: built3 10 walks of 10; the Workshop's open door leaf is known to his planner while it holds him (solidYardKnow, doors), and out of his own grid square he steps only where he can (js/scene.js findPath, shut). The farm's two walks need 379e084a (fix/farm-meadow). shoreline: the lake is frozen, by design.
- The laser's cut line stood 62 cm high (js/electronics.js): jobs1 246.9 to 0 s.
- Driving: solidScanFrame 0.14 to 0.09 ms a frame (drive1). Workshop on High with Performance #9's c1e9b1f9 against main 54cfb98c: +2.4 %, the other way round +0.6 %.
- BUG-280: arms fold beside something close (solidArmRoom in js/solid.js, KELO_FOLD in js/animations.js). Frames with a hand in a thing: Workshop floor 1 497 to 77 of 3785, north floors 1 and 2 86 to 5, town2 105 to 77, LA pier walk 2 to 0. No cost in frame time (+0.1 %). arm-jumps 5 stops: 45 over 6 cm, worst 8.4 (before the arms 24 and 9.2).
- BUG-281: js/kelo-clips.js lieDown, wakeBed; hips 0.79 to 0.92 u all the way, shins 0.9 cm at the frame, nothing at the footboard. Pictures: fix-solid-world2/seat-bed.jpg, seat-couch.jpg.

Next, in order
1. BUG-280's rest: as he sets off from a bench he faces (fold comes 0.2 s late), the Workshop's door leaf (town2). The arms as a number of their own in scripts/solid-check.cjs (ask before changing its version).
   Then two walks from the coordinator's count of trial/eightythird bcc19d17 (not looked at yet): part yard1 "beside a thing 94,-140" NOT REACHED, 20.5 u short (main reaches it); "map weld" (town2, north) ends 2.1 u from it, main 0.4: does he still weld from there? That count: he in things 410 s on main, 13 s now; most left shop23 2.8, boattrip 2.8, north12 0.7.
2. The checker: the "swim" ripples (RingGeometry round him) are water, leave them out by what they are; allowed since the count of trial 80 is through, name the new version.
3. BUG-268: a foot up to 35 to 40 cm in one frame while he turns on the spot (keloAnim.turn, w 1) and where a settle ends as he sets off (settleFade). main 26. Skins #9 has hips in the same function (fix/skins d042a075, keloHipsAt).
4. Stairs of Workshop floors 2 and 3; hands at the annealer after stepping back 11 cm (limit 20); two equal runs of the whole checker.

Unverified: whether the arms' fold looks right on the other skins and with the third person camera; the full gates; an old save.
Commands: arm-gap.cjs <site> [part] [path has] [cm] (FROM, TO, COPIES=1, EASE); seat-held.cjs, seat-jumps.cjs <site> <places|all> "<seats he made>"; solid-film.cjs <site> <out> seat:bed "2.6,2,2.2" 300 0 4; perf-same.cjs alone on the machine, both orders.
Traps: exit code 1 of solid-check.cjs only means touches; a build in _site under a running checker breaks it, copy the site first.
Machine: 4 cores, never more than 4 pages at once.
