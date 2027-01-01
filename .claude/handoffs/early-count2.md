Follow GEMINI.md section 3 Blender rules and 4.5 owners. No PR, no AI lines. Early count #2, HANDED OFF 2027-01-01.
Branch fix/early-count2, game code a2da3913 (after it only notes). Round 18 (3dff1833) merged in; main not merged. Live = dd79b23dd (2e3d6eb5 has the same game code).
## Done: the every-job check, 440 entries, lost 0, let through 0, page errors 0. Small results: early-count/new2.json
| list | entries | on | false on both | slower than live by over 10 % |
|---|---|---|---|---|
| l10 | 55 | c9f8b821e | 0 (5 low-loader tows false, no live count) | 18 |
| l09 | 80 | c9f8b821e | 0 | 38, all LA |
| l08 | 80 | 3b7bdf56 | 3 | 5 |
| l07 | 80 | 3b7bdf56 | 9 | 8 |
| l05 | 61 | b4d9862d | 1 | 4 |
| l06 | 84 | a2da3913 | 27, all trips: 24 cannot go there, 3 turn back, each the same as on live | 12 |
## Cured (each with a test and played)
- BUG-800, round 19: js/lalife.js laKuberSeconds, laKuberWorth. A Kuber by his own wish only up to 1.2 times his walk, in seconds; asked for, always. 29 of 39 slow LA entries back within 10 % of live; the other 10: backlot by Kuber (115 s, live 93), nine by what he does there (js/jobtimes.js).
- BUG-801, round 19: js/lowloader.js llDeckLine. He stands by the trailer's line, not the tractor's: he stood before the ramps himself. 3 excavator tows true, 520, 537, 1155 s. The 2 bulldozer tows stay false (no way, on purpose): BUG-777.
- BUG-803, round 20 (762034b4): js/welding.js weldGasOwned, js/groundwork.js, js/shopmaker.js. A gas cylinder another machine holds is not his welding gas; he asks, and the card says why a weld waits. True, 456 s. Live false too.
- BUG-806, round 20 (a2da3913): js/woodtools.js woodToolHandsX, WOOD_TOOL_STAND, WOOD_TOOL_TAKE; js/woodshop.js; mark_stand in wood-bench.glb and wood_shop.py. At the chisel he stands before his hands. 54.5 to 2.1 s (live 8.5).
- Three slips in what he says ("left left", "North Star.!", "a aluminium ... from steel stock"); entry do:takeItEasy takes whatever he takes up and ends.
Gates on a2da3913: affected tests (180 files on c4d0fca6, 25 each after the three small changes) pass, both builds, smoke 176 models 0 errors, checker 917c48a7ba. Full npm test NOT run.
## Open, NOT looked at
1. l06 slower, causes not traced: trip:kayak 58 to 117 s, rowboat (and rowboat to mountain) 63 to 113, canoe 65 to 106, farm compact 221 to 417, farm combine 389 to 602, mixer 258 to 361, farm truck 265 to 346, tow truck to mountain 228 to 255, do:playFetch 35 to 61. On live the combine, farm truck, compact and mixer trips had him 1 to 36 s in things, ours 0 to 0.1.
2. farm2: sell a calf and ship cattle 947 s (live 356, 362): most likely BUG-802 as SellSurplus, cured on trial/update4c; NOT played with that cure here.
3. More touches: do:synthesizeUnboundedExperience 5.8 s (live 5.1 and false; the weld pallet 12.5 cm for 1.3 s), do:cleanTheSolarPanels 9.8 s (live 8.8, the ladder), farm2:house:desk 0.63 s, own:shopMakerOnMyOwn / do:sitOnMadeSeat 1.5 s (5 to 7 cm into his own bench as he sits down), the bench as he lays the saw back 0.77 s, chore:mower 0.7 s as he puts it away.
4. machine to the end:pcbline still at it after 6000 s of the clock ("about 2 h to go"): says nothing.
## Next
1. Trace 1 above beside live: node scripts/all-jobs.cjs --site <build> --la 1 --touch 1 --trace 1 --jobs 1 --group 1 --cap2 6000 --out <dir> --only '^trip:(kayak|rowboat|canoe)$' (one page for each build; results.json holds trace.by, seconds by card).
2. The two farm2 entries once on the round that has BUG-802.
## Commands
- A list: WHO=new STEP=jobs LIST=../../early-count/l06.txt PAGES=2 bash .claude/handoffs/trial-update4c/final/final.sh 06 <S> (build in <S>/b/new). Its last lines show an error for part06.txt: only the saving of counts, the plays are whole.
- Beside live: OUT=new2.json node .claude/handoffs/early-count/cmp.cjs <results.json> <list>.
- The checker joins touches near each other and names only the deepest: to know the step, sample window.__solid.hits by card (that is how BUG-806 was found).
