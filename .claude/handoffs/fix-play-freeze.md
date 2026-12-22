Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze (Performance #3, 2026-12-22). First set e205f3b2 (main bde00929 merged in) is in the coordinator's trial
Freezes WHILE PLAYING. Headless, software drawing, High, 1280x720, drawing skipped (JS and shader time only): a real graphics card and Windows are NOT measured.
## Frames over 100 ms, two runs each (main = ce04ecf5, new = 06ca45e9 and its first merge 7e8b2e7a)
| | main: count (worst) | new: count (worst) |
|---|---|---|
| First trip to a basement (Storehouse, Museum) | 3 (1233 ms), 3 (1200) | 1 (150), 0 |
| Menu, every tab, Workshop visit, places, save | 15 (350), 12 (283) | 1 (117), 0 |
| NetNode, cafe, house, Workshop floors 1 and 2 | 2 (150), 2 (150) | 0, 0 |
| Painting a watercolour | 2 (183), 2 (167) | 1 (100), 1 (117), neither from the painting |
World shown after 5.7 to 6.5 s (main 6.2 to 7.0). 10 minutes of free will on main 565f86f8: one frame, 283 ms (walking out of the Workshop, fixed); NOT run again on the new build yet.
## Done
1. js/basements.js runIndoorTrip: the whole scene was compiled for a target High never draws into (91 to 96 shaders made for nothing). Now `shaderWarmModel` and `earthCutReady` make only what is needed, over frames.
2. js/skinsui.js: the skin cards keep their shaders, one step a frame, stop while the World tab is closed.
3. js/shaderwarm.js: pictures sent to the card ahead (`shaderWarmSend`, 3 ms a frame); without the parallel compile extension a fence tells when a shader is done; `shaderWarmModel` (before a loaded model is swapped in: js/vehicleglb.js, js/realmodels.js), `shaderWarmTurned` / `shaderWarmSeeThrough` (before a material changes so that it needs another shader). NEVER call renderer.compile(scene, ...) while playing (a test forbids it).
4. js/workshopbuilding.js: floors built one machine a frame before he goes in or up; one route search a frame; js/shopvisit.js the same for a visitor.
5. js/paintrender.js: `if (artDue()) await artRest();` between passes. js/tryit.js: the map in slices.
## Pictures
World: prepared shaders against freshly made ones, town and Workshop, day and night: 0 of 256,000 px differ. Paintings: all 7 media identical to main (scripts/paint-same.cjs). Skin cards: 7 of 8 identical; "classic" differs because main draws it before one of its pictures has loaded (main's own second drawing equals the new one).
## Gates
npm test on 06ca45e9: 2694, 2693 pass, 1 fail: tests/workshop-access.test.js asked for the answer in the same instant; only that test was changed (00442082), passes. Syntax, no duplicate names, both builds, smoke 148 / 0 errors, old save from main loads. After merging the follow camera (bde00929): 709/709 in the areas touched, smoke 0 errors; the full npm test was NOT run again on that merge.
## Next (second set, on this branch; the coordinator cleared both files)
1. `git merge origin/main`; fix/driving-next2 fd9a9ea5 must be in it before js/manoeuvre.js is touched (it changes js/scene.js keloClock and driving code).
2. js/basements.js buildTrench (~75 ms as the cut opens, the 150 ms frame): `ground(x, z)` is asked up to 3 times a corner over 9 rows with the same x, z: keep the heights of one call in a Map (read in the code, not tried). Heights must stay identical. Its own shader (MeshLambertMaterial) is new in that frame too.
3. js/manoeuvre.js manDistMap / manConsider (54 to 70 ms) and drvFindPath (74 ms), one frame while he brings the bike home (117 to 217 ms frames, main too). Keep every plan identical: prove by hash over a set of drives.
4. Then on High, two runs: 10 minutes of free will, first weld (PLAY_SET=jobs PLAY_JOBS=migtig), first print, trip. None of these is proven on the new build. A 10-minute run was started and stopped at this handoff: no result.
Heads-up: fix/floors adds a shared floor material and photo sets; its shaders must be prepared (js/shaderwarm.js).
Pitfall: do not time anything right after loading (it counts the game's loading: my first painting numbers were wrong for that reason). Run alone: one slow spell of this machine made a whole run a third slower (17 long frames, the repeat had 2).
## Commands (nothing else running)
PLAY_SET=sky|rooms|north|basement|jobs|paint|print|ui|trip SETTLE_MS=15000 ONLY=play PLAY_SCRIPT=scripts/play-events.js node scripts/perf-probe.cjs _site <out> 100000 high
Check in log.txt "did:" that each step really ran (false = it did not, "why" says why).
