# fix/skins9 (Skins #17, 2026-12-24), from fix/skins8 a5c1dc06. NOT live
Carries fix/skins7 and fix/skins8. main was not merged in again.

## E-bike (step 1): not the skins, not new
The checker left the bike where each ride ended, so every skin started 19 u farther on; the fourth ride was aimed at (87.9, 35.1), where the bike gives up ("stuck-at-edge") 9 u short, on live main 8c6d6d21 at the same point (83.7, 27.0). From one place Taxi, Roller Disco and Movie Camera arrive on both builds. Cured in scripts/skin-day.cjs.
Unexplained: the very first Classic ride ended false once, not again in 6 more. Not looked into: what blocks the bike at that spot.

## Changed
- Bed (js/skins.js skinBedLook, skinBedTilt, skinBedTop; called at the end of the frame from skinLook): his chest is raised, 19 degrees at most, as far as the back of his head needs on the bedding. `bedUp` on a skin: a little more. Capes pressed flatter by as much. Classic too: 3 degrees in the picture run.
- Cafe door (js/scene.js cafeDoorHang, js/interiors.js walkIn): it shut on him as he came in and, going out, opened only once he stood in its way. Now it opens and shuts by where he stands, opens to 100 degrees, and his way to the table goes round the leaf. For Classic too.
- One knee (skinSeated): counts as seated, so tails and the pendulum draw in. The Dragon kneels 0.14 u farther from the scooter's bar (`kneelBack`).

## Measured (cm, day in scripts/skin-bench.cjs, last build, one run: 15 legendary and Classic; bed, cafe, scooter, ebike, stove)
Over 5 for more than 0.3 s only: Black Hole's head in the bedding 9.5 for 0.6 s; Lightning Bot at the scooter's bar 6.8 for 0.5 s.
Before -> after: Dragon in bed 24.5, Lightning Bot 18.1, Sunflower 13.4, Black Hole 12 for the whole sleep -> none for the whole sleep. Cafe door Dragon 27, Lightning Bot 44 to 49 -> not over 5. Dragon's tail kneeling 21 for 3 s -> not over 5 for more than 0.3 s. Clockwork's dial and the Knight's cape on the e-bike did not come back in this run; nothing was changed for either.
Still there for 0.1 to 0.3 s: 10 to 24 as they get on the scooter (wings, shield, cape at the steering post: Dragon, Knight, Movie Camera, Northern Lights, Phoenix, Lightning Bot); 11 to 16 sitting down at the cafe (capes, pendulum); Dragon's tail 14.5 in the ground on the way to the stove. No picture of these moments was looked at.
The other 14 (before the last cape and leaf change; bed of Knight, Wizard, Maple Leaf, Detective again after it): Dancer 13, Detective 13, Wizard 23.5 for the whole meal: skirt, coat, robe hanging over the chair's sides; in the picture it looks right. Maple Leaf's crest 6.6 for 0.2 to 0.4 s, Wizard's robe 8.7 for 0.6 s as he wakes, Detective's coat 6.2 for 4 s in one of two runs and hat 7.1 for 0.5 s in the other.
Runs differ from one to the next by several cm.

## Start and frames (alone on the machine, software GL)
First picture on High, 8 rounds in turns, middle ms, this against live: Dragon worn, second visit 7061 / 7330; first visits 7666 / 7792 and 8060 / 8141; Classic, second visit 12160 / 13039. Ranges overlap: no slower, nothing moved. Classic's second visit is slower than its first on both builds; why was not looked into. (Timed before the checker's last change, same game code.)
Looks at his back and bed while he sits or lies, Classic, Dragon, Race Car: 0.03 to 0.13 ms a frame on average, 99 of 100 frames under 1.7 ms, most 11.5 once.

## Tests
test:affected --base a5c1dc06: 292 files passed. New: tests/skin-lies.test.js 4/4. Smoke: 168 models, 0 page errors, 0 local 4xx. build:web, the full npm test and an old save NOT run.
Pictures looked at: ten skins in bed (before the last small changes), three at the cafe's table.

## Open
- Every skin's palm is about 20 cm from the plug at the post's end of the cable (there before too).
- The spots listed above; garden, Computer Center and Post Office not measured again.
## Commands
WORN=ember DAY=bed,cafe LOUD=1 node scripts/skin-bench.cjs _site out.json day classic. DAY=beds: every WORN skin in the bed in one go. One browser at a time is far quicker.
