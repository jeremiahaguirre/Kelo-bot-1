# Hands and mind #1 (2026-12-29), on fix/hands-mind. READ FIRST. For whoever comes next

From trial/update4c 7fc15cfd9 (contains b25687ca7). Finds: Camera #10, .claude/handoffs/fresh-eyes.md on origin/fix/fresh-eyes3b (BUG-689 to 692).
"Played" = run in the game and looked at in pictures or in the log. Everything else is code only and says so. Live = main 3d6f65ad1, looked up in the code.

## What was done
| find | cause | cure | played? | live has it |
|---|---|---|---|---|
| 689 garden food | the thing was there but wrong: carrot 57 cm long beside his fists, peach 4.7 cm; the movement went to a plate at his hip; his back to the lens | js/bites.js: peach, tomato, carrot, blueberries as real-size Blender models, whole and after every bite; one fist (userData.fist, js/animations.js); new movements eatStand, eatLong, eatPalm; one piece (blueberries two), 35 to 60 s | yes, all four; peach by the follow camera | yes |
| 689 LA stall food, Storehouse snacks | the same movement | the same eatStand and one-fist rule | NO | yes |
| 689 blush | at every touch the brush was laid down and picked up | brush and wipe in his fist (laMakeupFist, laMakeupPose); hand raised a little after the pictures | yes, but for that last raise | yes |
| 689 drinking at the lake | crouched 60 s, nothing to his mouth, card "Getting a drink" | drinkScoop, card "Drinking from the lake", 24 s | yes; the spot was moved to the water's edge after | yes |
| 689 taking a print off | 59 s with empty hands | the scraper of the bench (print-scraper.glb), taken and put back | yes, the step by itself | yes |
| 689 felling, splitting | fetchFromStorehouse gave up without a word while a visit indoors was still on | interiorVisitOver (he comes out first); no axe in hand, no felling | NO | yes |
| 689 casting concrete | any "shovel" could be the snow shovel; it dug through all four steps | jobToolName, TOOL_NEEDS.dig leave the snow shovel out; three steps by hand, the card says so | NO | yes |
| 690a shovel card | digAt wrote its card over a walk to somewhere else, again and again | said and written once, no card; no wish to dig while he waits for it | yes | yes |
| 690a others | read through every job that walks and then asks (script, not a proof) | the grain dryer's propane is looked up before he sets off | NO | not looked up |
| 690b NetNode's door | any busy second while he sat inside counted as "done": out after 1.5 s, nowhere to go | he sits (150 s at the most) until his target moves; then steps aside from the door; thinks in his chair or at a quiet spot | yes | yes |
| 690c viewpoints | on West Road, Pass Road; a painting spot on the bypass | moved beside them | NO (test) | yes |
| 690d cards | nobody took the card down | idleCardTick: "At the lakeshore"; "Out of the basket for a moment" | first yes, balloon NO | yes |
| 691 cafe paving | the ground there lay at -0.19 to -0.25, the lake at -0.18 | siteNaturalHeight: a bank at -0.10 along the promenade, x -27 to -5 | NO (test) | yes |
| 691 e-scooter plug | choreGo waited 8 s before "as near as he gets" counted, and he stood upright | 2 s (every chore) | cause timed, cure NOT replayed | yes |
| 691 gold vein | there was none; the green lumps are meadow shrubs | js/goldvein.js, gold-vein.glb, its face to him | yes | the card has other words there |
| 692 steam | balls of six sides, unlit | steamPuff (js/plantmodels.js): LA's stalls, chimney, espresso, stove, Workshop exhaust; darker at night | NO | yes |

## Not done, in this order
1. Look at what the table says NO to. First the steam in LA (pier food stalls), the cafe's paving at (-18, 6), tree felling, casting, a corn dog eaten in LA.
2. The ladder's end through the pickup (36 s, seed 23): NOT begun. js/solarwork.js SOLAR_HOME_WAY turns at (20, -6.3); facing west its rear end reaches x 22, the pickup's bay is at (24.2, -4.6). Idea, not tried: turn at about (19.6, -7.9).
3. "Stands with the chair between his legs" (5860 s, seed 7): did not come again; sitting down, getting up and a visit cut off while he sat down were looked at, all clean. The filmed day cannot be replayed on this trial: it drifts (at 5852 s he plugs the scooter in).
4. The survey: 71 of 116 jobs at home, almost nothing of LA and the farm. `node scripts/all-jobs.cjs --hands 1 --jobs 1 --group 4 --la 1 --cap 300 --cap2 301 --only '^(la:|farm2:)' --out <dir>`, then `node scripts/hands-table.cjs <dir>` and `node scripts/hands-cards.cjs --write <dir>`. "not seen yet" in scripts/hands-cards.json is an open question.
5. The e-scooter red ghost on its side (new game, seed 7, 2160 s): not looked at. Its kickstand is there and comes down when it is parked.
6. GEMINI.md and .claude/tasks.md are not changed on this branch (the coordinator keeps them): for them, the new tools and the test above.

## Finds, not mine, no number
- "Servicing the silo dust collectors": 114 s of the drill movement with nothing in his hands (js/plants.js, Every job #3).
- The meadow's shrubs look like smooth green lumps from close by (js/meadowlife.js, not looked into).

## Tools
scripts/hands-page.js (all-jobs --hands 1: what is in his hands under every card), scripts/hands-table.cjs, scripts/hands-cards.cjs with hands-cards.json, tests/hands-cards.test.js.

## Tests at the end
TESTS_HERE
