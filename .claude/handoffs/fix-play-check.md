Follow GEMINI.md section 3 Blender rules and 4.5 owners.
# fix/play-check (Play check #1), from trial/eightythird 7df93c6; main compared: 54cfb98c

Done: scripts/play-check.cjs (how to run it: its first lines). Finds below; the same call on main with `--site <main checkout>/_site`. Pictures: fix-play-check/finds-1.jpg.
Nothing of the game itself is changed, no test added, npm test not run.

| No | New or old | What, where, how to see it again |
|---|---|---|
| BUG-230 | old, still in trial 83 | The weld on the pallet is a white ball and whitens the whole picture as long as he welds. `--part l16 --hour 15 --day 200 --from 225 --to 270`. The same call on fix/weld-look 86602cc: no ball, no haze. |
| BUG-292 | new | The pickup reaches its goal (72, -100) and creeps and turns on the spot for about 40 s (54 to 95 s; main is there at 62.8 s, here at 95.9 s; its log says `loop LRL, 22 poses`). `--part v5 --hour 10 --day 200 --from 50 --to 96` |
| BUG-293 | new | At the gas valve and the regulator he stands with his feet in the steel plate that waits for welding, (53.1, -25.2), 33 to 37 s. Main stands beside it (53.1, -25.0). `--part l16 --hour 15 --day 200 --from 30 --to 40 --cam 2.2,1.2,2.4` |
| BUG-294 | main too | Farm: "Filling the hen feeder" 87 s and "Collecting eggs" 104 s, arms hanging, nothing in his hands. `--part farmwork1 --hour 10 --day 110` (main: the feeder looked at in the log only) |
| BUG-295 | main too, weaker there | Workshop North floor 3, wood lathe: sun in the window whitens the picture for a moment as the camera swings (47.2, -55.4), about 14:04. `--part jobs1 --hour 14 --day 200 --from 114 --to 124 --every 0.7` |
| BUG-296 | main too, worse there | Winter: a dashed dark line across the snow in the east meadow, about (88, -25). `--day 20 --hour 12 --level fast --cam 70,3,-10,100,0,-34` |
| BUG-275 | main too | From the Workshop's front the eastern mountain ends in a straight cut, like a slice of cake; seen on every drive east. `--cam 40,3,8,110,6,0` |
| BUG-297 | main too | An empty vehicle: he climbs in "to drive to the pump", does not move, climbs out, and again. New game with ONE new pickup: about 170 s on end, then a short break. With two empty ones (save from main) he walks to and fro between dump truck and pickup, 380 and 410 s watched, nothing else done. `--hour 9 --day 200 --seed 5 --game 330 --every 11 --do .claude/handoffs/fix-play-check/new-pickup.js`; `find-297.jpg` |

BUG-297, read in the code: new vehicles come with fuel 0 (js/vehicles.js:226); fuelDepotRefuel (js/fueldepot.js:422) has every vehicle that is not tracked drive to the pump; js/knowhow.js:88 to 97 stops an empty one and calls requestFuel, which queues the same job again without asking for the pause (fuelDepotQueue, js/fueldepot.js:558). Likely cure, not tried: an empty one gets a can first (fuelByCans is there). Owner through the coordinator.

Watched: about 65 min of the game's clock, a picture every 4 to 11 s, most on Medium in summer by day.
Numbers: the coordinator's (292 to 296); 297 is mine for the empty vehicle, to be confirmed. In finds-1.jpg "292 feet in the plate" is now BUG-293; the first commits and reports used the old numbers, one lower.
Order from the coordinator (2026-12-23 07:17 UTC), on trial/eightythird a590fdfd: his arms from the follow camera in ordinary life; a whole day (meals, chores, Post Office); boat; walking in LA; old save; Explore and Eyes. All finds above were seen on 7df93c6, not on a590fdfd.
Next:
1. Old save from main: `--site <main>/_site --do .claude/handoffs/fix-play-check/built-save.js --game 40 --keep old.json`, then `--save old.json --game 900`. BUG-297 holds him up: first fill the tanks in built-save.js (state.vehicles.forEach(v => { v.fuel = 100; })).
2. Not watched: a whole day, meals, chores, boat (`--part boattrip`), Post Office jobs, LA on foot (`--part la1`; latown1 only lets him stand there), Workshop North floors 1, 2, 4 (`--part north12`, `north34`), glass and electronics jobs (`jobs2`), Explore and Eyes (`--mode`), night.
3. Play again when fix/weld-look is joined: `--part l16 --hour 15 --day 200 --from 205 --to 270`.
4. Look closer, not judged: his feet at the pallet's edge (53.3, -22.5) in l16 at 30 to 40 s; a red box on the forklift's right side at the back (`--part l1 --from 35 --to 36`), main has it too; the dump truck and the mixer cut over the meadow (as BUG-287).
Beware: a part's first picture is where the script puts him, and a JUMP there is the script's. Three browsers at once; about 1 to 2 s a picture, 45 to 60 s to load. Card texts are not seen without --ui.
