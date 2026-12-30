# Camera #14 (2026-12-29), on fix/camera-out. READ FIRST. For Camera #15. READY A given (getting in and out + frame times), item 4 begun, 5 to 8 not begun

trial/update4c 4a44fc980 is merged in. Tables: camera-out/tables.txt (the last part is #14's). For Jeremiah: camera-out/sheet-1.jpg (six vehicles, live beside new, all twelve the same moment: 2 s after he starts to leave the seat).

## From the coordinator (messages of 2026-12-29, read after #14 had stopped)
- Jeremiah on sheet-1.jpg, as passed on by the coordinator: "Yes, the new camera looks right" (the look, not yet going live). It is the measure for the rest: he and what he works at both in the picture, nothing see-through in front.
- For item 5, LA: camera finds of two LA days with day, second and place: .claude/handoffs/la-days/finds.md, section C, on origin/fix/la-days. Worst: shelves, tables and counters fade and leave their goods hanging in the air; walls and ceilings away. What stands on a thing fades with it, or the lens finds another side first.
- Join #13 was given 0aa15683a; the commits after it on this branch are newer than what it has.

## Done
Seconds hidden or over half the picture filled, all 25 vehicles, in / out:
| | live | trial before | this |
|---|---|---|---|
| he sat a while | 17.5 / 6.4 | 20.4 / 20.0 | 0.9 / 1.1, none over 0.5 s |
| really driven, out at once | 16.1 / 7.0 (the vehicle a ghost nearly always) | 19.5 / 19.8 | 2.7 / 7.0 (2.9 of it the forklift hall's nameless floor: looked at, he is in plain view) |
| cause | cure (js/followcam.js) |
|---|---|
| steep down on his head | fcamCabWay goes round him before it goes over him; a steep place costs (fcamCabCost); no "down" (steeper than 57 degrees) left in any of the 50 rows |
| his way past the open leaf hid him at the dump truck | the points that have to be seen: a step out from the door, and in between, nearer to the vehicle |
| the combine's auger hid him | controls.maxPolarAngle pushes the lens up when he sits higher than it: a place is at least as high as his seat needs (C.low) |
| the ride's view drew the lens behind the truck while the place was looked for | it waits where it is (C.wait) |
| in and out without having driven: the place he got in by was kept | known / there asked before fcamCabAsk writes the way; a place on the far side of the vehicle costs |
| the big tractor's shed: the turn got stuck, came through over his head | fcamTurnShut in fcamWayRound |
| he outside, the lens shut in the machine shed, only its inner wall in the picture | fcamApart: after 0.7 s one cut to his open side. A real wall of item 4, seen in pictures and cured there |

Still over 0.5 s, really driven: 180 hp tractor in 1.3, combine out 1.0, bulldozer in 0.5 and out 0.6, tow truck and dump truck out 0.5; mostly the lens still on its way down from the drive.
One and the same call plays the same again, but another list in --only gives other numbers (dump truck in 0.0 or 1.0): judge by the sum, not by one vehicle.

## Item 4, begun: the farm day (seed 23, farm.json) played with --sight --catch, trial beside this
9000 s each: head hidden 49.8 -> 33.0 s, faults over 0.7 s 30 -> 13 (63 -> 49 s). What is left there: the tail gate of the grain truck as he walks round it (0.9 s, three times), the town's house corners (1.0 s), the parked excavator (6.1 s at 7130), and:
- THE LENS UNDER 1.6 u FROM HIS HEAD, the worst: 29.2 s at 2605 (he had come out of the Workshop's door), in trial 13.7 and 8.7 s. The post office's door is of this family. Part of the cause: fcamWayRound waited 4 s though the lens was squeezed
  against the house; now it does not wait when wall or reach is under 0.6 of its distance. NOT proven on the last build: played to 1500 s only, 2.5 s near there (trial 0.8 in the same time, but 45.9 to 2640 s). Play to 2640 first (6 min).
- jumps: 0.77 u a frame for half a second when he drives off, the ride's view started at three times its speed; cured (fcamCabEnd sets rideT 0): 44 -> 2 in 2640 s, trial 2.
- open: when no free way leads to the best place the lens CUTS to it (17 u at the excavator, 2035 s). Tried: the next best place that can be reached: the table went to 3.6 / 4.7, taken out again.
- the day is not the same in two builds, nor the clock (it stood at 7:00: --hour and --day were not given): compare sums. The exact seconds of finds.md were NOT played; NetNode's step not looked at.

## Frame times (perf-same: ONLY play_... runs the follow camera; all other areas hold the lens still, so #12's numbers said nothing about its rays)
Camera's own ms a frame, trial / this, High: town 0.66 / 0.65, farm 0.35 / 0.36, LA street 0.35 / 0.35 (one browser each, on the build before the last two small changes), in and out 0.55 / 0.34. Low, on an earlier build: town 0.58 / 0.64, farm 0.40 / 0.54, LA 0.58 / 0.41, in and out 0.55 / 0.31.
Of a frame of 13 to 30 ms that is under 1 %. Whole frames are no proof here: both builds look at other pictures.

## Checks, all on the last build
affected tests 56 of 56 files (base trial/update4c), follow tests 71 of 71, bundle-load and guard-names 6 of 6, both builds, smoke 174 models and 0 page errors, old save of live (whole farm, LA): 0 page errors, nothing differs. Full npm test NOT run.
The test "in and out again without having driven" passes on the old code too: the proof is the helicopter in the table (1.3 -> 0). sheet-1.jpg is from a build a few small changes older (speed of the lens only).

## Not begun
5 LA; 6 forklift in the lift, bulldozer, rowing; 7 apples, meal, night; 8 both days again.

## Tools
- `gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > farm.json`; `node scripts/cam-cabs.cjs <_site> <out> --save farm.json [--only 'dump truck|mixer'] [--drive 1] [--say 1: why it chose that place, and what wall fills the picture] [--shots 0.5 --size 800x500 --level balanced] [--ways 1]`; `--table <dir> <dir>`.
- `node .claude/handoffs/camera-out/why.cjs <out>/cabs.json ["pickup truck out" 5]`: what hid him and when.
- `node scripts/play-check.cjs --site <_site> --out <dir> --game 2640 --every 1320 --seed 23 --save farm.json --mode follow --sight --catch --level fast`: 7 times as fast as the clock; a picture of every fault over 0.7 s (head hidden, half the picture filled, lens under 1.6 u, with what the camera thinks there), all in log.txt (CAUGHT) and sight.json.
