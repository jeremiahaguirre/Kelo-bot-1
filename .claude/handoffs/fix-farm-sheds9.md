# Handoff: Farm sheds #9 (2026-12-25), branch fix/farm-sheds9 = fix/farm-sheds8 (2e6c715) + this. Main not merged in.
No AI lines in commits, no pull request. H = .claude/handoffs/fix-farm-sheds9. All seven points done.
## Done
1. HEAP: tool__heap in tools/blender/farm/hayshed.py (`lump`) is one forkful, an uneven mound with 230 stalks; js/farmhay.js farmHayPile lays several (FARM_HAY_LUMPS) and grows or shrinks them. Only tool__heap changed in the file. js/farmpack.js has a 'heap' of its own (vegetables), not touched.
2. FEEDING BY HAND (farmHayFeed): he forks a heap together in the shed, carries 2 or 3 forkfuls (60 kg of hay each in the count) and throws each over the pen's fence beside the east gate, or in the big barn's alley before the headlocks when the herd is in there; the fork goes back on its hook (it vanished from his hands before). What lies before them is saved as farm2State().hayHeap = { at, n, kg } and drawn by what is left in the bunk; cows in the pen walk to it and eat (farmHayCowSpot, js/farm2view.js). With small squares in the loft the barn's own way (farmBarnFeed) is as it was. His hands slide along the handle (farmHayGrips).
3. WINTER (js/farmsnow.js): the bins' cones, the pump house, the porch's step with the way before the door trodden clear.
4. WELDING GLOVES lie on the farm's table from the beginning (farmWeldGlovesMake), drawn within 12 m only.
5. scripts/solid-check.cjs: TOL=2 counts touches from 2 cm (3 is the rule); new parts hayfeed (pen) and hayfeedbarn, both with the feed review after it.
## Measured
- TOL=2, hayfeed and hayfeedbarn, seeds 7, 21, 33: 0 touches in all six, played to the end with the review. The seeds change little here: the same metres each time. shedweld, hayprobe, haylist: 0 (3 cm, seed 7).
- Palms from the fork, median / 95 %: forking 0.2 / 5.4 cm (was 3.7 / 19), off the heap 2.1 / 5.4, throwing 0.3 / 0.5, walking 2.1 / 5.7.
- Weld to its end, 0 page errors: Knight, Dragon, Diver (High), evening 20:30 (High), Balanced. H/weldskins.jpg.
- Old saves made on live main 225ced0: whole farm (14 of 14) went on 15 s by itself, then fed by hand; half (7 done, 4 at their walls) went on 60 s. 0 page errors, stores, hay, herd as before.
- Frame time in winter beside sheds8. Low, 3 copies, 300 frames: hay yard +1.0 %, in the shed +1.1 % (sheds8 against itself +0.3, -0.4). High, 2 copies, before the gloves were drawn only close by: -2.3 % both.
- test:affected --base 2e6c715: 38 files passed. Smoke: 168 real models, 0 page errors, 0 local 4xx. build:site, build:web built.
## Not checked
- Frame time with the heap lying in the pen (one draw, about 18 000 triangles, within 60 m). The west site. Feeding with other skins, in the evening, on Balanced. The feeding broken off in the middle, live. A save reloaded with the heap lying there.
- In the arc pictures the glare hides his hands.
## Commands (S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; npm run build:site)
- Feeding: NODRAW=1 S=$S node $H/play.cjs _site $H/feed.play.js '{"day":172}' (20: in the barn; "off":1 lists where a palm is over 8 cm off). Pictures: OUT, W, HH, LEVEL=high and "shots", see the file's head. The barn needs the pictures' own scene kept up to date (H.draw(true), in there): without it the door is still shut to his way finder and he walks round and round.
- Old save: play.cjs on a build of main with save-old.play.js ['{"half":1}'] > x.txt; node $H/tosave.cjs x.txt old.json; SAVE=old.json play.cjs _site load-old.play.js
