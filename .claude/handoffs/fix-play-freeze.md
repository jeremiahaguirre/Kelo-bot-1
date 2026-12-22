# fix/play-freeze (Performance #3, 2026-12-22)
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

## Next (second sha)
- setEarthCut / buildTrench: about 75 ms of ground heights in one frame as the cut opens (the 150 ms frame).
- js/manoeuvre.js manDistMap / manConsider and driving's findPath: 60 to 95 ms in one frame while he brings the bike home (frames of 117 to 217 ms, main too).
- First weld, first print and a vehicle trip were not proven on the new build (the script's steps were refused: he was busy); snow and dusk had no long frame of their own on main (one run).
- 10 minutes of free will again.

## Commands (nothing else running)
PLAY_SET=sky|rooms|north|basement|jobs|paint|print|ui|trip SETTLE_MS=15000 ONLY=play PLAY_SCRIPT=scripts/play-events.js node scripts/perf-probe.cjs _site <out> 100000 high
Check in log.txt "did:" that each step really ran (false = it did not, "why" says why).
