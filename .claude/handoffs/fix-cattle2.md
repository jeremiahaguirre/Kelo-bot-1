# Handoff: Cattle #2 (2026-12-24), branch fix/cattle2 (from fix/cattle f2d0686; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/cattle.md on main. Read .claude/handoffs/fix-cattle.md first (Cattle #1: the Jersey, the barn's numbers, how it all works). Push only to fix/cattle2; no AI lines in commits; no pull request. Report to the coordinator, never to Jeremiah.
## Done
- Sheet fix-cattle2/angus-calves.jpg (live beside new; the game itself, High, day), with the coordinator since 75248b6; Jeremiah's word is open. The Jersey's sheet fix-cattle/cow.jpg still shows her old eyes and tail.
- Angus: own trunk, neck, head profile, muscles (BREED beef in tools/blender/cattle/cattle.py), black coat with hair in the shader (cwBeef). Eye still hard to see straight from the front.
- Calves: own bodies (BREED dairycalf, beefcalf). tocalf() finds each point of the cow's skin its place on the calf's; the file carries both (_CALF, _CALFN) and both skeletons (rig.calf). The shader and cattleAge(K, c) mix them by weight (cattleCalfness: 0 grown, 1 newborn). K.rest, K.toeF ... are changed in place, one K a breed: call cattleAge before reading them.
- Eyes (kind 6 in the shader): bigger, wet, glint, lids, lashes, pale ring on Jerseys. Lying, the tail curls on the bed beside her (K.curl).
- Drinking: cattleDrink (js/cattle.js, called from farm2StepSprite before farmBarnNext): stall -> waterer in the cross-over -> stall; the calving pen's bowl; one at a hole; none under 0.75 of grown size. s.thirst, s.drinking. js/farminside.js not touched by me.
- Trailer: s.deck is its floor (0.46 m over trailer.position.y; before, her feet were on the road under it); cattleBoard walks her up the step to her place, left and right in turn (farmHaulCarry, js/farmhaul.js).
- Dead: cattleFallen, on her side with legs, head and tail let down; goes over in 1.6 s if she was drawn alive.
## Measured
- tests/cattle.test.js 24 of 24 (new: calf size and proportions, hooves of a standing one, stall kerb and loops, drinking, dead, boarding). With all tests/farm*, haul-*, blender-animals, job-recovery: 294 passed, 0 failed.
- Calf withers inside 0.62 to 0.70 m (Jersey) and 0.66 to 0.74 m (Angus); hooves on a 12 % slope drawn within 1.2 cm of their place (script, not a test). Files 511 KB each (limit in the test raised from 450 to 530).
- Seen in the game (placed by the script, 0 page errors): lying in three stalls, tail on the straw inside the kerb; a Jersey and an Angus at the waterer; a dead cow and a dead calf in the yard.
## Not checked, not done
- Drinking, boarding and dying as the game itself does them: only placed or unit-tested. The ways to the waterer against the mineral tub (7.2, 3.2) and the brush (-3.05, 0.15), and two cows meeting in the alley: not looked at.
- The trailer with cattle aboard: not seen (roof, walls, neighbours, driving, a parked rig: s.deck is only renewed by farmHaulCarry; stepping DOWN off it still starts on the ground).
- Milk robot: not looked at (in js/farm2models.js the robot is a solid box, the cow stands in area milk). A sick one, his hands at her side: not looked at; farm2BesideHer still uses the old FARM2_BREEDS width (dairy 0.33, beef 0.37 m) and height, also for the new narrower calves (half width 0.20 and 0.245 of their size).
- Open doubt: in ONE run of game.cjs the Jersey calf stood with a front hoof lifted and crossed inward. Not reproduced in two later runs nor in 240,000 random poses; cause unknown. I loosened the leg solver (`d > full * 0.999 + 0.006`), not proven to be the cure. game.cjs now prints every hoof (FEET): look for w other than -1 on a standing one.
- The herd by itself in barn, pen and pasture; rails there as a test; every cattle job beside live; old saves; Low and Balanced; evening and night; frame time on every level (alone on the machine); blob shadow; build:web, smoke; npm run test:affected (only listed, not run).
- dairy-cow.glb and beef-cow.glb are still loaded as the stand-in: drop them with their lines in tests/blender-animals.test.js and assets/LICENSES.md when the new ones are through.
## Commands (N = .claude/handoffs/fix-cattle2; export S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json)
- apt-get install -y python3-numpy; blender -b --python tools/blender/cattle/cattle.py -- dairy (or beef; about 30 s, both side by side).
- node .claude/handoffs/fix-cattle/lab.cjs out.jpg 640 440 3 $N/lab.json: any pose in seconds, without the game (its light is brighter than the game's).
- npm run build:site; bash $N/sheet.sh: the sheet, two browsers side by side. node $N/game.cjs _site $S/p.jpg 800 560 $N/places.json: stall, waterer, dead.
## Next
1. Jeremiah's word on both sheets; 2. trailer, robot, treating and brushing live; 3. the herd by itself an hour in barn, pen, pasture, with rails and tub measured; 4. jobs, saves, levels, night, frame time; 5. drop the old files, test:affected --base 2bca745.
