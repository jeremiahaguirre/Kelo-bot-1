Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-freeze3 (Performance #5, 2026-12-22), main + trial/thirtyfirst ccf1d8b0
High, headless, software drawing, 1280x720. NO graphics card and no Windows machine was measured.
## Average frame (scripts/perf-ab.cjs: both settings taking turns in one running game; JS only, draws skipped)
| Saving | Before -> after |
|---|---|
| js/rayfast.js: rays try only the triangles (and instanced copies) near them | Workshop 34.8 -> 14.3 ms a frame (explore view, close by) |
| js/homeaway.js: home's objects sit out the drawings while LA is on the screen | LA 21.6 -> 19.2 ms |
| js/lighting.js: a lamp that does not reach a pixel is left out of its sum | lamp sums a pixel 15 -> 0.9 town, 2.6 Workshop, 0 in one LA view (counted by rays); software drawing showed no clear ms gain |
Same spot, clock stopped, 0 of 256000 pixels differ: lamps (Workshop and LA day and night, town night), home away (LA day).
Rays: same hits, order and numbers as three.js (tests/ray-fast.test.js) for still, moving, instanced, skinned, morphing shapes and shapes changed after their first ray. Skinned and morphing shapes go three.js's own way. A shape changed WITHOUT needsUpdate would keep its old boxes (the graphics card would not show the change either).
## Freezes (frames over 100 ms, one run at a time)
| Run | Frames over 100 ms (worst) |
|---|---|
| World shown, first 12 s: trial | 4 of 5 loads had one of 1029-1341 ms; now 0 of 6 loads, worst 201. Shown about 1 s later here |
| Weld job to its END | 1 (117, bike practice before it) |
| Woodshop floors 3-4 (time limit reached), night in town, storm and winter, print | 0 |
| Trip | 2 (133), before the trip began |
| Basements | 2 (100) |
| Free will, 10 min | 1 of 29361 (117, a drive's route) |
| LA unlocked | was 1 (233), now 3 (133) |
| Walk to the LA station | was 7 (200), now 7 (150) |
| Ride out | was 10 (117), now 1 (100) |
| Tunnel, behind the black | was 12 (333), now 12 (283) |
Cause and cure: photos that arrive late were all sent in the next frame (22 at loading, 357 ms; the rail bridge's 8, 147 ms): sent first, a few ms a frame, then put on. The showing had a 6 s limit of its own next to the 6 s the shaders may hold the first picture. The way inside a building (54-76 ms) is looked for over frames. The rail bridge comes a piece a frame. The cutting's ground (47 ms of 117) with fewer steps.
Tried and dropped: keeping matrices of still objects (no gain: the visiting costs, not the sums).
## Gates (the code of this commit; only this file changed after)
npm test 2956 pass, 0 fail, 0 skipped; syntax, no duplicate names, both builds; smoke 151 models, 0 page errors; a save from main 6150e7f loads with 0 errors.
Memory of the ray boxes: 593 to 649 kB in all (268 to 318 shapes), the biggest 258 kB; about 3 bytes a triangle. The instanced copies' balls (32 bytes a copy) are not in that.
## Open
- LA station walk and tunnel: software shader compiling; a card with parallel compiling may not show it (not measured). LA teleport is a test shortcut, not a freeze he sees.
- Next saving: draws in LA (1501 in Boardwalk Ice Cream, 741 at Bright Byte; js/picturebatch.js does not join LA). In LA js/surfaces.js surfaceFitMesh takes 125 ms for one joined shape, in the dark.
- js/explore.js exploreArmMeshes gathers its list in 15-47 ms twice a second in LA (Camera and LA rooms #8).
- LA shop visits ran 45 s each, not to their end.
- What a real card could change: which of draws, pixels or JS is the limit; the lamp saving counts only if pixels are; branches cost differently per card.
