# Early count #2, branch fix/early-count2 (from fix/early-count 1dd69cc). No PR, no AI lines
Lists l10, l09, l08, l07 of early-count/ (in this order), checker 917c48a7ba, build c9f8b821e, two pages at a time. Small results in early-count/new2.json (OUT=new2.json node cmp.cjs <results.json> <list>).
Set up: npm ci; npm run build:site, _site to S/b/new; live the same from a worktree of origin/main (2e3d6eb5: no change in js, css, assets, scripts or index.html against dd79b23dd) to S/b/live.
Play: WHO=new STEP=jobs LIST=../../early-count/l10.txt PAGES=2 bash .claude/handoffs/trial-update4c/final/final.sh 10 S (results in S/final10/jobs-new/results.json; goes on where it stopped).
| list | entries | let through | state |
|---|---|---|---|
| l10 | 55 | | playing |
| l09 | 80 | | |
| l08 | 80 | | |
| l07 | 80 | | |
