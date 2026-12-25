# Handoff: Cattle #3 (2026-12-24), branch fix/cattle3 (from fix/cattle2 e064a84 + fix/farm-inside4 12ab081; main not merged in)
Follow GEMINI.md section 3 Blender rules and 4.5 owners. Push only to this branch or its successor; no AI lines in commits; no pull request. Report to the coordinator, never to Jeremiah. Read fix-cattle2.md and fix-cattle.md for how the bodies work. The look is approved ("Yes, the cattle and the waves look right", 2026-12-24); going live is Jeremiah's own yes.
## Done
1. The herd by itself (js/cattle.js cattleStride, cattlePose; js/farm2view.js):
   - Hooves: each goes by its own place's way. In turns they had been left up to 0.37 m behind, off the ground and dragged; they snapped as she stopped. The leg reaches smoothly, no longer in fixed steps.
   - The calf's lifted, crossed hoof: the bones' rows were kept for life and given out again after 64, so two could wear one row. Now a row is given out anew every frame. LIKELY the cause, not proven: it was never seen again to compare.
   - At the feed she eats with ears laid back through the headlock (she lay down there with her head in it); she goes all the way into stall, feed and water; head low under the neck rail until she has backed out; called away from the waterer she backs straight out (she went over the stalls).
   - Barn floor also while she is on her way out (she sank 0.42 m the moment the morning came); over the slab's edge and the curb her trunk tilts and goes up as she walks.
   - Calves keep by their mothers.
2. Him: cattleTouch gives the place on her drawn skin for each hand, cattleHalf her width at her age (his way round her, js/solid.js bodies, where he stands). She gets up for him. A dead one goes over her lower hooves, no longer hanging halfway.
3. Old dairy-cow.glb and beef-cow.glb out, with their lines in tests, licences and tools/blender/animals. Until the new files are there the shapes in code stand in.
4. Cheaper: the near body (High within 7.5 m, was 12) throws its shadow with the middle one; one material for both breeds; over 34 m moved every third time, out of the picture every sixth, a calm one past 7.5 m every second; bones and looks sent only when they change.
## Measured (N = .claude/handoffs/fix-cattle3)
- Herd of 12 by itself, High, the game's steps (herd.cjs; pen, pasture, barn east and west): planted hooves over 1.2 cm a frame: 0 in pen and pasture, 6 readings of 1.4 cm in the barn (before 13 to 15 cm). Standing with a lifted or crossed hoof: 0.
- Pen, 14 cattle, four herds (pen-overlap.cjs): pairs over 30 cm in each other 919, live 1188.
- Jobs beside live (all-jobs, 6 with cattle: feed, health, herd out, bottle milk, sell, supplies): 0 lost, 0 slower. By work.cjs, game seconds here / live: treating 161 / 164, calf 132 / 133, haul of two 105 to 109 / 109. Sick one in the barn: comes out and is treated; on live that run gave "reaching the animal" back after 25 s.
- His palms off her drawn skin: cow 2.3 to 6.2 cm, calf 3.8 to 13.7 cm, never in her. Aboard, hooves 0.1 cm off the trailer's floor.
- solid-check farmwork2, farmwork4 (feed, health, herd out and in): 0 touches here and on live. Old save of live with 12 cattle: all 12 the same, 0 page errors.
- test:affected --base 2bca745: 92 of 529 files run, all passed; the nearest again after the last change: 305 of 305. Smoke: 168 real models, 0 page errors.
## Frame time: NOT "no slower"
- In one page, own bodies against the simple stand-ins in turns (perf-see.js): +0.05 to +0.46 ms a frame, 1 to 6 % (High the most, yard and pasture). Draws fewer, triangles about the same. The barn on Balanced was not measured this way (run cut off), on Low the run was disturbed.
- perf-same, yard High, live against this branch: +20 % (+-1). 12ab081 without these cattle is already +14 % (one copy): the new barn, 34 more draws, 219,000 more triangles. Two browsers of ONE build differ by up to 4 % in it. Against live only the yard on High was measured; REST is not in perf-same here, SETTLE was used (3600 for the first, then 1200).
## Open
- For Farm inside (told the coordinator): the drawn slab lies 6 cm under farmInFloor, the stalls' alley 11 cm over it (stall model 0.15 u too high): cows hover at the door and stand in the alley's concrete. Milk robot is a solid box, the cow stands beside it; the second one waiting goes through the bottle filler.
- At the feed an Angus's shoulder and head touch curb and headlock bars by up to about 10 cm (High, herd.cjs "rail"); measure again when the stalls are lowered. Ears touch the bars.
- At the door slab's edge (16 cm step) a fore hoof is up to 13 cm off the floor for a moment.
- Seen by eye: day High (barn, pen, feed, water, trailer, treating), Low by day, pasture in the evening and at night. NOT seen: Balanced, the fall of a dead one after its last change, the rig driving away with them, a parked rig, west site by eye.
- Not run: build:web, full npm test. Main not merged in.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; pictures: SHOTS, see the head of herd.cjs)
- S=$S [SITEID=west] SECS=200 node $N/herd.cjs _site barn|pasture|pen ; LEVEL=fast node $N/work.cjs _site treat|barn|calf|lying|dead|haul ; S=$S node $N/oldsave.cjs <live _site> _site
- INA="window.VIEW='yard';$(cat $N/perf-in.js)" INB="$INA" SEE="$(cat $N/perf-see.js)" SETTLE=800 node scripts/perf-same.cjs _site _site high farm 100 1
## Next
1. Stalls lowered by Farm inside, then herd.cjs barn on both sites; 2. frame time of yard and barn against live once the barn is cheaper; 3. the not-seen list; 4. trial merge.
