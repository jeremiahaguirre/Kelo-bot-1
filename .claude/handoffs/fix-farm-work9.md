# Handoff: Farm #15 (2026-12-24), branch fix/farm-work9 (from fix/farm-work8 52bae9d7, trial/eightysixth 4204d272 merged in: ad4e6bf0)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, skills kelo-test-gates and kelo-live-check. Push only to fix/farm-work9; no AI lines in commits. Full gates: never run on this branch.
## Found
- The touch checker never looked at the tool behind the tractor. Looked at (scripts/solid-page.js, new), it went through the fuel tank (308 cm), the farmhouse, fences, the milk house and other tools on ordinary drives, in 5 of the 5 jobs then played: only the tractor was known to the driving.
## Done
- The tool on the hitch is part of the vehicle: js/vehiclesolid.js vsWithTool, js/farm.js farmToolOn (Driving #41 told). Nothing changes for a vehicle without a farm tool.
- Its way through the yard is planned as tractor and tool are drawn: js/farmshunt.js farmToolRoute, farmToolDrive (called by farmDrive). He backs in from a spot ahead (farmAhead), stands before a way is looked for, is at a place only when he faces the right way.
- The tools' places (js/farm.js farmImplParkSpot, js/farm2.js FARM2_IMPL_ROW, _DM): each where a way out and back in was found. Tedder, rake, drill, disc along the front yard; plough behind the bins; mower, square baler, hay wagon before the shed; mixer behind it; the tiller out of the lane's mouth, which was BUG-490. Header and combine bay 1.7 m further north. West site: the plough 2.2 m lower, it reaches to one side only.
- The yard's map is gone over as a tool is put on or set down (vsAskLand): the sprayer's tail stayed on the map as a ghost and held it. Booms open only where there is room. The hay wagon stops in the gap at the hay shed's west end.
- BUG-489 (js/farmland.js): a log turned the other way round in one frame (angle past half a circle); t84 lay past the land's edge, where he was not let stand; he stands clear of other trunks; a tree never sawn keeps its limbs at the heap (land.leafy, saved); a heap let go stays as high (land.lie, fifth number).
- BUG-466: farm machines fuelled by nozzle and hose (farmTankRig, js/fuelhose.js), the compact tractor has a filler.
## Measured (High's rules, the checker's clock, one play each)
- Clearing, two strips: 0 jumps (3 before), every tree sawn, no trunk touched longer than 0.1 s (6 s before); 1185 and 1036 s.
- All 18 jobs on the last build: plough 572, disc 449, fertilize 504, seed 418, spray 500, harvest 532, till 661, plant 609, cultivate 611, dig 620, mow 530, ted 433, rake 486, bale 533, balesq 521, feed the cattle 547, orchard 638, the bales home with the wagon 1044 s (716 before: he goes round with the wagon now, not through things). Each ends, 0 turns given up, 0 jumps, 0 touches of tractor, tool or him, but for getting in and out (below). After it only two guards for undrawn machines were added (seed played again: 412 s, 0 touches).
- BUG-436, same checker, live main c7fcce53 against this: mow 526 / 530, seed 430 / 418, disc 429 / 449 s; main's fertilize does not end.
- BUG-412: the spreader set down and left, 0 touches.
- Fuel: row-crop, big and compact tractor, combine: 75 of 75 % by nozzle, nozzle at most 25 cm from his palm, all parked after.
- West site (west.play.js): mow 457, disc 425 s, 0 touches. No player has a farm there: js/sitemigrate.js moves it as the save loads.
- Saves made on main c7fcce53 (farm-saves.cjs east, eastherd): 0 page errors, only the cows had walked on.
- Affected tests (--base ad4e6bf0): 68 of 525 files picked, all passed, in parts; the two that failed first (farm-gate, job-timing) put right and passed after. Smoke 0 page errors, 168 models.
- Frame time against ad4e6bf0, High, perf-same-farm.cjs: yard +3.1 % (+/- 1.6) and +2.0 % (one copy, profiled), field +2.0 % (+/- 2.2); the same build against itself -1.5 % (+/- 2.9). So not shown to be slower, not shown to be equal either; the profile names none of the new functions, worst frame 52 before, 43 now. Measured on the build before the two guards.
## Open
- Getting in and out (js/vehicles.js, Driving #41's): 12.5 cm in the big tractor's cab for 1.2 s, 14.8 cm in the compact's wheel for 0.3 s.
- A search for a way, tool on: up to 16,000 places, 3 to 5 s of computing when there is none (he stands, 8 ms a frame). None ran out in the last round. The bare tractor's way into its bay still takes js/rigplan.js 2.7 to 4 s (found).
- farmShedLane's bend (FARM_SHED_BEND) is for a tractor without a tool only. The second year (year2.play.js) and a new farm built from nothing were not played with the new places. Not looked at: how the new yard looks in pictures.
## Commands (N = .claude/handoffs/fix-farm-work9, D = .claude/handoffs/fix-solid-la; farm.json: gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz)
- S=<scratch with farm.json> bash $N/run.sh <tag> <_site> mow disc orchard ...: played to the end, tool and tractor against everything, jumps, give-ups; PLAY=$N/west.play.js: on the west site. ALL=1: touches while getting in and out too.
- S=... bash $N/places.sh <_site> '' 'mower,rake|' 'disc|{"disc":[[56,20.5,0]]}': a way out, back and in for each tool, or for places tried (metres, facing), 25 s a group. Lift a tool from where it stands and the map shows it there for a while: judge by a play.
- node $D/dbg.cjs <_site> $N/fuel.play.js (fill in @OPS@): fuelling.
