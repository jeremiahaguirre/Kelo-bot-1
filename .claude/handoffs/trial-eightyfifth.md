Follow GEMINI.md sections 3, 4 and 4.5.
# trial/eightyfifth (Looks update #1 and #2, 2026-12-24): all finished sets in ONE update. NOT live. The coordinator merges to main, after part 1, with the full gates.

## In it (one merge or patch each; trial/seventyninth b335b064 is NOT in it: check `git merge-base --is-ancestor b335b064 HEAD` stays false)
vehicle-looks3 0d92856b (own files only), item-models15 88c6068e, airplane-trailer3 a8b6e555, skins4 c0514d37, factory-line12 89b0555a, machine-looks8 37682305, small-bugs5 2bd9919b (BUG-238 too), weld-look2 abeccfc8, trial/eightythird 9cdbb785.
Looks update #2: main c7fcce53 (part 1, live), fix/skins5 33800b17. fix/looks-start 0f9d5966. **Missing: fix/looks-tunnel** (the freeze in the tunnel to LA; touches js/shaderwarm.js too), when the coordinator sends its sha.

## Decided in the joins
- Laser cutter: the board line's (973 x 765 mm, the maker's size) stays, dressed in sheet 6's look (tools/blender/workshop/smt_line.py laser()); machines/laser.glb and its pipe to the wall are out.
- MJF build unit: rolls into its gap the machine looks' way (BUG-270). Seen from the printer into the gap, 3 cm clear of the station; whole job played on 90f0c02b, ends with the part stored. His hands were crossed and 30 cm off as he turned it: cured (5e146e82), under 12 cm in the whole turn. As in the live game: his head dips into the station's front as he unpacks (not cured, no number).
- Paddles of canoe and kayak: in his reach (small bugs) and resting on the new boats (vehicle-rest test); worked out on the shapes, not looked at.
- BUG-455: the airplane trailer's sign on a plate. Its .glb is built with look.py of a8b6e555 (the newer one makes it too big). planetrailer, wingstand, stepstool are among the exceptions of tests/vehicle-budget.test.js.
- Blender here: python 3.12 needs numpy: `pip install --target <dir> --python-version 3.12 --only-binary=:all: "numpy<2"`, then PYTHONPATH=<dir>.

## Measured
- Affected tests, all passed: 2890, 3758, 3785, 1474, 4127, 4030 (sets 1 to 5, machine looks), 4487 (small bugs and welding together, 92a5c576). The last join (9cdbb785 and the machine files loading later, f32616f5): 1787 of 1787.
- On 92a5c576: smoke 168 models, 0 page errors; a save made on 234874d3 loads, 0 page errors (a young one, one vehicle).
- Touches (solid-check.cjs set to High; m8 m3 v14 v15 v8 jobs1 jobs3 shop1 shop23 north12 north34 hall farm planebay m2 la1, farm by season), against 234874d3: no more than there but one, 5 cm for 0.1 s on Workshop floor 3 from the PCB mill. In both alike: farmhouse south (6.9 cm, stops 1.1 u short) and m2, the airplane pushed with a truck beside it (3.3 s). Field work was not played (he learns the tractor first).
- Frame time, High, perf-same.cjs against 234874d3: town +1.9, Workshop 1 -0.4, 2 -7.4, north 1 +1.4, hall -1.9 % (1 + 1 each); north 3 +2.0 (+/- 2.2), farm -0.1 % (+/- 0.8) (3 + 3).

## The slow start: cured (fix/looks-start 0f9d5966 joined, b82118d0; cause and tools: fix-looks-start.md)
- First picture on the join, with skins5's final code, High, 320 x 240, software drawing, 3 rounds in turns, medians: Classic 5.7 s (live 6.0), Ember 5.8 (live 6.1). This container drew faster than the ones before: compare only within one run.
- The first view, 6 s and 22 s later on Medium and Low beside live, Ember on Medium: looked at, the same; 0 page errors.
- skins5 and looks-start both hold back his old body's shaders (skinLetGo, shaderWarmKeep): both in, 353 shader and skin tests pass.

## Looks update #2
- The sheet: trial-eightyfifth/sheet-small-1.jpg and sheet-small-2.jpg (before = live c7fcce53). The snow pair is Medium. No pictures of: ice auger, snowman, the plate under the airplane trailer's sign.
- Places looked at by day, High: town, Workshop 1 to 3, north 1 to 4, hall, LA street, farm meadow (no farm built on it).
- Boats, BUG-474: not the game's. The canoe was left out when my script put him at the dock while he was busy; the live game does the same with it (2.2, 26.2). Sent off by his own legs, straight after wading through snow or reading at the NetNode: 3 of 3 end here, 3 of 3 on live.
- skins5 joined: 913 nearest tests pass (skins, cabs, vehicles, machines, bundle), smoke 168 models, 0 page errors. Classic, ember, obsidian_star, nebula_violet live in 10 of the new vehicles: 0.9 cm at most in anything. Dragon, Black Hole, Lightning Bot, Phoenix looked at in pickup and helicopter: 0 cm, after one cure: the Dragon's horns stood 10 cm in the new helicopter's roof (they were hidden or not by 1 cm; js/skins.js skinUnderRoof, the margin is 0.09 now; 332 skin tests pass). scripts/skin-cabs.cjs takes the vehicles with ; between them.
- scripts/solid-film.cjs drew a machine's far stand-in too (a second door on the parts washer): cured. fix-machine-looks8/washer-before-now.jpg still shows it.
- Pictures: a machine on a Workshop floor is only drawn while somebody is on that floor: shopVisitStart('f1'), then svTravel({ floor: 1 to 3, north 11 to 14, x, z, yaw }). Both builds in the same camera mode (state.cameraMode): Follow keeps the roof on, Explore lifts it, so the light differs.

## OPEN 2
- Join fix/looks-tunnel; then npm run test:affected once (a shallow clone: give it --base <sha>, else it picks 0 tests and ends well), smoke, an old save made on the live main, touches of the parts the last joins reach.
- Then the full gates, one run, by the coordinator.
- Test chains: one worktree each, two in one spoil each other.
- Commands (NODE_PATH=$(npm root -g); live = a worktree of main c7fcce53, built): `node scripts/live-old-save.cjs <live _site> _site`, the same with IN_LA=1 (both passed on 90f0c02b, a young save); `node scripts/solid-check.cjs <part>` for m8, jobs1, jobs3, v8, v14, north12, la1: the cabs, MJF unit, boats and LA are what the last joins reach; `npm run smoke`.
- Not run since 90f0c02b: smoke, old save, touches; affected tests as a whole not at all in Looks update #2 (nearest files only).
