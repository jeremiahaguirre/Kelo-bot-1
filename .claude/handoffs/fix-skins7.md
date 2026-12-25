# fix/skins7 (Skins #15, 2026-12-24), from fix/skins6 23494171 (trial/eightyfifth 5890f255 is in it). NOT live

Measured on High as in fix-skins6.md, every 0.2 s, his head as drawn, cm. NEW: his own hands in his own face count too (HANDS=0 leaves them out). One run each; runs differ by some cm. "A look" = 0.2 s.

## Looked at (pictures)
- Mitre saw and planer, Classic and Dragon: hands on handle and board, nothing floating or twisted.
- Soil roller's door, Classic: opens as he comes, shuts behind him, opens again, he climbs down past it.
- The same door, Dragon: only getting out was in the pictures (horns 4.3 in the cab frame for 0.4 s; over the whole ride nothing deeper).
- Table saw, Lightning Bot: the stick right of the fence, no crossed arms (a second run: 0.6 at most).
- Plasma table, Classic: one hand by the e-stop, one on the rail, eyes on the torch.

## Changed
- BUG-491, plasma table (js/garage.js): he stood 0.2 m before the console's screen and his arms went to it CROSSED (the game's `r` hand is +x in his own frame: facing the table that is the side away from the console). Now he stands beside it (PLASMA_WATCH_X), `l` on the e-stop, `r` on the front rail, held (the working clip lifted them under his chin). He takes the sheet from the same spot: before the stack's middle the screen was at his ear.
- BUG-492, table saw (js/woodshop.js): the push stick lay on the left wing: one arm took it up, the other pushed, they crossed under his chin. It lies right of the fence now (WOOD_PUSH_HOME), is lifted over the fence, and he stands up to 0.24 m further back with it, as far as his arms let him.
- BUG-493, lumber rack: he leans no more than his arms need (routerLean) instead of the bend for a low thing; horns and crests down while he is by it.
- scripts/skin-bench.cjs: SHOT= pictures; WORN=a,b,c each in turn in one visit; BOARD=1 with pcbline: only the oven's end and the microscope; an unknown skin id is refused (dragon was taken for Classic: the Dragon is ember).

## Measured, before -> after
- Table saw with the rack, all 15 legendary and Classic, whole pass each: 0 for ten and Classic; Lightning Bot 11.8 -> 2.3; Knight 0.4; Dragon 4 one look; Movie Camera 5.8 for 0.6 s, Phoenix 4.9 for 0.4 s (own hand); Black Hole's dust 4.3 for 0.4 s. Palms at most 5.7.
- Plasma table, all 15 and Classic, whole job each: 0 for Classic, Knight, Race Car, Ice King, Movie Camera, Northern Lights, Phoenix; while it cuts 0 for every head (Black Hole's dust 4.3). Lightning Bot 19 -> 7 one look, at the sheet stack (4 in the run before). Single looks: Clockwork's hat 4.5, Galaxy 3.2, Dragon 2.8. Passing the gantry's cable chain with the gloves: Sunflower 8.9, Furnace 8.3, Taxi 6.9, one look. Palms at most 12.9.
- Reflow oven (board off its end) and microscope (tombstone redone, looked at, board taken), Classic and nine skins: Classic 1.3, Galaxy 0, Knight 0.8, Furnace 1.1, Movie Camera 1.8, Phoenix 2.9, Sunflower 3.5 one look, Dragon's frill 7.3 one look, Lightning Bot 7.6 for 0.6 s at the oven's hood and 6.5 one look at the microscope, Black Hole's dust 11.6. Palms at most 11.2 there.
- Frame, scripts/perf-same.cjs, this branch against trial/eightyfifth 5890f255, High, same walk: Classic town +1.3 % (+/- 1.2), again with more frames -2.1 (1.9), workshop -1.2 (3.0); Dragon town -3.1 (1.2), workshop +1.1 (1.1). First picture (software GL, graphics `fast`, Classic, 4 rounds each): 7.38, 6.42, 7.22, 6.43 s against 7.12, 6.36, 7.49, 6.44 s.
- Tests: test:affected with --base 23494171: 43 files, 0 failed (it ran them, not 0 picked). npm run smoke: 168 models, 0 page errors, 0 local 4xx. build:web NOT run.

## Open
- NEW, seen by the way: the Dragon's snout is up to 7.7 in the e-scooter's handlebar as he plugs it in or out (some seconds each time); his horns 16.9 in the Computer Center's glass front, one look. Both outside the five jobs, not looked into.
- Lightning Bot at the oven's end (7.6, 0.6 s); the one-look touches above, the gantry's cable chain as he goes by with the gloves on.
- The first picture was not measured in the Dragon (scripts/skin-start.cjs only names a skin, it does not put it on), nor on High.
- From fix-skins6.md, not touched: sander (Dragon 5.8), jointer palms 21 to 22, carrying the new 3D printer at home (Classic 10.5), train and helicopter as they were.
- The CAM step at the plasma table: Dragon's jaw in his own hand 4.7 for 1 s (seen once, in a run before the last changes; the last run did not show it).
