Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/farm-tools (Farm tools #1) -> next machine: the tools' room, part 2 (BUG-380, 412, 420, 436)

State: BUG-439 (mowing lost) is cured in ee30c1ea720dde1435a59bd85aa3a13ef957ffd4, on 0f3d4e39 of trial/eightythird; the coordinator took it into part 1. After it only this handoff. Part 2's layout is a patch, not committed in js: fix-farm-tools/layout.patch.

**Done (High, normal speed, one run each, game seconds; main / with the cure):** mow 485 / 483, fertilize 378 / 609, cultivate 610 / 822, dig 684 / 950, orchard spray 587 / 788, seed 337 / 395, feed cattle 465 / 500, till gives up / 983, disc gives up / 478, spray gives up / 445, plant gives up / gives up at "parking the field machine" (held by the tiller). Main's figures but mow and fertilize are from the old test farm (truck and combine swapped).

**Where the time goes (trial against main, cultivate and dig):** the way in by road and gate about 115 s, about 65 s of it the gate (stays; Driving #37 shortens the line-up at the gate); getting square to the tool 50 to 210 s; the field itself nothing. Goal: at most 20 % longer than main, no jump at hitch or set-down. Cultivate has about 7 s left for the tool after the gate, so the layout alone will probably not do.

**Square ways back, tool ON (room.cjs, poses with a square way of all that stand clear):**
| tool | trial's places | layout.patch |
|---|---|---|
| planter | 3 of 227 | 184 of 266 |
| tiller | 6 of 210 | 175 of 229 |
| cultivator | 3 of 282 | 233 of 303 |
| digger | 131 of 283 | 232 of 289 |
| airblast | 120 of 279 | 196 of 297 |
| mower | 5 of 169 | 37 of 230 |
Not moved by the patch, measured with it: tedder 5 of 191, rake 5 of 47, bale wagon 1 of 66, baler, square baler and mixer 0 (their coupling point itself is not clear), cart 6 of 7, spreader 7 of 55, drill 7 of 45, sprayer 234 of 379. Where only 5 to 7 are left he must stand lined up already. Disc and plough not measured.

**The patch:** row at farm metres 7.6, 10.9, 14.2, 17.4 (dm 75.5), airblast 20.8 (dm 76), mower 24.4 (dm 78, unchanged), compact tractor's bay [27, 97]; the farm tractor's bay as on the trial. No whole job played on it. Tried on trial/eightyfourth 7b0c0fbf with ee30c1ea picked in.

**Next:**
1. Put the patch on trial/eightyfourth's head with ee30c1ea in it, build, play the ten jobs and feed cattle (run.cjs below).
2. Places for the hay tools, mixer, cart, spreader and drill: try a place by changing farmImplParkSpot and look with room.cjs (a few minutes) before any whole job.
3. Only then refuse a slant in farmAtCoupling (js/farm.js; 0.3 u, 10 degrees).
4. Old saves: js/sitemigrate.js farmLeftovers puts back only the older compact bay (inside the grain bin); a compact tractor saved at [48, 96.2] must come over to [27, 97] too, while loading, unseen.
5. tests: farm-tool-row.test.js in fix-play-check/tools-row (branch fix/play-check3), its bay limit is 4 m, here the hay shed is 3 m off.
Agree on js/farm.js with Solid LA and farm #13 (wire, truck's haul) and the season's owner.

**Open:** at the hitch the tool jumps further than on main: seed 5.8 u (main 2.9), fertilize 7.6 (2.8), spray 6.2 (2.7), mixer 5.2 (2.7); disc 11.9 (no main figure). Cart and spreader 8 u apart: he backs off there for 10 to 20 s on his way home. In the last metre to a spot he turns 0.25 rad every 10 s (Driving #37). ee30c1ea was not played with trial/eightythird 8bf99ada and later. No full gates run by me. Since which build mow was lost: not looked for.

**Commands** (scripts/all-jobs.cjs must export `open` and know --level: a checkout of fix/play-check8, with Driving #37's line of 76519d1d in all-jobs-list.cjs: `farmBay(v.kind)`):
- `JOBS=<that checkout>/scripts node .claude/handoffs/fix-farm-tools/run.cjs <out.txt> <_site> "farm:field mow" 140` one job, traced, every jump of a tool listed (feed cattle: farm2:FeedCattle, day 200).
- `JOBS=... node .../ret.cjs <out> <_site> '[["mower","tractor",375,-53.7,-2.76]]' [patch.js]` only sets down and parks; patch.js changes the code in the page.
- `JOBS=... node .../room.cjs <out> <_site> '[["tractor",["mower","rake"]]]'`
At most four pages, no tests beside them. The clone is shallow: `node scripts/affected-tests.mjs --files=js/farm.js,...`, else it picks 0 tests. Never use the farm's fast mode on part 1's trial: it drives at three times the speed there.
