# Early count #2, branch fix/early-count2 (from fix/early-count 1dd69cc). No PR, no AI lines
Lists l10, l09, l08, l07 of early-count/ (in this order), checker 917c48a7ba, build c9f8b821e, two pages at a time. Small results in early-count/new2.json (OUT=new2.json node cmp.cjs <results.json> <list>).
Set up: npm ci; npm run build:site, _site to S/b/new; live the same from a worktree of origin/main (2e3d6eb5: no change in js, css, assets, scripts or index.html against dd79b23dd) to S/b/live.
Play: WHO=new STEP=jobs LIST=../../early-count/l10.txt PAGES=2 bash .claude/handoffs/trial-update4c/final/final.sh 10 S (results in S/final10/jobs-new/results.json; goes on where it stopped).
| list | entries | let through | state |
|---|---|---|---|
| l10 | 55 | 0 | played 21:06 UTC, 56 min: 0 lost, 0 more touches, 18 slower (17 in LA, garage:body heavy wrecker), 5 low-loader tows false (no live count; played again beside live) |
| l09 | 80 | 0 | played 22:19 UTC, 52 min: 0 lost, 0 false without a live count, 38 slower (all LA), more touches: own:shopMakerOnMyOwn (1.17 s, 5 to 7 cm into the seat of his own bench as he sits down on it: named, not cured) |
| l08 | 80 | | |
| l07 | 80 | | |
Low-loader tows from (100,-22): the excavator is hauled to (52.5,-149.6) and does not come off, step "down the ramps" (js/lowloader.js lowloaderMove, vsClock: something without a name stands in its way for 15 s). join21/tows.txt (round 10): towed, true, at (56.8,-148.5); live tow-failed after 89 s. Cause NOT found yet. Bulldozer: "no way for the low-loader", 60 s.
## BUG-801 low-loader tows from (100,-22)
- Excavator, 3 entries (trace: "script-held, A KX308 excavator, by Kelo"): the trailer stood bent, its load at z -149.7, the tractor at -148.0; the spots beside the rig were reckoned on the tractor's line, so he stood before the ramps and the machine waited for him 15 s. Cure in js/lowloader.js llDeckLine (spots and the machine's heading as it comes off go by the trailer's line), test in tests/rig-turns-round.test.js. TEST AND REPLAY NOT RUN YET (l09 plays).
- Bulldozer, 2 entries: he finds no way and stays at home, on purpose since BUG-757 (driving-last3.md). Live, played beside: 300 s, false too, rig and bulldozer left on the road at (122.7,-22.1). No loss: BUG-777's kind.
## BUG-800 slower LA entries, 7 played with the trace beside live
He takes a free Kuber where live walked (js/lalife.js laKuberWorth, 320 u and more, 6 of 10; with "by Kuber" live walked too, ours rides). iceCream by Kuber: call 26.5 s (22 of it standing), red lights about 11 + 17 s, ride about 40 s, out 5 s, walk 22 s; live 81 s on foot. la:coast:iceCream: the same + 75 s eating the cone. park: 62 s for the call (81 m to the car, 41 s standing), ride 45, out 5, walk 28; live 66 on foot. starLane: 103 s at the shelves (live 43). Of the 17 only la:coast:wheel rode no Kuber: NOT looked at yet.
Cure for BUG-800 (coordinator's word): js/lalife.js laKuberSeconds / laKuberWorth: by his own wish a Kuber only where it takes at most 1.2 times his walk, in seconds; asked for, always. TESTS AND REPLAY NOT RUN YET. starLane's shelves: he walks from display to display (80 s walking, 50 s looking), nothing idle: stays.
