# Handoff: Farm #16 (2026-12-24), branch fix/farm-work10 (from fix/farm-work9 debbccf; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work10; no AI lines in commits; no pull request. Full gates: never run on this branch.
## Found
- The jobs proven so far were played on the south field only. Seeding the NORTH field (beside the fenced pasture) never ends on main c7fcce53: he lines up from inside the fence, "a clear approach to the field" five times. On farm-work9 the sprayer did not get home from the middle field, the drill not from the north one, and the hay was not baled once its rows were drawn (cut hay was solid).
- Eight bales were drawn twice, on the wagon and still on the field, all the way home.
## Done
- Yard: planter, cultivator, digger, tiller, orchard sprayer, baler, mixer are one row behind the machine shed (js/farm2.js); the sprayer lies along the lane east of the farmhouse's door, tongue west, drawn in forwards (js/farm.js FARM_SPRAYER; he could not be sure to get it in the old way round); gravel under the combine and its header (js/farmland.js FARM_APRON).
- js/farmshunt.js: a tractor without a tool goes by the farm's own planned ways too (FARM_BARE; the valley's driver turned round twice in the shed's lane, 60 s a time); wiggles made straight (farmRouteStraight); speed by the bend (1.4 m/s2), backing 1 m/s; bays driven into square (farmBayIn); ways planned up and down the field road (farmOnFieldRoad), over the fields' first 4 m with a wide tool; what is drawn along the whole way is known.
- js/farm.js: no lining up from inside the pasture (farmFenced), a strip's start looked at again on the spot. js/farm2view.js: cut hay is driven over; loaded bales leave the field.
- BUG-504: the big tractor's cab door is a part of its own and opens, the steps lean in, the landing is open over them, the armrest folded up (tools/blender/vehicles/tractor4wd.py; needs python3-numpy for Blender). js/boarding.js: a door stays open as long as he climbs, all machines. This changes the look of a vehicle Jeremiah has approved. js/vehicles.js is not touched.
## Measured (the checker's clock, High's rules, one play each; build = the last code unless said)
- Bales home: 1044 s before; now 789 to 885 s in seven plays, 841 s last; main c7fcce53 628 s here (716 in Farm #15's play), through bins, milk house and fences up to 2.7 m deep. Not back to live's time: 0 touches of the wagon.
- BUG-504, getting out (the checker does not count getting in): 12.5 cm for up to 3 s before, 5 cm for 0.4 s now (his shins at the floor's edge).
- Second year (year2.play.js, FAST 5): ploughed to sold on all three fields and on into the third season, where the play gives no corn seed; 0 given up, 0 jumps. Touches: sprayer's boom at the dryer 19.8 cm 0.7 s, cart at the farmhouse 5 cm 0.1 s, he round the combine's header 7.5 cm 1.4 s in all.
- Hay sown, mown, tedded, raked, baled, hauled; potato plot tilled to packed: each ends, 0 touches. Hens, eggs, cattle, health, milk, herd out and in: end, 0 touches (build before the last ones). Prune, spray, pick apples: end; at every fifth alley (FAST 5) the sprayer went up to 103 cm into the trees at the rows' ends, at normal speed (all alleys) 0 touches.
- New farm: land taken as done; buildings built one by one, 0 touches but 5 cm 0.1 s three times (an earlier build); then, buildings taken as done, plan to its end. Clearing the land: not played.
- Saves of main c7fcce53 in the middle of a strip, disc and mower on: he goes on, ends (247 and 228 s), 0 touches, 0 jumps, every other tool at its new place from the first look.
- North field: seed 577, spray 558, disc 551 s; middle: seed 540, spray 506, plough 557 s; 0 touches.
- West site: mow 414, disc 398, seed 425, wagon 758 s end (an earlier build). SPRAY DOES NOT END there: held by the disc on his way out. No player has a farm there (js/sitemigrate.js).
- Frame time against main 8c6d6d21, High, perf-same-farm.cjs, 3 copies: yard, six runs in turns, this branch -2.3, +1.2, -1.0, +1.3, -1.2, +0.6 %, on average -0.2 %; against itself +0.3, +0.1, -0.8 %. Field -0.6, -0.5, +0.8 % (itself 2.4 % once). Not slower. (More than 6 browsers at once and they crash.)
- Affected tests (--base debbccf): 57 files picked, run in parts, all passing at the end; three faults found by them put right (two guards in js/farm.js, one in the new test), those files and all the farm's run again. Smoke: 0 page errors, 168 models.
## Open
- West site's sprayer. The sprayer's boom at the dryer when the middle field's first strip begins. Other machines' getting in and out (compact 14.6 cm in its wheel).
- Not run: build:web, full gates, a merge with main 8c6d6d21 (its new tool models may be longer: play sprayer, wagon, drill again after it).
## Commands (N = .claude/handoffs/fix-farm-work10, O = .claude/handoffs/fix-farm-work9)
- S=<scratch with farm.json> PLAY=$N/north.play.js bash $O/run.sh <tag> <_site> seed spray: jobs on the north field; without PLAY the south one.
- $N/year.play.js (hay,plot,hens,...), new-farm.play.js (@FROM@), mid-save.play.js and resume.play.js (a save in mid-strip), cab.play.js (ALL=1), each with $O/trace.js before it through .claude/handoffs/fix-solid-la/dbg.cjs.
- S=... node $N/yard-shots.cjs <_site> <out> east,west Summer,Winter; tractor-shots.cjs <A> <B> <out.jpg>. Pictures for Jeremiah: $N/1-before.jpg, 2-after.jpg.
