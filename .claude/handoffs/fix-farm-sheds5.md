# Handoff: Farm sheds #5 (2026-12-25), branch fix/farm-sheds5 (from fix/farm-sheds4 53bd942; main not merged in)
No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-sheds5. The plan is .claude/plans/farm-inside.md on MAIN (git show origin/main:...).
## Done
1. MILK HOUSE leftovers. Game closed with a cow in the box and opened again: she is in the box (3.04, 1.50), goes out by the back door, longest step 16 cm (N/cowsave1 + THEN=cowsave2). Three cows in a morning (N/cows3, the clock moved on to each one's turn, box time 40 s and not 210): each in and out, never two in the house; the third was on her way back as the run ended.
   His door opened for anyone who passed 3 m away and the whole inside was drawn for him: yard +4.6 % High, +7.2 % Low. Now only for one who goes in or out (farmBoundFor, js/farmmilk.js).
2. THE PACKING SHED, first whole state: tools/blender/farm/packshed.py -> assets/models/farm/packshed.glb (1.3 MB, sizes est.), js/farmpack.js, tests/farm-packshed.test.js. 10 x 8 m; sliding door; walk-in cooler 3 x 4 m with its own sliding door; barrel washer (turns), roller conveyor, table, scale, triple sink, egg bench. Crates in the cooler by what the store holds (15 kg each, 61 places), the harvest on a pallet by the door while a toPack waits.
   Jobs: farmPackJob (vegetables: hopper, washer, grading, scale, cooler; fruit: without the washer), farmPackRotate (new, every 4 days, only with 28 crates or more). Hooked into farm2PackPlot, farm2PackFruit and the list of chores (js/farm2year.js, beside farmMilkChores).
## Measured
- Milk house yard beside 643201e3 after the door's change (240 frames, 2 copies): High +1.1 % (copies -1.3 and 3.5), Low +3.3 % (4.0 and 2.7): OVER 2 %. Draws 423 -> 415 and 381 -> 374. The same with the profiler on, 1 copy: Low -0.2 %, no function stands out. Not settled: measure Low again with 4 copies. Inside (before that change): High -1.4 %, Low +1.0 %.
- solid-check packrotate, packwash, packfruit: 0 touches in 83, 93 and 88 m, all three really ran (packrotate again on the last code; the other two before the door's opening distance went from 3 to 4.2 m). One run before had one touch of 0.1 s, 6.9 cm, at the sliding door.
- Palms, median: 0.2 to 2.1 cm at washer and table, 4 to 5 cm turning crates; the right hand while grading 16.7 cm (the thing he holds is drawn in his palm). Carrying into the cooler 95 %: 27.8 cm (median 1.8), not looked into.
- npm run test:affected --base 53bd942: 98 files passed. Page errors 0 in all plays.
- Sheet N/packing.jpg (before and after, day and evening; one job only, on level fast).
## NOT done, not checked
- PACKING SHED: frame time of yard and room (High and Low); an old save loaded on it; the eggs (farm2CollectEggs still ends in front of the shed, FARM_PACK.egg has places for a bench job, not tested); evening pictures at each job, the washing and stowing pictures looked at only on level fast; the building stages; west site; other skins; winter; what stands in the way of the farm stand's stock and the beef.
- Seen: the green is stronger than before; fine stripes flicker on the ribbed gable wall at dusk from 12 m; the floor's concrete bluish by day at High.
- In the rotate job and after packing the crate he set down (farmPack.left) is put away and the stock drawn anew once he is out and nobody looks in: not played.
- HAY SHED: not begun (before pictures were taken with N/shots.sh, key hayshed; its bales are drawn in js/farm2view.js, farm2StackRound). Sheet hay.jpg: no.
- ORDER POINT 6 (smoke and snow sprites behind walls: big barn, Workshop floor, LA shop, in winter): not looked at.
- hands: scripts/solid-check.cjs takes only the job names; a site path before them runs NOTHING and reads "0 touches".
## Commands (export S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; apt-get install python3-numpy; npm run build:site)
- blender -b --python tools/blender/farm/packshed.py (13 s; painted siding needs never= in outside(), or the walls are not drawn from the yard)
- bash N/shots.sh $S/x '{"key":"packshed","him":[0,9],"store":{"potato":400},"shots":[[name,hour,[cam],[look],fov]]}'; bash N/job.sh $S/x '{"act":"potato|apple|rotate","shots":[...]}'
- LOG=1 node scripts/solid-check.cjs packrotate,packwash,packfruit (look at the metres walked)
- SAVE=$S/farm.json node .claude/handoffs/fix-farm-sheds4/perf-milk.cjs <base>/_site,_site x high|fast milkyard,milkin 240 2 (the packing shed's own spots have to be added at its line 58)
