Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/small-bugs (Small bugs #1), origin/trial/eightythird 08402417 merged in. For after the big update, on a yes of its own. BUG-347 and 348 went into the trial by cherry-pick.
Done (seen live before and after unless said; pictures in fix-small-bugs/)
- BUG-193 the wood bench's real tools (work-bench.glb, from fix/workshop-next); a guitar or drone lies on the top, not in it. bench.jpg. BUG-206 was in the trial already.
- BUG-227 needs nothing: go-kart notching 13.8 cm at most over 1043 frames at true pace, oil change 15.7 (rule 20).
- BUG-285: the lane is fix/farm-work2 80936204 (not in the trial yet), mine is out again. Here only js/realism.js: no wild grass in stubble (an older test said it stays: changed). Their farmBuildLane still takes farmShownGroundY alone: at the road's end the drawn ground is cut away and the lane begins in a hollow 0.7 deep; cure: Y = max(farmShownGroundY, getAnalyticalGroundHeight), and its first row 0.5 onto the road.
- BUG-275 js/farmland.js farmGroundHeight, farmSinkOldGround; js/scene.js farLandsSkirt (also without a farm, z -1427). valley-east-seam.jpg
- BUG-296 js/realism.js keloTown 0.1 in from the edge; js/scatter.js: grass laid anew when the snow lies. east-meadow-winter.jpg
- BUG-314 js/materials.js paneNoLamps: the room's lamp stood on the panes. Seen with the lamp switched on by script, not in a visit. netnode-panes.jpg
- BUG-339 js/look.js LOOK_SHADOW_OK: the same five shadow samples for every pixel. Seen at floor 1 and floor 4, not at the very side Machine looks #7 meant. shadow-edges.jpg
- BUG-286 js/farmland.js farmWindbankShape: 43,494 m3 of bank for 43,462 left over, 5.5 m high at most, on the farm's own ground mesh. farm-windbreak-bank.jpg Given to Solid LA and farm #9 while I built it: one commit, 946d5dd6; keep it or `git revert` it, not both.
- BUG-271 js/machines.js wsMachineTaken: the second job waits, played whole (first job, refused, collected, second job). What somebody asked for once goes into the queue.
- Gates: 437 affected test files pass; an old save with a finished farm loads with 0 page errors, its 14 buildings and the bank there. Full gates not run.
- Frame time at the benches, both orders averaged: High 26.6 / 26.7 ms (trial), Low 21.7 / 21.9 (one order). At the farm not measured.
Next, in order (coordinator, 2026-12-23)
1. BUG-356: a trip "up the mountain" ends behind the Workshop. Goal: a real place on the slopes (from z -260) that wheels reach, there and back in a sensible time; a kind that cannot get there: its card names the place it does go to. js/trips.js TRIP_PLACES.mountain (a point inside the Workshop), TRIP_GRID (reaches only to z -172), tripIndoors, tripOnWheels; the snowmobile's trip hangs on it too.
2. BUG-360: ready-made activities in js/agent.js with the old map's places: each ends where the card says, with a deed that shows it, or goes out; js/needs.js eatSomething keeps the last line in the bubble; js/skills.js says "riding the bike" on the e-scooter; chop a tree takes 1391 s.
3. BUG-353: Valley Station's stair rails (js/railway.js) get posts, solid, he walks clear of them.
Open findings
- Quarry shift and "from the start" end "machine out of reach" on main and in the trial (the low-loader stops short with the KX308).
- The MJF build unit: "There isn't room to get the build unit through. I'll unpack it here", each time seen.
- The farm's weeds are drawn nearly black in summer at noon, High (told Solid LA and farm #8).
- The boat glides off the dock by itself, he makes no pushing movement.
- Broadleaf trees where the bank grows are only set right at the next load (read, not seen).
Commands
- PORT=7801 LEVEL=high node scripts/hot-look.cjs _site &   then curl /run and /shot (its first lines say how)
- node scripts/live-boat-dock.cjs "A canoe" <out prefix>; node scripts/live-build-step.cjs <out> gokart notch 0 6 9
- node scripts/perf-bench-ab.cjs <trial _site> _site high 4   (alone; swap the order, the second one reads slower)
