# Handoff: Farm sheds #6 (2026-12-25), branch fix/farm-sheds6 (from fix/farm-sheds5 813370d; main not merged in)
No AI lines in commits, no pull request. N = .claude/handoffs/fix-farm-sheds6. All five points of the order are done, except what "Not checked" lists.
## Done
1. PACKING SHED. Crates he carried in facing north were set down UPSIDE DOWN (a turn by angles, now by quaternions, farmPackLie): that was the 16.7 and most of the 27.8 cm. His hands follow the thing exactly and he leans in (farmPackWork, held).
   Eggs: packed inside at the egg bench (farmPackEggs, js/farmpack.js; hooked into farm2CollectEggs): basket down, egg by egg over the candler's light into a carton, lid shut, onto the cooler's shelf. At most 3 cartons are shown, whatever the count. The cartons on that shelf (up to 18) follow the store.
2. HAY SHED. tools/blender/farm/hayshed.py -> assets/models/farm/hayshed.glb (0.9 MB, sizes est.), js/farmhay.js, tests/farm-hayshed.test.js. Twelve poles, nine trusses, gravel pad, boarded corner with the tools. Round bales 1.5 x 1.2 m in a pyramid by what the store holds, 72 places; more are not shown. The stack is drawn anew only while it is out of sight (farmHayInView). The field's round bales have the same size now (they were 1.2 m across, 1.5 m long).
   Jobs: probe in up to three bales, then the bale list (farmHayProbe, new, every 7 days); the list also in farm2FeedReview; hay by fork (farmHayFork, in the feeding by hand). No bale is moved by hand.
## Measured
- Palms, median (95 %): grading 0.2 (0.3), washing 1.8 (13.5), into the cooler 1.4 (3.7), eggs 0.2 (3.6), probe 2.1 (4.0), fork 2.1 (17.4), list 1.7 (7.1) cm.
- Touches 0: packwash, packfruit (before the last changes to the hay shed), packrotate, hayprobe, haylist, hayfork; all ran. packeggs: 0 in one run, 1 in the other (7 cm, 0.5 s): a hen in the coop, not the packing.
- Frame time, 240 frames, 2 copies, about +/- 2 %. Packing shed beside 53bd942: yard -1.6 % High, -3.2 % Low; room -4.4 % High, -1.3 % Low (he stands still in both: in the old shed he could not walk, and his walk read as +5 to 7 %). This was before the egg job was added.
  Hay shed beside 1cae17d8 (the commit before it): yard -0.2 % High; in front of it -0.2 % High, +0.9 % Low. Yard on Low +1.4 %, taken one small step before the last draws were removed.
- Old save (made on 53bd942: 400 kg potatoes, 90 kg apples, 5 dozen eggs, 14 bales): all there, 14 bales drawn, 14 buildings, 0 page errors.
- Sprites behind walls (N/sprites.play.js: winter, 300 test puffs, the same moment with and without the culling): house, Workshop, wing, north, milk house, packing shed 0 pixels off in 8 places each; big barn 9 and machine shed 6 pixels in all. LA: 1 of about 12,000 puffs left out over 18 rooms; two pictures there differ though nothing was left out, so by something else (not looked into).
- npm run test:affected --base 813370d: 76 files passed. Page errors 0 in all plays.
- Sheets: N/packing.jpg (jobs by day, last row winter evening; before and after: N/packing-before-after.jpg, from #5), N/hay.jpg (first row before, second after; then his jobs).
## Not checked
- The sprite check used test puffs, not real chimney smoke or falling snow; the scene was winter by date.
- West site: the probe job only, on level fast (hands fine, cut off by the clock at the end). Other skins; the hay shed's building stages; snow on its roof; winter pictures of either shed from the yard.
- Feeding by hand played only as the fork job, not with the walk to the pen; farm2FeedReview not played whole.
- The tractor loading a bale into the mixer and the wagon unloading are as before: no bale is seen going on or off, the stack is right once it was out of sight.
- Seen: the edge of the gravel pad is dark stones; the wagon's own load still has the old bale size.
## Commands (export S=<scratch>; gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > $S/farm.json; apt-get install python3-numpy, or Blender writes no file and says only "Blender quit"; npm run build:site)
- LEVEL=high OUT=$S/x node $N/play.cjs _site $N/hayjob.play.js '{"act":"probe|list|fork","n":4,"ms":26000,"turn":1.5,"shots":[["","him",0,55]]}'; packing: job.play.js, "act":"potato|apple|rotate|eggs"; "trace":"<card>" prints where a hand is and should be
- SAVE=$S/farm.json node $N/perf-farm.cjs <base>/_site,_site x high|fast packyard,packin,hayyard,hayin 240 2 (nothing else running)
