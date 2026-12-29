# Camera #14 (2026-12-29), on fix/camera-out. READ FIRST. READY A given: getting in and out + frame times. Items 4 to 8 of its brief are open

trial/update4c 4a44fc980 is merged in. Tables: camera-out/tables.txt (the last part is #14's). For Jeremiah: camera-out/sheet-1.jpg (six vehicles, live beside new, all twelve the same moment: 2 s after he starts to leave the seat).

## Done
Seconds hidden or over half the picture filled, all 25 vehicles, in / out:
| | live | trial before | this |
|---|---|---|---|
| he sat a while | 17.5 / 6.4 | 20.4 / 20.0 | 0.9 / 1.2, none over 0.5 s |
| really driven, out at once | 16.1 / 7.0 (the vehicle a ghost nearly always) | 19.5 / 19.8 | 2.7 / 6.8 (2.9 of it the forklift hall's nameless floor: looked at, he is in plain view) |
| cause | cure (js/followcam.js) |
|---|---|
| steep down on his head | fcamCabWay goes round him before it goes over him; a steep place costs (fcamCabCost); no "down" (steeper than 57 degrees) left in any of the 50 rows |
| his way past the open leaf hid him at the dump truck | the points that have to be seen: a step out from the door, and in between, nearer to the vehicle |
| the combine's auger hid him | controls.maxPolarAngle pushes the lens up when he sits higher than it: a place is at least as high as his seat needs (C.low) |
| the ride's view drew the lens behind the truck while the place was looked for | it waits where it is (C.wait) |
| in and out without having driven: the place he got in by was kept | known / there asked before fcamCabAsk writes the way; a place on the far side of the vehicle costs |
| the big tractor's shed: the turn got stuck, came through over his head | fcamTurnShut in fcamWayRound |
| he outside, the lens shut in the machine shed, only its inner wall in the picture | fcamApart: after 0.7 s one cut to his open side. A real wall of item 4, seen in pictures and cured there |

Still over 0.5 s, really driven: 180 hp tractor in 1.3, combine out 0.9, bulldozer in 0.5 and out 0.6, tow truck and dump truck out 0.5; mostly the lens still on its way down from the drive.
One and the same call plays the same again, but another list in --only gives other numbers (dump truck in 0.0 or 1.0): judge by the sum, not by one vehicle.

## Frame times (perf-same: ONLY play_... runs the follow camera; all other areas hold the lens still, so #12's numbers said nothing about its rays)
Camera's own ms a frame, trial / this: High town 0.64 / 0.70, in and out 0.63 / 0.38 (worst frame 4.6 / 4.3); Low town 0.58 / 0.64, in and out 0.55 / 0.31. Of a frame of 13 to 17 ms that is 0.4 % at most. No loss.
Farm High 0.53 / 0.60, Low 0.40 / 0.54; LA street High 0.71 / 0.60, Low 0.58 / 0.41: measured BEFORE the last changes. Whole frames were not slower in any, but both builds look at other pictures, so that is no proof.

## Checks
affected tests 56 of 56 files (base trial/update4c), follow-cab 11 of 11, bundle-load and guard-names 6 of 6, both builds, smoke 174 models and 0 page errors, old save of live (whole farm, LA): 0 page errors, 14 buildings, nothing differs. Full npm test NOT run.
The test "in and out again without having driven" passes on the old code too: the proof is the helicopter in the table (1.3 -> 0).

## Not begun
4 walls at the seconds of finds.md, NetNode's step, the post office's door (lens under 1.6 u for 2.6 s, live 0); 5 LA; 6 forklift in the lift, bulldozer, rowing; 7 apples, meal, night; 8 both days again.

## Tools
- `gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > farm.json`; `node scripts/cam-cabs.cjs <_site> <out> --save farm.json [--only 'dump truck|mixer'] [--drive 1] [--say 1: why it chose that place, and what wall fills the picture] [--shots 0.5 --size 800x500 --level balanced] [--ways 1]`; `--table <dir> <dir>`.
- `node .claude/handoffs/camera-out/why.cjs <out>/cabs.json ["pickup truck out" 5]`: what hid him and when.
