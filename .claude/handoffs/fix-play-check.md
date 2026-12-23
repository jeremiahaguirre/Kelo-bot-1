# Play check #1 (fix/play-check, from trial/eightythird 7df93c6)

How to play: first lines of `scripts/play-check.cjs`. Pictures: `fix-play-check/finds-1.jpg`. Compared with main 54cfb98c, same call on both.
Every play is at hour 10 to 15 on day 200 (summer) unless said. "s" is the second of the game's clock in that call.

| No | New or old | What, where, how to see it again |
|---|---|---|
| BUG-230 | old, still in trial 83 | The weld on the pallet is a white ball and whitens the whole picture as long as he welds. `--part l16 --hour 15 --day 200 --from 225 --to 270`. The same call on fix/weld-look 86602cc: no ball, no haze. |
| BUG-291 | new | The pickup reaches its goal (72, -100) and creeps and turns on the spot for about 40 s (54 to 95 s; main is there at 62.8 s, here at 95.9 s; its log says `loop LRL, 22 poses`). `--part v5 --hour 10 --day 200 --from 50 --to 96` |
| BUG-292 | new | At the gas valve and the regulator he stands with his feet in the steel plate that waits for welding, (53.1, -25.2), 33 to 37 s. Main stands beside it (53.1, -25.0). `--part l16 --hour 15 --day 200 --from 30 --to 40 --cam 2.2,1.2,2.4` |
| BUG-293 | main too | Farm: "Filling the hen feeder" 87 s and "Collecting eggs" 104 s, arms hanging, nothing in his hands. `--part farmwork1 --hour 10 --day 110` (main: the feeder looked at in the log only) |
| BUG-294 | main too, weaker there | Workshop North floor 3, wood lathe: sun in the window whitens the picture for a moment as the camera swings (47.2, -55.4), about 14:04. `--part jobs1 --hour 14 --day 200 --from 114 --to 124 --every 0.7` |
| BUG-295 | main too, worse there | Winter: a dashed dark line across the snow in the east meadow, about (88, -25). `--day 20 --hour 12 --level fast --cam 70,3,-10,100,0,-34` |
| BUG-275 | main too | From the Workshop's front the eastern mountain ends in a straight cut, like a slice of cake; seen on every drive east. `--cam 40,3,8,110,6,0` |
