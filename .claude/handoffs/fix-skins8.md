# fix/skins8 (Skins #16, 2026-12-24), from fix/skins7 2f725f48 + live main 8c6d6d21. NOT live

main does not have fix/skins7 (nor fix/skins6), so this branch starts there and carries both.
The game has NO washing, NO library and NO mirror in his house: not measured, not pictured. Measured instead: bed, stove, garden, cafe, Computer Center, Post Office, e-scooter (unplug, ride, wheel in, plug), electric bike.

## How it is measured
`WORN=<skins> node scripts/skin-bench.cjs <site> <out.json> day classic` (scripts/skin-day.cjs; DAY=bed,cafe,... only these; ALL=1 the small ones too; LOUD=1; SHOT= pictures). High, game's own routines, long waits shortened, a look every 0.2 s (0.1 when deep).
Head: as in skin-bench. New: what a skin has on its body (wings, cape, tail), from each part's joint, then the nearest way out. Not his arms and legs. A white `Kelo-1 House/#ffffff` in bed is bedding (pillow or mattress), which gives; which of the two was not told apart.
The body numbers "before" were made with the first version of that measure (no nearest way out), so they are too high against "after": do not compare them one to one. `bed`, 18.9 -> under 3 for the Race Car was in part the measure.
Cafe and garden: the checker first set him down in or by a bush (`#4d7c0f`); those lines are the checker's, not his day's. The garden's start was not looked into.

## Changed
- BUG-506 e-scooter (js/escooter.js, clip kneelLow in js/kelo-clips.js): he kneels before the bar beside the post, back upright, and from the far side goes round the tail.
- Bed (js/skins.js skinLies, skinBedLook; js/scene.js, js/kelo-clips.js, js/house.js): horns, hats, coils lie down in bed, and he lies up to 0.3 u farther from the headboard if his head needs it.
- Chairs and bed (js/skins.js skinBackFit): what he has on his back is pressed flat between him and the backrest or mattress, each part by the room measured there; on his feet it is as before. No model changed, no skin smaller. Clockwork's pendulum draws up on a seat.
- Computer Center (js/scene.js): the third screen of the front hung in the doorway he walks through; the three hang beside it now.
- Post Office (js/interiors.js): he stands 0.7 instead of 0.53 m from his box: its door swung 20 cm through his face, Classic's too.

## Measured, before -> after (cm, one run each)
- E-scooter, head: Classic 11.6 to 13.7 for 1.6 to 3 s -> under 3; Dragon 13.1 for 1.9 s -> no longer over 5; Lightning Bot 6.9 for 1 s left. Only these two have a "before" (runs of their own): in the list of all 16 the trip ended false for every skin before, he did not get to the cable from the east side; after, out, home and plugged in for all 16.
- Bed, head: Knight 33.3 -> 9.6, Movie Camera 24.3 -> not over 5, Clockwork 30.1 -> 7.2 for 0.4 s, Black Hole 29.9 -> 12, Northern Lights 36.5 -> 12.9 for 0.9 s, Phoenix 18.3 -> 6.5, Dragon 43 -> 24.5, Lightning Bot 38.1 -> 18.1, Sunflower 18.8 -> 13.4; Classic 10.2 -> 9.8 (antenna in the bedding).
- Computer Center front, head: Dragon 20.1, Knight 19.2, Classic 15.4 -> none over 5.
- Chairs, body: Race Car 62.7, Phoenix 60.4, Lightning Bot 29.6, Dragon 27, Taxi 19.4 -> none over 5 for more than 0.3 s; Clockwork 8.9 to 17.1, cured after that run and measured again: none over 5.
- Pictures looked at, 16 skins each: in bed, on the beach cruiser (.claude/handoffs/fix-skins8/): nothing floats, twists or shows a hole. On the e-bike and in a mirror: no pictures.
- Tests: test:affected --base 2f725f48: 300 files passed. After it only scripts/skin-visit.cjs and notes changed. npm run smoke: 168 models, 0 page errors, 0 local 4xx. build:web NOT run.
- First picture on High (scripts/skin-visit.cjs, now with LEVEL and BOTH; software GL), against live main, the Dragon worn (checked), second visit, 5 rounds each: 7.55 s (6.79 to 7.84) against 7.21 s (6.38 to 8.17); Classic, first visit, 4 rounds: 7.91 (7.56 to 7.92) against 7.62 (7.33 to 7.78). About 4 % slower in the middle both times, inside the spread for the Dragon, hardly for Classic: "no slower" is NOT proven. A run of 9 rounds was cut off by its time limit and gave nothing.

## Open: the goal "none over 5 cm" is NOT reached
- Bed: Dragon's horns 24.5 and Lightning Bot's coil 18.1 for the whole sleep (his in something `#c5cbd4`, not looked into); Sunflower 13.4, Black Hole 12, Knight 9.6 in the bedding; Movie Camera's cape 9.2 in the quilt.
- Cafe: the Dragon 27.2 for 1.1 s in the open door's leaf as he goes out; Lightning Bot 16.9 for 1.6 s in something unnamed (perhaps his food, not looked at); Black Hole's dust 19.8. Capes 11 to 14 for 0.3 to 0.4 s as Knight and Movie Camera sit down.
- E-scooter: tails go into the ground as he kneels (Dragon 21.1, Phoenix 9.6, 3 s): probably from the kneeling, no "before" to compare. Clockwork's chest dial 10.9 in the bar for 2.8 s while he rides (no "before", see above).
- E-bike: the Knight's cape 33.5 for 0.5 s as he gets on. The ride ended false with Taxi, Roller Disco (before too) and Movie Camera; not looked into.
- Lightning Bot at the oven's hood (7.6, from BUG-506): NOT touched, not measured again.
- What skinBackFit costs in a frame was not measured; on his feet it returns at once.
