Follow GEMINI.md section 3 Blender rules and 4.5 owners.
Branch fix/airplane-north, from trial/sixtythird 2da8003 (main not merged since). Job: PLANE-1 in .claude/tasks.md on main.
Sizes, numbers and the plan: .claude/handoffs/fix-airplane-north-plan.md (read it first).

## Done
- Step 1, measures and plan (53f4f12). The drawn bridge is NOT measured (it only stands with the LA expansion on).
- Step 2, the shore (691653a and this commit), NOT finished: one test fails (Next 1). SITE.southShore (js/sitedata.js), siteShoreZ(x) and
  siteShoreGlsl (js/siteterrain.js), the land itself 'south-shore' in js/plants.js (distance grid), tests/south-shore.test.js 4/4.
  Level circle of 31.5 u at (49.5, 13), land out to about z 30. Town beach, dock unchanged. At the boat launch, x 24, the bed is filled
  in part, still 1.4 u or more under water. PATH_MAX_Z 14 to 36. Snow, map, explore names, mist, surf sound, pets, boats, shader ask siteShoreZ.
- Pictures seen (summer, winter, ground): fix-airplane-north/*.jpg. 0 page errors. White land beyond the campus in the summer ones is in
  "before" too (the script jumps the calendar from December to July). The light differs between some of the pairs.

## Next
1. tests/path-start-pocket.test.js "from the dock pocket" FAILS: with PATH_MAX_Z 36 the goal (9.19, 24.97) is inside the walk grid;
   leg (-7.63, 8.38) to (-6.88, 9.13) hits nothing solid but segmentInLake / footWetLimit (js/scene.js 2480 on) refuses it. Cause not
   found. Do not loosen the test before it is known whether he can get stuck there.
2. The flanks of the land show small steps where sand, grass and snow meet (after-above.jpg, winter-above.jpg). Idea, not tried: judge
   snow and sand by addedLandDistance instead of z, or widen SITE.southShore.rise / fall.
3. Not checked for the shore: walking and driving on it, the ice edge, boats, swimming, his flight's take-off run (it now starts over
   land, js/assembly.js planeCircuitFor), old saves with a boat or a land fill at x 28 to 82, z 14 to 33, frame time, solid checker.
4. Step 3: js/scriptmoves.js and .claude/handoffs/fix-solid-moves-airplane.patch are on origin/fix/solid-moves now (not read yet).
5. Steps 4 to 6 as in the plan and in the coordinator's order. Model: tools/blender/vehicles/ultralight.py; parts by group in
   js/buildmodels.js. Groups covering, electrical, instruments reach the wing tips: split them at the wing root.

## Tests
- npm run test:affected picked nearly everything (over 3,100, about 15 min); files were edited while it ran, so it does not count. It
  showed 3 groups of failures: world sounds (fixed, 53/53), map slices (fixed, 4 pass), the dock pocket (open, Next 1).
- Then 31 files s to w: 349 of 360, the 11 all world sounds, before that fix. 31 files a to r: stopped by a 60 s limit, no result.
- Run it again on this commit, in parts side by side. Full gates, build:web, npm run smoke, old save: not run.

## Commands
- NODE_PATH=$(npm root -g) OUT=<dir> node .claude/handoffs/fix-airplane-north/live.cjs <script.js> <port> : runs a script in the built game
  (SITE=<dir>/_site for another build). m1.js, m2.js: measures; shots.js: pictures (replace TAG and DAYOFF: 0 July, 180 January).
