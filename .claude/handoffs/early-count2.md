# Early count #2, branch fix/early-count2 (from fix/early-count 1dd69cc). No PR, no AI lines
Lists l10, l09, l08, l07 of early-count/ (in this order), checker 917c48a7ba, build c9f8b821e, two pages at a time. Small results in early-count/new2.json (OUT=new2.json node cmp.cjs <results.json> <list>).
Set up: npm ci; npm run build:site, _site to S/b/new; live the same from a worktree of origin/main (2e3d6eb5: no change in js, css, assets, scripts or index.html against dd79b23dd) to S/b/live.
Play: WHO=new STEP=jobs LIST=../../early-count/l10.txt PAGES=2 bash .claude/handoffs/trial-update4c/final/final.sh 10 S (results in S/final10/jobs-new/results.json; goes on where it stopped).
| list | entries | let through | state |
|---|---|---|---|
| l10 | 55 | 0 | played 21:06 UTC, 56 min: 0 lost, 0 more touches, 18 slower (17 in LA, garage:body heavy wrecker), 5 low-loader tows false (no live count; played again beside live) |
| l09 | 80 | | |
| l08 | 80 | | |
| l07 | 80 | | |
Low-loader tows from (100,-22): the excavator is hauled to (52.5,-149.6) and does not come off, step "down the ramps" (js/lowloader.js lowloaderMove, vsClock: something without a name stands in its way for 15 s). join21/tows.txt (round 10): towed, true, at (56.8,-148.5); live tow-failed after 89 s. Cause NOT found yet. Bulldozer: "no way for the low-loader", 60 s.
