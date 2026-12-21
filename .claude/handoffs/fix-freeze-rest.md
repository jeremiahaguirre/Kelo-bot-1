Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/freeze-rest = fix/perf-render 614745c + origin/fix/roof-freeze (clean merge 17481a18). main was merged at 614745c. fix/perf-render is in the coordinator's trial: do not touch it.
State: no freeze work done yet. The merge itself: build:site ok, smoke 104 models / 0 errors / 0 4xx, 55/55 in the roof-heights, indoor-route, shadow-batch, picture-batch, graphics-level-switch and minimap-slices tests. Full npm test NOT run on the merge.
Goal (coordinator 2026-12-21; Jeremiah's main complaint is the screen freezing while Kelo does something). No visible quality loss at any level.

Next, in order:
1. js/driving.js (you own the grid and search part; Driving #19 knows). Audit: grid rebuild 140-367 ms, plus long findPath.
   - drvTerrain (driving.js:82) recomputes the WHOLE grid, 5 ground heights a cell, whenever drvTerrainKeyNow (:75) changes, i.e. on any world edit, grade, blast or every 40 earthVersion steps. Then drvWide is cleared and drvDilate (:101) redoes every width.
   - Idea, not tried: keep heights per cell; on a key change recompute only cells near the changed edit (grade reads one cell to each side), re-dilate only that window, build it in slices and swap when complete. Must give a grid equal byte for byte to a full rebuild: test it with random edits.
   - drvFindPath (:241) does several passes over all cells before searching: pathBlockedGrid, drvDilate(base), blocked, cost with drvNearZone. Measure these apart from the search. findPath is synchronous for its callers (driving.js:576 and manoeuvre.js:415 wrap scene.js findPath), so slicing it means changing callers; first try caching what did not change.
   - Prove the same routes: many random from/to pairs and vehicles, old code against new, identical point lists.
   - Merge check: git merge-tree against fix/std-vehicles3 today conflicts in GEMINI.md only (it adds 73 lines to driving.js); fix/fuel-real-2 merges clean.
2. The freeze after the world appears (coordinator measures 695 ms on the combined trial). My trace is of OLD main, Balanced, so re-trace first: 550 ms at 4.0 s (292 ms of it roof raycasts, replaced by fix/roof-freeze) and 467 ms at 4.5 s (10 new shader programs on first draw, 20 textures, 317 geometries; getProgramInfoLog 128 ms, which built games now skip). Likely left: first-draw shaders. js/shaderwarm.js:85 calls renderer.compile, but anything drawn before the walk reaches it still builds on its first draw.
3. 10 minutes of normal play (own routines, Workshop, driving, a building going up): list every frame over 100 ms with its cause; fix your own, report the rest. LA arrival belongs to LA #1.
Limits here: software GL without KHR_parallel_shader_compile, so background shader linking cannot be measured. The ms are noisy: run timings alone and repeat them.
Commands: npm ci; npm run build:site; node scripts/perf-probe.cjs _site <out> 600000 high (long frames with CPU profile in play.json, load in load.json); perf-areas.cjs, perf-shots.cjs, perf-level-switch.cjs, live-joined-check.cjs, live-old-save.cjs (usage at the top of each).
Older notes: .claude/handoffs/fix-perf-render.md.
