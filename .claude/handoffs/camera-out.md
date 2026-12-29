# Camera #13 (2026-12-29), on fix/camera-out, code at 829bda9. READ FIRST. For Camera #14. NOT READY for the join

From fix/fresh-eyes5 ad22ed85c with trial/update4c 6da49a6 merged in (conflicts: GEMINI.md, js/farmcoop.js, both sides kept). All tables: camera-out/tables.txt.

## Done: 1, getting in and out (js/followcam.js fcamCab..., called from js/explore.js)
A place is looked for from which his spot at the door, each step of the cab, the open leaf and the seat are seen, with a free way there; the lens goes there, stands while he climbs, lets go 2.6 u off. In
its own bay, the drive over, it goes before he moves; after he got in it stays till the vehicle rolls. After it: a long turn goes round by the side without a vehicle or waits, 4 s at most (fcamWayRound).
Seconds hidden or over half the picture filled, in / out:
| | live | starting build | this |
|---|---|---|---|
| all 25, he sits a while before getting out | 17.5 / 6.4 | 20.4 / 20.0 | 2.7 / 2.0 |
| six trucks really driven, out at once | 5.6 / 1.4 | 7.2 / 6.0 | 0.4 / 3.0 |
- Live's low 1.4 is no better view: there the truck he gets out of is a ghost, 34.6 s over the six (starting build 1.6, this 0). Ghosts were NOT counted for live and the starting build in the table of all 25.
- Still at or over 0.5 s: combine in 1.1, out 0.7 (its auger); bulldozer in 0.6 (and a ghost 1.3 s); big tractor in 0.5; driven: tow truck out 0.5, pickup out 1.6 (1.3 of it the hangar's wall beside him).
  No frame over 0.94 u. The lens still looks down steeper than 57 degrees on its way at the dump truck, the grain truck and the big tractor ("down" in the table): cure that first.
- The other 19 vehicles were not measured with a real drive.

## Written, NOT proven
- 2, walls: a wall that fills half the picture asks for another side (fcamFill). 3, NetNode's step: no turn through the house (fcamHouseBehind). My 12 walks (--ways 1) hardly show the faults on ANY build
  (sum live 4.2, start 1.9, this 1.8), so they prove nothing: play the seconds of finds.md. Post office out: lens under 1.6 u from his head 2.6 s (start 3.4, live 0). Cafe out 0.8 s, its door.
- The apples (coordinator's extra): what still hangs fades with its tree, a picked one is whole at once (fcamRowLoose, js/farmpick.js pickOf). Tested, not seen in the game.

## Not begun
4 to 7; both days again; sheet-1.jpg (use --shots, new pictures: my own were from before the last change); LA (Uber, shops' doors, flat's lift); frame times; old save; smoke; build:web; affected tests.
fcamFill, fcamBehindIt and the search for the place cost rays: measure High and Low first.

## Checks
follow and camera tests 72 of 72 before the last change, follow-cab 5 of 5 after it (new: tests/follow-cab.test.js); bundle-load and guard-names run at the end. 0 page errors in every table.

## Tools
- `gunzip -c .claude/handoffs/fix-farm-work5/built.json.gz > farm.json`; `node scripts/cam-cabs.cjs <_site> <out> --save farm.json [--only 'dump truck|mixer'] [--drive 1] [--shots 0.6] [--ways 1]` (100 s, two browsers); `--table <dir> <dir>`.
- `node .claude/handoffs/camera-out/why.cjs <out>/cabs.json ["pickup truck out" 5]`: what hid him and when.
