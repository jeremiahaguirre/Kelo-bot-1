Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-check5 (Play check #5): every job of Part 1 on the trial against main; trial 431e4922 merged in, main compared edce313

Done (cures on the trial or offered for it):
- 83f5c2b, 0d99f51 (BUG-366 and the Observatory): a big build's haul goes on; he works beside what he set down on his work spot. Observatory: 460 bags, then building; footbridge 55 %; ferry pier's first bent finished.
- 0ac099e (BUG-382): the oars' rings held his boat, then the canoe's bow; home in 56 to 113 s, boattrip 0 touches.
- db4855cd = Airplane #10's 17a591b1 picked onto 431e4922 (BUG-390): the airplane counted as twice its size (js/vehicleglb.js), the cylinder cart, trestles, a bollard moved out of its way. Flown to the end with two seeds (276, 439 s; main 206); planebay, planebayfull 0 touches; 106 test files 1283 pass.
- scripts/all-jobs-list.cjs: big builds get materials, forklift, trucks; 17 jobs get what they need before they begin.
- The snow shovel (BUG-368) was found here, cured by Solid world #10; replayed: ok in 88 s.
- Struck, the check's fault: BUG-367 (collecting a print), BUG-389 (truck home).

The 115 (mega:, do:, own:, walk:): nothing that works on main is known to be lost once db4855cd is in. 22 driving jobs replayed with the corrected clock on 0b8ab916. Not yet: all 115 on one and the same sha.

Queue, on main too: BUG-364 solar panel home; BUG-391 paving (main stops trucking the mix at (54,-33), trial at the road (-46,-2)); BUG-370 snow blower (seen once, on main, snow-blower.js); Lighthouse: all 1,530 bags out, then the blocks by hand truck time out, forklift at 24 % battery (needs 25).

Next:
1. The last round on the sha the coordinator names:
   `npm run build:site && node scripts/all-jobs.cjs --main <main _site> --site _site --out <dir> --jobs 3 --group 1 --cap 1200 --only '^(mega:|do:|own:|walk:)'`
   (getStuckInSnow is own:getStuckInSnow.) A job in a shared page can fail for another's sake: --group 1, or play it again alone before calling it lost or slow.
2. Times of the good jobs against main, over 30 % slower. Known, no loss: refuelWith (the truck parks farther away), boat trips 80 s against 30.
3. Part 2: a day and a night by himself on an old save from main, scripts/play-check.cjs, half an hour at a time, main beside it: jumps, long stands, page errors, card and deed. Old save: play main with --do .claude/handoffs/fix-play-check/built-save.js --game 60 --keep old-main.json.

Open, not verified: any other aircraft that uses the big hangar door; a save with goods on a work spot; how his hands meet the shovel; why a boat trip takes 80 s.

Commands:
- One job followed: `node scripts/all-jobs-follow.cjs --site _site --out <dir> --key do:goBoating [--day 20] --cap 300 --step 5000`
- What holds a vehicle: copy fix-play-check5/follow-log.cjs into scripts/ (it adds --pre <file> and --seed) and give it --pre held-notes.js, what-holds-it.js (names the thing and its box; made for the airplane) or boat-held-by.js.
- Beware: at most 4 pages on 4 cores, no full tests beside them; run node --test with its output kept (a filter once swallowed a 24 min result).
