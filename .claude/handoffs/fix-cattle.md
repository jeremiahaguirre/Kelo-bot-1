# Handoff: Cattle #1 (2026-12-24), branch fix/cattle (from fix/farm-inside 2bca745; main not merged in)
Rules: CLAUDE.md, GEMINI.md sections 3 to 5, .claude/plans/cattle.md on main. Push only to fix/cattle; no AI lines in commits; no pull request. Report to the coordinator, never to Jeremiah.
## Done
- The Jersey cow, whole: sheet fix-cattle/cow.jpg (today's cow, then new: standing, front, walking, eating at the headlock, lying in the stall; the game itself, High, day). Waits for Jeremiah's word.
- tools/blender/cattle/cattle.py: one closed skin from lofts and muscles (a distance field), thinned by Blender; 32 bones; three bodies by distance -> assets/models/animals/{dairy,beef}-cattle.glb. BREED holds everything that differs. shots.py: pictures at rest (KELO_SHOTS=<folder>).
- js/cattle.js: bones in one texture, one mesh for all cattle at the same distance; cattlePose (skeleton), cattleStride (hooves), cattleMove (head, ears, tail, cud, breath), cattlePut/cattleEnd (drawing). Called from js/farm2view.js farm2AnimalsFrame. The old bodies stay as the stand-in until the files are there. Lying down now takes about 5 s, getting up about 4 (was 2.5 and 1.7).
- js/farminside.js farmInFloor: a stall's bed 0.24 -> 0.29 m (the straw drawn there measured 0.04 to 0.09 m above her feet).
- Each animal: her own tone, darkness, a star or white patches on some Jerseys, and her number (id) on yellow ear tags.
## Today's cattle, and what must stay
- Sprites (farm2V.sprites): id, x, z, h, mode, lie, g, sc = 0.45 + 0.55 kg/adult kg for calves, held, boarded, dead, leaving. Names, ages, kg, sick, inPen are in X.herd (js/farmlife.js). None of it changed. Colliders still FARM2_BREEDS body width (dairy 0.33 m, beef 0.37 m), four rounds; farm2BesideHer puts his hands by B.bodyY.
- Today's body: dairy 2408 triangles, beef 2108; new: near 15 to 16 thousand (within 12 m on High), middle about 2300, far about 500.
## Measured
- tests/cattle.test.js, 12 of 12: withers dairy 1.20 to 1.30, beef 1.28 to 1.38 m; nothing over 3.5 cm under flat ground from standing to lying, grown and calf; lying belly within 3 cm of the ground; a hoof that is down does not move (60 and 30 fps) and is drawn within 2 cm of its place (60 to 3 fps); no body point moves over 9 cm for 1 % of lying down.
- Those, all tests/farm-*, blender-animals and job-recovery: 252 passed, 0 failed. Page errors in the picture runs: 0.
## For Farm inside #2 (their ways, js/farminside.js; not changed by me, the sheet's eating cow was PLACED by the picture script)
- At the feed a Jersey's middle must be 3.25 m from the barn's middle, now FARM_BARN.feed 4.4: there she eats 1 m short of the headlocks. At 3.25: neck 0.125 m half width at bars 0.11 apart from its middle (1.5 cm into the hair), over the 0.5 m curb by 8 cm.
- Headlock openings lie at z 10.795, 10.085, 9.375, 8.665, 7.955, 7.045, 6.335, 5.625, 4.915, 4.205; stalls at 10.625, 9.375, 8.125, 6.875, 5.625, 4.375: nearest opening for each is within 0.17 m, all different.
- The neck rail is 1.32 m over the slab, about 1.03 over the bed: a standing Jersey's neck there measured 1.16 m high, so it cuts the rail. Rail up to about 1.5 m, or she stands about 0.3 m further back.
## Not checked, not done
- Beef and calves: built and posed, seen only on the test page (fix-cattle/lab.html), not in the game. The Angus looks plain: wants more muscle, a thicker neck, a shorter broader head, coat sheen; the calf looks like a small thin cow: rounder head, shorter face, bigger ears, fuller coat, no hip bones.
- Drinking: cattleMuzzle takes s.drinking (muzzle height, m) but nobody sets it. Lying with her head on her flank: not made. Milk robot, dead one (laid on her side), aboard the trailer (feet over its floor), slopes, held for his hands: written or as before, NOT looked at.
- The herd in barn, pen and pasture moving by itself; every cattle job beside live; saves; Low and Medium; evening; frame time on every level; tail and legs clear of kerb and rails as a test; blob shadow; GEMINI/tasks beyond one line; npm run test:affected (--base 2bca745), build:web, smoke.
- dairy-cow.glb and beef-cow.glb are still loaded as the stand-in: drop them (and their lines in tests/blender-animals.test.js, assets/LICENSES.md) when the new ones are through.
## Commands (N = .claude/handoffs/fix-cattle; S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json)
- blender -b --python tools/blender/cattle/cattle.py -- dairy (about 20 s a breed; needs python3-numpy).
- node $N/lab.cjs out.jpg 800 500 2 $N/lab.json: any pose in 2 s, without the game (sprite, seconds, walk speed, camera).
- npm run build:site; S=$S node $N/game.cjs _site $S/s.jpg 1280 1200 $N/cow.json (about 60 s; "old": 1 draws today's cow; the script holds the herd still and places them). python3 $N/sheet.py $S/s out.jpg "old:Label" ...
## Next
1. Jeremiah's word on the cow; 2. Angus and calf in Blender, their sheet; 3. drinking, robot, trailer, dead one; 4. herd and jobs live, saves, frame time; 5. tests for kerb and rails, test:affected.
