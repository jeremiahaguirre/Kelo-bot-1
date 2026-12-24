# fix/speed-last (Speed #1, 2026-12-24). Base trial/eightyfifth 92a5c576 with 440ca336 (js/shaderwarm.js) picked. Software drawing, no graphics card measured
## Done
- 8c6f247e js/roomsight.js: in the Workshop a shut roll-up door counts as wall; what is seen from the shop through the wing (and back) is only what is in there or shows through its own openings; the check stays on while he works in there, every wall whose material is thinned out taken as open (its plinth shares one material with the front's, all round).
  High, A = 92a5c576 + 440ca336, B = new, 2 + 2 copies in turns: floor 1 -13.2 % (+/- 0.7), draws 908 > 696; welding table -16.4 % (0.1), 908 > 699; floor 2 -10.1 % (1.2), 875 > 702.
- Pictures (scripts/sight-same.cjs, 480x270, midday, High), with the check and without it, places in the shop and the wing: working front 28 of 28 the same pixel for pixel, doors down and up. Front solid: only dots where the software drawing lets light through a shut door's own face, and one single dot (wing, place 5 of seed 31) not explained.
- BUG-258 js/scene.js findPath: a "no" is remembered for the same question on foot, 30 s, as long as nothing solid changed. 400 ways and refusals (scripts/path-probe.cjs) the same as the base's; no way: 7 to 12 ms, asked again 0.0. NOT done: searching in slices; the longest single search seen was 27 to 53 ms, not 150 to 250.
- Tests: room-sight (8), path-no-remembered (1).
## Against live main (scripts/perf-same.cjs high, 2 + 2 copies in turns; median / worst ms; no frame over 100 ms anywhere)
| | main | base | base against main | main | new | new against main |
|---|---|---|---|---|---|---|
| town, walking | 18.5 / 34 | 17.1 / 30 | -6.9 % (+/- 2.0) | 16.4 / 30 | 15.1 / 25 | -6.7 % (2.7) |
| home, standing | 12.4 / 59 | 11.3 / 32 | -8.0 % (0.8) | 10.4 / 42 | 10.1 / 30 | -3.1 % (0.4) |
| Workshop floor 1 | 13.9 / 25 | 12.7 / 21 | -8.4 % (3.0) | 11.3 / 22 | 10.5 / 17 | -6.6 % (0.8) |
| Workshop floor 2 | 17.4 / 33 | 11.5 / 29 | -34.5 % (2.5) | 16.0 / 27 | 11.4 / 24 | -29.6 % (1.2) |
| driving, pickup, one copy, whole frame | 39.2 / 75 | 39.1 / 73 | -0.1 % | 37.8 / 65 | 37.1 / 56 | -5.0 % |
In the Workshop he does not walk the same way in main and in the new builds (up to 45 u apart), so those rows are no strict comparison; base against new above is. Driving: the game's own part is +4 % against main in both builds.
## Tried and not kept
- play-freeze7's joined floor lettering: +1.9 % (hall), +1.9 % (weld), -3.9 % (floor 1; +/- 2.5): noise, taken out again. Its fades: the base's js/followcam.js is the newer one, nothing to take; the longest frame at a first fade was NOT measured. 0047910d, 88103349, dbf8a6e1 and the oil corner are on the base; 4f60e874's boardReach too.
## Open
- BUG-164, for the owner of js/la*.js: in the tunnel to LA the looks update makes a set of shaders at once, live main does not (two rides each, --nodraw): one frame of 317 and 433 ms with 37 and 32 programs in the first two rides of this branch, 267 (+39) and 300 (+36) on trial/eightyfifth without any of this branch; in three later rides of this branch 150 to 233 ms without the big set. So it comes and goes. The programs' keys differ in the number of lamps (15 > 6 and 0 > 9 as the light goes over to LA, later 8 > 7 and 6 > 7): laPrepareInFrames (js/latrip.js) prepares for another number of lamps than the picture has. His own four materials are late there as well (76 ms together). Not cured here.
- Station walk: 0 to 3 frames of 100 to 117 ms, main 0 to 2.
- The north building and the hangar as next rooms, the same way (sightNext), are not done: from floor 1 the ground and the north building still come in through the wing's roof (5 % see-through) and high windows.
- Not checked: the Low and Balanced levels, night, the follow view while the lens moves, a real graphics card, an old save, npm test in full.
## Traps
- scripts/affected-tests.mjs picks 0 in a shallow clone ("no merge base found") and still ends well: give it --base <sha>.
- Checks: 321 affected test files against trial/eightyfifth, 3094 pass, 0 fail; npm run smoke 168 models, 0 page errors.
