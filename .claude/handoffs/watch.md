# fix/watch (Watch #1, 2026-12-31), from trial/update4c 2999f5e70. No pull request, no AI lines
## BUG-786 and BUG-785: how to play them again (Low, seed 23, day 250, round 14)
- SURE, the same each time (two plays, 72 rows of place and card alike): from the start of the day, with
  `node scripts/play-check.cjs --site <build> --save .claude/handoffs/watch/grown-no-farm-year.json --level fast --day 250 --seed 23 --hour 6 --mode follow --size 480x300 --every 20 --diary --touch --big --raw --game 1800 --out <dir>`
  BUG-786: the card "Looking for a way to turn the low-loader" 1470 to 1543 s at (-39,-140) and 1559 to 1631 s at (-43,-144). BUG-785: 1738.8 s, (-266.1,-224.3). Another build may choose otherwise on the way.
- SHORT, NOT tried yet: the game's own save at 1440 s, 6:48, he in the KX308 going up the low-loader's ramp, rig empty at (-39.2,-140.2): the same line with
  `--save .claude/handoffs/watch/bug786-before-turn.json --hour 6.8 --later 1500`. Whether the loading goes on from half way up the ramp after a load is not proven.
- That save has a built farm WITHOUT its year's work (prepare() lacked it): no use for judging what his day is made of.
