# Quarry shift #1 (2026-12-28), branch fix/quarry-shift from trial/update4c f1d19c58. No PR
## In the branch
- BUG-511: NetNode Lane's mouth flared (js/roads.js netnode_lane_mouth), the lamp in it moved from x 6 to 7.7 (js/scene.js). A bike rides in and out from both sides, 3 plays (seeds 7, 11, with LA). Still seen: coming from the east it once shuffles 18 s in the mouth (planned 5-leg turn). drvSize takes the bike for 3.75 u long, its drawn boxes end at 2.8 u (js/driving.js: Driving #65's).
- BUG-578: js/realism.js FOLIAGE_BOUGH_LIGHT (needles, by the define KELO_BOUGHS; the woods' floor by kLit), js/chunks.js keeps the define in its copy; tests/fir-shade.test.js.
- The shift itself (js/quarry.js quarryMuckAt, QUARRY_WAIT, quarryInSeat, quarryBringExcavator; js/blasting.js waitAt, BLAST_SET_AHEAD): what and how measured is in .claude/tasks.md, BUG-586. An excavator an old save has up on the bench comes down over its front once.
- js/vehicles.js, the dirt haul (about line 2650): the excavator loads the truck with nobody in it there too. Not cured, not this branch's.
## Not in the branch: BUG-586, js/lowloader.js articOver (Driving #65)
The line and the plays: .claude/tasks.md, BUG-586. Without it the quarry shift with LA still ends "machine out of reach" here.
## Tools (fix-quarry-shift/), after trial-update4/setup.sh
qs.run: whole shift with a time for each part (RUN of jt.cjs; take its two pipes and the blank after them out for job.sh). sh.py, trc2.py <json> <from s> <to s>: results, trace. vein.cjs: follow camera pictures at a place (LEVEL, HOURS=9,12@x_z_heading, TOG). qpic.cjs: pictures of the shift, TAG=A to the blast, TAG=B after it.
A shift called bare (quarryShift) needs quarryBusy set, or the busy watchdog lets him go in the middle of the drilling: scripts/all-jobs-list.cjs calls it bare. The game's own start sets it.
